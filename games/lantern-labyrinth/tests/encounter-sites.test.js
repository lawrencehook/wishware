const test=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');

function setup(depth,seed=0){
    const run=new Run(Floor.create(Pilot.seed(depth,seed),depth),depth);
    const site=run.encounterSite;
    const lead=run.enemies.find(e=>e.id===site.lead),guard=run.enemies.find(e=>e.id===site.guard);
    return {run,site,lead,guard};
}
function trial(depth,x,z){
    const state=setup(depth),{run,lead,guard}=state;
    run.enemies=run.enemies.filter(e=>e===lead||e===guard);
    const player={x:x*3.2,z:z*3.2,y:0};
    return {...state,player,tick:n=>{for(let i=0;i<n;i++)run.update(.05,player)}};
}
test('opening sites use existing enemies, preserve posts and leave the previous route open',()=>{
    for(let depth=1;depth<=3;depth++)for(let i=0;i<100;i++){
        const {run,site,lead,guard}=setup(depth,i);
        assert.equal(site.kind,['','junction','alcove','spiral'][depth]);
        for(const e of [lead,guard]){
            assert.ok(run.canStand(e.x,e.z,e.radius));
            assert.ok(!run.enemies.some(a=>e!==a&&Math.hypot(e.x-a.x,e.z-a.z)<e.radius+a.radius));
        }
        assert.ok(run.canStand(site.x,site.z,.55));
        assert.equal(run.enemies.filter(e=>e.posted).length,14);
        for(const e of run.enemies)if(e.partner)assert.equal(run.enemies.find(a=>a.id===e.partner).partner,e.id);
    }
});
test('bridge lookout has to finish calling before the concealed Sentinel investigates',()=>{
    const {site,lead,guard,tick}=trial(1,25.3,32);
    tick(10);
    assert.ok(lead.signal&&!guard.alert&&!guard.search);
    tick(13);
    assert.ok(site.triggered&&guard.search&&!guard.alert);
});
test('the alcove reserve responds to moth fire at a fixed junction, not the moving Ranger',()=>{
    const {site,guard,tick}=trial(2,39.5,25);
    tick(5);
    assert.ok(!guard.search);
    tick(20);
    assert.ok(site.triggered);
    assert.deepEqual(guard.search.goal,[38,26]);
    assert.equal(guard.alert,0);
});
test('a Wax Pup can flee to its den, but a hit diverts it into combat',()=>{
    for(const hit of [true,false]){
        const {run,site,lead,guard,tick,player}=trial(3,21,35.65);
        tick(8);
        assert.ok(site.warning&&lead.z>37*3.2);
        if(hit)run.hurtEnemy(lead,1,false,player);
        tick(50);
        assert.equal(site.triggered,!hit);
        if(hit)assert.ok(lead.alert&&!guard.alert&&!guard.search);
        else assert.deepEqual(guard.search.goal,[21,38]);
    }
});
