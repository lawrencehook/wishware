// CLI and Studio use the same opponent sample for each policy.
if(typeof module==='object')module.exports=id=>runTrials(id,require('./maze'),require('./arena-sim'));
else{
    importScripts('maze.js','patterns.js','combat-rules.js','arena-sim.js');
    self.onmessage=({data:id})=>self.postMessage(runTrials(id,MazeWorld,ArenaSim));
}
function runTrials(id,MazeWorld,ArenaSim){
    const outcomes=['basic','tactical','predictive','cooperative'].map(mode=>{
        const rand=MazeWorld.random('studio-v1');
        function win(ids,seed,split){
            const state=ArenaSim.create(ids,seed,false,split);
            ArenaSim.setFrogAI(state,0,mode);
            while(state.winner===null)ArenaSim.step(state);
            return Number(state.winningTeam===0);
        }
        let duels=0,groups=0;
        // Sample without replacement across all families and ranks.
        const draw=MazeWorld.random('studio-duels'),pool=Array.from({length:185},(_,i)=>i);
        for(let i=0;i<100;i++)duels+=win([id,pool.splice(Math.floor(draw()*pool.length),1)[0]],103+i,0);
        for(let i=0;i<100;i++)groups+=win([id,...Array.from({length:5},()=>Math.floor(rand()*185))],800+i,3);
        return {mode,duels,groups};
    });
    return outcomes;
}
