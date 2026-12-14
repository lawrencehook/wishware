const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');

function fixture(tier,depth=2) {
    const run=new Run(Floor.create('opening',depth),depth);
    run.enemies.length=0;
    const foe=run.spawn(tier,run.maze.start);
    foe.attack=0;
    const p={x:foe.x+5,z:foe.z};
    return {run,foe,p};
}
test('Patrol attacks require line of sight and respect the opening lesson',()=>{
    const {run,foe,p}=fixture('hunter',1);
    run.update(.05,p);
    assert.ok(!foe.tell);
    run.pastOpening=true;
    const clear=run.clearLine.bind(run);
    run.clearLine=()=>false;
    run.update(.05,p);
    assert.ok(!foe.tell);
    run.clearLine=clear;
    run.update(.05,p);
    assert.equal(foe.tell?.label,'Hook throw');
});
test('A hunter locks each throw separately and cover stops a follow-up',()=>{
    const {run,foe,p}=fixture('hunter');
    run.update(.05,p);
    assert.equal(foe.tell.z,p.z);
    p.z+=2;
    run.answerStep(foe,p,.7);
    assert.equal(run.health,run.maxHealth);
    assert.equal(foe.tell.z,p.z);
    assert.equal(foe.tell.label,'Second hook');
    run.clearLine=()=>false;
    run.answerStep(foe,p,.7);
    assert.equal(run.health,run.maxHealth);
    assert.equal(foe.tell,null);
});
test('Sentinel aftershock stays on the original mark and a partner waits their turn',()=>{
    const {run,foe,p}=fixture('sentinel');
    const ally=run.spawn('hunter',run.maze.start);
    ally.attack=0;
    run.update(.05,p);
    assert.equal(foe.tell.label,'Stone burst');
    assert.ok(!ally.tell);
    const z=p.z;
    p.z+=2.5;
    run.answerStep(foe,p,1);
    assert.equal(foe.tell.label,'Aftershock');
    assert.equal(foe.tell.z,z);
    assert.equal(run.health,run.maxHealth);
    p.z=z;
    run.answerStep(foe,p,1.2);
    assert.ok(run.health<run.maxHealth);
    assert.equal(foe.tell,null);
});

test('patrol attacks give a fixed warning, stay in place after release and permit a sidestep',()=>{
    const {run,foe,p}=fixture('hunter');
    foe.posted=true;
    assert.ok(run.supportFire(foe,p,5));
    const f=run.fire;
    assert.ok(f.next-run.time>=1);
    const hp=run.health;
    run.burn(p);
    assert.equal(run.health,hp);
    run.hurtEnemy(foe,foe.health);
    run.time=f.next;
    run.burn({x:p.x,z:p.z+3});
    assert.equal(run.health,hp);
    run.time=f.next;
    run.burn(p);
    assert.equal(run.health,hp-foe.damage);
    run.time=f.next;
    run.clearLine=()=>false;
    run.burn(p);
    assert.equal(run.health,hp-foe.damage);
    assert.equal(run.fire,null);
});
