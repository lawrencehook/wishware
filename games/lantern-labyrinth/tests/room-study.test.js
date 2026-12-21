'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const L=require('../village-ledger'),D=require('../district-book'),F=require('../late-ferry');
const {report}=require('../room-study');

test('the 100-seed room study follows the game ledger across all four later policy pairs',async t=>{
    assert.throws(()=>report('00121','mill'),TypeError);
    assert.throws(()=>report('10001','well'),TypeError);
    const updates=[],run=report('10001','bakery',n=>updates.push(n));
    assert.equal(run.seeds,100);
    assert.equal(updates.at(-1),100);
    assert.deepEqual(run.rows.map(r=>r.votes),['00','01','10','11']);
    for(const {votes,game,metrics,repaid} of run.rows){
        assert.ok(repaid>=0&&repaid<=100);
        for(const [i,key] of [undefined,'oven','family'].entries()){
            let record=D.preview(3,run.plan,'0');
            if(key)record=L.furnish(record,key);
            record=L.build(L.build(record,6,+votes[0]),7,+votes[1]);
            const expected=L.settle(record),actual=game[i];
            for(const field of ['population','gdp','privateGold','foodDays','shortDays','earned'])
                assert.equal(actual[field],expected[field]);
            assert.equal(actual.bakers,F.landing(record,expected).hands-1);
            assert.equal(actual.flask,L.price({credit:0},expected,'flask'));
        }
        for(const {mean,higher,lower} of Object.values(metrics)){
            assert.ok(mean.every(Number.isFinite));
            assert.ok(higher>=0&&lower>=0&&higher+lower<=100);
        }
    }
    // An actual in-game threshold, with the same weather in both outcomes.
    const [,oven,home]=run.rows.find(r=>r.votes==='01').game;
    assert.ok(home.population>oven.population);
    assert.ok(home.bakers<oven.bakers);
    assert.ok(home.privateGold<oven.privateGold);
    await t.test('the read-only filters drop a superseded worker and open the matching temporary jump',t=>{
        const read=file=>readFileSync(join(__dirname,'..',file),'utf8');
        const {window:w}=new JSDOM(read('economy.html'),{
            url:'http://localhost/economy.html?study=room&built=10001&yard=mill',runScripts:'outside-only'
        });
        t.after(()=>w.close());
        const jobs=[];
        w.Worker=class{
            constructor(path){assert.match(path,/^room-study\.js(?:\?v=\d+)?$/);jobs.push(this)}
            postMessage(request){this.request=request}
            terminate(){this.ended=true}
        };
        const $=selector=>w.document.querySelector(selector);
        w.localStorage.setItem('dungeon-progress-v1','existing');
        w.eval(read('economy-room.js'));
        w.EconomyRoom.open(new w.URLSearchParams(w.location.search));
        assert.equal(jobs[0].request.firm,'mill');
        assert.match($('#roomJump').href,/council=1&moment=room#playtest$/);
        $('#roomFirm').value='bakery';
        $('#roomFirm').onchange();
        assert.equal(jobs[0].ended,true);
        jobs[0].onmessage({data:{progress:99}});
        assert.doesNotMatch($('#roomStatus').textContent,/99/);
        assert.equal(jobs[1].request.plan,run.plan);
        assert.equal(jobs[1].request.firm,run.firm);
        jobs[1].onmessage({data:{result:run}});
        assert.equal($('#roomVotes').rows.length,4);
        assert.equal($('#roomGame').tBodies[0].rows[2].cells[1].textContent,String(home.population));
        const links=()=>[...w.document.querySelectorAll('#roomGame a')].map(a=>a.href);
        assert.deepEqual(links(),['wait','oven','family'].map(room=>
            'http://localhost/?district=3&built=10001&council=001&moment=ferry&room='+room+'#playtest'));
        assert.match($('#roomReplay').textContent,/fewer bakers.*3 of 100/);
        const second=new URL($('#roomExamples a:last-child').href).searchParams;
        const other=report(second.get('built'),second.get('yard')).rows.find(r=>r.votes===second.get('votes'));
        assert.equal(other.game[2].bakers-other.game[1].bakers,2);
        assert.match($('#roomJump').href,/built=10001&council=0&moment=room#playtest$/);
        $('#roomVotes').rows[2].querySelector('button').click();
        assert.match($('#roomPolicy').textContent,/Well.*reserve/);
        assert.match($('#roomReplay').textContent,/same number of bakers/);
        assert.ok(links().every(link=>link.includes('&council=010&')));
        assert.equal(new URL(w.location.href).searchParams.get('votes'),'10');
        assert.equal(jobs.length,2);
        $('#roomFirm').value='mill';
        $('#roomFirm').onchange();
        $('#roomFirm').value='bakery';
        $('#roomFirm').onchange();
        assert.equal(jobs.length,3,'the finished bakery study is reused');
        assert.equal(jobs[2].ended,true);
        assert.equal($('#roomResults').hidden,false);
        assert.match($('#roomPolicy').textContent,/Well.*reserve/);
        assert.equal(w.localStorage.length,1);
        assert.equal(w.localStorage.getItem('dungeon-progress-v1'),'existing');
    });
});
