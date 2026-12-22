'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Ledger=require('../village-ledger');
const {openGame,press}=require('./harness');

function visit(t,pack,touch=false){
    const heritage={...Ledger.preview(1,'0'),credit:0,pack};
    const g=openGame({town:true,touch,saved:{version:1,highestDepth:1,coins:15,heritage}});
    const {api,window:w}=g,el=id=>w.document.getElementById(id);
    t.after(()=>{assert.deepEqual(g.errors,[]);w.close()});
    api.start();
    const button=el('useProvision'),reserve=el('hpReserve');
    assert.equal(button.hidden,true);
    assert.equal(reserve.hidden,true);
    api.openShop('waygate');
    assert.ok(api.fastTravel(1));
    return {g,api,button,reserve,el,run:api.state.combat};
}

test('striped flask preview uses the actual heal cap, partial health and single use',t=>{
    const {g,api,run,button,reserve}=visit(t,'flask');
    const health=n=>{run.health=n;api.updateHud()};
    const max=run.maxHealth;
    assert.equal(button.textContent,'C · Flask');
    assert.equal(reserve.hidden,true);
    press(g,'KeyC');
    assert.equal(run.heritage.pack,'flask');
    assert.match(button.title,/Health full/);
    health(max-9);
    assert.equal(button.textContent,'C · Heal +9');
    assert.equal(reserve.hidden,false);
    assert.equal(reserve.style.transform,'scaleX(1)');
    assert.equal(button.getAttribute('aria-label'),button.title);
    assert.equal(button.classList.contains('urgentSupply'),false);
    health(17);
    assert.equal(button.textContent,'C · Heal +25');
    assert.equal(reserve.style.transform,'scaleX('+42/max+')');
    assert.ok(button.classList.contains('urgentSupply'));
    assert.equal(run.health,17);
    press(g,'KeyC');
    assert.equal(run.health,42);
    assert.equal(button.hidden,true);
    assert.equal(reserve.hidden,true);
    press(g,'KeyC');
    assert.equal(run.health,42);
});

test('a carried thread names the stairs and the touch prompt names the actual control',t=>{
    const {g,api,run,button,reserve,el}=visit(t,'thread',true);
    press(g,'KeyH');
    assert.match(el('villageDesk').textContent,/Tap “To stairs”\. Your progress/);
    press(g,'KeyH');
    run.health=19;api.updateHud();
    assert.equal(button.textContent,'At stairs');
    assert.equal(button.classList.contains('readySupply'),false);
    button.click();
    assert.equal(run.heritage.pack,'thread');
    const [x,z]=run.maze.exit,old=run.sealed;
    Object.assign(api.position,{x:x*3.2,z:z*3.2});
    api.updateHud();
    assert.equal(button.textContent,'To stairs');
    assert.equal(button.classList.contains('urgentSupply'),true);
    assert.match(button.getAttribute('aria-label'),/Return thread.*floor 1/);
    assert.equal(reserve.hidden,true);
    button.click();
    assert.equal(api.state.combat,run);
    assert.equal(run.health,19);
    assert.equal(run.sealed,old);
    assert.equal(button.hidden,true);
    assert.match(el('favorAlert').textContent,/Tap Return to town/);
    assert.equal(api.position.z,run.maze.start[1]*3.2);
    assert.equal(api.position.x,run.maze.start[0]*3.2);
});
