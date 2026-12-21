const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EnemyAudio, VOICES } = require('../enemy-audio.js');
function context() {
    const nodes = [];
    const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; } });
    const node = kind => { const n = { kind, gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), connect() {}, disconnect() { this.disconnected = true; }, start() {}, stop() { this.stopped = true; } }; nodes.push(n); return n; };
    return { sampleRate: 8000, createBuffer: (channels, length) => ({ getChannelData: () => new Float32Array(length) }), createBufferSource: () => node('source'), currentTime: 0, destination: {}, nodes, createGain: () => node('gain'), createBiquadFilter: () => node('filter'), createStereoPanner: () => node('pan'), createOscillator: () => node('oscillator') };
}
test('footsteps remain audible but muffled behind walls and pan with listener heading', () => {
    const ctx = context(), audio = new EnemyAudio(ctx), enemy = { id: 1, tier: 'hunter', x: 5, z: 0, health: 50 };
    let visible = true;
    const run = { enemies: [enemy], clearLine: () => visible }, listener = { x: 0, z: 0 };
    audio.call(enemy, listener, 0, run);
    assert.equal(ctx.nodes.filter(n => n.kind === 'source').length, 1);
    const filter = ctx.nodes.find(n => n.kind === 'filter'), gain = ctx.nodes.find(n => n.kind === 'gain'), pan = ctx.nodes.find(n => n.kind === 'pan');
    assert.equal(pan.pan.value, 1); const clearVolume = gain.gain.value;
    visible = false; audio.update(0, run, listener, Math.PI);
    assert.ok(gain.gain.value > 0 && gain.gain.value < clearVolume); assert.equal(filter.frequency.value, 450);
    assert.equal(pan.pan.value, -1);
    enemy.health = 0; audio.update(0, run, listener, 0); assert.equal(audio.voices.size, 0);
    assert.ok(ctx.nodes.filter(n => n.kind === 'source').every(n => n.stopped));
});
test('steps require movement, respect range and stagger, and stop on silence', () => {
    const ctx = context(), audio = new EnemyAudio(ctx), listener = { x: 0, z: 0 };
    const enemy = { id: 1, tier: 'guardian', x: 8, z: 0, health: 100, alert: 8 };
    const run = { enemies: [enemy], clearLine: () => true };
    for (let i = 0; i < 20; i++) audio.update(0.2, run, listener, 0);
    assert.equal(audio.voices.size, 0, 'awareness alone must not make sounds');
    for (let i = 0; i < 4; i++) { enemy.x += 0.4; audio.update(0.2, run, listener, 0); }
    assert.equal(audio.voices.size, 1);
    audio.silence(); assert.equal(audio.voices.size, 0); assert.equal(audio.steps.size, 0);
    enemy.stagger = 1;
    for (let i = 0; i < 8; i++) { enemy.x += 0.3; audio.update(0.2, run, listener, 0); }
    assert.equal(audio.voices.size, 0);
    enemy.stagger = 0; enemy.x = 100;
    for (let i = 0; i < 8; i++) { enemy.x += 0.3; audio.update(0.2, run, listener, 0); }
    assert.equal(audio.voices.size, 0);
    assert.ok(VOICES.guardian.pitch < VOICES.wanderer.pitch);
});

test('crowds have bounded sound overlap and completed samples disconnect', () => {
    const ctx = context(), audio = new EnemyAudio(ctx), listener = { x: 0, z: 0 };
    const run = { enemies: Array.from({ length: 20 }, (_, id) => ({ id, tier: 'wanderer', x: 4, z: 0, health: 25 })), clearLine: () => true };
    audio.update(0, run, listener, 0);
    for (let i = 0; i < 20; i++) {
        for (const enemy of run.enemies) enemy.z += 0.2;
        audio.update(0.2, run, listener, 0);
    }
    assert.equal(audio.voices.size, 3);
    const sources = ctx.nodes.filter(n => n.kind === 'source');
    sources[0].onended(); assert.equal(audio.voices.size, 2);
    assert.ok(sources[0].disconnected);
    audio.silence(); assert.equal(audio.voices.size, 0);
});

