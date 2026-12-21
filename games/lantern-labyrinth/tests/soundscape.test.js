const { test } = require('node:test');
const assert = require('node:assert/strict');
const Soundscape = require('../soundscape.js');

// Record Web Audio routing and automation, advancing the audio clock explicitly.
// The fixture checks scheduling, not the audible quality of the generated sound.
function setup() {
    const nodes = [];
    function parameter() {
        const events = [];
        const record = (value, time) => {
            assert.ok(Number.isFinite(value) && Number.isFinite(time));
            events.push({ value, time });
        };
        return {
            value: 0, events,
            setValueAtTime: record, setTargetAtTime: record, linearRampToValueAtTime: record,
            exponentialRampToValueAtTime(value, time) { assert.ok(value > 0); record(value, time); },
            cancelScheduledValues(time) {
                for (let i = events.length - 1; i >= 0; i--) if (events[i].time >= time) events.splice(i, 1);
            }
        };
    }
    function node(kind) {
        const n = {
            kind, targets: [],
            connect(other) { this.targets.push(other); return other; },
            disconnect() { this.disconnected = true; },
            start(time,offset,duration) { this.startAt = time; this.offset=offset; if(duration)this.stopAt=time+duration; },
            stop(time) { this.stopAt = time; }
        };
        for (const name of ['gain', 'delayTime', 'frequency', 'Q', 'pan']) n[name] = parameter();
        nodes.push(n);
        return n;
    }
    const ctx = {
        currentTime: 0, sampleRate: 8000, destination: node('destination'),
        createGain: () => node('gain'), createDelay: () => node('delay'),
        createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
        createBufferSource: () => node('noise'), createBiquadFilter: () => node('filter'),
        createOscillator: () => node('tone'), createStereoPanner: () => node('stereo'),
        advance(seconds) {
            this.currentTime += seconds;
            for (const source of nodes) if (!source.ended && source.stopAt <= this.currentTime) {
                source.ended = true;
                source.onended?.();
            }
        }
    };
    const score = new Soundscape(ctx);
    score.mix(true, 0.5, 0.6, 0.7);
    return { score, ctx, nodes };
}

const last = param => param.events.at(-1).value;
const fountain = { x: 18.56, z: 20.48 };
const village = { depth: 0, enemies: [] };

test('master mute blocks new effects and score scheduling while preserving independent mix controls', () => {
    const { ctx, score } = setup();
    score.start(0);
    score.mix(false, 0.15, 0.35, 0.85);
    assert.equal(last(score.master.gain), 0);
    score.cue('door');
    score.update(village, fountain, 0);
    assert.equal(score.active.size, 0);
    ctx.advance(0.5);
    score.mix(true, 0.15, 0.35, 0.85);
    assert.ok(last(score.master.gain) > 0);
    assert.deepEqual([score.music, score.ambient, score.effects].map(bus => last(bus.gain)), [0.15, 0.35, 0.85]);
    assert.ok(score.music.targets.includes(score.bed) && score.ambient.targets.includes(score.bed));
    assert.ok(score.effects.targets.includes(score.master) && score.master.targets.includes(ctx.destination));
    score.cue('talk');
    assert.ok(score.active.size > 0);
});

test('fountain fades with distance and the dungeon switches to a lower, slower score with more echo', () => {
    const { ctx, score } = setup();
    score.start(0);
    score.update(village, fountain, 0);
    const firstPitch = [...score.active][0].frequency.events[0].value;
    const townEcho = last(score.wet.gain), beatSeconds = score.speed;
    assert.ok(last(score.water) > 0 && last(score.wind) > 0);
    assert.equal(last(score.rumble), 0);
    ctx.advance(0.2);
    score.update(village, { x: 0, z: 0 }, 0);
    assert.equal(last(score.water), 0);
    ctx.advance(0.2);
    score.update({ depth: 3, enemies: [] }, fountain, 0);
    assert.equal(last(score.water), 0);
    assert.ok(last(score.rumble) > 0);
    assert.ok(last(score.wet.gain) > townEcho);
    assert.ok(score.speed > beatSeconds);
    const underground = [...score.active].find(s => s.startAt > ctx.currentTime);
    assert.ok(underground.frequency.events[0].value < firstPitch);
});

