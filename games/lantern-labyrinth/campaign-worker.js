// A single worker streams compact seed summaries. Each run gets fresh state.
(function(root){
    'use strict';
    const node=typeof module==='object'&&module.exports;
    if(!node)importScripts('design/layouts.js','plan-geometry.js','maze.js','campaign-floor.js','deep-routes.js','patterns.js','combat-rules.js','arts.js','campaign.js','progress.js','requests.js','encounters.js','ecology.js','combat.js','dungeon-pilot.js','campaign-pilot.js');
    const pilot=node?require('./campaign-pilot'):root.CampaignPilot;
    function trial(options){
        const sim=pilot.create(options);
        while(!sim.done)sim.step();
        const v=sim.village;
        const village=v?{uses:v.uses,healed:v.healed,spent:v.spent,recalls:v.recalls,works:v.months.length,
            population:v.months.at(-1)?.population??12}:null;
        return {...sim.summary(),...(v?{village}:{}),firstDefeat:sim.log.find(e=>e.text.startsWith('Defeated on floor'))?.time??null};
    }
    function aggregate(rows){
        const mean=k=>+(rows.reduce((n,r)=>n+r[k],0)/rows.length).toFixed(1);
        const typical=[...rows].sort((a,b)=>a.seconds-b.seconds)[Math.floor(rows.length/2)];
        return {n:rows.length,wins:rows.filter(r=>r.success).length,deaths:rows.reduce((n,r)=>n+r.deaths,0),recovered:rows.find(r=>r.deaths&&r.success)?.seed,
            firstDefeat:rows.find(r=>r.deaths&&r.success)?.firstDefeat,
            time:mean('seconds'),chests:mean('chests'),spent:mean('spent'),attempts:mean('attempt'),
            level:mean('archeryLevel'),seed:typical.seed,failed:rows.find(r=>!r.success)?.seed,
            milestones:[2,5,10,15].map(d=>rows.filter(r=>r.highestDepth>=d).length)};
    }
    if(node){module.exports={trial,aggregate};return}
    root.onmessage=({data:{build,goal,start,rule,player,freeze}})=>{
        for(let seed=start;seed<100;seed++)root.postMessage(trial({build,goal,seed,rule,player,freeze}));
    };
})(globalThis);
