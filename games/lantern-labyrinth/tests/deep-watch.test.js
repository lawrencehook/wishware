const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const read=f=>fs.readFileSync(require.resolve('../'+f),'utf8');

function open(t,query,configure){
    const {window:w}=new JSDOM(read('campaign-trials.html'),{url:'http://localhost/campaign-trials.html'+query,runScripts:'outside-only'});
    t.after(()=>w.close());
    const doc=w.document,el=id=>doc.getElementById(id),requests=[];
    configure?.(w);
    w.requestAnimationFrame=f=>{w.tick=f};
    w.Worker=class {
        constructor(url){w.workerURL=url;w.worker=this}
        postMessage(msg){requests.push(JSON.parse(JSON.stringify(msg)))}
        terminate(){this.stopped=true}
    };
    w.campaignWatch=()=>sim=>{w.current=sim};
    for(const script of doc.scripts){
        const src=script.getAttribute('src');
        if(src!=='campaign-watch.js')w.eval(read(src));
    }
    return {doc,el,w,requests};
}
test('the deep comparison opens paused and every example preserves its actual seed, time and spending rule',t=>{
    const {w,doc,el,requests}=open(t,'#deep');
    assert.ok(el('deep').open);
    assert.equal(w.location.hash,'#deep');
    assert.equal(el('pause').textContent,'Resume');
    assert.equal(w.deepResults.length,16);
    assert.equal(w.deepSummary.n,100);
    assert.equal(el('deepBody').children.length,16);
    assert.equal(requests.length,0);
    assert.equal(w.localStorage.length,0);
    for(const [i,r] of w.deepResults.entries()){
        const tr=el('deepBody').children[i];
        assert.equal(r.floor,15+i);
        assert.ok(tr.cells[0].textContent.startsWith(String(r.floor)));
        assert.ok(r.reached>=r.attempted && r.attempted>=r.clears && r.clears>=r.firstWins);
        assert.ok(r.noBuyReached>=r.noBuyAttempted && r.noBuyAttempted>=r.noBuyClears && r.noBuyClears>=r.noBuyFirstWins);
        assert.ok(r.deaths>=0 && r.noBuyDeaths>=0);
        assert.equal(r.checkpoint,!(r.floor%5));
        for(const [index,ex,frozen] of [[1,r.example,false],[2,r.noBuyExample,true],[13,r.loss,false],[14,r.noBuyLoss,true]]){
            const link=tr.cells[index].querySelector('a');
            assert.equal(!!link,!!ex);
            if(!link)continue;
            const play=tr.cells[index].querySelector('a.play');
            if(ex.field){
                assert.equal(play.getAttribute('href'),ex.field);
                const s=w.CampaignEntry.parse(new URL(play.href).searchParams);
                assert.equal(s.depth,r.floor);
                assert.equal(s.seed,ex.seed);
                assert.ok(play.title.includes(s.health+' HP'));
            }else assert.equal(play,null);
            const p=new URL(link.href).searchParams;
            assert.equal(p.get('build'),'balanced');
            assert.equal(p.get('goal'),'31');
            assert.equal(p.get('freeze'),frozen?'1':null);
            assert.equal(+p.get('seed'),ex.seed);
            assert.equal(+p.get('at'),ex.at);
            assert.ok(ex.at>0&&ex.at<=3600);
        }
    }
    assert.equal(doc.querySelectorAll('#deep tr.checkpoint').length+doc.querySelectorAll('#deep tr.drop').length>=4,true);
});
test('no-buy replay and batch agree, then a standard goal clears the restriction',t=>{
    const {w,el,requests}=open(t,'?goal=31&seed=16&build=balanced&freeze=1&at=1094');
    assert.equal(w.current.goal,31);
    assert.equal(w.current.seed,16);
    assert.equal(el('purchases').hidden,false);
    assert.equal(el('freeze').checked,true);
    assert.equal(el('milestones').children.length,8);
    el('batch').click();
    assert.deepEqual(requests[0],{build:'balanced',rule:'normal',start:0,seed:16,goal:31,freeze:true});
    el('goal').value='5';
    el('goal').dispatchEvent(new w.Event('change'));
    assert.equal(w.current.goal,5);
    assert.equal(el('purchases').hidden,true);
    assert.equal(new URL(w.location.href).searchParams.has('freeze'),false);
    el('batch').click();
    assert.equal(requests[1].freeze,undefined);
    assert.equal(requests[1].goal,5);
});
test('Take over pauses at the current tick even between two HUD updates',t=>{
    const {w,el,requests}=open(t,'?seed=16&build=balanced&goal=15&speed=1');
    assert.equal(el('takeHere').hidden,true);
    const sim=w.current;
    for(let i=0;i<240&&!sim.last;i++)sim.step();
    assert.ok(sim.last);
    el('pause').click();
    const link=el('takeHere');
    assert.equal(link.hidden,false);
    assert.equal(link.target,'_blank');
    const before=link.getAttribute('href');
    el('pause').click();
    sim.step();
    assert.equal(link.getAttribute('href'),before);
    link.addEventListener('click',event=>event.preventDefault());
    link.click();
    assert.equal(el('pause').textContent,'Resume');
    assert.notEqual(link.getAttribute('href'),before);
    const spec=w.CampaignReplay.parse(new w.URL(link.href).searchParams);
    assert.equal(spec.ticks,Math.round(sim.totals.seconds*30));
    assert.equal(spec.floor,1);
    assert.equal(spec.options.seed,16);
    assert.equal(requests.length,0);
    assert.equal(w.localStorage.length,0);
});

