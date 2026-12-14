// Each policy gets a fresh map and run. Door state and monster state never
// carry between trials, even when both policies are tested on one seed.
(function(root){
    'use strict';
    const node=typeof module==='object'&&module.exports;
    if(!node)importScripts('design/layouts.js','plan-geometry.js','maze.js','campaign-floor.js',
        'patterns.js','combat-rules.js','arts.js','encounters.js','ecology.js','combat.js','dungeon-pilot.js');
    const Floor=node?require('./campaign-floor'):root.CampaignFloor;
    const Combat=node?require('./combat'):root.DungeonCombat;
    const Pilot=node?require('./dungeon-pilot'):root.DungeonPilot;

    function runPair(depth,i,noBoss=false){
        const seed=Pilot.seed(depth,i);
        function simulate(mode){
            const map=Floor.create(seed,depth);
            const run=new Combat.Run(map,depth);
            if(noBoss)run.omitGuardian();
            const player={x:map.start[0]*3.2,z:map.start[1]*3.2,y:0};
            const agent=Pilot.create(run,mode,{pace:true});
            for(let tick=0;tick<121*30;tick++){
                const step=agent.tick(player,1/30);
                run.drainEvents();
                if(step.done)return agent.stats;
            }
            throw new Error('Pilot did not reach a terminal state');
        }
        return {depth,i,seed,spam:simulate('spam'),ranger:simulate('ranger')};
    }
    if(node){module.exports={runPair};return}
    root.onmessage=({data:{depth,start,noBoss}})=>{
        for(let i=start;i<100;i++)root.postMessage(runPair(depth,i,noBoss));
    };
})(globalThis);
