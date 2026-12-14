const {test}=require('node:test');
const assert=require('node:assert/strict');
const Sim=require('../arena-sim.js');

function duel(model){
    const s=Sim.create([Sim.heroId,(model-1)*5+2],19,true,1);
    const [ranger,monster]=s.fighters;
    ranger.attack=10;
    monster.attack=0;
    return {s,ranger,monster};
}

test('counter hunters hold against a fast target but break a passive standoff',()=>{
    for(const model of [6,18]){
        const {s,monster}=duel(model);
        for(let i=0;i<15;i++)Sim.step(s);
        assert.equal(monster.uses,0);
        for(let i=0;i<30;i++)Sim.step(s);
        assert.equal(monster.uses,1);
    }
});

test('Thornhart can raise a guard against a visible shot beyond melee reach',()=>{
    const {s,ranger,monster}=duel(12);
    Sim.step(s);
    assert.equal(monster.tell,null);
    ranger.attack=0;
    Sim.step(s);
    assert.equal(ranger.tell.word,'arrow');
    assert.equal(monster.tell,null);
    Sim.step(s);
    assert.equal(monster.tell,null);
    Sim.step(s);
    assert.equal(monster.tell.word,'guard');
    assert.ok(Math.hypot(monster.x-ranger.x,monster.z-ranger.z)>6);
    assert.ok(Math.hypot(monster.tell.x-ranger.x,monster.tell.z-ranger.z)>monster.tell.radius);
});

test('Ribbon Eel centers its flank on a committed archer and locks the warning',()=>{
    const {s,ranger,monster}=duel(9);
    ranger.x=-2;
    ranger.attack=0;
    Sim.step(s);
    Sim.step(s);
    Sim.step(s);
    const {x,z,word}=monster.tell;
    assert.equal(word,'flank');
    assert.ok(Math.hypot(x-ranger.x,z-ranger.z)<1e-6);
    ranger.z+=2;
    Sim.step(s);
    assert.equal(monster.tell.x,x);
    assert.equal(monster.tell.z,z);
});