test('simultaneous footsteps prioritize the nearest and removed enemies immediately fall silent', () => {
    const audio = new EnemyAudio(context()), listener = { x: 0, z: 0 };
    const enemies = [8, 4, 6].map(x => ({ id: x, tier: 'wanderer', health: 10, x, z: 0 }));
    const run = { enemies, clearLine: () => true };
    audio.update(0, run, listener, 0);
    for (const enemy of enemies) enemy.z += 1;
    audio.update(0.1, run, listener, 0);
    assert.equal([...audio.voices][0].enemy.id, 4);
    enemies.splice(1, 1);
    audio.update(0.01, run, listener, 0);
    assert.equal(audio.steps.has(4), false);
    assert.equal(audio.voices.size, 0);
});

test('each primary and the opening enemies have cached, bounded tell and gait samples',()=>{
    const ctx=context(), listener={x:0,z:0};
    ctx.createBuffer=(_,n)=>{const data=new Float32Array(n);return {getChannelData:()=>data}};
    const audio=new EnemyAudio(ctx);
    const run={clearLine:()=>true};
    const distinct=new Set();
    for(const model of [18,31,23,9,12,35,4,20,17,33,37]){
        const enemy={model,id:model,rank:1,tier:'wanderer',x:4,z:0,health:30};
        for(const event of ['warn','move']){
            audio.call(enemy,listener,0,run,event);
            const first=ctx.nodes.filter(n=>n.kind==='source').at(-1);
            const data=first.buffer.getChannelData(0);
            assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
            assert.ok(data.some(x=>Math.abs(x)>.15));
            assert.equal(Math.abs(data.at(-1)),0);
            distinct.add(first.buffer);
            audio.silence();
            enemy.rank=5;
            audio.call(enemy,listener,0,run,event);
            const second=ctx.nodes.filter(n=>n.kind==='source').at(-1);
            assert.equal(first.buffer,second.buffer);
            if(event==='warn')assert.ok(second.playbackRate.value<first.playbackRate.value);
            audio.silence();
        }
    }
    assert.equal(distinct.size,22);
});
test('rally and Sentinel rush have separate positional warnings, with no repeated cue per tick',()=>{
    const ctx=context(),audio=new EnemyAudio(ctx);
    const wanderer={model:33,tier:'wanderer',id:3,health:40,x:6,z:0,signal:1};
    const sentinel={model:35,tier:'sentinel',id:4,health:90,x:-8,z:0};
    const run={enemies:[wanderer,sentinel],clearLine:()=>true};
    const tick=()=>audio.update(.03,run,{x:0,z:0},0);
    tick();tick();
    assert.equal(audio.voices.size,1);
    assert.equal([...audio.voices][0].event,'warn');
    sentinel.chargePhase='windup';tick();tick();
    assert.equal(audio.voices.size,2);
    assert.deepEqual(ctx.nodes.filter(n=>n.kind==='pan').map(n=>n.pan.value),[1,-1]);
    sentinel.chargePhase='rush';tick();tick();
    assert.deepEqual([...audio.voices].map(v=>v.event),['warn','warn','rush']);
    wanderer.signal=0;wanderer.health-=10;tick();
    assert.equal(audio.voices.size,3);
    audio.silence();
    wanderer.signal=2;sentinel.chargePhase='idle';tick();
    assert.equal(audio.voices.size,1);
});
test('successive tell beats and nonlethal reactions trigger once and reuse the body samples',()=>{
    const audio=new EnemyAudio(context()),e={model:31,tier:'hunter',id:9,x:1,z:0,health:54};
    const run={enemies:[e],clearLine:()=>true};
    const tick=()=>audio.update(.03,run,{x:0,z:0},0);
    e.tell={word:'spark'};tick();tick();
    e.tell={word:'bank'};tick();tick();
    assert.equal(audio.voices.size,2);
    e.tell=null;e.health-=5;tick();
    assert.equal([...audio.voices].at(-1).event,'hurt');
    for(const v of audio.voices)v.stop();
    e.health-=5;tick();
    assert.equal(audio.voices.size,0);
    e.x=30;e.tell={word:'dive'};tick();
    assert.equal(audio.voices.size,0);
});


