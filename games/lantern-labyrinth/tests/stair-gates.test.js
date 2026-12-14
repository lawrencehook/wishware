const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press}=require('./harness');
const {Run}=require('../combat');
const Arts=require('../arts');
const Floor=require('../campaign-floor');
const {create}=require('../campaign-pilot');

for(const [floor,kind,key,rule] of [[2,'sweep','KeyV','melee'],[3,'pulse','KeyR','magic']]){
    test('floor '+floor+' requires '+kind+' at the stairs, even with two chests open',()=>{
        const run=new Run(Floor.create('knot',floor),floor);
        const g=run.gate;
        for(const c of run.chests)c.state='open';
        assert.equal(run.sealed,false);
        assert.equal(run.exitLocked,true);
        Arts.perform(run,kind,{x:g.x,z:g.z+10},0);
        Arts.tick(run,20);
        Arts.perform(run,kind==='sweep'?'pulse':'sweep',g,0);
        Arts.tick(run,20);
        assert.equal(run.exitLocked,true);
        run.clearLine=()=>false;
        Arts.perform(run,kind,g,0);
        assert.equal(run.exitLocked,true);
        Arts.tick(run,20);
        run.clearLine=()=>true;
        Arts.perform(run,kind,g,0);
        assert.equal(run.exitLocked,false);
        assert.equal(run.events.filter(e=>e.type==='unseal').length,1);
    });
    test('keyboard opens floor '+floor+' seal then permits descent',()=>{
        const game=openGame({opening:floor});
        try{
            game.api.start();
            const {combat}=game.api.state;
            assert.equal(game.api.state.depth,floor);
            combat.omitGuardian();
            const {x,z}=combat.gate;
            Object.assign(game.api.position,{x,z});
            press(game,'KeyF');
            assert.equal(game.api.state.depth,floor);
            press(game,'KeyF','keyup');
            press(game,key);game.api.syncCombat();
            assert.ok(combat.gate.open);
            press(game,'KeyF');
            assert.equal(game.api.state.depth,floor+1);
            assert.deepEqual(game.errors,[]);
        }finally{game.dom.window.close()}
    });
    test(rule+' restriction stops at physical gate without waiting for a timeout',()=>{
        const sim=create({seed:0,goal:4,rule,build:'population'});
        while(!sim.done)sim.step();
        assert.equal(sim.depth,floor);
        assert.match(sim.action,/^Blocked/);
        assert.equal(sim.totals[rule==='magic'?'pulses':'sweeps'],0);
    });
}

test('X alternates spread and a full single shot without bypassing recovery',()=>{
    const game=openGame({query:'?opening=3&kit=1&multi=1#playtest'});
    try{
        game.api.start();
        const run=game.api.state.combat;
        assert.equal(run.multishotLevel,1);
        game.api.shoot();game.api.animateBow(.5);
        assert.equal(run.arrows.length,3);
        assert.ok(run.arrows[0].damage<run.damage);
        press(game,'KeyX');
        game.api.shoot();game.api.animateBow(.5);
        assert.equal(run.arrows.length,3);
        run.cooldown=0;
        game.api.shoot();game.api.animateBow(.5);
        assert.equal(run.arrows.length,4);
        assert.equal(run.arrows[3].damage,run.damage);
        assert.equal(run.multishotLevel,1);
        press(game,'KeyX');
        assert.equal(run.singleShot,false);
    }finally{game.dom.window.close()}
});
