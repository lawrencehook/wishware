'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Supply=require('../campaign-supply'),Core=require('../campaign-pilot');
const Campaign=Core.withVillage(Supply);
const Village=require('../village-ledger'),Progress=require('../progress');
const Entry=require('../campaign-entry'),Replay=require('../campaign-replay');
const {Run}=require('../combat');
const {openGame}=require('./harness');

function until(sim,test){
    for(let i=0;i<12000&&!test()&&!sim.done;i++)sim.step();
    assert.ok(test(),JSON.stringify(sim.summary()));
}
function returned(rule){
    const sim=Campaign.create({build:'population',rule,seed:21,goal:5});
    until(sim,()=>sim.depth===2);
    const landing=sim.run,doors=landing.maze.doors;
    until(sim,()=>!sim.depth);
    assert.equal(sim.totals.deaths,0);
    until(sim,()=>sim.depth>0);
    assert.equal(sim.depth,2);
    assert.equal(sim.run,landing);
    assert.equal(sim.run.maze.doors,doors);
    assert.ok(sim.log.some(e=>e.text.includes('Resume floor 2')));
    assert.equal(sim.log.filter(e=>e.text.startsWith('Floor 1 · ')).length,1);
    assert.ok(sim.run.bowLevel>0);
    return sim;
}
test('voluntary trips keep the actual landing. Death erases that shortcut and rolls a fresh floor',()=>{
    const sim=returned('normal'),xp=sim.run.archeryXP;
    sim.run.health=0;
    until(sim,()=>!sim.depth);
    assert.equal(sim.totals.deaths,1);
    until(sim,()=>!!sim.depth);
    assert.equal(sim.depth,1);
    assert.equal(sim.run.maze.seed,'archer-21-retry-1');
    assert.equal(sim.run.archeryXP,xp);
    assert.equal(sim.run.heritage,undefined);
});

test('the pump vote, live ledger, satchel and coins travel together without a free stat change',()=>{
    const runs=['council','spring','mill','thread'].map(returned);
    for(const [i,sim] of runs.entries()){
        const h=sim.run,record=h.heritage,book=sim.village,month=book.months[0];
        assert.deepEqual(record.works,[i===2?1:0]);
        assert.equal(record.pack,['','flask','flask','thread'][i]);
        assert.equal(record.credit,i===0?1:0);
        assert.equal(month.day,30);
        assert.equal(month.gdp,Village.settle(record).gdp);
        assert.equal(month.population,27);
        assert.equal(h.health,runs[0].run.health);
        assert.equal(h.damage,runs[0].run.damage);
        assert.equal(h.coins,runs[0].run.coins);
        assert.equal(h.coins,sim.totals.earned-sim.totals.spent);
        assert.equal(book.paid,0);
    }
    assert.equal(runs[2].village.months[0].employed-runs[1].village.months[0].employed,2);
});

function liveHero(){
    const hero=new Run({},0),state=Progress.heritage({},1);
    hero.heritage=Village.discover(state,0,{type:'treasure'});
    hero.coins=50;
    return hero;
}
test('a flask uses real reaction time, consumes once and charges the ledger price to refill',()=>{
    const h=liveHero(),a=Supply.create('spring',{reaction:.3,returnAt:.5});
    assert.ok(a.build(h,10));
    assert.equal(a.pack(h,11,false).cost,0);
    h.depth=4;h.maze.start=[3,2];
    const p={x:15,z:14};
    a.enter(h);
    assert.equal(a.use(h,p,12),undefined);
    h.health=35;
    assert.equal(a.use(h,p,13),undefined);
    assert.equal(a.use(h,p,13.29),undefined);
    assert.equal(h.health,35);
    assert.match(a.use(h,p,13.31).label,/25 health/);
    assert.equal(a.use(h,p,13.32),undefined);
    assert.equal(h.health,60);
    assert.equal(h.heritage.pack,'');
    h.depth=0;
    const price=Village.price(h.heritage,Village.settle(h.heritage),'flask');
    assert.equal(a.pack(h,15,true),undefined);
    assert.equal(a.pack(h,15,false).cost,price);
    assert.equal(h.coins,50-price);
    assert.equal(a.report.spent,price);
    assert.equal(a.report.paid,1);
});

