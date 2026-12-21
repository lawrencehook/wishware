'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Campaign=require('../campaign-pilot');
const Replay=require('../campaign-replay');
const {openGame}=require('./harness');

function snapshot(run){
    return JSON.parse(JSON.stringify({
        depth:run.depth,key:run.maze.seed,time:run.time,health:run.health,relic:run.relic,
        bow:run.bowStyle,damage:run.damage,gear:run.bowUnlocks,xp:run.archeryXP,single:run.singleShot,
        cooldown:run.cooldown,grace:run.hitGraceUntil,arrows:run.arrows,magic:run.pulseWait,melee:run.sweepWait,
        fire:run.fire,coins:run.coins,doors:run.maze.doors.map(d=>d.open),blocked:[...(run.maze.grid.blocked||[])],
        chests:run.chests.map(c=>[c.x,c.z,c.state,c.reward]),seal:run.sealed,gate:run.gate,
        enemies:run.enemies.map(e=>[e.id,e.x,e.z,e.model,e.health,e.heading,e.alert,e.chargePhase,e.tell,e.attack])
    }));
}
function at(options,when){
    const sim=Campaign.create(options);
    while(!sim.done&&!(sim.last&&when(sim)))sim.step();
    assert.ok(!sim.done,'fixture was reached');
    return sim;
}
function recipe(sim,request){
    const link=Replay.url(sim,request);
    const params=new URL(link,'http://localhost/').searchParams;
    return {link,params,spec:Replay.parse(params)};
}
function restore(spec){
    const replay=Replay.prepare(spec);
    while(replay.current<spec.ticks)replay.advance();
    return replay.finish();
}
test('input positions are never trusted as game state, and a mismatched replay fails closed',()=>{
    const options={seed:19,build:'population',player:16,rule:'single',goal:31,freeze:true};
    const home=Campaign.create(options);
    assert.equal(Replay.url(home,options),null);
    const sim=at(options,s=>s.run.arrows.length);
    const {params,spec}=recipe(sim,options);
    assert.deepEqual(spec.options,options);
    assert.ok(Replay.viewer(spec).includes('freeze=1'));
    for(const k of ['','take=1','take=unknown','take=1.2.3','warehouse&'+params,params+'&take=1',params+'&opening=2']){
        assert.equal(Replay.parse(new URLSearchParams(k)),null);
    }
    for(const [slot,value] of [[0,2],[1,100],[2,18],[3,'invalid'],[4,'constructor'],[5,100],[6,2],[7,0],[7,'2e6'],[7,9000000],[8,0],[9,'-1']]){
        const v=params.get('take').split('.');
        v[slot]=value;
        assert.equal(Replay.parse(new URLSearchParams({take:v.join('.')})),null);
    }
    const values=params.get('take').split('.');
    values[13]=String(Number(values[13])+1);
    assert.throws(()=>restore(Replay.parse(new URLSearchParams({take:values.join('.')}))),/changed/);
});
test('100 campaign handoffs reproduce exact positions, enemies, windups and in-flight arrows',()=>{
    const builds=['balanced','archery','melee','magic','population'],rules=['normal','stairsSweep','single','adaptive'];
    let active=0,flight=0;
    for(let seed=0;seed<100;seed++){
        const options={seed,build:builds[seed%5],rule:rules[seed%4]};
        const sim=at(options,s=>seed%2?s.run.arrows.length:s.run.time>1.2&&
            (s.run.enemies.some(e=>e.tell||e.chargePhase==='windup')||s.run.time>4));
        const {spec}=recipe(sim,options);
        const seen=restore(spec);
        assert.equal(seen.time,sim.totals.seconds);
        assert.equal(seen.x,sim.player.x);assert.equal(seen.z,sim.player.z);
        assert.equal(seen.yaw,sim.last.yaw);
        assert.equal(seen.pitch,sim.last.pitch);
        assert.deepEqual(snapshot(seen.run),snapshot(sim.run),'seed '+seed);
        if(seen.run.arrows.length)flight++;
        if(seen.run.enemies.some(e=>e.tell||e.chargePhase==='windup'))active++;
    }
    assert.ok(flight>=50&&active>0);
});
async function load(t,query,save){
    const g=openGame({town:true,query,saved:save});
    t.after(()=>g.window.close());
    const button=g.window.document.getElementById('play'),stop=Date.now()+30000;
    while(button.disabled&&Date.now()<stop)await new Promise(res=>setTimeout(res,8));
    assert.equal(button.disabled,false);
    assert.deepEqual(g.errors,[]);
    return g;
}
test('the 3D fight is frozen until the Ranger takes control, then advances without saving',async t=>{
    const options={seed:16},sim=at(options,s=>s.run.arrows.length);
    const {link}=recipe(sim,options),save={version:1,coins:111,highestDepth:2};
    const {api,window:w,tick,errors}=await load(t,link.slice(2),save);
    const doc=w.document;
    assert.equal(doc.getElementById('play').textContent,'Take over');
    assert.equal(api.state.phase,'ready');
    const now=w.performance.now();
    tick(now+5000);
    assert.deepEqual(snapshot(api.state.combat),snapshot(sim.run));
    assert.equal(api.position.x,sim.player.x);
    assert.equal(api.position.z,sim.player.z);
    assert.ok(api.state.maze.visited.size>0);
    api.start();assert.equal(api.state.phase,'playing');
    assert.deepEqual(snapshot(api.state.combat),snapshot(sim.run));
    tick(w.performance.now()+33);
    assert.ok(api.state.combat.time>sim.run.time);
    assert.equal(w.localStorage.length,1);
    assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')),save);
    assert.deepEqual(errors,[]);
});
test('a later snapshot keeps looted chests and opened doors, and expired links offer a way back',async t=>{
    // This route crosses a door and loots a chest before leaving the pump works.
    const options={seed:49},sim=at(options,s=>s.run.chests.some(c=>c.state==='open')&&s.run.maze.doors.some(d=>d.open));
    const {link,params}=recipe(sim,options);
    const g=await load(t,link.slice(2),null);
    assert.deepEqual(snapshot(g.api.state.combat),snapshot(sim.run));
    assert.ok(sim.depth<=5);
    assert.equal(g.api.state.combat.heritage.found,1<<(sim.depth-1));
    assert.equal(g.window.localStorage.length,0);
    const broken=await load(t,'?'+params+'&other=wrong#playtest',null);
    assert.equal(broken.window.document.getElementById('play').textContent,'Campaign trials');
    assert.equal(broken.window.localStorage.length,0);
});
