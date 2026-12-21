const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {JSDOM}=require('jsdom');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
const {runPair}=require('../dungeon-trials-worker');

test('trial worker imports its own game dependencies and matches both headless policies',()=>{
    const messages=[];
    const realm=vm.createContext({
        postMessage:m=>messages.push(JSON.parse(JSON.stringify(m))),
        importScripts(...files){
            for(const file of files)vm.runInContext(read(file),realm,{filename:file});
        }
    });
    realm.importScripts('dungeon-trials-worker.js');
    realm.onmessage({data:{depth:1,start:99}});
    assert.deepEqual(messages,[runPair(1,99)]);
    const [pair]=messages;
    assert.equal(pair.seed,'archer-99');
    for(const policy of [pair.spam,pair.ranger]){
        const {gaps,longest,quiet,first}=policy.pacing;
        assert.ok(first>=0&&first<policy.seconds);
        assert.equal(longest,Math.max(0,...gaps.map(g=>g.seconds)));
        assert.ok(Math.abs(quiet-gaps.reduce((n,g)=>n+g.seconds,0))<1e-6);
        assert.ok(quiet<=policy.seconds);
        for(const [i,g] of gaps.entries()){
            assert.ok(g.seconds>0&&g.at+g.seconds<=policy.seconds+1e-6);
            if(i)assert.ok(g.at>=gaps[i-1].at+gaps[i-1].seconds-1e-6);
            assert.ok(g.points.length>=2);
        }
        assert.ok(policy.done);
        assert.ok(policy.seconds>0&&policy.seconds<121);
        assert.ok(policy.clear||policy.timeout||policy.health<=0);
    }
});

test('the trials board starts floor one only, resumes on the next pair and retains exact replay URLs',()=>{
    const {window:w}=new JSDOM(read('dungeon-trials.html'),{url:'http://localhost/dungeon-trials.html',runScripts:'outside-only'});
    const tasks=[];
    w.Worker=class {
        postMessage(opts){this.opts={...opts};tasks.push(this)}
        terminate(){this.stopped=true}
        emit(i){
            const r={timeout:false,clear:1,seconds:42,kills:4,damage:10,beforeKill:0,shots:8,pulses:1,sweeps:0,untouched:0};
            this.onmessage({data:{i,depth:this.opts.depth,spam:{...r,clear:0},ranger:r}});
        }
    };
    try{
        const doc=w.document;
        for(const s of doc.scripts)w.eval(read(s.getAttribute('src')));
        assert.equal(tasks.length,1);
        assert.deepEqual(tasks[0].opts,{depth:1,start:0});
        tasks[0].emit(0);
        doc.getElementById('pause').click();
        assert.ok(tasks[0].stopped);
        tasks[0].emit(1);
        doc.getElementById('pause').click();
        assert.deepEqual(tasks[1].opts,{depth:1,start:1});
        for(let i=1;i<100;i++)tasks[1].emit(i);
        assert.equal(tasks.length,2);
        doc.querySelector('#trials div:nth-child(13) a').focus();
        assert.match(doc.getElementById('inspect').textContent,/Seed 12/);
        assert.equal(doc.querySelectorAll('#trials a').length,200);
        assert.match(doc.getElementById('rows').textContent,/\+100 pp/);
        assert.equal(doc.querySelector('#trials div:last-child a:last-child').getAttribute('href'),'./?opening=1&pilot=ranger&trial=99#playtest');
        doc.querySelector('[data-depth="5"]').click();
        assert.deepEqual(tasks[2].opts,{depth:5,start:0});
        tasks[2].emit(0);
        assert.equal(doc.querySelector('#trials a').getAttribute('href'),'./?opening=5&pilot=spam&trial=0#playtest');
        doc.querySelector('[data-depth="1"]').click();
        assert.equal(tasks.length,3);
        assert.equal(doc.querySelectorAll('#trials a').length,200);
    }finally{w.close()}
});

test('boss-free board replays the same mode and omits incomparable checkpoint deltas',()=>{
    const {window:w}=new JSDOM(read('dungeon-trials.html'),{url:'http://localhost/dungeon-trials.html?boss=off',runScripts:'outside-only'});
    try{
        w.Worker=class{
            postMessage(data){
                assert.ok(data.noBoss);
                this.onmessage({data:runPair(data.depth,data.start,true)});
            }
        };
        for(const s of w.document.scripts)w.eval(read(s.getAttribute('src')));
        assert.equal(w.document.querySelector('#pace').hidden,false);
        assert.match(w.document.querySelector('#peak').textContent,/Longest walk/);
        assert.ok(w.document.querySelector('#routeMap polyline'));
        assert.ok(w.document.querySelector('#timeline .long'));
        assert.match(w.document.querySelector('#trials a').href,/boss=off#playtest/);
        assert.doesNotMatch(w.document.querySelector('thead').textContent,/Δ/);
    }finally{w.close()}
});

test('each two-chest snapshot exposes a matched trial and replayable outcomes for both guardian settings',t=>{
    for (const query of ['','?boss=off','?bank=check','?boss=off&bank=check']) {
        const {window:w}=new JSDOM(read('dungeon-trials.html'),{
            url:'http://localhost/dungeon-trials.html'+query+'#detours',runScripts:'outside-only'
        });
        t.after(()=>w.close());
        w.Worker=class {postMessage(){}};
        const d=w.document,off=query.includes('boss=off'),check=query.includes('bank=check');
        for(const s of d.scripts)w.eval(read(s.getAttribute('src')));
        assert.equal(d.querySelector('#detours').open,true);
        const select=d.querySelector('#detourSeed');
        assert.equal(select.options.length,100);
        select.value=check?'149':'49';select.dispatchEvent(new w.Event('change'));
        const rows=d.querySelectorAll('#detourRows tr');
        assert.equal(rows.length,4);
        const data=w.detourResults.filter(s=>s.noBoss===off).map(r=>check?r.check:r);
        for(const [i,row] of rows.entries()){
            const r=data[i],a=row.cells[1].querySelector('a');
            assert.equal(+row.cells[4].textContent.split(' ')[0],r.clear);
            assert.equal(new URL(a.href).searchParams.get('trial'),check?'149':'49');
            for(const link of row.querySelectorAll('a')){
                const url=new URL(link.href),q=url.searchParams;
                assert.equal(q.get('mission'),'detour');
                assert.equal(q.get('boss'),off?'off':null);
                assert.equal(q.get('pilot'),r.policy);
                assert.equal(q.get('target'),r.target);
                assert.equal(url.hash,'#playtest');
            }
        }
    }
});
