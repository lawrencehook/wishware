'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const K=require('../keepsakes');
const P=require('../progress');
const L=require('../village-ledger');
const Maze=require('../maze');
const Town=require('../town');
const Refuge=require('../refuge');
const HeritageTown=require('../heritage-town');
const {openGame,press,THREE:T}=require('./harness');

test('keepsakes can be picked in either order, only after discovery and only once',()=>{
    const hero={depth:0,highestDepth:5,heritage:L.preview(5,'01011')};
    assert.equal(K.choose(hero,'dawn',1),null);
    hero.highestDepth=6;
    assert.equal(K.choose(hero,'marks',1),null);
    assert.equal(K.choose(hero,'ticket',1),null);
    assert.equal(K.choose(hero,'dawn','0'),null);
    assert.equal(K.choose({...hero,depth:6},'dawn',0),null);
    const launch=K.choose(hero,'dawn',0);
    assert.equal(launch.keepsakes,'0-');
    assert.equal(hero.heritage.keepsakes,undefined);
    hero.highestDepth=18;
    const first=K.choose(hero,'marks',1);
    hero.heritage=first;
    assert.equal(first.keepsakes,'-1');
    assert.equal(K.choose(hero,'marks',0),null);
    assert.deepEqual(K.choose(hero,'dawn',0),{...launch,keepsakes:'01'});
});

test('two static props fit the forge, stall and bedside without touching the route',()=>{
    for(const highestDepth of [6,13,15])for(const pick of [0,1]){
        const world=new T.Group(),map=Maze.town(),town=Town.build(map);
        Refuge.build(T,world,town,highestDepth);
        const district=HeritageTown.build(T,world,town,Array(8).fill(pick));
        const original=town.boxes.slice();
        const hero={highestDepth,depth:0,heritage:P.heritage({keepsakes:String(pick).repeat(2)},highestDepth)};
        K.paint(T,world,hero);K.paint(T,world,hero);
        const art=[];
        world.traverse(o=>{if(o.name==='dawn'||o.name==='marks')art.push(o)});
        assert.equal(art.length,highestDepth===6?1:2);
        for(const part of art){
            assert.equal(part.parent.name,part.name==='dawn'?'Bram’s forge':highestDepth===13?'Apple market':'The refuge');
            if(part.name==='marks'&&highestDepth===15){
                assert.ok(part.position.z < -2,'north cot above Ada, away from the sleeping traveller');
                assert.ok(part.position.x < 0,'her face stays visible beside the carving');
            }
            assert.equal(part.castShadow,false);
            assert.ok(part.geometry.index.count/3<2200);
            assert.ok(Number.isFinite(part.geometry.boundingSphere.radius));
            const {view}=K.site(world,hero,part.name);
            assert.ok(Town.canStand(map,town,view.x,view.z,0),'view at '+[view.x,view.z]);
            assert.deepEqual(district.safePoint(view.x,view.z),view);
            const clear=([[.35,0],[-.35,0],[0,.35],[0,-.35]]).some(([dx,dz])=>
                Town.canStand(map,town,view.x+dx,view.z+dz,0));
            assert.ok(clear,'leave the view by walking');
        }
        assert.deepEqual(town.boxes,original);
        district.dispose();
    }
});

