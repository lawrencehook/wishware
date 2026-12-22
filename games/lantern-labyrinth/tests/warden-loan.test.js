'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Warden=require('../field-warden');
const Coach=require('../combat-coach');
const {openGame,press}=require('./harness');

test('the mirror post only serves the two Hunter landings and never changes a running fight',()=>{
    for(let depth=0;depth<32;depth++){
        const run={depth,health:60,enemies:[]};
        if(depth===4||depth===5){
            assert.equal(Warden.rack(run,true),'');
            assert.match(Warden.rack(run,false),/stairs/);
            for(const occupied of [{fire:{}},{arrows:[{}]},{pulseWait:.2},{actionWait:.2},
                {enemies:[{health:1,tell:{}}]},{enemies:[{health:1,alert:3}]}]){
                assert.ok(Warden.rack({...run,...occupied},true));
            }
            assert.equal(Warden.rack({...run,maze:{warehouse:true}},true),undefined);
        }else assert.equal(Warden.rack(run,true),undefined);
    }
});

test('a loan stays quiet until a blockable hit is due and warns about the second hook',()=>{
    const run={depth:4,health:60,time:6,clearLine:()=>true,enemies:[],events:[],hitGraceUntil:0};
    const p={x:0,y:0,z:0},mirror=Warden.equip(run);
    mirror.face(p,0);
    const text=()=>Coach.cue(run,p);
    assert.equal(text(),'');
    const hunter={id:1,health:5,x:0,z:-4,tell:{fromX:0,fromZ:-4,x:0,z:1,radius:.86,lane:true,remaining:.7,word:'dart',counter:true}};
    run.enemies.push(hunter);
    assert.match(text(),/Leave lane/);
    hunter.tell.remaining=.57;
    assert.match(text(),/R to guard/);
    mirror.touch=true;
    assert.match(text(),/Tap Guard/);
    mirror.face(p,Math.PI);
    assert.match(text(),/Leave lane/);
    mirror.raise(run,p,0);
    assert.match(text(),/Hold Fire/);
    run.time+=.57;
    assert.ok(mirror.intercept(run,hunter));
    hunter.tell.remaining=.65;
    assert.match(text(),/Sidestep and Fire/);
    hunter.tell=null;
    assert.match(text(),/Return shot/);
    hunter.z=-1;
    hunter.bellClock=.35;
    assert.match(text(),/Step out/);
    assert.doesNotMatch(text(),/Chime/);
});

for(const touch of [false,true])test('floor '+(touch?5:4)+' offers a free loan and returns it before the Waygate resumes a cached floor',t=>{
    const depth=touch?5:4,saved={highestDepth:2,coins:12};
    const g=openGame({town:true,opening:depth,touch,saved}),{api,window:w}=g;
    const $=id=>w.document.getElementById(id);
    t.after(()=>{w.close();assert.deepEqual(g.errors,[])});
    const skills=()=>touch?$('openArts').click():press(g,'KeyP');
    const back=()=>$('closeArts').click();
    const hand=()=>api.state.camera.getObjectByName('Warden · Mirror shield');
    api.start();
    const r=api.state.combat,coins=r.coins,points=r.talents;
    assert.equal(r.mirror,undefined);
    assert.match($('step').textContent,/Skills · Borrow/);
    assert.equal(hand(),undefined);
    skills();
    assert.equal($('wardenRack').hidden,false);
    assert.equal($('switchArt').disabled,false);
    assert.equal(w.document.activeElement,$('switchArt'));
    $('switchArt').click();
    assert.ok(r.mirror);
    assert.ok(hand());
    assert.match($('rackTitle').textContent,/equipped/);
    assert.match($('artsTip').textContent,touch?/Tap Guard/:/Press R/);
    assert.equal(r.talents,points);
    assert.equal(r.coins,coins);
    assert.equal($('switchArt').textContent,'Use Chime');
    $('switchArt').click();
    assert.equal(hand(),undefined);
    assert.equal(r.mirror,undefined);
    $('switchArt').click();
    back();
    assert.match($('pulse').textContent,/Guard/);
    assert.equal($('threatCue').hidden,true);
    if(touch)$('pulse').click();else press(g,'KeyR');
    assert.ok(r.mirror.up(r));
    skills();
    assert.equal($('switchArt').disabled,true);
    assert.match($('rackHint').textContent,/recharge/);
    back();
    api.travel();
    assert.equal(api.state.depth,0);
    assert.equal(hand(),undefined);
    assert.equal(r.mirror,undefined);
    assert.equal(api.state.weaponRig.visible,true);
    api.openShop('waygate');api.fastTravel(depth);
    assert.equal(api.state.combat,r);
    assert.match($('pulse').textContent,/Chime/);
    assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')),saved);
});