test('the square falls quiet until the pump is installed, including out-of-order projects', () => {
    const {ctx,score} = setup();
    score.start(0);
    function listen(found,works) {
        ctx.advance(.25);
        score.update({...village,heritage:{found,works}}, fountain, 0);
        return last(score.water);
    }
    assert.equal(listen(0,[]),0);
    assert.equal(listen(1,[]),0);
    assert.equal(listen(3,[2]),0);
    assert.ok(last(score.wind)>0);
    const mill = listen(3,[3,1]), cistern = listen(3,[2,0]);
    assert.ok(mill>0&&cistern>mill);
    assert.equal(listen(0,[]),0);
});

test('pausing stops scheduled voices, silences the bed, and keeps menu cues and resumption available', () => {
    const { ctx, score, nodes } = setup();
    score.start(0);
    score.update(village, fountain, 0);
    score.cue('gate');
    assert.ok([...score.active].some(src => src.startAt > ctx.currentTime + 0.25));
    score.pause();
    assert.equal(last(score.bed.gain), 0);
    assert.equal(last(score.wet.gain), 0);
    ctx.advance(0.2);
    score.update(village, fountain, 0);
    assert.equal(score.active.size, 0);
    score.cue('journal');
    assert.ok(score.active.size > 0);
    ctx.advance(1);
    score.start(0);
    score.update(village, fountain, 0);
    assert.ok(last(score.bed.gain) > 0 && score.active.size > 0);
    assert.equal(nodes.filter(node => node.loop).length, 3, 'resume reuses the continuous ambience layers');
});

test('overlapping effects have a fixed budget and release transient nodes on completion', () => {
    const { score, nodes, ctx } = setup();
    const firstVoice = nodes.length;
    for (let i = 0; i < 100; i++) score.cue('foot', i % 2 ? -0.4 : 0.4);
    assert.equal(score.active.size, 48);
    const transient = nodes.slice(firstVoice);
    assert.equal(transient.filter(n => n.startAt !== undefined).length, 48);
    assert.ok(transient.some(n => n.kind === 'filter') && transient.some(n => n.kind === 'stereo'));
    ctx.advance(1);
    assert.equal(score.active.size, 0);
    assert.ok(transient.every(n => n.disconnected));
    assert.ok(!score.effects.disconnected);
    score.cue('door');
    assert.ok(score.active.size > 0);
});

test('warnings pan relative to heading, sound once per windup, and rearm after recovery', () => {
    const { score, ctx } = setup();
    const sentinel = { tier: 'sentinel', x: 3, z: 0, chargePhase: 'windup' };
    const guardian = { tier: 'guardian', x: -2, z: 0, bellClock: 0.75 };
    const run = { depth: 1, enemies: [sentinel, guardian] };
    const calls = [], cue = score.cue.bind(score);
    score.cue = (name, pan) => { calls.push([name, pan]); cue(name, pan); };
    const update = yaw => { ctx.advance(0.125); score.update(run, { x: 0, z: 0 }, yaw); };
    score.start(1);
    update(0); update(0);
    assert.deepEqual(calls, [['sentinel', 1], ['guardian', -1]]);
    sentinel.chargePhase = 'rush'; guardian.bellClock = 0;
    update(0);
    sentinel.chargePhase = 'windup'; guardian.bellClock = 0.9;
    update(Math.PI);
    assert.deepEqual(calls.slice(2), [['sentinel', -1], ['guardian', 1]]);
});

