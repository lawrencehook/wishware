'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const L=require('../village-ledger');

function vote(t,record,index,side){
    const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
    const {window:w}=new JSDOM(read('index.html'),{runScripts:'outside-only'});
    const errors=[],hero={heritage:record,highestDepth:32-Math.clz32(record.found),coins:32};
    const $=q=>w.document.querySelector(q);
    let replays=0;
    t.after(()=>{w.close();assert.deepEqual(errors,[])});
    w.addEventListener('error',e=>errors.push(e.message));
    w.VillageLedger={...L,settle(...args){replays++;return L.settle(...args)}};
    w.KingdomStory=require('../kingdom-story');
    w.DistrictBook=require('../district-book');
    w.HeritageEconomy=require('../heritage-economy');
    w.eval(read('village-panel.js'));
    w.VillagePanel.create({
        temporary:true,saved:()=>false,
        build(i,s){hero.heritage=L.build(hero.heritage,i,s);return true},
        pack:id=>L.pack(hero,id)
    })(hero,0,index);
    const before=replays;
    $('.councilPlans').children[side].click();
    assert.equal($('#monthResult'),null);
    $('#commission').click();
    assert.equal(replays,before,'reuse the two existing plans and the waiting forecast');
    assert.match($('#villageNotice').textContent,/this session/);
    assert.ok($('#monthResult')&&$('#visitProject'));
    return $;
}

for(const side of [0,1])test('the '+(side?'mill':'cistern')+' distinguishes growth during the month from the effect of the vote',t=>{
    const $=vote(t,L.preview(1),0,side);
    const result=$('#monthResult'),report=result.querySelector('small:last-child').textContent;
    assert.match($('.homeMemory').textContent,side?/Two miners/:/Kit carries/);
    assert.match($('.homeMemory small').textContent,/Day 30/);
    assert.deepEqual([...result.querySelectorAll('b')].map(e=>e.textContent),
        ['12 → 27',side?'8':'6',side?'42.3':'40.2']);
    assert.match(report,/forecast.*Same population/);
    assert.match(report,side?/2 more at work.*\+1\.6 GDP\/day/:/9 more places.*−0\.5 GDP\/day.*1 more day short/);
    assert.ok($('#villageDesk details .findStats'));
    $('#villageDesk .findOptions button').click();
    assert.equal($('#monthResult'),result);
    $('#findTab0').click();
    assert.equal($('#monthResult'),null,'later visits show the regular ledger');
    assert.ok($('#villageDesk .findStats'));
});

test('a later project compares actual months even when discoveries are out of order',t=>{
    const prior=L.build(L.preview(4),3,1),next=L.build(prior,1,0);
    const $=vote(t,prior,1,0);
    const start=L.settle(prior),end=L.settle(next);
    const show=n=>Number(n.toFixed(1));
    assert.match($('.homeMemory small').textContent,/Day 60/);
    assert.deepEqual([...$('#monthResult').querySelectorAll('b')].map(e=>e.textContent),
        ['population','employed','gdp'].map(key=>show(start[key])+' → '+show(end[key])));
});
