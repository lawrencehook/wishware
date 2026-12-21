// Regeneration recipes are shared by the offline checker and the read-only lab.
(function(root){
'use strict';
const reports={
    campaign:{
        title:'Campaign',page:'campaign-trials.html',run:'design/campaign-report.js',output:'campaign-results.js',
        cohort:'4 builds × 100 seeds',treatment:'Reach floor 15 with retries, purchases and retained progress.'
    },
    deep:{
        title:'Beyond the refuge',page:'campaign-trials.html#deep',run:'design/deep-report.js',output:'deep-results.js',
        cohort:'2 × 100 matched campaigns',treatment:'Clear floor 30. Compare normal upgrades with no spending from floor 15.'
    },
    dungeon:{
        title:'Opening floors',page:'dungeon-trials.html',run:'design/dungeon-report.js',output:'dungeon-results.js',
        cohort:'5 floors × 2 settings × 100 pairs',treatment:'Fresh Ranger vs bow spam, with and without the guardian.'
    },
    decision:{
        title:'Decision tests',page:'decisions.html',run:'design/decision-report.js',output:'decision-results.js',
        cohort:'100 players × 22 rules + 3 arrow modes',treatment:'Replay the same 100 synthetic players under each rule or arrow choice.'
    },
    moments:{
        title:'Decision clips',page:'decisions.html',run:'design/decision-moments.js',output:'decision-moments.js',
        cohort:'100 unrestricted players',treatment:'Log one qualifying counter per player per floor, including retries.'
    },
    homecoming:{
        title:'First return',page:'heritage-trials.html#return-trip',run:'design/homecoming-report.js',output:'homecoming-results.js',
        cohort:'3 routes × 2 pilots × 2 paces × 100',treatment:'Walk or jog home after a discovery. Compare both village investments.'
    },
    detour:{
        title:'Two chests',page:'dungeon-trials.html#detours',run:'design/detour-report.js --save',output:'detour-results.js',
        cohort:'8 conditions × 2 sets of 100',treatment:'Vary chest order, pilot and guardian. Check seeds 0–99 and 100–199 separately.'
    },
    sight:{
        title:'Camera limits',page:'dungeon-trials.html#sight',run:'design/sight-report.js',output:'sight-results.js',
        cohort:'3 floors × 4 views × 100',treatment:'Apply keyboard turn speeds, then limit acquisition to wide and portrait views.'
    },
    supplies:{
        title:'Village choices',page:'campaign-trials.html#supplies',run:'design/supply-report.js',output:'supply-results.js',
        workers:['campaign-supply-worker.js'],
        cohort:'6 routes × 100 matched Rangers',treatment:'Compare landing and checkpoint returns, the pump vote and two provisions through floor 15.'
    },
    arena:{
        title:'Arena',page:'arena.html?compare',run:'design/arena-benchmark.js 19 100',
        workers:['arena-worker.js','arena-team-worker.js','arena-hero-worker.js'],
        cohort:'Seed 19 · 6 formats',treatment:'All duels, then 100 scored appearances per form in team schedules. Standings run live.'
    }
};
const normalize=text=>text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
const versionText=(report,files)=>JSON.stringify([report.run,report.output||null,Object.entries(files).sort()]);
function changes(saved,files,version){
    if(!saved)return ['Missing inventory'];
    const names=new Set([...Object.keys(saved.files),...Object.keys(files)]);
    const changed=[...names].filter(f=>!files[f]||files[f]!==saved.files[f]);
    if(!changed.length&&version!==saved.version)changed.push('Recipe or inventory');
    return changed;
}
const api={reports,normalize,versionText,changes};
if(typeof module==='object')module.exports=api;
else root.ReportCatalog=api;
})(globalThis);
