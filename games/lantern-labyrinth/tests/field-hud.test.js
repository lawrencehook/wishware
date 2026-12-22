'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press}=require('./harness');

function floor(t){
    const g=openGame({town:true,query:'?opening=2&trial=0#playtest'});
    t.after(()=>{assert.deepEqual(g.errors,[]);g.window.close()});
    g.api.start();
    const {combat:r,camera}=g.api.state;
    return {g,api:g.api,r,camera,el:id=>g.window.document.getElementById(id)};
}

test('a visible target shows its current health and signal only while in the sight',t=>{
    const {g,api,r,camera,el}=floor(t);
    const plate=el('targetInfo'),{x,y,z}=camera.position;
    const e=r.enemies.find(e=>r.clearLine(camera.position,e)&&Math.hypot(x-e.x,z-e.z)<15);
    const p=r.hitVolumes(e).head;
    const yaw=Math.atan2(x-p.x,z-p.z),pitch=Math.atan2(p.y-y,Math.hypot(x-p.x,z-p.z));
    api.setHeading(yaw,pitch);
    api.updateHud();
    assert.ok(plate.textContent.startsWith(e.name));
    assert.equal(plate.style.getPropertyValue('--health'),'1');
    e.health=Math.ceil(e.maxHealth/2);
    e.signal=r.time+.8;
    e.stagger=0;
    api.updateHud();
    assert.equal(plate.style.getPropertyValue('--health'),String(e.health/e.maxHealth));
    assert.equal(plate.dataset.state,'Calling');
    e.stagger=1;
    api.updateHud();
    assert.match(plate.textContent,/Stunned/);
    const changes=new g.window.MutationObserver(()=>{});
    changes.observe(plate,{childList:true,attributes:true,subtree:true});
    api.updateHud();
    assert.equal(changes.takeRecords().length,0);
    changes.disconnect();
    const clear=r.clearLine;
    r.clearLine=()=>false;
    api.updateHud();
    assert.equal(plate.textContent,'');
    r.clearLine=clear;
    api.updateHud();
    assert.ok(plate.textContent);
    api.pause();
    assert.equal(plate.textContent,'');
});

test('the recovery rail uses the learned Chime cooldown and only changes once per tenth',t=>{
    const {g,api,r,el}=floor(t),b=el('pulse');
    r.talents=3<<4;
    press(g,'KeyR');
    assert.equal(r.pulseWait,8);
    assert.equal(b.style.getPropertyValue('--charge'),'0');
    r.pulseWait=4;
    api.updateHud();
    assert.equal(b.style.getPropertyValue('--charge'),'0.5');
    assert.match(b.getAttribute('aria-label'),/Chime 4\.0 seconds$/);
    const changes=new g.window.MutationObserver(()=>{});
    changes.observe(b,{childList:true,attributes:true,subtree:true});
    r.pulseWait=3.91;
    api.updateHud();
    assert.equal(changes.takeRecords().length,0);
    changes.disconnect();
    r.actionWait=r.pulseWait=0;
    api.updateHud();
    assert.equal(b.style.getPropertyValue('--charge'),'');
    assert.equal(b.disabled,false);
    assert.doesNotMatch(b.textContent,/\d/);
});

test('a successful arrow retires the beginner prompt while deliberate aim hints remain available',t=>{
    const {api,r,g,el}=floor(t);
    const [x,z]=r.maze.exit;
    Object.assign(api.position,{x:x*3.2,z:z*3.2});
    api.setHeading(0,-.14);
    api.updateHud();
    assert.match(el('actionHint').textContent,/Hold left/);
    assert.ok(api.shoot());
    api.animateBow(.18);
    assert.equal(r.arrows.length,1);
    api.updateHud();
    assert.equal(el('actionHint').textContent,'');
    press(g,'KeyQ');
    api.updateHud();
    assert.match(el('actionHint').textContent,/fine aim/);
});
