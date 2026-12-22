const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Run,BELL_RADIUS,ECHO_DELAY}=require('../combat');
const Floor=require('../campaign-floor');
const Arts=require('../arts');

function chamber(depth=5){
    const run=new Run(Floor.create('rowan-'+depth,depth),depth);
    const keeper=run.enemies.find(e=>e.tier==='guardian');
    run.enemies=[keeper];
    run.spawnClock=Infinity;
    const player={x:keeper.x-6.4,z:keeper.z,y:0};
    function step(dt=1/30){run.update(dt,player)}
    function advance(seconds){
        for(let left=seconds;left>1e-8;left-=1/30)step(Math.min(left,1/30));
    }
    return {run,keeper,player,step,advance};
}

test('Bronze Toll opens on actual sight, never on a passing arrow or a passive preview',()=>{
    const {run,keeper,player,step}=chamber();
    assert.equal(keeper.name,'Bronze Toll');
    assert.equal(run.bronzeToll,keeper);
    assert.equal(run.bellStage,0);
    assert.equal(ECHO_DELAY,1.35);
    const near={...player};
    player.x=52*3.2;player.z=29*3.2;
    assert.ok(run.clearLine(keeper,player));
    assert.ok(Math.hypot(keeper.x-player.x,keeper.z-player.z)>keeper.notice);
    run.shoot({x:keeper.x-2,y:1,z:keeper.z},{x:-1,y:0,z:0});
    step();
    assert.equal(run.bellStage,0);
    Object.assign(player,near);
    const line=run.clearLine;
    run.clearLine=()=>false;
    step();
    assert.equal(run.bellStage,0);
    run.clearLine=line;
    run.passive=true;
    step();
    assert.equal(run.bellStage,0);
    run.passive=false;
    step();
    assert.equal(run.bellStage,1);
    assert.equal(keeper.echoClock,ECHO_DELAY);
    assert.equal(keeper.heading,Math.atan2(keeper.x-near.x,keeper.z-near.z),'turn to the point that was marked');
    assert.deepEqual([keeper.echoX,keeper.echoZ],[near.x,near.z]);
});

test('the warning stays fixed for its full duration and respects escape and cover',()=>{
    for(const choice of ['hold','step','cover']){
        const {run,keeper,player,step,advance}=chamber();
        step();
        const {x,z}=player;
        if(choice==='step')player.z+=BELL_RADIUS+.1;
        if(choice==='cover')run.clearLine=()=>false;
        advance(ECHO_DELAY-.01);
        assert.equal(run.health,run.maxHealth);
        assert.deepEqual([keeper.echoX,keeper.echoZ],[x,z]);
        step(.02);
        assert.equal(keeper.echoClock,0);
        assert.equal(run.maxHealth-run.health,choice==='hold'?Math.round(keeper.damage*.67):0);
        run.clearLine=()=>false;
        advance(3);
        run.clearLine=()=>true;
        player.x=keeper.x-6;player.z=keeper.z;
        step();
        assert.equal(run.bellStage,1);
        assert.equal(keeper.echoClock,0,'regaining sight cannot rearm the opener');
    }
});

test('ordinary hits still deal damage, while precision, Longbow and Chime end the echo',()=>{
    for(const counter of ['headshot','heavy','chime']){
        const {run,keeper,player,step,advance}=chamber();
        step();
        run.hurtEnemy(keeper,9,false,player,'quick');
        assert.equal(keeper.health,keeper.maxHealth-9);
        assert.ok(keeper.echoClock>0);
        if(counter==='chime'){
            assert.ok(Arts.canDispel(run,player));
            assert.ok(Arts.perform(run,'pulse',player,0));
            assert.equal(keeper.health,keeper.maxHealth-9-Math.round(keeper.damage*.67));
        }else run.hurtEnemy(keeper,5,counter==='headshot',player,counter==='heavy'?'heavy':'balanced');
        const type=counter==='chime'?'dispel':'interrupt';
        assert.equal(run.events.filter(e=>e.type===type&&e.kind==='Echo').length,1);
        advance(1.6);
        assert.equal(run.health,run.maxHealth);
        assert.equal(keeper.echoClock,0);
        assert.equal(run.bellStage,1);
        assert.ok(run.exitLocked);
    }
});

test('both exit routes quiet the bell immediately, including during the windup',()=>{
    for(const route of ['defeat','before','during']){
        const {run,keeper,player,step}=chamber();
        if(route!=='before')step();
        if(route!=='defeat'){
            assert.ok(run.openChest(run.chests[0]));
            assert.ok(run.exitLocked);
            assert.ok(run.openChest(run.chests[2]));
            step();
            assert.equal(run.exitLocked,false);
            assert.equal(run.bellStage,3);
            assert.equal(keeper.health,keeper.maxHealth);
            assert.equal(keeper.echoClock,0);
        }
        run.hurtEnemy(keeper,keeper.health,false,player,'balanced');
        assert.equal(run.bellStage,2);
        assert.equal(run.exitLocked,false);
        assert.equal(keeper.echoClock,0);
    }
});

test('the opening waits for a clear warning and belongs only to the fifth-floor guardian',()=>{
    const {run,keeper,step}=chamber();
    run.fire={kind:'Volley',next:run.time+1};
    step();
    assert.ok(keeper.seesPlayer);
    assert.equal(run.bellStage,0);
    run.fire=null;
    step();
    assert.equal(run.bellStage,1);
    run.omitGuardian();
    assert.equal(run.bellStage,undefined);
    assert.equal(run.exitLocked,false);
    for(const floor of [1,4,6,7,10,15]){
        const other=chamber(floor);
        assert.equal(other.run.bellStage,undefined);
        assert.equal(other.run.bronzeToll,undefined);
    }
    const warehouse=new Run({warehouse:true},5);
    assert.equal(warehouse.bellStage,undefined);
});
