const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const Sight=require('../dungeon-sight');
const at=([x,z])=>({x:x*3.2,z:z*3.2,y:0});
const floor=(d,i)=>new Run(Floor.create(Pilot.seed(d,i),d),d);
const roaming=e=>e.tier==='sentinel'&&!e.posted&&!e.crossing;
const range=(p,e)=>Math.hypot(p.x-e.x,p.z-e.z);

test('Twin Moons frames the spare patrol and the lone scout safely even in portrait',()=>{
    let paired=0;
    for(let i=0;i<100;i++){
        const run=floor(1,i),p=at(run.maze.start),camera=Sight.create(run,'narrow');
        const scout=run.enemies[0],guard=run.enemies.find(roaming);
        assert.equal(scout.tier,'wanderer');
        assert.equal(run.enemies.filter(e=>e.crossing).length,2);
        const arrival=run.maze.rooms.find(r=>r.kind==='arrival');
        for(const e of guard?[scout,guard]:[scout]){
            assert.ok(run.canStand(e.x,e.z,e.radius));
            const bearing=Math.atan2(p.x-e.x,p.z-e.z);
            assert.ok(Math.abs(camera.yaw-bearing)+Math.asin(e.radius/range(p,e))<camera.angle,
                'full body radius on the phone at the stairs, trial '+i);
            assert.ok(range(p,e)>e.notice&&camera.sees(p,e)&&run.clearLine(p,e),'clear start on trial '+i);
            assert.ok(!arrival.cells.some(([x,z])=>x===Math.round(e.x/3.2)&&z===Math.round(e.z/3.2)));
        }
        if(guard){
            paired++;
            assert.ok(range(p,guard)<range(p,scout)&&range(guard,scout)>5);
        }
        for(let tick=0;tick<150;tick++){
            run.update(1/30,p);
            assert.ok(!run.enemies.some(e=>e.alert),'idle aggro on trial '+i);
        }
        assert.equal(run.health,run.maxHealth);
    }
    assert.ok(paired>0&&paired<100);
});

test('a surprise arrow staggers the roaming scarab and a second arrow interrupts its charge',()=>{
    // Some layouts draw only a lookout. Check the response on every roll
    // where the optional escort is visible from the stairs.
    let paired=0;
    for(let i=0;i<100;i++){
        const run=floor(1,i),guard=run.enemies.find(roaming);
        if(!guard)continue;
        paired++;
        interrupt(run,guard);
    }
    assert.ok(paired>0&&paired<100);
});

function interrupt(run,guard){
    const p=at(run.maze.start);
    assert.ok(!guard.alert);
    const hp=guard.health,damage=run.damage;
    function shoot(){
        // A center shot can clip the head when the scarab ducks into its
        // charge. Aim at the low shell to test two ordinary body hits.
        const x=guard.x-p.x,z=guard.z-p.z,y=guard.height*.30-1.4+1.5*(range(guard,p)/32)**2;
        const length=Math.hypot(x,y,z),before=guard.health;
        assert.ok(run.shoot({...p,y:1.4},{x:x/length,y:y/length,z:z/length}));
        for(let i=0;i<25&&guard.health===before;i++)run.update(1/30,p);
        assert.equal(guard.health,before-damage);
        assert.ok(guard.stagger>0&&guard.alert>0);
        assert.equal(guard.chargePhase,'idle');
    }
    shoot();
    for(let i=0;i<25&&guard.chargePhase==='idle';i++)run.update(1/30,p);
    assert.equal(guard.chargePhase,'windup');
    assert.ok(guard.chargeClock>.7);
    const lane=[guard.chargeX,guard.chargeZ];
    p.x+=.5;
    run.update(1/30,p);
    assert.deepEqual([guard.chargeX,guard.chargeZ],lane);
    shoot();
    assert.ok(guard.chargeCooldown>1.8);
    assert.equal(guard.health,hp-2*damage);
    assert.equal(run.health,run.maxHealth);
}

test('the spring watch places a stronger escort nearer the F2 approach',()=>{
    let escorted=0;
    for(let i=0;i<100;i++){
        const run=floor(2,i),entrance=at(run.entryRoute[4]);
        const keeper=run.enemies.find(e=>e.name==='Spring keeper');
        assert.ok(keeper?.watch);
        const guard=run.enemies.find(e=>e.id===keeper.partner);
        assert.equal(guard.partner,keeper.id);
        if(guard.tier==='wanderer')continue;
        escorted++;
        assert.ok(range(guard,entrance)<=range(keeper,entrance),'backwards pair on trial '+i);
        for(const e of [guard,keeper]){
            assert.ok(run.canStand(e.x,e.z,e.radius));
            assert.equal(range(e,at(e.patrol)),0);
        }
    }
    assert.ok(escorted>0&&escorted<100);
});
