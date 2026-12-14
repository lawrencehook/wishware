// Fresh save, balanced bow, direct route. No shop, off-route hunting or pickups.
// Run node design/opening-combat.js [--campaign] from the game directory.
'use strict';
const Maze=require('../maze');
const {Run}=require('../combat');
const Pilot=require('../dungeon-pilot');
const classic=seed=>Maze.dungeon(31,seed,1);
function trial(seed,create=classic,policy='spam'){
    const map=create(seed,1),run=new Run(map,1);
    const p={x:map.start[0]*3.2,z:map.start[1]*3.2,y:0};
    const pilot=Pilot.create(run,policy);
    while(!pilot.stats.done){
        pilot.tick(p,1/30);
        run.drainEvents();
    }
    return pilot.stats;
}
function report(create,policy){
    const rows=Array.from({length:100},(_,i)=>trial(Pilot.seed(1,i),create,policy));
    const mean={};
    for(const k of ['clear','untouched','kills','shots','damage','beforeKill','warnings','seconds','timeout','sweeps','pulses'])
        mean[k]=Number((rows.reduce((sum,r)=>sum+r[k],0)/rows.length).toFixed(2));
    return mean;
}
module.exports={trial,report};
if(require.main===module){
    const create=process.argv.includes('--campaign')?require('../campaign-floor').create:classic;
    console.table({stationary:report(create,'spam'),advanced:report(create,'ranger')});
}