for(const version of ['','?v=9'])test('background synthesis tracks the game script '+(version||'without a version')+' and builds each sound once',()=>{
    const source=require('node:fs').readFileSync(require.resolve('../enemy-audio.js'),'utf8');
    const src='http://localhost/game/enemy-audio.js'+version;
    let job;
    const page={document:{currentScript:{src}},Worker:class{constructor(url){job=url}}};
    require('node:vm').runInNewContext(source,{globalThis:page,URL});
    const ctx=context();ctx.sampleRate=16000;
    new page.EnemyAudio(ctx,ctx.destination,true);
    assert.equal(job.href,'http://localhost/game/enemy-audio.js?foley'+(version?'&v=9':''));
    class WorkerScope{}
    const bank=new Map();
    let closed=false;
    const scope=Object.assign(new WorkerScope(),{
        location:{search:job.search},close(){closed=true},
        postMessage({key,data},transfers){
            assert.ok(!bank.has(key));
            assert.equal(transfers[0],data.buffer);
            assert.ok(data.length===8320||data.length===4320);
            assert.ok(data.every(Number.isFinite));
            bank.set(key,data);
        }
    });
    require('node:vm').runInNewContext(source,{globalThis:scope,DedicatedWorkerGlobalScope:WorkerScope});
    assert.equal(bank.size,39);
    for(const key of ['hook','returnHook','wingfold','lookout']){
        const clip=bank.get(key);
        assert.ok(clip.some(x=>Math.abs(x)>.8));
        assert.ok(clip.every(x=>Math.abs(x)<1));
        assert.equal(Math.abs(clip.at(-1)),0);
    }
    for(const cue of ['gather','feed','flutter','scuff','stalk','drop']){
        assert.ok(bank.has(cue+'0'));
        assert.notDeepEqual(bank.get(cue+'0'),bank.get(cue+'1'));
    }
    assert.ok(bank.has('flush'));
    assert.ok(closed);
});

test('the real Hunter chain and moth dive have three different warning sounds without changing their gait',()=>{
    const Maze=require('../maze'),Patterns=require('../patterns'),{Run}=require('../combat');
    const ctx=context(),audio=new EnemyAudio(ctx);
    const r=new Run(Maze.generate(19,'first-hook'));
    r.maze.grid=Array.from({length:9},()=>Array(9).fill(0));
    r.enemies=[];
    const hunter=r.spawn('hunter',[2,4]),p={x:12.8,z:12.8,y:0};
    hunter.attack=0;hunter.alert=3;
    const update=()=>audio.update(1/30,r,p,0);
    const sources=()=>ctx.nodes.filter(n=>n.kind==='source');
    r.openAttack(hunter,p,6.4);
    assert.equal(hunter.tell.label,'Hook throw');
    update();update();
    assert.equal(sources().length,1);
    r.answerStep(hunter,p,hunter.tell.duration);
    assert.equal(hunter.tell.label,'Second hook');
    update();update();
    assert.equal(sources().length,2);
    const moth=Patterns.configure(r.spawn('hunter',[6,4]),1,1);
    Patterns.start(moth,Patterns.families[0],p,6.4);
    assert.match(moth.tell.label,/Wingfold/);
    update();update();
    assert.equal(sources().length,3);
    assert.deepEqual(sources().map(n=>n.buffer),['hook','returnHook','wingfold'].map(key=>audio.foley.get(key)));
    assert.equal(new Set(sources().map(n=>n.buffer)).size,3);
    assert.ok([...audio.voices].every(v=>v.event==='warn'));
    audio.silence();
    hunter.tell=null;
    moth.tell=null;
    audio.call(hunter,p,0,r,'move');
    assert.ok(audio.samples.hunter.includes(sources().at(-1).buffer),'ordinary wingbeats still use the Hunter gait');
    hunter.counterReady=0;
    r.answerArrow(hunter,{originX:p.x,originZ:p.z},false,false);
    update();
    assert.equal(sources().at(-1).buffer,audio.foley.get('hook'),'a one-off counter has the first hook sound');
});

