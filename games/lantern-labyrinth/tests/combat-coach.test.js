const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Maze = require('../maze.js');
const Combat = require('../combat.js');
const Patterns = require('../patterns.js');
const Coach = require('../combat-coach.js');
const Arts = require('../arts.js');
const Rules = require('../combat-rules.js');

function arena() {
    const run = new Combat.Run(Maze.generate(19, 'combat-coach'));
    run.maze.grid = Array.from({length:9}, () => Array(9).fill(0));
    run.enemies = [];
    return run;
}
const p = Object.freeze({x:12.8, z:12.8, y:0});

test('the browser module works without globals for the DOM or clocks', () => {
    const root = {DungeonCombat:Combat, DungeonPatterns:Patterns, Arts, CombatRules:Rules};
    vm.runInNewContext(fs.readFileSync(require.resolve('../combat-coach.js'),'utf8'), root);
    assert.equal(root.CombatCoach.create().update(null, p, 0), '');
    const run = arena();
    run.spawn('wanderer',[2,4]).signal = .95;
    assert.equal(root.CombatCoach.cue(run,p), '← Left · Stop lookout');
    run.time = 1;
    assert.equal(root.CombatCoach.cue(run,p), '');
});

test('a real charge has a camera-relative cue only in the committed path', () => {
    const run = arena(), sentinel = run.spawn('sentinel',[2,4]);
    sentinel.chargeCooldown = 0;
    run.update(.05,p);
    assert.equal(Coach.cue(run,p), '← Left · Sidestep');
    assert.equal(Coach.cue(run,p,Math.PI/2), '↑ Ahead · Sidestep');
    assert.equal(Coach.cue(run,p,-Math.PI/2), '↓ Behind · Sidestep');
    assert.equal(Coach.cue(run,{...p,z:14}), '');
    assert.equal(Coach.cue(run,{...p,x:16}), '', 'beyond rush reach');
    run.maze.grid[4][3] = 1;
    assert.equal(Coach.cue(run,p), '', 'solid cover');
    run.maze.grid[4][3] = 0;
    run.hurtEnemy(sentinel,1);
    assert.equal(Coach.cue(run,p), '', 'interrupted');
});

test('only the earliest overlapping attack wins and the display stays read-only', () => {
    const run = arena(), guard = run.spawn('guardian',[4,6]), hunter = run.spawn('hunter',[4,2]);
    hunter.attack = 0;
    run.openAttack(hunter,p,6.4);
    Object.assign(guard, {echoClock:.47, echoX:p.x, echoZ:p.z});
    const state = JSON.stringify(run);
    const node = {hidden:true, textContent:''}, coach = Coach.create(node);
    coach.update(run,p);
    assert.equal(node.textContent, '↓ Behind · Chime');
    assert.equal(node.hidden, false);
    assert.equal(JSON.stringify(run), state);
    run.actionWait = .35;
    assert.match(coach.update(run,p), /Step out/);
    run.hitGraceUntil = .5;
    assert.equal(coach.update(run,p), '↑ Ahead · Leave lane', 'skip a hit covered by grace');
    run.hitGraceUntil = 0;
    guard.echoX += 4;
    assert.equal(coach.update(run,p), '↑ Ahead · Leave lane');
    assert.equal(coach.update(run,{...p,x:14}), '');
    assert.equal(node.hidden, true);
    coach.update(run,p);
    coach.update(null,p);
    assert.equal(node.hidden, true);
    assert.equal(node.textContent,'');
});

test('the actual pattern tests preserve hollow centers, jump height and timing', () => {
    const run = arena(), e = run.spawn('wanderer',[4,2]);
    Patterns.configure(e,6,2);
    Patterns.start(e,Patterns.families[5],p,6.4,'ripple');
    e.tell.remaining = .7;
    const rim = {...p,x:15};
    assert.equal(Coach.cue(run,rim), '', 'too early to jump');
    e.tell.remaining = .45;
    assert.equal(Coach.cue(run,rim), '↑ Ahead · Jump');
    assert.equal(Coach.cue(run,p), '', 'safe center');
    assert.equal(Coach.cue(run,{...rim,y:.4}), '');
    e.tell.remaining = 0;
    assert.equal(Coach.cue(run,rim), '');
});