test('gameplay and menu cues schedule finite effects even without stereo panning', () => {
    const { score, ctx, nodes } = setup();
    delete ctx.createStereoPanner;
    assert.ok(score.alerts.targets.includes(score.effects));
    for (const event of ['gate', 'talk', 'journal', 'level', 'purchase', 'rest', 'down', 'fall',
        'door', 'foot', 'land', 'sentinel', 'guardian', 'sweep', 'pulse', 'cinder']) {
        const start = nodes.length;
        score.cue(event, 0.8);
        assert.ok(score.active.size > 0, event);
        const bus = ['guardian', 'sentinel', 'cinder'].includes(event) ? score.alerts : score.effects;
        assert.ok(nodes.slice(start).some(node => node.targets.includes(bus)), event);
        for (const src of score.active) assert.ok(src.startAt >= ctx.currentTime && src.stopAt > src.startAt, event);
        ctx.advance(3);
        assert.equal(score.active.size, 0, event);
    }
});

test('entering play or pausing during a preview cancels its pending fade to silence', () => {
    for (const action of ['start', 'pause']) {
        const { score, ctx } = setup();
        const bed = score.bed.gain;
        // Reproduce the Preview mix control's automation on the shared bed.
        bed.setTargetAtTime(1, ctx.currentTime, 0.04);
        bed.setTargetAtTime(0, ctx.currentTime + 2.5, 0.15);
        ctx.advance(0.7);
        if (action === 'start') score.start(0);
        else score.pause();
        assert.equal(bed.events.some(e => e.time > ctx.currentTime), false, action);
        assert.equal(last(bed), action === 'start' ? 1 : 0);
    }
});

test('a warning blocked by the voice limit retries within the same windup once voices free up', () => {
    const { score, ctx } = setup();
    const guardian = { tier: 'guardian', x: 2, z: 0, bellClock: 0.9 };
    const run = { depth: 1, enemies: [guardian] }, player = { x: 0, z: 0 };
    score.start(1);
    for (let i = 0; i < 24; i++) score.cue('foot');
    assert.equal(score.active.size, 48);
    score.update(run, player, 0);
    ctx.advance(0.32);
    assert.equal(score.active.size, 0);
    guardian.bellClock -= 0.32;
    score.update(run, player, 0);
    assert.equal(score.active.size, 3, 'the three bell partials should now sound');
    ctx.advance(0.12);
    guardian.bellClock -= 0.12;
    score.update(run, player, 0);
    assert.equal(score.active.size, 3, 'a successful retry must not repeat');
});

test('pausing during a telegraph rearms one warning on resume, including a cached floor', () => {
    const { ctx, score } = setup();
    const run = { depth: 3, enemies: [{ tier: 'guardian', x: 1, z: 0, bellClock: 0.6 }] };
    const calls = [], cue = score.cue.bind(score);
    score.cue = name => { calls.push(name); cue(name); };
    const step = area => { ctx.advance(0.15); score.update(area, fountain, 0); };
    score.start(3);
    step(run); step(run);
    score.pause();
    step(run);
    assert.deepEqual(calls, ['guardian']);
    score.start(3);
    step(run); step(run);
    assert.deepEqual(calls, ['guardian', 'guardian']);
    step(village); step(run); step(run);
    assert.deepEqual(calls, ['guardian', 'guardian', 'guardian']);
});

test('changing areas fades old music and alerts while preserving the transition bell', () => {
    const { ctx, score } = setup();
    score.start(1);
    score.update({ depth: 1, enemies: [{ tier: 'sentinel', x: 3, z: 0, chargePhase: 'windup' }] }, fountain, 0);
    const old = [...score.active];
    assert.ok(old.some(source => source.stopAt > 4));
    ctx.advance(0.15);
    score.cue('gate');
    const bells = [...score.active].filter(source => !old.includes(source));
    score.update(village, fountain, 0);
    ctx.advance(0.1);
    assert.ok(old.every(source => source.disconnected));
    assert.ok(bells.length && bells.every(source => score.active.has(source)));
});

test('rapid pause and menu transitions never extend the lifetime of an outgoing voice', () => {
    const { ctx, score } = setup();
    score.start(0);
    score.sound(null, 790, 0.08, 0.14); // fixed lifetime independent of step variants
    const steps = [...score.active];
    ctx.advance(0.1);
    score.pause();
    ctx.advance(0.01);
    score.pause();
    ctx.advance(0.05);
    assert.ok(steps.every(source => source.disconnected));
});

