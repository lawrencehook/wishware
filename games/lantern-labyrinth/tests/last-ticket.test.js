'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Ticket=require('../last-ticket'),Crossing=require('../crossing');
const L=require('../village-ledger'),D=require('../district-book');
const {openGame,press}=require('./harness');

test('all 256 completed councils can read the ticket only in reach and facing the well',()=>{
    const visit={x:20,z:23.23};
    for(let n=0;n<256;n++){
        const plan=n.toString(2).padStart(8,'0');
        const record=D.preview(3,plan.slice(0,5),plan.slice(5));
        assert.equal(Ticket.near(record,visit,.48238),true);
        assert.equal(Ticket.near(record,{x:22.4,z:32},.3),false);
        assert.equal(Ticket.near(record,visit,Math.PI),false);
        assert.equal(Ticket.ready({...record,council:record.council.slice(0,2)}),false);
    }
    const done=D.preview(3,'00000','000');
    for(const record of [null,{},L.preview(5,'00110'),{...done,works:[0,1,4,6,8]},
        {...done,works:[0,2,4,6,10]},{...done,council:'01a'}])assert.equal(Ticket.ready(record),false);
});

function start(t,opts){
    const g=openGame({town:true,...opts}),{api,window:w}=g;
    t.after(()=>{w.close();assert.deepEqual(g.errors,[])});
    const doc=w.document,el=id=>doc.getElementById(id);
    api.start();
    api.updateHud();
    return {g,api,el,doc,stored:()=>w.localStorage.getItem('dungeon-progress-v1')};
}
function bothFutures(panel,plan){
    const {el,doc,g}=panel;
    assert.equal(el('villagePanel').getAttribute('aria-labelledby'),'ticketTitle');
    assert.equal(doc.activeElement,el('ticketClose'));
    assert.equal(el('ticketFuture').hidden,true);
    assert.equal(el('ticketStamps').children.length,8);
    assert.equal(el('ticketStamps').children[7].getAttribute('aria-checked'),'true');
    for(let i=0;i<8;i++){
        const before=el('ticketStamps').children[(i+7)%8];
        before.dispatchEvent(new g.window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
        const selected=el('ticketStamps').children[i];
        assert.equal(selected.getAttribute('aria-checked'),'true');
        assert.equal(doc.activeElement,selected);
        for(const path of ['cross','stay']){
            const expected=Crossing.scene(plan,i,path);
            doc.querySelector('#ticketPaths [data-path='+path+']').click();
            assert.equal(el('ticketFuture').hidden,false);
            assert.equal(selected.title,expected.titles[i]);
            assert.equal(el('ticketOrigin').textContent,expected.origin);
            assert.equal(el('ticketEcho').textContent,expected.memory);
            assert.equal(el('ticketPromise').textContent,expected.promise);
            assert.equal(el('ticketWhere').textContent,expected.title);
            assert.equal(el('ticketEnding').textContent,expected.ending);
            assert.equal(el('ticketLast').textContent,expected.last);
        }
    }
}

test('the temporary well visit opens the earned memories, then H and Escape resume normal play',t=>{
    const plan='01011010',saved={version:1,highestDepth:3,coins:19};
    const panel=start(t,{saved,query:'?district=3&built=01011&council=010&moment=well#playtest'});
    const {g,api,el,stored}=panel;
    const before=JSON.stringify(api.state.combat.heritage);
    assert.equal(api.state.phase,'playing');
    assert.ok(api.state.world.getObjectByName('The last ticket'));
    assert.match(el('travel').textContent,/last ticket/i);
    assert.equal(el('goal').textContent,'The last ticket');
    assert.equal(el('step').textContent,'Choose a memory for the crossing');
    api.setHeading(Math.atan2(api.position.x-19.33,api.position.z-21.2));
    api.updateHud();
    assert.match(el('travel').textContent,/Pip/);
    assert.notEqual(el('goal').textContent,'The last ticket');
    press(g,'KeyF');api.updateHud();
    assert.equal(api.state.phase,'playing');
    assert.match(el('travel').textContent,/sings two notes/);
    api.setHeading(Math.PI);api.updateHud();
    assert.doesNotMatch(el('travel').textContent,/ticket/i);
    assert.notEqual(el('step').textContent,'Choose a memory for the crossing');
    api.setHeading(.48238);api.updateHud();
    press(g,'KeyF');
    assert.equal(api.state.phase,'village');
    bothFutures(panel,plan);
    press(g,'KeyH');
    assert.equal(api.state.phase,'playing');
    press(g,'KeyH');
    assert.equal(el('ticketSheet'),null);
    assert.equal(el('villagePanel').getAttribute('aria-labelledby'),'findTitle');
    assert.equal(el('findContent').closest('[hidden]'),null);
    press(g,'Escape');
    press(g,'KeyF');
    assert.equal(el('ticketFuture').hidden,true,'the last path was never made permanent');
    press(g,'Escape');
    assert.equal(api.state.phase,'playing');
    assert.equal(JSON.stringify(api.state.combat.heritage),before);
    assert.equal(stored(),JSON.stringify(saved));
});

test('a selected memory carries over only from the matching temporary story study',t=>{
    const url='?district=3&built=11111&council=101&moment=well&memory=6#playtest';
    const {api,g,el}=start(t,{query:url});
    press(g,'KeyF');
    assert.equal(el('ticketStamps').children[5].getAttribute('aria-checked'),'true');
    assert.equal(el('ticketEcho').textContent,Crossing.scene('11111101',5,'').memory);
    assert.equal(el('ticketFuture').hidden,true);
    press(g,'Escape');
    for(const other of [url.replace('101','000'),url.replace('memory=6','memory=-4')]){
        g.window.history.replaceState(null,'',other);
        api.travel();
        assert.equal(el('ticketStamps').children[7].getAttribute('aria-checked'),'true');
        press(g,'Escape');
    }
});

test('a floor 27 campaign with reversed work order can see either future and enter the dungeon again',t=>{
    const plan='10100101',heritage=D.preview(3,'10100','101');
    heritage.works.reverse();
    const panel=start(t,{saved:{version:1,highestDepth:27,coins:40,heritage},
        query:'?district=3&built=10100&council=101&moment=well&memory=3'});
    const {api,el,g,stored}=panel;
    assert.equal(api.state.depth,0);
    const before=stored();
    press(g,'KeyH');
    el('ticketVisit').click();
    api.updateHud();
    assert.match(el('travel').textContent,/last ticket/i);
    press(g,'KeyF');
    bothFutures(panel,plan);
    el('ticketContinue').click();
    assert.equal(api.state.phase,'playing');
    assert.equal(stored(),before);
    const [x,z]=api.state.maze.exit;
    Object.assign(api.position,{x:x*3.2,z:z*3.2});
    press(g,'KeyF');
    assert.equal(api.state.phase,'shop');
    assert.equal(api.fastTravel(1),true);
    assert.equal(api.state.depth,1);
    press(g,'KeyH');
    assert.equal(el('ticketVisit'),null,'the shortcut cannot teleport out of a floor');
    assert.equal(el('ticketSheet'),null);
});

test('the eighth commission unlocks the touch visit immediately without changing its provision',t=>{
    const {api,el,doc,stored}=start(t,{touch:true,query:'?district=3&council=01&moment=well#playtest'});
    assert.equal(api.state.phase,'village');
    assert.equal(el('ticketVisit'),null);
    assert.equal(api.state.world.getObjectByName('The last ticket'),undefined);
    doc.querySelector('.councilPlans button').click();
    assert.equal(el('ticketVisit'),null);
    el('commission').click();
    const record=api.state.combat.heritage;
    assert.ok(api.state.world.getObjectByName('The last ticket'));
    el('ticketVisit').click();
    api.updateHud();
    el('travel').click();
    el('ticketStamps').children[0].click();
    el('ticketPaths').children[1].click();
    el('ticketClose').click();
    assert.equal(api.state.phase,'playing');
    assert.equal(api.state.combat.heritage,record);
    assert.equal(stored(),null);
});
