/* Seeded maze generation and collision, shared by the game and its tests. */
(function (root) {
    'use strict';
    function random(seed) {
        let state = 2166136261;
        for (const ch of String(seed)) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
        return () => {
            state += 0x6D2B79F5;
            let t = Math.imul(state ^ state >>> 15, 1 | state);
            t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    function paths(grid, start, limit = Infinity, goal) {
        const queue = [start], distance = new Map([[start.join(','), 0]]), parent = new Map();
        if (goal && start[0] === goal[0] && start[1] === goal[1]) return { queue, distance, parent };
        for (let i = 0; i < queue.length && queue.length < limit; i++) {
            const [x, z] = queue[i];
            for (const [dx, dz] of directions) {
                const u=x+dx, v=z+dz;
                if (grid[v]?.[u] !== 0) continue;
                const key=u+','+v;
                if (distance.has(key) || grid.cuts?.has((z*grid.length+x)*grid.length*grid.length+v*grid.length+u)) continue;
                distance.set(key, distance.get(x+','+z) + 1);
                parent.set(key, [x, z]);
                queue.push([u,v]);
                if (goal && u===goal[0] && v===goal[1]) return { queue, distance, parent };
                if (queue.length >= limit) break;
            }
        }
        return { queue, distance, parent };
    }
    function generate(size, seed) {
        if (!Number.isInteger(size) || size < 7 || size > 51 || size % 2 === 0) throw new Error('Maze size must be an odd number from 7 to 51.');
        const rng = random(seed), grid = Array.from({ length: size }, () => Array(size).fill(1));
        const start = [1, 1], stack = [start];
        grid[1][1] = 0;
        while (stack.length) {
            const [x, z] = stack[stack.length - 1];
            const available = directions.filter(([dx, dz]) => x + dx * 2 > 0 && z + dz * 2 > 0 && x + dx * 2 < size - 1 && z + dz * 2 < size - 1 && grid[z + dz * 2][x + dx * 2]);
            if (!available.length) { stack.pop(); continue; }
            const [dx, dz] = available[Math.floor(rng() * available.length)];
            grid[z + dz][x + dx] = 0;
            grid[z + dz * 2][x + dx * 2] = 0;
            stack.push([x + dx * 2, z + dz * 2]);
        }
        // Reconnect a few corridors: cycles make following one wall less reliable.
        const connectors = [];
        for (let z = 1; z < size - 1; z++) for (let x = 1; x < size - 1; x++) {
            if (grid[z][x] && ((x % 2 === 0 && z % 2 === 1 && !grid[z][x - 1] && !grid[z][x + 1]) ||
                (z % 2 === 0 && x % 2 === 1 && !grid[z - 1][x] && !grid[z + 1][x]))) connectors.push([x, z]);
        }
        for (let i = connectors.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [connectors[i], connectors[j]] = [connectors[j], connectors[i]];
        }
        for (const [x, z] of connectors.slice(0, Math.max(1, Math.floor(connectors.length * 0.12)))) grid[z][x] = 0;
        // Start in the interior, without a perimeter to orient against.
        const rooms = Math.floor(size / 2), low = Math.floor(rooms / 3), span = Math.max(1, Math.floor(rooms / 3));
        const entrance = [1 + 2 * (low + Math.floor(rng() * span)), 1 + 2 * (low + Math.floor(rng() * span))];
        const fromStart = paths(grid, entrance);
        const boundary = fromStart.queue.filter(([x, z]) => x === 1 || z === 1 || x === size - 2 || z === size - 2);
        boundary.sort((a, b) => fromStart.distance.get(b.join(',')) - fromStart.distance.get(a.join(',')));
        const end = boundary[0];
        const outward = end[0] === 1 ? [-1, 0] : end[0] === size - 2 ? [1, 0] : end[1] === 1 ? [0, -1] : [0, 1];
        const exit = [end[0] + outward[0], end[1] + outward[1]];
        grid[exit[1]][exit[0]] = 0;
        return { size, seed: String(seed), grid, start: entrance, exit, outward };
    }

    function route(grid, start, end, search) {
        // Reuse the floor's integer queue for single destinations too. A caller
        // with a bounded search must still get exactly that search's answers.
        if (search===undefined) {
            const size=grid.length;
            const valid=cell=>Number.isInteger(cell[0]) && Number.isInteger(cell[1]) &&
                cell[0]>=0 && cell[1]>=0 && cell[0]<size && cell[1]<size;
            if (grid[0]?.length===size && valid(start) && valid(end)) {
                const result=closestRoute(grid,start,[end]);
                if (result.length>1) result[0]=start.slice();
                if (result.length) result[result.length-1]=end;
                return result;
            }
            search=paths(grid,start,Infinity,end);
        }
        const { parent, distance } = search;
        if (!distance.has(end.join(','))) return [];
        const result = [end];
        while (result[0].join(',') !== start.join(',')) result.unshift(parent.get(result[0].join(',')));
        return result;
    }
    // Index static contour edges in half-tile horizontal strips. Sharing this
    // index across movement, camera, visibility and arrows avoids tracing the
    // entire floor per query. Doors stay in the live, mutable blocked set.
    const contourRows = new WeakMap();
    function edgeRows(loops) {
        let rows = contourRows.get(loops);
        if (rows) return rows;
        rows = [];
        for (const loop of loops) for (let i = 0; i < loop.length; i++) {
            const [x,z] = loop[i], [u,v] = loop[(i+1)%loop.length];
            const dx = u-x, dz = v-z, length2 = dx*dx + dz*dz;
            if (!length2) continue;
            const edge = {x,z,dx,dz,v,length2,minX:Math.min(x,u),maxX:Math.max(x,u)};
            for (let row = Math.floor(2*Math.min(z,v)); row <= Math.floor(2*Math.max(z,v)); row++)
                (rows[row] ??= []).push(edge);
        }
        // Both tests scan toward smaller x. After the rightmost endpoint
        // falls short, no later edge in this strip can reach the query.
        for (const strip of Object.values(rows)) strip.sort((a,b) => b.maxX-a.maxX);
        rows.doorCenters = new Map();
        contourRows.set(loops, rows);
        return rows;
    }
    // Reuse immutable cell labels for door lookups. The blocked set and
    // bounds stay live even while an opening animation is in progress.
    const doorKeys=[];
    function doorKey(i,j) {
        if (i<0||j<0||i>64||j>64) return i+','+j;
        const row=doorKeys[j]??=[];
        return row[i]??=i+','+j;
    }
    function insideContour(grid, x, z, r) {
        const rows = edgeRows(grid.contours);
        const center = Math.floor(2*z);
        let inside = false;
        for (let row = Math.floor(2*(z-r)); row <= Math.floor(2*(z+r)); row++) {
            const edges = rows[row];
            if (!edges) continue;
            for (const e of edges) {
                if (e.maxX < x-r) break;
                // Count crossings in just the center strip. Even-odd parity
                // handles disjoint rooms, islands and hollow pillars.
                if (row === center && (e.z>z) !== (e.v>z) && x < e.x + (z-e.z)*e.dx/e.dz)
                    inside = !inside;
                if (e.minX > x+r) continue;
                const dx = x-e.x, dz = z-e.z;
                const t = Math.max(0,Math.min(1,(dx*e.dx+dz*e.dz)/e.length2));
                const d2 = (dx-t*e.dx)**2 + (dz-t*e.dz)**2;
                if (d2 < r*r || d2 <= 1e-24) return false;
            }
        }
        if (!inside || !grid.blocked?.size) return inside;
        for (let j = Math.ceil(z-r-.5); j <= z+r+.5; j++)
            for (let i = Math.ceil(x-r-.5); i <= x+r+.5; i++) {
                const key = doorKey(i,j);
                if (!grid.blocked.has(key)) continue;
                const half = grid.doorBounds?.get(key);
                const dx = Math.max(0,Math.abs(x-i)-(half?.x ?? .5));
                const dz = Math.max(0,Math.abs(z-j)-(half?.z ?? .5));
                if (dx*dx+dz*dz < r*r || (!dx && !dz)) return false;
            }
        return true;
    }

    // First contact on the segment [from,to], in units of the segment.
    // Callers clip to the wall height before testing a flying projectile.
    function contourHit(grid, from, to, spacing = 3.2) {
        const x = from.x/spacing, z = from.z/spacing;
        if (!insideContour(grid,x,z,0)) return 0;
        const u = to.x/spacing, v = to.z/spacing, dx = u-x, dz = v-z;
        if (!dx && !dz) return Infinity;
        const minX = Math.min(x,u), maxX = Math.max(x,u);
        const minZ = Math.min(z,v), maxZ = Math.max(z,v);
        const rows = edgeRows(grid.contours);
        let first = Infinity;
        for (let row = Math.floor(2*minZ); row <= Math.floor(2*maxZ); row++) {
            const edges = rows[row];
            if (!edges) continue;
            for (const e of edges) {
                if (e.maxX < minX) break;
                if (e.minX > maxX) continue;
                const det = dx*e.dz - dz*e.dx;
                // Parallel overlap starts at an endpoint, which is also
                // on a nonparallel edge of the same closed contour.
                if (!det) continue;
                const ax = e.x-x, az = e.z-z;
                const t = (ax*e.dz - az*e.dx)/det;
                if (t < 0 || t > 1 || t >= first) continue;
                const s = (ax*dz - az*dx)/det;
                if (s >= -1e-12 && s <= 1+1e-12) first = t;
            }
        }
        if (grid.blocked?.size) for (const key of grid.blocked) {
            let center = rows.doorCenters.get(key);
            if (!center) {
                const comma = key.indexOf(',');
                center={i:Number(key.slice(0,comma)),j:Number(key.slice(comma+1))};
                rows.doorCenters.set(key,center);
            }
            const {i,j}=center;
            const half = grid.doorBounds?.get(key);
            const w = half?.x ?? .5, h = half?.z ?? .5;
            if (i+w < minX || i-w > maxX || j+h < minZ || j-h > maxZ) continue;
            const enterX = dx ? (i-x-(dx>0?w:-w))/dx : -Infinity;
            const exitX = dx ? (i-x+(dx>0?w:-w))/dx : Infinity;
            const enterZ = dz ? (j-z-(dz>0?h:-h))/dz : -Infinity;
            const exitZ = dz ? (j-z+(dz>0?h:-h))/dz : Infinity;
            const enter = Math.max(0,enterX,enterZ);
            if (enter <= Math.min(1,exitX,exitZ)) first = Math.min(first,enter);
        }
        return first;
    }
    // World centers are cell * spacing. Circle-versus-box prevents corner clipping.
    function canStand(grid, x, z, spacing = 2.4, radius = 0.3) {
        if (grid.contours) return insideContour(grid,x/spacing,z/spacing,radius/spacing);
        const cx = Math.round(x / spacing), cz = Math.round(z / spacing);
        for (let iz = cz - 1; iz <= cz + 1; iz++) for (let ix = cx - 1; ix <= cx + 1; ix++) {
            if (grid[iz]?.[ix] === 0 && !grid.blocked?.has(`${ix},${iz}`)) continue;
            const nx = Math.max(ix * spacing - spacing / 2, Math.min(x, ix * spacing + spacing / 2));
            const nz = Math.max(iz * spacing - spacing / 2, Math.min(z, iz * spacing + spacing / 2));
            if ((x - nx) ** 2 + (z - nz) ** 2 < radius * radius) return false;
        }
        return true;
    }
    // The guide queries several chests from a moving origin. This is a
    // nearest-goal BFS using paths()'s neighbor order, contour cuts and
    // tie-breaking by goal order. Reuse the queue and parents per floor.
    const guideSearch = new WeakMap();
    function closestRoute(grid,start,goals,seen) {
        if (!goals.length) return [];
        const width=grid[0].length, count=width*grid.length;
        let buffers=guideSearch.get(grid);
        if (!buffers) {
            buffers={parent:new Int32Array(count),queue:new Int32Array(count)};
            guideSearch.set(grid,buffers);
        }
        const {queue,parent}=buffers;
        parent.fill(-1);
        const keys=goals.map(([x,z])=>z*width+x);
        const origin=start[1]*width+start[0];
        let head=0,tail=1;
        queue[0]=origin; parent[origin]=origin;
        while(head<tail){
            // Find the first listed target at this distance before exploring
            // the next band. No search through unknown cells on a return.
            let chosen=keys.length;
            for(let j=head;j<tail;j++){
                const k=keys.indexOf(queue[j]);
                if(k>=0 && k<chosen)chosen=k;
            }
            if(chosen<keys.length){
                const path=[];
                for(let i=keys[chosen];i!==origin;i=parent[i])path.push([i%width,Math.floor(i/width)]);
                path.push(start);
                return path.reverse();
            }
            const end=tail;
            while(head<end){
                const at=queue[head++], x=at%width,z=Math.floor(at/width);
                for(const [dx,dz] of directions){
                    const u=x+dx,v=z+dz,k=v*width+u;
                    if(grid[v]?.[u]!==0 || parent[k]!==-1)continue;
                    if(seen && !seen.has(u+','+v))continue;
                    if(grid.cuts?.has(at*count+k))continue;
                    parent[k]=at;queue[tail++]=k;
                }
            }
        }
        return [];
    }
    // Pull a route taut through open space. A 0.04-cell clearance margin
    // covers half the sample interval around the 0.10-cell player radius.
    function routeCorner(grid,path,i,seen) {
        const [x,z]=path[i];
        let j=i+1;
        candidate: while (j+1<path.length) {
            const [u,v]=path[j+1],n=Math.ceil(Math.hypot(u-x,v-z)/.08);
            for(let k=0;k<=n;k++){
                const a=x+(u-x)*k/(n||1),b=z+(v-z)*k/(n||1);
                if(seen&&!seen.has(Math.round(a)+','+Math.round(b)))break candidate;
                if(!canStand(grid,a,b,1,.14))break candidate;
            }
            j++;
        }
        return j;
    }
    function smoothRoute(grid,path,seen) {
        if(path.length<3)return path;
        const points=[path[0]];
        for(let i=0;i<path.length-1;){
            i=routeCorner(grid,path,i,seen);
            points.push(path[i]);
        }
        return points;
    }
    function cameraPosition(grid, start, desired, spacing = 3.2, radius = 0.24) {
        const dx = desired.x - start.x, dz = desired.z - start.z;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.04));
        let result = { x: start.x, z: start.z };
        for (let i = 1; i <= steps; i++) {
            const next = { x: start.x + dx * i / steps, z: start.z + dz * i / steps };
            if (!canStand(grid, next.x, next.z, spacing, radius)) break;
            result = next;
        }
        return result;
    }
    // Each floor has a single approach and a circuit of rooms beyond it.
    // The approach gives the player time to read their first encounter. The
    // circuit gives them two ways to the guardian, even with one wing sealed.
    const names = {
        arrival: 'Gate Landing', hall: 'Pillar Hall', gallery: 'Ore Gallery',
        chapel: 'Bell Chapel', cistern: 'Old Cistern', foundry: 'Iron Foundry',
        barracks: 'Miners’ Quarters', mine: 'Deep Vein', descent: 'Lower Gate'
    };
    const themes = [
        { name: 'Lantern Vaults', stone: 0x657ba5, floor: 0x394b6c, sky: 0x142539, light: 0x81a8dd, accent: 0x73f9de },
        { name: 'Drowned Works', stone: 0x548d8d, floor: 0x315757, sky: 0x0d3139, light: 0x7cdaba, accent: 0x9bffbf },
        { name: 'Copper Kilns', stone: 0xb0735c, floor: 0x69443d, sky: 0x411f22, light: 0xff9965, accent: 0xffc269 },
        { name: 'Veilstone', stone: 0x8e72ac, floor: 0x534167, sky: 0x2f1c42, light: 0xd597ff, accent: 0xf19fff },
        { name: 'The Bell Deep', stone: 0x506183, floor: 0x303b54, sky: 0x0c1528, light: 0x7997e3, accent: 0xffdf83 }
    ];
    function theme(depth) {
        return themes[Math.max(0, depth - 1) % themes.length];
    }
    // The storyboard and the isolated playable review share these fixtures.
    function openingSeed(depth) { return 'rowan-' + depth; }
    function landingCell(a,b,depth) {
        // The arch faces +a. Leave the axial sightlines and the two front
        // lamp alcoves (2, ±2) undisturbed when shaping the rear and wings.
        const side = Math.abs(b);
        if (depth === 2) return a < 0 ? a*a + b*b <= 9 : a + side <= 4;
        if (depth === 3) return a < 0 ? side <= 2 : a + side <= 4;
        if (depth === 4) return a < 0 ? a*b > 0 || side === 1 : a + side <= 4;
        if (depth === 5) return a < 0 ? side === 1 : a + side <= 4;
        return Math.abs(a) + side <= 4;
    }
    function roomAt(maze, x, z) {
        return maze.roomGrid?.[Math.round(z)]?.[Math.round(x)] ?? null;
    }

    // Playable adaptations of design/layouts.js. Each plan has a protected
    // landing (0), a fork (1), six encounter sites, and the lower gate (8).
    // A stroke joins its sites in order. The even sites 2,4,6 host treasure.
    // Keep the 31-cell campaign plans separate from the scalable maze below.
    const plans = [
        // Numeric knots are room sites. Coordinate knots bend the floor
        // between sites, so the shape no longer follows the room lattice.
        // Wide strokes are navigable galleries, hairlines are shortcuts.
        [24, 'Twin Moons',
            [[4,26],[14,26],[5,18],[4,10],[11,5],[22,24],[26,17],[26,10],[19,5]],
            [[1,[11,22],2,[3,14],3,[7,5],4,[15,13],5,[24,23],6,[28,14],7,[25,6],8],
             [1,[14,19],[15,13],[18,8],8]]],
        [2, 'The Drowned Harp',
            [[4,5],[14,5],[7,13],[11,22],[19,26],[26,20],[21,13],[14,14],[26,5]],
            [[1,[11,9],2,3,[15,26],4,5,[28,12],8],
             [1,[20,6],8],[1,7,3],[1,6,4],[[20,6],6,5],[[24,6],5],[2,7,6]]],
        [1, 'Nautilus Keep',
            [[4,24],[14,24],[24,22],[26,12],[21,4],[10,5],[4,13],[11,16],[19,13]],
            [[1,[20,26],2,[27,18],3,[25,7],4,[15,3],5,[5,8],6,[6,17],7,[12,11],[16,9],8],
             [1,7],[2,8],[6,[8,11],[12,11]]]],
        [3, 'Antler Wood',
            [[4,15],[14,15],[12,4],[19,7],[26,4],[11,26],[19,23],[26,26],[26,15]],
            [[1,[18,16],[22,14],8],
             [1,[15,10],3,4],[[15,10],2],[[15,10],[10,7],[9,4]],[3,[23,10],[28,9]],
             [1,[14,20],6,7],[[14,20],5],[6,[23,20],[28,21]],[6,[18,28]],[1,[19,12],8]]],
        [4, 'The Unblinking Eye',
            [[4,15],[15,15],[7,8],[15,4],[23,8],[7,22],[15,26],[23,22],[26,15]],
            [[1,[11,10],2,[10,5],3,[20,5],4,[26,11],8,[26,19],7,[20,25],6,[10,25],5,[11,20],1],
             [1,8],[3,1,6],[4,[21,15],7]]],
        [36, 'The Glass Kite',
            [[4,26],[15,26],[5,17],[6,8],[15,15],[25,25],[26,15],[24,6],[15,4]],
            [[1,2,3,8],[1,5,6,7,8],[1,4,8],[2,4,6]]],
        [7, 'Moonflower Chapel',
            [[4,15],[15,15],[5,5],[15,4],[25,6],[6,25],[15,26],[25,24],[26,15]],
            [[1,2,3,4,1],[1,5,6,7,1],[4,8,7]]],
        [11, 'Barrows of the Herd',
            [[4,7],[15,7],[23,4],[26,12],[19,16],[26,23],[15,26],[6,24],[7,15]],
            [[1,2,3,4,5,6,7,8],[1,4,8],[3,5]]],
        [16, 'Halo of Embers',
            [[4,4],[15,4],[7,12],[5,20],[12,26],[23,6],[26,14],[26,22],[19,25]],
            [[1,2,3,4,8],[1,5,6,7,8]]],
        [18, 'Crown of Thorns',
            [[4,5],[15,5],[4,15],[5,25],[16,26],[26,22],[15,15],[23,13],[26,4]],
            [[1,2,3,4,5,8],[1,6,7,8],[1,8],[2,6,4],[5,7]]]
    ];

    // Leave a room along its clear central aisle, then bow the passage
    // between the two mouths. At diagonal steps, open both inside corners
    // for a wider curve instead of a succession of one-tile right angles.
    function passageBetween(grid, roomGrid, source, target, rng, approach, fork) {
        const ax = target.cx - source.cx, az = target.cz - source.cz;
        const landing = source.kind === 'arrival';
        // The two wings can loop back alongside the landing, but they
        // must leave the fork on another axis to keep the gate intact.
        const reverse = source === fork && ax * approach[0] + az * approach[1] < 0;
        const dx = (reverse ? !approach[0] : Math.abs(ax) > Math.abs(az)) ? Math.sign(ax) : 0;
        const dz = dx ? 0 : Math.sign(az);
        const sx = source.cx + 3 * dx, sz = source.cz + 3 * dz;
        const vx = ax - 6 * dx, vz = az - 6 * dz;
        const length = Math.hypot(vx, vz);
        const bow = landing ? 0 : (rng() < .5 ? -1 : 1) * Math.min(length * .37, .8 + 1.5 * rng());
        const steps = Math.ceil(length * 2);
        const cells = [];
        function open(x, z) {
            grid[z][x] = 0;
            if (!roomGrid[z][x] && (!landing || Math.abs(x-source.cx)+Math.abs(z-source.cz) >= 5)) cells.push([x,z]);
        }
        let x = sx, z = sz;
        for (let i=1; i<=steps; i++) {
            const t = i / steps, k = 4 * t * (1-t) * bow / length;
            const u = Math.round(sx + t*vx - k*vz), v = Math.round(sz + t*vz + k*vx);
            if (x === u && z === v) continue;
            if (x !== u && z !== v) { open(x,v); open(u,z); }
            open(u,v);
            x = u; z = v;
        }
        return cells;
    }

    // Sample the continuous ink stroke, opening a disc at each point.
    // The inset keeps the outer retaining wall intact after a rotation.
    function carveStroke(grid, knots, width) {
        for (let i=0; i<knots.length-1; i++) {
            const a=knots[i-1] || knots[i], b=knots[i], c=knots[i+1], d=knots[i+2] || c;
            const steps=Math.ceil(4*Math.hypot(c[0]-b[0],c[1]-b[1]));
            for(let k=0;k<=steps;k++){
                const t=k/steps;
                // Catmull-Rom through the exact encounter sites.
                const at=j=>b[j]+.5*t*(c[j]-a[j]+t*(2*a[j]-5*b[j]+4*c[j]-d[j]+t*(3*(b[j]-c[j])+d[j]-a[j])));
                const x=at(0),z=at(1);
                for(let u=Math.max(1,Math.ceil(x-width));u<=Math.min(grid.length-2,x+width);u++)
                    for(let v=Math.max(1,Math.ceil(z-width));v<=Math.min(grid.length-2,z+width);v++)
                        if((u-x)**2+(v-z)**2<=width*width)grid[v][u]=0;
            }
        }
    }
    // Walk the exposed tile edges with open floor on the right. At a
    // diagonal contact, hug the same tile instead of cutting across a wall.
    // Coordinates are in tiles with integer cell centers, as in the pathfinder.
    function wallContours(grid) {
        const stride=grid.length+1, steps=[1,stride,-1,-stride];
        const edges=new Uint8Array(stride*stride), loops=[];
        for(let z=1;z<grid.length-1;z++)for(let x=1;x<grid.length-1;x++){
            if(grid[z][x])continue;
            const p=z*stride+x;
            if(grid[z-1][x])edges[p]|=1;
            if(grid[z][x+1])edges[p+1]|=2;
            if(grid[z+1][x])edges[p+stride+1]|=4;
            if(grid[z][x-1])edges[p+stride]|=8;
        }
        for(let start=0;start<edges.length;start++)while(edges[start]){
            let p=start,dir=31-Math.clz32(edges[p]);
            const ring=[];
            do{
                ring.push([p%stride-.5,Math.floor(p/stride)-.5]);
                edges[p]&=~(1<<dir);
                p+=steps[dir];
                if(edges[p]&(1<<((dir+1)%4)))dir=(dir+1)%4;
                else if(!(edges[p]&(1<<dir)))dir=(dir+3)%4;
            }while(p!==start);
            // Relax long staircases more than isolated corners. Limit the
            // shift to retain cover, narrow passages and small rock islands.
            const n=ring.length;
            let points=ring;
            for(let pass=0;pass<3&&n>6;pass++){
                points=points.map(([x,z],i)=>{
                    const a=points[(i+n-1)%n],b=points[(i+1)%n];
                    const dx=(a[0]+2*x+b[0])*.25-ring[i][0],dz=(a[1]+2*z+b[1])*.25-ring[i][1];
                    const scale=Math.min(1,.30/(Math.hypot(dx,dz)||1));
                    return [ring[i][0]+dx*scale,ring[i][1]+dz*scale];
                });
            }
            // Chaikin subdivision gives the map, mesh and collider exactly
            // the same polyline. No duplicate endpoint or zero-length seam.
            for(let pass=0;pass<2;pass++){
                const finer=[];
                for(let i=0;i<points.length;i++){
                    const a=points[i],b=points[(i+1)%points.length];
                    finer.push([.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],
                        [.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]]);
                }
                points=finer;
            }
            loops.push(points);
        }
        return loops;
    }
    function dungeon(size, seed, depth = 1) {
        if (!Number.isInteger(size) || size < 19 || size > 51 || size % 2 === 0) throw new Error('Dungeon size must be odd, from 19 to 51.');
        const rng = random(seed + '-architecture'), grid = Array.from({ length: size }, () => Array(size).fill(1));
        const roomGrid = grid.map(() => Array(size).fill(null));
        const veins = random(seed + '-veins');
        const rooms = [], doors = [], stride = Math.floor((size - 2) / 3), center = (size - 1) / 2;
        const radius = Math.floor((stride - 3) / 2);
        const approach = directions[Math.floor(rng() * 4)].slice();
        const turn = rng() < 0.5 ? -1 : 1;
        // Mirror and rotate the plan. Local +u is always the initial direction.
        const [dx, dz] = approach;
        const tile = (u, v) => [center + dx * u - dz * v * turn, center + dz * u + dx * v * turn];
        const wing = () => stride + (stride >= 8 ? Math.floor(rng() * 3) - 1 : 0);
        const columns = [-stride, 0, wing()], rows = [-wing(), 0, wing()];
        // Introduce the district through its first encounter. Deeper cycles
        // swap the approach with a related room, keeping the full roster.
        const kinds = ['gallery', 'chapel', 'cistern', 'foundry', 'barracks', 'mine'];
        const cycle = Math.floor((depth-1)/5);
        const approachKind = (cycle % 2 ? ['barracks','mine','gallery','hall','foundry'] :
            ['hall','cistern','foundry','mine','chapel'])[(depth-1)%5];
        if (approachKind !== 'hall') kinds[kinds.indexOf(approachKind)] = 'hall';
        // Shift the next circuit by three places so a returning layout has a
        // different district, approach encounter and lighting each chapter.
        const circuitNumber = Math.floor((depth - 1) / plans.length);
        const plan = size === 31 ? plans[(depth - 1 + 3*circuitNumber) % plans.length] : null;
        const illustrated = plan && [24,2,1,3,4].includes(plan[0]);
        const exitIndex = plan ? 8 : rng() < 0.5 ? 6 : 8;
        for (let i = 0; i < 9; i++) {
            const kind = i === 0 ? 'arrival' : i === 1 ? approachKind : i === exitIndex ? 'descent'
                : kinds.splice(Math.floor(rng() * kinds.length), 1)[0];
            const [u, v] = plan ? [plan[2][i][0] - center, plan[2][i][1] - center]
                : [columns[i % 3], rows[Math.floor(i / 3)]];
            const [cx, cz] = tile(u, v);
            const room = { cx, cz, kind, name: names[kind], cells: [], pillars: [], x1: cx, x2: cx, z1: cz, z2: cz };
            rooms.push(room);
            const flip = rng() < 0.5;
            const satellite = illustrated && i > 1 && i < 8 && kind !== 'hall' && kind !== 'foundry';
            const pupil = plan?.[0] === 4 && i === 1;
            const r = pupil ? 4 : satellite ? 2 : kind === 'arrival' ? Math.min(radius, 3) : radius;
            const aisle = Math.max(1, Math.floor(r / 2));
            const side = veins() < 0.5 ? 1 : -1;
            for (let b = -r; b <= r; b++) {
                // Offset pockets of exposed rock, with a clear spine down the vein.
                const left = Math.ceil(r * (0.35 + 0.65 * rng()));
                const right = Math.ceil(r * (0.35 + 0.65 * rng()));
                for (let a = -r; a <= r; a++) {
                    const xAbs = Math.abs(a), zAbs = Math.abs(b);
                    const [x, z] = tile(u + (flip ? b : a), v + (flip ? a : b));
                    // Keep the two axes clear for doorways and chest locations.
                    if (a && b) {
                        if ((kind === 'hall' || kind === 'foundry') && r >= 3 && xAbs === r - 1 && zAbs === r - 1) {
                            room.pillars.push([x, z]);
                            continue;
                        }
                        if (pupil && a*a + b*b > 20) continue;
                        // Buttressed corners, staggered work bays and an asymmetric apse.
                        if ((kind === 'hall' || kind === 'foundry') && xAbs + zAbs > 2 * r - (kind === 'hall' || a * side > 0 ? 1 : 2)) continue;
                        if (kind === 'arrival' && (plan && r === 3 && depth <= 5
                            ? !landingCell(flip ? b : a, flip ? a : b, depth)
                            : xAbs + zAbs > r + 1)) continue;
                        if (kind === 'gallery' && zAbs > aisle && (xAbs < r - 1 || a * b * side < 0)) continue;
                        if (!pupil && kind === 'chapel' && xAbs > aisle && zAbs > aisle) continue;
                        if (kind === 'cistern' && a * a + b * b > (r + 0.25) ** 2) continue;
                        if (kind === 'barracks' && xAbs > aisle && zAbs % 2 === 0) continue;
                        if (kind === 'mine' && (a < 1 - left || a > right - 1)) continue;
                        if (kind === 'descent' && xAbs + zAbs > r + (b * side > 0 ? 0 : Math.ceil(r / 2))) continue;
                    }
                    grid[z][x] = 0;
                    roomGrid[z][x] = room;
                    room.cells.push([x, z]);
                    room.x1 = Math.min(room.x1, x); room.x2 = Math.max(room.x2, x);
                    room.z1 = Math.min(room.z1, z); room.z2 = Math.max(room.z2, z);
                }
            }
        }
        const start = [rooms[0].cx, rooms[0].cz], exit = [rooms[exitIndex].cx, rooms[exitIndex].cz];
        const necks = [];
        if (plan) {
            if (illustrated) {
                for (const [index,chain] of plan[3].entries()) {
                    const knots=chain.map(k=>Array.isArray(k)?tile(k[0]-center,k[1]-center):[rooms[k].cx,rooms[k].cz]);
                    carveStroke(grid,knots,index===0?1.26:.91);
                }
            }
            for (const chain of illustrated ? [[0,1]] : [[0,1], ...plan[3]]) {
                for (let k=1; k<chain.length; k++) {
                    const from=chain[k-1], to=chain[k];
                    const cells=passageBetween(grid,roomGrid,rooms[from],rooms[to],veins,approach,rooms[1]);
                    if (cells.length) necks.push(cells[Math.floor(cells.length/2)]);
                }
            }
            // A bowed edge can graze a lateral pillar. Keep its foundation
            // solid so the decorative column and collision grid agree.
            for (const room of rooms) for (const [x, z] of room.pillars) grid[z][x] = 1;
        } else {
            // The eight-room circuit runs around the unconnected edge of the
            // landing. Open one or both crosscuts, sometimes turning a treasure
            // room into a side trip by omitting the last stretch of its passage.
            const circuit = [1, 2, 5, 8, 7, 6, 3, 4, 1];
            const links = [[0, 1]];
            // Only the southeast exit can spare a branch without forcing
            // every route through a single intermediate chamber.
            const spur = exitIndex === 8 && rng() < 0.66;
            const skip = spur ? 4 + Math.floor(rng() * 3) : -1;
            for (let i = 0; i < circuit.length - 1; i++) {
                if (i !== skip) links.push([circuit[i], circuit[i + 1]]);
            }
            if (spur) links.push([4, 5], [4, 7]);
            else {
                const shortcut = Math.floor(rng() * 3);
                if (shortcut !== 0) links.push([4, 5]);
                if (shortcut !== 1) links.push([4, 7]);
            }

            for (const [from, to] of links) {
                const source = rooms[from], target = rooms[to];
                const sx = Math.sign(target.cx - source.cx), sz = Math.sign(target.cz - source.cz);
                const length = Math.abs(target.cx - source.cx) + Math.abs(target.cz - source.cz);
                // Cut a winding seam through the gap, joining each room at the
                // ends of its clear axes. Keep the landing's sightline intact.
                const bend = from > 0 && radius >= 2 && veins() < 0.78;
                const offset = bend ? (veins() < 0.5 ? -1 : 1) * (radius >= 3 && veins() < 0.65 ? 2 : 1) : 0;
                const end = bend && length > radius * 2 + 2 && veins() < 0.5 ? -Math.sign(offset) : offset;
                const passage = [];
                let lane = 0;
                for (let k = 1; k < length; k++) {
                    const x = source.cx + k * sx, z = source.cz + k * sz;
                    const next = k < radius || k >= length - radius ? 0 : k < length / 2 ? offset : end;
                    grid[z + sx * lane][x - sz * lane] = 0;
                    while (lane !== next) {
                        lane += Math.sign(next - lane);
                        grid[z + sx * lane][x - sz * lane] = 0;
                    }
                    const px = x - sz * lane, pz = z + sx * lane;
                    if (!roomGrid[pz][px] && (from || k >= 5)) passage.push([px, pz]);
                }
                if (passage.length) necks.push(passage[Math.floor(passage.length / 2)]);
            }
        }
        // Spline crossings have no single midpoint. Use real one-cell
        // throats on the side routes and keep the first sightline clear.
        if (illustrated) {
            for (let z=1; z<size-1; z++) for (let x=1; x<size-1; x++) {
                if (grid[z][x] || roomGrid[z][x] || Math.hypot(x-start[0],z-start[1])<7) continue;
                if ((grid[z-1][x] && grid[z+1][x]) || (grid[z][x-1] && grid[z][x+1])) necks.push([x,z]);
            }
        }
        // Inspect the finished grid so bends and
        // accidental openings never receive a door with a walkable side gap.
        for (const [x, z] of necks) {
            if (grid[z][x] !== 0 || roomGrid[z][x]) continue;
            const axis = grid[z - 1][x] && grid[z + 1][x] && !grid[z][x - 1] && !grid[z][x + 1] ? 'x'
                : grid[z][x - 1] && grid[z][x + 1] && !grid[z - 1][x] && !grid[z + 1][x] ? 'z' : null;
            if (axis && !doors.some(d => Math.hypot(d.x - x, d.z - z) < 6)) doors.push({ x, z, axis, open: false });
        }
        if(plan)grid.contours=wallContours(grid);
        grid.blocked = new Set(doors.map(door => `${door.x},${door.z}`));
        return { size, seed, grid, rooms, roomGrid, doors, start, exit, approach, turn, outward: [0, -1],
            layout: plan?.[1], layoutId: plan ? 'layout-'+String(plan[0]).padStart(2,'0') : undefined };
    }
    function town() {
        // Keep the historic square in place and let two meadows wrap around
        // its eastern and southern edges. Each pair is an inclusive span of
        // open cells. Trace the same banks on the map that we walk in 3D.
        const banks = [
            [3,14], [2,16], [1,17], [1,18], [1,18],
            [1,19], [1,19], [1,19], [1,18], [1,18],
            [1,19], [1,19], [2,19], [2,19], [3,18],
            [3,17], [4,16], [5,15], [7,11]
        ];
        const size = banks.length + 2;
        const grid = Array.from({ length: size }, () => Array(size).fill(1));
        const outline = [];
        for (const [i, [west, east]] of banks.entries()) {
            grid[i + 1].fill(0, west, east + 1);
            outline.push(east + 1, i + 1, east + 1, i + 2);
        }
        for (let i = banks.length - 1; i >= 0; i--) {
            outline.push(banks[i][0], i + 2, banks[i][0], i + 1);
        }
        outline.push(outline[0], outline[1]);
        const buildings = [
            { id: 'workshop', x: 3, z: 4, width: 3, length: 3, height: 5, roof: 0x526e69 },
            { id: 'inn', x: 3, z: 11, width: 5, length: 3, height: 8.4, roof: 0x823f36 },
            { id: 'cottage', x: 11, z: 5.5, width: 3, length: 2, height: 3.6, roof: 0x4c7055 },
            { id: 'house', x: 10.5, z: 11, width: 2, length: 3, height: 6.5, roof: 0x3e546f },
            { id: 'tower', x: 10.5, z: 1.5, width: 2, length: 2, height: 11, roof: 0x3d7777 }
        ];
        for (const b of buildings) {
            b.cells = [];
            for (let z = Math.ceil(b.z - b.length / 2); z < b.z + b.length / 2; z++)
                for (let x = Math.ceil(b.x - b.width / 2); x < b.x + b.width / 2; x++) {
                    grid[z][x] = 1; b.cells.push([x, z]);
                }
        }
        // The inn's lower kitchen wing gives the courtyard an uneven edge.
        for (const [x, z] of [[1, 8], [2, 8], [1, 9], [2, 9]]) { grid[z][x] = 1; buildings[1].cells.push([x, z]); }
        return { size, seed: 'town', grid, outline, buildings, start: [7, 10], exit: [7, 2], outward: [0, -1] };
    }

    const api = { names, openingSeed, planCount:plans.length, themeCount:themes.length, random, generate, dungeon, town, paths, route, closestRoute, routeCorner, smoothRoute, canStand, contourHit, cameraPosition, roomAt, theme };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.MazeWorld = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
