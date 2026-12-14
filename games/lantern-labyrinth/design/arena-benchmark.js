// From lantern-labyrinth: node design/arena-benchmark.js [seed] [minimum appearances]
// Timings include schedule, combat and standings, without browser or worker startup.
const Sim=require('../arena-sim.js'), League=require('../arena-league.js');
const Teams=require('../arena-teams.js'), Patterns=require('../patterns.js');
const seed=Number(process.argv[2]??19), games=Number(process.argv[3]??100);
let fights=0;
function report(format,rows,total,ms){
    fights+=total;
    const {id,elo}=rows[0], name=Patterns.families[Math.floor(id/5)].names[id%5];
    console.log(format,total+' fights',rows[0].wins+rows[0].losses+' appearances per form',
        Math.round(ms)+' ms',name,elo+' Elo');
}
const start=performance.now();
const ids=Array.from({length:League.size},(_,i)=>i);
const singles=League.standings(ids);
for(const match of League.pairs(ids,seed)){
    const s=Sim.create(match.ids,match.seed,false);
    while(s.winner===null)Sim.step(s);
    singles.record(s);
}
const board=singles.snapshot();
console.log('Node',process.version,'seed',seed);
report('1v1',board.rows,board.done,performance.now()-start);
for(const format of ['2v2','3v3','5v5','1v3','hero']){
    const result=Teams.run({format,games,seed});
    report(format,result.rows,result.done,result.ms);
    if(format==='hero')console.log('AI hero wins',(100*result.hero.wins/result.total).toFixed(1)+'%');
    if(format==='1v3'){
        const wins=result.rows.reduce((sum,r)=>sum+r.wins,0);
        console.log('Mob appearances per form',result.mobs[0].wins+result.mobs[0].losses,'· Elite wins',(100*wins/result.total).toFixed(1)+'%');
    }
}
console.log('Total',fights+' fights',Math.round(performance.now()-start)+' ms');
