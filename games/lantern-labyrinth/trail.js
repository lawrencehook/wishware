/* Opt-in guide for the explored map and the minimap. */
(function (root) {
    'use strict';
    const commonJS = typeof module !== 'undefined' && module.exports;
    const Maze = commonJS ? require('./maze.js') : root.MazeWorld;
    const routes = new WeakMap();
    const CELL = 3.2;

    function draw(ctx, maze, position, unit, home = false, chests = null) {
        if (!maze.visited?.size || maze.seed === 'town') return;
        const x = Math.round(position.x / CELL), z = Math.round(position.z / CELL);
        if (!maze.visited.has(x + ',' + z)) return;
        const claimed = chests ? chests.filter(c => c.state === 'open').length : -1;
        // Fog and door state are read
        // live so opening a door while standing still immediately updates both maps.
        let cached = routes.get(maze);
        if (!cached || cached.claimed !== claimed || cached.x !== x || cached.z !== z || cached.home !== home || (cached.frontier && maze.visited.has(cached.frontier)) || cached.seen !== maze.visited.size || cached.doors !== maze.grid.blocked?.size) {
            // For the return trip, prefer walked passages even when a shorter unexplored path exists.
            const grid = home ? maze.grid.map((row, j) => row.map((c, i) => maze.visited.has(i + ',' + j) ? c : 1)) : maze.grid;
            let cells;
            if (chests) {
                const options = chests.filter(c => c.state !== 'open')
                    .map(c => Maze.route(grid, [x, z], [Math.round(c.x / CELL), Math.round(c.z / CELL)]))
                    .filter(path => path.length);
                cells = options.sort((a, b) => a.length - b.length)[0] || [];
            } else cells = Maze.route(grid, [x, z], home ? maze.start : maze.exit);
            const fog=cells.findIndex(c=>!maze.visited.has(c.join(',')));
            const frontier=fog<0?null:cells[fog].join(',');
            const visible=fog<0?cells:cells.slice(0,fog);
            const points=Maze.smoothRoute(maze.grid,visible,maze.visited);
            cells=points.slice(0,1);
            for(let i=1;i<points.length;i++){
                const [a,b]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-a,v-b));
                for(let j=1;j<=n;j++)cells.push([a+(u-a)*j/n,b+(v-b)*j/n]);
            }
            cached = { x, z, home, claimed, seen: maze.visited.size, cells, frontier, fog:fog>=0, doors:maze.grid.blocked?.size };
            routes.set(maze, cached);
        }
        const cells = cached.cells;
        if (cells.length < 2) return;
        ctx.save();
        ctx.lineWidth = unit * 0.09;
        ctx.strokeStyle = '#47301d';
        for (let i = 1; i < cells.length; i++) {
            const [cx, cz] = cells[i], key = cx + ',' + cz;
            const [px, pz] = cells[i - 1];
            const u = (cx + 0.5) * unit, v = (cz + 0.5) * unit;
            ctx.fillStyle = chests ? '#ff9eaf' : home ? '#86f5db' : '#ffdf85';
            ctx.beginPath();
            ctx.arc(u + (px - cx) * unit / 2, v + (pz - cz) * unit / 2, unit * 0.124, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            if (!cached.fog && i === cells.length - 1) break; // Preserve the stairs icon.
            ctx.beginPath();
            if (maze.grid.blocked?.has(key)) {
                const r = unit * 0.37;
                ctx.fillStyle = '#ff9b36';
                ctx.moveTo(u, v - r); ctx.lineTo(u + r, v);
                ctx.lineTo(u, v + r); ctx.lineTo(u - r, v); ctx.closePath();
            } else {
                ctx.arc(u, v, unit * 0.16, 0, Math.PI * 2);
            }
            ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }
    if (commonJS) module.exports = { draw };
    else root.Trail = { draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