test('stationary listener keeps wind modulation without rescheduling constant ambience', () => {
    const { ctx, score } = setup();
    score.start(0);
    score.update(village, fountain, 0);
    ctx.advance(0.2);
    score.update(village, fountain, 0);
    assert.equal(score.water.events.length, 1);
    assert.equal(score.rumble.events.length, 1);
    assert.equal(score.wind.events.length, 2);
});

test('area threats sound once per cast and the Sentinel never doubles its charge cue',()=>{
    const {ctx,score}=setup();
    const calls=[],cue=score.cue.bind(score);
    score.cue=(kind,pan)=>{ calls.push([kind,pan]);cue(kind,pan) };
    const run={depth:10,enemies:[{model:35,tier:'sentinel',chargePhase:'windup',x:2,z:0}]};
    const tick=()=>{ctx.advance(.125);score.update(run,{x:0,z:0},0)};
    score.start(10);
    const kinds=['Briars','Fault','Undertow','Pyre','Soulfire','Kiln','Embers','Refrain'];
    for(const kind of kinds){
        run.fire={kind,hint:['Embers','Refrain'].includes(kind)?undefined:kind,fromX:4,fromZ:0};
        tick();tick();
    }
    assert.deepEqual(calls,kinds.map(k=>[k,1]));
    assert.ok(score.active.size<=48);
    score.pause();ctx.advance(.25);
    assert.equal(score.active.size,0);
});

test('warning focus briefly lowers room sound and movement, preserving sliders and clearing on pause',()=>{
    const {ctx,score}=setup();
    score.start(1);
    score.cue('Fault');
    const levels=bus=>bus.gain.events.slice(-2).map(e=>e.value);
    assert.deepEqual(levels(score.background),[.46,1]);
    assert.deepEqual(levels(score.movement),[.34,1]);
    assert.ok(score.bed.targets.includes(score.background) && score.wet.targets.includes(score.background));
    assert.ok(score.alerts.targets.includes(score.effects));
    assert.deepEqual([score.music,score.ambient,score.effects].map(b=>last(b.gain)),[.5,.6,.7]);
    const initial=score.protectedUntil;
    ctx.advance(.23);
    score.cue('Kiln');
    assert.ok(score.protectedUntil>initial);
    assert.equal(score.background.gain.events.filter(e=>e.time>ctx.currentTime).length,1);
    score.pause();
    assert.equal(score.protectedUntil,0);
    assert.equal(last(score.movement.gain),1);
    assert.equal(score.background.gain.events.some(e=>e.time>ctx.currentTime),false);
    score.start(1);score.mix(true,.5,.6,0);
    score.cue('guardian');
    assert.equal(score.protectedUntil,0,'muted effects must leave music and ambience alone');
    score.mix(true,.5,.6,.7);score.focusWarnings=false;
    score.cue('sentinel');
    assert.equal(score.protectedUntil,0,'the unattenuated comparison leaves the bed alone');
});

test('an area warning waits for its whole rhythm to fit under the voice ceiling',()=>{
    const {ctx,score}=setup();
    const run={depth:1,enemies:[],fire:{kind:'Briars',hint:'Sweep',fromX:-3,fromZ:0}};
    score.start(1);
    for(let i=0;i<47;i++)score.sound(220,160,.012,.2);
    score.update(run,{x:0,z:0},0);
    assert.equal(score.groundWarning,null);
    assert.equal(score.protectedUntil,0);
    ctx.advance(.3);
    score.update(run,{x:0,z:0},0);
    assert.equal(score.groundWarning,run.fire);
    const alerts=[...score.active].filter(source=>score.voices.get(source).bus===score.alerts);
    assert.equal(alerts.length,6,'all three snaps need both layers');
    assert.ok(score.protectedUntil>ctx.currentTime);
});

