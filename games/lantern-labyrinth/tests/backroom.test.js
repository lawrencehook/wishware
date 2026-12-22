'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../economy'),L=require('../village-ledger'),D=require('../district-book'),P=require('../progress');
const {THREE,openGame,press}=require('./harness');
const Town=require('../heritage-town');

test('a sponsored family brings two workers and three residents without creating cash or rerolling the day',()=>{
    const s=E.create(1);
    assert.equal(E.furnish(s,'family'),false);
    E.act(s,'bakery');
    assert.equal(E.furnish(s,'family'),false,'the 15 gold left over is insufficient');
    s.privateGold=18;
    s.goods[2].stock=4;
    assert.equal(E.furnish(s,'family'),false);
    s.goods[2].stock=5;
    const total=()=>s.privateGold+s.treasury+s.households.reduce((n,h)=>n+h.cash,0);
    const cash=total(),before=E.snapshot(s),clock=s.rng;
    assert.equal(E.furnish(s,'family'),true);
    assert.equal(s.goods[2].stock,0);
    assert.equal(s.privateGold,0);
    assert.equal(s.treasury,before.treasury+1);
    assert.equal(s.households.at(-1).cash,15);
    assert.equal(total(),cash);
    assert.equal(s.rng,clock);
    assert.equal(s.gdp,before.gdp);
    for(const key of ['population','housing','capacity'])assert.equal(s[key],before[key]+3);
    assert.equal(E.snapshot(s).workers,before.workers+2);
    const after=structuredClone(s);
    assert.equal(E.furnish(s,'family'),false);
    assert.equal(E.furnish(s,'oven'),false);
    assert.deepEqual(s,after);
    s.privateGold=100;
    assert.equal(E.act(s,'oven'),false,'no second use for the room');
});

test('each equipment choice still uses the ordinary paid upgrade and its original production rules',()=>{
    for(const [shop,key] of [['bakery','oven'],['mill','kiln']]){
        const s=E.create(1);
        E.act(s,shop);
        s.privateGold=30;
        const reference=structuredClone(s);
        for(const other of ['road',key==='kiln'?'oven':'kiln'])assert.equal(E.furnish(s,other),false);
        assert.ok(E.furnish(s,key));
        assert.ok(E.act(reference,key));
        assert.equal(s.privateGold,12);
        for(let i=0;i<30;i++){E.step(s);E.step(reference)}
        assert.deepEqual(E.snapshot(s),E.snapshot(reference));
        assert.equal(E.furnish(s,'family'),false);
    }
});

test('the ledger replays the exact furnishing date, with a final month only for a late order',()=>{
    for(const [bits,upgrade] of [['011','oven'],['100','kiln']])for(const key of [upgrade,'family']){
        for(let vote=1;vote<=3;vote++){
            const before=D.preview(3,'01011',bits.slice(0,vote)),town=L.settle(before);
            const order=L.furnish(before,key),after=L.settle(order);
            assert.equal(order.roomAt,vote);
            assert.equal(order.credit,before.credit);
            assert.equal(order.council,before.council);
            assert.equal(L.furnish(order,upgrade),order);
            assert.equal(after.day,town.day+(vote===3?30:0));
            if(vote<3){
                assert.equal(after.gdp,town.gdp);
                assert.equal(after.privateGold,town.privateGold-18);
                assert.equal(after.population,town.population+(key==='family'?3:0));
                assert.equal(after.timber,town.timber-(key==='family'?5:0));
            }
            const saved=P.heritage(order,30);
            assert.deepEqual(order,saved);
            let next=saved;
            for(let i=vote;i<3;i++)next=L.build(next,5+i,+bits[i]);
            assert.equal(next.council,bits);
            assert.equal(L.settle(next).day,vote===3?270:240);
            assert.deepEqual(L.settle(next),L.settle({...D.preview(3,'01011',bits),room:key,roomAt:vote}));
        }
    }
});

test('unearned, wrong-shop and future room claims disappear without disturbing older saves',()=>{
    const old=D.preview(2,'01011','01');
    assert.deepEqual(P.heritage(old,25),old);
    for(const [room,roomAt] of [['family',0],['oven',2.5],['family',3],['kiln',1],['tax',1],['oven','2']]){
        assert.deepEqual(P.heritage({...old,room,roomAt},25),old);
    }
    const early=P.heritage({...old,room:'oven',roomAt:1},16);
    assert.equal(early.room,undefined);
    assert.equal(L.furnish(early,'family'),early);
    assert.equal(L.furnish(old,'kiln'),old);
});

