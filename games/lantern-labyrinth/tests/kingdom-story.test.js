const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {JSDOM}=require('jsdom');
const {beats,response}=require('../kingdom-story.js');
const read=path=>fs.readFileSync(require.resolve('../'+path),'utf8');

test('each discovery has a distinct homecoming and project reaction for every visitor',()=>{
    const blank=[-1,-1,-1,-1,-1];
    assert.equal(beats.length,5);
    assert.equal(response('unknown',blank),'');
    assert.equal(response('constructor',[0]),'');
    assert.equal(response('guide',null),'');
    assert.equal(response('guide',[2,'1']),'');
    const lines=new Set();
    for(const id of ['guide','smith','keeper','rowan']){
        assert.equal(response(id,blank),'');
        beats.forEach((beat,i)=>{
            assert.equal(beat.choices.length,2);
            assert.notEqual(beat.choices[0][2],beat.choices[1][2]);
            for(const side of [0,1]){
                const choices=blank.slice();
                choices[i]=side;
                const line=response(id,choices);
                assert.ok(line&&line.length<110);
                assert.equal(response(id,choices.map((v,j)=>j<i?1:v)),line);
                lines.add(line);
            }
        });
    }
    assert.equal(lines.size,40);
});

test('all 32 story routes hand the chosen plan to the economy trials in floor order',t=>{
    const {window}=new JSDOM(read('kingdom.html'));
    t.after(()=>window.close());
    const {document}=window,location={};
    const context=vm.createContext({window,document,location});
    for(const script of document.scripts)vm.runInContext(read(script.getAttribute('src')),context);
    const get=id=>document.getElementById(id);
    assert.ok(get('next').disabled);
    for(let mask=0;mask<32;mask++){
        get('reset').click();
        const plan=mask.toString(2).padStart(5,'0');
        for(const i of [4,0,3,1,2]){
            get('route').children[i].click();
            const side=Number(plan[i]);
            get('options').children[side].click();
            assert.equal(get('impact').textContent,beats[i].choices[side][2]);
        }
        get('next').click();
        assert.equal(get('decision').hidden,true);
        beats.forEach((b,i)=>assert.ok(get('story').textContent.includes(b.choices[Number(plan[i])][3])));
        get('next').click();
        assert.equal(location.href,'heritage-trials.html?plan='+plan);
    }
    get('reset').click();
    assert.ok(get('next').disabled);
    assert.equal(get('count').textContent,'0 / 5 decisions');
});

test('local playtest board shows discovery, return, investment and resupply intervals',t=>{
    const {window}=new JSDOM(read('design/index.html'),{url:'http://localhost/design/#test',runScripts:'outside-only'});
    t.after(()=>window.close());
    window.localStorage.setItem('bellwick-test-v1',JSON.stringify({discovery:15,homecoming:34,invest:36,provision:41}));
    for(const script of window.document.scripts)window.eval(read('design/'+script.getAttribute('src')));
    const intervals=window.document.getElementById('intervals').textContent;
    assert.match(intervals,/19 sec.*2 sec.*5 sec/);
    assert.match(window.document.getElementById('timings').textContent,/Collect expedition supplies.*0:41/);
});

test('first visits are a bounded read-only comparison with voluntary returns kept separate',t=>{
    const {window:w}=new JSDOM(read('design/index.html'),{url:'http://localhost/design/#test',runScripts:'outside-only'});
    t.after(()=>w.close());
    const first={start:0,gate:38,discovery:100,walkHome:158,homecoming:158,invest:159};
    const second={start:0,gate:52,discovery:212,defeat:214,homecoming:218,invest:1801};
    w.localStorage.setItem('bellwick-visit-v1-1',JSON.stringify(first));
    w.localStorage.setItem('bellwick-visit-v1-3',JSON.stringify(second));
    for(const script of w.document.scripts)w.eval(read('design/'+script.getAttribute('src')));
    const rows=w.document.querySelectorAll('#visitRows tr');
    assert.equal(rows.length,5);
    assert.match(rows[0].textContent,/2:38Stairs2:39/);
    assert.equal(rows[1].querySelector('a').getAttribute('href'),'../?observe=2#playtest');
    assert.match(rows[2].textContent,/After defeat—/);
    assert.match(w.document.getElementById('visitCounts').textContent,/2 of 5 started.*1 walked it home.*1 invested/);
    assert.equal(w.localStorage.length,2);
});
