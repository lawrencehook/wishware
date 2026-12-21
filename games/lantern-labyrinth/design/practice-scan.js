// node design/practice-scan.js [--samples]
// Locate practice moments after a combat change. This observer doesn't
// simulate a response, change a route or count triggers as successful plays.
'use strict';
const {create}=require('../campaign-pilot');
const Field=require('../field-drills');
const {url}=require('../campaign-replay');
function scan(){
    const tasks=Field.all.map(d=>Field.parse(new URLSearchParams({drill:d.id})));
    const byFloor=new Map();
    for(const task of tasks){
        if(!byFloor.has(task.floor))byFloor.set(task.floor,[]);
        byFloor.get(task.floor).push(task);
    }
    const floorLimit=Math.max(...byFloor.keys());
    const found=Object.fromEntries(tasks.map(t=>[t.drill.id,[]]));
    for(let seed=0;seed<100;seed++){
        const options={seed,build:'population',goal:15};
        const s=create(options),seen=new Set();
        while(!s.done&&s.depth<=floorLimit){
            s.step();
            if(!s.last||s.done||s.phase!=='dungeon'||!byFloor.has(s.depth))continue;
            for(const task of byFloor.get(s.depth)){
                if(seen.has(task)||s.totals.seconds*30>task.ticks||!task.when(s))continue;
                seen.add(task);
                const {run:r,player:p}=s;
                const foes=r.enemies.filter(e=>e.health>0&&r.clearLine(p,e)&&Math.hypot(e.x-p.x,e.z-p.z)<=20);
                const entry={seed,player:s.profile.id,tick:Math.round(s.totals.seconds*30),hp:r.health,
                    bow:r.bowStyle,arrows:r.arrows.length,foes:foes.length,trip:s.attempt,link:url(s,options)};
                found[task.drill.id].push(entry);
            }
        }
        if((seed+1)%10===0)console.error('Campaigns',seed+1,'/ 100');
    }
    return found;
}
if(require.main===module){
    const found=scan();
    if(process.argv.includes('--samples'))console.log(JSON.stringify(found));
    else console.table(Field.all.map(({floor,seed,id})=>{
        const live=found[id].find(s=>s.seed===seed);
        return {floor,id,eligible:found[id].length,seed,tick:live?.tick??'Choose another seed',arrows:live?.arrows};
    }));
    if(Field.all.some(({seed,id})=>!found[id].some(s=>s.seed===seed)))process.exitCode=1;
}
module.exports=scan;
