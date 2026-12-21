// Run with node design/trail-report.js. This measures route updates only.
// Excludes simulation, browser layout, drawing and map generation.
'use strict';
const Maze=require('../maze'),Floor=require('../campaign-floor');
const Combat=require('../combat'),Pilot=require('../dungeon-pilot');
function probe(trail){
    const refresh=[],views=[],walk=[],samples=[];
    let paints=0,arcs=0;
    const ctx={save(){},restore(){},beginPath(){},moveTo(){},closePath(){},lineTo(){},arc(){arcs++},fill(){paints++},stroke(){paints++}};
    const stats=list=>{
        const sorted=list.slice().sort((a,b)=>a-b);
        return {medianMs:+sorted[Math.floor(list.length*.5)].toFixed(4),p95Ms:+sorted[Math.floor(list.length*.95)].toFixed(4)};
    };
    for(let seed=0;seed<100;seed++){
        const d=seed%5+1, maze=Floor.create(Pilot.seed(d,seed),d),run=new Combat.Run(maze,d);
        const [x,z]=maze.start,p={x:x*3.2,z:z*3.2};
        const distance=(i,j)=>Math.hypot(i-x,j-z);
        const route=Maze.route(maze.grid,maze.start,maze.exit);
        const off=[];
        maze.visited=new Set();
        for(let j=0;j<maze.size;j++)for(let i=0;i<maze.size;i++){
            if(maze.grid[j][i])continue;
            if(distance(i,j)<7)maze.visited.add(i+','+j);
            else if(distance(i,j)>13)off.push(i+','+j);
        }
        function record(list,home=false,chests=run.chests){
            const then=performance.now(),path=trail.route(maze,p,home,chests);
            list.push(performance.now()-then);
            samples.push(JSON.stringify([path.cells,path.frontier]));
        }
        record(refresh);
        for(let i=0;i<8;i++){
            maze.visited.add(off[i]);
            record(views);
        }
        for(const [i,j] of route.slice(1,9)){
            p.x=i*3.2;p.z=j*3.2;
            maze.visited.add(i+','+j);
            record(walk);
        }
        p.x=x*3.2;p.z=z*3.2;
        for(const key of off)maze.visited.add(key);
        for(const c of route)maze.visited.add(c.join(','));
        record(walk,false,null);
        trail.draw(ctx,maze,p,22,false,null,352);
    }
    return {samples,results:{maps:100,open:stats(refresh),pan:stats(views),move:stats(walk),dots:arcs,paints}};
}
if(require.main===module)console.log(probe(require('../trail')).results);
module.exports=probe;
