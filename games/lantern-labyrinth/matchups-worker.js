// Keep each comparison paired. Neither build order nor a result advances the fixture seed.
importScripts('maze.js','patterns.js','ranger-builds.js','combat-rules.js','arena-sim.js');
const trials=100;
function sample(id,build){
    const victories=[];
    let knockouts=0,damage=0,seconds=0,closest;
    for(let seed=19;seed<19+trials;seed++){
        const s=ArenaSim.create([ArenaSim.heroId,id],seed,false,1,build);
        while(s.winner===null)ArenaSim.step(s);
        const [hero,rival]=s.fighters;
        damage+=hero.damage;
        seconds+=s.time;
        if(s.winningTeam===0){
            victories.push({seed,time:s.time});
            if(!s.timeout)knockouts++;
        }else if(!closest||rival.hp<closest.hp)closest={seed,hp:rival.hp};
    }
    // Show a typical victory rather than the luckiest outcome.
    victories.sort((a,b)=>a.time-b.time);
    const wins=victories.length;
    return {build,wins,knockouts,damage:damage/trials,seconds:seconds/trials,
        seed:wins?victories[Math.floor(wins/2)].seed:closest.seed};
}
self.onmessage=({data:{models,accessory,focus}})=>{
    try{
        if(!Array.isArray(models)||!models.length||models.length>10||
            new Set(models).size!==models.length||
            models.some(i=>!Number.isInteger(i)||i<1||i>DungeonPatterns.families.length))
            throw new Error('Invalid family selection');
        let done=0;
        for(const model of models)for(let rank=0;rank<5;rank++){
            const id=(model-1)*5+rank;
            const results=RangerBuilds.builds.map(b=>({...sample(id,RangerBuilds.compose(b.id,accessory,focus)),build:b.id}));
            self.postMessage({type:'row',id,results,done:++done,total:models.length*5,trials});
        }
    }catch(error){
        self.postMessage({type:'error',message:error.message});
    }
};