test('100 stand-offs give the new windups priority over three moving enemies, even at the end of a lane',()=>{
    const ctx=context(),listener={x:0,z:0};
    const score={alerts:{},movement:{},focus:0,protectWarning(){this.focus++}};
    const pan=ctx.createStereoPanner;
    ctx.createStereoPanner=()=>{
        const n=pan();
        n.connect=target=>{n.target=target};
        return n;
    };
    const audio=new EnemyAudio(ctx,ctx.destination,false,score);
    for(let i=0;i<100;i++){
        const sign=i%2?1:-1;
        const hunters=[1,2,3].map(id=>({id,tier:'hunter',model:34,x:sign*id,z:0,health:40}));
        const run={enemies:hunters,clearLine:()=>true};
        const tick=()=>audio.update(.033,run,listener,0);
        tick();
        for(const actor of hunters)audio.call(actor,listener,0,run,'move');
        const active=hunters[i%3];
        active.x=-sign*(3+15*i/99);
        active.model=i%3===2?1:34;
        active.tell=i%3===2?{word:'dive'}:{counter:true,word:'dart',lane:true,chain:i%3===0};
        for(let n=0;n<6;n++)tick();
        assert.equal(audio.voices.size,3);
        assert.equal([...audio.voices].filter(v=>v.event==='warn').length,1);
        const speakers=ctx.nodes.filter(n=>n.kind==='pan');
        assert.equal(speakers.length,4);
        assert.equal(speakers.at(-1).target,score.alerts);
        assert.equal(speakers.at(-1).pan.value,-sign);
        assert.ok(ctx.nodes.filter(n=>n.kind==='gain').at(-1).gain.value>=.073,'a distant throw stays audible');
        assert.equal(ctx.nodes.filter(n=>n.kind==='filter').at(-1).frequency.value,4400);
        audio.silence();ctx.nodes.length=0;
    }
    assert.equal(score.focus,100);
    assert.equal(audio.foley.size,3);
});

test('the bridge whistle reaches 22 metres without extending steps or competing with the charge',()=>{
    const ctx=context(),listener={x:0,z:0},pan=ctx.createStereoPanner;
    const score={movement:{},alerts:{},focus:0,protectWarning(){this.focus++}};
    ctx.createStereoPanner=()=>{
        const n=pan();
        n.connect=target=>{n.target=target};
        return n;
    };
    const audio=new EnemyAudio(ctx,ctx.destination,false,score);
    const scout={id:1,model:33,tier:'wanderer',health:25,x:-22.2,z:0,signal:1};
    const guard={id:2,model:35,tier:'sentinel',health:60,x:7,z:0};
    const run={enemies:[scout,guard],clearLine:()=>true};
    function tick(){ctx.currentTime+=.04;audio.update(.04,run,listener,0)}
    tick();
    scout.signal=0;
    for(let i=0;i<10;i++){scout.x+=.23;tick()}
    assert.equal(audio.voices.size,0,'no distant whistle or louder footstep');
    scout.x=-22;scout.signal=2;guard.chargePhase='windup';
    tick();
    assert.equal([...audio.voices][0].enemy,guard,'an imminent strike sounds first');
    tick();tick();
    assert.equal(audio.voices.size,2);
    const speakers=ctx.nodes.filter(n=>n.kind==='pan');
    assert.equal(speakers[0].target,score.alerts);
    assert.equal(speakers[1].target,score.movement,'the soft whistle ducks during a louder strike');
    assert.equal(speakers[1].pan.value,-1);
    assert.equal(score.focus,1);
    assert.ok(ctx.nodes.filter(n=>n.kind==='gain').at(-1).gain.value>.04);
    assert.equal(ctx.nodes.filter(n=>n.kind==='source').at(-1).buffer,audio.foley.get('lookout'));
    for(let i=0;i<4;i++){scout.signal=0;tick();scout.signal=3;tick()}
    assert.equal(audio.voices.size,2,'cover does not immediately duplicate a sounding call');
    scout.x=-7;scout.tell={counter:true,word:'dart',lane:true};
    tick();
    assert.equal(ctx.nodes.filter(n=>n.kind==='source').at(-1).buffer,audio.foley.get('rally'));
    assert.equal(score.focus,2,'a direct shot bypasses whistle suppression');
});