test('all four furnished shopfronts keep the same collider, draw count and clear project view',()=>{
    const world=new THREE.Group(),town={boxes:[]};
    const camera=new THREE.PerspectiveCamera(68,1152/704,.06,80),point=new THREE.Vector3();
    function shape(side,key){
        const project=Town.build(THREE,world,town,[-1,-1,-1,-1,-1,side],key);
        const {x,z,height,view}=project.landmarks[0];
        camera.position.set(view.x,1.6,view.z);
        camera.lookAt(x,height,z);
        camera.updateMatrixWorld();
        world.updateMatrixWorld(true);
        const boxes=town.boxes.slice();
        let draws=0,tris=0,top=Infinity;
        world.traverse(o=>{
            if(!o.isMesh)return;
            draws++;
            tris+=o.geometry.index.count/3;
            const attr=o.geometry.attributes.position;
            for(let i=0;i<attr.count;i++){
                point.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld).project(camera);
                assert.ok(Number.isFinite(point.x+point.y+point.z));
                if(Math.abs(point.x)<.4)top=Math.min(top,352*(1-point.y));
            }
        });
        assert.ok(top>=115,'story header clear above '+key+' on shop '+side+' at '+top);
        project.dispose();
        assert.equal(world.children.length+town.boxes.length,0);
        return {draws,tris,boxes};
    }
    for(const side of [0,1]){
        const plain=shape(side);
        for(const key of [side?'kiln':'oven','family']){
            const art=shape(side,key);
            assert.equal(art.draws,plain.draws);
            assert.deepEqual(art.boxes,plain.boxes);
            assert.ok(art.tris>plain.tris&&art.tris-plain.tris<900,key+' triangle budget '+(art.tris-plain.tris));
        }
    }
});

function start(t,saved,query){
    const g=openGame({town:true,saved,query});
    t.after(()=>{g.window.close();assert.deepEqual(g.errors,[])});
    g.api.start();
    const $=sel=>g.window.document.querySelector(sel);
    const stored=()=>JSON.parse(g.window.localStorage.getItem(P.KEY));
    return {g,$,stored,hero:g.api.state.combat};
}
for(const side of [0,1])test('the '+(side?'sawmill':'bakery')+' practice jump previews both choices and visits a furnished Yard without saving',t=>{
    const saved={version:1,coins:21,highestDepth:9};
    const {g,$,stored,hero}=start(t,saved,'?district=2&built=01011&council='+side+'&moment=room#playtest');
    assert.equal(g.api.state.phase,'village');
    const town=L.settle(hero.heritage),cash=hero.coins,credit=hero.heritage.credit;
    const shop=$('[data-room="'+(side?'kiln':'oven')+'"]'),family=$('[data-room="family"]');
    assert.match($('.roomTable caption').textContent,/210/);
    shop.click();
    const stale=$('#roomConfirm');
    family.click();
    stale.click();
    assert.equal(hero.heritage.room,undefined,'only the visible order can commit');
    assert.ok($('#roomConfirm').textContent.includes('session'));
    if(side)shop.click();
    const order=$('#roomConfirm');
    order.click();order.click();
    assert.equal(hero.heritage.room,side?'kiln':'family');
    assert.equal(hero.coins,cash);
    assert.equal(hero.heritage.credit,credit);
    assert.equal(L.settle(hero.heritage).privateGold,town.privateGold-18);
    assert.match($('.homeMemory').textContent,side?/kiln/:/Wren/);
    $('.homeMemory ~ button').click();
    assert.equal(g.api.state.phase,'playing');
    press(g,'KeyF');
    assert.equal(g.api.state.phase,'village');
    assert.ok($('#yardRoom'));
    assert.equal($('#roomConfirm'),null);
    assert.deepEqual(stored(),saved);
});

test('an older completed town can choose a room, save it and reopen the same ferry month',t=>{
    const prior={version:1,highestDepth:30,coins:42,heritage:D.preview(3,'01011','011')};
    const {g,$,stored}=start(t,prior);
    press(g,'KeyH');
    $('#roomLink').click();
    assert.match($('.roomTable').textContent,/270.*Ferry bakers/);
    $('[data-room="family"]').click();
    $('#roomConfirm').click();
    assert.equal(stored().heritage.roomAt,3);
    assert.equal(stored().heritage.room,'family');
    assert.equal(stored().coins,42);
    const next=start(t,stored());
    press(next.g,'KeyH');
    next.$('#findTab5').click();
    assert.equal(next.$('#roomConfirm'),null);
    assert.equal(L.settle(next.hero.heritage).day,270);
    assert.match(next.$('#yardRoom').textContent,/270/);
    assert.match(next.$('.homeMemory').textContent,/Wren/);
});
