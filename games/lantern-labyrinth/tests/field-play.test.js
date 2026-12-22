const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');
const {create}=require('../campaign-pilot');
const Entry=require('../campaign-entry');
const saved={version:1,highestDepth:5,coins:214};
function open(t,query){
    const g=openGame({town:true,query,saved});
    t.after(()=>g.window.close());
    return g;
}
test('playing a campaign floor keeps the exact hero, seed and injuries while resetting enemies and chests',t=>{
    const sim=create({seed:16,goal:5});
    while(!sim.done&&sim.depth!==3)sim.step();
    assert.equal(sim.depth,3);
    const snapshot=Entry.capture(sim);
    assert.ok(snapshot);
    const hp=snapshot.health-9;
    const query=Entry.url({...snapshot,health:hp}).slice(2);
    const {api,window:w,errors}=open(t,query);
    const {combat:r,depth,maze}=api.state;
    assert.equal(depth,3);
    assert.equal(maze.seed,snapshot.mapSeed);
    assert.equal(r.health,hp);
    assert.equal(r.maxHealth,sim.run.maxHealth);
    assert.equal(r.damage,sim.run.damage);
    for(const k of ['archeryXP','bowLevel','bowStyle','vitalityLevel','coins','requests','talents','relic','relics']){
        assert.equal(r[k],sim.run[k],k);
    }
    assert.equal(r.time,0);
    assert.ok(r.chests.every(c=>c.state!=='open'));
    assert.ok(r.enemies.every(e=>e.health===e.maxHealth));
    assert.match(w.document.getElementById('menuCopy').textContent,/Seed 16/);
    api.start();
    assert.equal(api.state.phase,'playing');
    api.shoot();api.animateBow(.2);api.syncCombat();
    assert.equal(w.localStorage.length,1);
    assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')),saved);
    assert.deepEqual(errors,[]);
});
test('a field link needs the temporary-run fragment before it can override a normal village entry',t=>{
    const sim=create({seed:16});
    while(!sim.done&&sim.depth!==1)sim.step();
    const link=Entry.url(Entry.capture(sim));
    const {api,errors}=open(t,link.slice(2,link.indexOf('#')));
    assert.equal(api.state.depth,0);
    assert.equal(api.state.combat.coins,saved.coins);
    assert.deepEqual(errors,[]);
});
test('the repaired contact sheet enters the same room with the public cistern built',t=>{
    const {api,window:w,errors}=open(t,'?opening=1&moment=main-cistern&restored=1#playtest');
    assert.equal(api.state.depth,1);
    assert.equal(api.state.combat.heritage.works.join(','),'0');
    assert.ok(api.state.world.getObjectByName('Sluice dial'));
    assert.match(w.document.getElementById('testMode').querySelector('a').href,/study=stone&restored=1#main-cistern/);
    assert.match(w.document.getElementById('location').textContent,/Old Cistern/);
    assert.equal(w.document.getElementById('revelation').textContent,'');
    assert.deepEqual(errors,[]);
});
