// One offscreen WebGL context for the whole sheet. Keep only the inspected or hovered rig.
(() => {
'use strict';
const T=window.THREE;
const sphere=new T.SphereGeometry(1,24,16), fieldSphere=new T.SphereGeometry(1,10,7);
const fieldBead=new T.SphereGeometry(1,7,5);
const irises=[0xffc35a,0x77e1cf,0xcdb0ff,0x91d6ff,0xff879a];
// Fixed authored palette shared by all cards. Reuse programs across thumbnail draws.
const materials=new Map();
// The bell's five finishes. Carry the same pigment on the high ridges of
// fur, shell and plumage. Bake once in the rest pose so the dye moves with
// the animal. Keep shadows, faces and the family's main color underneath.
const stages=['#61e8b5','#ff893a','#e677fa','#5bd4ff','#ffda45'];
function stageTips(root,rank,center,size){
    const seen=new Set(),shared=new Set([sphere,fieldSphere,fieldBead]);
    root.traverse(o=>{
        if(!o.isMesh)return;
        if(seen.has(o.geometry))shared.add(o.geometry);
        seen.add(o.geometry);
    });
    const hue=new T.Color(stages[rank-1]).convertSRGBToLinear();
    const p=new T.Vector3(),base=new T.Color();
    const top=center.y+size.y*.5,high=Math.max(.01,size.y);
    function tint(o){
        if(o.userData.preserveEye)return;
        if(!o.isMesh){for(const child of o.children)tint(child);return}
        const mat=o.material;
        if(!mat.color||mat.transparent)return;
        const geo=o.geometry,{position,color}=geo.attributes;
        // Reject parts wholly below the crest before visiting their vertices.
        const m=o.matrixWorld.elements;
        if(!geo.boundingSphere)geo.computeBoundingSphere();
        const sphere=geo.boundingSphere;
        const y=p.copy(sphere.center).applyMatrix4(o.matrixWorld).y;
        if(y+sphere.radius*Math.hypot(m[1],m[5],m[9])<top-.32*high)return;
        let data;
        for(let i=0;i<position.count;i++){
            const h=(top-p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).y)/high;
            if(h>.32)continue;
            if(color&&mat.vertexColors)base.fromBufferAttribute(color,i).multiply(mat.color);
            else base.copy(mat.color);
            const peak=Math.max(base.r,base.g,base.b);
            if(peak<.042)continue;
            if(!data){
                data=new Float32Array(position.count*3);
                if(color&&mat.vertexColors){
                    for(let j=0;j<position.count;j++){
                        data[3*j]=color.getX(j)*mat.color.r;
                        data[3*j+1]=color.getY(j)*mat.color.g;
                        data[3*j+2]=color.getZ(j)*mat.color.b;
                    }
                }else for(let j=0;j<position.count;j++)mat.color.toArray(data,3*j);
            }
            const strength=.94*T.MathUtils.smoothstep(.32-h,0,.2);
            const value=(.36+.73*peak)*strength;
            data[3*i]=base.r*(1-strength)+hue.r*value;
            data[3*i+1]=base.g*(1-strength)+hue.g*value;
            data[3*i+2]=base.b*(1-strength)+hue.b*value;
        }
        if(!data)return;
        o.userData.stageDye=stages[rank-1];
        if(shared.has(geo))o.geometry=geo.clone();
        o.geometry.setAttribute('color',new T.BufferAttribute(data,3));
        if(mat.userData.studioPaint){
            o.material=mat.clone();
            delete o.material.userData.studioPaint;
        }
        o.material.color.setHex(0xffffff);
        o.material.vertexColors=true;
        if(o.material.emissive.getHex())o.material.emissive.lerp(hue,.7);
    }
    tint(root);
}
function sculpt(id,rank,field=false){
    const root=new T.Group(), motions=[];
    const smallDetails=field && (id===9||id===12||id===20||id===35);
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
        const geometry=smallDetails&&Math.max(a,b,c)<.118?fieldBead:field?fieldSphere:sphere;
        const o=put(new T.Mesh(geometry,material(color)),x,y,z,parent);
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
    // The moving parts are rigid. Both lids roll over the same spherical
    // cornea. The eye stays round when the animal squints or sleeps.
    const faces=[];
    const lookStyle={
        // Iris, lid, resting pupil width and height, gaze range, blink tempo.
        4:[0x98dbbe,0x6d362e,.55,.69,.32,1.12],
        9:[0xedd071,0x275069,.31,.74,.27,.74],
        12:[0xd99046,0x54342c,.63,.30,.26,.87],
        17:[0xe4e476,0x244759,.59,.59,.43,1.34],
        18:[0xffb23a,0x452d45,.65,.65,.16,.79],
        20:[0xffd560,0x35435c,.64,.34,.21,.59],
        23:[0x75faff,0x332c51,.48,.48,.38,.82],
        31:[0x8bdad6,0x40263d,.65,.71,.23,1.21],
        35:[0xff9c41,0x23274a,.32,.65,.28,.65],
        37:[0xffd978,0x391832,.48,.72,.33,.81]
    }[id];
    function livingEye(socket,r,x){
        const [hue,lid,pw,ph]=lookStyle;
        const optic=id===20||id===23||id===35||id===37;
        const unit=group(0,0,.13*r,socket);
        unit.scale.setScalar(r);
        const globe=group(0,0,0,unit);
        globe.name='Gaze';
        const add=(parent,geometry,color)=>put(new T.Mesh(geometry,material(color)),0,0,0,parent);
        const bead=(parent,radius,color)=>add(parent,new T.SphereGeometry(radius,field?9:32,field?5:20),color);
        const surround=bead(unit,1.038,optic?metal(0x18132b):0x22172a);
        surround.scale.set(1.09,1.09,.78);
        // Separate the coarse underlying globe from the iris between
        // vertices. Otherwise dark shards poke through a lit eye at an angle.
        bead(globe,field?.931:1,optic?0x0c1621:id===12?0x775042:0x352439);
        // A convex iris with radial fibers, a dark outer rim and a lower
        // crescent of reflected light. Keep the field iris under 100 faces.
        const irisGeo=new T.SphereGeometry(1.018,field&&id===37?16:field?10:112,field&&id===37?7:field?5:26,0,Math.PI*2,0,optic?1.39:1.10);
        irisGeo.rotateX(Math.PI/2);
        const iris=add(globe,irisGeo,0xffffff);
        const points=irisGeo.attributes.position,ink=new Float32Array(points.count*3);
        const tint=new T.Color(hue).convertSRGBToLinear(),paint=new T.Color(),gold=new T.Color(1,.6,.18);
        for(let i=0;i<points.count;i++){
            const u=points.getX(i),v=points.getY(i),a=Math.atan2(v,u),d=Math.hypot(u,v)/(optic?1:.91);
            const fiber=Math.sin(39*a+3*d)*Math.sin(17*a-7*d);
            const value=(.96-.49*v+.33*fiber+.16*Math.sin(47*a+d*2))*(1-.91*T.MathUtils.smoothstep(d,.84,1));
            paint.copy(tint).multiplyScalar(Math.max(.025,value));
            if(d>.52&&d<.72)paint.lerp(gold,.16);
            paint.toArray(ink,3*i);
        }
        irisGeo.setAttribute('color',new T.BufferAttribute(ink,3));
        iris.material=iris.material.clone();
        delete iris.material.userData.studioPaint;
        iris.material.vertexColors=true;
        iris.material.roughness=.23;
        // Curve the pupil along the iris. Dilation changes its aperture,
        // keeping the iris behind the clear surface even on a startled eye.
        const pupilGeo=new T.SphereGeometry(1,field&&id===37?16:field?9:40,field&&id===37?6:field?4:10,0,2*Math.PI,0,Math.PI*.5);
        pupilGeo.rotateX(Math.PI*.5);
        const pos=pupilGeo.attributes.position;
        for(let i=0;i<pos.count;i++){
            const x=pos.getX(i)*pw,y=pos.getY(i)*ph;
            pos.setXYZ(i,x,y,Math.sqrt(1.044**2-x*x-y*y)-1.044);
        }
        pupilGeo.computeVertexNormals();
        const pupil=add(globe,pupilGeo,0x0b0717);
        pupil.name='Pupil';
        pupil.position.z=1.044;
        const shine=add(unit,new T.SphereGeometry(1,field?5:16,field?3:10),glow(0xfffcdf));
        // Align the catchlight to the cornea so its edges stay under a shut lid.
        shine.position.set(-.27,.345,.98);
        shine.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),shine.position.clone().normalize());
        shine.scale.set(.144,.138,.049);
        if(!field){
            const pin=bead(unit,.04,glow(0xe1fbff));
            pin.position.set(-.044,.484,.946);
            const light=bead(unit,.053,glow(0x8ccaff));
            light.position.set(.376,-.406,.91);
            const glass=bead(unit,1.069,0xffffff);
            glass.material=new T.MeshStandardMaterial({color:0xadcce6,roughness:.16,transparent:true,opacity:.065,depthWrite:false});
            glass.material.userData.reflection=true;
        }
        const makeLid=up=>{
            const cap=new T.SphereGeometry(field?1.205:1.147,field?10:36,field?4:12,0,2*Math.PI,0,Math.PI/2);
            const part=add(unit,cap,optic?metal(lid):lid);
            part.name=up?'Upper lid':'Lower lid';
            if(!field){
                const lash=add(part,new T.TorusGeometry(1.132,.035,6,36),optic?metal(0xdea95e):0x201124);
                lash.rotation.x=Math.PI*.5;
            }
            return part;
        };
        const top=makeLid(true),bottom=makeLid(false);
        // Force registration even if all bake samples fall between blinks.
        for(const part of [top,bottom,globe,pupil])part.userData.faceJoint=part!==pupil||id!==9;
        faces.push({socket,globe,pupil,top,bottom,side:Math.sign(x)});
    }
    function expression(t,action,phase,m){
        const [, , , ,range,tempo]=lookStyle;
        const ease=T.MathUtils.smoothstep;
        const beat=(t*tempo+((id*7+rank*3)%11)*.091)%10.8;
        const wind=action==='cast'?ease(phase,0,.43):action==='dive'?1:action==='release'?1-ease(phase,.05,.79):0;
        const pain=action==='hit'?Math.sin(Math.PI*phase):0;
        const sleep=action==='knockout'?ease(phase,.08,.55):0;
        const focus=Math.max(wind,m?.focus||0);
        const glance=t*tempo*.84+.43*id;
        const scan=Math.tanh(8*Math.sin(glance))*.69+.31*Math.tanh(10*Math.sin(2.83*glance));
        const horizontal=range*((1-focus)*scan+(m?.lookX||0)*(m?.focus||0)+.68*(m?.turn||0)-.26*(m?.side||0));
        const vertical=range*(.46*(1-focus)*Math.tanh(6*Math.sin(glance*1.84))+(m?.lookY||0)*(m?.focus||0));
        const size=(1+.054*Math.sin(2.22*t)+.064*(3-rank)/2-.27*wind+.095*focus-.16*pain);
        const blink=Math.max(lidBeat(beat,2.15),lidBeat(beat,5.03),.83*lidBeat(beat,5.36),lidBeat(beat,9.27));
        const close=Math.max(blink*(1-.94*focus),sleep,pain*.96,m?.blink||0);
        for(const eye of faces){
            const {globe,top,bottom,pupil,side}=eye;
            globe.rotation.set(-vertical+.14*pain,horizontal-side*(.045+.09*focus),0,'YXZ');
            const dilate=field&&id===9?1:size;
            pupil.scale.set(dilate,.46+.54*dilate,dilate*dilate);
            const aperture=(1-close)*(1.09+.11*focus-.34*wind+.038*Math.sin(2.5*t+id));
            top.rotation.x=-aperture+.055;
            bottom.rotation.x=Math.PI+1.07*aperture-.103;
        }
    }
    function lidBeat(t,at){
        return T.MathUtils.smoothstep(t,at,at+.072)-T.MathUtils.smoothstep(t,at+.111,at+.238);
    }
    function eye(x,y,z,r,parent){
        const socket=group(x,y,z,parent);
        socket.userData.preserveEye=true;
        if(lookStyle){livingEye(socket,r,x);return socket}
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
    // Bake layered pigments onto selected curved surfaces once. The field
    // baker keeps these vertex colors when it merges a rig into one draw.
    function coat(mesh,shade,accent,pattern,repeat=false){
        const geometry=mesh.geometry=field&&repeat?fieldSphere.clone():new T.SphereGeometry(1,field?14:42,field?9:27);
        const {position}=geometry.attributes, paint=new Float32Array(position.count*3);
        const low=new T.Color(shade).convertSRGBToLinear(),high=new T.Color(accent).convertSRGBToLinear();
        const color=new T.Color();
        for(let i=0;i<position.count;i++){
            const weight=pattern(position.getX(i),position.getY(i),position.getZ(i));
            color.copy(mesh.material.color).lerp(weight<0?low:high,Math.min(1,Math.abs(weight))).toArray(paint,i*3);
        }
        geometry.setAttribute('color',new T.BufferAttribute(paint,3));
        mesh.material=mesh.material.clone();
        delete mesh.material.userData.studioPaint;
        mesh.material.color.setHex(0xffffff);
        mesh.material.vertexColors=true;
        return mesh;
    }
    function surface(mesh,kind){
        mesh.userData.surface=kind;
        return mesh;
    }
    window.monsterSculpts[id]({root,field,THREE:T,ball,group,cone,tube,ring,eye,glow,metal,coat,surface,animate:fn=>motions.push(fn)},rank);
    const pose=(t,action='idle',phase=0,reach)=>{
        for(const fn of motions)fn(t,action,phase,reach);
        if(faces.length)expression(t,action,phase,reach);
    };
    const bounds=new T.Box3();
    for(const t of (field?[0]:[0,.53,1.26,2.2])){pose(t);bounds.expandByObject(root)}
    const center=bounds.getCenter(new T.Vector3()), size=bounds.getSize(new T.Vector3());
    if([4,6,9,12,17,18,20,23,31,35].includes(id)||(id===37&&rank>1)){
        pose(0);root.updateMatrixWorld(true);
        stageTips(root,rank,center,size);
    }
    const pivot=new T.Group(), anchor=new T.Group();
    if(root.userData.frog)Object.defineProperty(pivot.userData,'frog',{value:root.userData.frog});
    anchor.add(root);anchor.position.copy(center).negate();pivot.add(anchor);
    if(id===6&&!field)window.FrogSkin?.studio(pivot);
    else if(!field)window.CreatureSurface?.studio(pivot);
    const span=Math.max(size.y+.15*size.z, Math.hypot(size.x,size.z)/1.48);
    pivot.scale.setScalar(3.42/span);
    function dispose(){
        const resources=new Set();
        root.traverse(o=>{
            if(o.geometry && o.geometry!==sphere && o.geometry!==fieldSphere && o.geometry!==fieldBead)resources.add(o.geometry);
            if(o.material)for(const m of [o.material].flat())if(!m.userData.studioPaint)resources.add(m);
        });
        resources.forEach(r=>r.dispose());
    }
    return {pivot,pose,dispose,faces};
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
window.studio={sculpt,draw,release,setup,stages};
})();