test('studio previews share live samples and respect the three voice limit',()=>{
    const ctx=context(),audio=new EnemyAudio(ctx,ctx.destination,true);
    assert.equal(EnemyAudio.hasVoice(6),false);
    for(const event of ['warn','hurt','rush','move'])audio.preview(35,3,event);
    assert.equal(audio.voices.size,3);
    assert.equal(audio.foley.size,2);
    audio.silence();
    assert.equal(audio.voices.size,0);
    assert.ok(ctx.nodes.filter(n=>n.kind==='source').every(n=>n.stopped));
});
test('foraging sounds follow real delivery transitions and alternate cached accents',()=>{
    const ctx=context(),audio=new EnemyAudio(ctx);
    const e={id:1,model:33,tier:'wanderer',health:25,x:4,z:0,habitat:{role:'forager'}};
    const run={enemies:[e],clearLine:()=>false};
    const tick=activity=>{e.habitat.activity=activity;audio.update(.28,run,{x:0,z:0},0)};
    const sources=()=>ctx.nodes.filter(n=>n.kind==='source');
    tick('gather');tick('gather');
    assert.equal(sources().length,1);
    assert.equal(ctx.nodes.find(n=>n.kind==='filter').frequency.value,450);
    sources().at(-1).onended();
    tick('deliver');tick('feed');
    assert.equal([...audio.voices][0].event,'drop');
    sources().at(-1).onended();
    tick('gather');sources().at(-1).onended();
    tick('prowl');tick('gather');
    assert.equal(sources().length,4);
    assert.notEqual(sources()[0].buffer,sources()[2].buffer);
    assert.equal(sources()[0].buffer,sources()[3].buffer);
    e.x=15;tick('feed');tick('gather');
    assert.equal(sources().length,4);
});
test('quiet roost activity leaves a voice free for moth and nest alarms',()=>{
    const ctx=context(),audio=new EnemyAudio(ctx);
    const actors=Array.from({length:6},(_,id)=>({id,x:id+1,z:0,tier:'hunter',health:25,habitat:{role:'moth',activity:'circle'}}));
    const run={enemies:actors,clearLine:()=>true,encounterSite:{kind:'alcove'}};
    const tick=()=>audio.update(.25,run,{x:0,z:0},0);
    tick();
    for(let i=0;i<3;i++){for(const e of actors)e.z+=1.2;tick()}
    assert.deepEqual([...audio.voices].map(v=>v.event),['flutter','flutter']);
    actors[0].encounter='alcove';run.encounterSite.marked=true;tick();tick();
    assert.deepEqual([...audio.voices].map(v=>v.event),['flutter','flutter','flush']);
    audio.silence();
    run.encounterSite={kind:'spiral',warning:true};
    Object.assign(actors[0],{model:4,encounter:'spiral',habitat:null});
    tick();tick();
    assert.deepEqual([...audio.voices].map(v=>v.event),['warn']);
});

test('recorded cues fit the local sprite and rotate within the live voice limit',async t=>{
    const fs=require('node:fs'),vm=require('node:vm'),window={};
    const data=fs.readFileSync(require.resolve('../assets/monster-calls.wav'));
    vm.runInNewContext(fs.readFileSync(require.resolve('../monster-recordings.js'),'utf8'),{window});
    const {clips}=window.MonsterRecordings;
    assert.equal(clips.length,27);
    assert.equal(new Set(clips.map(c=>c.code)).size,27);
    const length=(data.length-44)/2,rate=data.readUInt32LE(24);
    for(const c of clips){
        const start=Math.round(c.offset*rate),end=Math.round((c.offset+c.duration)*rate);
        assert.ok(start>=0&&end<=length,c.code);
        let peak=0;
        for(let i=start;i<end;i++)peak=Math.max(peak,Math.abs(data.readInt16LE(44+2*i)));
        assert.ok(peak>3000&&peak<32767,c.code);
        assert.equal(data.readInt16LE(44+2*start),0);
        assert.equal(data.readInt16LE(44+2*(end-1)),0);
    }
    global.MonsterRecordings={clips,load:async()=>data};
    t.after(()=>delete global.MonsterRecordings);
    const ctx=context(),create=ctx.createBufferSource,starts=[];
    ctx.createBufferSource=()=>Object.assign(create(),{start:(at,offset)=>starts.push(offset)});
    const audio=new EnemyAudio(ctx,ctx.destination,true);
    assert.ok(await audio.loadRecordings());
    for(const c of clips.filter(c=>c.code.endsWith('1'))){
        for(const event of ['warn','warn','move','warn'])audio.preview(c.model,3,event);
        assert.equal(audio.voices.size,3);
        audio.silence();
    }
    assert.deepEqual(starts,Array.from(clips,c=>c.offset));
});

