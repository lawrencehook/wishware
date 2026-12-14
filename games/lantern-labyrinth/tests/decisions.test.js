const test=require('node:test');
const assert=require('node:assert/strict');
const {create,rules}=require('../campaign-pilot');
const {JSDOM}=require('jsdom'),fs=require('node:fs');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
test('browser restrictions and report use every listed rule',()=>{
    const w=new JSDOM(read('decisions.html'),{url:'http://localhost/decisions.html',runScripts:'outside-only'}).window;
    try{
        for(const s of w.document.scripts)w.eval(read(s.getAttribute('src')));
        assert.equal(w.document.querySelectorAll('#rows tr').length,Object.keys(rules).length);
        for(const rule of Object.keys(rules)){
            assert.ok(w.document.querySelector('a[href*="rule='+rule+'&"]'));
            const r=w.decisionResults[rule];
            assert.equal(r.wins+Object.values(r.stops).reduce((a,b)=>a+b,0),100);
        }
    }finally{w.close()}
});
test('restrictions preserve standard progression and constrain only the selected decisions',()=>{
    assert.throws(()=>create({rule:'unknown'}));
    for(const rule of Object.keys(rules)){
        const sim=create({rule,build:'archery',goal:3,seed:0});
        let firstRelic;
        while(!sim.done){
            sim.step();
            const r=sim.run;
            if(rule==='starter'||rule==='shop'||(rule==='rescue'&&!sim.totals.deaths))assert.equal(sim.totals.spent,0);
            if(rule==='locked'){
                assert.equal(r.bowStyle,'balanced');
                if(r.relic!=='none'&&!firstRelic)firstRelic=r.relic;
                if(firstRelic)assert.equal(r.relic,firstRelic);
            }
            if(rule==='arrows')assert.equal(sim.totals.shots,0);
            if(rule==='melee')assert.equal(sim.totals.sweeps,0);
            if(rule==='magic')assert.equal(sim.totals.pulses,0);
            if(rule==='starter'||rule==='skills')assert.ok(!r.talents);
            if(rule==='starter'||rule==='relic')assert.equal(r.relic,'none');
            if(rule==='damage'||rule==='health')assert.equal(r.bowLevel,0);
            if(rule==='weapon'||rule==='health')assert.equal(r.bowStyle,'balanced');
            if(rule==='vitality')assert.equal(r.vitalityLevel,0);
            if(rule==='health')assert.equal(r.speedLevel,0);
        }
        if(rule==='arrows')assert.ok(sim.totals.sweeps>0&&sim.totals.pulses>0);
        if(rule==='locked')assert.ok(firstRelic);
        assert.ok(sim.run.archeryXP>0);
    }
});

test('each featured action replays a confirmed counter just after its link timestamp',()=>{
    const w=new JSDOM(read('decisions.html'),{url:'http://localhost/decisions.html',runScripts:'outside-only'}).window;
    try{
        for(const script of w.document.scripts)w.eval(read(script.getAttribute('src')));
        const links=w.document.querySelectorAll('#moments a');
        assert.ok(links.length);
        for(const [d,row] of Object.entries(w.decisionMoments)){
            assert.equal(new Set(row.used.map(x=>x.seed)).size,row.used.length);
            assert.ok(row.used.length<=row.reached&&row.reached<=100);
            if(!row.used.length)continue;
            const link=[...links].find(a=>a.textContent.includes('F'+d+' ·'));
            const params=new URL(link.href).searchParams;
            const sim=create({seed:+params.get('seed'),rule:params.get('rule'),build:params.get('build')});
            const at=+params.get('at');
            const expected=+d<=3?row.kind+' opened':row.kind==='Soulfire'?'Chime dispelled Soulfire':row.kind+' interrupted';
            let found=false;
            while(!sim.done&&sim.totals.seconds<at+4){
                const i=sim.log.length,depth=sim.depth;
                sim.step();
                if(depth===+d&&sim.log.length>i&&sim.log.slice(i).some(e=>e.text===expected&&e.time>=at)){
                    found=true;
                    break;
                }
            }
            assert.ok(found,'Replay missed '+expected+' on floor '+d);
        }
    }finally{w.close()}
});

test('hard gate stops and stairs-only experiments are counted separately',()=>{
    const page={};
    require('node:vm').runInNewContext(read('decision-results.js'),{window:page});
    const data=page.decisionResults;
    for(const [key,floor] of [['melee',2],['magic',3],['both',3]]){
        assert.equal(data[key].wins,0);
        assert.ok(data[key].blocked>0);
        assert.ok(data[key].stops[floor]>=data[key].blocked);
        assert.equal(data[key].timeouts,0);
    }
    for(const rule of ['normal','stairsSweep','stairsChime','stairsBoth']){
        assert.equal(data[rule].outcomes.length,100);
        assert.equal(data[rule].blocked,0);
        assert.ok(data[rule].milestones[1]>0);
    }
});
