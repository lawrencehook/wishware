'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const D=require('../duet-world');
const G=require('../duet-guide');
const Maze=require('../maze'),Town=require('../town');
const {room,town}=D.layout;
const seats=[0,1];
const idle={x:0,z:0,use:false},use={...idle,use:true};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function pair(){
    const world=D.create();
    for(const i of seats)assert.ok(world.join(i));
    return world;
}
function tick(w,a=idle,b=idle){
    w.input(0,a);w.input(1,b);w.step();
}
function until(w,ready,control=G.step,limit=600){
    for(let n=0;n<=limit;n++){
        const s=w.snapshot();
        if(ready(s))return s;
        tick(w,control(s,0),control(s,1));
    }
    assert.fail('Unreached state '+JSON.stringify(w.snapshot()));
}
function toward(s,i,to,held=false){
    const p=s.players[i],goal=s.phase==='town'?to:D.waypoint(p,to,s.doorOpen);
    const d=Math.max(D.speed/D.hz,distance(p,goal));
    return {x:(goal.x-p.x)/d,z:(goal.z-p.z)/d,use:held};
}
function go(w,i,to,hold=false){
    return until(w,s=>distance(s.players[i],to)<.2,(s,j)=>i===j?toward(s,i,to,hold):idle);
}
function tap(w,i){
    tick(w);
    tick(w,i===0?use:idle,i===1?use:idle);
}
const descend=w=>until(w,s=>s.phase==='room');

test('the worker and classic browser scripts run without Three, DOM, network or storage',()=>{
    const scope={};
    for(const file of ['maze','town','duet-world','duet-guide'])
        vm.runInNewContext(fs.readFileSync(require.resolve('../'+file),'utf8'),scope);
    const w=scope.DuetWorld.create();
    w.join(0);w.join(1);
    const won=until(w,s=>s.phase==='won',scope.DuetGuide.step);
    assert.equal(won.players[0].coins,6);
});

test('only valid joined seats can move, and intents cannot edit authority or increase diagonal speed',()=>{
    const w=D.create();
    for(const i of ['0',1.5,-1,2,null])assert.equal(w.join(i),false);
    assert.equal(w.input(0,idle),false);
    assert.ok(w.join(0));assert.equal(w.join(0),false);
    assert.equal(w.input(0,use),false);
    w.step();assert.equal(w.snapshot().tick,0);
    assert.ok(w.join(1));
    const malformed=[null,[],{},true,{x:Infinity,z:0},{x:-2,z:0},{x:0,z:NaN},{x:'1',z:0},
        {...idle,use:1},{...idle,coins:8},{...idle,seat:1},{...idle,phase:'won'}];
    for(const v of malformed){
        w.input(0,{x:1,z:0});
        assert.equal(w.input(0,v),false);
        w.step();
        assert.equal(w.snapshot().players[0].x,town.starts[0].x);
    }
    const copy=w.snapshot();
    copy.players[1].x=0;copy.bells[0]=0;copy.votes.fill(true);
    assert.equal(w.snapshot().players[1].x,town.starts[1].x);
    assert.deepEqual(w.snapshot().bells,[-1,-1]);
    assert.deepEqual(w.snapshot().votes,[false,false]);
    tick(w,{x:1,z:-1});
    assert.ok(Math.abs(distance(w.snapshot().players[0],town.starts[0])-D.speed/D.hz)<1e-10);
    assert.ok(w.leave(1));
    assert.equal(w.leave(1),false);
    const paused=w.snapshot();
    for(let j=0;j<80;j++)tick(w,{x:0,z:1},use);
    assert.deepEqual(w.snapshot(),paused);
    w.join(1);w.step();
    assert.equal(w.snapshot().players[0].x,paused.players[0].x);
    assert.equal(w.snapshot().players[0].z,paused.players[0].z);
});

test('Bellwick uses actual ground collision and a held button cannot ring bells or vote twice',()=>{
    const map=Maze.town(),shell=Town.build(map),w=pair();
    for(let x=0;x<64;x+=1.4)for(let z=0;z<64;z+=1.3)
        assert.equal(D.canStand('town',x,z),Town.canStand(map,shell,x,z,0,D.radius));
    assert.ok(!D.canStand('town',18.56,20.48));
    assert.ok(D.canStand('town',14.4,12.8),'the workshop doorway is open');
    go(w,0,{x:21.1,z:18},true);go(w,0,town.bells[0],true);
    assert.deepEqual(w.snapshot().bells,[-1,-1]);
    tap(w,0);
    go(w,0,town.bells[1]);tap(w,0);
    assert.deepEqual(w.snapshot().bells,[0,-1],'the same ranger cannot take both bells');
    go(w,1,town.bells[1]);tap(w,1);
    assert.deepEqual(w.snapshot().bells,[0,1]);
    go(w,1,town.passage);tap(w,1);
    assert.deepEqual(w.snapshot().votes,[false,true]);
    go(w,1,{x:22.4,z:9.6});
    assert.deepEqual(w.snapshot().votes,[false,false]);
    go(w,1,town.passage);tap(w,1);
    w.leave(0);w.join(0);
    assert.deepEqual(w.snapshot().votes,[false,false]);
    go(w,0,town.passage);tap(w,1);tap(w,0);
    assert.equal(w.snapshot().phase,'room');
    go(w,0,room.lure,true);
    assert.equal(w.snapshot().enemy.lureBy,-1,'the last vote cannot also ring the lure');
    tap(w,0);
    assert.equal(w.snapshot().enemy.lureBy,0);
});

