'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press}=require('./harness');
const L=require('../village-ledger'),D=require('../district-book');
const Ferry=require('../late-ferry');
const T=require('../../../libs/three-0.128.0/three.min.js');
const strand='The late ferry · Five paper boats';
const {KEY}=require('../progress');
const full=code=>D.preview(3,code.slice(0,5),code.slice(5));

test('a rounded figure on the household ledger cannot free a shift the town cannot cover',()=>{
    for(const days of [-1,NaN,Infinity,'1',undefined])assert.equal(Ferry.hands(days),0);
    for(const [days,trips] of [[0,1],[.96,1],[1,2],[1.96,2],[2,3],[2.9999,3],[3,4],[4.58,4]]){
        assert.equal(Ferry.hands(days),trips);
        assert.equal(Ferry.landing(full('01011011'),{foodDays:days}).hands,trips);
    }
});

test('the eighth commitment opens the landing, with shifts grounded in the closing bread stock',()=>{
    for(const [code,hands] of [['01011111',1],['01011011',2],['00000111',3],['01011010',4]]){
        const record=full(code),town=L.settle(record);
        const snapshot=JSON.stringify([record,town]),shift=Ferry.landing(record,town);
        assert.equal(shift.hands,hands);
        assert.equal(shift.hands,1+Math.min(3,Math.floor(town.food/(town.population*.65))));
        assert.equal(shift.tea,code.endsWith('1')?3:-1);
        assert.equal(shift.used,0);
        assert.equal(shift.news(0),null);
        for(const index of [shift.tea,-1,5,1.4,'2',NaN])assert.equal(shift.toggle(index),false);
        const open=shift.errands.map((_,i)=>i).filter(i=>i!==shift.tea);
        for(const first of open){
            shift.reset();
            assert.equal(shift.used,0);
            assert.ok(shift.toggle(first));
            const others=open.filter(i=>i!==first);
            for(let i=0;i<hands-1;i++)assert.ok(shift.toggle(others[i]));
            assert.equal(shift.first,first);
            assert.equal(shift.used,hands);
            assert.equal(shift.toggle(others[hands-1]),false);
            for(const [i,e] of shift.errands.entries())
                assert.equal(shift.news(i),i===first?e.result:shift.assigned(i)?e.help:e.wait);
            assert.ok(shift.toggle(first));
            assert.equal(shift.used,hands-1);
            assert.equal(shift.news(first),null);
        }
        assert.equal(JSON.stringify([record,town]),snapshot);
    }
    for(const old of [undefined,{},L.preview(5,'01011'),D.preview(3,'01011','01')]){
        assert.equal(Ferry.ready(old),false);
        assert.equal(Ferry.landing(old,{foodDays:4}),null);
    }
    assert.equal(Ferry.landing(full('00000000'),{foodDays:NaN}),null);
});

test('an earlier housing, river or workshop choice cannot be mistaken for a current supply of bread',()=>{
    const histories=['00000000','01110010','11111111','10000101'];
    for(const code of histories)for(const days of [0,.99999,1,1.15,1.9999,2,3,4.78]){
        const story=Ferry.landing(full(code),{foodDays:days});
        assert.equal(story.hands,1+Math.min(3,Math.floor(days)));
        assert.match(story.errands[1].result,code[5]==='0'?/bakery table/:/sawmill/);
        assert.match(story.errands[3].result,code[6]==='0'?/violet/:/well/);
    }
});

function start(t,options){
    const g=openGame({town:true,...options}),{api,window:w}=g;
    t.after(()=>{w.close();assert.deepEqual(g.errors,[])});
    const doc=w.document,el=id=>doc.getElementById(id);
    api.start();
    return {g,api,w,doc,el};
}

