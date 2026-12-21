'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press}=require('./harness');

for(const depth of [2,3])test('the touch prompt on floor '+depth+' casts its own art and clears obsolete reminders',t=>{
    const g=openGame({query:'?opening='+depth+'&moment=seal&boss=off#playtest',touch:true});
    t.after(()=>g.window.close());
    const {api,window:w}=g;
    const el=id=>w.document.getElementById(id);
    const text=id=>el(id).textContent;
    const {combat}=api.state;
    api.start();
    assert.match(text('menuCopy'),depth===2?/Tap Sweep/:/Tap Chime/);
    assert.ok(!/shoot|keyboard|hold left|right click|\b[VR]\b/i.test(text('step')+text('actionHint')));
    api.position.x=combat.gate.x;api.position.z=combat.gate.z+2;
    g.tick(w.performance.now()+25);
    assert.ok(!el('travel').classList.contains('hidden'));
    assert.match(text('travel'),depth===2?/Tap Sweep/:/Tap Chime/);
    assert.ok(el('step').hidden);
    press(g,'KeyF');press(g,'KeyF','keyup');
    assert.equal(combat.gate.open,false);
    el('travel').click();
    assert.ok(combat.gate.open);
    assert.equal(text('revelation'),'');
    assert.equal(text('goal'),'Stairs open');
    assert.match(text('travel'),/Descend/);
    el('travel').click();
    assert.equal(api.state.depth,depth+1);
    assert.notEqual(text('goal'),'Stairs open');
    assert.deepEqual(g.errors,[]);
});

test('the Waygate study keeps field timings and save data intact and waits to show nameplates',t=>{
    const g=openGame({town:true,query:'?moment=gate#playtest',saved:{coins:235}});
    const {api,window:w}=g;
    t.after(()=>w.close());
    w.localStorage.setItem('bellwick-test-v1','{"unrelated":3}');
    for(const plate of w.document.querySelectorAll('#nameplates span'))assert.ok(plate.hidden||plate.style.transform);
    api.start();
    g.tick(w.performance.now()+50);
    for(const plate of w.document.querySelectorAll('#nameplates span'))assert.ok(plate.hidden||plate.style.transform);
    assert.equal(w.localStorage.getItem('bellwick-test-v1'),'{"unrelated":3}');
    assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')),{coins:235});
    assert.deepEqual(g.errors,[]);
});

for(const touch of [true,false])test('the return stays available on arrival and becomes prominent after setting out, touch '+touch,t=>{
    const g=openGame({query:'?opening=1&trial=2#playtest',touch,town:true});
    t.after(()=>g.window.close());
    const {api,window:w}=g,travel=w.document.getElementById('travel');
    api.start();
    const {x,z}=api.position;
    api.updateHud();
    assert.ok(!travel.classList.contains('hidden'));
    assert.ok(travel.classList.contains('arrival'));
    assert.equal(travel.textContent,touch?'Return to town':'F · Return to town');
    api.position.z-=3.5;api.updateHud();
    assert.ok(!travel.classList.contains('arrival'));
    assert.ok(travel.classList.contains('hidden'));
    Object.assign(api.position,{x,z});api.updateHud();
    assert.ok(!travel.classList.contains('arrival')&&!travel.classList.contains('hidden'));
    travel.click();
    assert.equal(api.state.depth,0);
    assert.deepEqual(g.errors,[]);
});
