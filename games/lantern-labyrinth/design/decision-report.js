// Run from the game directory. Use --modes to print the matched arrow
// experiment without touching the saved decision report.
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const {create,rules,arrowModes,summarizeArrowMode}=require('../campaign-pilot');
const Losses=require('./decision-losses');
const build='population';
const comparisons=['stairsChime','stairsSweep','stairsBoth','locked','magic','weapon','relic','both','legacy','melee','fan','skills','damage','vitality'];
function study(rule){
    if(Object.hasOwn(arrowModes,rule)){
        const {trial}=require('../campaign-worker');
        return summarizeArrowMode(Array.from({length:100},(_,seed)=>trial({seed,build,rule})));
    }
    const losses=Losses.study(rule);
    const rows=Array.from({length:100},(_,seed)=>{
        const sim=create({seed,build,rule}),defeats=[];
        let seen=0,visit;
        const floors={},record=losses.watch(sim);
        while(!sim.done){
            const d=sim.depth,sweeps=sim.totals.sweeps,pulses=sim.totals.pulses,seconds=sim.totals.seconds;
            const before=sim.run,was=before.time;
            sim.step();
            record(before,was);
            if(d&&sim.run.fire?.hint&&visit.trial==null){
                visit.trial=Math.floor(seconds);visit.kind=sim.run.fire.kind;
            }
            if(d&&sim.totals.sweeps>sweeps&&visit.sweep==null)visit.sweep=Math.floor(seconds);
            if(d&&sim.totals.pulses>pulses&&visit.chime==null)visit.chime=Math.floor(sim.totals.seconds);
            if(d&&sim.depth===d+1)visit.cleared=true;
            if(sim.depth&&sim.depth!==d){
                visit={at:Math.floor(sim.totals.seconds),bow:sim.run.bowStyle,relic:sim.run.relic};
                if(!floors[sim.depth]?.cleared)floors[sim.depth]=visit;
            }
            if(sim.totals.deaths>seen){
                seen++;
                defeats.push({d,t:Math.floor(sim.totals.seconds)});
            }
        }
        const result=sim.summary();
        return {...result,blocked:sim.action.startsWith('Blocked on floor'),defeats,floors,player:sim.profile.id,timeout:sim.action.startsWith('Time limit')};
    });
    const stops={},first={},deaths=rows.reduce((a,r)=>a+r.deaths,0);
    for(const r of rows){
        if(!r.success)stops[r.highestDepth]=(stops[r.highestDepth]||0)+1;
        if(r.defeats.length)first[r.defeats[0].d]=(first[r.defeats[0].d]||0)+1;
    }
    const most=h=>+Object.keys(h).sort((a,b)=>h[b]-h[a])[0]||null;
    const stuck=most(stops);
    const example=rows.find(r=>!r.success&&r.highestDepth===stuck)||rows.find(r=>r.deaths)||rows[0];
    const event=example.defeats.find(e=>e.d===stuck)||example.defeats[0];
    const successes=rows.filter(r=>r.success);
    // 0 stalled, 1 recovered, 2 deathless. Keep paired results for comparison.
    const traces=rule==='normal'||comparisons.includes(rule)?rows.map(r=>({
        player:r.player,floors:r.floors,depth:r.highestDepth,blocked:r.blocked,timeout:r.timeout
    })):undefined;
    if(losses.rows.reduce((n,r)=>n+r.falls,0)!==deaths)throw Error('Missing defeat in '+rule);
    return {floorLosses:losses.rows,traces,outcomes:rows.map(r=>r.success?(r.deaths?1:2):0).join(''),firstLoss:rows.map(r=>r.defeats[0]?.t),wins:successes.length,clean:successes.filter(r=>!r.deaths).length,deaths,stops,first,
        blocked:rows.filter(r=>r.blocked).length,timeouts:rows.filter(r=>r.timeout).length,spent:Math.round(rows.reduce((a,r)=>a+r.spent,0)/100),
        seed:example.seed,at:Math.max(0,(event?.t||0)-10),
        milestones:[2,5,10,15].map(d=>rows.filter(r=>r.highestDepth>=d).length)};
}
function contrast(rule,normal,limited){
    const examples=[];
    let reverse=0;
    for(let seed=0;seed<100;seed++){
        const win=+normal.outcomes[seed]>0,other=+limited.outcomes[seed]>0;
        if(!win&&other)reverse++;
        if(!win||other)continue;
        const stop=limited.traces[seed],floor=stop.depth;
        const a=normal.traces[seed].floors[floor],b=stop.floors[floor];
        const direct=rule==='magic'||rule==='stairsChime'?a.chime!=null:rule==='melee'||rule==='stairsSweep'?a.sweep!=null:
            (rule!=='relic'&&a.bow!==b.bow)||(rule!=='weapon'&&a.relic!==b.relic);
        examples.push({seed,player:stop.player,floor,normal:a,limited:b,direct,blocked:stop.blocked,timeout:stop.timeout});
    }
    examples.sort((a,b)=>Number(b.direct)-Number(a.direct)||Number(a.timeout)-Number(b.timeout)||a.seed-b.seed);
    return {reverse,examples};
}
if(!isMainThread)parentPort.postMessage(study(workerData));
else{
    const keys=Object.keys(rules),modes=Object.keys(arrowModes),data={};
    const modesOnly=process.argv.includes('--modes');
    if(process.argv.includes('--missing')){
        global.window={};
        require('../decision-results');
        for(const [key,row] of Object.entries(window.decisionResults)){
            if(Array.isArray(row.floorLosses)&&typeof row.blocked==='number'&&typeof row.outcomes==='string'&&row.outcomes.length===100)data[key]=row;
        }
        // The paired replay needs the first defeat time from the shop run.
        if(!data.rescue||!data.shop)delete data.shop;
        if(!data.normal||comparisons.some(k=>!data[k]?.contrast)){
            delete data.normal;
            for(const key of comparisons)delete data[key];
        }
    }
    const priority=['normal','locked','magic','melee','stairsChime','stairsSweep','stairsBoth','fan','skills','legacy','weapon','relic','damage','vitality'];
    const queue=modesOnly?modes.slice():[...new Set([...priority,...modes,...keys])].filter(k=>!data[k]);
    async function next(){
        while(queue.length){
            const key=queue.shift();
            data[key]=await new Promise((resolve,reject)=>{
                const worker=new Worker(__filename,{workerData:key});
                worker.once('message',resolve);worker.once('error',reject);
            });
            const {wins,clean,deaths,timeouts,single,spread}=data[key];
            console.log(key,modes.includes(key)?{wins,clean,deaths,single,spread}:{wins,clean,deaths,timeouts});
        }
    }
    Promise.all(Array.from({length:6},next)).then(()=>{
        const arrows=Object.fromEntries(modes.map(k=>[k,data[k]]));
        if(modesOnly)return;
        const results=Object.fromEntries(keys.map(k=>[k,data[k]]));
        let pair=global.window?.decisionPair??null;
        if(data.shop.firstLoss){
            const seed=[...data.rescue.outcomes].findIndex((win,i)=>+win&&!+data.shop.outcomes[i]&&data.shop.firstLoss[i]);
            pair=seed<0?null:{seed,at:Math.max(0,data.shop.firstLoss[seed]-12)};
        }
        if(data.normal.traces)for(const key of comparisons)data[key].contrast=contrast(key,data.normal,data[key]);
        for(const item of Object.values(results)){
            delete item.firstLoss;
            delete item.traces;
        }
        require('fs').writeFileSync(require('path').resolve(__dirname,'../decision-results.js'),
            '// Generated by node design/decision-report.js\nwindow.decisionPair='+JSON.stringify(pair)+';\nwindow.decisionResults='+JSON.stringify(results,null,2)+';\n'+
            'window.arrowModeResults='+JSON.stringify(arrows,null,2)+';\n');
    });
}
