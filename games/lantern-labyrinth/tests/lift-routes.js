// node tests/lift-routes.js
// Can a fresh Ranger reach the old hoist from its side chest? We send the
// pilot directly there. This measures access, not whether people notice it.
const assert=require('node:assert/strict');
const T=require('../../../libs/three-0.128.0/three.min.js');
const Floor=require('../campaign-floor');
const Maze=require('../maze');
const Pilot=require('../dungeon-pilot');
const {Run}=require('../combat');
const Lift=require('../miners-lift');

const targets=[null,[28,21],[19,38],[48,45]];
const CELL=3.2,Hz=30;
const point=([x,z])=>({x:x*CELL,z:z*CELL,y:0});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

function trial(depth,index){
    const map=Floor.create(Pilot.seed(depth,index),depth);
    const run=new Run(map,depth),world=new T.Group(),lift=Lift.build(T,world,run,true);
    const p=point(map.start),goal=targets[depth],deck=world.children[0].position;
    const chest=run.chests.find(c=>dist(c,point(goal))<.01);
    assert.ok(chest,'Missing side chest on '+map.seed);
    const route=Maze.smoothRoute(map.grid,Maze.route(map.grid,map.start,goal));
    let pilot=Pilot.create(run,'ranger',{route});
    let pickup=0;
    for(let tick=1;tick<=120*Hz;tick++){
        pilot.tick(p,1/Hz);
        run.drainEvents();
        if(run.health<=0)return {status:pickup?'lostOnApproach':'lostBeforeChest'};
        if(!pickup){
            if(dist(p,chest)>=2.4||!run.clearLine(p,chest)||
                chest.guards.some(id=>run.enemies.some(e=>e.id===id&&e.health>0)))continue;
            assert.ok(run.openChest(chest));
            if(chest.state!=='open')continue;
            pickup=tick;
            assert.ok(run.clearLine(p,deck),'Lift out of sight from claimed chest on '+map.seed);
            pilot=Pilot.create(run,'ranger',{route:[[p.x/CELL,p.z/CELL],[deck.x/CELL,deck.z/CELL]]});
        }else if(lift.prompt(p).startsWith('F · Read')){
            const before=[run.coins,run.health,run.seals,run.relic];
            assert.equal(lift.use(p).ride,false);
            assert.equal(lift.use(p).ride,true);
            assert.deepEqual([run.coins,run.health,run.seals,run.relic],before);
            return {status:'ready',seconds:(tick-pickup)/Hz};
        }
    }
    return {status:pickup?'timeoutOnApproach':'timeoutBeforeChest'};
}
for(const floor of [1,2,3]){
    const totals={floor,trials:100,ready:0,lostBeforeChest:0,lostOnApproach:0,timeoutBeforeChest:0,timeoutOnApproach:0};
    let seconds=0;
    for(let i=0;i<totals.trials;i++){
        const row=trial(floor,i);
        totals[row.status]++;
        seconds+=row.seconds||0;
    }
    assert.ok(totals.ready>0);
    console.log({...totals,meanSecondsFromChest:+(seconds/totals.ready).toFixed(2)});
}
