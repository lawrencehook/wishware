const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');

test('early encounter beacons and delivered wax share a bounded instance buffer',()=>{
    for(const [opening,label,count] of [[1,'The broken peal',2],[2,'The drowned lantern',1],[3,'The stolen thread',1]]){
        const game=openGame({opening});
        try{
            const {world,combat}=game.api.state;
            const fixture=world.getObjectByName(label),gems=world.getObjectByName('Signals and gathered wax');
            assert.ok(fixture.geometry.index.count/3<4200);
            assert.ok(fixture.geometry.attributes.position.array.every(Number.isFinite));
            assert.equal(gems.count,count);
            const first=gems.instanceColor.array[1],v=gems.instanceMatrix.version;
            game.api.syncCombat();
            assert.equal(gems.instanceMatrix.version,v);
            combat.encounterSite.triggered=true;
            const carrier=combat.enemies.find(e=>e.habitat?.role==='forager');
            carrier.habitat.carrying=true;
            game.api.syncCombat();
            assert.ok(gems.instanceColor.array[1]<first);
            assert.equal(gems.count,count+1);
            carrier.habitat.carrying=false;
            carrier.habitat.roost.deliveries=20;
            game.api.syncCombat();
            assert.equal(gems.count,count+3);
            let freed=0;
            for(const part of [fixture.geometry,fixture.material,gems.geometry,gems.material,gems])
                part.addEventListener('dispose',()=>freed++);
            game.api.createMaze(31,'signs-reset');
            assert.equal(freed,5);
        }finally{game.window.close()}
    }
});
