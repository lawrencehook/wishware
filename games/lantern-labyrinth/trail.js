/* Opt-in guide for the explored map and the minimap. */
(function (root) {
    'use strict';
    const commonJS = typeof module !== 'undefined' && module.exports;
    const Maze = commonJS ? require('./maze.js') : root.MazeWorld;
    const routes = new WeakMap();
    const CELL = 3.2;

    // Smooth walls let a Ranger stand in open space beside a grid center
    // that lies inside a wall. Start at the real position in that case and
    // find a short walkable link to the ordinary route graph.
    function fromPosition(grid, here, goals, seen) {
        const x=Math.round(here[0]), z=Math.round(here[1]);
        if (!grid.contours || grid[z]?.[x]===0) return Maze.closestRoute(grid,[x,z],goals,seen);
        const anchors=[];
        for (let j=z-1;j<=z+1;j++) for (let i=x-1;i<=x+1;i++) {
            if (grid[j]?.[i]!==0 || (seen && !seen.has(i+','+j))) continue;
            const dx=i-here[0], dz=j-here[1];
            anchors.push({i,j,dx,dz,d:dx*dx+dz*dz});
        }
        anchors.sort((a,b)=>a.d-b.d);
        // A 0.02-cell margin covers half a stride between samples.
        candidate: for (const {i,j,dx,dz,d} of anchors) {
            const n=Math.ceil(Math.sqrt(d)/.04);
            for (let k=0;k<=n;k++) {
                const a=here[0]+dx*k/n, b=here[1]+dz*k/n;
                if (seen && !seen.has(Math.round(a)+','+Math.round(b))) continue candidate;
                if (!Maze.canStand(grid,a,b,1,.12)) continue candidate;
            }
            const path=Maze.closestRoute(grid,[i,j],goals,seen);
            if(path.length)return path;
        }
        return [];
    }

    function route(maze, position, home = false, chests = null) {
        if (!maze.visited?.size || maze.seed === 'town') return;
        const x = Math.round(position.x / CELL), z = Math.round(position.z / CELL);
        if (!maze.visited.has(x + ',' + z)) return;
        let claimed = -1;
        if (chests) { claimed = 0; for (const c of chests) if (c.state === 'open') claimed++; }
        // Fog and door state are read
        // live so opening a door while standing still immediately updates both maps.
        let cached = routes.get(maze);
        if (!cached || (cached.edge && (cached.px!==position.x || cached.pz!==position.z)) || cached.claimed !== claimed || cached.x !== x || cached.z !== z || cached.home !== home || (cached.frontier && maze.visited.has(cached.frontier)) || (home && cached.seen !== maze.visited.size) || cached.seen > maze.visited.size || cached.doors !== maze.grid.blocked?.size) {
            // For the return trip, prefer walked passages even when a shorter unexplored path exists.
            let seen=home ? maze.visited : undefined;
            const goals=chests ? chests.filter(c=>c.state!=='open').map(c=>[Math.round(c.x/CELL),Math.round(c.z/CELL)]) :
                [home?maze.start:maze.exit];
            const here=[position.x/CELL,position.z/CELL];
            let path=fromPosition(maze.grid,here,goals,seen);
            if (!path.length && home) {
                // A diagonal shortcut can leave no four-connected walked route.
                // Recover a bearing and keep its unseen part behind the fog.
                seen=undefined;
                path=fromPosition(maze.grid,here,goals);
            }
            const edge=!!maze.grid.contours && maze.grid[z]?.[x]!==0;
            if (edge && path.length) path.unshift(here);
            // Resolve one walkable bearing before clipping to fog. A shortest
            // grid path can start sideways even in a straight passage. Stop
            // smoothing as soon as a segment leaves the revealed area.
            const cells=path.slice(0,1);
            let frontier=null,frontierPoint=null;
            guide: for(let i=0;i<path.length-1;){
                const [a,b]=path[i];
                i=Maze.routeCorner(maze.grid,path,i,seen);
                const [u,v]=path[i],n=Math.ceil(Math.hypot(u-a,v-b));
                for(let j=1;j<=n;j++){
                    for(let k=1;k<=12;k++){
                        const t=(j-1+k/12)/n;
                        const gx=Math.round(a+(u-a)*t),gz=Math.round(b+(v-b)*t),key=gx+','+gz;
                        if(!maze.visited.has(key)){
                            frontier=key;frontierPoint=[a+(u-a)*j/n,b+(v-b)*j/n];
                            break guide;
                        }
                    }
                    cells.push([a+(u-a)*j/n,b+(v-b)*j/n]);
                }
            }
            cached = {x,z,home,claimed,edge,px:position.x,pz:position.z,seen:maze.visited.size,cells,frontier,frontierPoint,fog:!!frontier,doors:maze.grid.blocked?.size};
            routes.set(maze, cached);
        }
        return cached;
    }
    function draw(ctx,maze,position,unit,home=false,chests=null,size=0) {
        const cached=route(maze,position,home,chests);
        if (!cached) return;
        const cells = cached.cells;
        if (cells.length < 2) return;
        ctx.save();
        ctx.lineWidth = unit * 0.09;
        ctx.strokeStyle = '#47301d';
        ctx.fillStyle = chests ? '#ff9eaf' : home ? '#86f5db' : '#ffdf85';
        ctx.beginPath();
        const half = size ? size*.5/unit+.5 : Infinity;
        const x = position.x/CELL, z = position.z/CELL;
        let doors;
        for (let i=1;i<cells.length;i++) {
            const [cx,cz] = cells[i];
            // The previous dot is at most half a tile from this one.
            if (Math.abs(cx-x)>half+.5 || Math.abs(cz-z)>half+.5) continue;
            const [px,pz] = cells[i-1];
            const u=(cx+.5)*unit, v=(cz+.5)*unit;
            const mx=u+(px-cx)*unit/2, mz=v+(pz-cz)*unit/2;
            ctx.moveTo(mx+.124*unit,mz);
            ctx.arc(mx,mz,unit*.124,0,Math.PI*2);
            if (!cached.fog && i===cells.length-1) break;
            if (maze.grid.blocked?.size && maze.grid.blocked.has(cx+','+cz)) {
                (doors ||= []).push(u,v);
            } else {
                ctx.moveTo(u+.16*unit,v);
                ctx.arc(u,v,.16*unit,0,Math.PI*2);
            }
        }
        ctx.fill(); ctx.stroke();
        if (doors) {
            const radius=unit*.37;
            ctx.fillStyle='#ff9b36';
            ctx.beginPath();
            for (let i=0;i<doors.length;i+=2) {
                const x=doors[i],z=doors[i+1];
                ctx.moveTo(x,z-radius); ctx.lineTo(x+radius,z);
                ctx.lineTo(x,z+radius); ctx.lineTo(x-radius,z); ctx.closePath();
            }
            ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }
    // The ground and both maps share the same cache and the same fog boundary.
    // A single small dynamic mesh is allocated only when the player asks for a
    // route. Reuse it until the current floor is disposed.
    function createGuide(T, world, clock, reducedMotion) {
        const limit=18, geo=new T.BufferGeometry();
        const vertices=new T.BufferAttribute(new Float32Array(limit*12),3);
        vertices.setUsage(T.DynamicDrawUsage);
        const local=[],indices=[];
        for(let i=0;i<limit;i++){
            local.push(-1,-1,i, 1,-1,i, 1,1,i, -1,1,i);
            const k=i*4;
            indices.push(k,k+1,k+2, k,k+2,k+3);
        }
        geo.setAttribute('position',vertices);
        geo.setAttribute('stamp',new T.Float32BufferAttribute(local,3));
        geo.setIndex(indices); geo.setDrawRange(0,0);
        const mat=new T.ShaderMaterial({
            side:T.DoubleSide,transparent:true,depthWrite:false,
            uniforms:{clockTime:clock,tint:{value:new T.Color()},motion:{value:reducedMotion?0:1}},
            vertexShader:`attribute vec3 stamp;
                varying vec3 mark;
                void main(){
                    mark=stamp;
                    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
                }`,
            fragmentShader:`uniform vec3 tint;
                uniform float clockTime, motion;
                varying vec3 mark;
                void main(){
                    vec2 p=mark.xy;
                    float glow=1.-smoothstep(.12,.92,length(p));
                    float d=abs(p.y-.41+abs(p.x)*.9);
                    float head=(1.-smoothstep(.07,.16,d))*(1.-smoothstep(.42,.61,abs(p.x)));
                    float spark=1.-smoothstep(.08,.17,abs(p.x)+.65*abs(p.y+.31));
                    float crest=max(head,spark);
                    float pulse=1.-motion*.22*(1.-cos(mark.z*.89-clockTime*3.1));
                    float trail=(.21*glow+.8*crest)*pulse*(1.-smoothstep(10.,18.,mark.z));
                    gl_FragColor=vec4(mix(tint,vec3(1.),.29*crest),trail);
                    #include <encodings_fragment>
                }`
        });
        const mesh=new T.Mesh(geo,mat);
        mesh.frustumCulled=false; mesh.visible=false;
        mesh.name='Wayfinding · lantern trail';
        world.add(mesh);
        let last;
        function update(data) {
            if (data===last) return;
            last=data;
            const cells=data?.cells;
            mesh.visible=!!cells && cells.length>1;
            if (!mesh.visible) return;
            mat.uniforms.tint.value.setHex(data.home ? 0x38e6c1 : data.claimed>=0 ? 0xff537a : 0xffba34).convertSRGBToLinear();
            let count=0,offset=1.2;
            for(let j=1;j<cells.length && count<limit;j++){
                const [x,z]=cells[j-1], [u,v]=cells[j], distance=Math.hypot(u-x,v-z)*CELL;
                if (distance<.001) continue;
                const dx=(u-x)*CELL/distance, dz=(v-z)*CELL/distance;
                for(;offset<=distance && count<limit;offset+=1.45){
                    const a=x*CELL+dx*offset,b=z*CELL+dz*offset;
                    for(let corner=0;corner<4;corner++){
                        const right=(corner===0||corner===3)?-.38:.38;
                        const forward=corner<2?-.52:.52;
                        vertices.setXYZ(count*4+corner,a+forward*dx-right*dz,.046,b+forward*dz+right*dx);
                    }
                    count++;
                }
                offset-=distance;
            }
            mesh.visible = count > 0;
            geo.setDrawRange(0,count*6);
            if (count) vertices.needsUpdate=true;
        }
        function turn(p,yaw,halfFov=.7){
            const next=last?.cells[1] || last?.frontierPoint;
            if(!next) return '';
            const x=next[0]*CELL-p.x,z=next[1]*CELL-p.z;
            if (x*x+z*z<.25 || -x*Math.sin(yaw)-z*Math.cos(yaw) > Math.cos(halfFov)*Math.hypot(x,z)) return '';
            return x*Math.cos(yaw)-z*Math.sin(yaw)>0 ? 'Turn right · ' : 'Turn left · ';
        }
        function detach() { update(null); mesh.parent?.remove(mesh); }
        function attach(next) { if (mesh.parent !== next) next.add(mesh); }
        return {update,turn,detach,attach};
    }
    const api={draw,route,fromPosition,createGuide};
    if (commonJS) module.exports = api;
    else root.Trail = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
