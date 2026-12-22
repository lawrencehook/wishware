'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press}=require('./harness');
const D=require('../district-book'),L=require('../village-ledger'),P=require('../progress');

function visit(t,options={}){
    const g=openGame({town:true,...options});
    const $=selector=>g.window.document.querySelector(selector);
    t.after(()=>{g.window.close();assert.deepEqual(g.errors,[])});
    return {api:g.api,$,text:id=>$('#'+id).textContent,key:k=>press(g,'Key'+k),
        saved:()=>JSON.parse(g.window.localStorage.getItem(P.KEY))};
}

test('the journal separates automatic rewards from the first water vote and shows real output only after a month',t=>{
    const {api,$,text,key,saved}=visit(t);
    api.start();
    key('M');
    assert.match(text('journalVillage'),/12 residents/);
    assert.doesNotMatch(text('journalVillage'),/GDP/);
    assert.match($('#projects h3').textContent,/Automatic/);
    assert.equal($('#projects').querySelectorAll('div').length,4);
    key('M');
    api.openShop('waygate');
    $('#checkpointChoices button').click();
    const run=api.state.combat;
    assert.ok(run.openChest(run.chests.find(c=>!c.guarded)));
    api.syncCombat();api.updateHud();
    key('M');
    assert.match(text('journalVillage'),/trails/);
    key('M');
    api.travel();
    key('M');
    assert.match(text('journalVillage'),/Choose a project · H/);
    $('#journalVillage').click();
    $('#findContent .councilPlans button').click();
    $('#commission').click();
    key('M');
    const town=L.settle(saved().heritage);
    assert.equal(town.day,30);
    assert.ok(text('journalVillage').includes(town.population+' residents · '+town.gdp.toFixed(1)+' GDP/day'));
    assert.ok($('#projects .current').textContent.includes('Floor 2'));
});

for(const side of [0,1])test('the '+(side?'sawmill':'bakery')+' jump explains the actual offer and links the matching study',t=>{
    const old={version:1,highestDepth:4,coins:42};
    const query='?district=2&built=10001&council='+side+'&moment=room#playtest';
    const {api,$,text,saved}=visit(t,{query,saved:old});
    assert.match(text('play'),side?/sawmill/:/bakery/);
    assert.match(text('menuCopy'),/18 private gold.*Wren/);
    assert.match(text('menuCopy'),side?/kiln/:/oven/);
    const link=new URL($('#testMode a[href*="study=room"]').href);
    assert.equal(link.searchParams.get('built'),'10001');
    assert.equal(link.searchParams.get('yard'),side?'mill':'bakery');
    api.start();
    assert.ok($('[data-room="'+(side?'kiln':'oven')+'"]'));
    assert.ok($('[data-room="family"]'));
    assert.deepEqual(saved(),old);
});

for(const fair of [false,true])test('the '+(fair?'saved fair':'reserve tour')+' points to both memories and reports only available bakers',t=>{
    const {api,$,text,key}=visit(t,fair?
        {saved:{version:1,highestDepth:30,heritage:D.preview(3,'01011','011')},touch:true}:
        {query:'?district=3&built=01011&council=010#playtest'});
    assert.match(text('menuCopy'),/late ferry.*well/);
    if(fair)assert.match(text('menuCopy'),/Tap Finds/);
    else assert.match(text('play'),/Square/);
    api.start();
    key('M');
    assert.match(text('journalVillage'),/Ferry & well/);
    if(fair)assert.doesNotMatch(text('journalVillage'),/\bH\b/);
    assert.match(text('journalStory'),fair?/1 baker\b/:/3 bakers/);
    $('#journalVillage').click();
    assert.ok($('#ticketVisit'));
    $('#ferryVisit').click();
    assert.ok($('#ferryJobs button'));
});
