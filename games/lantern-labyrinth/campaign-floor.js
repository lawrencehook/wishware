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
    // The contact sheet has wider passages than a door leaf. Fold the
    // masonry inward at a hinge and latch, following the original curve on
    // both faces. Overhead maps, collision, sight and rendering use this one
    // boundary. The installation is local and keeps the route centres clear.
    function reveal(loops,door,side){
        const axis=door.axis==='x'?0:1,other=1-axis;
        const origin=[door.x,door.z],lip=1.32/3.2,shoulder=.30/3.2;
        const point=(u,v)=>axis?[origin[0]+side*v,origin[1]+u]:[origin[0]+u,origin[1]+side*v];
        function cut(u){
            let best;
            const at=origin[axis]+u;
            for(const [ring,loop] of loops.entries()){
                for(let j=0;j<loop.length;j++){
                    const a=loop[j],b=loop[(j+1)%loop.length];
                    if((a[axis]>at)===(b[axis]>at))continue;
                    const f=(at-a[axis])/(b[axis]-a[axis]);
                    const v=side*(a[other]+(b[other]-a[other])*f-origin[other]);
                    if(v>0&&(!best||v<best.v))
                        best={ring,j,t:j+f,u,v,along:b[axis]>a[axis]};
                }
            }
            return best;
        }
        let a=cut(-shoulder),b=cut(shoulder);
        if(!a||!b||a.ring!==b.ring||a.along!==b.along||Math.min(a.v,b.v)<lip+.12)return false;
        if(!a.along)[a,b]=[b,a];
        const loop=loops[a.ring],n=loop.length;
        // At a sharp return the rays could land on unrelated walls.
        // Require the arc we are replacing to stay inside a short strip.
        const end=b.t<a.t?b.t+n:b.t;
        for(let i=a.j+1;i<end;i++){
            const p=loop[i%n];
            if(Math.abs(p[axis]-origin[axis])>.11||
               Math.abs(p[other]-origin[other])>Math.max(a.v,b.v)+.1)return false;
        }
        const ring=[point(a.u,a.v),point(a.u,lip+.085),point(a.u*.78,lip+.022),
            point(a.u*.39,lip),point(b.u*.39,lip),point(b.u*.78,lip+.022),
            point(b.u,lip+.085),point(b.u,b.v)];
        for(let i=Math.floor(end)+1;i<a.t+n;i++)ring.push(loop[i%n]);
        loops[a.ring]=ring;
        return true;
    }
    function compile(study){
        const grid=Array.from({length:size},()=>Array(size).fill(1));
        grid.contours=geometry.trace(study).map(loop=>loop.map(([x,z])=>point(x,z)));
        // The pressure drum masks the stairs. Cut it out of the same
        // outline used by the player, route graph, sightlines and arrows.
        let drum;
        if(study.id==='layout-24'){
            drum=Object.freeze({x:56.7,z:26,radius:0.86,sides:32});
            grid.contours.push(Array.from({length:drum.sides},(_,i)=>{
                const angle=-2*Math.PI*i/drum.sides;
                return [drum.x+drum.radius*Math.cos(angle),drum.z+drum.radius*Math.sin(angle)];
            }));
        }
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
        // The contour index is keyed by loop collection. Keep the raw
        // layout cache immutable, and only fit a door with two solid jambs.
        for(let i=doors.length-1;i>=0;i--){
            const finish=grid.contours.slice(),d=doors[i];
            if(reveal(finish,d,-1)&&reveal(finish,d,1))grid.contours=finish;
            else doors.splice(i,1);
        }
        return {grid,rooms,start,exit,doors,approach,drum};
    }
    function create(seed,depth=1){
        if(depth>order.length)return Maze.dungeon(31,seed,depth);
        const study=studies[order[depth-1]-1];
        if(!cache.has(study))cache.set(study,compile(study));
        const base=cache.get(study),grid=base.grid.map(row=>row.slice());
        grid.contours=base.grid.contours;grid.cuts=base.grid.cuts;
        const doors=base.doors.map(d=>({...d}));
        grid.blocked=new Set(doors.map(d=>d.x+','+d.z));
        // The jambs are permanent. Only the 17 cm leaf moves. Leave the
        // blocked cell available to the tile-based route graph.
        grid.doorBounds=new Map(doors.map(d=>[d.x+','+d.z,d.axis==='x'
            ?{x:.085/3.2,z:1.32/3.2}:{x:1.32/3.2,z:.085/3.2}]));
        const kinds=['hall','cistern','foundry','mine','chapel','gallery','barracks'];
        const first=kinds.splice(depth-1,1)[0],random=Maze.random(seed+'-rooms');
        const roomGrid=grid.map(row=>row.map(()=>null));
        const rooms=base.rooms.map((r,i)=>{
            const kind=i===0?'arrival':i===1?first:i===8?'descent':kinds.splice(Math.floor(random()*kinds.length),1)[0];
            const room={...r,kind,name:Maze.names[kind]};
            for(const [x,z] of r.cells)roomGrid[z][x]=room;
            return room;
        });
        return {size,seed,layout:study.name,layoutId:study.id,concept:true,grid,rooms,roomGrid,doors,drum:base.drum,
            start:base.start.slice(),exit:base.exit.slice(),approach:base.approach.slice(),outward:[0,-1]};
    }
    return {create};
});