test('thread recalls to the real stairs and never spends itself at the stairs, after death or on the last attempt',()=>{
    const h=liveHero(),a=Supply.create('thread',{reaction:.2,returnAt:.45});
    a.build(h,10);
    assert.equal(a.pack(h,11,false).cost,0);
    h.depth=3;h.health=22;h.maze.start=[3,2];
    const p={x:9.6,z:6.4,y:0};
    a.enter(h);
    assert.equal(a.use(h,p,12,false),undefined);
    assert.equal(a.use(h,p,12.3,false),undefined);
    p.x+=8;
    assert.equal(a.use(h,p,13,true),undefined);
    assert.equal(a.use(h,p,14,false),undefined);
    h.health=0;
    assert.equal(a.use(h,p,14.4,false),undefined);
    assert.equal(h.heritage.pack,'thread');
    h.health=22;
    a.enter(h);
    assert.equal(a.use(h,p,16,false),undefined);
    assert.ok(a.use(h,p,16.21,false).recall);
    assert.ok(Math.hypot(p.x-9.6,p.z-6.4)<1e-5);
    assert.equal(h.heritage.pack,'');
    assert.equal(a.report.recalls,1);
    assert.equal(h.health,22);
});

test('the current floor and full takeovers preserve the village state in separate temporary saves',t=>{
    const sim=returned('spring');
    const entry=Entry.capture(sim);
    assert.ok(entry&&Object.isFrozen(entry.heritage)&&Object.isFrozen(entry.heritage.works));
    assert.notEqual(entry.heritage.works,sim.run.heritage.works);
    const url=Entry.url(entry),query=new URL(url,'https://localhost').searchParams;
    assert.match(url,/field=2\./);
    assert.deepEqual(Entry.parse(query),entry);
    const g=openGame({town:true,query:url.slice(2),saved:{version:1,highestDepth:12,coins:998}});
    t.after(()=>g.window.close());
    const old=g.window.localStorage.getItem(Progress.KEY);
    g.api.start();
    assert.equal(g.api.state.depth,2);
    assert.equal(g.api.state.combat.heritage.pack,'flask');
    assert.deepEqual([...g.api.state.combat.heritage.works],[0]);
    assert.equal(g.window.localStorage.getItem(Progress.KEY),old);
    assert.deepEqual(g.errors,[]);
    until(sim,()=>!!Replay.url(sim,{rule:'spring'}));
    const link=Replay.url(sim,{rule:'spring'}),spec=Replay.parse(new URL(link,'https://localhost').searchParams,Campaign);
    const job=Replay.prepare(spec,Campaign);
    while(!job.done)job.advance();
    const scene=job.finish();
    assert.equal(scene.run.depth,2);
    assert.deepEqual(scene.run.heritage,sim.run.heritage);
    assert.match(scene.viewer,/rule=spring/);
    assert.equal(scene.run.coins,sim.run.coins);
});

test('canonical field links reject unearned work, duplicate votes, fake discounts and unrelated pages',()=>{
    const e=Entry.capture(returned('thread'));
    const parts=new URL(Entry.url(e),'https://localhost').searchParams.get('field').split('.');
    for(const [i,wrong] of [[19,'0'],[19,'9'],[20,'100'],[20,'16'],[21,'1'],[22,'3'],[23,'2'],[24,'10']]){
        const fields=parts.slice();fields[i]=wrong;
        assert.equal(Entry.parse(new URLSearchParams({field:fields.join('.')})),null,'field '+i);
    }
    const late=Progress.heritage({found:31,works:[0,3,4,7,9],credit:2,pack:'flask',pages:99,council:'01'},23);
    const last={...e,depth:23,highestDepth:23,mapSeed:require('../dungeon-pilot').seed(23,21),heritage:late};
    const link=Entry.url(last);
    assert.ok(link);
    assert.deepEqual(Entry.parse(new URL(link,'https://localhost').searchParams),last);
});

test('the extra worker composes the same village policy without making combat controls depend on the ledger',()=>{
    const fs=require('node:fs'),vm=require('node:vm');
    const rows=[],loaded=[];
    const frame=vm.createContext({
        postMessage(r){rows.push(r)},
        importScripts(...files){
            for(const f of files){
                loaded.push(f);
                vm.runInContext(fs.readFileSync(require.resolve('../'+f),'utf8'),frame,{filename:f});
            }
        }
    });
    frame.importScripts('campaign-supply-worker.js');
    frame.onmessage({data:{build:'population',goal:3,rule:'mill',start:99}});
    const sim=Campaign.create({seed:99,build:'population',goal:3,rule:'mill'});
    until(sim,()=>sim.done);
    assert.equal(rows.length,1);
    assert.equal(rows[0].seconds,sim.totals.seconds);
    assert.equal(rows[0].village.population,sim.village.months.at(-1).population);
    assert.equal(loaded.length,new Set(loaded).size);
    assert.throws(()=>Core.create({rule:'mill'}),/Invalid trial rule/);
    assert.ok(Campaign.routes.mill);
    assert.equal(Core.routes.mill,undefined);
    assert.ok(!Core.create().village);
});