test('ground hazards respect pulse times, cooldowns and distinct counters', () => {
    const run = arena(), e = run.spawn('guardian',[4,2]);
    const f = run.fire = {...p, radius:3, id:e.id, kind:'Briars', initial:true, next:1.55};
    assert.equal(Coach.cue(run,p), '');
    run.time = 1.15;
    assert.equal(Coach.cue(run,p), '◎ Underfoot · Sweep');
    run.sweepWait = .7;
    assert.match(Coach.cue(run,p), /Jump/);
    assert.equal(Coach.cue(run,{...p,y:.65}), '');
    f.kind = 'Soulfire';
    assert.match(Coach.cue(run,p), /Chime$/);
    f.attached = true;
    run.pulseWait = 4;
    assert.match(Coach.cue(run,p), /cooling/);
    f.kind = 'Fault';
    assert.match(Coach.cue(run,p), /Take cover/);
    run.maze.grid[3][4] = 1;
    assert.equal(Coach.cue(run,p), '', 'fault needs a clear line to its source');
});

test('a lethal counter keeps its actual name, bearing, HP loss and counterplay after resolution', () => {
    const run = arena(), hunter = run.spawn('hunter',[4,6]), coach = Coach.create();
    hunter.attack = 0;
    run.openAttack(hunter,p,6.4);
    hunter.alert = 2;
    run.health = 3;
    run.answerStep(hunter,p,1);
    assert.equal(hunter.tell.label,'Second hook');
    const [event] = run.drainEvents();
    assert.deepEqual(event,{type:'damage', amount:3, x:hunter.x, z:hunter.z});
    coach.hit(run,event,p);
    assert.equal(coach.update(run,p), '');
    assert.match(coach.defeat(run), /Hunter’s hook throw hit from behind for 3 HP.*second throw/);
    assert.equal(coach.defeat(arena()), '');
    coach.update(null,p);
    assert.equal(coach.defeat(run), '');
});

test('death in a grounded spell after its owner dies is credited to the actual field', () => {
    const run = arena(), coach = Coach.create();
    run.health = 4;
    run.fire = {...p, id:123, radius:3, kind:'Soulfire', next:0, damage:20, pulses:1};
    run.burn(p);
    assert.equal(run.fire,null);
    coach.hit(run,run.drainEvents()[0],p);
    assert.match(coach.defeat(run), /^Soulfire hit for 4 HP.*Chime/);
    run.health = 80;
    assert.equal(coach.defeat(run), '');
});

test('a nonlethal hit or unexplained death never names a speculative attacker', () => {
    const run = arena(), coach = Coach.create();
    const hit = {type:'damage', amount:8, x:p.x, z:p.z};
    coach.hit(run,hit,p);
    assert.equal(coach.defeat(run),'');
    run.health = 0;
    coach.hit(run,hit,p);
    assert.equal(coach.defeat(run),'');
});

test('a group Sweep needs a sustained, visible pair inside the arc and disappears on a turn', () => {
    const run = arena(), coach = Coach.create();
    const left = run.spawn('hunter',[4,4]), right = run.spawn('hunter',[4,4]);
    Object.assign(left,{x:p.x - 1, z:p.z - 2, alert:2});
    Object.assign(right,{x:p.x + 1, z:p.z - 2, alert:2});
    run.pulseWait = 4;
    assert.equal(coach.update(run,p),'');
    run.time = .05;
    assert.equal(coach.update(run,p),'', 'a passing target should not flash');
    run.time = .16;
    assert.equal(coach.update(run,p),'Sweep hits 2+');
    assert.equal(coach.update(run,p,Math.PI),'');
    run.time = 30;
    assert.equal(coach.update(run,p),'', 'one lesson per floor even long after the cooldown');
    run.time += .5;
    assert.equal(coach.update(run,p),'');
    assert.ok(Arts.perform(run,'sweep',p,0));
    assert.equal(run.events.filter(e => e.type === 'hit').length,2);
});

test('an immediate warning preempts optional text and the Chime lesson needs two stunnable targets', () => {
    const run = arena(), coach = Coach.create();
    const hunter = run.spawn('hunter',[4,3]), guard = run.spawn('guardian',[4,5]);
    hunter.alert = guard.alert = 2;
    coach.update(run,p);
    run.time = .2;
    assert.equal(coach.update(run,p),'', 'guardians resist stun');
    run.spawn('wanderer',[5,4]).alert = 2;
    coach.update(run,p);
    run.time = .4;
    assert.equal(coach.update(run,p),'Chime stuns 2+');
    Object.assign(guard,{echoClock:.6,echoX:p.x,echoZ:p.z});
    assert.equal(coach.update(run,p),'↓ Behind · Chime');
    guard.echoClock = 0;
    assert.equal(coach.update(run,p),'');
    assert.ok(Arts.perform(run,'pulse',p,0));
    assert.equal(run.enemies.filter(e => e.stagger >= 1).length,2);
});