test('a solo rush cannot pass the winch, and two fallen rangers regroup together',()=>{
    const w=pair();descend(w);
    go(w,1,room.winch);tap(w,1);
    for(let n=0;n<18;n++)tick(w,idle,{x:1,z:0});
    const blocked=w.snapshot();
    assert.equal(blocked.doorOpen,false);
    assert.ok(blocked.players[1].x<=room.door.x-room.door.w/2-D.radius);
    const wipe=until(w,s=>s.reset>0,(s,i)=>toward(s,i,room.enemy));
    assert.ok(wipe.players.every(p=>!p.hp));
    w.leave(0);
    for(let n=0;n<120;n++)w.step();
    assert.equal(w.snapshot().reset,wipe.reset);
    w.join(0);
    const retry=until(w,s=>!s.reset,()=>idle);
    assert.ok(retry.players.every((p,i)=>p.hp===2&&distance(p,room.starts[i])===0&&!p.coins));
    assert.equal(retry.doorOpen,false);
    until(w,s=>s.phase==='won');
});

test('the guide revives a fallen partner through ordinary movement and a single use',()=>{
    const w=pair();descend(w);
    until(w,s=>s.enemy.lureBy===0);
    const fallen=until(w,s=>s.players[0].hp===0,()=>idle);
    assert.equal(fallen.doorOpen,false);
    const revived=until(w,s=>s.players[0].hp>0);
    assert.ok(distance(...revived.players)<=D.reach);
    assert.equal(revived.players[0].hp,2);
    assert.ok(revived.players[0].shield>1);
    const won=until(w,s=>s.phase==='won');
    assert.deepEqual(won.players.map(p=>p.coins),[6,6]);
});

test('two simultaneous chest uses and a subsequent reconnect grant exactly one split',()=>{
    const w=pair();
    const open=until(w,s=>s.doorOpen);
    assert.equal(open.enemy.lureBy,0);
    assert.ok(open.enemy.x<=room.line);
    go(w,1,room.chest,true);
    assert.equal(w.snapshot().chestOpen,false,'keeping the winch button down is not a chest press');
    go(w,0,room.chest);
    tick(w,use,use);
    const won=w.snapshot();
    assert.equal(won.phase,'won');
    assert.equal(won.chestOpen,true);
    assert.deepEqual(won.players.map(p=>p.coins),[6,6]);
    w.leave(0);w.join(0);
    for(let i=0;i<20;i++)tick(w,i%2?use:idle,use);
    assert.deepEqual(w.snapshot(),won);
});

test('a marked strike stays fixed through evasion and a pause, then both guides finish identically',()=>{
    const clean=pair(),resumed=pair();
    const first=until(clean,s=>s.enemy?.tell>0);
    const interrupted=until(resumed,s=>s.enemy?.tell>0);
    assert.deepEqual(interrupted,first);
    const aim=first.enemy.aim;
    interrupted.enemy.aim.x=99;
    resumed.leave(1);
    const paused=resumed.snapshot();
    for(let j=0;j<120;j++)tick(resumed,G.step(paused,0),G.step(paused,1));
    assert.deepEqual(resumed.snapshot(),paused);
    resumed.join(1);
    const before=until(resumed,s=>s.enemy.tell>0&&s.enemy.tell<.1);
    assert.deepEqual(before.enemy.aim,aim);
    assert.ok(distance(before.players[0],aim)>D.blast);
    const won=until(resumed,s=>s.phase==='won');
    assert.ok(won.players.every(p=>p.hp===2));
    assert.deepEqual(won,until(clean,s=>s.phase==='won'));
});

test('100 delayed handoffs through the regular inputs can all finish, including a rescue',()=>{
    let rescued=0;
    for(let trial=0;trial<100;trial++){
        const w=pair();descend(w);
        let sinceLure=null,fell=false,start=w.snapshot().tick;
        const won=until(w,s=>s.phase==='won',(s,i)=>{
            const elapsed=s.tick-start;
            if(s.enemy.lure&&sinceLure===null)sinceLure=elapsed;
            if(s.players[0].hp===0)fell=true;
            // Sometimes one seat stays still after ringing. In other runs,
            // a late winch operator has to revive them or draw a second lure.
            const rescue=trial%5===0;
            const late=rescue?(i===0?sinceLure!==null&&elapsed-sinceLure<176:elapsed<225+trial%37):
                i===trial%2&&elapsed<(trial*27)%455;
            return late?idle:G.step(s,i);
        },1050);
        if(fell)rescued++;
        assert.deepEqual(won.players.map(p=>p.coins),[6,6]);
    }
    assert.ok(rescued>0);
});

test('taking over inside the inn and the east house finds the real doorways',()=>{
    const w=pair();
    go(w,0,{x:20,z:35.2});
    go(w,0,{x:11.5,z:35.2});
    go(w,1,{x:26,z:35.2});
    go(w,1,{x:33,z:35.2});
    const inside=w.snapshot();
    assert.ok(inside.players[0].x<17.6&&inside.players[1].x>30.4);
    const won=until(w,s=>s.phase==='won');
    assert.deepEqual(won.players.map(p=>p.coins),[6,6]);
});