for(const fair of [false,true])test((fair?'fair':'reserve')+' shortcut lets the player revise a choice, try a new night and keep the well',t=>{
    const saved={version:1,highestDepth:4,coins:31};
    const query='?district=3&built=01011&council=01'+Number(fair)+'&moment=ferry#playtest';
    const {g,api,w,doc,el}=start(t,{query,saved,touch:fair});
    const before=JSON.stringify(api.state.combat.heritage);
    assert.equal(api.state.phase,'village');
    assert.equal(doc.activeElement,el('ferryClose'));
    assert.equal(el('villagePanel').getAttribute('aria-labelledby'),'ferryTitle');
    assert.ok(el('findContent').closest('[hidden]'));
    const options=[...el('ferryJobs').children],send=el('ferrySend'),hands=fair?2:4;
    const lamps=()=>doc.querySelectorAll('#ferryMap [data-lamp].lit:not(.quayReply)').length;
    assert.equal(options.length,5);
    assert.equal(options[3].disabled,fair);
    assert.equal(lamps(),Number(fair));
    options[2].focus();
    options[2].dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
    assert.equal(doc.activeElement,options[fair?4:3]);
    assert.equal(lamps(),Number(fair),'arrow keys only move focus');
    assert.ok(send.disabled);
    assert.equal(el('ferryDawn').hidden,true);
    options[2].click();
    assert.equal(options[2].getAttribute('aria-pressed'),'true');
    assert.match(el('ferryCount').textContent,/You help Ada/);
    assert.equal(lamps(),1+Number(fair));
    options[2].click();
    assert.ok(send.disabled);
    assert.equal(lamps(),Number(fair));
    for(const i of fair?[2,4]:[2,1,0,3])options[i].click();
    assert.equal(send.disabled,false);
    assert.equal(lamps(),hands+Number(fair));
    options[fair?1:4].click();
    assert.match(el('ferryLine').textContent,/busy/);
    send.click();
    assert.equal(doc.activeElement,el('ferryDawn'));
    assert.equal(el('ferryDawn').hidden,false);
    assert.match(el('ferryDawn').textContent,/red apple/);
    const lights=api.state.world.getObjectByName(strand);
    assert.equal(lights.userData.lamps,fair?28:15);
    assert.equal(lights.userData.noBatch,true);
    assert.equal(lights.castShadow,false);
    assert.ok(lights.geometry.index.count/3<650);
    assert.equal(el('ferryVisitLights').hidden,false);
    assert.ok(el('ferryMap').querySelector('.quayReply.lit'));
    assert.ok(options.every(b=>!b.disabled));
    const times=lamps();
    options[3].click();
    assert.match(el('ferryNews').textContent,fair?/tea sellers/:/baker/);
    options[fair?1:4].click();
    assert.match(el('ferryNews').textContent,fair?/one precious bundle/:/quiet bell/);
    assert.equal(lamps(),times,'reading an account never changes the dispatch');
    el('ferryAgain').click();
    assert.equal(doc.activeElement,options[0]);
    assert.equal(lamps(),Number(fair));
    assert.ok(send.disabled);
    assert.equal(el('ferryDawn').hidden,true);
    el('ferryBack').click();
    assert.equal(el('ferrySheet'),null);
    assert.equal(doc.activeElement,el('ferryVisit'));
    assert.equal(el('villagePanel').getAttribute('aria-labelledby'),'findTitle');
    el('ferryVisit').click();
    assert.equal(el('ferryDawn').hidden,true);
    assert.equal(api.state.world.getObjectByName(strand),lights);
    for(const i of fair?[0,1]:[0,1,2,4])el('ferryJobs').children[i].click();
    el('ferrySend').click();
    assert.equal(api.state.world.getObjectByName(strand).userData.lamps,fair?11:23);
    el('ferryVisitLights').click();
    assert.equal(api.state.phase,'playing');
    api.updateHud();
    press(g,'KeyF');
    assert.equal(api.state.phase,'village');
    assert.ok(el('ferryVisit'));
    assert.equal(el('ferrySheet'),null);
    press(g,'Escape');
    press(g,'KeyH');
    assert.equal(el('ferrySheet'),null);
    el('ticketVisit').click();
    api.updateHud();
    press(g,'KeyF');
    assert.ok(el('ticketSheet'));
    assert.equal(el('ferrySheet'),null);
    press(g,'Escape');
    assert.equal(api.state.phase,'playing');
    if(!fair){
        const last=api.state.world.getObjectByName(strand);
        let surfaces=0,buffers=0;
        last.material.addEventListener('dispose',()=>surfaces++);
        last.geometry.addEventListener('dispose',()=>buffers++);
        api.openShop('waygate');
        assert.ok(api.fastTravel(5));
        assert.equal(api.state.depth,5);
        assert.deepEqual([surfaces,buffers],[1,1]);
        press(g,'KeyF');
        assert.equal(api.state.depth,0);
        assert.equal(api.state.world.getObjectByName(strand),undefined,'the boats only last one visit');
        press(g,'KeyH');
        assert.ok(el('ferryVisit'));
        assert.equal(el('ferrySheet'),null);
    }
    assert.equal(JSON.stringify(api.state.combat.heritage),before);
    assert.equal(w.localStorage.getItem(KEY),JSON.stringify(saved));
    assert.equal(w.localStorage.getItem('bellwick-test-v1'),null);
});

