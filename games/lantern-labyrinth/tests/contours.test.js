const {test}=require('node:test');
const assert=require('node:assert/strict');
const Maze=require('../maze');
const {Run}=require('../combat');
const cell=3.2;
const point=(x,z,y=.6)=>({x:x*cell,z:z*cell,y});

function chamber(){
    const grid=Array.from({length:8},()=>Array(8).fill(0));
    grid.blocked=new Set();
    grid.contours=[
        [[1,1],[6,1],[6,4],[4,6],[1,6]],
        // This sliver is narrower than either of the old sample intervals.
        [[3.01,1.8],[3.01,2.2],[3.012,2.2],[3.012,1.8]]
    ];
    const run=new Run({grid,seed:'thin',warehouse:true},1);
    return {grid,run};
}
test('smooth walls preserve walkable cell centers and routes through every campaign layout',()=>{
    const layouts=new Set();
    for(let depth=1;depth<=Maze.planCount;depth++)for(const seed of [Maze.openingSeed(depth),'alternate']){
        const {grid,layoutId}=Maze.dungeon(31,seed,depth);
        layouts.add(layoutId);
        assert.ok(grid.contours.length);
        grid.blocked.clear();
        for(let z=0;z<grid.length;z++)for(let x=0;x<grid.length;x++){
            const open=grid[z][x]===0;
            assert.equal(Maze.canStand(grid,x*cell,z*cell,cell,0),open);
            assert.equal(Maze.canStand(grid,x*cell,z*cell,cell,.768),open);
            if(!open)continue;
            for(const [dx,dz] of [[1,0],[0,1]])if(grid[z+dz][x+dx]===0){
                assert.equal(Maze.contourHit(grid,point(x,z),point(x+dx,z+dz),cell),Infinity);
                for(let i=1;i<10;i++){
                    const p=point(x+dx*i/10,z+dz*i/10);
                    assert.ok(Maze.canStand(grid,p.x,p.z,cell,.768));
                }
            }
        }
    }
    assert.equal(layouts.size,Maze.planCount);
});

test('circle clearance follows a slanted edge, including the closing seam and point queries',()=>{
    const {grid}=chamber();
    assert.ok(Maze.canStand(grid,5,4.8,1,.14));
    assert.ok(!Maze.canStand(grid,5,4.8,1,.15));
    assert.ok(!Maze.canStand(grid,5,5,1,0));
    assert.ok(!Maze.canStand(grid,5,5.1,1,0));
    assert.ok(!Maze.canStand(grid,1.1,3,1,.11));
    assert.ok(!Maze.canStand(grid,3.011,2,1,0));
    assert.ok(Maze.canStand(grid,3.02,2,1,0));
    assert.equal(Maze.contourHit(grid,point(2,3),point(0,3),cell),.5);
});

test('a thin pillar blocks sight and flying arrows at the first contact even across one long step',()=>{
    const {grid,run}=chamber(),from=point(2,2),to=point(5,2);
    assert.ok(Math.abs(Maze.contourHit(grid,from,to,cell)-1.01/3)<1e-10);
    assert.equal(run.clearLine(from,to),false);
    assert.equal(run.clearLine(to,from),false);
    const target=run.spawn('hunter',[4,2]);
    run.shoot(from,{x:1,y:0,z:0});
    run.updateArrows(.3);
    assert.equal(run.arrows.length,0);
    assert.equal(target.health,target.maxHealth);
    run.cooldown=0;
    run.shoot(point(2,2,6.1),{x:1,y:0,z:0});
    run.updateArrows(.3);
    assert.equal(run.arrows.length,1);
});

test('opening a door updates movement, sight and projectile collision without rebuilding contours',()=>{
    const {grid,run}=chamber(),from=point(2,3),to=point(5,3);
    grid.blocked.add('3,3');
    assert.equal(Maze.canStand(grid,3,3,1,0),false);
    assert.equal(Maze.canStand(grid,2.4,3,1,.11),false);
    assert.equal(run.clearLine(from,to),false);
    assert.ok(Math.abs(Maze.contourHit(grid,from,to,cell)-1/6)<1e-10);
    const enemy=run.spawn('hunter',[4,3]);
    run.shoot(from,{x:1,y:0,z:0});
    run.updateArrows(.3);
    assert.equal(enemy.health,enemy.maxHealth);
    grid.blocked.clear();
    assert.equal(Maze.canStand(grid,3,3,1,0),true);
    assert.equal(run.clearLine(from,to),true);
    run.cooldown=0;
    run.shoot(from,{x:1,y:0,z:0});
    run.updateArrows(.3);
    assert.ok(enemy.health<enemy.maxHealth);
});
