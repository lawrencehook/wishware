// Use nested lineups and the same combat seed across every difficulty tier.
importScripts('maze.js','patterns.js','combat-rules.js','arena-sim.js');
self.onmessage=()=>{
    const rng=MazeWorld.random('ranger-limit-19');
    const fixtures=Array.from({length:100},()=>{
        const pool=DungeonPatterns.families.map((_,i)=>i);
        return Array.from({length:9},()=>pool.splice(Math.floor(rng()*pool.length),1)[0]);
    });
    const levels=[[3,1,1],[5,1,1],[5,1.5,1],[5,1,.75],[5,1,.55],[5,1,.4]];
    const sizes=[3,4,5,6,7,8,9];
    for(const [rank,factor,windup] of levels){
        const cells=[];
        for(const n of sizes){
            let losses=0,points=0;
            const examples=[];
            fixtures.forEach((pool,i)=>{
                const ids=[ArenaSim.heroId,...pool.slice(0,n).map(j=>j*5+rank-1)];
                const seed=19+i,s=ArenaSim.trial(ids,seed,false,factor,windup);
                while(s.winner===null)ArenaSim.step(s);
                losses+=s.winningTeam;
                if(s.winningTeam&&s.timeout)points++;
                const prev=examples[s.winningTeam],hp=s.fighters[0].hp;
                if(!prev||hp<prev.hp||(hp===prev.hp&&s.time<prev.seconds))
                    examples[s.winningTeam]={ids,seed,factor,windup,hp,seconds:s.time,timeout:s.timeout};
            });
            cells.push({n,losses,points,examples});
        }
        self.postMessage({rank,factor,windup,cells,total:fixtures.length,done:windup===levels.at(-1)[2],fights:fixtures.length*levels.length*sizes.length});
    }
};