test('three simultaneous attacks displace footsteps once across 100 crowded passes',()=>{
    const ctx=context(),listener={x:0,z:0};
    const score={alerts:{},movement:{},focus:0,protectWarning(){this.focus++}};
    const pan=ctx.createStereoPanner;
    ctx.createStereoPanner=()=>{
        const node=pan();
        node.connect=target=>{node.target=target};
        return node;
    };
    const audio=new EnemyAudio(ctx,ctx.destination,false,score);
    const models=[4,9,12,17,18,20,23,31,35];
    for(let i=0;i<100;i++){
        const actors=[1,2,3].map(id=>({id,tier:'wanderer',model:models[(id+i)%9],
            rank:1+i%5,x:(id*3)*((id+i)%2?1:-1),z:0,health:30}));
        const run={enemies:i%2?actors.slice().reverse():actors,clearLine:()=>true};
        const dt=[.016,.025,.033,.05][i%4];
        audio.update(dt,run,listener,0);
        for(const e of actors){
            audio.call(e,listener,0,run,'move');
            e.tell={word:'strike'};
        }
        const seen=new Map();
        for(let j=0;j<35;j++){
            audio.update(dt,run,listener,0);
            assert.equal(audio.voices.size,3);
            for(const v of audio.voices)if(v.event==='warn'&&!seen.has(v.enemy.id))seen.set(v.enemy.id,j*dt);
        }
        assert.deepEqual([...seen.keys()],[1,2,3]);
        assert.equal(seen.get(1),0);
        assert.ok(seen.get(2)>=.065 && seen.get(3)<=.21);
        const speakers=ctx.nodes.filter(n=>n.kind==='pan');
        assert.equal(speakers.length,6);
        assert.ok(speakers.slice(0,3).every(n=>n.target===score.movement&&n.disconnected));
        assert.ok(speakers.slice(3).every(n=>n.target===score.alerts));
        assert.deepEqual(speakers.slice(3).map(n=>n.pan.value),actors.map(e=>Math.sign(e.x)));
        audio.silence();ctx.nodes.length=0;
    }
    assert.equal(score.focus,300);
});

test('a direct attack outranks a nearby rally and canceled or distant beats stay silent',()=>{
    const ctx=context(),audio=new EnemyAudio(ctx),listener={x:0,z:0};
    const scout={model:33,tier:'wanderer',id:1,health:10,x:1,z:0,signal:1};
    const attacker={model:35,tier:'sentinel',id:2,health:10,x:-11,z:0,chargePhase:'windup'};
    const bat={model:31,tier:'hunter',id:3,health:10,x:10,z:0,tell:{word:'dart'}};
    const run={enemies:[scout,attacker,bat],clearLine:()=>true};
    const tick=()=>audio.update(.04,run,listener,0);
    tick();
    assert.equal([...audio.voices][0].enemy,attacker);
    scout.signal=0;bat.x=32;tick();
    bat.x=1;tick();tick();tick();
    assert.equal(audio.voices.size,1,'a canceled rally or an old tell cannot leak into a later frame');
    bat.tell={word:'dart'};tick();
    assert.equal(audio.voices.size,2);
    audio.silence();
    assert.equal(audio.alertGap,0);
});

test('recorded and synthesized warning transients start on the correct side before any automation',()=>{
    const ctx=context(),pan=ctx.createStereoPanner,filter=ctx.createBiquadFilter;
    let initialPan,initialCutoff;
    ctx.createStereoPanner=()=>{
        const node=pan();
        node.pan.setTargetAtTime=value=>{assert.notEqual(node.pan.value,0);node.pan.value=value};
        initialPan=node.pan;return node;
    };
    ctx.createBiquadFilter=()=>{
        const node=filter();
        node.frequency.setTargetAtTime=value=>{assert.notEqual(node.frequency.value,0);node.frequency.value=value};
        initialCutoff=node.frequency;return node;
    };
    const audio=new EnemyAudio(ctx),enemy={model:4,id:1,tier:'wanderer',health:40,x:-2,z:0};
    const listener={x:0,z:0};
    audio.call(enemy,listener,0,{clearLine:()=>true},'warn');
    assert.equal(initialPan.value,-1);
    assert.equal(initialCutoff.value,4400);
    audio.update(.03,{enemies:[enemy],clearLine:()=>false},listener,Math.PI);
    assert.equal(initialPan.value,1);
    assert.equal(initialCutoff.value,450);
});

