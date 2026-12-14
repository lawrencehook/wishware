const test=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');

test('Forward squads cover junctions with the original fourteen guards and clear approaches',()=>{
    for(let d=1;d<=5;d++){
        for(let i=0;i<100;i++){
            const map=Floor.create(Pilot.seed(d,i),d);
            const r=new Run(map,d);
            const guards=r.enemies.filter(e=>e.posted);
            assert.equal(guards.length,14);
            assert.ok(!guards.some(e=>e.ward));
            const occupied=new Set(guards.map(e=>e.patrol.join(',')));
            assert.equal(occupied.size,14);
            for(const pair of Object.values(r.forwardPosts())){
                const [a,b]=pair.map(([x,z])=>{
                    assert.ok(occupied.has(x+','+z));
                    assert.ok(!r.protectedCell([x,z]));
                    assert.ok(r.canStand(x*3.2,z*3.2,.55));
                    return {x:x*3.2,z:z*3.2};
                });
                assert.ok(r.clearLine(a,b));
                assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<=3*3.2);
            }
        }
    }
});
