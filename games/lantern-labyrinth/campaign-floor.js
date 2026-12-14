// The contact sheet is the level source. Keep its curves in world space.
// Rasterize only the steering/placement graph, never the playable boundary.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./maze'),require('./design/layouts'),require('./plan-geometry'));
    else root.CampaignFloor=factory(root.MazeWorld,root.layoutConcepts,root.PlanGeometry);
})(globalThis,function(Maze,studies,geometry){
    'use strict';
    const order=[24,2,1,3,4],size=65,scale=6,center=32;
    const cache=new Map();
    const point=(x,z)=>[center+(x-180)/scale,center+(z-120)/scale];
    function compile(study){
        const grid=Array.from({length:size},()=>Array(size).fill(1));
        grid.contours=geometry.trace(study).map(loop=>loop.map(([x,z])=>point(x,z)));
        const sites=[];
        for(let i=0;i<study.sites.length;i+=3)sites.push(point(study.sites[i],study.sites[i+1]));
        const numbers=study.main.match(/-?[\d.]+/g).map(Number);
        const start=point(...numbers.slice(0,2)).map(Math.round);
        const exit=point(...numbers.slice(-2)).map(Math.round);
        for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){
            if(Maze.canStand(grid,x,z,1,.245))grid[z][x]=0;
        }
        // Nearby nodes may lie on opposite sides of a thin rib. Check the
        // swept stride too, so pathfinding never sends a body through stone.
        grid.cuts=new Set();
        for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){
            if(grid[z][x])continue;
            for(const [dx,dz] of [[1,0],[0,1]]){
                if(grid[z+dz][x+dx])continue;
                for(let i=1;i<8;i++){
                    if(Maze.canStand(grid,x+dx*i/8,z+dz*i/8,1,.245))continue;
                    const a=z*size+x,b=a+dz*size+dx;
                    grid.cuts.add(a*size*size+b);
                    grid.cuts.add(b*size*size+a);
                    break;
                }
            }
        }
        const reach=Maze.paths(grid,start);
        if(!reach.distance.has(exit.join(',')))throw Error(study.name+' exit disconnected');
        for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++)
            if(!reach.distance.has(x+','+z))grid[z][x]=1;
        const direct=Maze.route(grid,start,exit,reach);
        // Choose encounter anchors from the drawn landmarks, then the
        // furthest uncovered stretches of the route. No change to geometry.
        const anchors=[start,direct[9]],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
        const gap=p=>Math.min(dist(p,exit),...anchors.map(a=>dist(p,a)));
        const candidates=reach.queue.filter(p=>Maze.canStand(grid,...p,1,1.05));
        for(const site of sites){
            const p=site.map(Math.round);
            if(gap(p)>6&&grid[p[1]][p[0]]===0&&anchors.length<8)anchors.push(p);
        }
        while(anchors.length<8){
            let high=-1,best;
            for(const p of candidates){
                const score=gap(p);
                if(score>high){high=score;best=p}
            }
            anchors.push(best);
        }
        anchors.push(exit);
        const rooms=anchors.map(([cx,cz])=>({cx,cz,x1:cx,x2:cx,z1:cz,z2:cz,cells:[],pillars:[]}));
        for(const [x,z] of reach.queue){
            const room=rooms.find(r=>(x-r.cx)**2+(z-r.cz)**2<=12);
            if(!room)continue;
            room.cells.push([x,z]);
            room.x1=Math.min(x,room.x1);room.x2=Math.max(x,room.x2);
            room.z1=Math.min(z,room.z1);room.z2=Math.max(z,room.z2);
        }
        const approach=[direct[1][0]-start[0],direct[1][1]-start[1]];
        // Reserve a narrow side passage for an optional gate. Keep the
        // opening encounter clear and never close the primary path.
        const doors=[];
        for(const [x,z] of reach.queue){
            if(dist(start,[x,z])<10||direct.some(([u,v])=>x===u&&z===v))continue;
            if(rooms.some(r=>dist([x,z],[r.cx,r.cz])<4))continue;
            const axis=grid[z][x-1]&&grid[z][x+1]&&!grid[z-1][x]&&!grid[z+1][x]?'z':
                grid[z-1][x]&&grid[z+1][x]&&!grid[z][x-1]&&!grid[z][x+1]?'x':null;
            if(axis&&doors.every(d=>dist([x,z],[d.x,d.z])>14))doors.push({x,z,axis,open:false});
            if(doors.length===2)break;
        }
        return {grid,rooms,start,exit,doors,approach};
    }
    function create(seed,depth=1){
        if(depth>order.length)return Maze.dungeon(31,seed,depth);
        const study=studies[order[depth-1]-1];
        if(!cache.has(study))cache.set(study,compile(study));
        const base=cache.get(study),grid=base.grid.map(row=>row.slice());
        grid.contours=base.grid.contours;grid.cuts=base.grid.cuts;
        const doors=base.doors.map(d=>({...d}));
        grid.blocked=new Set(doors.map(d=>d.x+','+d.z));
        const kinds=['hall','cistern','foundry','mine','chapel','gallery','barracks'];
        const first=kinds.splice(depth-1,1)[0],random=Maze.random(seed+'-rooms');
        const roomGrid=grid.map(row=>row.map(()=>null));
        const rooms=base.rooms.map((r,i)=>{
            const kind=i===0?'arrival':i===1?first:i===8?'descent':kinds.splice(Math.floor(random()*kinds.length),1)[0];
            const room={...r,kind,name:Maze.names[kind]};
            for(const [x,z] of r.cells)roomGrid[z][x]=room;
            return room;
        });
        return {size,seed,layout:study.name,layoutId:study.id,concept:true,grid,rooms,roomGrid,doors,
            start:base.start.slice(),exit:base.exit.slice(),approach:base.approach.slice(),outward:[0,-1]};
    }
    return {create};
});