test('young witnesses share one spatial A2 and yield immediately to bristling A1 attacks',t=>{
    const fs=require('node:fs'),vm=require('node:vm'),window={};
    vm.runInNewContext(fs.readFileSync(require.resolve('../monster-recordings.js'),'utf8'),{window});
    global.MonsterRecordings=window.MonsterRecordings;
    t.after(()=>delete global.MonsterRecordings);
    const ctx=context(),source=ctx.createBufferSource,pan=ctx.createStereoPanner,starts=[];
    ctx.createBufferSource=()=>Object.assign(source(),{start:(...args)=>starts.push(args)});
    ctx.createStereoPanner=()=>Object.assign(pan(),{connect(bus){this.bus=bus}});
    const score={alerts:{},movement:{},focus:0,protectWarning(){this.focus++}};
    const audio=new EnemyAudio(ctx,ctx.destination,true,score);
    audio.recordings={};
    const listener={x:0,z:0};
    for(let i=0;i<100;i++){
        const mice=[-6,8,12].map((x,id)=>({model:4,rank:2,tier:'wanderer',id,x,z:0,health:30,pack:true}));
        mice[0].listenUntil=mice[1].listenUntil=12;
        const run={depth:8,time:7,enemies:i%2?mice.slice().reverse():mice,clearLine:(p,e)=>e!==mice[0]};
        const dt=[.016,.025,.033,.05][i%4],tick=()=>audio.update(dt,run,listener,0);
        tick();tick();
        assert.deepEqual(starts,[[0,.53,.63]]);
        const speaker=ctx.nodes.find(n=>n.kind==='pan');
        assert.equal(speaker.bus,score.movement);
        assert.equal(speaker.pan.value,1,'the clear answer carries farther than its muffled neighbour');
        assert.equal(audio.alertGap,0);
        for(const m of mice.slice(0,2))audio.call(m,listener,0,run,'move');
        for(const m of mice)m.tell={word:'hop'};
        const heard=new Map();
        for(let frame=0;frame<16;frame++){
            tick();
            assert.equal(audio.voices.size,3);
            for(const v of audio.voices)if(v.event==='warn'&&!heard.has(v.enemy))heard.set(v.enemy,frame*dt);
        }
        assert.equal(heard.get(mice[0]),0);
        assert.ok(heard.get(mice[1])>=.065&&heard.get(mice[2])<=.21);
        assert.deepEqual(starts.slice(3),Array(3).fill([0,0,.53]));
        assert.ok(speaker.disconnected);
        audio.silence();starts.length=0;ctx.nodes.length=0;
        for(const m of mice)m.tell=null;
        tick();
        assert.equal(audio.voices.size,0,'resuming cannot retrigger an answered alarm');
        audio.silence();
    }
    assert.equal(score.focus,300);
});

test('a stale or masked den call stays silent and a fresh offline call reuses the squeak',()=>{
    const ctx=context(),audio=new EnemyAudio(ctx);
    const mouse={model:4,rank:2,tier:'wanderer',id:1,x:22,z:0,health:10,pack:true,listenUntil:10};
    const run={enemies:[mouse],depth:8,time:5,clearLine:()=>true};
    const tick=()=>audio.update(.05,run,{x:0,z:0},0);
    tick();mouse.x=5;tick();
    assert.equal(audio.voices.size,0);
    mouse.listenUntil=20;run.time=17;tick();
    assert.equal(audio.voices.size,0);
    mouse.listenUntil=25;run.time=20;mouse.tell={word:'hop'};tick();
    mouse.tell=null;tick();tick();
    assert.deepEqual([...audio.voices].map(v=>v.event),['warn']);
    audio.silence();
    mouse.listenUntil=30;run.time=25;tick();
    assert.deepEqual([...audio.voices].map(v=>v.event),['pack']);
    const [alert,answer]=ctx.nodes.filter(n=>n.kind==='source');
    assert.equal(answer.buffer,alert.buffer);
    assert.ok(answer.playbackRate.value<alert.playbackRate.value);
    audio.silence();
});

