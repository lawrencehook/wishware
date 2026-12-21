'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Run,TIERS}=require('../combat');
const {families}=require('../patterns');

test('all native tiers keep their stats and every form starts with the same combat fields',()=>{
    const r=new Run({warehouse:true},1),point=[1,1];
    const keys=Object.keys(r.spawn('wanderer',point));
    for(const [tier,stats] of Object.entries(TIERS)){
        const e=r.spawn(tier,point);
        for(const [key,value] of Object.entries(stats))assert.equal(e[key],value,tier+' '+key);
        assert.equal(e.health,e.maxHealth);
    }
    for(const family of families)for(let rank=1;rank<=5;rank++){
        const e=r.spawnStudy(family.model,rank,point);
        assert.deepEqual(Object.keys(e),keys);
        assert.equal(e.name,family.names[rank-1]);
        assert.ok(!e.tell&&!e.stagger&&!e.search&&!e.provoked);
    }
});

test('reserving slots does not start cooldowns or add inactive data to JSON',()=>{
    const r=new Run({warehouse:true},1),e=r.spawn('sentinel',[1,1]);
    const before=Object.keys(e),runKeys=Object.keys(r);
    for(const k of ['fire','gate','throwReady','actionWait','requests'])assert.equal(r[k],undefined);
    for(const k of ['tell','counterReady','listenUntil','caster','markClock'])assert.equal(e[k],undefined);
    assert.equal(Object.hasOwn(JSON.parse(JSON.stringify(e)),'counterReady'),false);
    e.attack=0;
    r.openAttack(e,{x:16,z:3.2},12.8);
    assert.equal(e.tell.label,'Stone burst');
    assert.ok(e.counterReady>r.time&&r.throwReady>r.time);
    assert.deepEqual(Object.keys(e),before);
    assert.deepEqual(Object.keys(r),runKeys);
});

test('reassigning a patrol clears stale partners without removing movement fields',()=>{
    const Floor=require('../campaign-floor'),Pilot=require('../dungeon-pilot');
    const keys=['patrol','x','z','heading','postHeading','posted','partner','watch','flank'];
    for(const depth of [3,6,10])for(let seed=0;seed<100;seed++){
        const r=new Run(Floor.create(Pilot.seed(depth,seed),depth),depth);
        for(const e of r.enemies){
            for(const key of keys)assert.ok(Object.hasOwn(e,key),e.name+' lost '+key);
            if(e.encounter==='spiral'||(depth===6&&e.model===6)){
                assert.equal(e.partner,undefined);
                assert.ok(!r.enemies.some(other=>other.partner===e.id));
            }
            if(e.loom&&e.partner){
                const mate=r.enemies.find(other=>other.id===e.partner);
                assert.ok(mate?.loom&&mate.partner===e.id);
            }
        }
    }
});
