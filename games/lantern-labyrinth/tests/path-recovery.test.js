const test=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const CELL=3.2;

function corner(){
    // No-buy campaign 21, F26, third visit. A wound leaves the guardian
    // on open curved ground whose nearest grid center belongs to a wall.
    const map=Floor.create('archer-21-26-retry-2',26);
    const run=new Run(map,26);
    const guard=run.enemies.find(e=>e.tier==='guardian');
    run.enemies=[guard];
    run.spawnClock=999;
    for(const door of map.doors)door.open=true;
    map.grid.blocked.clear();
    guard.x=9.45*CELL;
    guard.z=23.12*CELL;
    guard.health=390;
    const stairs={x:map.exit[0]*CELL,y:0,z:map.exit[1]*CELL};
    assert.ok(run.canStand(guard.x,guard.z,guard.radius));
    assert.ok(!run.canStand(9*CELL,23*CELL,guard.radius));
    assert.ok(!run.clearLine(guard,stairs));
    return {run,guard,stairs};
}

test('a guardian rounds the wall at normal speed and sees the stairs again',()=>{
    const {run,guard,stairs}=corner(),post=guard.patrol.slice();
    let seen=false;
    for(let frame=0;frame<120;frame++){
        const {x,z}=guard;
        run.update(1/30,stairs);
        const dx=guard.x-x,dz=guard.z-z;
        assert.ok(Math.hypot(dx,dz)<=guard.speed/30+1e-9);
        for(let k=1;k<=8;k++)assert.ok(run.canStand(x+dx*k/8,z+dz*k/8,guard.radius));
        assert.ok(guard.path.length<10);
        seen ||= run.clearLine(guard,stairs);
    }
    assert.ok(seen);
    assert.deepEqual(guard.patrol,post);
});

test('when no nearby center is reachable the actor waits and can try again',()=>{
    const {run,guard,stairs}=corner();
    const {x,z}=guard,stand=run.canStand.bind(run);
    run.canStand=(a,b)=>a===x&&b===z;
    for(let frame=0;frame<90;frame++){
        run.update(1/30,stairs);
        assert.ok(guard.path.length<10);
        assert.equal(guard.x,x);
        assert.equal(guard.z,z);
    }
    run.canStand=stand;
    for(let frame=0;frame<60;frame++)run.update(1/30,stairs);
    assert.ok(Math.hypot(guard.x-x,guard.z-z)>1);
});

test('an impassable edge cannot send a guardian back and forth between centers',()=>{
    for(const stop of [4.3,4.7]){
        const {run,guard,stairs}=corner();
        guard.x=stairs.x;
        guard.z=stairs.z;
        const player={x:run.maze.start[0]*CELL,y:0,z:run.maze.start[1]*CELL};
        const stand=run.canStand.bind(run);
        run.canStand=(x,z,radius)=>x<stop*CELL&&stand(x,z,radius);
        let blocked=0;
        const rejoin=run.rejoinPath.bind(run);
        run.rejoinPath=e=>{blocked++;rejoin(e)};
        for(let frame=0;frame<240;frame++){
            const before=guard.x;
            run.update(1/30,player);
            assert.ok(guard.x>=before&&guard.x<stop*CELL);
            assert.ok(guard.path.length<10);
        }
        assert.ok(blocked>0&&blocked<=32);
        run.canStand=stand;
        for(let frame=0;frame<75;frame++)run.update(1/30,player);
        assert.ok(guard.x>stop*CELL);
    }
});