test('the village table follows matched routes, opens paused and preserves the actual clip and player',t=>{
    const {el,w,requests}=open(t,'#supplies');
    assert.equal(w.location.hash,'#supplies');
    assert.ok(el('supplies').open);
    assert.equal(el('pause').textContent,'Resume');
    assert.equal(el('routePair').hidden,true);
    assert.equal(el('settlement').hidden,true);
    assert.equal(w.supplyResults.n,100);
    assert.equal(el('supplyRows').children.length,6);
    for(const tr of el('supplyRows').children){
        const rule=tr.dataset.route,r=w.supplyResults.results[rule];
        const clip=new URL(tr.querySelector('a').href).searchParams;
        assert.equal(clip.get('rule'),rule);
        assert.equal(clip.get('build'),'population');
        assert.equal(clip.has('player'),false);
        assert.equal(+clip.get('seed'),r.sample.seed);
        assert.equal(+clip.get('at'),r.sample.at);
        for(const [i,k] of ['wins','clean','deaths'].entries())assert.equal(+tr.cells[1+i].textContent,r[k]);
        const c=r.contrast;
        if(!c)continue;
        assert.equal(c.fewer+c.more,c.cases.length);
        assert.equal(new Set(c.cases.map(p=>p.seed)).size,c.cases.length);
        for(const p of c.cases){
            assert.ok(p.seed>=0&&p.seed<100&&p.before!==p.after);
            assert.ok([p.at,p.baseAt].every(n=>Number.isInteger(n)&&n>=0&&n<=3600));
        }
        for(const [i,k] of ['fewer','more'].entries()){
            const cell=tr.cells[6+i],link=cell.querySelector('a');
            assert.equal(parseInt(cell.textContent),c[k]);
            const pairs=c.cases.filter(p=>k==='fewer'?p.before>p.after:p.before<p.after);
            assert.equal(pairs.length,c[k]);
            if(!pairs.length){assert.equal(link,null);continue}
            const q=new URL(link.href).searchParams;
            assert.equal(q.get('pair'),rule);
            assert.equal(q.get('rule'),rule);
            assert.equal(+q.get('at'),pairs[0].at);
            assert.equal(+q.get('seed'),pairs[0].seed);
        }
    }
    assert.equal(requests.length,0);
    assert.equal(w.localStorage.length,0);
});
test('changed outcomes link both ways at the same encounter, and a manual change drops the comparison',t=>{
    const study=open(t,'#supplies');
    const link=study.doc.querySelector('[data-route="thread"] td:nth-child(7) a');
    const {w,el}=open(t,new URL(link.href).search);
    const pair=el('routePair');
    const c=w.supplyResults.results.thread.contrast,p=c.cases.find(e=>e.seed===w.current.seed);
    assert.equal(pair.hidden,false);
    assert.ok(pair.textContent.includes('F'+p.floor));
    assert.ok(pair.textContent.includes(p.health+' HP'));
    assert.ok(pair.querySelector('[aria-current]').textContent.includes('thread'));
    assert.equal(new URL(w.location.href).searchParams.get('pair'),'thread');
    const [control,changed,next]=pair.querySelectorAll('a');
    const q=new URL(control.href).searchParams;
    assert.equal(+q.get('seed'),p.seed);
    assert.equal(+q.get('at'),p.baseAt);
    assert.equal(q.get('rule'),c.rule);
    assert.notEqual(+new URL(next.href).searchParams.get('seed'),p.seed);
    const other=open(t,'?'+q);
    assert.equal(other.el('routePair').hidden,false);
    assert.equal(other.w.current.profile.id,w.current.profile.id);
    assert.equal(other.el('routePair').querySelectorAll('a')[1].href,changed.href);
    el('player').value='2';
    el('player').dispatchEvent(new w.Event('change'));
    assert.equal(pair.hidden,true);
    assert.equal(new URL(w.location.href).searchParams.has('pair'),false);
    assert.equal(open(t,'?pair=constructor').el('routePair').hidden,true);
});
test('the observer updates only after a vote, replays it and keeps the village worker separate',t=>{
    const {w,el,requests}=open(t,'?build=population&goal=5&seed=21&rule=mill');
    const sim=w.current;
    assert.equal(el('settlement').hidden,false);
    assert.equal(el('workLog').children.length,0);
    for(let i=0;i<6000&&!sim.village.months.length;i++)sim.step();
    assert.equal(sim.village.months.length,1);
    el('pause').click();
    const b=el('workLog').querySelector('button');
    assert.match(b.textContent,/Mill/);
    assert.match(el('townReadout').textContent,/Day 30 · 27 residents/);
    el('pause').click();
    assert.equal(el('workLog').querySelector('button'),b);
    b.click();
    assert.notEqual(w.current,sim);
    assert.equal(w.current.seed,sim.seed);
    assert.equal(w.current.village.rule,sim.village.rule);
    assert.equal(+new URL(w.location.href).searchParams.get('at'),Math.floor(sim.village.months[0].time-1));
    el('batch').click();
    const worker=w.worker;
    assert.equal(w.workerURL,'campaign-supply-worker.js');
    assert.equal(requests[0].rule,'mill');
    el('rule').value='normal';
    el('rule').dispatchEvent(new w.Event('change'));
    assert.equal(worker.stopped,true);
    assert.equal(el('settlement').hidden,true);
    el('batch').click();
    assert.equal(w.workerURL,'campaign-worker.js');
    assert.equal(requests[1].rule,'normal');
    assert.equal(w.localStorage.length,0);
});
test('a replay leads with the live map, keeping its rule, player and controls when setup is toggled',t=>{
    const {doc,el}=open(t,'#supplies');
    assert.equal(el('setup').getAttribute('aria-expanded'),'true');
    const quick=el('firstPair');
    assert.equal(quick.hidden,false);
    assert.equal(quick.href,doc.querySelector('[data-route="thread"] td:nth-child(7) a').href);
    const clip=open(t,new URL(quick.href).search);
    const {w}=clip,sim=w.current;
    assert.equal(clip.el('setup').getAttribute('aria-expanded'),'false');
    assert.ok(clip.doc.body.classList.contains('focused'));
    assert.equal(clip.el('runContext').textContent,'');
    assert.match(clip.el('routePair').textContent,/First thread at/);
    assert.equal(clip.el('hpNow').textContent,sim.run.health+' HP');
    const link=w.location.href;
    clip.el('pause').click();
    clip.el('setup').click();
    assert.equal(clip.el('setup').getAttribute('aria-expanded'),'true');
    assert.ok(!clip.doc.body.classList.contains('focused'));
    assert.equal(w.location.href,link);
    assert.equal(w.current,sim);
    assert.equal(clip.el('pause').textContent,'Resume');
    clip.el('setup').click();
    assert.ok(clip.doc.body.classList.contains('focused'));
    const deep=open(t,'?goal=31&seed=16&build=balanced&freeze=1&at=1094');
    assert.match(deep.el('runContext').textContent,/Seed 16.*Balanced.*No purchases from F15/);
    assert.equal(deep.el('setup').getAttribute('aria-expanded'),'false');
});
test('seek tasks respect pause, visibility and restart, then clip replay stops on the same tick',t=>{
    const tasks=[];
    let invisible=false,ms=0;
    const {w,el}=open(t,'?goal=15&build=population&rule=thread&seed=3&speed=1&at=8',w=>{
        Object.defineProperty(w.document,'hidden',{get:()=>invisible});
        w.MessageChannel=class {
            port1={};
            port2={postMessage:()=>tasks.push(()=>this.port1.onmessage())};
        };
        w.performance.now=()=>ms+=8; // one tick per task
    });
    const step=()=>{assert.equal(tasks.length,1);tasks.shift()()};
    const drain=()=>{for(let i=0;i<500&&tasks.length;i++)step();assert.equal(tasks.length,0)};
    const sim=w.current;
    w.tick(40);
    w.tick(56);
    const at=sim.totals.seconds;
    assert.ok(at>0);
    el('pause').click();
    step();
    assert.equal(sim.totals.seconds,at);
    assert.equal(el('takeHere').hidden,true);
    el('pause').click();
    w.tick(72);
    invisible=true;
    step();
    assert.equal(sim.totals.seconds,2*at);
    invisible=false;
    w.tick(90);
    el('restart').click();
    const fresh=w.current;
    assert.notEqual(fresh,sim);
    assert.ok(el('rewind').hidden);
    step();
    assert.equal(fresh.totals.seconds,0);
    const query='?goal=15&build=population&rule=thread&seed=3&speed=1&at=8';
    const again=open(t,query,a=>{
        Object.defineProperty(a.document,'hidden',{value:false});
        a.MessageChannel=w.MessageChannel;
        a.performance.now=w.performance.now;
    });
    again.w.tick(100);
    drain();
    const clip=again.el('takeHere').getAttribute('href');
    assert.match(clip,/take=/);
    again.el('rewind').click();
    assert.equal(again.el('takeHere').hidden,true);
    again.w.tick(120);
    drain();
    assert.equal(again.el('takeHere').getAttribute('href'),clip);
});
