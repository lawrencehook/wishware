'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const Story=require('../kingdom-story'),{scene}=require('../crossing');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

test('every village and memory supports both paths with a shared past',()=>{
    const unique=new Set(),endings=new Set();
    for(let n=0;n<256;n++){
        const plan=n.toString(2).padStart(8,'0');
        for(let i=0;i<8;i++){
            const cross=scene(plan,i,'cross'),stay=scene(plan,i,'stay');
            unique.add(cross.titles.join('|'));
            endings.add(stay.ending);endings.add(cross.ending);
            assert.equal(cross.titles[i],[...Story.beats,...Story.books][i].choices[+plan[i]][0]);
            assert.equal(cross.memory,stay.memory);
            assert.equal(cross.origin,stay.origin);
            assert.notEqual(cross.ending,stay.ending);
            assert.notEqual(cross.last,stay.last);
            const other=plan.slice(0,i)+(1-Number(plan[i]))+plan.slice(i+1);
            assert.notEqual(cross.ending,scene(other,i,'cross').ending);
            assert.notEqual(stay.memory,scene(other,i,'stay').memory);
        }
    }
    assert.equal(unique.size,256);
    assert.equal(endings.size,32);
    assert.throws(()=>scene('0000',1,'cross'));
    assert.throws(()=>scene('00000000',8,'cross'));
    assert.throws(()=>scene('00000000',7,'build'));
});
function study(t,query){
    const {window:w}=new JSDOM(read('kingdom.html'),{url:'http://localhost/kingdom.html'+query,runScripts:'outside-only'});
    t.after(()=>w.close());
    w.localStorage.setItem('dungeon-progress-v1','unchanged');
    for(const s of w.document.scripts)w.eval(read(s.getAttribute('src')));
    return {w,$:id=>w.document.getElementById(id)};
}
test('a linked plan selects the right landmarks, switches between futures and visits a temporary village',t=>{
    const {w,$}=study(t,'?plan=10101101#crossing');
    assert.ok($('crossing').open);
    assert.ok($('destination').hidden);
    const choose=kind=>w.document.querySelector('[data-path="'+kind+'"]').click();
    $('keepsakes').children[5].click();choose('stay');
    assert.match($('moment').textContent,/Bram/);
    assert.match($('tomorrow').textContent,/Bram/);
    const future=$('tomorrow').textContent;
    choose('cross');assert.notEqual($('tomorrow').textContent,future);
    assert.match($('visitVillage').href,/built=10101&council=101#playtest$/);
    assert.match($('visitWell').href,/built=10101&council=101&moment=well&memory=6#playtest$/);
    $('otherVillage').click();assert.ok($('destination').hidden);
    assert.match($('moment').textContent,/Tansy/);
    assert.match($('visitVillage').href,/built=01010&council=010#playtest$/);
    assert.equal(w.localStorage.getItem('dungeon-progress-v1'),'unchanged');
});
test('district choices update the playable village and retain each comparison independently',t=>{
    const {w,$}=study(t,'?plan=00000000#crossing');
    const votes=w.document.querySelectorAll('#districtVotes select');
    assert.equal(votes.length,3);
    function set(i,side){
        votes[i].value=String(side);
        votes[i].dispatchEvent(new w.Event('change'));
    }
    $('keepsakes').children[7].click();
    for(let i=0;i<3;i++)set(i,1);
    assert.match($('visitWell').href,/built=00000&council=111&moment=well&memory=8#playtest$/);
    assert.equal($('moment').textContent,scene('00000111',7,'').memory);
    $('otherVillage').click();set(1,1);
    assert.match($('visitWell').href,/built=11111&council=010&moment=well&memory=8#playtest$/);
    $('otherVillage').click();
    assert.match($('visitVillage').href,/built=00000&council=111#playtest$/);
    $('reset').click();
    assert.match($('visitWell').href,/built=00000&council=000&moment=well&memory=1#playtest$/);
    assert.equal(w.localStorage.getItem('dungeon-progress-v1'),'unchanged');
});
test('opening choices override the example, with spoilers closed until requested',t=>{
    const {$}=study(t,'?plan=something');
    assert.equal($('crossing').open,false);
    for(let i=0;i<5;i++){
        $('route').children[i].click();$('options').children[1].click();
    }
    assert.equal($('readEnding').hidden,false);
    $('readEnding').click();
    assert.match($('planSource').textContent,/Your five/);
    assert.match($('visitVillage').href,/built=11111&council=001#playtest$/);
    $('reset').click();assert.equal($('readEnding').hidden,true);
});
