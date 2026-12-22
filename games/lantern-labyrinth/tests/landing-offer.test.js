'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press}=require('./harness');

// Use the real far exit and keep its next Run in the ordinary floor cache.
function descend(t,from,{touch=false,hurt=0,empty=false}={}){
    const g=openGame({town:true,touch,query:'?opening='+from+'&trial=00#playtest'});
    const {window:w,api}=g,$=id=>w.document.getElementById(id);
    const key=k=>press(g,'Key'+k);
    t.after(()=>{assert.deepEqual(g.errors,[]);w.close()});
    api.start();
    const source=api.state.combat;
    source.hurtEnemy(source.enemies.find(e=>e.tier==='guardian'),5000);
    api.syncCombat();
    if(empty)source.coins=0;
    source.health=source.maxHealth-hurt;
    const [x,z]=source.maze.exit;
    Object.assign(api.position,{x:x*3.2,z:z*3.2});
    if(source.gate)key(from===2?'V':'R');
    api.travel();
    assert.equal(api.state.depth,from+1);
    return {api,$,key,run:api.state.combat};
}

test('a fresh F2 quote matches a real purchase and expires when the exact floor resumes',t=>{
    const {api,$,key,run}=descend(t,1);
    const label=$('travel').textContent,price=run.cost('bow'),damage=run.damage,coins=run.coins;
    assert.match(label,/F · Return to town · Resume here/);
    assert.ok(label.includes('+'+(run.damageAtRank(1)-damage)+' damage for '+price+' coins'));
    assert.ok($('travel').classList.contains('arrival'));
    const gate=run.gate,guard=run.enemies[0],map=run.maze;
    assert.match($('revelation').textContent,/\+10 max health · Sweep cuts roots/);
    assert.match($('goal').textContent,/copper screw/i);
    assert.match($('step').textContent,/Pump secured.*mill or cistern/);
    assert.equal($('actionHint').textContent,'');
    key('M');
    assert.match($('roomNote').textContent,/Waygate keeps floor 2.*this expedition/);
    key('M');
    key('F');
    assert.equal(api.state.depth,0);
    assert.equal(api.state.combat.coins,coins);
    api.openShop('bowyer');$('buyBow').click();$('closeShop').click();
    api.openShop('waygate');
    const resume=$('checkpointChoices').firstElementChild;
    assert.match(resume.textContent,/Resume floor 2/);
    resume.click();
    assert.equal(api.state.combat,run);
    assert.equal(api.state.maze,map);
    assert.equal(run.gate,gate);
    assert.equal(run.enemies[0],guard);
    assert.equal(run.coins,coins-price);
    assert.ok(label.includes('+'+(run.damage-damage)+' damage'));
    assert.equal($('travel').textContent,'F · Return to town');
});

test('a wounded checkpoint arrival on touch offers a real free rest and no automatic purchase',t=>{
    const {api,$,run}=descend(t,4,{touch:true,hurt:31});
    const coins=run.coins;
    assert.match($('travel').textContent,/^Return to town · Resume here.*Inn.*\+31 HP free/s);
    $('travel').click();
    assert.equal(api.state.depth,0);
    assert.equal(api.state.combat.health,run.maxHealth-31);
    api.openShop('inn');$('buyHeal').click();$('closeShop').click();
    api.openShop('waygate');
    $('checkpointChoices').lastElementChild.click();
    assert.equal(api.state.combat,run);
    assert.equal(run.coins,coins);
    assert.equal(run.health,run.maxHealth);
    assert.equal($('travel').textContent,'Return to town');
});

test('a healthy, empty purse leaves the ordinary return alone',t=>{
    const {$}=descend(t,1,{empty:true});
    assert.equal($('travel').textContent,'F · Return to town');
});

test('a competing real chest prompt wins and the optional quote stays gone',t=>{
    const {api,$,run}=descend(t,2,{hurt:70});
    assert.match($('travel').textContent,/70 HP free/);
    const chest=run.chests.find(c=>!c.guarded);
    Object.assign(chest,{x:api.position.x,z:api.position.z});
    api.updateHud();
    assert.match($('travel').textContent,/^F · Claim/);
    $('travel').click();
    assert.equal(chest.state,'open');
    assert.equal(api.state.depth,3);
    assert.equal($('travel').textContent,'F · Return to town');
});
