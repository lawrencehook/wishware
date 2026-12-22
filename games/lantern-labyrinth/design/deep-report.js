// Run from the game directory with node design/deep-report.js.
// One serial pair per seed. Goal 31 means the hero actually cleared F30.
// Keep the campaign's automatic village stops, shopping and 12-attempt cap.
// The reference Ranger has exact aim and no camera limit. This is a route
// and equipment comparison, not a forecast of human completion rates.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Pilot=require('../campaign-pilot');
const Entry=require('../campaign-entry');
const options={goal:31,build:'balanced',maxAttempts:12};
const count=100;
const kit=r=>({bow:r.bowLevel,vitality:r.vitalityLevel,mastery:r.archeryLevel,hp:r.health,maxHealth:r.maxHealth});
const ranks=k=>k.bow+k.vitality;
const metres=route=>route.slice(1).reduce((n,[x,z],i)=>n+3.2*Math.hypot(x-route[i][0],z-route[i][1]),0);

// Observe actual transitions. A return from the arrival stairs is a village
// visit, not a failed attempt. Record the first fight and keep all retries.
function trial(seed,noBuy=false){
    const sim=Pilot.create({...options,seed,freeze:noBuy});
    const floors={};
    let arrival,visit;
    while(!sim.done){
        const r=sim.run;
        sim.step();
        if(sim.run===r&&!sim.done)continue;
        const {depth,totals,phase}=sim;
        if(visit){
            const row=floors[r.depth];
            const won=depth>r.depth;
            if(won)row.cleared=true;
            if(r.health<=0){
                row.deaths++;
                row.loss??={seed,at:Math.floor(Math.max(visit.time,totals.seconds-5)),
                    cause:r.lastBlow?.sourceName||r.lastBlow?.sourceKind||'Defeat'};
            }
            if(won||r.health<=0||sim.done){
                row.first??={time:visit.time,kit:visit.kit,field:visit.field,metres:visit.metres,won,
                    seconds:r.time-visit.clock,damage:totals.damage-visit.damage,
                    purchases:ranks(visit.kit)-ranks(row.arrival.kit),
                    spent:visit.spent-row.arrival.spent};
            }
            visit=null;
        }
        if(phase==='dungeon'&&depth>=15){
            // Today's campaign ends on arrival at 15. Capture that exact
            // pre-shop state before continuing the same hero and floor cache.
            if(depth===15&&!arrival)arrival=sim.summary();
            const field=Entry.url(Entry.capture(sim));
            assert.ok(field,'Invalid arrival kit at floor '+depth+', seed '+seed);
            visit={time:totals.seconds,clock:sim.run.time,spent:totals.spent,field,
                damage:totals.damage,kit:kit(sim.run),metres:metres(sim.route)};
            floors[depth]??={arrival:visit,cleared:false,deaths:0};
        }
    }
    if(noBuy&&arrival)assert.equal(sim.totals.spent,arrival.spent);
    const final=sim.summary();
    return {seed,arrival,floors,won:final.success,attempts:final.attempt,
        purchases:arrival?ranks(kit(sim.run))-arrival.bowLevel-arrival.vitalityLevel:0,
        deaths:arrival?final.deaths-arrival.deaths:0,
        timeout:sim.action.startsWith('Time limit')};
}

const round=v=>+v.toFixed(1);
const mean=(rows,fn)=>rows.length?round(rows.reduce((n,r)=>n+fn(r),0)/rows.length):null;
const median=(rows,fn)=>{
    if(!rows.length)return null;
    const xs=rows.map(fn).sort((a,b)=>a-b),m=Math.floor(xs.length/2);
    return xs.length%2?xs[m]:(xs[m-1]+xs[m])/2;
};
const medianKit=(visits)=>visits.length?Object.fromEntries(
    Object.keys(visits[0].kit).map(k=>[k,median(visits,v=>v.kit[k])])):null;
const sumDeaths=rows=>rows.reduce((n,r)=>n+r.deaths,0);

// Seed 16 also supplies the F15 survey preset. In either arm, skip
// anyone who returned to town and never played this particular floor.
function example(rows,floor){
    const hero=rows[16].floors[floor]?.first?rows[16]:rows.find(r=>r.floors[floor]?.first);
    if(!hero)return null;
    const {arrival,first}=hero.floors[floor];
    // The F15 replay includes the first shop. A playable F15 should start
    // at the ensuing fight with the upgrades that Ranger actually bought.
    return {seed:hero.seed,at:Math.floor((floor===15?arrival:first).time),
        ...(first.field?{field:first.field}:{})};
}

function report(normal,noBuy){
    assert.equal(normal.length,count);
    assert.equal(noBuy.length,count);
    normal.forEach((r,i)=>{
        assert.equal(r.seed,i);
        assert.equal(noBuy[i].seed,i);
        assert.deepEqual(r.arrival,noBuy[i].arrival,'Different pre-shop history on seed '+i);
    });
    const summary={...options,n:count,wins:normal.filter(r=>r.won).length,
        clean:normal.filter(r=>r.won&&!r.deaths).length,deaths:sumDeaths(normal),
        attempts:median(normal,r=>r.attempts),purchases:median(normal,r=>r.purchases),
        timeouts:normal.filter(r=>r.timeout).length,noBuyWins:noBuy.filter(r=>r.won).length,
        noBuyDeaths:sumDeaths(noBuy),noBuyTimeouts:noBuy.filter(r=>r.timeout).length};
    const results=[];
    for(let floor=15;floor<=30;floor++){
        const visits=normal.map(r=>r.floors[floor]).filter(Boolean);
        const first=visits.map(r=>r.first).filter(Boolean);
        const frozen=noBuy.map(r=>r.floors[floor]).filter(Boolean);
        const checkpoint=floor%5===0;
        results.push({floor,reached:visits.length,attempted:first.length,
            firstWins:first.filter(f=>f.won).length,clears:visits.filter(r=>r.cleared).length,
            deaths:sumDeaths(visits),untouched:first.filter(f=>!f.damage).length,
            damage:mean(first,f=>f.damage),seconds:mean(first,f=>f.seconds),metres:mean(first,f=>f.metres),
            kit:medianKit(first),checkpoint,before:checkpoint?medianKit(visits.map(r=>r.arrival)):null,
            purchases:median(first,f=>f.purchases),spent:median(first,f=>f.spent),
            noBuyReached:frozen.length,noBuyAttempted:frozen.filter(r=>r.first).length,
            noBuyFirstWins:frozen.filter(r=>r.first?.won).length,
            noBuyClears:frozen.filter(r=>r.cleared).length,noBuyDeaths:sumDeaths(frozen),
            example:example(normal,floor),loss:visits.find(r=>r.loss)?.loss||null,
            noBuyExample:example(noBuy,floor),noBuyLoss:frozen.find(r=>r.loss)?.loss||null});
    }
    return {summary,results};
}
function write({summary,results}){
    const body='// Generated by node design/deep-report.js\nwindow.deepSummary='+JSON.stringify(summary)+
        ';\nwindow.deepResults=[\n'+results.map(r=>'  '+JSON.stringify(r)).join(',\n')+'\n];\n';
    fs.writeFileSync(path.resolve(__dirname,'../deep-results.js'),body);
}
if(require.main===module){
    const normal=[],noBuy=[];
    for(let seed=0;seed<count;seed++){
        normal.push(trial(seed));
        noBuy.push(trial(seed,true));
        if((seed+1)%10===0)console.log('Deep campaign pairs',seed+1,'/',count);
    }
    const data=report(normal,noBuy);
    write(data);
    console.log(data.summary);
}
module.exports={trial,report,write};
