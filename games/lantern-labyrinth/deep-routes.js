// Deep survey floors keep the contact sheet's curves. The seven posts on each
// drawing place the first encounter, the three chests (even slots), and guards
// on competing routes. No doors or props can seal a required path.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./maze'),require('./design/layouts'),require('./plan-geometry'));
    else root.DeepRoutes=factory(root.MazeWorld,root.layoutConcepts,root.PlanGeometry);
})(globalThis,function(Maze,studies,geometry){
    'use strict';
    const plans=new Map([
        // The lower route passes a patrol at the outer bend. Cut north
        // through the keepers' cells to reach the guarded treasure.
        [18,{study:5,posts:[
            ['gallery',14,32],['hall',19,24],['barracks',34,48],['foundry',33,32],
            ['chapel',47,40],['cistern',47,24],['mine',19,40]
        ]}],
        // The mine runs down the spine. Each lung holds a chest and the
        // third sits under guard where the two wings meet.
        [24,{study:15,posts:[
            ['mine',32,26],['cistern',15,27],['chapel',18,38],['foundry',32,35],
            ['hall',49,27],['barracks',47,38],['gallery',40,24]
        ]}],
        // Two narrow crossings let the player skip either long eastern bend.
        [27,{study:6,posts:[
            ['mine',17,46],['gallery',11,34],['foundry',53,37],['cistern',55,23],
            ['hall',26,28],['chapel',40,36],['barracks',29,18]
        ]}]
    ]);
    const size=65,cache=new Map();
    // One tile per six study pixels, centered on the 360 × 240 canvas.
    const point=(x,z)=>[2+x/6,12+z/6];
    function compile({study,posts}){
        const art=studies[study-1],path=art.main.match(/-?[\d.]+/g).map(Number);
        const start=point(...path.slice(0,2)).map(Math.round),exit=point(...path.slice(-2)).map(Math.round);
        const grid=Array.from({length:size},()=>Array(size).fill(1));
        grid.contours=geometry.trace(art).map(loop=>loop.map(([x,z])=>point(x,z)));
        // Mark each crossed rib in both directions. The grid only steers
        // routes and placement. Movement, sight and walls use the contours.
        grid.cuts=new Set();
        for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){
            if(!Maze.canStand(grid,x,z,1,.245))continue;
            grid[z][x]=0;
            for(const [dx,dz] of [[-1,0],[0,-1]]){
                if(grid[z+dz][x+dx])continue;
                for(let step=1;step<8;step++){
                    if(Maze.canStand(grid,x+dx*step/8,z+dz*step/8,1,.245))continue;
                    const here=z*size+x,there=here+dx+dz*size;
                    grid.cuts.add(here*size*size+there);
                    grid.cuts.add(there*size*size+here);
                    break;
                }
            }
        }
        const route=Maze.route(grid,start,exit);
        const approach=[route[1][0]-start[0],route[1][1]-start[1]];
        const outward=[exit[0]-route.at(-2)[0],exit[1]-route.at(-2)[1]];
        const rooms=[['arrival',...start],...posts,['descent',...exit]].map(([kind,cx,cz],slot)=>{
            // Keep a room's sentries on its own side of a nearby gallery wall.
            const cells=Maze.paths(grid,[cx,cz],48).queue.filter(([x,z])=>(x-cx)**2+(z-cz)**2<=10);
            // The guarded chest takes cells[0] and cells.at(-1) for its
            // reinforcements. A breadth-first list starts on the player.
            if(slot===4)cells.sort(([x,z],[u,v])=>x-u||z-v);
            const xs=cells.map(p=>p[0]),zs=cells.map(p=>p[1]);
            return {kind,name:Maze.names[kind],cx,cz,cells,x1:Math.min(...xs),x2:Math.max(...xs),
                z1:Math.min(...zs),z2:Math.max(...zs)};
        });
        return {layout:art.name,layoutId:art.id,grid,start,exit,rooms,approach,outward};
    }
    function create(seed,depth){
        if(!plans.has(depth))return null;
        if(!cache.has(depth))cache.set(depth,compile(plans.get(depth)));
        const base=cache.get(depth),grid=base.grid.map(row=>row.slice());
        grid.contours=base.grid.contours;grid.cuts=base.grid.cuts;grid.blocked=new Set();
        const roomGrid=grid.map(row=>row.map(()=>null));
        const rooms=base.rooms.map(r=>{
            const room={...r,pillars:[]};
            for(const [x,z] of r.cells)roomGrid[z][x]=room;
            return room;
        });
        return {size,seed,layout:base.layout,layoutId:base.layoutId,concept:true,grid,rooms,roomGrid,doors:[],
            start:base.start.slice(),exit:base.exit.slice(),approach:base.approach.slice(),outward:base.outward.slice()};
    }
    // Preserve both pickups while smoothing each leg. The storyboard and
    // headless pilot follow the same waypoints on their respective maps.
    function guide(run,treasure=false){
        const {grid,start,exit}=run.maze;
        let path=run.entryRoute,legs=[path];
        if(treasure){
            const stops=run.chests.map(c=>[c.room.cx,c.room.cz]);
            let steps=Infinity;
            for(const a of stops)for(const b of stops)if(a!==b){
                const parts=[Maze.route(grid,start,a),Maze.route(grid,a,b),Maze.route(grid,b,exit)];
                if(parts.some(p=>!p.length))continue;
                const n=parts[0].length+parts[1].length+parts[2].length-3;
                if(n<steps){steps=n;legs=parts}
            }
            if(legs.length!==3)throw Error('Missing two-chest route on '+run.maze.layout);
            path=[start,...legs.flatMap(p=>p.slice(1))];
        }
        const points=[start,...legs.flatMap(p=>Maze.smoothRoute(grid,p).slice(1))];
        let metres=0;
        for(let i=1;i<points.length;i++){
            metres+=3.2*Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
        }
        return {path,points,metres:Math.round(metres)};
    }
    return {create,guide,depths:Object.freeze([...plans.keys()]),surveySeed:depth=>0xD157000+depth};
});
