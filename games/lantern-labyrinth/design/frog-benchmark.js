// Run with node design/frog-benchmark.js. Each policy sees identical fixtures.
// Change only the first fighter's policy. Opposing frogs use the production default.
const Sim=require('../arena-sim');
const forms=require('../patterns').families.length*5;
function wins(ids,seed,mode,split=0){
    const s=Sim.create(ids,seed,false,split);
    Sim.setFrogAI(s,0,mode);
    while(s.winner===null)Sim.step(s);
    return Number(s.winningTeam===0);
}
const trials=require('../studio-trials');
for(let rank=0;rank<5;rank++){
    for(const {mode,duels,groups} of trials(25+rank))
        console.log('Rank',rank+1,mode,'· duels',duels+'/100','· 3v3',groups+'/100');
    let same=0;
    for(let i=0;i<100;i++)same+=wins([25+rank,5*i%forms+rank],103+i,'cooperative');
    console.log('Rank',rank+1,'· equal-rank duels',same+'/100');
}
