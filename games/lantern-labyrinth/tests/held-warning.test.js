const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');

test('reduced motion holds both fists up for the bell warning and lowers them on interruption',t=>{
    const game=openGame({town:true,query:'?opening=1&moment=guardian#playtest'});
    t.after(()=>game.window.close());
    const {api}=game,{combat,world}=api.state;
    const keeper=combat.enemies.find(e=>e.tier==='guardian');
    api.start();
    const rig=world.children.find(g=>g.userData.strikeTarget===keeper).userData;
    const angles=()=>rig.limbs.map(l=>l.arm.rotation.x);
    api.syncCombat();
    const before=angles();
    for(let i=0;i<120&&!keeper.bellClock;i++)combat.update(1/30,api.position);
    api.syncCombat();
    assert.ok(keeper.bellClock>0);
    assert.ok(angles().every(x=>x>2));
    const raised=angles();
    const h=rig.body.scale.y;
    for(let i=0;i<12;i++){
        combat.update(1/30,api.position);
        api.syncCombat();
        assert.deepEqual(angles(),raised);
        assert.equal(rig.body.scale.y,h);
    }
    combat.hurtEnemy(keeper,1,true);
    api.syncCombat();
    assert.equal(keeper.bellClock,0);
    assert.deepEqual(angles(),before);
    assert.equal(rig.body.scale.y,keeper.height);
    assert.deepEqual(game.errors,[]);
});

test('reduced motion changes a skinned pose just once per warning, including a cancelled cast',t=>{
    const game=openGame({town:true,opening:1});
    t.after(()=>game.window.close());
    const {holdWarning}=game.window.FieldModels;
    const calls=[],rig={step:(...args)=>calls.push(args)};
    for(const [model,word,pose] of [[5,'thread','cast'],[6,'tongue','tongue'],[6,'note','croak'],[37,'Refrain','cast']]){
        calls.length=0;rig.heldWarning=undefined;
        const enemy={id:2,model,x:0,z:0},run={};
        holdWarning(rig,enemy,run);
        if(model===37)run.fire={initial:true,kind:word,id:enemy.id};
        else enemy.tell={word,x:1,z:2};
        for(let i=0;i<30;i++)holdWarning(rig,enemy,run);
        assert.deepEqual(calls.map(a=>a[1]),['idle',pose]);
        if(pose==='cast')assert.equal(calls[1][3].word,word);
        if(pose==='tongue')assert.equal(calls[1][3],Math.sqrt(5));
        enemy.tell=null;run.fire=null;
        for(let i=0;i<30;i++)holdWarning(rig,enemy,run);
        assert.deepEqual(calls.map(a=>a[1]),['idle',pose,'idle']);
    }
});
