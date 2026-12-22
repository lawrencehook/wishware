const test=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const CELL=3.2;

test('Pond Pip is visible beside the first open doorway on the Glass Kite',()=>{
    for(let i=0;i<100;i++){
        const run=new Run(Floor.create(Pilot.seed(6,i),6),6);
        const [pip,...others]=run.enemies.filter(e=>e.model===6);
        assert.ok(pip&&!others.length&&pip.rank===1);
        assert.ok(!pip.partner&&!run.enemies.some(e=>e.partner===pip.id));
        const index=run.entryRoute.findIndex(a=>run.maze.grid.blocked.has(a.join(',')));
        const [x,z]=run.entryRoute[index], [a,b]=run.entryRoute[index+1];
        const door={x:x*CELL,z:z*CELL};
        const landing={x:run.maze.start[0]*CELL,z:run.maze.start[1]*CELL};
        assert.ok(!run.clearLine(landing,pip));
        assert.ok(run.canStand(pip.x,pip.z,pip.radius)&&!run.protectedCell(pip.patrol));
        assert.ok(run.enemies.every(e=>e===pip||Math.hypot(e.x-pip.x,e.z-pip.z)>2.5));
        assert.ok(run.chests.every(c=>Math.hypot(c.x-pip.x,c.z-pip.z)>3));
        assert.ok(Math.hypot(pip.x-door.x,pip.z-door.z)>6);
        assert.ok(run.clearLine({x:a*CELL,z:b*CELL},pip));
        run.maze.grid.blocked.delete(x+','+z);
        assert.ok(run.clearLine(door,pip));
    }
});
