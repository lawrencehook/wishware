'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Coach=require('../combat-coach');
const Arts=require('../arts');

function room(){
    const run=new Run(Floor.create('bell-lesson',5),5);
    const bell=run.bronzeToll;
    run.spawnClock=Infinity;
    run.enemies=[bell];
    const p={x:bell.x-5.8,z:bell.z,y:0};
    const tick=(dt=1/30)=>run.update(dt,p);
    function advance(seconds){
        for(let left=seconds;left>1e-8;left-=1/30)tick(Math.min(left,1/30));
    }
    tick();
    assert.equal(run.bellStage,1);
    run.hurtEnemy(bell,Math.ceil(bell.health/3),true,p,'balanced');
    assert.equal(bell.echoClock,0);
    assert.ok(!run.fire);
    advance(.22);
    const field=run.fire;
    assert.equal(field?.kind,'Refrain');
    assert.equal(field.id,bell.id);
    return {run,bell,p,tick,advance,field};
}

test('the arch stays clear on patrol and the keeper still holds the exit',()=>{
    for(const depth of [1,2,3,4,5,7,10,15,30]){
        const run=new Run(Floor.create('patrol-'+depth,depth),depth);
        const g=run.enemies.find(e=>e.tier==='guardian');
        const [x,z]=run.maze.exit.map(n=>n*3.2);
        assert.ok(run.sealed);
        assert.ok(run.canStand(g.x,g.z,g.radius));
        assert.ok(Math.hypot(g.x-x,g.z-z)>=3);
        const p={x:run.maze.start[0]*3.2,z:run.maze.start[1]*3.2,y:0};
        run.enemies=[g];run.spawnClock=Infinity;
        let out=false,back=false;
        for(let i=0;i<360;i++){
            run.update(1/30,p);
            assert.ok(Math.hypot(g.x-x,g.z-z)>3,depth+' · moved into the arch');
            if(g.returning)out=true;
            if(out&&!g.returning)back=true;
        }
        assert.ok(out&&back,depth+' · patrol visits both stations');
    }
});

test('the bronze band has a safe middle and a safe outside, with real damage and cover',()=>{
    for(const choice of ['in','out','hold','cover','chime']){
        const {run,bell,p,field,advance}=room();
        const {x,z,radius,inner,next}=field;
        assert.ok(field.initial&&next-run.time>1.45);
        assert.ok(!run.inFire({x:x-inner+.01,z}));
        assert.ok(run.inFire({x:x-inner-.01,z}));
        assert.ok(run.inFire({x:x-radius+.01,z}));
        assert.ok(!run.inFire({x:x-radius-.01,z}));
        if(choice==='in')p.x=x-1.9;
        if(choice==='out')p.x=x-radius-.5;
        if(choice==='cover')run.clearLine=()=>false;
        if(choice==='chime'){
            assert.ok(Arts.canDispel(run,p));
            const hp=bell.health;
            assert.ok(Arts.perform(run,'pulse',p,0));
            assert.equal(run.fire,null);
            assert.equal(hp-bell.health,field.damage);
            assert.equal(run.events.filter(e=>e.type==='dispel'&&e.kind==='Refrain').length,1);
        }
        if(choice==='hold'){
            const hp=bell.health;
            run.hurtEnemy(bell,12,true,p,'balanced');
            assert.equal(bell.health,hp-12);
        }
        advance(next-run.time-.01);
        assert.equal(run.health,run.maxHealth);
        if(choice!=='chime'){
            assert.equal(run.fire,field);
            assert.deepEqual([bell.x,bell.z],[x,z]);
        }
        advance(.02);
        assert.equal(run.fire,null);
        assert.equal(run.maxHealth-run.health,choice==='hold'?field.damage:0);
        advance(.3);
        assert.equal(run.events.filter(e=>e.type==='challenge'&&e.kind==='Refrain').length,1);
    }
});

test('silencing the bell by either route cancels the band and its remaining damage',()=>{
    for(const way of ['slay','two seals']){
        const {run,bell,p,advance}=room();
        if(way==='slay')run.hurtEnemy(bell,bell.health,false,p);
        else{
            run.openChest(run.chests[0]);
            assert.ok(run.fire);
            run.openChest(run.chests[2]);
        }
        assert.equal(run.fire,null);
        assert.ok(!run.exitLocked);
        advance(1.6);
        assert.equal(run.maxHealth,run.health);
    }
});

test('the cue changes when crossing the inner and outer rim, or when Chime is available',()=>{
    const {run,field,p,advance}=room();
    advance(.72);
    assert.match(Coach.refrainHint(run,p),/Back away or Chime/);
    assert.match(Coach.cue(run,p),/Chime/);
    run.pulseWait=3;
    assert.match(Coach.cue(run,p),/Back away/);
    p.x=field.x-3;
    assert.match(Coach.cue(run,p),/Close in/);
    p.x=field.x-2;
    assert.equal(Coach.cue(run,p),'');
    assert.match(Coach.refrainHint(run,p),/Hold close/);
    p.x=field.x-7;
    assert.equal(Coach.cue(run,p),'');
    assert.match(Coach.refrainHint(run,p),/Stay outside/);
    p.x=field.x-18;
    assert.equal(Coach.refrainHint(run,p),'');
    advance(1);
    assert.equal(Coach.refrainHint(run,p),'');
});
