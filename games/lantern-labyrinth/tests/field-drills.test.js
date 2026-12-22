'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Replay=require('../campaign-replay');
const Field=require('../field-drills');
const Arts=require('../arts');
const {openGame,press}=require('./harness');

function load(id){
    const task=Field.parse(new URLSearchParams({drill:id}));
    const job=Replay.prepare(task);
    while(!job.done)job.advance();
    const scene=job.finish();
    assert.equal(scene.run.depth,task.floor);
    assert.equal(scene.seed,task.options.seed);
    const query=new URL(scene.viewer,'http://localhost').searchParams;
    assert.equal(query.get('build'),'population');
    assert.equal(query.get('player'),String(task.options.player));
    assert.ok(+query.get('at')<=scene.time&&scene.time-Number(query.get('at'))<5);
    return {task,bank:Replay.checkpoint(scene)};
}
function response(drill,scene,key){
    const {run:r,x,z,yaw}=scene,p={x,z,y:0},dt=1/30;
    const score=Field.begin(drill,r,p,yaw);
    for(let tick=0;!score.result&&tick<30*15;tick++){
        if(tick===7&&(key==='sweep'||key==='pulse'))Arts.perform(r,key,p,yaw);
        if(tick>=7&&['left','back','right','forward'].includes(key)){
            const side=+(key==='right')-(key==='left'),forward=+(key==='forward')-(key==='back');
            const step=r.travelSpeed(p)*dt/4;
            const dx=(Math.cos(yaw)*side-Math.sin(yaw)*forward)*step;
            const dz=(-Math.sin(yaw)*side-Math.cos(yaw)*forward)*step;
            for(let j=0;j<4;j++){
                if(r.canStand(p.x+dx,p.z,.32))p.x+=dx;
                if(r.canStand(p.x,p.z+dz,.32))p.z+=dz;
            }
        }
        Arts.tick(r,dt);r.update(dt,p);
        for(const e of r.drainEvents())score.observe(e);
        score.tick();
    }
    return score.result;
}

test('each drill selects an actual campaign warning and waiting never passes it',()=>{
    assert.deepEqual(Field.all.map(d=>d.floor),[1,1,2,3,4,5,5,6,7,8,9,10,12,14]);
    for(const id of ['','toString','constructor','__proto__','unknown'])
        assert.equal(Field.parse(new URLSearchParams({drill:id})),null);
    assert.equal(Field.parse(new URLSearchParams('drill=knot&drill=note')),null);
    assert.equal(Field.parse(new URLSearchParams('drill=echo&kit=1')),null);
    const solutions={fissure:'pulse',burst:'left',knot:'sweep',chime:'pulse',hook:'right',echo:'pulse',refrain:'forward',silk:'right',note:'back',soulfire:'pulse',briars:'sweep'};
    for(const d of Field.all){
        const {bank}=load(d.id);
        const idle=response(d,bank.restore(),'idle');
        assert.equal(idle.won,false,d.id+' should require an action');
        if(d.id==='den'||d.id==='fault'||d.id==='wick')continue;
        const result=response(d,Field.frame(d,bank.restore()),solutions[d.id]);
        assert.equal(result.won,true,d.id+' · '+result.line);
        assert.equal(result.damage,0);
    }
});

test('retries restore aliases, mutable map data, pending attacks and the future random sequence',()=>{
    const {bank}=load('echo');
    const {run:a}=bank.restore(),{run:b}=bank.restore();
    assert.equal(a.bronzeToll,a.enemies.find(e=>e.tier==='guardian'));
    assert.notEqual(b.bronzeToll,a.bronzeToll);
    assert.ok(b.bronzeToll.echoClock>0);
    a.bronzeToll.echoClock=0;
    a.maze.grid.blocked.add('0,0');
    a.maze.visited.clear();
    a.arrows.length=0;
    a.coins=0;
    assert.ok(b.bronzeToll.echoClock>0&&!b.maze.grid.blocked.has('0,0')&&b.maze.visited.size>0&&b.coins>0);
    const stream=Array.from({length:100},()=>a.rng());
    assert.deepEqual(Array.from({length:100},()=>b.rng()),stream);
    const {run:c}=bank.restore();
    bank.release();
    assert.deepEqual(Array.from({length:100},()=>c.rng()),stream);
    assert.ok(c.rng()>=0);
    assert.throws(()=>bank.restore(),/over/);
});

