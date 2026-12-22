'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Replay=require('../campaign-replay');
const Field=require('../field-drills');
const Warden=require('../field-warden');
const Builds=require('../ranger-builds');
const Arts=require('../arts');
const Maze=require('../maze');
const {openGame,press}=require('./harness');

let bank;
function restored(){
    if(!bank){
        const spec=Field.parse(new URLSearchParams('drill=mirror'));
        const job=Replay.prepare(spec);
        while(!job.done)job.advance();
        bank=Replay.checkpoint(job.finish());
    }
    return Field.frame(Field.mirror,bank.restore());
}

test('the optional Warden uses the same Hunter throw and only blocks a single facing lane',()=>{
    const hook=Field.all.find(d=>d.id==='hook');
    assert.equal(Field.next(Field.mirror),hook);
    assert.equal(Field.parse(new URLSearchParams('drill=mirror&kit=warden')),null);
    const scene=restored(),{run:r,x,z,yaw}=scene,p={x,z,y:0},hp=r.health;
    const e=r.enemies.find(e=>e.tell?.counter);
    assert.equal(r.depth,hook.floor);
    assert.equal(scene.seed,hook.seed);
    assert.equal(r.mirror,undefined);
    assert.ok(hook.when({run:r,player:p,last:scene}));
    const w=Warden.equip(r),time=r.time;
    assert.ok(Arts.perform(r,'pulse',p,yaw));
    assert.equal(w.up(r),true);
    assert.equal(r.pulseWait,Builds.resolve('warden').reflectLane);
    assert.ok(!Arts.perform(r,'pulse',p,yaw));
    assert.ok(!w.covers({x:e.x,z:e.z,tell:{inner:1,outer:7}}));
    assert.ok(!w.covers({x:e.x,z:e.z}));
    w.face(p,yaw+Math.PI);
    assert.ok(!w.covers(e));
    w.face(p,yaw);
    r.time=time+Warden.duration;
    r.hurtPlayer(e,12);
    assert.equal(r.health,hp);
    assert.ok(w.primed(r));
    assert.equal(w.up(r),false);
    r.hurtPlayer(e,12);
    assert.equal(r.health,hp-12,'no invulnerability after the first deflection');
    r.time+=.91;
    assert.equal(w.primed(r),false);
    const other=restored();
    assert.equal(other.run.mirror,undefined);
    assert.equal(other.run.health,hp);
    assert.equal(other.run.time,time);
});

function attempt(step,delay,drawDelay,mode){
    const {run:r,x,z,yaw,pitch}=restored();
    const p={x,z,y:0},score=Field.begin(Field.mirror,r,p,yaw);
    const facing=mode==='away'?yaw+Math.PI:yaw;
    const dir={x:-Math.sin(yaw)*Math.cos(pitch),z:-Math.cos(yaw)*Math.cos(pitch),y:Math.sin(pitch)};
    let raised=false,shot=false,draw=-1;
    for(let i=0;!score.result&&i*step<4.5;i++){
        if(i*step>=delay&&!raised&&mode!=='wait'){
            raised=Arts.perform(r,'pulse',p,facing);
        }
        if(raised&&i*step>=delay+drawDelay&&draw<0&&r.cooldown<=0&&r.actionWait<=0)
            draw=r.mirror.primed(r)?.14:0;
        r.mirror.face(p,facing);
        Arts.tick(r,step);
        r.update(step,p);
        if(draw>=0&&!shot&&(draw+=step)>=.18){
            shot=r.shoot({x:x+dir.x*.35,z:z+dir.z*.35,y:1.6},dir);
        }
        for(const event of r.drainEvents())score.observe(event);
        score.tick();
    }
    assert.ok(score.result);
    return score.result.won;
}

test('100 matched reactions at 20–120 Hz need a timed, facing guard and a return shot',()=>{
    const random=Maze.random('hook-20311');
    const rows=Array.from({length:100},(_,i)=>[1/[20,24,30,60,120][i%5],.138+random()*.21,.05+random()*.25]);
    for(const mode of ['guard','away','wait']){
        const won=rows.filter(row=>attempt(...row,mode)).length;
        assert.equal(won,mode==='guard'?100:0,mode);
    }
});

test('only the returned volley can score, even when an unrelated strike lands the same tick',()=>{
    const {run:r,x,z,yaw}=restored(),p={x,z,y:0};
    const score=Field.begin(Field.mirror,r,p,yaw),e=r.enemies.find(e=>e.tell?.counter);
    Arts.perform(r,'pulse',p,yaw);
    r.hurtPlayer(e,12);
    r.shoot({...p,y:1.6},{x:1,y:0,z:0});
    for(const event of r.drainEvents())score.observe(event);
    score.observe({type:'hit',id:e.id,amount:10});
    assert.equal(score.tick(),undefined);
    r.arrows.length=0;
    assert.equal(score.tick().won,false);
});

for(const touch of [false,true])test((touch?'touch':'keyboard')+' can retry the mirror and continue with ordinary Chime without saving',async t=>{
    const saved={version:1,coins:84,highestDepth:3};
    const g=openGame({town:true,touch,query:'?drill=mirror#playtest',saved});
    const {api,window:w}=g,el=id=>w.document.getElementById(id);
    t.after(()=>w.close());
    const end=Date.now()+70000;
    while(el('play').disabled&&Date.now()<end)await new Promise(r=>setTimeout(r,12));
    assert.equal(el('play').textContent,'Begin');
    const first=api.state.combat,start=first.time;
    assert.equal(first.mirror,undefined);
    const shield=()=>api.state.camera.getObjectByName('Warden · Mirror shield');
    assert.equal(shield().visible,false);
    el('play').click();
    const wait=w.performance.now();
    for(let i=1;i<=60&&api.state.phase==='playing';i++)g.tick(wait+i*1000/30);
    assert.equal(api.state.phase,'drillEnd');
    assert.match(el('menuTitle').textContent,/Hit/);
    el('play').click();
    const r=api.state.combat,now=w.performance.now();
    assert.equal(r.time,start);
    assert.notEqual(r,first);
    assert.ok(r.mirror);
    assert.match(el('pulse').getAttribute('aria-label'),/Guard/);
    assert.equal(el('nextDrill').getAttribute('href'),'./?drill=hook#playtest');
    const fire=el('fire');
    fire.setPointerCapture=()=>{};
    for(let i=1;i<120&&api.state.phase==='playing';i++){
        if(i===7){
            if(touch)el('pulse').click();
            else press(g,'KeyR');
            assert.ok(r.mirror.up(r));
        }
        if(i===12){
            if(touch)fire.dispatchEvent(new w.PointerEvent('pointerdown',{pointerId:13,pointerType:'touch',bubbles:true}));
            else press(g,'KeyJ');
        }
        g.tick(now+i*1000/30);
    }
    assert.equal(api.state.phase,'drillEnd');
    assert.match(el('menuTitle').textContent,/Hook caught/);
    assert.match(el('keepPlaying').textContent,/Chime/);
    el('keepPlaying').click();
    assert.equal(api.state.phase,'playing');
    assert.equal(api.state.combat,r);
    assert.equal(r.mirror,undefined);
    assert.equal(shield(),undefined);
    assert.match(el('pulse').getAttribute('aria-label'),/Chime/);
    assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')),saved);
    assert.equal(w.localStorage.length,1);
    assert.deepEqual(g.errors,[]);
});
