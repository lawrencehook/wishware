'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');
const D=require('../district-book'),L=require('../village-ledger'),P=require('../progress'),F=require('../late-ferry');

const start=(t,votes,key,playtest=true)=>{
    const saved={version:1,highestDepth:4,coins:21};
    const query='?district=3&built=10001&council='+votes+'&moment=ferry&room='+key+(playtest?'#playtest':'');
    const {api,window:w,errors}=openGame({town:true,query,saved});
    const $=sel=>w.document.querySelector(sel);
    t.after(()=>{
        const after=JSON.parse(w.localStorage.getItem(P.KEY));
        w.close();
        assert.deepEqual(errors,[]);
        if(playtest)assert.deepEqual(after,saved);
        else assert.equal(after.heritage?.room,undefined);
    });
    const copy=$('#menuCopy').textContent;
    api.start();
    return {$,api,copy,record:api.state.combat.heritage};
};

for(const [key,title,votes] of [['wait','Empty room','001'],['oven','Brick oven','001'],
    ['family','A family home','001'],['kiln','Seasoning kiln','110']]){
    test('replay '+key+' on the same ferry after a day-180 decision',t=>{
        const {$,copy,record}=start(t,votes,key);
        let expected=D.preview(3,'10001',votes[0]);
        if(key!=='wait')expected=L.furnish(expected,key);
        expected=L.build(L.build(expected,6,+votes[1]),7,+votes[2]);
        const town=L.settle(expected);
        assert.equal(town.day,240);
        assert.deepEqual(structuredClone(record),expected);
        assert.ok(copy.includes(title));
        assert.ok($('#ferrySheet .ferryInset small').textContent.includes(title));
        assert.equal($('#ferryCount').textContent,'0 / '+F.hands(town.foodDays)+' trips');
        const links=[...$('#ferrySheet footer').querySelectorAll('a')].map(a=>new URL(a.href));
        assert.equal(links.length,3);
        const study=links.pop();
        assert.equal(study.searchParams.get('votes'),votes.slice(1));
        assert.equal(study.searchParams.get('yard'),votes[0]==='0'?'bakery':'mill');
        assert.equal(study.href,$('#testMode a').href);
        assert.deepEqual(links.map(url=>url.searchParams.get('room')),
            ['wait',votes[0]==='0'?'oven':'kiln','family'].filter(room=>room!==key));
        for(const url of links){
            assert.equal(url.hash,'#playtest');
            assert.equal(url.searchParams.get('built'),'10001');
            assert.equal(url.searchParams.get('council'),votes);
        }
    });
}

test('a kiln at the bakery falls back to the ordinary ferry',t=>{
    const {$,record}=start(t,'001','kiln');
    assert.equal(record.room,undefined);
    assert.equal($('#ferrySheet footer a'),null);
});
test('a player who fills the empty room later leaves the day-240 comparison',t=>{
    const {$,api}=start(t,'001','wait');
    $('#ferryBack').click();
    $('#roomLink').click();
    $('[data-room="family"]').click();
    $('#roomConfirm').click();
    const after=api.state.combat.heritage;
    const town=L.settle(after);
    assert.equal(town.day,270);
    $('#findTab7').click();
    $('#ferryVisit').click();
    assert.equal($('#ferrySheet footer a'),null);
    assert.doesNotMatch($('#ferrySheet').textContent,/Empty room/);
    assert.ok($('#ferryCount').textContent.startsWith('0 / '+F.hands(town.foodDays)+' '));
});
test('a live save ignores all ferry study parameters',t=>{
    const {$,api,record}=start(t,'001','family',false);
    assert.equal(api.state.phase,'playing');
    assert.equal(record.room,undefined);
    assert.equal($('#ferrySheet'),null);
});