test('F14 rank III wick calls hand off to the opposite singer, using one A2 or the cached squeak',()=>{
    const ctx=context(),speaker=ctx.createStereoPanner,source=ctx.createBufferSource;
    const score={movement:{},alerts:{},focus:[],protectWarning(s){this.focus.push(s)}};
    const audio=new EnemyAudio(ctx,ctx.destination,true,score);
    const {readFileSync}=require('node:fs'),window={};
    require('node:vm').runInNewContext(readFileSync(require.resolve('../monster-recordings.js'),'utf8'),{window});
    const bank={clips:window.MonsterRecordings.clips.filter(e=>e.model===4),next:0};
    audio.takes.set(4,bank);
    ctx.createStereoPanner=()=>Object.assign(speaker(),{connect(bus){this.bus=bus}});
    ctx.createBufferSource=()=>{
        const node=source();
        node.start=(...args)=>node.clip=args;
        node.stop=time=>{node.stopped=true;node.stopAt=time};
        node.playbackRate.setValueAtTime=(v,t)=>{node.from=v;node.at=t};
        node.playbackRate.exponentialRampToValueAtTime=(v,t)=>{node.to=v;node.end=t};
        return node;
    };
    for(let i=0;i<100;i++){
        const side=i%2?1:-1,dt=[.016,.025,.033,.05][i%4];
        const mice=[-5*side,6*side].map((x,id)=>({model:4,rank:3,tier:'wanderer',id,x,z:0,health:30,pack:true}));
        const run={depth:14,enemies:mice,clearLine:()=>true};
        const tick=()=>{ctx.currentTime+=dt;audio.update(dt,run,{x:0,z:0},0)};
        audio.recordings=i<50?{}:null;
        mice[0].tell={word:'wick',duration:1.12,wickCall:true,wickReply:false};
        tick();tick();
        mice[0].tell=null;
        mice[1].tell={word:'wick',duration:1.12,wickCall:true,wickReply:true};
        tick();tick();
        const [lead,answer,...other]=ctx.nodes.filter(n=>n.kind==='source');
        assert.equal(other.length,0);
        assert.ok(lead.stopped&&!lead.disconnected&&!answer.stopped);
        assert.equal(audio.voices.size,2,'the release still occupies one channel');
        assert.ok(Math.abs(lead.stopAt-(ctx.currentTime-dt+.014))<1e-6);
        lead.onended();
        assert.ok(lead.disconnected);
        assert.equal(audio.voices.size,1);
        assert.deepEqual(ctx.nodes.filter(n=>n.kind==='pan').map(p=>[p.pan.value,p.bus]),
            [[-side,score.alerts],[side,score.alerts]]);
        assert.ok(lead.from<lead.to&&answer.from>answer.to&&answer.from>lead.from*1.3);
        for(const v of [lead,answer]){
            assert.ok(Math.abs(v.end-v.at-.36)<1e-6);
            assert.equal(v.buffer,audio.recordings||audio.foley.get('squeak'));
            assert.deepEqual(v.clip,audio.recordings?[0,.53,.63]:[]);
        }
        assert.equal(bank.next,0);
        assert.deepEqual(score.focus,[.68,.68]);
        audio.silence();ctx.nodes.length=0;score.focus.length=0;
    }
    for(const [depth,rank,pack,wickCall] of [[8,3,true,true],[14,2,true,true],[14,3,false,true],[14,3,true,false]]){
        const mouse={model:4,rank,pack,health:10,id:1,x:5,z:0,tier:'wanderer',tell:{word:'wick',wickCall}};
        audio.update(.04,{depth,enemies:[mouse],clearLine:()=>true},{x:0,z:0},0);
        assert.equal(ctx.nodes.find(n=>n.kind==='source').from,undefined);
        audio.silence();ctx.nodes.length=0;
    }
});