test('the ready screen holds the attack, reports the attempt, restarts in place and releases to a temporary run',async t=>{
    const save={version:1,coins:71,highestDepth:2};
    const g=openGame({town:true,query:'?drill=fissure#playtest',saved:save});
    t.after(()=>g.window.close());
    const {api,window:w}=g,el=id=>w.document.getElementById(id);
    const end=Date.now()+30000;
    while(el('play').disabled&&Date.now()<end)await new Promise(r=>setTimeout(r,10));
    assert.equal(el('play').textContent,'Begin');
    assert.equal(el('drillControl').hidden,false);
    const first=api.state.combat,start=first.time;
    g.tick(w.performance.now()+3000);
    assert.equal(first.time,start);
    el('play').click();
    const now=w.performance.now();
    for(let i=1;i<120&&api.state.phase==='playing';i++)g.tick(now+i*1000/30);
    assert.equal(api.state.phase,'drillEnd');
    assert.match(el('menuTitle').textContent,/Hit/);
    assert.equal(el('nextDrill').getAttribute('href'),'./?drill=burst#playtest');
    el('play').click();
    const second=api.state.combat;
    assert.equal(api.state.phase,'playing');
    assert.notEqual(first,second);
    assert.equal(second.time,start);
    assert.equal(second.health,second.maxHealth);
    press(g,'KeyR');
    g.tick(w.performance.now()+33);
    assert.equal(api.state.phase,'drillEnd');
    assert.match(el('menuTitle').textContent,/dispelled/);
    assert.match(el('testMode').textContent,/Try 2/);
    assert.equal(second.fire,null);
    el('keepPlaying').click();
    assert.equal(api.state.phase,'playing');
    assert.equal(api.state.combat,second);
    assert.ok(second.pulseWait>0);
    assert.equal(el('drillOptions').hidden,true);
    assert.equal(el('goal').textContent,'Find the brass pump');
    g.tick(w.performance.now()+80);
    assert.equal(api.state.phase,'playing');
    assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')),save);
    assert.equal(w.localStorage.length,1);
    assert.deepEqual(g.errors,[]);
});

test('the quiet approach stops before the scout calls. Opening the door wakes its allies',()=>{
    const task=Field.parse(new URLSearchParams('approach=den'));
    assert.equal(task.drill,null);
    assert.equal(Field.parse(new URLSearchParams('approach=note')),null);
    assert.equal(Field.parse(new URLSearchParams('approach=den&drill=den')),null);
    const job=Replay.prepare(task);
    while(!job.done)job.advance();
    const {run:r,x,z,yaw}=job.finish(),p={x,z};
    const pack=r.enemies.filter(e=>e.pack);
    assert.equal(pack.length,3);
    assert.ok(pack.every(e=>!e.alert&&!r.clearLine(e,p)));
    p.x-=.25*Math.sin(yaw);p.z-=.25*Math.cos(yaw);
    const door=r.maze.doors.find(d=>Math.hypot(3.2*d.x-p.x,3.2*d.z-p.z)<3);
    assert.ok(door&&!door.open);
    door.open=true;r.maze.grid.blocked.delete(door.x+','+door.z);
    for(let i=0;i<6;i++)r.update(1/30,p);
    assert.ok(pack.every(e=>e.alert>0));
});

test('the den restores one real fan and a shot fired after a deliberate pause hits distinct mice',async t=>{
    const g=openGame({town:true,query:'?drill=den#playtest'});
    t.after(()=>g.window.close());
    const {api,window:w}=g,el=id=>w.document.getElementById(id);
    const end=Date.now()+90000;
    while(el('play').disabled&&Date.now()<end)await new Promise(r=>setTimeout(r,12));
    assert.equal(el('play').textContent,'Begin');
    for(const delay of [9,24]){
        el('play').click();
        const {combat:r}=api.state;
        assert.ok(r.multishotLevel>0&&r.singleShot&&!r.arrows.length);
        const now=w.performance.now(),hp=r.health;
        for(let i=0;i<65&&api.state.phase==='playing';i++){
            if(i===delay){press(g,'KeyX');press(g,'KeyX','keyup')}
            if(i===delay+1)press(g,'KeyJ');
            g.tick(now+(i+1)*1000/30);
        }
        press(g,'KeyJ','keyup');
        assert.equal(api.state.phase,'drillEnd');
        assert.match(el('menuTitle').textContent,/(?:Two|Three) mice hit/);
        assert.ok(r.health>=hp);
        assert.equal(w.localStorage.length,0);
    }
    assert.deepEqual(g.errors,[]);
});

test('the den waits for the side arrow even when a single shaft has already pierced two mice',()=>{
    const Fan=require('../fan-sight');
    for(const lastArrow of ['hit','miss','different release']){
        const mice=[1,2,3].map(id=>({id,pack:true,health:100}));
        const r={time:1,health:100,enemies:mice};
        const drill=Field.begin({id:'den'},r,{},0);
        const arrow=()=>({life:2.5,hitIds:new Set()});
        const center=arrow(),side=arrow(),other=arrow();
        drill.volley(Fan.follow([center,side]));
        const hit=(a,id)=>{
            mice[id-1].health=0;
            a.hitIds.add(id);drill.observe({type:'hit',amount:100,id});
        };
        hit(center,1);
        hit(center,2);
        center.life=0;r.time+=.05;
        assert.equal(drill.tick(),null);
        if(lastArrow==='hit')hit(side,3);
        else if(lastArrow==='different release'){
            drill.volley(Fan.follow([other,arrow()]));
            hit(other,3);
        }
        side.life=0;r.time+=.05;
        const result=drill.tick();
        assert.equal(result.won,lastArrow==='hit');
        assert.match(result.line,lastArrow==='hit'?/Three mice/:/pierced two/);
    }
});

test('a timed reflection gives actual time left before the echo landed',()=>{
    const r={time:18,health:90,bronzeToll:{echoClock:1.3}};
    const drill=Field.begin({id:'echo'},r,{},0);
    r.time+=.6;r.bronzeToll.echoClock=0;
    drill.observe({type:'dispel',kind:'Echo'});
    const result=drill.tick();
    assert.ok(result.won);
    assert.match(result.advice,/0\.7 s to spare/);
});
