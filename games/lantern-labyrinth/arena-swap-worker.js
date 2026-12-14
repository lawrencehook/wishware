// Test a single substitution with the same allies, opponents, initiative and starting slots.
importScripts('maze.js','patterns.js','combat-rules.js','arena-sim.js');
self.onmessage=({data:{a,b,size,seed}})=>{
    const random=MazeWorld.random(seed+'-substitution');
    const games=100,wins=[0,0],flips=[0,0];
    let example;
    for(let i=0;i<games;i++){
        const slot=i%(size*2),team=slot<size?0:1;
        const ids=[],used=new Set([a,b]);
        while(ids.length<size*2){
            if(ids.length===slot){ids.push(a);continue}
            const id=Math.floor(random()*DungeonPatterns.families.length*5);
            if(!used.has(id)){used.add(id);ids.push(id)}
        }
        const bout=Math.floor(random()*0x100000000);
        const pair=[a,b].map((id,j)=>{
            const lineup=ids.slice();lineup[slot]=id;
            const s=ArenaSim.create(lineup,bout,false,size);
            while(s.winner===null)ArenaSim.step(s);
            if(s.winningTeam===team)wins[j]++;
            return {ids:lineup,seed:bout,split:size,winner:s.winningTeam};
        });
        if(pair[0].winner!==pair[1].winner){
            flips[pair[0].winner===team?0:1]++;
            example??=pair;
        }
    }
    self.postMessage({games,wins,flips,example});
};
