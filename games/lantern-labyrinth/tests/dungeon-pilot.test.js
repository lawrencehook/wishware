const {test}=require('node:test');
const assert=require('node:assert/strict');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const {Run}=require('../combat');

test('opening guardian defeats arrow spam while the active pilot clears with matching damage events',()=>{
    for(const policy of ['spam','ranger']){
        const map=Floor.create(Pilot.seed(1,0),1),run=new Run(map,1);
        const agent=Pilot.create(run,policy),p={x:map.start[0]*3.2,z:map.start[1]*3.2,y:0};
        let damage=0;
        for(let n=0;n<3601&&!agent.stats.done;n++){
            const step=agent.tick(p,1/30);
            assert.ok(Number.isFinite(step.yaw+step.pitch)&&step.draw>=0&&step.draw<=1);
            for(const e of run.drainEvents())if(e.type==='damage')damage+=e.amount;
        }
        assert.equal(agent.stats.clear,Number(policy==='ranger'));
        assert.equal(run.sealed,policy==='spam');
        assert.equal(agent.stats.timeout,false);
        assert.equal(run.health===0,policy==='spam');
        assert.equal(agent.stats.damage,damage);
        assert.equal(agent.stats.beforeKill,0);
        assert.ok(agent.stats.kills>0&&agent.stats.shots>0);
    }
});

test('a shattered ward marks a fixed return lane and allows a sidestep',()=>{
    for(const evade of [true,false]){
        const run=new Run(Floor.create('rowan-1',1),1);
        run.hurtEnemy(run.enemies[0],100);
        run.enemies=[];
        const [x,z]=run.maze.start;
        const keeper=run.spawn('wanderer',[x,z]);
        const [u,v]=run.entryRoute[2];
        const p={x:u*3.2,z:v*3.2};
        const dx=p.x-keeper.x,dz=p.z-keeper.z,d=Math.hypot(dx,dz);
        keeper.ward=true;
        run.shoot({...p,y:.6},{x:-dx/d,y:0,z:-dz/d});
        run.updateArrows(.24);
        assert.ok(keeper.tell?.counter);
        assert.equal(keeper.health,keeper.maxHealth);
        const endpoint=[keeper.tell.x,keeper.tell.z];
        if(evade){p.x+=dz/d*1.2;p.z-=dx/d*1.2}
        run.update(.05,p);
        assert.deepEqual([keeper.tell.x,keeper.tell.z],endpoint);
        for(let i=0;i<14;i++)run.update(.05,p);
        assert.equal(run.health===run.maxHealth,evade);
    }
});
