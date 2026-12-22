// From lantern-labyrinth: node design/arena-openings.js [first seed] [open|rim]
// Keep these fixtures independent of rankings and saved progression.
const Arena=require('../arena-sim');
const families=require('../patterns').primaryModels();
const first=Number(process.argv[2]??19),start=process.argv[3]??'open';
if(!Number.isSafeInteger(first)||first<0||first>Number.MAX_SAFE_INTEGER-100||!['open','rim'].includes(start))
    throw new RangeError('Use a nonnegative first seed and open or rim');

function measure(id,seed,counts){
    const s=start==='rim'?Arena.rimTrial(id,seed,false):Arena.create([Arena.heroId,id],seed,false,1);
    const [hero,foe]=s.fighters;
    let stepped=false,resolved=false,close=false;
    while(s.winner===null){
        if(!hero.uses)close=Math.hypot(foe.x-hero.x,foe.z-hero.z)<3;
        Arena.step(s);
        if(hero.uses!==1||resolved)continue;
        if(foe.stepTick===s.tick)stepped=true;
        if(!hero.tell){
            resolved=true;
            counts.first+=Number(hero.hits>0);
            counts.steps+=Number(stepped);
            if(close){counts.close++;counts.closeHits+=Number(hero.hits>0)}
        }
    }
    counts.duels++;
    counts.ko+=Number(s.winner===1&&!s.timeout);
    counts.arrows+=hero.abilities.arrow?.uses||0;
    counts.hits+=hero.abilities.arrow?.hits||0;
}

console.log(start,'· 100 duels per form · Seeds',first,'through',first+99);
const rows=[];
for(let rank=1;rank<=5;rank++){
    const row={duels:0,first:0,steps:0,close:0,closeHits:0,arrows:0,hits:0,ko:0};
    for(const model of families){
        const id=5*(model-1)+rank-1;
        for(let seed=first;seed<first+100;seed++)measure(id,seed,row);
    }
    rows.push(row);
}
const high=Object.fromEntries(Object.keys(rows[0]).map(key=>[key,rows.slice(2).reduce((n,r)=>n+r[key],0)]));
console.table([...rows,high].map((row,i)=>({rank:i===5?'III–V':i+1,...row})));
