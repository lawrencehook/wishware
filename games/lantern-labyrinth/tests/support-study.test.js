const test=require('node:test');
const assert=require('node:assert/strict');
const {arena,setup,trial}=require('../design/support-study');

test('the support pair comes from a 100-seed rank I Mob Study trio',()=>{
    const sample=arena();
    assert.deepEqual(sample.trio,['Pond Pip','Tin Pilgrim','Sentinel']);
    assert.equal(sample.games,100);
    assert.ok(sample.hp>=0&&sample.hp<=100&&sample.pressure>0);
});

test('both chamber tests preserve resident tiers, budgets, closed doors and walkable retreat routes',()=>{
    for(const depth of [2,4]){
        const resident=setup(depth,0,'residents');
        const budget=r=>r.enemies.map(e=>[e.id,e.tier,e.maxHealth,e.damage,e.speed]);
        for(const mode of ['pair','flank']){
            const {run,route}=setup(depth,0,mode);
            assert.ok(run.maze.concept&&!run.maze.warehouse);
            assert.notEqual(run.maze,resident.run.maze);
            assert.deepEqual(run.maze.doors,resident.run.maze.doors);
            assert.deepEqual(budget(run),budget(resident.run));
            const [guard,pip]=run.enemies;
            assert.deepEqual([guard.model,pip.model],[35,6]);
            assert.equal(guard.partner,pip.id);
            assert.equal(pip.partner,guard.id);
            assert.ok(run.clearLine(guard,pip)&&!guard.ward&&!pip.ward);
            // Retrace the complete approach with the pilot's dodge clearance.
            for(let i=route.length-1;i>0;i--){
                const [x,z]=route[i],[u,v]=route[i-1];
                const steps=Math.ceil(Math.hypot(u-x,v-z)*3.2/.08);
                for(let j=0;j<=steps;j++){
                    assert.ok(run.canStand((x+(u-x)*j/steps)*3.2,(z+(v-z)*j/steps)*3.2,.37));
                }
            }
        }
    }
});

test('matched withdrawals replay the same warnings without mutating the normal attempt',()=>{
    for(const depth of [2,4]){
        const row=trial(depth,0,'flank');
        assert.ok(row.warning&&!row.timeout);
        const escape=trial(depth,0,'flank','opening');
        assert.ok(escape.path&&escape.moved);
        assert.equal(!!trial(depth,0,'flank','note'),row.note);
        assert.deepEqual(trial(depth,0,'flank'),row);
    }
    assert.throws(()=>setup(1,0,'residents'),RangeError);
    assert.throws(()=>setup(2,200,'pair'),RangeError);
});
