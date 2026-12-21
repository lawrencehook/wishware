const test=require('node:test');
const assert=require('node:assert/strict');
const Fog=require('../map-fog');
const {openGame,press}=require('./harness');

// Flatten the curve for a nonzero winding check without a browser canvas.
class Outline {
    loops=[];
    commands=0;
    moveTo(x,y){this.loops.push(this.loop=[[x,y]])}
    lineTo(x,y){this.loop.push([x,y]);this.commands++}
    quadraticCurveTo(a,b,x,y){
        const [u,v]=this.loop.at(-1);
        for(let i=1;i<=12;i++){
            const t=i/12,s=1-t;
            this.loop.push([s*s*u+2*t*s*a+t*t*x,s*s*v+2*t*s*b+t*t*y]);
        }
        this.commands++;
        assert.ok(this.commands<=5000,'trace must terminate');
    }
    closePath(){this.loop.push(this.loop[0])}
    has(x,y){
        let winding=0;
        for(const loop of this.loops){
            for(let i=1;i<loop.length;i++){
                const [u,v]=loop[i-1],[a,b]=loop[i];
                if((v>y)!==(b>y)&&x<u+(a-u)*(y-v)/(b-v))winding+=b>v?1:-1;
            }
        }
        return winding!==0;
    }
}

test('all 512 local reveal patterns preserve the known cells, including a hidden island',()=>{
    for(let mask=0;mask<512;mask++){
        const cells=[];
        for(let i=0;i<9;i++)if(mask&(1<<i))cells.push([i%3,Math.floor(i/3)]);
        const path=Fog.trace(new Outline(),cells,3,20);
        for(let i=0;i<9;i++)assert.equal(path.has(20*(i%3)+10,20*Math.floor(i/3)+10),
            !!(mask&(1<<i)),'cell '+i+' mask '+mask);
    }
});

test('a long passage has continuous banks, including links around a diagonal turn',()=>{
    const cells=Array.from({length:63},(_,i)=>[i,4]);
    const path=Fog.trace(new Outline(),cells,65,20);
    assert.equal(path.loops.length,1);
    assert.ok(path.commands<=6,'straight sides fit into two lines and four turns');
    for(let x=10;x<1250;x++){
        assert.ok(path.has(x,78));
        assert.ok(!path.has(x,70));
    }
    const diag=Fog.trace(new Outline(),[[0,0],[1,1],[2,2]],3,20);
    assert.equal(diag.loops.length,1);
    for(let q=10;q<=50;q++)assert.ok(diag.has(q,q));
});

test('turning reuses the nearby path, while new discoveries and changing floors invalidate it',t=>{
    const game=openGame({town:true,opening:1});
    t.after(()=>game.window.close());
    const {window,api}=game;
    class Path extends Outline{
        closePath(){if(this.loop)super.closePath()}
    }
    window.Path2D=Path;
    const fog=window.MapFog;
    const maze=api.state.maze;
    maze.visited=new Set(['1,1']);
    const shape=()=>fog.mask(maze,[[1,1]],22,2,2);
    const p=shape();
    assert.equal(p,shape());
    assert.notEqual(p,fog.mask(maze,[[1,1]],21,null,null));
    assert.equal(p,shape(),'journal has its own scale');
    assert.notEqual(p,fog.mask({...maze},[[1,1]],22,2,2));
    maze.visited.add('2,1');
    const next=shape();
    assert.notEqual(p,next);
    assert.notEqual(next,fog.mask(maze,[[1,1]],22,3,2));
    api.start();press(game,'KeyM');
    assert.deepEqual(game.errors,[]);
});

test('a sightline on a smooth bank sees the floor and a closed door, never through it',()=>{
    const grid=Array.from({length:8},()=>[1,1,0,0,0,0,0,1]);
    grid.contours=[[[1.15,1],[6.7,1],[6.7,6],[1.15,6]],
        [[4.08,1.8],[4.11,1.8],[4.11,2.2],[4.08,2.2]]];
    grid.blocked=new Set(['3,2']);
    grid.doorBounds=new Map([['3,2',{x:.09,z:.5}]]);
    const p=x=>({x:x*3.2,z:6.4}),eye=p(1.44);
    assert.equal(grid[2][Math.round(eye.x/3.2)],1);
    assert.equal(Fog.visible(grid,eye,p(2)),true);
    assert.equal(Fog.visible(grid,eye,p(3)),true);
    assert.equal(Fog.visible(grid,eye,p(4)),false);
    grid.blocked.delete('3,2');
    assert.equal(Fog.visible(grid,eye,p(4)),true);
    assert.equal(Fog.visible(grid,eye,p(5)),false,'a narrow pillar blocks the view');
});

test('the pressure drum shortcut retains its real approach and a continuous route back',t=>{
    const game=openGame({town:true,query:'?opening=1&moment=drum#playtest'});
    t.after(()=>game.window.close());
    game.api.start();
    const {maze}=game.api.state, p=game.api.position;
    const path=game.window.Trail.route(maze,p,true);
    assert.ok(maze.visited.has(maze.start.join(','))&&maze.visited.size>10);
    assert.ok(path.cells.length>10&&!path.fog);
    assert.deepEqual(Array.from(path.cells.at(-1)),Array.from(maze.start));
    assert.ok(path.cells.every(([x,z])=>maze.visited.has(Math.round(x)+','+Math.round(z))));
    assert.deepEqual(game.errors,[]);
});
