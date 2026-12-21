'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Sight=require('../dungeon-sight');
const Pilot=require('../dungeon-pilot');
const Floor=require('../campaign-floor');
const Combat=require('../combat');
const {openGame}=require('./harness');
const origin={x:0,z:0};
function runFor(i=0,depth=1){
    return new Combat.Run(Floor.create(Pilot.seed(depth,i),depth),depth);
}

test('portrait and spectator share the game lens without distorting landscape',()=>{
    for(const width of [320,360,375,390,428,600,844,1280]){
        const ratio=width/844,vertical=Sight.vertical(ratio);
        assert.ok(vertical>=68&&vertical<=86);
        if(ratio>=.6)assert.equal(vertical,68);
        if(width===390)assert.ok(Math.abs(360*Sight.half(ratio)/Math.PI-44)<1e-6);
        assert.equal(Sight.half(ratio),Math.atan(Math.tan(vertical*Math.PI/360)*ratio));
    }
});

test('the reference pilot never opts into a camera limit by accident',()=>{
    const run=runFor();
    for(const bad of [null,'toString','','reference','45','WIDE',undefined])assert.equal(Sight.create(run,bad),null);
    const wide=Sight.create(run,'wide'),phone=Sight.create(run,'narrow'),keys=Sight.create(run,'keys');
    wide.yaw=phone.yaw=keys.yaw=0;
    const justRight={x:4,z:-6,radius:.35};
    assert.ok(wide.sees(origin,justRight));
    assert.ok(!phone.sees(origin,justRight));
    assert.ok(!wide.sees(origin,{x:0,z:5,radius:.3}));
    assert.ok(keys.sees(origin,{x:0,z:5,radius:.3}));
    const edge=Sight.half(390/844);
    assert.ok(phone.sees(origin,{x:Math.tan(edge)*5+.1,z:-5,radius:.35}));
    assert.ok(!phone.sees(origin,{x:Math.tan(edge)*5+.5,z:-5,radius:.35}));
});
test('warnings turn toward an octant and the turn across north takes the short arc',()=>{
    const lens=Sight.create(runFor(),'wide');
    lens.yaw=Math.PI-.02;
    lens.aim(1/30,true,-Math.PI+.021,.1);
    assert.ok(Math.abs(lens.yaw-(Math.PI+.021))<1e-5);
    assert.equal(lens.ready,false,'still lifting the bow');
    lens.yaw=0;lens.pitch=0;
    lens.hear(origin,{x:-5,z:-.23});
    lens.aim(1/30,false,0,0);
    assert.ok(Math.abs(lens.yaw-1.8/30)<1e-5);
    for(let i=0;i<27;i++)lens.aim(1/30,false,0,0);
    assert.ok(Math.abs(lens.yaw-Math.PI/2)<1e-5);
});
test('a bounded camera only targets visible bodies and never releases a sideways arrow',()=>{
    for(const mode of ['keys','wide','narrow']){
        const run=runFor(2,2),sight=Sight.create(run,mode);
        const p={x:run.maze.start[0]*3.2,z:run.maze.start[1]*3.2,y:0};
        const a=Pilot.create(run,'ranger',{sight}),fire=run.shoot;
        let shots=0;
        run.shoot=function(from,direction){
            assert.ok(sight.ready);
            assert.ok(Math.abs(Math.sin(sight.yaw)*Math.cos(sight.pitch)+direction.x)<1e-6);
            assert.ok(Math.abs(Math.cos(sight.yaw)*Math.cos(sight.pitch)+direction.z)<1e-6);
            assert.ok(Math.abs(Math.sin(sight.pitch)-direction.y)<1e-6);
            shots++;
            return fire.call(run,from,direction);
        };
        while(!a.stats.done){
            const {yaw,pitch}=sight;
            const before=new Set(run.enemies.filter(e=>sight.sees(p,e)));
            const s=a.tick(p,1/30);
            if(s.target)assert.ok(before.has(s.target));
            assert.ok(Math.abs(s.yaw-yaw)<=1.8/30+1e-8);
            assert.ok(Math.abs(s.pitch-pitch)<=.82/30+1e-8);
            run.drainEvents();
        }
        assert.equal(shots,a.stats.shots);
        assert.ok(shots>0&&sight.turning>0);
    }
});
test('the viewer switches between matched camera and reference trials in a temporary run',t=>{
    for(const id of ['wide','reference']){
        const g=openGame({town:true,query:'?opening=2&trial=42&pilot=ranger&sight='+id+'#playtest'});
        const {window:w}=g;
        t.after(()=>w.close());
        const get=key=>w.document.getElementById(key);
        assert.equal(get('pilotPanel').hidden,false);
        assert.match(get('pilotName').textContent,id==='wide'?/Wide view/:/Active Ranger/);
        const url=new URL(get('pilotSwap').href);
        assert.equal(url.searchParams.get('trial'),'42');
        assert.equal(url.searchParams.get('pilot'),'ranger');
        assert.equal(url.searchParams.get('sight'),id==='wide'?'reference':'wide');
        assert.equal(url.hash,'#playtest');
        assert.ok(!w.localStorage.getItem('dungeon-progress-v1'));
        assert.deepEqual(g.errors,[]);
    }
});

test('the saved view table links all 12 replays and stays idle until live trials are requested',t=>{
    const {JSDOM}=require('jsdom'),fs=require('node:fs');
    const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
    const {window:w}=new JSDOM(read('dungeon-trials.html'),{runScripts:'outside-only',url:'http://localhost/dungeon-trials.html#sight'});
    t.after(()=>w.close());
    const tasks=[];
    w.Worker=class{postMessage(v){tasks.push(v)}};
    for(const f of w.document.scripts)w.eval(read(f.getAttribute('src')));
    const el=id=>w.document.getElementById(id);
    assert.equal(tasks.length,0);
    assert.equal(el('sight').open,true);
    assert.equal(el('viewRows').rows.length,12);
    assert.equal(el('viewSeed').options.length,101);
    el('viewSeed').value='99';el('viewSeed').onchange();
    for(const [i,row] of [...el('viewRows').rows].entries()){
        const url=new URL(row.querySelector('a').href);
        assert.equal(url.searchParams.get('opening'),String(1+Math.floor(i/4)));
        assert.equal(url.searchParams.get('trial'),'99');
        assert.equal(url.searchParams.get('pilot'),'ranger');
        assert.equal(url.searchParams.get('sight'),Object.keys(Sight.names)[i%4]);
        assert.equal(url.hash,'#playtest');
    }
    for(const {cases} of w.sightResults){
        assert.equal(cases.wide.wideMiss,0);
        assert.equal(cases.narrow.wideMiss,0);
        assert.ok(cases.keys.peak<=104);
    }
    el('pause').click();
    assert.equal(tasks.length,1);
});
