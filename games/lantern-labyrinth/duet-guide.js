// Optional helper for either seat. This reads only the public view and
// emits one normal movement/use input per tick, just like a keyboard.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./duet-world'));
    else root.DuetGuide=factory(root.DuetWorld);
})(globalThis,function(D){
    'use strict';
    const {town,room}=D.layout;
    // A handoff can happen inside the inn, on the wrong side of the
    // fountain or far out in the meadow. When sight of a bell is blocked,
    // cache a route through the actual ground collision cells to its door.
    const stride=town.cell/8,width=town.exterior.length*8;
    const paths=new Map();
    let walk;
    function clear(a,b){
        const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.2);
        for(let j=1;j<steps;j++){
            if(!D.canStand('town',a.x+(b.x-a.x)*j/steps,a.z+(b.z-a.z)*j/steps))return false;
        }
        return true;
    }
    const point=k=>({x:k%width*stride,z:Math.floor(k/width)*stride});
    const cell=p=>Math.round(p.x/stride)+Math.round(p.z/stride)*width;
    function field(goal){
        const root=cell(goal);
        if(paths.has(root))return paths.get(root);
        if(!walk){
            // Rasterize conservative bounds once. Check each shortcut
            // against the real collision math before following it.
            walk=new Uint8Array(width*width).fill(1);
            function block(x,z,w,d){
                const left=Math.ceil((x-w/2-D.radius)/stride),right=Math.floor((x+w/2+D.radius)/stride);
                const top=Math.ceil((z-d/2-D.radius)/stride),bottom=Math.floor((z+d/2+D.radius)/stride);
                for(let v=Math.max(0,top);v<=bottom&&v<width;v++)
                    walk.fill(0,v*width+Math.max(0,left),v*width+Math.min(width,right+1));
            }
            town.exterior.forEach((row,z)=>row.forEach((wall,x)=>{
                if(wall)block(x*town.cell,z*town.cell,town.cell,town.cell);
            }));
            for(const {x,z,w,d} of town.walls)block(x,z,w,d);
        }
        const back=new Int32Array(walk.length).fill(-1),queue=new Int32Array(walk.length);
        queue[0]=back[root]=root;
        let count=1;
        const offsets=[-1,1,-width,width];
        for(let j=0;j<count;j++)for(const offset of offsets){
            const k=queue[j]+offset;
            if(walk[k]&&back[k]===-1){
                back[k]=queue[j];
                queue[count++]=k;
            }
        }
        paths.set(root,back);
        return back;
    }
    function townPoint(p,goal){
        // The main promenade and the street between the bells are open.
        // A normal demonstration never needs to build the fallback grid.
        if(p.x<=29&&p.z>=4&&((p.x>=20.4&&p.z<=40&&goal.x>=20.4)||
            (p.x>=15&&p.z<=18.9&&goal.z<=18.9)))return goal;
        if(Math.hypot(goal.x-p.x,goal.z-p.z)<12&&clear(p,goal))return goal;
        const back=field(goal),base=cell(p);
        let nearest=-1,best=Infinity;
        for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
            const k=base+x+z*width;
            if(back[k]<0)continue;
            const q=point(k),d=Math.hypot(q.x-p.x,q.z-p.z);
            if(d<best&&clear(p,q)){nearest=k;best=d}
        }
        if(nearest===-1)return goal;
        const ahead=[nearest];
        while(ahead.length<11&&back[nearest]!==nearest)ahead.push(nearest=back[nearest]);
        while(ahead.length>1){
            const q=point(ahead.pop());
            if(clear(p,q))return q;
        }
        return point(ahead[0]);
    }
    const direction=(x=0,z=0,use=false)=>{
        const d=Math.max(1e-6,Math.hypot(x,z));
        return {x:x/d,z:z/d,use};
    };
    function step(s,i){
        const p=s.players[i],q=s.players[1-i];
        if(!p?.hp||s.paused||s.reset||s.phase==='won')return direction();
        const travel=(target,act=true,range=.78)=>{
            const point=s.phase==='town'?townPoint(p,target):D.waypoint(p,target,s.doorOpen);
            if(point===target&&Math.hypot(p.x-target.x,p.z-target.z)<range)
                return direction(0,0,act&&s.tick%5===0);
            const x=point.x-p.x,z=point.z-p.z,d=Math.max(D.speed/D.hz,Math.hypot(x,z));
            return {x:x/d,z:z/d,use:false};
        };
        if(s.phase==='town'){
            if(s.bells.includes(i))return travel(town.passage,!s.votes[i]&&!s.bells.includes(-1));
            const bell=s.bells[i]===-1?i:1-i;
            // Stay in the walking lane until just past the fountain.
            if(bell===0&&p.z>18.9&&p.x>20.4&&p.x<29)return travel({x:20.9,z:18.3},false,.14);
            return travel(town.bells[bell]);
        }
        if(!q.hp)return travel(q);
        const e=s.enemy;
        if(e.lureBy===i){
            // Let the sentinel commit before sidestepping the first strike.
            if(e.lure>6&&!e.tell&&!e.cooldown)return direction();
            // Loop around the west pool while the other ranger works.
            // A continuous tangent keeps the locked strike behind us.
            const x=(p.x-2.74)/1.64,z=(p.z-7)/3.41,k=1.7*(1-Math.hypot(x,z));
            return direction(1.64*(-z+k*x),3.41*(x+k*z));
        }
        if(s.doorOpen)return travel(room.chest);
        if(e.lureBy===1-i)return travel(room.winch,e.x<=room.line);
        if(i===0)return travel(room.lure);
        // Wait outside the sentinel's notice until the bell sounds.
        return travel({x:12.25,z:10.24},false,.28);
    }
    return {step};
});