test('a finisher accounts for learned Riposte, actual damage and remaining recovery', () => {
    const run = arena(), coach = Coach.create();
    const e = run.spawn('hunter',[4,4]);
    Object.assign(e,{z:p.z - 2, alert:2, health:33});
    Object.assign(run,{talents:2 << 2, cooldown:.5});
    coach.update(run,p);
    run.time = .15;
    assert.equal(coach.update(run,p),'', 'base damage is insufficient');
    run.riposte = 1;
    run.actionWait = .2;
    coach.update(run,p);
    run.time += .15;
    assert.equal(coach.update(run,p),'');
    run.actionWait = 0;
    coach.update(run,p);
    run.time += .15;
    assert.equal(coach.update(run,p),'Sweep can finish it');
    Arts.perform(run,'sweep',p,0);
    assert.ok(e.health <= 0);
    assert.equal(coach.update(run,p),'');
});

test('only a live reachable source earns the reflection lesson and the urgent cue survives expiry', () => {
    const run = arena(), coach = Coach.create();
    const caster = run.spawn('hunter',[4,2]);
    run.fire = {...p, kind:'Volley', initial:true, radius:1, next:.85, id:caster.id, pulses:3, damage:10};
    run.maze.grid[3][4] = 1;
    coach.update(run,p);
    run.time = .14;
    assert.equal(coach.update(run,p),'◎ Underfoot · Chime', 'a wall blocks returning the damage');
    run.maze.grid[3][4] = 0;
    coach.update(run,p);
    run.time = .29;
    assert.equal(coach.update(run,p),'◎ Underfoot · Chime to reflect');
    run.time = 1.6;
    run.fire.next = run.time + .4;
    assert.equal(coach.update(run,p),'◎ Underfoot · Chime', 'the warning outlasts the lesson');
    caster.health = 0;
    const next = Coach.create();
    next.update(run,p);
    run.time += .15;
    assert.equal(next.update(run,p),'◎ Underfoot · Chime');
});

test('the den suggests an available interrupt only while the pup is still calling', () => {
    const floor = require('../campaign-floor'), pilot = require('../dungeon-pilot');
    const run = new Combat.Run(floor.create(pilot.seed(3,0),3),3);
    const site = run.encounterSite;
    run.enemies = run.enemies.filter(e => e.id === site.lead || e.id === site.guard);
    const player = {x:21*3.2, z:36.1*3.2, y:0}, coach = Coach.create();
    let label;
    for (let i=0; i<5; i++) {
        run.update(.05,player);
        label = coach.update(run,player,0);
    }
    assert.equal(label,'Chime stops the call');
    assert.ok(Arts.perform(run,'pulse',player,0));
    run.update(.05,player);
    assert.ok(site.ended && !site.triggered);
    assert.equal(coach.update(run,player,0),'');
});

test('crossing a lane keeps a quiet count of live strikes near the edge without an urgent dodge',()=>{
    for(const kind of ['Fissure','Volley']){
        const run=arena();
        const lane=run.fire={...p,kind,initial:true,next:.9,pulses:3,dx:0,dz:-1,length:7,radius:1.12};
        const clear={...p,x:p.x+1.6};
        assert.match(Coach.laneHint(run,p),/Leave lane or Chime · 3 strikes left/);
        run.pulseWait=1;
        assert.match(Coach.laneHint(run,p),/Leave lane · 3 strikes left/);
        assert.equal(Coach.cue(run,clear),'');
        assert.equal(Coach.laneHint(run,clear),kind+' · Stay clear · 3 strikes left');
        lane.initial=false;lane.pulses=1;
        assert.match(Coach.laneHint(run,clear),/Last strike/);
        assert.equal(Coach.laneHint(run,{...p,z:p.z+13}),'');
        assert.equal(Coach.laneHint(run,{...p,x:p.x+5}),'');
        run.clearLine=()=>false;
        assert.equal(Coach.laneHint(run,clear),'');
        run.fire=null;
        assert.equal(Coach.laneHint(run,p),'');
    }
});
