const test=require('node:test');
const assert=require('node:assert/strict');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const {Run}=require('../combat');

// Use a real three-pulse lane on a campaign map. The creature can die
// after casting and the released ground effect still resolves.
function approach(depth=1,policy='ranger',profile){
    const run=new Run(Floor.create(Pilot.seed(depth,0),depth),depth);
    run.enemies=[];
    run.spawnClock=Infinity;
    const start=depth===1?[30,32]:[28,25];
    const p={x:start[0]*3.2,z:start[1]*3.2,y:0};
    const foe=run.spawn(depth===1?'sentinel':'hunter',[start[0]+4,start[1]]);
    foe.posted=true;foe.attack=0;
    assert.ok(run.supportFire(foe,p,12.8));
    assert.equal(run.fire.kind,depth===1?'Fissure':'Volley');
    run.enemies=[];
    run.pulseWait=10;
    const route=[start,[start[0]+4,start[1]]];
    const pilot=Pilot.create(run,policy,{route,profile});
    function advance(ticks){
        for(let i=0;i<ticks;i++){
            pilot.tick(p,1/30);run.drainEvents();
        }
    }
    return {p,run,pilot,advance};
}
test('the fixed Ranger stays clear through all three pulses and then resumes the route',()=>{
    for(const depth of [1,2]){
        const {p,run,pilot,advance}=approach(depth),start={...p};
        advance(64);
        assert.equal(run.fire.pulses,1);
        assert.ok(!run.inFire(p));
        advance(24);
        assert.equal(run.fire,null);
        assert.equal(pilot.stats.damage,0);
        advance(36);
        assert.ok(p.x>start.x);
        assert.equal(p.z,start.z);
    }
});
test('the spam control and timed population returns are unchanged',()=>{
    const spam=approach(1,'spam'),timed=approach(1,'ranger',{reaction:0,side:1});
    spam.advance(64);timed.advance(64);
    assert.ok(timed.run.inFire(timed.p));
    assert.equal(timed.pilot.stats.damage,16);
    assert.equal(spam.pilot.stats.damage,16);
});
test('a dispelled lane no longer holds up the fixed Ranger',()=>{
    const {p,run,pilot,advance}=approach(),start={...p};
    advance(40);
    run.fire=null;
    advance(42);
    assert.ok(p.x>start.x);
    assert.equal(pilot.stats.damage,0);
});
