const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const Pilot=require('../dungeon-pilot');
const Campaign=require('../campaign-pilot');
const {trial}=require('../campaign-worker');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');

test('arrow guidance considers the aimed cone, range, walls and living bodies without toggling X',()=>{
    const run={singleShot:true,multishotLevel:1,enemies:[],clearLine:(p,e)=>!e.hidden};
    const body=(x,z)=>({x,z,radius:.3,health:1});
    const ask=(dx=0,dz=-3)=>Pilot.recommendShot(run,{x:0,z:0},dx,dz);
    run.enemies=[body(0,2),body(-8,-2),{...body(0,-4),health:0},{...body(0,-8),hidden:true}];
    assert.equal(ask(),null);
    run.enemies.push(body(0,-9));
    assert.equal(ask(),'single');
    run.enemies.push(body(.85,-12));
    assert.equal(ask(),'spread');
    run.enemies[5].z=-15;
    assert.equal(ask(),'single');
    run.enemies=[body(2,2)];
    assert.equal(ask(1,1),'spread');
    assert.equal(ask(0,0),null);
    run.multishotLevel=0;
    assert.equal(ask(1,1),null);
    assert.equal(run.singleShot,true);
});

test('live and fixed pilots keep the chosen mode unless the campaign explicitly delegates switching',()=>{
    function fire(singleShot,shotMode,range){
        const run={singleShot,multishotLevel:1,events:[],arrows:[],health:100,cooldown:0,time:0,
            enemies:[{id:1,x:0,z:range,height:1.4,health:10,radius:.3}],
            maze:{},clearLine:()=>true,canStand:()=>false,travelSpeed:()=>1,update(){},shoot(){return true}};
        const pilot=Pilot.create(run,'ranger',{route:[[0,0],[0,4]],shotMode});
        for(let i=0;i<7&&!pilot.stats.shots;i++)pilot.tick({x:0,z:0},1/30);
        assert.equal(pilot.stats.shots,1);
        return run.singleShot;
    }
    assert.equal(fire(true,undefined,3),true);
    assert.equal(fire(false,undefined,9),false);
    assert.equal(fire(true,'adaptive',3),false);
    assert.equal(fire(false,'adaptive',9),true);
});

test('all three modes grant the same first rank on F2 while Skip Multishot stays a spending rule',()=>{
    const options={seed:0,build:'population',goal:3};
    const rows=Object.fromEntries(Object.keys(Campaign.arrowModes).map(rule=>[rule,trial({...options,rule})]));
    for(const row of Object.values(rows)){
        assert.equal(row.multishotLevel,1);
        assert.equal(row.coins,row.earned-row.spent-row.lost);
        assert.ok(row.singleShots+row.spreadShots<row.shots);
    }
    assert.ok(rows.single.singleShots>0&&rows.spread.spreadShots>0);
    assert.equal(rows.single.spreadShots,0);
    assert.equal(rows.spread.singleShots,0);
    const skip=trial({...options,rule:'fan'});
    assert.equal(skip.multishotLevel,0);
    assert.equal(skip.shots,rows.single.shots);
    assert.equal(skip.spent,rows.single.spent);
    assert.equal(skip.singleShots+skip.spreadShots,0);
});

test('matched outcomes require each seed once and order replay examples by seed',()=>{
    const rows=Array.from({length:100},(_,seed)=>({seed,success:true,deaths:seed%2,
        singleShots:2,spreadShots:1,firstSwitch:seed===5?26.2:null}));
    assert.throws(()=>Campaign.summarizeArrowMode(rows.slice(1)),RangeError);
    assert.throws(()=>Campaign.summarizeArrowMode([...rows.slice(1),rows[1]]),RangeError);
    assert.deepEqual(Campaign.summarizeArrowMode(rows.reverse()),{single:200,spread:100,wins:100,clean:50,
        deaths:50,outcomes:'21'.repeat(50),clip:{seed:5,at:23}});
});

test('the decision page can stop a batch and replay a matched seed after three complete cohorts',()=>{
    const w=new JSDOM(read('decisions.html'),{url:'http://localhost/decisions.html',runScripts:'outside-only'}).window;
    const workers=[];
    w.Worker=class{
        constructor(url){assert.equal(url,'campaign-worker.js');workers.push(this)}
        postMessage(options){this.options=options}
        terminate(){this.stopped=true}
    };
    try{
        for(const script of w.document.scripts)w.eval(read(script.getAttribute('src')));
        const $=id=>w.document.getElementById(id);
        $('arrow-run').click();
        $('arrow-run').click();
        assert.equal(workers.length,3);
        assert.ok(workers.every(worker=>worker.stopped));
        $('arrow-run').click();
        workers[0].onmessage({data:{seed:0}});
        for(const worker of workers.slice(3)){
            const {rule,build,goal,start}=worker.options;
            assert.equal(build,'population');assert.equal(goal,15);assert.equal(start,0);
            for(let seed=0;seed<100;seed++)worker.onmessage({data:{seed,success:true,
                deaths:rule==='single'?1:0,firstSwitch:rule==='adaptive'&&seed===7?101:null,
                singleShots:rule==='spread'?0:4,spreadShots:rule==='single'?0:2}});
        }
        assert.ok(workers.every(w=>w.stopped));
        assert.match($('arrow-status').textContent,/Complete/);
        assert.match($('arrow-pairs').textContent,/gained 100/);
        const links=Array.from($('arrow-rows').querySelectorAll('a'),a=>new URL(a.href).searchParams);
        assert.deepEqual(links.map(p=>p.get('rule')),['single','spread','adaptive']);
        for(const p of links){
            assert.equal(p.get('seed'),'7');
            assert.equal(p.get('at'),'98');
        }
    }finally{w.close()}
});

test('campaign viewer accepts a matched arrow link alongside the regular workshop rules',()=>{
    const url='http://localhost/campaign-trials.html?build=population&rule=adaptive&seed=7&at=98';
    const w=new JSDOM(read('campaign-trials.html'),{url,runScripts:'outside-only'}).window;
    try{
        w.campaignWatch=()=>()=>{};
        w.requestAnimationFrame=()=>{};
        for(const script of w.document.scripts){
            const src=script.getAttribute('src');
            if(src!=='campaign-watch.js')w.eval(read(src));
        }
        const rule=w.document.getElementById('rule');
        assert.equal(rule.value,'adaptive');
        assert.equal(w.document.getElementById('seed').value,'7');
        assert.equal(new URL(w.location.href).searchParams.get('at'),'98');
        assert.match(w.document.getElementById('kit').textContent,/Free Multishot/);
        rule.value='fan';rule.onchange();
        assert.doesNotMatch(w.document.getElementById('kit').textContent,/Free Multishot/);
    }finally{w.close()}
});
