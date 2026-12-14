// Each trio gets the same 100 seeds. Each member starts in every position 33 or 34 times.
importScripts('maze.js','patterns.js','combat-rules.js','arena-sim.js');
self.onmessage=({data:{ids,seed}})=>{
    const rng=MazeWorld.random(seed+'-trios');
    const seeds=Array.from({length:100},()=>Math.floor(rng()*4294967296));
    const orders=[[0,1,2],[1,2,0],[2,0,1],[2,1,0],[0,2,1],[1,0,2]];
    const rows=[];
    for(let a=0;a<ids.length;a++)for(let b=a+1;b<ids.length;b++)for(let c=b+1;c<ids.length;c++){
        const trio=[ids[a],ids[b],ids[c]];
        const row={trio,wins:0,hp:0,pressure:0,time:0,examples:[]};
        seeds.forEach((seed,i)=>{
            const lineup=[ArenaSim.heroId,...orders[i%6].map(j=>trio[j])];
            const state=ArenaSim.create(lineup,seed,false,1);
            let pressure=0;
            const ranger=state.fighters[0];
            while(state.winner===null){
                ArenaSim.step(state);
                if(!ranger.tell&&(ranger.dash||ranger.action==='Evade'))pressure+=ArenaSim.dt;
            }
            row.pressure+=pressure/seeds.length;
            row.wins+=state.winningTeam;
            row.hp+=state.fighters[0].hp/seeds.length;
            row.time+=state.time/seeds.length;
            // Among Ranger wins, retain the bout where the mob posed the most danger.
            const previous=row.examples[state.winningTeam];
            if(!previous||ranger.hp<previous.hp||(ranger.hp===previous.hp&&pressure>previous.pressure))
                row.examples[state.winningTeam]={ids:lineup,seed,split:1,hp:ranger.hp,pressure};
        });
        rows.push(row);
    }
    rows.sort((a,b)=>b.wins-a.wins||a.hp-b.hp||b.pressure-a.pressure||b.time-a.time);
    self.postMessage({rows,games:seeds.length});
};
