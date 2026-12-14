// Captured with runPair at 6c1cf5d, seeds 00–99. Keep the same policies,
// initial stats and 120 s limit when comparing changes in encounter design.
(function(root){
    'use strict';
    const reference=[
        // Clears, untouched clears, mean incoming damage. Bow first, Ranger second.
        [[100,10,15.54],[100,100,0]],
        [[100,27,13.87],[100,99,.2]],
        [[100,0,28.93],[100,100,0]],
        [[53,0,96.33],[100,99,.18]],
        [[0,0,111.96],[100,95,1.13]]
    ];
    function compare(pairs,mode){
        if(pairs.length!==100)throw Error('Checkpoint comparison requires 100 pairs');
        const [clears,untouched,damage]=reference[pairs[0].depth-1][mode==='spam'?0:1];
        const sum=fn=>pairs.reduce((s,r)=>s+fn(r[mode]),0);
        const clear=sum(r=>r.clear), flawless=sum(r=>r.clear*r.untouched);
        const mean=sum(r=>r.damage)/100;
        return {clear,clearChange:clear-clears,flawless,flawlessChange:flawless-untouched,
            damage:mean,damageChange:Number((mean-damage).toFixed(2)),
            timeouts:sum(r=>Number(r.timeout)),early:sum(r=>r.beforeKill)/100};
    }
    const api={compare,revision:'6c1cf5d'};
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.DungeonCheckpoint=api;
})(globalThis);
