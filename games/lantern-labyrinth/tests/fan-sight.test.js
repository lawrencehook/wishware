const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,THREE:T}=require('./harness');
const {JSDOM}=require('jsdom');
const FanSight=require('../fan-sight');

test('side markers use the raised rest, update on target changes and vanish behind cover or in single mode',t=>{
    const dom=new JSDOM('<div></div>');
    t.after(()=>dom.window.close());
    const anchor=dom.window.document.querySelector('div');
    const camera=new T.PerspectiveCamera(68,1,.06,80);
    camera.position.set(1,1.6,5);camera.updateMatrixWorld(true);
    const aim=new T.Vector3(0,0,-1),sight=FanSight.create(T,anchor),primary={};
    const side={x:2.2,z:-1,height:1.5,health:5,alert:1};
    let calls=0,clear=true;
    const run={health:100,time:0,multishotLevel:1,canStand:()=>true,clearLine:()=>clear,
        forkTargets(origin,dx,dy,dz){
            assert.ok(origin.distanceTo(new T.Vector3(.78,1.28,4.2595))<1e-6);
            assert.ok(Math.abs(Math.hypot(dx,dy,dz)-1)<1e-6);
            calls++;
            return [null,{e:side}];
        }};
    const tick=(p=primary)=>sight.update(run,p,camera,camera.position,aim,7);
    const visible=()=>anchor.querySelectorAll('i:not([hidden])').length;
    for(let i=0;i<20;i++)tick();
    assert.equal(calls,1);assert.equal(visible(),1);
    tick({});assert.equal(calls,2);
    const node=anchor.firstChild;
    run.singleShot=true;tick();assert.equal(visible(),0);assert.equal(calls,2);
    run.singleShot=false;run.cooldown=.4;tick();assert.equal(calls,2);
    run.cooldown=0;run.actionWait=.1;tick();assert.equal(calls,2);
    run.actionWait=0;clear=false;tick();assert.equal(calls,2);assert.equal(visible(),0);
    clear=true;run.time=1;tick();assert.equal(node,anchor.firstChild);
    side.alert=0;tick();assert.equal(visible(),0);
    side.alert=1;side.health=0;tick();assert.equal(visible(),0);
    side.health=10;side.z=15;tick();assert.equal(visible(),0);
    tick(null);assert.equal(visible(),0);
    // A new alert can happen one tick after the camera starts. It should
    // light a bracket immediately, even inside the projection throttle.
    side.z=-1;
    side.alert=0;primary.alert=0;tick();
    const count=calls;
    primary.alert=side.alert=1;tick();
    assert.equal(calls,count+1);assert.equal(sight.bracketed,true);
    sight.hide();
    assert.equal(sight.bracketed,false);
});

test('a redirected arrow reuses its own fletching without changing a later ordinary arrow',t=>{
    const g=openGame({opening:2});
    t.after(()=>g.window.close());
    const {combat,world}=g.api.state;
    const arrow=(id,forked)=>({id,forked,x:1,y:1,z:1,vx:0,vy:0,vz:32});
    const loose=(...shots)=>{
        combat.arrows=shots;g.api.syncCombat();
        return world.children.filter(o=>o.visible&&o.name==='Flying arrow');
    };
    const [a,b]=loose(arrow(1),arrow(2,true));
    assert.notEqual(a.children[0].material.color.getHex(),b.children[0].material.color.getHex());
    loose();
    assert.equal(loose(arrow(3,true))[0],b);
    assert.equal(loose(arrow(4))[0],a);
    assert.equal(world.children.filter(o=>o.name==='Flying arrow').length,2);
});

test('a volley needs two different damaging arrows and two different bodies',()=>{
    const a={hitIds:new Set([3,4]),life:.2},b={hitIds:new Set([3]),life:.3};
    const one=FanSight.follow([a,{hitIds:new Set([5])}]);
    assert.equal(one.confirm(3),false);
    assert.equal(one.confirm(4),false); // pierce
    assert.equal(one.confirm(6),false); // off-volley
    const two=FanSight.follow([a,b]);
    assert.equal(two.confirm(3),false);
    assert.equal(two.confirm(3),false);
    assert.equal(two.confirm(4),true);
    assert.equal(two.expired,false);
    a.life=b.life=0;
    assert.equal(two.expired,true);
});
