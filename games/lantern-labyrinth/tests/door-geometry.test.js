'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Maze=require('../maze');
const {create}=require('../campaign-floor');
const {Run}=require('../combat');
const CELL=3.2;
function local({x,z,axis},u,v){
    return {x:x*CELL+(axis==='x'?u:v),z:z*CELL+(axis==='x'?v:u),y:1.36};
}
test('all nine early doors close the gallery wall to wall. The leaf stops arrows at its actual surface',()=>{
    let checked=0;
    for(let floor=1;floor<=5;floor++){
        const maze=create('sills',floor);
        const run=new Run(maze,floor);
        const {grid,doors}=maze,room=grid.contours;
        for(const d of doors){
            checked++;
            const key=d.x+','+d.z;
            const at=(u,v=0)=>local(d,u,v);
            const stand=(u,v=0,r=.32)=>run.canStand(at(u,v).x,at(u,v).z,r);
            assert.ok(grid.blocked.has(key));
            for(let i=0;i<100;i++){
                const v=-1.31+i*2.62/99;
                const [a,b]=[at(-2.2,v),at(2.2,v)];
                const hit=Maze.contourHit(grid,a,b,CELL);
                assert.ok(Math.abs(hit-(2.2-.085)/4.4)<1e-10,'door surface '+JSON.stringify(d)+' at '+v);
                assert.ok(!run.clearLine(a,b));
                assert.ok(!stand(0,v,.01));
            }
            for(const flip of [-1,1]){
                assert.ok(!stand(flip*.395));
                assert.ok(stand(flip*.416));
                for(let i=0;i<100;i++){
                    // Across the former gap from latch or hinge to the near wall.
                    const v=flip*(1.32+i*.012);
                    assert.equal(stand(0,v,.001),false);
                    assert.equal(run.clearLine(at(-1,v),at(1,v)),false);
                    assert.ok(!run.clearLine(at(1,v),at(-1,v)));
                }
            }
            grid.blocked.delete(key);
            for(let i=0;i<100;i++){
                const u=-2.1+i*4.2/99;
                assert.ok(stand(u,0,.785));
                assert.ok(stand(u,.99,.32)&&stand(u,-.99,.32));
            }
            assert.ok(run.clearLine(at(-2.3),at(2.3)));
            assert.equal(Maze.contourHit(grid,at(2.3),at(-2.3),CELL),Infinity);
            assert.equal(grid.contours,room);
            const other=create('other',floor);
            assert.ok(other.grid.blocked.has(key));
            assert.equal(other.grid.contours,room);
        }
    }
    assert.equal(checked,9);
});

test('softened jambs preserve every step in the steering graph and keep valid closed loops',()=>{
    for(let floor=1;floor<=5;floor++){
        const {size,grid}=create('steps',floor);
        grid.blocked.clear();
        for(const loop of grid.contours)for(let j=0;j<loop.length;j++){
            const a=loop[j],b=loop[(j+1)%loop.length];
            assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>1e-8);
        }
        for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){
            if(grid[z][x])continue;
            assert.ok(Maze.canStand(grid,x,z,1,.245));
            for(const [dx,dz] of [[1,0],[0,1]]){
                const a=z*size+x,b=a+dz*size+dx;
                if(grid[z+dz][x+dx]||grid.cuts.has(a*size*size+b))continue;
                for(let i=0;i<9;i++)
                    assert.ok(Maze.canStand(grid,x+dx*i/8,z+dz*i/8,1,.245),[floor,x,z,i]);
            }
        }
    }
});
