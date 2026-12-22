const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../campaign-pilot');
const Arts=require('../arts');
const Combat=require('../combat');

function until(sim,condition,frames=30*1800){
    for(let i=0;i<frames;i++){
        if(condition())return;
        if(sim.done)break;
        sim.step();
    }
    assert.ok(condition(),JSON.stringify(sim.summary()));
}

test('a fresh campaign reaches the refuge on entry to floor 15 with audited coins and skills',()=>{
    const sim=create({seed:0,goal:15});
    const stages=new Set(),stops=new Set();
    const start=sim.run;
    until(sim,()=>{
        stages.add(sim.depth);
        if(sim.stop)stops.add(sim.stop);
        return sim.done;
    });
    const r=sim.summary();
    assert.equal(r.phase,'complete');
    assert.equal(r.cleared,14);
    assert.equal(r.projects,4);
    assert.equal(stages.size,16);
    for(const stop of ['guide','inn','workshop','waygate'])assert.ok(stops.has(stop),stop);
    assert.ok(r.returns>0 && r.chests>0 && r.relics);
    assert.ok(r.spent>0 && r.bowLevel>0 && r.vitalityLevel>0);
    assert.equal(r.earned-r.lost-r.spent,r.coins);
    assert.equal(Arts.spent(sim.run),Arts.earned(sim.run));
    assert.equal(start.coins,0);
    assert.equal(start.archeryXP,0);
    sim.step();
    assert.deepEqual(sim.summary(),r);
});

test('surviving a village trip preserves floor state while death resets enemies and retains earned mastery',()=>{
    const sim=create({goal:5,rule:'checkpoint'});
    until(sim,()=>sim.depth===1);
    const first=sim.run;
    until(sim,()=>sim.phase==='village');
    assert.equal(sim.run.highestDepth,2);
    until(sim,()=>sim.depth===1);
    assert.equal(sim.run,first);
    const xp=first.archeryXP;
    first.coins=19;
    first.health=0;
    until(sim,()=>sim.phase==='village');
    assert.equal(sim.run.coins,14);
    assert.equal(sim.totals.lost,5);
    assert.equal(sim.totals.deaths,1);
    assert.equal(sim.run.archeryXP,xp);
    assert.equal(sim.run.health,sim.run.maxHealth);
    until(sim,()=>sim.depth===1);
    assert.notEqual(sim.run,first);
    assert.notEqual(sim.map.seed,first.maze.seed);
    assert.equal(sim.run.highestDepth,2);
});

test('identical starts replay exactly and purchasable specialist builds spend skill points differently',()=>{
    const options={seed:8,goal:5,build:'melee'};
    const a=create(options),b=create(options);
    until(a,()=>a.done);until(b,()=>b.done);
    assert.deepEqual(a.summary(),b.summary());
    assert.deepEqual(a.log,b.log);
    assert.equal(a.run.bowStyle,'heavy');
    assert.equal(Arts.rank(a.run,1),3);
    assert.equal(a.summary().projects,2);
    assert.ok(a.run instanceof Combat.Run);
    assert.throws(()=>create({seed:100}),RangeError);
    assert.throws(()=>create({build:'unknown'}),RangeError);
});