test('Fissure and Volley pan once at launch and only repeat for nearby live pulses',()=>{
    for(const kind of ['Fissure','Volley']){
        const {ctx,score}=setup(),calls=[],cue=score.cue.bind(score);
        const run={depth:1,enemies:[],time:0,clearLine:()=>true};
        const p={x:0,z:0};
        const tick=()=>{ctx.advance(.125);score.update(run,p,0)};
        score.cue=(k,pan)=>{calls.push([k,pan]);cue(k,pan)};
        score.start(1);
        const field=run.fire={kind,initial:true,next:1.15,fromX:8,fromZ:0,x:0,z:0,dx:0,dz:-1,radius:1.12,length:7,pulses:3};
        tick();tick();
        assert.deepEqual(calls,[[kind,1]]);
        p.x=1.9;field.initial=false;field.next=2;field.pulses=2;
        run.time=1.36;tick();assert.equal(calls.length,1);
        run.time=1.5;tick();tick();
        const sound=kind==='Fissure'?'stoneTick':'arrowTick';
        assert.deepEqual(calls.at(-1),[sound,-1]);
        assert.equal(calls.length,2);
        field.pulses=1;field.next=2.85;run.time=2.55;
        p.x=6;tick();assert.equal(calls.length,2);
        p.x=-1.7;run.clearLine=()=>false;tick();assert.equal(calls.length,2);
        run.clearLine=()=>true;tick();tick();
        assert.equal(calls.length,3);assert.deepEqual(calls.at(-1),[sound,1]);
        run.fire=null;tick();assert.equal(calls.length,3);
        score.pause();ctx.advance(1);assert.equal(score.active.size,0);
    }
});

test('Embers launch at the caster, then crackle at the live circle only within reach of its next pulse',()=>{
    const {ctx,score}=setup(),calls=[],cue=score.cue.bind(score);
    const p={x:0,z:0},run={depth:2,enemies:[],time:0,clearLine:()=>true};
    const field=run.fire={kind:'Embers',initial:true,next:1.15,fromX:-10,fromZ:0,x:0,z:0,radius:1.65,pulses:3};
    const tick=()=>{ctx.advance(.125);score.update(run,p,0)};
    score.cue=(k,pan)=>{calls.push([k,pan]);cue(k,pan)};
    score.start(2);
    tick();tick();
    assert.deepEqual(calls,[['Embers',-1]]);
    field.initial=false;field.next=2;field.pulses=2;
    run.time=1.43;tick();assert.equal(calls.length,1);
    p.x=-3.3;p.z=-3.3;run.time=1.48;tick();assert.equal(calls.length,1,'round radius, even diagonally');
    p.x=-3;p.z=0;run.clearLine=()=>false;run.time=1.6;tick();assert.equal(calls.length,1);
    run.clearLine=()=>true;run.time=1.72;tick();
    assert.deepEqual(calls.at(-1),['emberTick',1],'circle is right, caster is left');
    const sparks=[...score.active].filter(s=>score.voices.get(s).bus===score.alerts);
    assert.equal(sparks.length,2);
    assert.equal(sparks[0].kind,'noise');
    assert.ok(sparks[0].startAt>ctx.currentTime+.03,'keep the hook onset clear');
    assert.ok(sparks[0].stopAt<sparks[1].startAt);
    assert.ok(sparks[1].stopAt<ctx.currentTime+.17);
    assert.ok(Math.abs(score.protectedUntil-ctx.currentTime-.24)<1e-6);
    tick();assert.equal(calls.length,2);
    score.pause();ctx.advance(.4);
    field.pulses=1;field.next=2.85;run.time=2.34;p.x=2;
    score.start(2);tick();tick();
    assert.equal(calls.length,3);assert.deepEqual(calls.at(-1),['emberTick',-1],'no second launch after pause');
    field.next=3.7;run.time=3.3;run.fire=null;tick();assert.equal(calls.length,3,'chime cancels pending pulse');
    score.pause();ctx.advance(.4);assert.equal(score.active.size,0);
});

