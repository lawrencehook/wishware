const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fs=require('node:fs'),read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
const Tracker=require('../design/decision-losses');
const Replay=require('../campaign-replay');

function enter(depth){
    return {depth,time:0,health:80,bowLevel:2,enemies:[],arrows:[],chests:[]};
}

test('a revived player is counted once per floor, with separate loss counts for the first attempt and all attempts',()=>{
    const tracker=Tracker.study('fan');
    for(let seed=0;seed<100;seed++){
        const sim={goal:15,profile:{id:99-seed},seed,phase:'dungeon',totals:{damage:0,deaths:0,seconds:3},last:{},player:{x:7,z:5}};
        const record=tracker.watch(sim);
        const attempt=(depth,outcome)=>{
            const run=sim.run=enter(depth);
            sim.depth=depth;
            record(run,0); // entrance hold, no active time
            if(outcome==='leave'){
                sim.run=enter(0);
                record(run,0);
                return;
            }
            for(let i=0;i<181;i++){
                run.time=(i+1)/30;sim.totals.seconds+=1/30;
                if(i===180){
                    if(outcome==='fall'){
                        sim.totals.damage+=80;
                        sim.totals.deaths++;
                        run.health=0;
                        run.lastBlow={sourceName:'Hunter',tell:{label:'Hook throw · Dodge'}};
                        sim.depth=0;
                    }else sim.depth=depth+1;
                    sim.run=enter(sim.depth);
                }
                record(run,i/30);
            }
        };
        attempt(1,'leave');
        if(seed%2===0){attempt(1,'fall');attempt(1,'fall')}
        attempt(1,'clear');
        attempt(2,'clear');
    }
    const [a,b]=tracker.rows;
    assert.equal(a.players,100);
    assert.equal(a.visits,200);
    assert.equal(a.falls,100);
    assert.equal(a.firstFalls,50);
    assert.equal(a.untouched,50);
    assert.equal(a.sources['Hunter · Hook throw'],100);
    const spec=Replay.parse(new URL(a.clip.link,'http://local').searchParams);
    assert.equal(spec.options.rule,'fan');
    assert.equal(spec.options.player,99);
    assert.equal(spec.floor,1);
    assert.ok(a.clip.lead>=3&&a.clip.lead<=4);
    assert.equal(b.untouched,100);
    assert.equal(b.clip,undefined);
});

test('the loss view supports direct links, exact replays, short rows and keyboard traversal',t=>{
    const row=(n=0)=>({players:100,firstFalls:n,untouched:42,visits:100+n,falls:n,blocked:0,
        sources:n?{Soulfire:n}:{},clip:n?{seed:11,player:22,at:340,lead:3.4,cause:'Soulfire',link:'./?take=1.test#playtest'}:null});
    const rows=Array.from({length:14},(_,i)=>row(i===6?17:0));
    const data={
        normal:{floorLosses:rows,wins:100,deaths:17},
        magic:{floorLosses:[row(),row(),{...row(),blocked:100}],wins:0,deaths:0},
        fan:{floorLosses:rows,wins:99,deaths:17}
    };
    const w=new JSDOM(read('decisions.html'),{url:'http://localhost/decisions.html?view=losses&rule=fan&floor=7',runScripts:'outside-only'}).window;
    t.after(()=>w.close());
    w.eval(read('campaign-pilot.js'));
    w.decisionResults=data;
    w.eval(read('decision-map.js'));
    const q=s=>w.document.querySelector(s);
    assert.equal(q('#lossLab').hidden,false);
    assert.equal(q('#decisionSummary').hidden,true);
    assert.match(q('#lossFocus').textContent,/Floor 7 .*Skip Multishot.*17 of 100/);
    const replay=new URL(q('#lossFocus a').href).searchParams;
    assert.equal(replay.get('rule'),'fan');
    assert.equal(replay.get('player'),'22');
    assert.equal(replay.get('seed'),'11');
    assert.equal(replay.get('at'),'340');
    assert.equal(q('.intervene').getAttribute('href'),'./?take=1.test#playtest');
    const current=()=>q('#lossCells [aria-current]');
    current().dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowUp'}));
    assert.equal(current().dataset.rule,'normal');
    assert.equal(current().dataset.depth,'7');
    assert.equal(w.document.activeElement,current());
    q('.lossGate').click();
    assert.match(q('#lossFocus').textContent,/100 stopped at the stairs/);
    assert.equal(q('#lossFocus a'),null);
    assert.equal(new URL(w.location.href).searchParams.get('floor'),'3');
    assert.equal(w.document.querySelectorAll('#lossCells [tabindex="0"]').length,1);
    assert.equal(w.localStorage.length,0);
});

test('all campaign cells reconcile with the raw counts, causes and replay recipes',()=>{
    const {rules}=require('../campaign-pilot');
    const w={};
    require('node:vm').runInNewContext(read('decision-results.js'),{window:w});
    const rows=w.decisionResults;
    for(const key of Object.keys(rules)){
        const r=rows[key],d=r.floorLosses;
        assert.ok(d?.length>0&&d.length<=14,key);
        assert.equal(d.reduce((s,a)=>s+a.falls,0),r.deaths,key);
        assert.equal(d.reduce((s,a)=>s+a.blocked,0),r.blocked,key);
        assert.equal(d[0].players,100,key);
        for(const [i,a] of d.entries()){
            assert.ok(a.players<=100 && a.visits>=a.players && a.visits>=a.falls,key);
            assert.ok(a.firstFalls+a.untouched<=a.players&&a.firstFalls<=a.falls,key);
            assert.equal(Object.values(a.sources).reduce((s,x)=>s+x,0),a.falls,key);
            if(!a.falls){assert.equal(a.clip,undefined);continue}
            assert.ok(a.clip,key+' on floor '+(i+1));
            const clip=a.clip;
            const spec=Replay.parse(new URL(clip.link,'http://localhost/').searchParams);
            assert.ok(spec,key);
            assert.equal(spec.options.rule,key);
            assert.equal(spec.options.goal,15);
            assert.equal(spec.options.build,'population');
            assert.equal(spec.options.seed,clip.seed);
            assert.equal(spec.options.player,clip.player);
            assert.equal(spec.options.player,(clip.seed*37+13)%100);
            assert.equal(spec.floor,i+1);
            assert.equal(Math.floor(spec.ticks/30),clip.at);
            assert.ok(clip.lead>=0&&clip.lead<=4.1);
            assert.ok(a.sources[clip.cause]>0);
        }
    }
});
