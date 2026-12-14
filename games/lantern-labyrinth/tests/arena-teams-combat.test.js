const {test}=require('node:test');
const assert=require('node:assert/strict');
const Sim=require('../arena-sim.js');

function finish(s){
    while(s.winner===null&&s.tick<Sim.limit/Sim.dt)Sim.step(s);
    assert.ok(s.fighters[s.winner].hp>0);
    assert.equal(s.fighters[s.winner].team,s.winningTeam);
    return s;
}

test('formation splits, replays, target selection and ally support work with repeated form IDs',()=>{
    const ids=[159,57,87,79,27,159,57,87,79,27];
    for(const split of [1,2,3,5]){
        const field=ids.slice(0,split===1?4:split*2);
        const s=Sim.create(field,19,true,split);
        assert.equal(s.split,split);
        assert.equal(s.winningTeam,null);
        for(const e of s.fighters){
            assert.equal(e.team,Number(e.index>=split));
            assert.ok(e.team?e.x>0:e.x<0);
        }
        finish(s);
        const replay=finish(Sim.create(field,19,false,split));
        assert.deepEqual(replay.fighters,s.fighters);
        assert.equal(s.winner,replay.winner);
        assert.equal(replay.events.length,0);
        assert.equal(s.events.at(-1).kind,'win');
        if(!s.timeout)assert.ok(s.fighters.every(f=>f.hp===0||f.team===s.winningTeam));
        for(const event of s.events){
            if(event.target<0)continue;
            const allied=['ward','heal','block'].includes(event.kind);
            assert.equal(s.fighters[event.source].team===s.fighters[event.target].team,allied,event.text);
        }
        for(const f of s.fighters){
            assert.ok(f.survival>0&&f.survival<=s.time);
            assert.ok(f.attention>=0&&f.control>=0&&f.healing>=0&&f.prevented>=0);
        }
    }
});

test('heals, ally wards and interrupted windups are credited to the caster',()=>{
    const s=finish(Sim.create([159,152,87,27,54,19],2,true,3));
    for(const [key,kind] of [['healing','heal'],['prevented','block'],['interrupts','interrupt']]){
        let total=0;
        for(const f of s.fighters){
            const sum=s.events.filter(a=>a.source===f.index&&a.kind===kind&&a.target!==a.source)
                .reduce((n,a)=>n+(kind==='interrupt'?1:a.amount),0);
            assert.equal(f[key],sum);
            total+=sum;
        }
        assert.ok(total>0,key);
    }
    assert.ok(s.fighters[2].control>0);
});

test('points compare starting health fractions and victory needs no last ally standing',()=>{
    const s=Sim.create([25,25,25,25],1,true,1);
    s.fighters.forEach(f=>f.attack=100);
    s.fighters[0].hp-=10;
    s.fighters[3].hp-=31;
    finish(s);
    assert.equal(s.timeout,true);
    assert.equal(s.winningTeam,0);
    const win=Sim.create([25,25,25],1,true,2);
    win.fighters[2].hp=0;
    Sim.step(win);
    assert.equal(win.winningTeam,0);
    assert.ok(!win.timeout);
    for(const split of [-1,3,.5,NaN])assert.throws(()=>Sim.create([1,2,3],1,true,split));
});

test('a 1v1 team split is identical to the original duel',()=>{
    const a=finish(Sim.create([27,152],9)),b=finish(Sim.create([27,152],9,true,1));
    assert.deepEqual(a.fighters,b.fighters);
    assert.deepEqual(a.events,b.events);
});

test('only a solo fighter facing three receives the elite multiplier',()=>{
    const normal=Sim.create([25,25]).fighters[0].maxHp;
    for(const [split,index] of [[1,0],[3,3],[0,-1],[2,-1]]){
        const s=Sim.create([25,25,25,25],1,true,split);
        for(const e of s.fighters){
            assert.equal(e.elite,e.index===index);
            assert.equal(e.maxHp,normal*(e.index===index?3:1));
        }
    }
});

test('Bellwick Ranger uses all four arts and evasions in recorded and headless mob trials',()=>{
    const moves=new Set();
    for(let count=1;count<=5;count++){
        for(let seed=0;seed<12;seed++){
            const ids=[Sim.heroId,...Array.from({length:count},(_,i)=>5*((seed*13+i*7)%37)+2)];
            const s=finish(Sim.create(ids,seed,true,1)),hero=s.fighters[0];
            assert.equal(hero.hero,true);
            assert.equal(hero.elite,false);
            assert.equal(hero.maxHp,100);
            assert.equal(hero.damage,s.fighters.slice(1).reduce((sum,e)=>sum+e.taken,0));
            assert.deepEqual(s.fighters,finish(Sim.create(ids,seed,false,1)).fighters);
            for(const event of s.events)if(!event.source){
                if(event.kind==='cast')moves.add(event.word);
                if(event.kind==='dodge')moves.add('dodge');
            }
        }
    }
    assert.deepEqual(moves,new Set(['dodge','nova','volley','arrow','slash']));
    assert.throws(()=>Sim.create([185,0]));
    assert.throws(()=>Sim.create([0,185],1,true,1));
    assert.equal(Sim.create([185,0,1,2,3,4,5,6,7,8],1,true,1).fighters.length,10);
    assert.throws(()=>Sim.create([185,0,1,2,3,4,5,6,7,8,9],1,true,1));
});

test('rank III specialists can finish a fixed Ranger without relying on decisions',()=>{
    const {families,primaryModels}=require('../patterns');
    for(const model of primaryModels()){
        let knockouts=0;
        for(let seed=301;seed<325;seed++){
            const s=Sim.create([Sim.heroId,model*5-3],seed,false,1);
            const [ranger,monster]=s.fighters;
            assert.deepEqual([ranger.maxHp,ranger.speed,ranger.rank],[100,5,3]);
            const tier=families[model-1].tier;
            assert.equal(monster.maxHp,97+(tier==='sentinel'?11:tier==='guardian'?16:0));
            assert.equal(monster.speed,(tier==='hunter'?3.4:tier==='sentinel'?2.5:2.95)+.24);
            finish(s);
            if(!ranger.hp&&monster.hp>0&&!s.timeout)knockouts++;
        }
        assert.ok(knockouts>0,families[model-1].names[2]+' failed to earn a knockout');
    }
});
