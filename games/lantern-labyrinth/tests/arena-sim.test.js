const {test}=require('node:test');
const assert=require('node:assert/strict');
const Sim=require('../arena-sim.js');
const Patterns=require('../patterns.js');

function play(ids,seed,record=true){
    const s=Sim.create(ids,seed,record);
    while(s.winner===null&&s.tick<Sim.limit/Sim.dt)Sim.step(s);
    assert.ok(Number.isInteger(s.winner)&&s.fighters[s.winner].hp>0);
    assert.ok(s.time<=Sim.limit);
    return s;
}

test('recording events does not change combat or bracket replay',()=>{
    const ids=[29,89,154,74,113,123,171,182];
    const a=play(ids,93),b=play(ids,93,false),c=play(ids,93);
    assert.deepEqual(a.fighters,b.fighters);
    assert.deepEqual(a.events,c.events);
    assert.equal(a.winner,b.winner);
    assert.equal(a.time,b.time);
    assert.equal(b.events.length,0);
    assert.equal(a.events.at(-1).kind,'win');
    const tick=a.tick;
    Sim.step(a);
    assert.equal(a.tick,tick);
});

test('every form fights inside the arena using dungeon warnings and complete damage accounting',()=>{
    for(let id=0;id<185;id++){
        const s=Sim.create([id,(id+47)%185],id);
        const e=s.fighters[0],f=Patterns.families[e.model-1];
        assert.equal(e.name,f.names[id%5]);
        let first;
        while(s.winner===null&&s.tick<Sim.limit/Sim.dt){
            Sim.step(s);
            if(e.tell&&!first){
                first=e.tell.word;
                assert.ok(Patterns.beats[first]);
                assert.ok(e.tell.duration>0&&e.tell.radius>e.tell.inner);
                assert.ok(Number.isFinite(e.tell.fromX+e.tell.fromZ+e.tell.x+e.tell.z));
            }
            assert.ok(Math.hypot(e.x,e.z)<=Sim.radius-e.radius+1e-6);
            assert.ok(Number.isFinite(e.heading+e.y));
        }
        assert.ok(first,e.name);
        if(e.pattern)assert.equal(first,f.scores[id%5][0]);
        assert.notEqual(s.winner,null);
        assert.equal(e.damage,s.fighters[1].taken);
        for(const stat of ['hits','uses','damage']){
            assert.equal(e[stat],Object.values(e.abilities).reduce((n,m)=>n+m[stat],0));
        }
    }
});

test('ranked frog, owl and bat attacks have different secondary effects',()=>{
    const duel=id=>Sim.create([id,25],3);
    const frog=duel(27),owl=duel(87),bat=duel(152);
    bat.fighters[0].hp-=20;
    for(const s of [frog,owl,bat]){
        const e=s.fighters[0],target=s.fighters[1];
        target.attack=10;
        for(let i=0;i<140&&(!e.hits||e===bat.fighters[0]&&!e.abilities.dive?.hits);i++)Sim.step(s);
        assert.ok(e.hits);
    }
    assert.ok(frog.fighters[1].slow>0&&frog.fighters[1].x<4);
    assert.ok(owl.fighters[1].slow>1);
    assert.ok(bat.events.some(ev=>ev.kind==='heal'&&ev.word==='dive'));
});

test('an immobile standoff goes to the healthier fighter on points',()=>{
    const s=Sim.create([25,25],7);
    s.fighters.forEach(e=>e.attack=100);
    s.fighters[0].hp--;
    for(let i=0;i<Sim.limit/Sim.dt;i++)Sim.step(s);
    assert.equal(s.winner,1);
    assert.equal(s.timeout,true);
    assert.throws(()=>Sim.create([0,185]));
    assert.throws(()=>Sim.create([0]));
});
