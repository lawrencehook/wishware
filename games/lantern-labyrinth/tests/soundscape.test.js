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
            start(time) { this.startAt = time; },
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
    const kinds=['Briars','Fault','Undertow','Pyre','Soulfire','Kiln','Embers'];
    for(const kind of kinds){
        run.fire={kind,hint:kind==='Embers'?undefined:kind,fromX:4,fromZ:0};
        tick();tick();
    }
    assert.deepEqual(calls,kinds.map(k=>[k,1]));
    assert.ok(score.active.size<=48);
    score.pause();ctx.advance(.25);
    assert.equal(score.active.size,0);
});
