const test=require('node:test');
const assert=require('node:assert/strict');
const {Run,TIERS,MARK_DELAY}=require('../combat');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const Arts=require('../arts');

const at=(x,z)=>({x:x*3.2,z:z*3.2,y:0});
const setup=i=>new Run(Floor.create(Pilot.seed(1,i),1),1);
function aimHigh(run,player,enemy){
    const eye=run.aimPoint(enemy,true);
    const x=(eye||enemy).x-player.x,z=(eye||enemy).z-player.z;
    const y=(eye?.y??enemy.height*.85)-1.4+1.5*(Math.hypot(x,z)/32)**2;
    const length=Math.hypot(x,y,z);
    assert.ok(run.shoot({...player,y:1.4},{x:x/length,y:y/length,z:z/length}));
}

test('ordinary scarabs patrol both bridges without crowding the opening shot',()=>{
    for(let i=0;i<100;i++){
        const run=setup(i),p=at(...run.maze.start),first=run.enemies[0];
        const rovers=run.enemies.filter(e=>e.crossing);
        assert.equal(rovers.length,2);
        for(const guard of rovers){
            assert.equal(guard.tier,'sentinel');
            assert.equal(guard.health,TIERS.sentinel.health);
            assert.equal(guard.damage,TIERS.sentinel.damage);
            assert.ok(!guard.ward&&!guard.alert);
        }
        // Hold the opening target still to check the actual projectile path.
        assert.ok(run.clearLine(p,first));
        aimHigh(run,p,first);
        for(let frame=0;frame<20;frame++)run.updateArrows(1/30);
        assert.ok(run.events.some(e=>e.type==='hit'&&e.id===first.id&&e.headshot));
        run.update(1/30,p);
        assert.ok(rovers.every(e=>!e.alert&&!e.search&&!e.tell));
        assert.ok(!run.fire);
    }
});

test('a patrol must witness both the passing shot and shooter after the opening',()=>{
    const run=setup(0),guard=run.enemies.find(e=>e.crossing&&e.x>32*3.2);
    Object.assign(guard,at(40,32));
    const player=at(45,32),near=at(41,32),covered=at(36.2,30.9);
    assert.ok(run.canStand(covered.x,covered.z,.37)&&!run.clearLine(guard,covered));
    assert.ok(Math.hypot(covered.x-guard.x,covered.z-guard.z)<13);
    const sees=p=>run.sense(guard,1/30,p,Math.hypot(guard.x-p.x,guard.z-p.z));
    run.arrows=[near];
    assert.ok(!sees(player));
    run.pastOpening=true;
    assert.ok(!sees(covered));
    assert.ok(!sees(at(47,32)));
    run.arrows=[covered];
    assert.ok(!sees(player));
    run.arrows=[at(45,32)];
    assert.ok(!sees(player));
    assert.ok(!guard.alert&&!guard.provoked);
    run.arrows=[near];
    assert.ok(sees(player)&&guard.provoked);
    assert.deepEqual(guard.lastSeen,[45,32]);
    assert.ok(!guard.sidestep&&!guard.tell);
});

test('a real headshot lands through the alarm, with time to sidestep or ring Chime',()=>{
    for(const side of [-1,0,1]){
        const run=setup(0),guard=run.enemies.find(e=>e.crossing);
        run.enemies=[guard];
        run.pastOpening=true;
        guard.attack=0;
        const p=at(guard.patrol[0]-5,32);
        aimHigh(run,p,guard);
        for(let i=0;i<20;i++)run.update(1/30,p);
        assert.equal(guard.health,guard.maxHealth-2*run.damage);
        assert.equal(run.fire.kind,'Fissure');
        assert.ok(run.fire.next-run.time>.5&&MARK_DELAY>1);
        if(side){
            for(let i=0;i<11;i++){
                p.z+=side*run.speed/30;
                assert.ok(run.canStand(p.x,p.z,.37));
                run.update(1/30,p);
            }
            assert.ok(!run.inFire(p));
            // The second attack marks the new location. An aimed shot
            // during its windup leaves only the original, fixed fissure.
            for(let i=0;i<15&&!guard.tell;i++)run.update(1/30,p);
            assert.equal(guard.tell.label,'Stone burst');
            aimHigh(run,p,guard);
        }else{
            assert.ok(Arts.canDispel(run,p)&&Arts.perform(run,'pulse',p,0));
            assert.ok(!run.fire);
        }
        for(let i=0;i<70;i++)run.update(1/30,p);
        assert.ok(guard.health<=0);
        assert.ok(!run.fire);
        assert.equal(run.health,run.maxHealth);
    }
});
