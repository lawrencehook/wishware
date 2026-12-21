// Trace the frontier of explored cells. The room outline still comes from
// the floor itself. A long, narrow corridor gets two clean banks instead
// of a row of overlapping circles. No new cells are marked as visited.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./maze'));
    else root.MapFog=factory(root.MazeWorld);
})(globalThis,function(Maze){
    'use strict';
    // East, south, west and north in canvas coordinates. Each boundary
    // edge keeps the explored side on its right, including holes.
    const dx=[1,0,-1,0],dz=[0,1,0,-1];
    const paths=new WeakMap();
    function trace(path,cells,size,unit){
        const width=size+2,n=width*width;
        const explored=new Uint8Array(n),edges=new Uint8Array(n);
        for(const [x,z] of cells){
            if(Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&z>=0&&x<size&&z<size)
                explored[(z+1)*width+x+1]=1;
        }
        for(let i=width+1;i<n-width;i++){
            if(!explored[i])continue;
            if(!explored[i-width])edges[i]|=1;
            if(!explored[i+1])edges[i+1]|=2;
            if(!explored[i+width])edges[i+width+1]|=4;
            if(!explored[i-1])edges[i+width]|=8;
        }
        const step=[1,width,-1,-width];
        const fringe=.16*unit,half=unit/2;
        // A midpoint lies just beyond the side of the cell. Round each
        // turn with a quadratic, coalescing straight runs into one segment.
        for(let start=0;start<n;start++)while(edges[start]){
            const first=31-Math.clz32(edges[start]);
            let at=start,d=first,straight=false;
            let x=(start%width-1)*unit,z=(Math.floor(start/width)-1)*unit;
            path.moveTo(x+dx[d]*half+dz[d]*fringe,z+dz[d]*half-dx[d]*fringe);
            do {
                edges[at]&=~(1<<d);
                at+=step[d];x+=dx[d]*unit;z+=dz[d]*unit;
                const choices=edges[at]|(at===start?1<<first:0);
                // Two corners meeting diagonally should join without a
                // crack. Prefer the left turn at a four-way junction.
                const left=(d+3)%4;
                const turn=choices&(1<<left)?left:choices&(1<<d)?d:(d+1)%4;
                if(turn!==d){
                    if(straight)path.lineTo(x-dx[d]*half+dz[d]*fringe,z-dz[d]*half-dx[d]*fringe);
                    path.quadraticCurveTo(x+(dz[d]+dz[turn])*fringe,z-(dx[d]+dx[turn])*fringe,
                        x+dx[turn]*half+dz[turn]*fringe,z+dz[turn]*half-dx[turn]*fringe);
                }
                straight=turn===d;
                d=turn;
            }while(at!==start||d!==first);
            path.closePath();
        }
        return path;
    }
    // Store a single compass path and one journal path per live floor.
    // Looking around or changing zoom doesn't copy a full-floor bitmap.
    function mask(maze,cells,unit,cx,cz){
        if(typeof Path2D!=='function')return null;
        let entry=paths.get(maze);
        if(!entry){
            entry={};
            paths.set(maze,entry);
        }
        const id=cx==null?'journal':'compass',last=entry[id],seen=maze.visited;
        if(last && seen===last.seen && seen?.size===last.count &&
            last.unit===unit && last.cx===cx && last.cz===cz)return last.path;
        const path=trace(new Path2D(),cells,maze.size,unit);
        entry[id]={path,seen,count:seen?.size,cx,cz,unit};
        return path;
    }
    // A curved bank can be walkable even when its nearest tile centre
    // sits inside stone. Cast from the real eye, just as arrows do. Mark
    // the first wall or closed door itself, never floor hidden beyond it.
    function visible(grid,eye,point){
        const cell=3.2, hit=Maze.contourHit(grid,eye,point,cell);
        if(hit===Infinity)return true;
        // Curved faces such as the pressure drum can sit between two
        // sample centres. A half-diagonal still belongs to the near face.
        const dx=(point.x-eye.x)*(1-hit),dz=(point.z-eye.z)*(1-hit);
        if(dx*dx+dz*dz>cell*cell*.5+1e-9)return false;
        const x=Math.round(point.x/cell),z=Math.round(point.z/cell);
        return grid[z]?.[x]!==0 || !!grid.blocked?.has(x+','+z);
    }
    return {mask,trace,visible};
});
