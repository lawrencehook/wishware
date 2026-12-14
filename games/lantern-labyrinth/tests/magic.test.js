const test=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Arts=require('../arts');

function fixture(tier='sentinel'){
    const run=new Run(Floor.create('refrain',2),2);
    run.enemies.length=0;
    const foe=run.spawn(tier,run.maze.start);
    const p={x:foe.x+5,z:foe.z};
    foe.attack=0;
    foe.posted=true;
    return {run,foe,p};
}

test('Chime turns remaining pulses back on a visible attacker outside the stun radius',()=>{
    const {run,foe,p}=fixture();
    assert.ok(run.supportFire(foe,p,5));
    assert.equal(Arts.reaches(run,'pulse',p,0,foe),false);
    assert.equal(Arts.canDispel(run,p),true);
    run.time=run.fire.next;
    run.burn(p);
    const hp=run.health,remaining=run.fire.pulses*foe.damage;
    const kind=run.fire.kind;
    assert.equal(Arts.perform(run,'pulse',p,0),4);
    assert.equal(run.fire,null);
    assert.equal(foe.maxHealth-foe.health,remaining);
    assert.equal(run.health,hp);
    assert.deepEqual(run.events.find(e=>e.type==='dispel'),{type:'dispel',id:foe.id,kind});
});

test('only Chime inside an active lane dispels it, with ordinary cooldown and recovery',()=>{
    const {run,foe,p}=fixture();
    run.supportFire(foe,p,5);
    const outside={x:p.x,z:p.z+3};
    assert.equal(Arts.canDispel(run,outside),false);
    assert.ok(Arts.perform(run,'sweep',p,0));
    assert.equal(Arts.perform(run,'pulse',p,0),false);
    Arts.tick(run,.4);
    assert.ok(Arts.perform(run,'pulse',outside,0));
    Arts.tick(run,.4);
    assert.equal(Arts.perform(run,'pulse',p,0),false);
    assert.ok(run.fire);
    assert.equal(foe.health,foe.maxHealth);
});

test('a released field can be cleared after the source dies or retreats behind cover',()=>{
    for(const dead of [true,false]){
        const {run,foe,p}=fixture();
        run.supportFire(foe,p,5);
        if(dead)run.hurtEnemy(foe,foe.health);
        else run.clearLine=(a,b)=>b!==foe;
        const hp=foe.health;
        assert.ok(Arts.canDispel(run,p));
        Arts.perform(run,'pulse',p,0);
        assert.equal(run.fire,null);
        assert.equal(foe.health,hp);
        assert.equal(run.events.filter(e=>e.type==='kill').length,Number(dead));
    }
});

test('a timed Chime silences both beats of an echo and interrupts a remote ground mark',()=>{
    const {run,foe,p}=fixture('guardian');
    Object.assign(foe,{echoClock:.3,echoX:p.x,echoZ:p.z,sustain:true});
    const moth=run.spawn('cinder',run.maze.start);
    Object.assign(moth,{markClock:.2,markX:p.x,markZ:p.z});
    assert.ok(Arts.canDispel(run,p));
    Arts.perform(run,'pulse',p,0);
    assert.equal(foe.echoClock,0);
    assert.equal(foe.sustain,false);
    assert.equal(foe.maxHealth-foe.health,Math.round(foe.damage*.67)*2);
    assert.equal(moth.markClock,0);
    assert.equal(moth.maxHealth-moth.health,moth.damage);
    assert.equal(Arts.canDispel(run,p),false);
});
