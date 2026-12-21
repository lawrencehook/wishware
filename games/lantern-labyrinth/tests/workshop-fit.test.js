'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const Maze = require('../maze');
const Coach = require('../combat-coach');
const Combat = require('../combat');
const {openGame} = require('./harness');

function expedition() {
    const coach = Coach.create();
    const hero = new Combat.Run(Maze.generate(19,'Bram'),1);
    const hit = (kind,amount,depth=1) => {
        const blow = {sourceName:kind || 'Sentinel',sourceKind:kind,charge:!kind};
        coach.hit({time:1,depth,health:50},{type:'damage',amount,blow,x:0,z:1},{x:0,z:0});
    };
    return {hero,hit,coach,tip:()=>coach.fitting(hero)};
}

test('only actual counters count, and the largest move across floors wins',()=>{
    const {hero,hit,coach,tip}=expedition();
    hero.relics=Combat.RELICS.ember.bit;
    hit('Briars',44);hit('Cinder Moth',45);hit('Fissure',0);
    assert.equal(tip(),null);
    hit('Volley',12,3);hit('Fault',19,12);hit('Volley',8,12);
    assert.match(tip().text,/Volley cost 20 HP last trip.*25% fewer/);
    assert.equal(tip().control,'relic-ember');
    hit('Fault',10,12);
    assert.match(tip().text,/Fault cost 29 HP.*Break sight/);
    assert.equal(tip().control,undefined);
    coach.depart();
    assert.equal(tip(),null);
});

test('early Sentinel charges never upsell, while a later rush has a free counter',()=>{
    const {hero,hit,coach,tip}=expedition();
    hero.coins=100;
    hit(null,12,4);
    assert.match(tip().text,/any bow/);
    assert.equal(tip().control,undefined);
    coach.depart();
    hero.coins=hero.cost('heavy')-1;
    hit(null,12,5);
    assert.match(tip().text,/head.*1 short/);
    assert.equal(tip().control,undefined);
    hero.coins++;
    assert.equal(tip().control,'bow-heavy');
    assert.ok(tip().show.includes(hero.cost('heavy')+' coins'));
    assert.ok(hero.buy('heavy'));
    assert.equal(tip().control,undefined);
    assert.ok(hero.buy('balanced'));
    assert.match(tip().show,/Free swap/);
});

function visit(t,touch=false) {
    const g=openGame({town:true,touch,query:'?opening=1&trial=00#playtest'});
    const {api,window:w}=g,$=id=>w.document.getElementById(id);
    t.after(()=>{assert.deepEqual(g.errors,[]);w.close()});
    api.start();
    return {api,$,doc:w.document,run:api.state.combat,show:()=>$('serviceInfo').querySelector('button')};
}

test('the Ember link opens a closed rack without equipping or charging the player',t=>{
    const {api,run,$,doc,show}=visit(t,true);
    run.relics=Combat.RELICS.ember.bit;
    run.fire={kind:'Fissure',x:api.position.x,z:api.position.z,radius:2,damage:13,next:0,pulses:1};
    run.burn(api.position);api.syncCombat();
    api.travel();
    api.openShop('bowyer');
    const hero=api.state.combat,coins=hero.coins;
    assert.match($('serviceInfo').textContent,/Fissure cost 13 HP/);
    assert.equal($('relicRack').open,false);
    show().click();
    assert.equal($('relicRack').open,true);
    assert.equal(doc.activeElement,$('relic-ember'));
    assert.equal(hero.relic,'none');
    doc.activeElement.click();
    assert.equal(hero.coins,coins);
    assert.equal(hero.relic,'ember');
    assert.match($('serviceInfo').textContent,/Ember equipped.*Cross the lane/);
    assert.equal(show(),null);
    $('closeShop').click();api.openShop('waygate');
    assert.doesNotMatch($('serviceInfo').textContent,/Fissure/);
    $('checkpointChoices').firstElementChild.click();
    assert.equal(api.state.combat,run);
    api.travel();api.openShop('bowyer');
    assert.doesNotMatch($('serviceInfo').textContent,/last trip/);
});

test('the Longbow pointer updates after purchases and voluntary switches',t=>{
    const {api,run,$,show,doc}=visit(t);
    run.coins=run.cost('heavy')+run.cost('speed');
    run.hurtPlayer({kind:'Undertow',...api.position},18);api.syncCombat();
    api.travel();api.openShop('bowyer');
    const hero=api.state.combat;
    show().click();
    assert.equal(doc.activeElement,$('bow-heavy'));
    assert.equal(hero.coins,run.coins);
    assert.equal(hero.bowStyle,'balanced');
    doc.activeElement.click();
    assert.equal(hero.coins,hero.cost('speed'));
    assert.equal(hero.bowStyle,'heavy');
    assert.equal(show(),null);
    $('bow-balanced').click();
    assert.match(show().textContent,/Free swap/);
    $('buySpeed').click();
    assert.equal(hero.coins,0);
    assert.equal($('serviceInfo').querySelectorAll('button').length,1);
});

test('a fatal hit records clipped HP and affordability after coins are lost',t=>{
    const {api,run,$,show}=visit(t);
    run.health=3;run.coins=45;
    run.hurtPlayer({kind:'Fault',...api.position},30);
    api.syncCombat();api.die();api.start();
    api.openShop('bowyer');
    const hero=api.state.combat;
    assert.equal(hero.coins,33);
    assert.match($('serviceInfo').textContent,/Fault cost 3 HP last trip.*Break sight.*7 short/);
    assert.equal(show(),null);
});
