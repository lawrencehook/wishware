const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');
const District=require('../district-book');
const Ledger=require('../village-ledger');
const Progress=require('../progress');
const query='?tour=mine#playtest';

test('try a project from a real find without touching the save or first-visit timings',t=>{
    const saved={version:1,coins:123,highestDepth:2,heritage:Ledger.preview(1)};
    const {api,window:w,errors}=openGame({town:true,query,saved});
    t.after(()=>w.close());
    const $=q=>w.document.querySelector(q);
    const timings='{"start":210}';
    w.localStorage.setItem('bellwick-test-v1',timings);
    assert.match($('#testMode').textContent,/Temporary copy/);
    assert.equal(api.state.combat.coins,123);
    api.start();
    assert.equal(api.state.phase,'village');
    $('#findContent .councilPlans button').click();
    $('#commission').click();
    assert.equal(api.state.combat.heritage.works.length,1);
    assert.equal(w.localStorage.getItem(Progress.KEY),JSON.stringify(saved));
    assert.equal(w.localStorage.getItem('bellwick-test-v1'),timings);
    assert.deepEqual(errors,[]);
});

test('a local preview preserves commission order, survey history and the timing of the private room',t=>{
    const heritage={...District.preview(3,'10001','001'),works:[1,4,2,6,9],room:'family',roomAt:1};
    const saved={version:1,highestDepth:30,coins:18,heritage};
    const {api,window:w,errors}=openGame({town:true,query,saved});
    t.after(()=>w.close());
    const town=Ledger.settle(heritage);
    assert.equal(town.day,240);
    assert.ok(w.document.getElementById('menuCopy').textContent.includes(town.gdp.toFixed(1)+' GDP/day'));
    api.start();
    const record=api.state.combat.heritage;
    assert.deepEqual([...record.works],heritage.works);
    assert.equal(record.roomAt,1);
    assert.equal(record.council,'001');
    assert.equal(record.room,'family');
    assert.equal(record.pages,heritage.pages);
    assert.equal(w.localStorage.getItem(Progress.KEY),JSON.stringify(saved));
    assert.deepEqual(errors,[]);
});

test('adding an unrelated shortcut never seeds a temporary hero with local inventory',t=>{
    const saved={version:1,coins:123,highestDepth:2,heritage:Ledger.preview(1)};
    const {api,window:w,errors}=openGame({town:true,query:'?tour=mine&opening=1#playtest',saved});
    t.after(()=>w.close());
    assert.equal(api.state.depth,1);
    assert.equal(api.state.combat.coins,0);
    assert.equal(api.state.combat.heritage.found,0);
    assert.equal(w.localStorage.getItem(Progress.KEY),JSON.stringify(saved));
    assert.deepEqual(errors,[]);
});
