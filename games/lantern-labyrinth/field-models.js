// Bake the study's rigid parts into one skinned draw. Only animated joints need matrices.
(() => {
'use strict';
const T=window.THREE;
const expressive=new Set([4,9,12,17,18,20,23,31,35]);
function batch(model,rank,heightInWorld,canSkin=true) {
    const study=window.studio.sculpt(model,rank,true), {pivot,pose}=study;
    const rest=new Map(), animated=new Set([pivot]);
    pose(0);pivot.updateMatrixWorld(true);
    let vertices=0,indices=0;
    pivot.traverse(o=>{
        rest.set(o,o.matrix.clone());
        if(o.userData.faceJoint)animated.add(o);
        if(!o.isMesh)return;
        vertices+=o.geometry.attributes.position.count;
        indices+=(o.geometry.index||o.geometry.attributes.position).count;
    });
    for(const t of [.47,1.38]){
        pose(t);pivot.updateMatrixWorld(true);
        pivot.traverse(o=>{if(!o.matrix.equals(rest.get(o)))animated.add(o)});
    }
    // Joints such as the tongue are stationary in the idle pose.
    if(model===6)for(const action of ['hop','tongue','croak','hit','knockout']){
        pose(.47,action,.43);pivot.updateMatrixWorld(true);
        pivot.traverse(o=>{if(!o.matrix.equals(rest.get(o)))animated.add(o)});
    }
    if(model===6){
        pose(.47,'locomotion',.21,{forward:.75,side:.3,turn:.45});
        pivot.updateMatrixWorld(true);
        pivot.traverse(o=>{if(!o.matrix.equals(rest.get(o)))animated.add(o)});
    }
    if(expressive.has(model)){
        const motion={forward:.72,side:-.56,turn:.41,phase:.24,word:'bank'};
        for(const action of ['cast','release','dive','hit','locomotion']){
            pose(.34,action,.61,motion);pivot.updateMatrixWorld(true);
            pivot.traverse(o=>{if(!o.matrix.equals(rest.get(o)))animated.add(o)});
        }
    }
    pose(0);pivot.updateMatrixWorld(true);
    const bones=[...animated], bounds=new T.Box3().setFromObject(pivot);
    const xyz=new Float32Array(3*vertices), normals=new Float32Array(3*vertices);
    const skinUV=model===6&&window.FrogSkin?new Float32Array(2*vertices).fill(-1):null;
    const detailUV=expressive.has(model)&&window.CreatureSurface?new Uint16Array(2*vertices):null;
    const paint=new Float32Array(3*vertices), joints=new Uint16Array(4*vertices),weights=new Float32Array(4*vertices);
    const triangles=new (vertices>65535?Uint32Array:Uint16Array)(indices);
    const p=new T.Vector3(), n=new T.Matrix3();
    let base=0,start=0;
    pivot.traverse(o=>{
        if(!o.isMesh)return;
        let parent=o;
        while(!animated.has(parent))parent=parent.parent;
        const joint=bones.indexOf(parent),{position,normal}=o.geometry.attributes,index=o.geometry.index;
        n.getNormalMatrix(o.matrixWorld);
        const color=o.material.color.clone();
        const pigment=o.material.vertexColors&&o.geometry.attributes.color;
        if(detailUV&&o.userData.surface)window.CreatureSurface.pack(o,detailUV,base);
        if(skinUV&&o.userData.frogSkin){
            skinUV.set(o.geometry.attributes.uv.array,2*base);
            // The atlas repeats horizontally. A second tile marks the softer underside.
            if(o.userData.frogSkin==='soft')for(let i=0;i<position.count;i++)skinUV[2*(base+i)]+=2;
        }
        // Warm highlights survive low ambient light in the deeper rooms.
        if(o.material.emissive?.getHex())color.multiplyScalar(2.7);
        for(let i=0;i<position.count;i++){
            const j=base+i;
            p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).toArray(xyz,3*j);
            p.fromBufferAttribute(normal,i).applyNormalMatrix(n).toArray(normals,3*j);
            color.toArray(paint,3*j);
            if(pigment){
                paint[3*j]*=pigment.getX(i);
                paint[3*j+1]*=pigment.getY(i);
                paint[3*j+2]*=pigment.getZ(i);
            }
            joints[j*4]=joint;weights[j*4]=1;
        }
        const mirror=o.matrixWorld.determinant()<0;
        for(let i=0;i<(index||position).count;i++){
            const k=mirror && i%3 ? i+(i%3===1?1:-1) : i;
            triangles[start++]=base+(index?index.getX(k):k);
        }
        base+=position.count;
    });
    const geo=new T.BufferGeometry();
    geo.setIndex(new T.BufferAttribute(triangles,1));
    for(const [name,data] of [['position',xyz],['normal',normals],['color',paint]])geo.setAttribute(name,new T.BufferAttribute(data,3));
    const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:model===6?.37:.58});
    if(skinUV)window.FrogSkin.field(geo,stone,skinUV);
    if(detailUV)window.CreatureSurface.field(geo,stone,detailUV);
    const skin=canSkin && bones.length>1;
    const mesh=skin?new T.SkinnedMesh(geo,stone):new T.Mesh(geo,stone);
    let dirty=true;
    if(skin){
        stone.skinning=true;
        geo.setAttribute('skinIndex',new T.BufferAttribute(joints,4));
        geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
        // Detached joints stay in normalized model space. Only the baked mesh joins the scene.
        mesh.bindMode='detached';
        const skeleton=new T.Skeleton(bones);
        mesh.bind(skeleton,new T.Matrix4());
        // Detached pose matrices only change in step(). Avoid uploading an identical
        // floating-point texture at display refresh rates between animation samples.
        const update=skeleton.update.bind(skeleton);
        skeleton.update=()=>{if(dirty){update();dirty=false}};

    }
    geo.computeBoundingSphere();
    geo.boundingSphere.radius*=1.35;
    mesh.frustumCulled=true;
    const height=bounds.max.y-bounds.min.y;
    const scale=1/Math.max(.1,height);
    const span=Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z);
    const horizontal=Math.min(scale,2.77/(heightInWorld*span));
    mesh.scale.set(horizontal,scale,horizontal);mesh.position.y=-bounds.min.y*scale;
    mesh.rotation.y=Math.PI;
    // Keep transforms for the procedural poses but discard original draw geometry.
    study.dispose();
    pivot.traverse(o=>{if(o.isMesh){o.geometry=null;o.material=null}});
    // Static detail is already in the vertex buffer. Keep the path from each
    // animated joint to the root so world transforms still compose in order.
    const paths=new Set();
    for(const bone of bones)for(let o=bone;o&&!paths.has(o);o=o.parent)paths.add(o);
    for(const parent of paths){
        for(let i=parent.children.length-1;i>=0;i--){
            const child=parent.children[i];
            if(!paths.has(child))parent.remove(child);
        }
    }
    return {mesh,stone,step:skin?(t,action,phase,distance)=>{
        const reach=typeof distance==='object'?distance:distance==null?undefined:Math.max(.1,distance/(heightInWorld*horizontal*pivot.scale.x)-.8);
        pose(t,action,phase,reach);pivot.updateMatrixWorld(true);dirty=true}:null};
}
function create(enemy,canSkin){
    const {mesh,stone,step}=batch(enemy.model,enemy.rank,enemy.height,canSkin);
    const group=new T.Group(),body=new T.Group();
    body.scale.setScalar(enemy.height);body.add(mesh);group.add(body);
    group.position.set(enemy.x,0,enemy.z);
    Object.assign(group.userData,{body,stone,step,limbs:[],stride:0,nextPose:0});
    return group;
}
function warn(object,e,reduced){
    const tell=e.tell, rig=object.userData;
    if(!tell){if(rig.area)rig.area.visible=false;return}
    if(!rig.area){
        const area=rig.area=new T.Group();
        const ring=new T.RingGeometry(.93,1,48);
        const paint=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false});
        for(const geometry of [ring,ring,ring,new T.PlaneGeometry(1,1)]){
            const part=new T.Mesh(geometry,paint);
            part.rotation.x=-Math.PI/2;
            area.add(part);
        }
        area.position.y=.046;object.add(area);
    }
    const area=rig.area, [outer,inner,wave,lane]=area.children;
    area.visible=true;
    const progress=Math.min(1,Math.max(0,1-tell.remaining/tell.duration));
    outer.material.color.setHex(tell.word==='tongue'?0xff6794:tell.low?0x4dfff1:0xff6532);
    outer.material.opacity=.43+progress*.52;
    const x=(tell.lane?(tell.x+tell.fromX)/2:tell.x)-e.x;
    const z=(tell.lane?(tell.z+tell.fromZ)/2:tell.z)-e.z;
    const cos=Math.cos(e.heading),sin=Math.sin(e.heading);
    area.position.set(x*cos-z*sin,.046,x*sin+z*cos);
    lane.visible=!!tell.lane;outer.visible=!tell.lane;
    inner.visible=!tell.lane && tell.inner>0;
    wave.visible=!tell.lane && !reduced;
    if(tell.lane){
        const dx=tell.x-tell.fromX,dz=tell.z-tell.fromZ;
        area.rotation.y=Math.atan2(dx,dz)-e.heading;
        lane.scale.set(tell.radius*2,Math.hypot(dx,dz),1);
    }else{
        outer.scale.setScalar(tell.radius);
        inner.scale.setScalar(tell.inner||0);
        wave.scale.setScalar((tell.inner||0)+(tell.radius-(tell.inner||0))*progress);
    }
}
// Project actual travel onto the baked model's axes (the mesh faces -Z).
// Measure per pose, not per render frame, so distant rigs keep their cadence.
function footwork(rig,e,time){
    let m=rig.motion;
    if(!m||time<m.time||time-m.time>.35){
        m=rig.motion={time,x:e.x,z:e.z,heading:e.heading,phase:0,forward:0,side:0,turn:0};
        rig.lash=0;
        return m;
    }
    const dt=time-m.time;
    if(!dt)return m;
    const dx=e.x-m.x,dz=e.z-m.z,travel=Math.hypot(dx,dz);
    const angle=e.heading-m.heading,yaw=Math.atan2(Math.sin(angle),Math.cos(angle));
    m.time=time;m.x=e.x;m.z=e.z;m.heading=e.heading;
    if(e.dash||travel>dt*7+.1){
        m.forward=m.side=m.turn=0;
        return m;
    }
    const c=Math.cos(e.heading),s=Math.sin(e.heading);
    const pace=Math.max(travel,dt*1.15),blend=1-Math.exp(-dt*19);
    const angular=Math.max(-1,Math.min(1,yaw/(dt*1.7)));
    m.forward+=(-(dx*s+dz*c)/pace-m.forward)*blend;
    m.side+=((dz*s-dx*c)/pace-m.side)*blend;
    m.turn+=(angular-m.turn)*blend;
    m.phase=(m.phase+Math.max(travel/(e.height*.45),Math.min(Math.abs(yaw),dt*3)/(Math.PI/2)))%1;
    return m;
}
function poseFrog(rig,e,time){
    const m=footwork(rig,e,time);
    const t=e.tell;
    if(t){
        const p=1-t.remaining/t.duration;
        if(t.word==='tongue'){
            rig.lash=time+t.remaining;
            rig.range=Math.hypot(t.x-e.x,t.z-e.z);
            rig.step(time,'tongue',Math.max(0,(p-.5)*.92),rig.range);
        }else rig.step(time,'croak',p*.85);
    }else if(rig.lash&&time>=rig.lash&&time-rig.lash<.19){
        rig.step(time,'tongue',.46+2.8*(time-rig.lash),rig.range);
    }else if(e.dash)rig.step(time,'hop',1-e.dash.remaining/(.28*e.dash.speed));
    else if(e.flash>0)rig.step(time,'hit',1-Math.min(1,e.flash/(e.maxHp?1:.18)));
    else if(Math.max(Math.abs(m.forward),Math.abs(m.side),Math.abs(m.turn))>.04)rig.step(time,"locomotion",m.phase,m);
    else rig.step(time);
}
function poseCreature(rig,e,time,player){
    const m=footwork(rig,e,time);
    m.focus=0;m.lookX=m.lookY=0;
    // Attention comes from the simulation. Idle animals never track the camera.
    if(e.seesPlayer&&e.alert>0&&player&&!e.search&&!e.returning){
        const dx=player.x-e.x,dz=player.z-e.z;
        const side=dz*Math.sin(e.heading)-dx*Math.cos(e.heading);
        const ahead=-dx*Math.sin(e.heading)-dz*Math.cos(e.heading);
        if(ahead>0){
            m.focus=.87;
            m.lookX=Math.max(-1,Math.min(1,side/ahead));
            m.lookY=Math.max(-.65,Math.min(.65,(1.4-e.height*.8)/ahead));
        }
    }
    // The simulation counts a completed tell down to zero. Interrupted
    // tells retain positive time and must not play the strike.
    if(e.tell||e.dash||e.chargePhase==='windup'||e.chargePhase==='rush'){
        m.releaseAt=undefined;
        if(e.tell)m.word=e.tell.word;
    }else if(m.tell&&m.tell.remaining<=0)m.releaseAt=time;
    m.tell=e.tell;
    if(e.flash>0)m.releaseAt=undefined;
    if(e.chargePhase==='windup'||e.chargePhase==='rush'){
        const rush=e.chargePhase==='rush';
        m.word='charge';
        rig.step(time,rush?'dive':'cast',Math.min(1,Math.max(0,1-e.chargeClock/(rush?.85:.75))),m);
    }else if(e.dash)rig.step(time,'dive',Math.min(1,Math.max(0,1-e.dash.remaining/(.28*e.dash.speed))),m);
    else if(e.tell)rig.step(time,'cast',Math.min(1,Math.max(0,1-e.tell.remaining/e.tell.duration)),m);
    else if(e.flash>0)rig.step(time,'hit',1-Math.min(1,e.flash/(e.maxHp?1:.18)),m);
    else if(m.releaseAt!=null&&time-m.releaseAt<.36)rig.step(time,'release',(time-m.releaseAt)/.36,m);
    else if(Math.max(Math.abs(m.forward),Math.abs(m.side),Math.abs(m.turn))>.04)rig.step(time,'locomotion',m.phase,m);
    else rig.step(time,'idle',0,m);
}
window.FieldModels={create,warn,poseFrog,poseCreature,expressive,poseBat:poseCreature};
})();
