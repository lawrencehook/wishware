const test = require('node:test');
const assert = require('node:assert/strict');
const {Run} = require('../combat');
const Floor = require('../campaign-floor');

function setup(depth=2) {
    const run = new Run(Floor.create('lane',depth),depth);
    run.enemies.length=0;
    const [x,z]=run.maze.start;
    const a=run.spawn('hunter',[x,z]), b=run.spawn('hunter',[x,z]);
    run.pair(a,b);
    return {run,a,b,player:{x:a.x+6,z:a.z}};
}

test('A pair splits on sight while respecting individual speed and clearance',()=>{
    const {run,a,b,player}=setup();
    const x=a.x, z=a.z;
    for(let i=0;i<12;i++)run.update(1/30,player);
    assert.ok(a.z<z-.4 && b.z>z+.4);
    for(const e of [a,b]){
        assert.ok(e.x>x);
        assert.ok(Math.hypot(e.x-x,e.z-z)<=e.speed*.4+1e-8);
        assert.ok(run.canStand(e.x,e.z,e.radius));
    }
});

test('A scouting turn uses only the reported cell when the archer is out of sight',()=>{
    function search(offset){
        const {run,a,b}=setup();
        run.enemies.pop();
        run.investigate(a,[a.patrol[0]+2,a.patrol[1]]);
        const player={x:b.x+30,z:b.z+offset};
        for(let i=0;i<12;i++)run.update(1/30,player);
        assert.equal(a.alert,0);
        assert.ok(a.x>b.x && a.z!==b.z);
        return [a.x,a.z];
    }
    assert.deepEqual(search(-10),search(10));
});

test('A trailing hunter breaks away from an ally and reverses if the flank is blocked',()=>{
    const {run,a,b}=setup();
    // Both face east. The leading ally is slightly south of the line.
    a.x+=1.2;
    a.z+=.25;
    const {x,z}=b;
    assert.ok(run.approachLane(b,1,0,6,.06));
    assert.ok(b.z<z && b.x>x);
    const before={x:b.x,z:b.z};
    const canStand=run.canStand.bind(run);
    run.canStand=(x,z,radius)=>z>=before.z && canStand(x,z,radius);
    assert.equal(run.approachLane(b,1,0,6,.06),false);
    assert.deepEqual({x:b.x,z:b.z},before);
    assert.ok(run.approachLane(b,1,0,6,.06));
    assert.ok(b.z>before.z);
});

test('No tactical lane changes during the opening lesson or after the opening campaign',()=>{
    for(const depth of [1,6]){
        const {run,a,player}=setup(depth);
        run.update(1/30,player);
        assert.equal(a.laneUntil,undefined);
    }
});

test('A visible draw prompts a delayed, committed cut without reading arrows',()=>{
    const {run,a,player}=setup(),dt=1/30,z=a.z;
    const step=(visible=true)=>run.evadeDraw(a,dt,player,visible,6);
    run.arrows=[{x:player.x,y:1,z,vx:-32,vy:0,vz:0,hitIds:new Set()}];
    step();
    assert.equal(a.cutStart,undefined);
    run.drawYaw=Math.PI/2;
    step(false);
    assert.equal(a.cutStart,undefined);
    run.drawYaw=0;
    step();
    assert.equal(a.cutStart,undefined);
    run.drawYaw=Math.PI/2;
    assert.equal(step(),false);
    assert.ok(a.cutStart>=run.time+.19);
    run.time=a.cutStart;
    run.drawYaw=null;
    run.arrows=[];
    assert.equal(step(),true);
    assert.ok(Math.abs(Math.abs(a.z-z)-a.speed*dt)<1e-8);
    const first=a.z;
    player.z+=4;
    run.time+=dt;
    assert.equal(step(),true);
    assert.ok((a.z-first)*(first-z)>0);
    run.canStand=()=>false;
    assert.equal(step(),false);
    assert.equal(a.cutUntil,0);
});
