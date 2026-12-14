// Trace the actual contact sheet strokes in their original 360 × 240 coordinates.
// Works in Node and browser workers without Canvas, Path2D or GPU readback.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.PlanGeometry=factory();
})(globalThis,function(){
    'use strict';
    const cache=new WeakMap();
    function stroke(path,radius,draw){
        const tokens=path.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)/g)||[];
        let i=0,x=0,y=0;
        function number(){
            const n=Number(tokens[i++]);
            if(!Number.isFinite(n))throw new Error('Invalid plan coordinate');
            return n;
        }
        while(i<tokens.length){
            const command=tokens[i++];
            const a=number(),b=number();
            if(command==='M'){x=a;y=b;continue}
            if(command==='L'){draw(x,y,a,b,radius);x=a;y=b;continue}
            if(command!=='Q'&&command!=='C')throw new Error('Unsupported plan command '+command);
            const c=number(),d=number(),cubic=command==='C';
            const endX=cubic?number():c,endY=cubic?number():d;
            // Maximum linear interpolation error is |B''| / (8 n²).
            const bound=Math.hypot(x-2*a+c,y-2*b+d);
            const curvature=cubic?6*Math.max(bound,Math.hypot(a-2*c+endX,b-2*d+endY)):2*bound;
            const steps=Math.max(1,Math.ceil(Math.sqrt(curvature/(8*.04))));
            const x0=x,y0=y;
            for(let j=1;j<=steps;j++){
                const t=j/steps,s=1-t;
                const u=cubic?s*s*s*x0+3*s*s*t*a+3*s*t*t*c+t*t*t*endX:s*s*x0+2*s*t*a+t*t*c;
                const v=cubic?s*s*s*y0+3*s*s*t*b+3*s*t*t*d+t*t*t*endY:s*s*y0+2*s*t*b+t*t*d;
                draw(x,y,u,v,radius);
                x=u;y=v;
            }
        }
    }
    function area(ring){
        let sum=0,prev=ring[ring.length-1];
        for(const p of ring){sum+=prev[0]*p[1]-prev[1]*p[0];prev=p}
        return sum*.5;
    }
    // Split the loop into two arcs before reducing it to a quarter-pixel tolerance.
    function simplify(ring){
        const result=[];
        function arc(start,end){
            const [x,y]=ring[start],b=ring[end%ring.length],dx=b[0]-x,dy=b[1]-y;
            const len=dx*dx+dy*dy||1;
            let worst=.25*.25,cut=0;
            for(let i=start+1;i<end;i++){
                const u=ring[i][0]-x,v=ring[i][1]-y,t=Math.max(0,Math.min(1,(u*dx+v*dy)/len));
                const distance=(u-t*dx)**2+(v-t*dy)**2;
                if(distance>worst){worst=distance;cut=i}
            }
            if(cut){arc(start,cut);arc(cut,end)}
            else result.push(ring[start]);
        }
        arc(0,ring.length);
        return result;
    }
    function trace(study){
        if(cache.has(study))return cache.get(study);
        const {main,bypass,sites,width}=study;
        if(!main||!(width>0)||!sites||sites.length%3)throw new Error('Invalid plan');
        const scale=3,margin=8,stride=(360+2*margin)*scale+1,rows=(240+2*margin)*scale+1;
        // Positive inside. Squared distance keeps the same zero contour and
        // avoids taking a square root for every sample along the strokes.
        const field=new Float32Array(stride*rows).fill(-1e6);
        function capsule(ax,ay,bx,by,radius){
            const x0=(ax+margin)*scale,y0=(ay+margin)*scale;
            const dx=(bx-ax)*scale,dy=(by-ay)*scale,r=radius*scale;
            const left=Math.floor(x0+Math.min(0,dx)-r)-1,right=Math.ceil(x0+Math.max(0,dx)+r)+1;
            const top=Math.floor(y0+Math.min(0,dy)-r)-1,bottom=Math.ceil(y0+Math.max(0,dy)+r)+1;
            if(left<0||top<0||right>=stride||bottom>=rows)throw new RangeError('Plan extends beyond the tracing field');
            const inv=1/(dx*dx+dy*dy||1);
            for(let y=top;y<=bottom;y++){
                const v=y-y0;
                for(let x=left,k=y*stride+left;x<=right;x++,k++){
                    const u=x-x0,t=Math.max(0,Math.min(1,(u*dx+v*dy)*inv));
                    const value=r*r-(u-t*dx)**2-(v-t*dy)**2;
                    if(value>field[k])field[k]=value;
                }
            }
        }
        stroke(main,width*.5,capsule);
        stroke(bypass||'',6,capsule);
        for(let i=0;i<sites.length;i+=3)capsule(sites[i],sites[i+1],sites[i],sites[i+1],sites[i+2]);
        // A horizontal crossing at p has id 2p. The vertical one has id 2p+1.
        // Visit cell edges clockwise. Start on inside→outside crossings,
        // so the walkable part of the artwork is always on the right.
        const next=new Map();
        for(let y=0;y<rows-1;y++)for(let x=0,p=y*stride;x<stride-1;x++,p++){
            const a=field[p],b=field[p+1],c=field[p+stride+1],d=field[p+stride];
            const mask=(a>0?1:0)|(b>0?2:0)|(c>0?4:0)|(d>0?8:0);
            if(mask===0||mask===15)continue;
            const edges=[2*p,2*p+3,2*(p+stride),2*p+1];
            const separate=(mask===5||mask===10)&&a+b+c+d<=0;
            for(let i=0;i<4;i++){
                if(!(mask&(1<<i))||(mask&(1<<((i+1)%4))))continue;
                let j=(i+(separate?3:1))%4;
                while(!(mask&(1<<((j+1)%4))))j=(j+1)%4;
                next.set(edges[i],edges[j]);
            }
        }
        const loops=[];
        for(const first of next.keys()){
            const ring=[];
            let id=first;
            do{
                const p=id>>1,vertical=id&1,f=field[p],g=field[p+(vertical?stride:1)];
                const t=f/(f-g);
                ring.push([(p%stride+(vertical?0:t))/scale-margin,
                    (Math.floor(p/stride)+(vertical?t:0))/scale-margin]);
                const following=next.get(id);
                next.delete(id);
                if(following===undefined)throw new Error('Open plan contour');
                id=following;
            }while(id!==first);
            const reduced=simplify(ring);
            // Where several strings of the Harp converge, the leftover
            // pencil slivers are too small to make useful wall islands.
            if(Math.abs(area(reduced))>=36)loops.push(reduced);
        }
        loops.sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)));
        cache.set(study,loops);
        return loops;
    }
    return {trace};
});
