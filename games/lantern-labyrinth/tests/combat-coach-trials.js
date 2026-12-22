// Run directly with node tests/combat-coach-trials.js. The coach observes the
// same 100 floor-one seeds in each cohort. A cast on a disposable snapshot
// checks the promised result without changing the pilot, route or random stream.
const assert = require('node:assert/strict');
const Floor = require('../campaign-floor');
const Pilot = require('../dungeon-pilot');
const {playerProfile} = require('../campaign-pilot');
const Maze = require('../maze');
const {Run} = require('../combat');
const Arts = require('../arts');
const Coach = require('../combat-coach');

function verify(run, p, yaw, label) {
    // Arts perform reads geometry but only mutates these collections and
    // combatant stats. Keep the original run's doors, RNG and events untouched.
    const copy = Object.assign(Object.create(Run.prototype),run,structuredClone({
        enemies:run.enemies, fire:run.fire, gate:run.gate, events:[]
    }));
    const magic = label.includes('Chime');
    assert.ok(Arts.perform(copy,magic ? 'pulse' : 'sweep',p,yaw),label);
    const hits = copy.events.filter(e => e.type === 'hit');
    if (label.includes('reflect')) {
        assert.ok(!copy.fire && copy.events.some(e => e.type === 'dispel' && e.id === run.fire.id));
        assert.ok(hits.some(e => e.id === run.fire.id && e.amount > 0));
        return 'reflect';
    }
    if (magic) {
        assert.ok(copy.enemies.filter((e,i) => e.stagger >= 1 && !run.enemies[i].stagger).length >= 2);
        return 'stun';
    }
    if (label.includes('finish')) {
        assert.ok(copy.events.some(e => e.type === 'kill'));
        return 'finish';
    }
    assert.ok(hits.length >= 2);
    return 'group';
}
function measure(policy) {
    const result = {policy,plays:100,clears:0,taught:0,verified:0,held250ms:0,reflect:0,stun:0,group:0,finish:0};
    let frames = 0, showing = 0;
    for (let i = 0; i < 100; i++) {
        const seed = Pilot.seed(1,i), map = Floor.create(seed,1), run = new Run(map,1);
        const p = {x:map.start[0]*3.2, z:map.start[1]*3.2, y:0};
        const coach = Coach.create();
        const pilot = policy === 'population' ?
            Pilot.create(run,'ranger',{profile:playerProfile(i),random:Maze.random('play/'+i)}) :
            Pilot.create(run,policy);
        let previous = '', duration = 0, taught = false;
        while (!pilot.stats.done) {
            const {yaw} = pilot.tick(p,1/30);
            run.drainEvents();
            const urgent = Coach.cue(run,p,yaw);
            const label = coach.update(run,p,yaw);
            frames++;
            if (label === urgent) {
                previous = '';
                continue;
            }
            // Never displace an unrelated immediate threat.
            assert.ok(!urgent || label.startsWith(urgent));
            showing++;
            if (previous !== label) {
                result[verify(run,p,yaw,label)]++;
                result.verified++;
                if (!taught) result.taught++;
                taught = true;
                previous = label;
                duration = 0;
            }
            // Track how often at least a quarter-second is available before the
            // AI acts or the opportunity expires. This is not a human UX test.
            if (++duration === 9) {
                verify(run,p,yaw,label);
                result.held250ms++;
            }
            assert.ok(duration <= 38, 'a teaching window lasted longer than 1.25 s');
        }
        result.clears += pilot.stats.clear;
    }
    result.timePercent = +(100*showing/frames).toFixed(4);
    return result;
}
if (require.main === module) console.table(['spam','ranger','population'].map(measure));
