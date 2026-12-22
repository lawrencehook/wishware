const test=require('node:test');
const assert=require('node:assert/strict');
const {Run,MARK_DELAY}=require('../combat');
const Floor=require('../campaign-floor');
const Arts=require('../arts');

function ambush(){
    const run=new Run(Floor.create('rowan-1',1),1);
    const chest=run.chests.find(c=>c.guarded);
    const player={x:chest.x,z:chest.z+2.25,y:0};
    run.enemies=[];
    run.pastOpening=true;
    assert.ok(run.openChest(chest));
    return {run,chest,player,guard:run.enemies[0]};
}

test('the first chest guard covers the lid once and leaves both flanks open',()=>{
    for(const side of [-1,1]){
        const {run,chest,player,guard}=ambush();
        run.update(1/30,player);
        const f=run.fire;
        assert.equal(f.id,guard.id);
        assert.equal(f.kind,'Fissure');
        assert.equal(f.next,run.time+MARK_DELAY);
        assert.ok(run.inFire(player));
        // Wait half a second, then strafe 1.32 m at base speed.
        for(let frame=1;frame<=90;frame++){
            if(frame>=16&&frame<25)player.x+=side*run.speed/30;
            assert.ok(run.canStand(player.x,player.z,.32));
            run.update(1/30,player);
            if(run.fire){
                assert.equal(run.fire,f);
                assert.equal(guard.chargePhase,'idle');
                assert.ok(!guard.tell);
                assert.equal(f.x,chest.x);
                assert.equal(f.z,chest.z);
            }
        }
        assert.equal(run.fire,null);
        assert.equal(run.health,run.maxHealth);
    }
});

test('Chime can return the stored strikes to the visible scarab',()=>{
    const {run,player,guard}=ambush();
    run.update(1/30,player);
    const returned=run.fire.damage*run.fire.pulses;
    assert.ok(Arts.perform(run,'pulse',player,0));
    assert.equal(run.fire,null);
    assert.equal(guard.health,guard.maxHealth-returned);
});

test('an existing field keeps priority and a stagger cancels the fallback lunge',()=>{
    const {run,player,guard}=ambush();
    const other=run.fire={id:-1,kind:'Volley',next:1,pulses:3,x:player.x+14,z:player.z,
        dx:1,dz:0,radius:1.12,length:7,damage:12};
    run.update(1/30,player);
    assert.equal(run.fire,other);
    assert.equal(guard.chargePhase,'windup');
    run.hurtEnemy(guard,1,false,player);
    assert.equal(guard.chargePhase,'idle');
    run.fire=null;
    for(let i=0;i<30;i++)run.update(1/30,player);
    assert.equal(run.fire,null,'the opening action cannot restart after a stagger');
});

test('interrupting the guard before it acts prevents a delayed field',()=>{
    const {run,player,guard}=ambush();
    run.hurtEnemy(guard,1,false,player);
    for(let frame=0;frame<60;frame++){
        run.update(1/30,player);
        assert.ok(!run.fire);
    }
});

test('a released lane stays fixed through body hits and the death of its source',()=>{
    const {run,player,guard}=ambush();
    run.update(.05,player);
    const field=run.fire;
    for(let i=0;i<60;i++){
        if(i===4||i===33){
            run.hurtEnemy(guard,1,false,player);
            run.answerArrow(guard,{originX:player.x,originZ:player.z},false,false);
        }
        if(i===39)run.hurtEnemy(guard,guard.health,true,player);
        run.update(.05,player);
        if(run.fire){
            assert.equal(run.fire,field);
            assert.equal(guard.chargePhase,'idle');
            assert.ok(!guard.tell);
        }
    }
    assert.equal(run.fire,null);
    assert.equal(run.drainEvents().filter(e=>e.type==='damage').length,3);
});

test('a returning hero can pause the warning and resume into Chime',()=>{
    const {openGame,press}=require('./harness');
    const game=openGame({saved:{version:1,bowLevel:2,coins:37}});
    try{
        const {api,window}=game;
        api.start();
        const run=api.state.combat,chest=run.chests.find(c=>c.guarded);
        assert.equal(run.bowLevel,2);
        assert.equal(run.coins,37);
        run.enemies=[];
        run.pastOpening=true;
        Object.assign(api.position,{x:chest.x,z:chest.z+2.25});
        press(game,'KeyF');
        const now=window.performance.now()+100;
        game.tick(now);
        const {time,fire}=run;
        assert.equal(fire.kind,'Fissure');
        const hint=window.document.getElementById('step');
        assert.equal(hint.hidden,false);
        assert.equal(hint.textContent,'Seal cracked · Sling + fissure');
        assert.equal(window.document.getElementById('threatCue').textContent,'◎ Underfoot · Sidestep');
        // Only the current expedition retains live combat timers.
        let saved;
        const memory={getItem:()=>saved,setItem:(_,data)=>{saved=data}};
        assert.ok(window.DungeonProgress.write(memory,run));
        const hero=window.DungeonProgress.read(memory);
        assert.equal(hero.coins,37);
        const data=JSON.parse(saved);
        for(const key of ['fire','enemies','chests'])assert.ok(!(key in data));
        api.pause();
        game.tick(now+60000);
        assert.equal(run.time,time);
        assert.equal(fire.pulses,3);
        api.start();
        game.tick(now+60033);
        assert.equal(run.fire,fire);
        assert.ok(run.time>time&&run.time-time<=.051);
        assert.equal(run.health,run.maxHealth);
        press(game,'KeyR');
        assert.equal(run.fire,null);
        assert.deepEqual(game.errors,[]);
    }finally{game.dom.window.close()}
});
