'use strict';

// NODE_PATH=../../tools/smoketest/node_modules node design/expeditions.js [seed] [rush|bow|mixed|adaptive|stealth] [floors]
// Compare routes with perfect map knowledge and precise steering, not human timing.
// The harness stubs display and audio. All actions use live game controls, frame
// updates and the actual collision/encounter systems. No position or stat edits.
const assert = require('node:assert/strict');
const {openGame, press} = require('../tests/harness.js');

function expedition(seed = 1, style = 'mixed', floors = 5) {
    assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff);
    assert.ok(['rush', 'bow', 'mixed', 'adaptive', 'stealth'].includes(style));
    assert.ok(Number.isInteger(floors) && floors >= 1 && floors <= 15);
    const stealth = style === 'stealth', adaptive = stealth || style === 'adaptive', trained = adaptive || style === 'mixed';
    // Rush ignores enemies. Bow holds position and targets torsos. Mixed adds
    // skills, head tracking and close abilities. Adaptive also escapes rings.
    // Stealth adds restraint, leaving unaware enemies alone except the guardian.
    const game = openGame({town:true}), {api, window} = game;
    let clock = 0, index = 0;
    window.performance.now = () => clock;
    window.crypto.getRandomValues = array => { array[0] = seed + index++; return array; };
    const rows = [], dt = 50;
    const dom = id => window.document.getElementById(id);
    const range = p => Math.hypot(p.x-api.position.x, p.z-api.position.z);
    function hold(code, active) {
        if (api.state.keys.has(code) !== active) press(game, code, active ? 'keydown' : 'keyup');
    }
    function tap(code) { press(game,code); press(game,code,'keyup'); }
    function aim(p, pitch=0) {
        api.setHeading(Math.atan2(api.position.x-p.x,api.position.z-p.z), pitch);
    }
    function tick() {
        clock += dt;
        game.tick(clock);
        assert.deepEqual(game.errors, []);
        assert.ok(['dead','playing'].includes(api.state.phase),api.state.phase);
    }
    function spend() {
        if (!trained || !window.Arts.points(api.state.combat)) return;
        tap('KeyP');
        // Spend at most one point per branch per stop, Archery before Magic.
        for (const index of [0,2]) {
            dom('paths').children[index].querySelector('button:not(:disabled)')?.click();
        }
        tap('KeyP');
    }
    // Scan short walkable lines. Prefer the first safe step beyond the
    // warning ring that also leaves space between the player and the caster.
    function escape(run, enemy) {
        const mark = enemy.echoClock > 0 ? [enemy.echoX,enemy.echoZ,window.DungeonCombat.BELL_RADIUS] :
            enemy.markClock > 0 ? [enemy.markX,enemy.markZ,window.DungeonCombat.MARK_RADIUS] :
            [enemy.x,enemy.z,window.DungeonCombat.BELL_RADIUS];
        const [x,z,r] = mark;
        if (Math.hypot(api.position.x-x,api.position.z-z)>r+0.16) return null;
        let best=null, score=-Infinity;
        for (let i=0;i<16;i++) {
            const a=i*Math.PI/8;
            for (let step=1;step<=15;step++) {
                const p={x:api.position.x+step*0.22*Math.sin(a),z:api.position.z+step*0.22*Math.cos(a)};
                if (!window.MazeWorld.canStand(run.maze.grid,p.x,p.z,3.2,0.32)) break;
                const safe=Math.hypot(p.x-x,p.z-z)>r+0.2;
                const value=(safe ? 100-step : Math.hypot(p.x-x,p.z-z)) + Math.hypot(p.x-enemy.x,p.z-enemy.z)*0.4;
                if (value>score) {best=p; score=value;}
                if (safe) break;
            }
        }
        return best;
    }
    try {
        dom('play').click();
        const gate = {x:22.4,z:9};
        hold('KeyW',true);
        while (range(gate)>0.115) {
            assert.ok(clock < 15000,'Missed village gate');
            aim(gate); tick();
        }
        hold('KeyW',false);
        tap('KeyF');
        dom('checkpointChoices').querySelector('button').click();
        for (let floor=1;floor<=floors;floor++) {
            const {combat:run,maze,depth} = api.state;
            assert.equal(depth,floor);
            spend();
            const path = run.entryRoute, start = clock, guardian = run.enemies.find(e=>e.tier==='guardian');
            const rooms = new Set(), fallen = new Set();
            const stats = {floor, seed:maze.seed, style, startHP:run.health, hits:0, shots:0, sweeps:0, chimes:0, doors:0};
            let fighting = 0, boss = 0;
            let cursor=1, aiming=0, dodge=null;
            const resume=[];
            stats.dodges=stats.echoDodges=0;
            while (api.state.phase === 'playing' && clock-start<120000) {
                const room=window.MazeWorld.roomAt(maze,api.position.x/3.2,api.position.z/3.2);
                if (room) rooms.add(room.kind);
                const label=dom('travel').textContent;
                if (/Open door/.test(label)) { tap('KeyF'); stats.doors++; }
                if (trained && /Drink once/.test(label)) tap('KeyF');
                const target = style!=='rush' && run.enemies.filter(e=>e.health>0 && range(e)<16 &&
                    (!stealth || e.alert || e === guardian) && run.clearLine(api.position,e))
                    .sort((a,b)=>range(a)-range(b))[0];
                if (/Descend/.test(label) && (!target || style==='rush')) break;
                const before=run.health, cooldown=run.cooldown;
                const enemies = [...run.enemies];
                const danger = adaptive && enemies.find(e=>e.health>0 && (e.echoClock>0 || e.markClock>0 || e.bellClock>0));
                if (dodge && range(dodge)<=0.115) dodge=null;
                if (!dodge && danger) {
                    dodge=escape(run,danger);
                    if (dodge) {
                        resume.push({x:api.position.x,z:api.position.z});
                        stats.dodges++;
                        if (danger.echoClock>0) stats.echoDodges++;
                    }
                }
                if (dodge) {
                    hold('KeyJ',false); aim(dodge); hold('KeyW',true); aiming=0;
                } else if (target && aiming<250) {
                    fighting += dt;
                    if (target === guardian) boss += dt;
                    aiming++;
                    hold('KeyW',false);
                    const d=range(target);
                    const y=target.height*(trained?0.85:0.55);
                    aim(target,Math.atan2(y-api.state.camera.position.y + 1.5*(d/32)**2,d));
                    const chime=trained && d<3.9 && !(run.pulseWait>0 || run.actionWait>0);
                    const sweep=trained && d<2.6 && !(run.sweepWait>0 || run.actionWait>0);
                    hold('KeyJ',!(chime || sweep));
                    if (chime) { tap('KeyR'); stats.chimes++; }
                    else if (sweep) { tap('KeyV'); stats.sweeps++; }
                } else {
                    hold('KeyJ',false);
                    if (danger) {
                        hold('KeyW',false);
                    } else if (resume.length) {
                        // Retrace only the evasion. No teleporting back onto the route.
                        const p=resume.at(-1);
                        if (range(p)<=0.115) {resume.pop(); continue;}
                        aim(p); hold('KeyW',true);
                    } else {
                        // If shots keep hitting cover, take a step to change the angle.
                        if (cursor>=path.length) break;
                        const [x,z]=path[cursor], p={x:x*3.2,z:z*3.2};
                        if (range(p)<=0.115) { cursor++; aiming=0; continue; }
                        aim(p); hold('KeyW',true);
                    }
                }
                tick();
                for (const e of enemies) if (e.health <= 0) fallen.add(e.id);
                if (run.cooldown>cooldown) stats.shots++;
                if (run.health<before) stats.hits++;
            }
            hold('KeyW',false); hold('KeyJ',false);
            const descended = /Descend/.test(dom('travel').textContent) && run.health>0;
            rows.push({...stats, kills:fallen.size,
                guardianHP:guardian.health>0 ? guardian.health : 0, hp:run.health,
                seconds:(clock-start)/1000, firingSeconds:fighting/1000, guardianSeconds:boss/1000, route:[...rooms].join(' > '),
                status:descended?'descended':run.health<=0?'defeated':/^Sealed/.test(dom('travel').textContent)?'sealed':'stuck'});
            if (!descended) break;
            tap('KeyF');
            assert.equal(api.state.depth,floor+1);
        }
        return rows;
    } finally {game.dom.window.close();}
}

if (require.main===module) {
    const rows=expedition(...process.argv.slice(2).map((arg,i)=>i===1?arg:Number(arg)));
    console.table(rows);
    if (rows.at(-1).status!=='descended') process.exitCode=1;
}
module.exports={expedition};
