// From the game directory, run node design/supply-report.js. Six passes
// through the same 100 maps with the same 100 population profiles.
'use strict';
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const {create,routes}=require('../campaign-pilot').withVillage(require('../campaign-supply'));
const {strict:assert}=require('node:assert');

const controls={normal:null,checkpoint:'normal',council:'normal',spring:'council',mill:'spring',thread:'council'};
function trial(seed,rule){
    const sim=create({rule,seed,build:'population',goal:15});
    // Extra town stops put the two clocks out of step. Record each new
    // arrival, including an immediate walk home, to align the first use.
    const arrivals=[];
    let firstUse;
    while(!sim.done){
        const previous=sim.run,i=arrivals.length-1;
        sim.step();
        if(sim.run!==previous&&sim.depth){
            arrivals.push({time:sim.totals.seconds,depth:sim.depth,attempt:sim.attempt});
        }
        if(!firstUse&&sim.village?.uses){
            const use=sim.village.actions.find(a=>a.kind==='use');
            assert.equal(arrivals[i].depth,use.depth);
            firstUse={i,time:use.time,before:use.before,depth:use.depth};
        }
    }
    const h=sim.summary(),v=sim.village,m=v?.months.at(-1);
    assert.equal(h.earned-h.spent-h.lost,h.coins,'Unbalanced coins, seed '+seed);
    if(v){
        assert.equal(v.uses+Number(!!sim.run.heritage.pack),v.free+v.paid);
        assert.equal(v.free+sim.run.heritage.credit,v.months.length);
        assert.equal(v.uses,v.actions.filter(a=>a.kind==='use').length);
        assert.ok(v.healed<=25*v.uses);
        assert.equal((m?.day||0),30*v.months.length);
    }
    return {seed,player:sim.profile.id,win:h.success,deaths:h.deaths,seconds:h.seconds,
        damage:h.damage,attempt:h.attempt,arrivals:sim.log.filter(e=>e.text.includes(' · Resume floor ')).length,
        works:v?.months.length||0,free:v?.free||0,paid:v?.paid||0,spent:v?.spent||0,healed:v?.healed||0,uses:v?.uses||0,
        population:m?.population||0,employed:m?.employed||0,gdp:m?.gdp||0,short:v?.shortDays||0,
        visits:arrivals,firstUse,secondGate:sim.log.find(e=>e.text.startsWith('Expedition 2 · '))?.time,
        returnAt:sim.log.find(e=>e.text==='Back in Bellwick')?.time,
        useAt:v?.actions.find(a=>a.kind==='use')?.time,firstVote:v?.months[0]?.time};
}
// Retain every discordant outcome, so a visitor can inspect both sides
// of the same matched pair. A first use is a landmark, not a claim that
// this particular use accounts for the final difference in deaths.
function compare(r,b){
    const pair={seed:r.seed,before:b.deaths,after:r.deaths};
    let now=r.secondGate,then=b.secondGate;
    const use=r.firstUse;
    if(use){
        const a=r.visits[use.i],z=b.visits[use.i];
        assert.ok(z&&z.depth===a.depth&&z.attempt===a.attempt,'Different route before first use at seed '+r.seed);
        now=use.time;
        then=z.time+(use.time-a.time);
        pair.floor=use.depth;
        pair.health=use.before;
    }
    assert.ok(now&&then);
    pair.at=Math.max(0,Math.floor(now)-5);
    pair.baseAt=Math.max(0,Math.floor(then+1e-8)-5);
    return pair;
}
function aggregate(rule,rows,base){
    assert.equal(rows.length,100);
    for(const [seed,r] of rows.entries()){
        assert.equal(r.seed,seed);
        assert.equal(r.player,(seed*37+13)%100);
    }
    const sum=f=>rows.reduce((s,r,i)=>s+f(r,i),0);
    const total=key=>sum(r=>r[key]);
    const mean=key=>+(total(key)/rows.length).toFixed(1);
    const point=r=>r.useAt??r.firstVote??r.returnAt;
    const sample=rows.filter(r=>point(r)!=null).sort((a,b)=>point(a)-point(b)||a.seed-b.seed);
    assert.ok(sample.length);
    const link=r=>({seed:r.seed,at:Math.max(0,Math.floor(point(r))-5)});
    const result={wins:sum(r=>Number(r.win)),clean:sum(r=>Number(r.win&&!r.deaths)),deaths:total('deaths'),
        seconds:mean('seconds'),returns:total('arrivals'),damage:mean('damage'),trips:mean('attempt'),
        sample:link(sample[Math.floor(sample.length/2)])};
    if(rows.some(r=>r.works))Object.assign(result,{
        complete:sum(r=>Number(r.works===5)),population:mean('population'),employed:mean('employed'),
        gdp:mean('gdp'),short:mean('short'),packed:total('free')+total('paid'),paid:total('paid'),
        spent:total('spent'),healed:total('healed'),uses:total('uses'),users:sum(r=>Number(!!r.uses))});
    if(base){
        const better=(r,i)=>r.deaths<base[i].deaths,worse=(r,i)=>r.deaths>base[i].deaths;
        const contrast={rule:controls[rule],fewer:sum((r,i)=>+better(r,i)),more:sum((r,i)=>+worse(r,i)),
            faster:sum((r,i)=>+(r.seconds<base[i].seconds)),seconds:+(sum((r,i)=>r.seconds-base[i].seconds)/100).toFixed(1)};
        contrast.cases=rows.flatMap((r,i)=>r.deaths===base[i].deaths?[]:[compare(r,base[i])]);
        assert.equal(contrast.cases.length,contrast.fewer+contrast.more);
        result.contrast=contrast;
    }
    return result;
}
async function run(){
    assert.deepEqual(Object.keys(routes),Object.keys(controls).slice(1));
    const table={},queue=Object.keys(controls);
    async function next(){
        while(queue.length){
            const rule=queue.shift();
            table[rule]=await new Promise((resolve,reject)=>{
                const w=new Worker(__filename,{workerData:rule});
                w.once('message',resolve);w.once('error',reject);
                w.once('exit',code=>{if(code)reject(Error(rule+' stopped with '+code))});
            });
            console.log(rule,table[rule].length,'campaigns');
        }
    }
    await Promise.all([next(),next(),next()]);
    const results={};
    for(const [rule,base] of Object.entries(controls))results[rule]=aggregate(rule,table[rule],table[base]);
    // Building alone takes time at the council but should never secretly
    // change health, damage rolls or the pilot's choices in combat.
    for(const [i,row] of table.normal.entries())for(const key of ['win','deaths','damage','attempt'])
        assert.equal(row[key],table.council[i][key],'Unexpected benefit from a vote at '+i+' · '+key);
    const result={n:100,goal:15,results};
    require('node:fs').writeFileSync(require('node:path').join(__dirname,'../supply-results.js'),
        '// Generated by node design/supply-report.js\nwindow.supplyResults='+JSON.stringify(result,null,2)+';\n');
    return result;
}
if(!isMainThread)parentPort.postMessage(Array.from({length:100},(_,i)=>trial(i,workerData)));
else if(require.main===module)run().catch(error=>{console.error(error);process.exitCode=1});
module.exports={aggregate,compare,trial};
