const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Run, ECHO_DELAY } = require('../combat');
const Floor = require('../campaign-floor');

function duel(tier) {
    const run = new Run(Floor.create('rowan-2', 2), 2);
    run.enemies = [];
    const foe = run.spawn(tier, run.maze.start);
    const [x, z] = run.entryRoute[3];
    const player = {x:x*3.2, z:z*3.2};
    assert.ok(run.clearLine(foe, player));
    const fire = (p=player) => run.answerArrow(foe, {originX:p.x, originZ:p.z}, false, false);
    return {run, foe, player, fire};
}

test('a hunter commits to its throw before sidestepping, and precision interrupts the throw', () => {
    for (const interrupt of [false, true]) {
        const {run, foe, player, fire} = duel('hunter');
        fire();
        assert.equal(foe.tell?.label, 'Hook throw');
        assert.ok(foe.sidestep);
        const {x,z} = foe;
        run.answerStep(foe, player, 0.4);
        assert.deepEqual([foe.x,foe.z], [x,z]);
        run.hurtEnemy(foe, 5, interrupt);
        run.answerStep(foe, player, 0.4);
        assert.equal(run.health===run.maxHealth, interrupt);
        assert.equal(foe.tell, null);
    }
});

test('the guardian sustains exactly one extra bell only while arrows keep coming from its circle', () => {
    for (const volley of [false, true]) {
        const {run, foe, player, fire} = duel('guardian');
        fire();
        fire();
        assert.equal(foe.echoClock, ECHO_DELAY);
        if (volley) fire();
        run.echo(foe, ECHO_DELAY, player);
        assert.equal(foe.echoClock, volley ? ECHO_DELAY : 0);
        if (!volley) continue;
        const hp = run.health;
        fire();
        run.time += ECHO_DELAY;
        run.echo(foe, ECHO_DELAY, {x:player.x+3, z:player.z});
        assert.equal(foe.echoClock, 0);
        assert.equal(run.health, hp);
    }
});

test('repeated body shots still damage a guardian during its echo',()=>{
    const {run,foe}=duel('guardian');
    const health=foe.health;
    for(let i=1;i<=4;i++){
        assert.ok(run.shoot({x:foe.x,y:foe.height*.5,z:foe.z+5},{x:0,y:0,z:-1}));
        const damage=run.arrows[0].damage;
        run.updateArrows(.24);
        run.cooldown=0;
        assert.equal(foe.health,health-i*damage);
        assert.ok(!foe.ward);
        run.time+=.75;
    }
    assert.ok(foe.echoClock>0);
});

test('trial deltas require complete batches and keep the two pilots separate',()=>{
    const {compare}=require('../dungeon-checkpoint');
    const rows=Array.from({length:100},(_,i)=>({depth:1,
        spam:{clear:1,untouched:Number(i<10),damage:15,beforeKill:0,timeout:false},
        ranger:{clear:1,untouched:1,damage:0,beforeKill:0,timeout:false}}));
    assert.throws(()=>compare(rows.slice(1),'spam'));
    assert.equal(compare(rows,'spam').damageChange,-.54);
    assert.equal(compare(rows,'ranger').flawlessChange,0);
});
