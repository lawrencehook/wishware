const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const far={x:-100,z:-100,y:0};

test('quiet pairs share reachable caches on the first three floors without replacing authored encounters',()=>{
    for(let depth=1;depth<=3;depth++)for(let i=0;i<100;i++){
        const run=new Run(Floor.create(Pilot.seed(depth,i),depth),depth);
        assert.ok(run.roosts.length>0);
        for(const r of run.roosts){
            const pair=run.enemies.filter(e=>e.habitat?.roost===r);
            assert.equal(pair.length,2);
            assert.equal(pair[0].partner,pair[1].id);
            assert.ok(run.canStand(r.x,r.z,.5));
            assert.ok(pair.every(e=>!e.encounter&&!e.crossing&&e.posted));
        }
        if(depth===1)assert.ok(!run.enemies[0].habitat);
    }
    assert.deepEqual(new Run(Floor.create('beyond',4),4).roosts,[]);
});

test('a gatherer gives the keeper a reason to leave its post and inspect a delivery',()=>{
    const run=new Run(Floor.create('quiet',1),1);
    const keeper=run.enemies.find(e=>e.habitat?.role==='keeper');
    const worker=run.enemies.find(e=>e.id===keeper.partner);
    const r=keeper.habitat.roost;
    let carried=false,inspected=false;
    for(let frame=0;frame<300;frame++){
        run.update(.05,far);
        if(worker.habitat.carrying)carried=true;
        if(keeper.habitat.inspected)inspected=true;
        for(const e of [keeper,worker]){
            assert.ok(!e.alert);
            assert.ok(run.canStand(e.x,e.z,e.radius));
            assert.ok(Math.hypot(e.x-e.habitat.homeX,e.z-e.habitat.homeZ)<3.6);
        }
        if(!r.deliveries)assert.equal(keeper.habitat.activity,'watch');
    }
    assert.ok(carried&&inspected&&r.deliveries);
});

test('a distant hit interrupts a delivery immediately and investigation supersedes feeding',()=>{
    const run=new Run(Floor.create('interrupt',1),1);
    let worker;
    for(let frame=0;frame<90&&!worker;frame++){
        run.update(.05,far);
        worker=run.enemies.find(e=>e.habitat?.carrying);
    }
    assert.ok(worker);
    run.hurtEnemy(worker,1,false,far);
    assert.ok(worker.alert>0&&worker.provoked);
    assert.equal(worker.habitat.activity,null);
    assert.equal(worker.habitat.carrying,false);
    const partner=run.enemies.find(e=>e.id===worker.partner);
    run.investigate(partner,worker.patrol);
    run.update(.05,far);
    assert.equal(partner.habitat.activity,null);
    assert.ok(!partner.alert&&partner.search);
});
