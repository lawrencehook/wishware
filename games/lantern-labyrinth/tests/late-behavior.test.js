const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('../patterns.js');
const {Run}=require('../combat.js');
const Arts=require('../arts.js');

function room(model,rank=1,depth=P.families[model-1].floor,warehouse=false){
    const grid=Array.from({length:25},(_,z)=>Array.from({length:25},(_,x)=>+(x===0||z===0||z===24||x===24)));
    grid.blocked=new Set();
    const run=new Run({grid,seed:'tells',warehouse:true,start:[12,16],exit:[12,23],rooms:[]},1);
    run.maze.warehouse=warehouse;
    run.maze.roomGrid=[];
    run.depth=depth;
    const e=run.spawnStudy(model,rank,[12,12]);
    const p={x:e.x,z:e.z+2.5,y:0};
    const act=(dt=.03,visible=true)=>P.act(run,e,dt,p,visible,Math.hypot(e.x-p.x,e.z-p.z));
    const cast=()=>{e.attack=0;act();assert.ok(e.tell,e.name)};
    e.lastSeen=[12,13];
    cast();
    return {run,e,p,cast,act};
}

test('the tin march calls two idle witnesses to the old cell, never granting sight',()=>{
    const {run,e,p,act}=room(20);
    const allies=[10,11,13,14].map(x=>run.spawn('wanderer',[x,12]));
    allies[0].alert=1;
    e.lastSeen=[13,13];p.x+=3;
    act(2);
    assert.equal(allies.filter(a=>a.search).length,2);
    assert.ok(!allies[0].search);
    for(const a of allies.filter(a=>a.search)){
        assert.deepEqual(a.search.goal,[12,13]);
        assert.ok(!a.alert);
    }
});

test('owl gaze alternates holding the safe eye and escaping a full disc',()=>{
    const {e,p,act,cast,run}=room(18);
    assert.equal(P.inside(e.tell,p),false);
    assert.equal(P.inside(e.tell,{...p,x:p.x+2}),true);
    const hp=run.health;
    act(2);
    assert.equal(run.health,hp);
    cast();
    assert.equal(P.inside(e.tell,p),true);
    p.x+=2;
    act(2);
    assert.equal(run.health,hp);
});

test('the kite gives a fresh warning then doubles back to takeoff without retargeting',()=>{
    const {run,e,p,act}=room(23);
    const origin=e.z,hp=run.health;
    p.x+=3;
    act(2);act(.3);act();
    assert.equal(e.tell.word,'return');
    assert.ok(e.tell.remaining>=.8);
    assert.equal(e.tell.z,origin);
    assert.equal(P.inside(e.tell,p),false);
    const apex=e.z;
    act(2);act(.3);
    assert.ok(e.z<apex);
    assert.equal(run.health,hp);
    assert.equal(e.sequence,1);
});

test('the stilt wake is anchored to takeoff, jumpable and cancelled by loss of sight',()=>{
    const {e,p,act}=room(17);
    const origin=e.z;
    p.x-=2;
    act(2);act(.3);act();
    assert.equal(e.tell.z,origin);
    assert.equal(P.inside(e.tell,{x:e.x,z:origin+2}),true);
    assert.equal(P.inside(e.tell,{x:e.x,z:origin+2,y:.5}),false);
    act(.04,false);
    assert.equal(e.tell,null);
});

test('bat embers stay at the old mark and can be dispelled, never replacing another field',()=>{
    const {run,p,act,cast}=room(31);
    const old={...p};
    p.x+=3;
    act(2);
    const field=run.fire;
    assert.ok(field.next>=run.time+1);
    assert.ok(Arts.canDispel(run,old));
    assert.ok(!run.inFire(p));
    cast();act(2);
    assert.equal(run.fire,field);
});

test('a stag that overshoots into rock is vulnerable and never tunnels through it',()=>{
    const {e,p,act,run}=room(12);
    const wall=p.z+.1;
    run.maze.canStand=(x,z)=>z<wall;
    p.x+=3;
    act(2);act(.3);
    assert.ok(e.z<wall);
    assert.ok(e.stagger>1);
    assert.equal(e.dash,null);
});

test('all thirty dungeon scores finish, and training or pre-debut openers keep the base tell',()=>{
    for(const id of [12,17,18,20,23,31])for(let rank=1;rank<=5;rank++){
        const f=P.families[id-1];
        for(const {e,p} of [room(id,rank,15),room(id,rank,99,true)]){
            const original=e.tell;
            P.start(e,f,p,2.5);
            assert.deepEqual(original,e.tell);
        }
        const {act,e,run}=room(id,rank);
        for(let i=0;i<400&&!e.sequence;i++){
            e.attack-=.05;
            run.health=run.maxHealth;
            act(.05);
        }
        assert.equal(e.sequence,1,e.name);
    }
});

test('pups overlap only with pack mates in the two dens',()=>{
    for(const [depth,model,allowed] of [[8,4,true],[14,4,true],[7,4,false],[8,9,false]]){
        const {e,run,p}=room(model,1,depth);
        e.pack=true;
        const pup=run.spawnStudy(4,1,[12,12]);
        pup.attack=0;pup.pack=true;
        P.act(run,pup,.04,p,true,2.5);
        assert.equal(!!pup.tell,allowed);
    }
});