test('the two Ember sparks fit together under the voice limit or wait for a free pair',()=>{
    const {ctx,score}=setup();
    const field={kind:'Embers',initial:false,next:2,pulses:1,radius:1.65,x:2,z:0};
    const run={depth:2,time:1.49,enemies:[],fire:field,clearLine:()=>true};
    score.start(2);
    for(let i=0;i<47;i++)score.sound(220,160,.012,.16);
    score.update(run,{x:0,z:0},0);
    assert.equal(score.pulseDue,null);assert.equal(score.protectedUntil,0);
    ctx.advance(.2);run.time=1.69;score.update(run,{x:0,z:0},0);
    assert.equal(score.pulseDue,2);
    assert.equal([...score.active].filter(s=>score.voices.get(s).bus===score.alerts).length,2);
});

test('flask and thread recordings share one file, alternate independently and release under an alert',async t=>{
    const {ctx,score,nodes}=setup();
    const recorded={duration:2.88};
    let requests=0;
    t.mock.method(global,'fetch',async url=>{
        assert.equal(url,'assets/provisions.wav');
        requests++;
        return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)};
    });
    ctx.decodeAudioData=async()=>recorded;
    score.start(3);
    score.mix(true,.5,.6,0);
    score.prepareProvisions();
    score.cue('flask');
    assert.equal(score.active.size,0);
    assert.equal(requests,0);
    score.mix(true,.5,.6,.7);
    score.prepareProvisions();
    score.prepareProvisions();
    await score.loadingSupplies;
    assert.equal(score.provisions,recorded);
    assert.equal(requests,1);
    for(const name of ['flask','thread','thread','flask','flask'])score.cue(name);
    const clips=nodes.filter(n=>n.buffer===recorded);
    assert.deepEqual(clips.map(n=>n.offset),[0,1.44,2.16,.72,0]);
    assert.equal(score.active.size,5);
    assert.ok(clips.every(n=>n.targets[0].targets.includes(score.movement)));
    score.protectWarning(.38);
    assert.ok(score.protectedUntil>.37);
    score.pause();
    ctx.advance(.12);
    assert.ok(clips.every(n=>n.disconnected));
    assert.equal(score.active.size,0);
});

test('a missing recording falls back immediately without a delayed effect or blocking later playback',async t=>{
    const {score,ctx}=setup();
    const sound={duration:2.88};
    ctx.decodeAudioData=async()=>sound;
    let attempts=0;
    t.mock.method(global,'fetch',async()=>({ok:++attempts>1,arrayBuffer:async()=>new ArrayBuffer(1)}));
    score.cue('thread');
    assert.equal(score.active.size,1);
    await score.loadingSupplies;
    ctx.advance(.6);
    assert.equal(score.active.size,0);
    score.prepareProvisions();
    await score.loadingSupplies;
    assert.equal(score.provisions,sound);
    assert.equal(score.active.size,0);
    assert.equal(attempts,2);
});

test('the four source cuts have headroom, matching energy and clean end samples',()=>{
    const wave=require('node:fs').readFileSync(require.resolve('../assets/provisions.wav'));
    assert.equal(wave.toString('ascii',0,4),'RIFF');
    assert.equal(wave.readUInt16LE(20),1);
    assert.equal(wave.readUInt16LE(22),1);
    assert.equal(wave.readUInt32LE(24),24000);
    assert.equal(wave.readUInt16LE(34),16);
    const duration=.72*24000;
    assert.equal(wave.length,44+2*4*duration);
    for(let i=0;i<4;i++){
        const start=44+2*i*duration;
        let peak=0,power=0;
        for(let j=0;j<duration;j++){
            const y=wave.readInt16LE(start+2*j)/32768;
            peak=Math.max(peak,Math.abs(y));
            power+=y*y;
        }
        assert.ok(peak<.97&&peak>.3);
        assert.ok(Math.abs(Math.sqrt(power/duration)-.108)<.005);
        assert.equal(wave.readInt16LE(start),0);
        assert.equal(wave.readInt16LE(start+2*(duration-1)),0);
    }
});
