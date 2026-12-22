// One pressure main in a clear bend beside each Twin Moons coffer. Its
// painted relief goes into that coffer's static mesh at floor build time.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.PumpMains=factory();
})(globalThis,function(){
    'use strict';
    const pi=Math.PI;
    const ink=0x101d2e,slate=0x2b4051,blue=0x456475,copper=0xa85e3a,rust=0x64392d,
        brass=0xdf9951,gold=0xffd690,green=0x356664,teal=0x439b94,glass=0x83d7ca;
    const roomNames=['mine','gallery','cistern','foundry','chapel','barracks'];

    function plan(run,walls,world){
        if(run.depth!==1||run.maze.layoutId!=='layout-24'||!run.maze.grid.contours)return;
        const seats=[],plans=new Map();
        // mountWall groups stay at the contact point after their children
        // become instances. The hoist, doorways and sconces also need room.
        for(const o of world.children){
            if(o.isGroup)seats.push({x:o.position.x,z:o.position.z,r:2.11});
            if(o.userData.spans&&o.geometry){
                // Feet of VaultCraft's archways, including the slanted ones.
                const a=o.geometry.attributes.position;
                for(let i=0;i<a.count;i++)if(a.getY(i)<.1)
                    seats.push({x:a.getX(i),z:a.getZ(i),r:.49});
            }
        }
        for(const p of run.maze.doors)seats.push({x:p.x*3.2,z:p.z*3.2,r:3.2});
        const free=(x,z,r)=>!seats.some(q=>(q.x-x)**2+(q.z-z)**2<(q.r+r)**2);
        // Walk the exact path used by contourWalls. Keep every turn. At
        // corners the two offset faces meet at the same mitered vertex.
        function wing(path,i,t,sign){
            const points=[];
            let u=0,p=path[i];
            while(u<4.5){
                let step=Math.min(.23,4.5-u,sign>0?p.length-t:t);
                const x=p.x+(t+sign*step)*p.dx,z=p.z+(t+sign*step)*p.dz;
                if(!free(x,z,.27))break;
                t+=sign*step;u+=step;
                if(Math.abs(t-(sign>0?p.length:0))>1e-6)continue;
                const j=(i+sign+path.length)%path.length,q=path[j];
                const d=p.dx*q.dx+p.dz*q.dz;
                if(d<.78)break;
                points.push({x,z,u:sign*u,nx:-(p.dz+q.dz)/(1+d),nz:(p.dx+q.dx)/(1+d)});
                i=j;p=q;t=sign>0?0:p.length;
            }
            if(!points.length||u-Math.abs(points.at(-1).u)>.01)
                points.push({x:p.x+t*p.dx,z:p.z+t*p.dz,u:sign*u,nx:-p.dz,nz:p.dx});
            return points;
        }
        for(const chest of run.chests){
            if(!roomNames.includes(chest.room.kind))continue;
            let best,score=-Infinity;
            for(const wall of walls)for(const {path,i} of wall.userData.arcs||[]){
                const p=path[i];
                if(p.length<2.12)continue;
                const steps=Math.ceil((p.length-2.12)/1.64);
                for(let j=0;j<=steps;j++){
                    const t=1.06+(p.length-2.12)*(steps?j/steps:.5);
                    const x=p.x+t*p.dx,z=p.z+t*p.dz;
                    const dx=x-chest.x,dz=z-chest.z,d=Math.hypot(dx,dz);
                    const facing=(dx*p.dz-dz*p.dx)/d;
                    if(d<6.5||d>17||facing<.4||!free(x,z,1.06))continue;
                    if(!run.clearLine(chest,{x:x-p.dz*.15,z:z+p.dx*.15}))continue;
                    const left=wing(path,i,t,-1),right=wing(path,i,t,1);
                    const a=-left.at(-1).u,b=right.at(-1).u;
                    if(Math.min(a,b)<1.23)continue;
                    // Favor the open flank across the latch, visible when
                    // approaching the treasure from its hinged-chest view.
                    const value=.44*(a+b)+2*facing-2.5*dz/d+.52*dx/d-.24*Math.abs(d-11)-
                        1.7*Math.abs(Math.abs(dx/d)-.57);
                    if(value<=score)continue;
                    const center={x,z,u:0,nx:-p.dz,nz:p.dx};
                    best={...center,knots:[...left.reverse(),center,...right],draw};
                    score=value;
                }
            }
            if(best){
                plans.set(chest,best);
                for(const q of best.knots)seats.push({...q,r:4.8});
            }
        }
        return plans;
    }

    function view(run,plans,id){
        if(!plans||!id?.startsWith('main-'))return;
        for(const [chest,p] of plans){
            if(id!=='main-'+chest.room.kind)continue;
            let best,score=-Infinity,clear=false;
            const valve={x:p.x+p.nx*.17,z:p.z+p.nz*.17};
            function consider(x,z,d,t){
                if(d<3.6||!run.canStand(x,z,.35)||!run.clearLine({x,z},valve))return;
                let gap=2;
                for(const e of run.enemies)gap=Math.min(gap,Math.hypot(e.x-x,e.z-z)-e.notice);
                const local=run.maze.roomGrid?.[Math.round(z/3.2)]?.[Math.round(x/3.2)]===chest.room;
                const value=gap+(local?12:0)+(gap>0?8:0)-.18*Math.abs(d-6.4)-.12*Math.abs(Math.abs(t)-1.3);
                if(value>score){
                    best={x,z,angle:Math.atan2(x-p.x,z-p.z),pitch:Math.atan2(1.16,Math.hypot(d,t))};
                    clear=local&&gap>0;
                    score=value;
                }
            }
            for(const d of [6.4,5.1,7.6,8.7,9.2])for(const t of [1.3,-1.3,0,2.6,-2.6,4,-4,4.4,-4.4])
                consider(p.x+d*p.nx+t*p.nz,p.z+d*p.nz-t*p.nx,d,t);
            // A shuffled room may have a patrol directly under the valve.
            // In those trials back up to a clear tile in the same chamber.
            if(!clear)for(const [u,v] of chest.room.cells)for(const dx of [0,-1.3,1.3])for(const dz of [0,-1.3,1.3]){
                const x=u*3.2+dx,z=v*3.2+dz;
                consider(x,z,p.nx*(x-p.x)+p.nz*(z-p.z),p.nz*(x-p.x)-p.nx*(z-p.z));
            }
            return best;
        }
    }

    function draw({vertex,faces},chest,wet){
        const {kind}=chest.room;
        const mine=kind==='mine'||kind==='gallery',dial=kind==='cistern'||kind==='foundry';
        const enamel=dial?teal:mine?copper:0x6e5486;
        const level=kind==='chapel'?2.33:2.14;
        const contact=y=>Math.min(1,.42+.54*y,.4+.46*(6-y));
        let seat=this;
        const at=(u,y,v,c,k=1)=>vertex(seat.x-chest.x+seat.nz*u+seat.nx*v,
            y,seat.z-chest.z-seat.nx*u+seat.nz*v,c,k*contact(y));
        const quad=(a,b,c,d)=>faces.push(a,b,c,c,d,a);

        // The ends turn into the masonry. The seam at every bend uses
        // shared vertices so the brass highlight can't open into a slit.
        let previous;
        const left=this.knots[0].u,right=this.knots.at(-1).u;
        for(const q of this.knots){
            const y=3.93-.053*q.u;
            const end=q.u===left||q.u===right;
            const row=[];
            for(const [h,v,c,k] of [[-.405,.008,ink,.59],[-.222,.016,ink,.94],[-.19,.055,rust,.75],
                [-.085,.105,copper,.78],[.071,.131,copper,1.04],[.123,.108,brass,1.12],
                [.148,.099,copper,1.02],[.194,.05,green,.82],[.22,.014,ink,.91]]){
                const r=end?.012:v;
                row.push(vertex(q.x-chest.x+q.nx*r,y+h,q.z-chest.z+q.nz*r,c,end?k*.59:k));
            }
            if(previous)for(let i=1;i<row.length;i++)
                quad(previous[i-1],row[i-1],row[i],previous[i]);
            previous=row;
        }
        // All upright work is on one straight piece of wall, including
        // backplates, so no chord can project over an inside corner.
        function patch(v,c,points){
            const indices=points.map(([u,y,k])=>at(u,y,v,c,k));
            const [[x,y],[a,b],[l,m]]=points,ccw=(a-x)*(m-y)>(b-y)*(l-x);
            for(let i=2;i<indices.length;i++)
                faces.push(indices[0],indices[ccw?i-1:i],indices[ccw?i:i-1]);
        }
        function bar(x,y,w,h,v,c){
            patch(v,c,[[x-w,y-h,.68],[x+w,y-h,.58],[x+w,y+h,.91],[x-w,y+h,1.1]]);
        }
        function hoop(x,y,outer,inner,v,c,n=24){
            const a=[],b=[];
            for(let i=0;i<n;i++){
                const t=2*i*pi/n,dx=Math.cos(t),dy=Math.sin(t),gain=.84+.24*dy-.17*Math.sin(t*3);
                a.push(at(x+outer*dx,y+outer*dy,v,c,gain));
                if(inner)b.push(at(x+inner*dx,y+inner*dy,v,c,gain*.8));
            }
            const center=inner?0:at(x,y,v,c);
            for(let i=0;i<n;i++){
                const j=(i+1)%n;
                if(inner)quad(a[i],a[j],b[j],b[i]);
                else faces.push(a[i],a[j],center);
            }
        }
        // Anchor both ends in the vault. The outer collar fits entirely
        // on the last planar face. Unroll a narrow strap to the ceiling.
        for(const reverse of [false,true]){
            const tip=this.knots.at(reverse?-1:0),prev=this.knots.at(reverse?-2:1);
            const sign=reverse?1:-1,d=tip.u-prev.u,r=Math.min(.4,.454*Math.abs(d));
            const nx=(prev.z-tip.z)/d,nz=(tip.x-prev.x)/d;
            seat={x:tip.x-nz*sign*r,z:tip.z+nx*sign*r,nx,nz};
            const y=3.93-.053*tip.u;
            bar(0,(6+y)/2,r*.46,(6-y)/2,.013,ink);
            bar(.017,(6+y)/2,r*.31,(6-y)/2,.024,green);
            for(const h of [y+.67,5.72]){
                bar(0,h,r*.57,.104,.033,rust);
                bar(0,h+.046,r*.53,.038,.039,brass);
            }
            hoop(0,y,r,0,.065,ink,12);
            hoop(0,y,r*.91,0,.092,copper,12);
            hoop(0,y,r*.79,0,.14,brass,12);
            hoop(0,y,r*.633,0,.149,rust,12);
            hoop(0,y,r*.433,0,.155,slate,8);
            hoop(0,y,r*.26,0,.16,brass,6);
        }
        seat=this;
        // A dark runoff stain under the valve. Uneven ledges show where
        // the water used to reach, even on a visit before the first build.
        for(let i=-3;i<=3;i++){
            const x=i*.141,h=.46+.35*Math.cos(i*4);
            patch(.008,slate,[[x-.078,level],[x-.025,h,.92],[x+.107,level-.059,.67]]);
            patch(.012,green,[[x-.048,1.58],[x-.021,h+.156,.73],[x+.043,1.56,.91]]);
        }
        if(dial){
            // An old measuring staff alongside the pipe.
            bar(-.825,2.43,.138,1.96,.033,ink);
            for(let i=0;i<12;i++){
                const y=.69+i*.298;
                bar(-.825,y,.103,.143,.04,i%2?green:0xc3d2b5);
                bar(-.863,y,.059,.021,.044,ink);
            }
        }else if(mine){
            for(const s of [-1,1]){
                bar(.776*s,2.17,.111,2.16,.031,rust);
                bar(.757*s,2.29,.068,2.03,.04,0x955336);
                patch(.049,copper,[[.84*s,2.7],[.693*s,2.54],[.071*s,3.31],[.174*s,3.45]]);
                for(const y of [.48,2.72,3.26])bar(.776*s,y,.137,.077,.053,slate);
            }
            bar(0,3.43,1.01,.103,.057,copper);
        }else{
            // The mantle borrows eight blue and plum lancets from the rose.
            hoop(0,level,.958,0,.021,ink);
            for(let i=0;i<8;i++){
                const t=i*pi/4,dx=Math.cos(t),dy=Math.sin(t);
                const p=(a,b)=>[dx*a-dy*b,level+dy*a+dx*b];
                patch(.026,i%2?enamel:teal,[p(.61,0),p(.753,-.177),p(.916,0),p(.753,.177)]);
                patch(.031,i%2?0xa08bad:glass,[p(.736,0),p(.759,-.079),p(.873,0)]);
            }
        }

        // A shadow edge, enamel barrel, two bands of worn metal and a
        // broad socket that carries the supply line up to the ceiling.
        bar(0,3.47,.285,2.53,.048,ink);
        bar(0,3.49,.209,2.51,.074,green);
        bar(-.063,3.5,.094,2.5,.088,teal);
        bar(-.087,3.5,.023,2.5,.094,0x9ec0a0);
        for(const y of [1.05,3.13,3.68,4.17,5.46]){
            bar(0,y,.312,.116,.11,rust);
            bar(0,y+.037,.305,.071,.117,brass);
            bar(-.067,y+.064,.086,.018,.122,gold);
        }
        // Eight spokes, one worn grip, a brass spindle. The valve only
        // turns between expeditions, when the restored supply is visible.
        hoop(0,level,.676,0,.128,ink);
        hoop(0,level,.639,.52,.141,copper);
        hoop(0,level,.622,.593,.146,gold);
        for(let i=0;i<8;i++){
            const t=pi*(i+(wet?.5:0))/4,dx=Math.cos(t),dy=Math.sin(t);
            const p=(a,b)=>[dx*a-dy*b,level+dy*a+dx*b];
            patch(.149,i?brass:enamel,[p(.16,-.052),p(.544,-.028),p(.544,.028),p(.16,.052)]);
        }
        hoop(0,level,.213,0,.153,copper,8);
        hoop(0,level,.167,0,.157,gold,8);
        hoop(0,level,.113,0,.163,wet?glass:enamel,6);

        if(wet){
            patch(.074,teal,[[-.105,1.02],[-.069,.27],[.087,.266],[.073,1.02]]);
            patch(.079,glass,[[-.056,.99],[-.028,.291],[.011,.81],[.004,.99]]);
            patch(.087,teal,[[-.12,.311],[-.315,.421],[-.092,.35],[.043,.31]]);
            patch(.088,glass,[[.02,.318],[.149,.431],[.251,.453],[.118,.352]]);
            for(const [x,y] of [[-.294,.49],[.28,.416],[.182,.515]])hoop(x,y,.019,0,.093,glass,5);
        }
        patch(.016,ink,[[-.62,.017],[-.41,.315],[.41,.315],[.62,.017]]);
        bar(0,.274,.454,.044,.032,green);
        for(let i=-3;i<=3;i++)bar(i*.113,.129,.026,.117,.043,blue);
        bar(0,.047,.551,.041,.055,slate);
        bar(0,.318,.437,.021,.104,wet?glass:brass);
    }
    return {plan,view};
});
