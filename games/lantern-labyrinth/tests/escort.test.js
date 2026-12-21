const test=require('node:test'),assert=require('node:assert/strict');
const Pilot=require('../dungeon-pilot'),Floor=require('../campaign-floor'),{Run}=require('../combat');

function arrival(seed){
    const r=new Run(Floor.create(Pilot.seed(12,seed),12),12);
    const keeper=r.enemies.find(e=>e.tier==='guardian'),moth=r.enemies.find(e=>e.guide);
    const [x,z]=r.maze.exit,[a,b]=r.entryRoute.at(-2),dx=a-x,dz=b-z;
    const door=r.maze.doors.find(d=>d.x===x+dx*6&&d.z===z+dz*6);
    const at=d=>({x:keeper.x+dx*d,z:keeper.z+dz*d,y:0});
    const open=()=>{door.open=true;r.maze.grid.blocked.delete(door.x+','+door.z)};
    return {r,keeper,moth,door,open,at};
}

test('the Eye keeps its native roster, a clear aisle and two distinct silhouettes',()=>{
    class Earlier extends Run {placeEscort(){}}
    const roster=r=>r.enemies.map(e=>[e.id,e.model,e.rank,e.tier,e.health,e.damage,e.speed,e.coins,e.notice]);
    for(let seed=0;seed<100;seed++){
        const {r,keeper,moth,door,open}=arrival(seed);
        assert.deepEqual(roster(r),roster(new Earlier(Floor.create(Pilot.seed(12,seed),12),12)),seed);
        assert.ok(moth?.caster&&!moth.pattern);
        assert.equal(keeper.partner,moth.id);
        assert.equal(moth.partner,keeper.id);
        const [x,z]=r.maze.exit,player={x:3.2*(door.x+Math.sign(door.x-x)),z:3.2*(door.z+Math.sign(door.z-z))};
        for(const actor of [moth,keeper]){
            assert.ok(r.canStand(actor.x,actor.z,1.39));
            assert.ok(r.enemies.every(e=>e===actor||Math.hypot(e.x-actor.x,e.z-actor.z)>=2.8));
            assert.ok(!r.clearLine(player,actor));
        }
        open();
        assert.ok(r.clearLine(player,keeper));
        assert.ok(r.clearLine(player,moth));
    }
});

function approach(method){
    const {r,moth,keeper,at,open}=arrival(0);
    r.enemies=[moth,keeper];
    r.spawnClock=Infinity;
    const dt=1/30;
    for(let i=0;i<40;i++)r.update(dt,at(15));
    open();
    r.update(dt,at(11));
    assert.equal(r.fire?.kind,'Fault');
    const hp=r.health;
    r.bowStyle='heavy';
    r.multishotLevel=1;
    r.singleShot=method!=='fan';
    let volley;
    for(let i=0;i<51;i++){
        const p=at(Math.max(9.65,11-(i+1)*.15));
        if(i===15&&method!=='wait'){
            const e=method==='keeper'?keeper:moth;
            const dx=e.x-p.x,dz=e.z-p.z,dy=e.height*.47-1.4,d=Math.hypot(dx,dy,dz);
            assert.ok(r.shoot({...p,y:1.4},{x:dx/d,y:dy/d,z:dz/d}));
            volley=r.arrows.slice();
        }
        r.update(dt,p);
        if(r.fire?.kind==='Fault')assert.ok(!moth.markClock,'the moth must not stack a second mark');
        assert.ok(Math.hypot(keeper.x-moth.x,keeper.z-moth.z)>2.4);
    }
    return {loss:hp-r.health,cut:volley?.some(a=>a.hitIds.has(keeper.id)),wing:volley?.some(a=>a.hitIds.has(moth.id))};
}

test('the keeper is an open shot, and a Fan cuts Fault even when aimed at its escort',()=>{
    const wait=approach('wait'),wrong=approach('moth'),direct=approach('keeper'),split=approach('fan');
    assert.ok(wait.loss>0&&wrong.loss===wait.loss&&wrong.wing&&!wrong.cut);
    assert.ok(!direct.loss&&direct.cut&&!direct.wing);
    assert.ok(!split.loss&&split.cut&&split.wing);
});

test('the moth watches a reported position, pursues a hit and stands down after the keeper falls',()=>{
    const {r,keeper,moth,at,open}=arrival(0);
    open();
    const player=at(12);
    r.investigate(moth,[Math.round(player.x/3.2),Math.round(player.z/3.2)]);
    assert.equal(r.holdShoulder(moth,player,false,12),true);
    r.hurtEnemy(moth,1,false,player);
    assert.ok(moth.provoked&&moth.alert);
    moth.stagger=0;
    assert.equal(r.holdShoulder(moth,player,false,12),false);
    assert.equal(r.holdShoulder(moth,player,true,20),false);
    assert.equal(r.holdShoulder(moth,player,true,.9),false);
    keeper.health=0;
    assert.equal(r.holdShoulder(moth,player,true,12),false);
});
