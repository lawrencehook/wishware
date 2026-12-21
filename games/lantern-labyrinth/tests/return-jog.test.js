'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Jog=require('../return-jog'),Home=require('../homecoming-run'),report=require('../homecoming-results');
const Floor=require('../campaign-floor'),Pilot=require('../dungeon-pilot');
const Combat=require('../combat'),Maze=require('../maze');
const dt=1/30;

function lane(){
    const jog=Jog.create(),p={x:0,z:20},trail={home:true,cells:[[0,6],[0,5],[0,4]]};
    const run={health:100,depth:1,time:1,maze:{start:[0,0],doors:[]},arrows:[],enemies:[],clearLine:()=>true};
    const tick=(forward=1,strafe=0,yaw=0,path=trail,blocked=false)=>jog.factor(run,p,dt,forward,strafe,yaw,path,blocked);
    function warm(){for(let i=0;i<60;i++)tick();assert.equal(tick(),1.6)}
    return {run,jog,p,tick,warm};
}

test('only sustained forward input on the marked return bearing earns a gradual jog',()=>{
    const {tick,jog,warm}=lane();
    for(let i=0;i<44;i++)assert.equal(tick(),1);
    tick();
    const ramp=tick();
    assert.ok(ramp>1&&ramp<1.6);
    for(const args of [[0],[-1],[1,.5],[1,0,Math.PI/2],[1,0,0,null],
        [1,0,0,{home:false,cells:[[0,6],[0,5]]}],[1,0,0,{home:true,cells:[[0,6]]}],
        [1,0,0,undefined,true]]){
        warm();
        assert.equal(jog.active,true);
        assert.equal(tick(...args),1);
        assert.equal(jog.active,false);
        assert.equal(tick(),1);
    }
    warm();
    jog.reset();
    assert.equal(jog.active,false);
    assert.equal(tick(),1);
});

test('combat, hazards, blind corners, gates and stairs interrupt jogging immediately',()=>{
    for(const state of [{drawYaw:0},{actionWait:.1},{cooldown:.1},{hitGraceUntil:1.5},
        {arrows:[{}]},{tonguePull:{}},{fire:{}},{health:0},{depth:0}]){
        const {run,warm,tick}=lane();
        warm();
        Object.assign(run,state);
        assert.equal(tick(),1);
    }
    for(const enemy of [{alert:.01},{search:true},{tell:{}},{signal:{}},{chargePhase:'windup'},
        {markClock:1},{bellClock:1},{echoClock:1},{dash:true},{beat:1},{x:19}]){
        const {run,warm,tick}=lane();
        warm();
        run.enemies.push({health:1,x:60,z:20,...enemy});
        assert.equal(tick(),1);
    }
    const {run,p,warm,tick}=lane();
    run.clearLine=()=>false;
    run.enemies=[{health:1,x:19,z:20},{health:0,x:1,z:20,alert:1}];
    warm();
    run.enemies[0].x=13;
    assert.equal(tick(),1);
    run.enemies=[];
    warm();
    run.maze.doors=[{x:0,z:5,open:false}];
    assert.equal(tick(),1);
    run.maze.doors[0].open=true;
    warm();
    p.y=.5;
    assert.equal(tick(),1);
    p.y=0;
    warm();
    p.z=5;
    assert.equal(tick(1,0,0,{home:true,cells:[[0,2],[0,1]]}),1);
});

test('the opt-in pilot walks the same outbound leg, then jogs collision-free only between encounters',()=>{
    for(const target of ['nearest','guarded','guardian']){
        const walk=Home.trial('ranger',0,{target});
        assert.equal(walk.stats.jogSeconds,0);
        assert.deepEqual(Home.trial('ranger',0,{target,jog:false}).stats,walk.stats);
        const map=Floor.create(Pilot.seed(1,0),1),run=new Combat.Run(map,1);
        const p={x:map.start[0]*3.2,y:0,z:map.start[1]*3.2};
        const agent=Home.create(run,'ranger',{target,jog:true}),s=agent.stats;
        let fast=0;
        while(!s.done){
            const before={...p},speed=run.travelSpeed(p);
            const step=agent.tick(p,dt),events=run.drainEvents();
            const distance=Math.hypot(p.x-before.x,p.z-before.z);
            assert.ok(distance<=speed*dt*(s.jogging?1.6:1)+1e-7);
            if(!s.jogging)continue;
            fast+=dt;
            assert.equal(s.leg,'return');
            assert.ok(s.found&&s.seconds>s.foundAt+1.49);
            assert.ok(!step.target&&!step.shot&&!step.art);
            assert.ok(!events.some(e=>e.type==='damage'));
            assert.equal(Maze.contourHit(map.grid,before,p,3.2),Infinity);
            assert.ok(run.canStand(p.x,p.z,.32));
        }
        assert.ok(fast>0&&fast===s.jogSeconds);
        assert.equal(s.foundAt,walk.stats.foundAt);
        assert.equal(s.outcome,'safe');
        assert.ok(s.seconds<walk.stats.seconds);
        assert.deepEqual(agent.record,walk.record);
    }
});

test('paired report counts only villages with two safe returns when comparing time',()=>{
    assert.equal(report.seeds,100);
    for(const target of ['nearest','guarded','guardian'])for(const policy of ['ranger','spam']){
        const walk=(target==='nearest'?report:report[target])[policy];
        const jog=(target==='nearest'?report.jog:report.jog[target])[policy];
        assert.equal(jog.safe+jog.noFind+jog.retained+jog.timeout,100);
        assert.equal(jog.foundAt,walk.foundAt);
        assert.equal(jog.found,walk.found);
        assert.equal(jog.pairedSafe,walk.safe-jog.changed.filter(row=>row.walk==='safe').length);
        assert.equal(jog.pairedSafe,jog.safe-jog.changed.filter(row=>row.jog==='safe').length);
        assert.equal(jog.pairedSavedSeconds===null,jog.pairedSafe===0);
        for(const row of [walk,jog])assert.equal(row.safeReturnSeconds===null,row.safe===0);
        if(jog.pairedSafe&&!jog.changed.length){
            assert.ok(Math.abs(walk.safeReturnSeconds-jog.safeReturnSeconds-jog.pairedSavedSeconds)<.02);
        }
        for(const row of jog.changed){
            assert.equal(Home.trial(policy,row.seed,{target}).stats.outcome,row.walk);
            assert.equal(Home.trial(policy,row.seed,{target,jog:true}).stats.outcome,row.jog);
        }
    }
});
