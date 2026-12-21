// Foxglove Meadow. The same bend is marked in the journal and worn
// into the ground. All of the paint stays fixed in town coordinates.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.MeadowPath=factory();
})(globalThis,function(){
    'use strict';
    function create(T,world,loop,paper,random,beds){
        const curve=new T.CatmullRomCurve3(loop.map(([x,z])=>new T.Vector3(x,0,z)));
        const points=curve.getSpacedPoints(120);
        const pos=[],rgb=[],uv=[],faces=[];
        const clamp=n=>Math.min(1,Math.max(0,n));
        const paint=c=>new T.Color(c).convertSRGBToLinear();
        const tan=paint(0xbb8751),sun=paint(0xe2b977),rut=paint(0x835038);
        const flax=paint(0xa5ab54),wet=paint(0x345943),green=paint(0x7a923f);
        const ink=paint(0x5a4148),shell=paint(0xe5c898),chip=paint(0x9a7963);
        const oak=paint(0xcf6330),gold=paint(0xffb344);
        const c=new T.Color();
        function mark(x,y,z,colour,alpha=1,gain=1){
            const k=pos.length/3;
            const g=gain*1.32;
            pos.push(x,y,z);uv.push(x*.29+z*.047,z*.34-x*.12);
            rgb.push(g*colour.r,g*colour.g,g*colour.b,alpha);
            return k;
        }
        function face(i,j,k){
            const abx=pos[3*j]-pos[3*i],abz=pos[3*j+2]-pos[3*i+2];
            const acx=pos[3*k]-pos[3*i],acz=pos[3*k+2]-pos[3*i+2];
            if(abz*acx>abx*acz)faces.push(i,j,k);else faces.push(i,k,j);
        }
        // Three flower beds cross the transition from stone to grass.
        // Give the stalks soft, mossy soil underneath the worn surface.
        for(const [x,z,rx,rz] of beds){
            if(Math.max(x,z)<33||Math.max(x,z)>=41)continue;
            const mid=mark(x,.008,z,wet,.96);
            for(let j=0;j<10;j++){
                const a=j*Math.PI/5,w=1+.06*Math.sin(a*3);
                const u=Math.cos(a)*rx*w,v=Math.sin(a)*rz*w;
                mark(x+u*.8,.008,z+v*.8,c.copy(wet).lerp(green,.22+Math.sin(a)*.19),.89);
                mark(x+u*1.24,.008,z+v*1.24,green,0);
            }
            for(let j=0;j<10;j++){
                const p=mid+j*2+1,q=j===9?mid+1:p+2;
                face(mid,p,q);face(p,q,p+1);face(p+1,q,q+1);
            }
        }
        // Fade into the pale square at each end. The track gets narrower
        // where the autumn grass has come back over the wheel ruts.
        let prev;
        const row=[];
        for(let i=0;i<points.length;i++){
            const p=points[i],distance=Math.max(p.x,p.z);
            if(distance<31.5)continue;
            const t=curve.getTangentAt(i/120),dx=t.z,dz=-t.x;
            const f=clamp((distance-32)/7),strength=f*f*(3-2*f);
            const fresh=.51+.28*Math.sin(.5*i)+.15*Math.cos(.81*i);
            const width=1.32+.15*Math.sin(.32*i)+.15*Math.cos(.78*i);
            const band=pos.length/3;
            for(const k of [-2,-1,0,1,2]){
                const edge=Math.abs(k)===2,r=width*k*.5+(random()-.5)*(edge?.49:.24);
                const offset=random()-.5;
                const strengthAt=edge?0:k?.96:1;
                if(edge)c.copy(wet).lerp(green,.27+random()*.42);
                else if(k)c.copy(rut).lerp(tan,random()*.55+.24).lerp(flax,fresh*.28);
                else c.copy(tan).lerp(sun,random()*.76+.08);
                mark(p.x+dx*r+t.x*offset*.45,.012,p.z+dz*r+t.z*offset*.45,c,
                    strengthAt*strength,.81+random()*.37);
            }
            if(prev!==undefined)for(let k=0;k<4;k++){
                const a=prev+k,b=band+k;
                face(a,b,a+1);face(a+1,b,b+1);
            }
            prev=band;
            row[i]={x:p.x,z:p.z,dx,dz,width,strength};
        }
        // Short broken runs of flat stones between the two entrances and
        // the animal stops, clear of the fox's and hare's paws.
        for(const i of [23,24,25,31,32,38,39,46,55,56,68,82,96,107,108]){
            const line=row[i],slide=(i%2?1:-1)*(.1+.19*random());
            const x=line.x+line.dx*slide,z=line.z+line.dz*slide;
            const rx=.185+random()*.135,rz=.176+random()*.144,a=random()*3;
            const mid=mark(x,.02,z,c.copy(chip).lerp(shell,.57+random()*.35));
            for(let j=0;j<7;j++){
                const d=j*2*Math.PI/7+a,w=.79+random()*.37;
                const u=Math.sin(d)*rx*w,v=Math.cos(d)*rz*w;
                const f=clamp(.47+.49*Math.sin(d+.46));
                mark(x+u,.02,z+v,c.copy(ink).lerp(shell,f));
            }
            for(let j=0;j<7;j++)face(mid,mid+j+1,mid+(j+1)%7+1);
            if(i%3){
                const u=x+rx*(i%2?1:-1),v=z+rz*.92;
                face(mark(u-.07,.02,v,ink,.77),mark(u,.02,v+.036,shell),mark(u+.07,.02,v-.076,chip));
            }
        }
        // A few paired leaves and clumps of grass along the ragged verges.
        for(let i=21;i<117;i+=3){
            const {x,z,width,dx,dz,strength}=row[i];
            const leaf=i%6===3;
            const r=width*(random()<.5?1:-1)*(leaf?.44+random()*.37:.7+random()*.23);
            const u=x+r*dx,v=z+r*dz;
            for(let k=0;k<(leaf?2:3);k++){
                const px=u+(random()-.5)*.31,pz=v+(random()-.5)*.31;
                const angle=random()*Math.PI*2,h=.052+.104*random();
                const a=Math.sin(angle)*h,b=Math.cos(angle)*h;
                const m=mark(px-a,.02,pz-b,leaf?oak:wet,strength);
                const tip=mark(px+a,.02,pz+b,leaf?gold:flax,strength);
                face(m,tip,mark(px+b*.36-a*.28,.02,pz-a*.36-b*.28,leaf?gold:green,strength));
                if(leaf)face(m,tip,mark(px-b*.47-a*.34,.02,pz+a*.47-b*.34,oak,strength));
            }
        }
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(rgb,4));
        geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        geo.setIndex(faces);
        geo.computeVertexNormals();
        const material=new T.MeshLambertMaterial({map:paper,vertexColors:true,transparent:true,depthWrite:false});
        const trail=new T.Mesh(geo,material);
        trail.name='Foxglove footpath';trail.receiveShadow=true;trail.renderOrder=-3;
        world.add(trail);
        // A chain of small overlapping circles is sufficient for ground
        // cover. This closure lives only during the planting pass.
        return function onTrail(x,z,r=.94){
            if(Math.max(x,z)<31)return false;
            for(let j=16;j<points.length;j++){
                const p=points[j];
                if((x-p.x)**2+(z-p.z)**2<r*r)return true;
            }
            return false;
        };
    }
    return {create};
});