test('five paper boats use a single retained material and release the old strand on a new dispatch',()=>{
    for(const [choice,name] of [['0','Grain reserve'],['1','Night fair']]){
        const world=new T.Group(),site=new T.Group(),record=full('0101101'+choice);
        assert.equal(Ferry.signal(T,world,record,4),false,'no stand-alone scene');
        site.name=name;
        site.position.set(-14.55,0,29);
        site.rotation.y=Math.PI*.5;
        world.add(site);
        for(const mask of [-1,0,32,2.2,NaN,'15'])assert.equal(Ferry.signal(T,world,record,mask),false);
        assert.equal(Ferry.signal(T,world,L.preview(5,'01011'),15),false);
        assert.equal(Ferry.signal(T,world,record,13),true);
        const old=world.getObjectByName(strand);
        let disposals=0;
        old.geometry.addEventListener('dispose',()=>disposals++);
        assert.equal(Ferry.signal(T,world,record,13),true);
        assert.equal(disposals,0);
        assert.equal(world.getObjectByName(strand),old);
        assert.equal(Ferry.signal(T,world,record,12),true);
        const lights=world.getObjectByName(strand);
        assert.equal(disposals,1);
        assert.equal(lights.material,old.material);
        assert.equal(world.children.length,2);
        assert.deepEqual(lights.position,site.position);
        assert.ok(lights.rotation.equals(site.rotation));
        assert.ok(lights.geometry.attributes.position.array.every(Number.isFinite));
        lights.geometry.computeBoundingBox();
        assert.ok(lights.geometry.boundingBox.min.y>1.91,'the hanging lights clear a walking ranger');
        assert.equal(lights.userData.lamps,12);
        assert.notDeepEqual(lights.geometry.attributes.color.array,old.geometry.attributes.color.array);
    }
});

test('an unfinished survey cannot trigger the ferry until the actual vote, and F returns to the chosen project',t=>{
    const query='?district=3&built=01011&council=01&moment=ferry#playtest';
    const {g,api,doc,el}=start(t,{query});
    assert.equal(el('ferryVisit'),null);
    assert.equal(el('ferrySheet'),null);
    doc.querySelector('.councilPlans button').click();
    el('commission').click();
    assert.equal(api.state.combat.heritage.council,'010');
    assert.equal(api.state.combat.heritage.credit,8);
    assert.ok(el('ferryVisit'));
    el('visitProject').click();
    assert.equal(api.state.phase,'playing');
    api.updateHud();
    press(g,'KeyF');
    assert.equal(api.state.phase,'village');
    el('ferryVisit').click();
    assert.equal(doc.activeElement,el('ferryClose'));
    press(g,'KeyH');
    assert.equal(api.state.phase,'playing');
    assert.equal(api.state.combat.heritage.credit,8);
    press(g,'KeyF');
    assert.ok(el('ferryVisit'));
    assert.equal(el('ferrySheet'),null);
    assert.equal(el('findContent').closest('[hidden]'),null);
});
