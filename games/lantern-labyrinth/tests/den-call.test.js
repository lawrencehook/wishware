const test=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const CELL=3.2;

function den(seed,depth=8){
    const run=new Run(Floor.create(Pilot.seed(depth,seed),depth),depth);
    const pack=run.enemies.filter(e=>e.pack);
    const target=pack.find(a=>pack.some(b=>a!==b&&Math.hypot(a.x-b.x,a.z-b.z)<=13&&run.clearLine(a,b)));
    assert.ok(target);
    const attacker={x:run.maze.start[0]*CELL,z:run.maze.start[1]*CELL};
    return {run,pack,target,attacker};
}

test('a fallen wick draws witnesses to the den without giving away the attacker',()=>{
    for(let seed=0;seed<100;seed++){
        const {run,pack,target,attacker}=den(seed);
        const near=pack.filter(e=>e!==target&&Math.hypot(e.x-target.x,e.z-target.z)<=13&&run.clearLine(e,target));
        run.hurtEnemy(target,target.health,true,attacker,'heavy');
        assert.equal(target.health,0);
        for(const ally of pack){
            if(!near.includes(ally)){
                assert.ok(!ally.search);
                continue;
            }
            assert.equal(ally.alert,0);
            assert.equal(ally.lastSeen,null);
            assert.deepEqual(ally.search.goal,target.patrol);
            assert.equal(ally.search.until,ally.listenUntil);
        }
        const alarms=run.drainEvents().filter(e=>e.type==='pack');
        assert.deepEqual(alarms,[{type:'pack',id:target.id,count:near.length}]);
    }
});

test('the den alarm only helps with a real sightline and expires with the search',()=>{
    for(let seed=0;seed<100;seed++){
        const {run,pack,target,attacker}=den(seed);
        run.hurtEnemy(target,target.health,true,attacker,'heavy');
        const ally=pack.find(e=>e.search);
        const sites=run.cells.map(([x,z])=>({x:x*CELL,z:z*CELL}));
        const distance=p=>Math.hypot(ally.x-p.x,ally.z-p.z);
        const see=p=>run.sense(ally,1/30,p,distance(p));
        const behind=sites.find(p=>distance(p)<13&&!run.clearLine(ally,p));
        const outside=sites.find(p=>distance(p)>13&&run.clearLine(ally,p));
        const across=sites.find(p=>distance(p)>ally.notice+CELL&&distance(p)<=13&&run.clearLine(ally,p));
        if(behind)assert.equal(see(behind),false);
        if(outside)assert.equal(see(outside),false);
        if(!across)continue;
        assert.ok(see(across));
        assert.ok(!ally.provoked);
        run.time=ally.listenUntil+.1;
        assert.equal(see(across),false);
        assert.equal(ally.alert,0);
    }
});

test('the older den sends witnesses and a nearby keeper to the fallen wick, even on a lethal first shot',()=>{
    for(let seed=0;seed<100;seed++){
        const {run,pack,target,attacker}=den(seed,14);
        const keeper=run.enemies.find(e=>e.tier==='guardian');
        const near=pack.filter(e=>e!==target && Math.hypot(e.x-target.x,e.z-target.z)<=13 && run.clearLine(target,e));
        run.hurtEnemy(target,target.health,true,attacker,'heavy');
        assert.deepEqual(run.drainEvents().filter(e=>e.type==='pack'),[{type:'pack',id:target.id,count:near.length}]);
        for(const e of near) {
            assert.equal(e.alert,0);
            assert.equal(e.listenUntil,e.search.until);
            assert.deepEqual(e.search.goal,target.patrol);
        }
        if (Math.hypot(keeper.x-target.x,keeper.z-target.z)<22) {
            assert.deepEqual(keeper.search.goal,target.patrol);
            assert.equal(keeper.alert,0);
        } else assert.ok(!keeper.search);
    }
});

