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


test('background synthesis builds each sound once, with no live audio device',()=>{
    const source=require('node:fs').readFileSync(require.resolve('../enemy-audio.js'),'utf8');
    class WorkerScope{}
    const bank=new Map();
    let closed=false;
    const scope=Object.assign(new WorkerScope(),{
        location:{search:'?foley'},close(){closed=true},
        postMessage({key,data},transfers){
            assert.ok(!bank.has(key));
            assert.equal(transfers[0],data.buffer);
            assert.ok(data.length===8320||data.length===4320);
            assert.ok(data.every(Number.isFinite));
            bank.set(key,data);
        }
    });
    require('node:vm').runInNewContext(source,{globalThis:scope,DedicatedWorkerGlobalScope:WorkerScope});
    assert.equal(bank.size,35);
    for(const cue of ['gather','feed','flutter','scuff','stalk','drop']){
        assert.ok(bank.has(cue+'0'));
        assert.notDeepEqual(bank.get(cue+'0'),bank.get(cue+'1'));
    }
    assert.ok(bank.has('flush'));
    assert.ok(closed);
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
