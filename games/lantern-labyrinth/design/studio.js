// One offscreen WebGL context for the whole sheet. Keep only the inspected or hovered rig.
(() => {
'use strict';
const T=window.THREE;
const sphere=new T.SphereGeometry(1,24,16), fieldSphere=new T.SphereGeometry(1,10,7);
const irises=[0xffc35a,0x77e1cf,0xcdb0ff,0x91d6ff,0xff879a];
// Fixed authored palette shared by all cards. Reuse programs across thumbnail draws.
const materials=new Map();
function sculpt(id,rank,field=false){
    const root=new T.Group(), motions=[];
    function material(paint){
        const {kind,color}=paint?.kind ? paint : {kind:'satin',color:paint};
        const key=kind+color;
        if(!materials.has(key)){
            const tint=new T.Color(color).convertSRGBToLinear();
            const mat=new T.MeshStandardMaterial({color:tint,roughness:kind==='wet'?.24:kind==='metal'?.29:.56,
                metalness:kind==='metal'?.39:.03,emissive:kind==='glow'?tint:0,emissiveIntensity:1.24});
            mat.userData.studioPaint=true;
            materials.set(key,mat);
        }
        return materials.get(key);
    }
    function put(o,x,y,z,parent=root){o.position.set(x,y,z);parent.add(o);return o}
    function group(x=0,y=0,z=0,parent){return put(new T.Group(),x,y,z,parent)}
    function ball(x,y,z,a,b,c,color,parent){
        const o=put(new T.Mesh(field?fieldSphere:sphere,material(color)),x,y,z,parent);
        o.scale.set(a,b,c);return o;
    }
    function cone(x,y,z,b,a,height,color,parent){
        return put(new T.Mesh(new T.CylinderGeometry(a,b,height,field?10:24),material(color)),x,y,z,parent);
    }
    function ring(x,y,z,r,w,color,parent){
        return put(new T.Mesh(new T.TorusGeometry(r,w,field?5:10,field?20:48),material(color)),x,y,z,parent);
    }
    function tube(points,r,color,parent){
        const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
        const geo=new T.TubeGeometry(path,field?Math.max(6,points.length):Math.max(12,points.length*3),r,field?5:9,false);
        return put(new T.Mesh(geo,material(color)),0,0,0,parent);
    }
    const glow=color=>({kind:'glow',color}),metal=color=>({kind:'metal',color});
    function eye(x,y,z,r,parent){
        const socket=group(x,y,z,parent);
        ball(0,0,0,r*1.14,r*1.18,r*.83,0x171027,socket);
        const hue=irises[id%irises.length];
        ball(0,0,.42*r,r,r,r*.73,glow(hue),socket);
        const feline=[1,5,9,15,21,26,29].includes(id);
        const visor=[2,3,7,14,20,23,25,30,35].includes(id);
        ball(0,0,r,r*(feline?.26:visor?.77:.62),r*(feline?.88:visor?.27:.62),.24*r,0x200f2b,socket);
        if(rank>=3)ring(0,0,.49*r,1.015*r,.045*r,metal(0xf9ac51),socket);
        ball(-r*.24,r*.36,r*1.19,r*.18,r*.18,r*.11,glow(0xfffadc),socket);
        return socket;
    }
    window.monsterSculpts[id]({root,field,THREE:T,ball,group,cone,tube,ring,eye,glow,metal,animate:fn=>motions.push(fn)},rank);
    const pose=(t,action='idle',phase=0,reach)=>{
        for(const fn of motions)fn(t,action,phase,reach);
    };
    const bounds=new T.Box3();
    for(const t of (field?[0]:[0,.53,1.26,2.2])){pose(t);bounds.expandByObject(root)}
    const center=bounds.getCenter(new T.Vector3()), size=bounds.getSize(new T.Vector3());
    const pivot=new T.Group(), anchor=new T.Group();
    if(root.userData.frog)Object.defineProperty(pivot.userData,'frog',{value:root.userData.frog});
    anchor.add(root);anchor.position.copy(center).negate();pivot.add(anchor);
    if(id===6&&!field)window.FrogSkin?.studio(pivot);
    const span=Math.max(size.y+.15*size.z, Math.hypot(size.x,size.z)/1.48);
    pivot.scale.setScalar(3.42/span);
    function dispose(){
        const resources=new Set();
        root.traverse(o=>{
            if(o.geometry && o.geometry!==sphere && o.geometry!==fieldSphere)resources.add(o.geometry);
            if(o.material)for(const m of [o.material].flat())if(!m.userData.studioPaint)resources.add(m);
        });
        resources.forEach(r=>r.dispose());
    }
    return {pivot,pose,dispose};
}
let renderer,scene,camera,focus,failed=false;
function setup(){
    if(renderer)return true;
    if(failed || (!window.WebGLRenderingContext && !window.WebGL2RenderingContext))return false;
    try{
        renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
        renderer.outputEncoding=T.sRGBEncoding;
        renderer.toneMapping=T.ACESFilmicToneMapping;
        renderer.toneMappingExposure=1.18;
        scene=new T.Scene();
        camera=new T.OrthographicCamera(-3,3,2,-2,.1,40);
        camera.position.set(0,1.32,10);camera.lookAt(0,0,0);
        scene.add(new T.HemisphereLight(0xdce9ff,0x9b6090,.69));
        for(const [color,power,x,y,z] of [[0xffe0b7,2.24,-4,6,4],[0x80caff,1.16,4,1,2],[0xffb66b,3.4,2,4,-4]]){
            const lamp=new T.DirectionalLight(color,power);lamp.position.set(x,y,z);scene.add(lamp);
        }
        renderer.domElement.addEventListener('webglcontextlost',()=>{release();failed=true;renderer=null});
        return true;
    }catch{failed=true;renderer=null;return false}
}
function release(){if(focus){focus.dispose();focus=null;renderer?.renderLists.dispose()}}
function backdrop(ctx,n,rank,t){
    const hue=['57,160,160','158,85,64','118,107,175','146,75,145','52,128,159'][n%5];
    const g=ctx.createRadialGradient(165,90,1,180,94,192);
    g.addColorStop(0,'rgb('+hue+')');g.addColorStop(.59,'#182332');g.addColorStop(1,'#090e19');
    ctx.fillStyle=g;ctx.fillRect(0,0,360,240);
    ctx.save();ctx.translate(180,120);
    ctx.strokeStyle='rgba(248,215,163,.22)';ctx.lineWidth=.7;
    for(const radius of [88,92]){
        ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
    }
    for(let i=0;i<48;i++){
        ctx.rotate(Math.PI/24);ctx.fillStyle='#fdd99b66';ctx.fillRect(-.5,92,1,i%4===0?6:2);
    }
    for(let i=0;i<39;i++){
        ctx.fillStyle='rgba(255,227,158,'+(.27+.3*Math.sin(i+t)**2)+')';
        ctx.beginPath();ctx.arc(Math.sin(91*i)*165,112-(i*43+t*5)%225,i%3*.5+.2,0,Math.PI*2);ctx.fill();
    }
    ctx.scale(1,.13);
    const pool=ctx.createRadialGradient(0,737,1,0,737,101);
    pool.addColorStop(0,'#050910ea');pool.addColorStop(1,'#05091000');ctx.fillStyle=pool;
    ctx.fillRect(-105,630,210,215);ctx.restore();
}
function draw(ctx,id,rank,t,angle=-.38,retain=false){
    if(!setup())return false;
    const key=id+'-'+rank;
    if(retain && focus?.key!==key){release();focus={key,...sculpt(id,rank)}}
    const model=focus?.key===key?focus:sculpt(id,rank);
    const width=ctx.canvas.width;
    if(renderer.domElement.width!==width || renderer.domElement.height!==ctx.canvas.height) renderer.setSize(width,ctx.canvas.height,false);
    model.pose(t);
    model.pivot.rotation.y=angle;
    scene.add(model.pivot);
    try{
        renderer.render(scene,camera);
        backdrop(ctx,id,rank,t);
        ctx.drawImage(renderer.domElement,0,0,360,240);
    }finally{
        scene.remove(model.pivot);
        if(model!==focus)model.dispose();
    }
    return true;
}
window.studio={sculpt,draw,release,setup};
})();
