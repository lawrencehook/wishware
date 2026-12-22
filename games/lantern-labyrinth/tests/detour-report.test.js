const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const Floor=require('../campaign-floor'),Combat=require('../combat'),Pilot=require('../dungeon-pilot');
const {run,canDescend,limit,seeds}=require('../design/detour-report');

test('detour clearance needs a living ranger at the unlocked far stairs',()=>{
    const actor={maze:{start:[1,1],exit:[10,10]},health:1,exitLocked:false};
    const near={x:34.999,z:32};
    assert.equal(canDescend(actor,{x:3.2,z:3.2}),false);
    assert.equal(canDescend(actor,{x:35,z:32}),false);
    assert.equal(canDescend(actor,near),true);
    assert.equal(canDescend(actor,{x:32,z:32}),true);
    assert.equal(canDescend({...actor,health:0},near),false);
    assert.equal(canDescend({...actor,exitLocked:true},near),false);
});

test('two real loot interactions share one clock with the final leg and guarded chests also require an ambush',()=>{
    assert.equal(seeds,100);
    for(const target of ['nearest','guarded'])for(const noBoss of [false,true]){
        const result=run('ranger',0,{target,noBoss});
        const guarded=target==='guarded';
        assert.deepEqual(result.pickups.map(p=>p.index),guarded?[1,0]:[0,2]);
        assert.deepEqual(result.pickups.map(p=>p.reward),guarded?[48,32]:[32,32]);
        assert.equal(result.interactions,guarded?3:2);
        assert.equal(result.relic,guarded?'thorn':'ember');
        assert.ok(result.pickups[0].at<result.pickups[1].at&&result.pickups[1].at<result.ticks);
        assert.ok(result.ticks<=limit*30);
        assert.ok(result.hp>0&&result.exitDistance<3&&result.clear&&result.center);
        assert.ok(result.shots>0&&result.shots+result.sweeps+result.pulses<=result.ticks);
    }
});

test('bow-only attempts remain deterministic even if the pilot reaches a guarded chest while guards live',()=>{
    for(const [seed,target,noBoss] of [[0,'nearest',false],[85,'guarded',true]]){
        const result=run('spam',seed,{target,noBoss});
        assert.deepEqual(result,run('spam',seed,{target,noBoss}));
        assert.equal(result.sweeps+result.pulses,0);
        assert.ok(result.ticks<=limit*30);
        if(result.clear)assert.ok(result.hp>0&&result.exitDistance<3&&result.pickups.length===2);
        else assert.ok(result.hp===0||result.timeout);
    }
    assert.throws(()=>run('spam',200),RangeError);
    assert.throws(()=>run('spam',0,{target:'ghost'}),RangeError);
});

test('spectator keeps the renderer’s events and matches headless results across multiple ticks per frame',()=>{
    const context=vm.createContext({DungeonPilot:Pilot,MazeWorld:require('../maze')});
    const load=name=>vm.runInContext(fs.readFileSync(require.resolve('../'+name),'utf8'),context);
    load('detour-run');load('detour-results');
    assert.equal(context.detourResults.length,8);
    const keys=new Set();
    for(const row of context.detourResults){
        const {policy,target,noBoss}=row;
        keys.add([policy,target,noBoss].join('-'));
        assert.equal(row.seeds,100);
        assert.equal(row.timeout,row.timeouts);
        assert.ok(row.first>=row.both&&row.both>=row.clear&&row.clear>=row.center);
        assert.equal(row.clearSeconds===null,row.clear===0);
        const seed=row.win??row.loss;
        const expected=run(policy,seed,{target,noBoss});
        const map=Floor.create(Pilot.seed(1,seed),1),actor=new Combat.Run(map,1);
        if(noBoss)actor.omitGuardian();
        const agent=context.DetourRun.create(actor,policy,{target});
        const p={x:map.start[0]*3.2,y:0,z:map.start[1]*3.2};
        const s=agent.stats,legs=new Set();
        let damage=0,kills=0,treasure=0,progress=0;
        while(!s.done){
            legs.add(s.leg);
            const step=agent.tick(p,1/30);
            assert.ok(Number.isFinite(step.yaw+step.pitch+step.draw));
            assert.equal(step.done,s.done);
            assert.ok(s.progress>=progress&&s.progress<=1);
            progress=s.progress;
            if(s.ticks%9===0||s.done)for(const event of actor.drainEvents()){
                if(event.type==='damage')damage+=event.amount;
                if(event.type==='kill')kills++;
                if(event.type==='treasure')treasure++;
            }
        }
        assert.equal(actor.heritage,undefined);
        assert.equal(s.kills,kills);assert.equal(s.damage,damage);
        assert.equal(s.pickups.length,treasure);
        for(const key of Object.keys(agent.result))assert.equal(agent.result[key],expected[key],key);
        assert.equal(s.clear,expected.clear);
        assert.equal(s.timeout,expected.timeout);
        assert.equal(s.clear,row.win!==null);
        if(s.clear){
            assert.ok(canDescend(actor,p));
            assert.equal(s.progress,1);
            assert.ok(legs.has('exit')&&legs.has('first')&&legs.has('second'));
            assert.equal(legs.has('ambush'),target==='guarded');
        }
        const at=actor.time;
        assert.ok(agent.tick(p,1/30).done);
        assert.equal(actor.time,at);
    }
    assert.equal(keys.size,8);
});