test('a returning player previews freely, visits a real scene and finds it after reloading',t=>{
    const saved={version:1,highestDepth:13,coins:29,heritage:{found:0,works:[],pack:'',credit:0}};
    let restore;
    function play(snapshot){
        const g=openGame({town:true,saved:snapshot,touch:true}),{window:w,api}=g;
        t.after(()=>{assert.deepEqual(g.errors,[]);w.close()});
        const $=s=>w.document.querySelector(s);
        api.start();press(g,'KeyH');
        return {api,$,w};
    }
    {
        const {api,$,w}=play(saved);
        const funds=w.localStorage.getItem(P.KEY);
        $('#keepsakes button').click();
        $('#keepsakeDetails .findOptions button:first-child').click();
        const stale=$('#keepChoice');
        $('#keepsakeDetails .findOptions button:last-child').click();
        stale.click();
        assert.equal(w.localStorage.getItem(P.KEY),funds);
        assert.match($('#keepChoice').textContent,/bread/);
        $('#keepChoice').click();
        restore=JSON.parse(w.localStorage.getItem(P.KEY));
        assert.equal(restore.heritage.keepsakes,'1-');
        assert.equal(restore.coins,saved.coins);
        assert.equal(w.document.activeElement,$('#visitKeepsake'));
        assert.match($('#visitKeepsake').textContent,/Forge/);
        $('#visitKeepsake').click();
        assert.equal(api.state.phase,'playing');
        assert.match($('#travel').textContent,/Inspect Tansy’s bread/);
        assert.match($('#step').textContent,/crumbs/);
        api.travel();
        assert.equal(api.state.phase,'village');
        assert.equal(w.document.activeElement,$('#visitKeepsake'));
        assert.equal($('#keepChoice'),null);
    }
    const {api,$,w}=play(restore);
    assert.ok(api.state.world.getObjectByName('dawn'));
    $('#keepsakes button').click();
    assert.equal($('#keepChoice'),null);
    $('#keepsakes > div:first-child button:last-child').click();
    $('#keepsakeDetails .findOptions button:first-child').click();
    $('#keepChoice').click();
    assert.equal(JSON.parse(w.localStorage.getItem(P.KEY)).heritage.keepsakes,'10');
    assert.match($('#visitKeepsake').textContent,/Apple stall/);
    $('#visitKeepsake').click();
    assert.match($('#travel').textContent,/Inspect Red fish/);
});

test('a temporary visit can compare both designs and see the chosen one over Ada’s bed',t=>{
    const saved={version:1,highestDepth:1,coins:3};
    const game=openGame({town:true,saved,query:'?moment=refuge#playtest'});
    const {api,window:w}=game,$=selector=>w.document.querySelector(selector);
    t.after(()=>{assert.deepEqual(game.errors,[]);w.close()});
    api.start();press(game,'KeyH');
    $('#keepsakes > div:first-child button:last-child').click();
    $('#keepsakeDetails .findOptions button:last-child').click();
    const stale=$('#keepChoice');
    assert.match(stale.parentElement.textContent,/Ada’s bed.*This session/);
    $('button#findTab5').click();
    stale.click();
    assert.equal(api.state.combat.heritage.keepsakes,undefined);
    $('#keepsakes > div:first-child button:last-child').click();
    $('#keepsakeDetails .findOptions button:last-child').click();
    $('#keepChoice').click();
    assert.match($('#villageNotice').textContent,/Little fleet kept for this session/);
    $('#visitKeepsake').click();
    assert.match($('#step').textContent,/Ada.*sail/);
    assert.equal(api.state.world.getObjectByName('marks').parent.name,'The refuge');
    assert.deepEqual(JSON.parse(w.localStorage.getItem(P.KEY)),saved);
});

test('only the exact no-save stall shortcut opens the height marks at floor 13',t=>{
    const saved={version:1,highestDepth:2,coins:9};
    for(const suffix of ['#playtest','','&built=11111#playtest']){
        const g=openGame({town:true,saved,query:'?moment=market&marks=1'+suffix});
        const {api,window:w}=g,$=s=>w.document.querySelector(s);
        t.after(()=>{assert.deepEqual(g.errors,[]);w.close()});
        api.start();
        if(suffix==='#playtest'){
            assert.equal(api.state.combat.highestDepth,13);
            assert.equal(api.state.phase,'village');
            assert.equal(w.document.activeElement,$('#keepsakeDetails .findOptions button'));
            w.document.activeElement.click();
            $('#keepChoice').click();
            assert.match($('#visitKeepsake').textContent,/Apple stall/);
            $('#visitKeepsake').click();
            assert.equal(api.state.world.getObjectByName('marks').parent.name,'Apple market');
            assert.deepEqual(JSON.parse(w.localStorage.getItem(P.KEY)),saved);
        }else{
            assert.equal(api.state.combat.highestDepth,suffix?1:2);
            assert.equal(api.state.phase,'playing');
        }
    }
});
