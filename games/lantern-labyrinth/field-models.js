// Bake the study's rigid parts into one skinned draw. Only animated joints need matrices.
(() => {
'use strict';
const T=window.THREE;
const expressive=new Set([4,5,9,12,17,18,20,23,31,35,37]);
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
    // Pooled Lantern Mice and Rushwicks may join a den on their next use.
    const ears=model===4&&(rank===2||rank===3)?{patches:[],remaining:0,calling:false}:null;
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
        if(ears&&parent.name==='Wax ear'){
            const colors=paint.subarray(3*base,3*(base+position.count));
            ears.patches.push({colors,rest:colors.slice(),inner:o.userData.surface==='membrane'});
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
    if(skinUV||detailUV){
        // Keep pupils, furrows and the spaces between armor plates dark
        // when an attack charges. Reuse the lit pigment, without another map.
        const coat=stone.onBeforeCompile,program=stone.customProgramCacheKey();
        stone.customProgramCacheKey=()=>program+'-signal';
        stone.onBeforeCompile=(shader,renderer)=>{
            coat(shader,renderer);
            shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
                '#include <emissivemap_fragment>\n'+
                'totalEmissiveRadiance *= .045 + .91 * clamp(dot(diffuseColor.rgb, vec3(.81, .63, .35)), .0, 1.);');
        };
    }
    const skin=canSkin && bones.length>1;
    if(ears){
        ears.attribute=geo.attributes.color;
        if(skin)ears.joints=bones.filter(b=>b.name==='Wax ear');
    }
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
    return {mesh,stone,ears,step:skin?(t,action,phase,distance)=>{
        const reach=typeof distance==='object'?distance:distance==null?undefined:Math.max(.1,distance/(heightInWorld*horizontal*pivot.scale.x)-.8);
        pose(t,action,phase,reach);
        if(ears?.remaining&&(!action||action==='idle'||action==='locomotion')){
            // Raise the cups, then cock first one ear and then the other.
            // The strike, leap and flinch retain their original silhouettes.
            for(const ear of ears.joints){
                const side=Math.sign(ear.position.x),lift=Math.min(1,ears.remaining*5);
                const turn=Math.sin(t*4+side*1.2);
                ear.rotation.z+=side*lift*(.85+.16*turn);
                ear.rotation.y-=side*lift*(.19+.22*turn);
                ear.rotation.x+=.23*lift;
            }
        }
        pivot.updateMatrixWorld(true);dirty=true}:null};
}
function create(enemy,canSkin){
    const {mesh,stone,step,ears}=batch(enemy.model,enemy.rank,enemy.height,canSkin);
    const group=new T.Group(),body=new T.Group();
    body.scale.setScalar(enemy.height);body.add(mesh);group.add(body);
    group.position.set(enemy.x,0,enemy.z);
    Object.assign(group.userData,{body,stone,step,limbs:[],stride:0,nextPose:0});
    if(ears)group.userData.ears=ears;
    return group;
}
// Use the search clock, independent of the offset motion clock or sound.
// Light the backs too, so the tell reads from behind and on static rigs.
function listen(rig,e,now){
    const ears=rig.ears;
    if(!ears)return;
    const active=!!ears.remaining;
    const calling=!!(e.pack&&e.health>0&&e.tell?.wickCall);
    ears.remaining=calling?e.tell.remaining:e.pack&&e.health>0&&e.listenUntil>now?e.listenUntil-now:0;
    if(active===!!ears.remaining && ears.calling===calling)return;
    ears.calling=calling;
    for(const {colors,rest,inner} of ears.patches){
        if(!ears.remaining)colors.set(rest);
        else for(let i=0;i<colors.length;i+=3){
            colors[i]=rest[i]+(inner?2.3:.95);
            // Pink ears distinguish the singer from listening neighbors
            // even with a motionless model.
            colors[i+1]=rest[i+1]+(calling?.16:inner?1.51:.26);
            colors[i+2]=rest[i+2]+(calling?(inner?1.74:.62):inner?.15:.015);
        }
    }
    ears.attribute.needsUpdate=true;
}
// Pond Pip sings directly under an approaching Ranger. The near edge of
// that footprint is below eye level. Raise a few translucent reeds on the
// true perimeter so a level camera can read the warning and its timing.
function reeds(){
    const g=new T.BufferGeometry(),pos=[],colors=[],idx=[];
    const pale=new T.Color(0xffeeaa).convertSRGBToLinear();
    const red=new T.Color(0xe63b32).convertSRGBToLinear();
    const gold=new T.Color(0xff9b48).convertSRGBToLinear();
    function point(a,y,color){
        pos.push(Math.cos(a),y,Math.sin(a));
        colors.push(color.r,color.g,color.b);
        return pos.length/3-1;
    }
    for(let i=0;i<24;i++){
        const a=i*Math.PI/12,h=i%3===0?1.2:i%2?.93:1.04;
        let base=point(a-.042,0,red);
        point(a-.012,h-.12,gold);point(a+.015,h-.12,pale);point(a+.042,0,red);
        idx.push(base,base+1,base+2,base,base+2,base+3);
        const cap=point(a,h-.14,red);
        point(a-.036,h-.06,gold);point(a,h+.025,pale);point(a+.036,h-.06,pale);
        idx.push(cap,cap+1,cap+2,cap,cap+2,cap+3);
        for(let k=0;k<3;k++){
            const b=a+(k-1.5)*Math.PI/36;
            const crest=h-.2-.13*Math.abs(k-1.5);
            const end=h-.2-.13*Math.abs(k-.5);
            base=point(b,crest-.03,red);
            point(b,crest,gold);point(b+Math.PI/36,end,pale);point(b+Math.PI/36,end-.03,red);
            idx.push(base,base+1,base+2,base,base+2,base+3);
        }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(idx);
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,vertexColors:true,
        toneMapped:false,side:T.DoubleSide,depthWrite:false}));
    mesh.name='Reed song · perimeter';
    return mesh;
}
// Unit-space threads ride the same rectangle as the low hit. One retained
// mesh per weaver, reused for both animated and reduced motion.
function silkNet(){
    const vertices=[];
    function vertex(x,y){
        vertices.push(Math.max(-.5,Math.min(.5,x)),Math.max(-.5,Math.min(.5,y)),.004);
    }
    function thread(a,b,c,d,width){
        const dx=c-a,dy=(d-b)*6,s=width/Math.hypot(dx,dy);
        const x=dy*s,y=-dx*s/6;
        vertex(a-x,b-y);vertex(a+x,b+y);vertex(c+x,d+y);
        vertex(a-x,b-y);vertex(c+x,d+y);vertex(c-x,d-y);
    }
    // The brighter outer fibers mark the two collision edges.
    // A bowed cross thread links each edge to the central strand.
    thread(0,.5,0,-.5,.006);
    for(const side of [-1,1]){
        const edge=.488*side;
        thread(edge,.5,edge,-.5,.012);
        thread(0,.5,edge,.24,.008);
        for(const y of [.24,-.06,-.37]){
            let x=0,h=y;
            for(let i=1;i<=6;i++){
                const u=i/6,a=edge*u,b=y+.16*u*(1-u);
                thread(x,h,a,b,.007);
                x=a;h=b;
            }
        }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:0x89fff2,transparent:true,
        toneMapped:false,side:T.DoubleSide,depthWrite:false}));
    mesh.name='Threadling · silk';
    mesh.renderOrder=1;
    return mesh;
}
// The lookout's sling shares the red crack beneath it. Contrasting inlaid
// edges and three chevrons keep the second lane distinct in stills and in fog.
function slingMarks(){
    const points=[],colors=[];
    for(const [layer,tint] of [0x6d2112,0xffde91].entries()){
        const dye=new T.Color(tint).convertSRGBToLinear();
        function tri(a,b,c){
            for(const [x,y] of [a,b,c]){
                points.push(x,y,.008);
                colors.push(dye.r,dye.g,dye.b);
            }
        }
        for(const side of [-1,1]){
            const a=side*(layer?.483:.499),b=side*(layer?.467:.453);
            tri([a,-.499],[a,.499],[b,.499]);
            tri([a,-.499],[b,.499],[b,-.499]);
            for(const y of [.04,.215,.39]){
                if(layer)tri([0,y-.037],[side*.212,y+.022],[0,y-.006]);
                else tri([0,y-.05],[side*.33,y+.045],[0,y+.007]);
            }
        }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
        transparent:true,opacity:.90,depthWrite:false,toneMapped:false}));
    mesh.renderOrder=3;
    return mesh;
}
// The outer ring can sit below a level camera when a burst starts at the
// Ranger's feet. Tall stone tips give way to a knee-high ripple, sharing
// one draw call. Both silhouettes read without motion or sound.
function crackedStone(){
    const pos=[],colors=[],g=new T.BufferGeometry();
    const [coal,slate,clay,rind,ember,sun]=[0x241d2b,0x394058,0x636b82,0x9ca5ab,0xff741a,0xffeba3]
        .map(c=>new T.Color(c).convertSRGBToLinear());
    function tri(a,b,c,low,high=low,far=high){
        pos.push(...a,...b,...c);
        colors.push(low.r,low.g,low.b,high.r,high.g,high.b,far.r,far.g,far.b);
    }
    const [jade,foam]=[0x148988,0xb7fff2].map(c=>new T.Color(c).convertSRGBToLinear());
    for(let layer=0;layer<3;layer++){
        const low=layer===2;
        if(low)g.userData.tall=pos.length/3;
        for(let i=0;i<10;i++){
            const angle=i*Math.PI/5+.09*Math.sin(i*14);
            const u=Math.sin(angle),v=Math.cos(angle);
            const at=(r,s,h=.005)=>[r*u-s*v,r*v+s*u,h];
            const tilt=Math.sin(19*i+.5);
            if(!layer||low){
                // The dark cut still reads over a bright patch of paving.
                // Fork each seam toward its own raised piece of flagstone.
                for(const broad of [true,false]){
                    const w=broad?.016:.005,y=broad?.005:.008,ink=broad?coal:low?foam:sun;
                    const n=.095*Math.sin(27*i+1);
                    const a=at(.43,n-w,y),b=at(.43,n+w,y);
                    const c=at(.68,-.05-w,y),d=at(.68,-.05+w,y);
                    tri(at(.08,-n,y),a,b,ink);
                    tri(a,c,d,ink);tri(a,b,d,ink);
                    tri(c,d,at(.954,0,y),ink);
                    tri(c,d,at(.82,-.19+.03*tilt,y),ink);
                }
            }
            if(low){
                // A splintered crest along each seam. At r=1.9 its highest
                // point is .046 + .185 * 1.9 = .398, below the .4 m jump.
                for(const side of [-1,1]){
                    let prev;
                    for(const [s,h] of [[0,.09],[.127,.185],[.194,.163],[.27,.04]]){
                        const r=Math.sqrt(.995*.995-s*s);
                        const row=[at(r-.17,s*side,.01),at(r-.028,s*side,h-.038),at(r,s*side,h)];
                        if(prev){
                            tri(prev[0],row[0],row[1],coal,slate,jade);
                            tri(prev[0],row[1],prev[1],coal,jade);
                            tri(prev[1],row[1],row[2],jade,jade,foam);
                            tri(prev[1],row[2],prev[2],jade,foam);
                        }
                        prev=row;
                    }
                }
                continue;
            }
            // Two flanks of the same broken slab. Split through the middle
            // along a glowing seam, with a sloped, chipped cap on each side.
            const side=(layer?1:-1)*(i%3?1:-1);
            const cut=Math.cos(31*i+13*layer),h=(layer?.221:.344)+.038*cut;
            let prev,tone=[coal,slate];
            for(const [y,fork,width,r] of [[-.04,0,.129,.854],[.36,.023,.121,.86],
                [.58,-.003,.09,.874],[.92,.018,.077,.889],[1,0,.048,.936]]){
                const level=y<0?y:y*h;
                const seam=fork+.047*tilt*y;
                const edge=seam+width*side*(1+cut*.28);
                const cliff=level+(cut-.2)*.055;
                const row=[at(r,seam+side*.005,level),at(r-.003,seam+side*.016,level),
                    at(r+.023*cut,edge,cliff),at(.966,edge*.87,cliff*.87),
                    at(.974,seam+side*.006,level*.93)];
                const shade=y<0?[coal,slate]:y<.5?[clay,coal]:y<.9?[slate,clay]:y<1?[clay,slate]:[rind,rind];
                if(prev)for(let k=0;k<5;k++){
                    const j=(k+1)%5;
                    if(k===1||k===3){
                        tri(prev[k],row[k],row[j],tone[0],shade[0],shade[1]);
                        tri(row[j],prev[j],prev[k],shade[1],tone[1],tone[0]);
                    }else{
                        const base=k===2?slate:ember,tip=k===0?sun:k===4?ember:y===1?rind:clay;
                        tri(prev[k],row[k],row[j],base,tip);
                        tri(row[j],prev[j],prev[k],tip,base);
                    }
                }
                prev=row;tone=shade;
            }
            tri(prev[0],prev[2],prev[4],sun,rind);
            tri(prev[2],prev[3],prev[4],clay,rind);
            // Small slivers lifted where the floor breaks.
            for(let k=0;k<2;k++){
                const a=side*(.09+.081*k),b=.826+.053*Math.sin(i*7+k+layer);
                const top=at(b,a,.039+.023*Math.cos(i*9-k));
                const left=at(b-.027,a-.052,-.022),right=at(b-.043,a+.032,-.022);
                const back=at(b+.048,a+.01,-.022),lip=at(b-.04,a-.022,.014);
                tri(left,lip,top,slate,clay);tri(lip,right,top,rind,slate,clay);
                tri(back,top,right,coal,clay);tri(left,top,back,coal,rind,clay);
            }
        }
        if(!layer)g.userData.single=pos.length/3;
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
        toneMapped:false}));
    mesh.renderOrder=3;
    return mesh;
}
// One draw for the whole marked strip. A dark keyline separates the
// landing zone from pale paving. Hand-cut barbs point from +Y to -Y in
// local space, along the committed attack even if the caster turns.
function warningLane(){
    const xyz=[],rgba=[],indices=[];
    function point(x,y,c,a){
        xyz.push(x,y,0);
        rgba.push(c,c,c,a);
        return xyz.length/3-1;
    }
    function quad(a,b,c,d){indices.push(a,b,c,c,d,a)}
    // The outer rails sit exactly at half-width. A faint wash between
    // them leaves the ground and any crossing attack visible.
    for(const side of [-1,1]){
        let low,high;
        for(const [w,ink,weight] of [[0,.91,.17],[.335,.7,.31],[.397,.11,.57],
            [.411,.028,.8],[.423,1,.94],[.456,1,1],[.474,.42,.84],[.486,.025,.84],[.5,.02,.75]]){
            const x=side*w;
            const l=point(x,-.5,ink,weight),h=point(x,.5,ink,weight);
            if(w)quad(low,l,h,high);
            low=l;high=h;
        }
    }
    for(const y of [-.5,.5]){
        const end=y*.971;
        quad(point(-.423,y,.075,.86),point(.423,y,.075,.86),
            point(.423,end,1,1),point(-.423,end,1,1));
    }
    const striped=indices.length;
    for(let i=0;i<5;i++){
        const y=-.422+.19*i;
        for(const side of [-1,1]){
            const left=side*(.27+.02*(i%3));
            const tip=point(0,y,1,1),wing=point(left,y+.087,1,.43);
            const notch=point(0,y+.055,.76,.69);
            quad(tip,wing,point(left*.59,y+.081,.79,.77),notch);
            quad(tip,wing,point(left,y+.077,.16,.6),point(0,y-.016,.02,.92));
        }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
    geometry.setIndex(indices);
    geometry.userData.striped=striped;
    const ink=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false});
    const lane=new T.Mesh(geometry,ink);
    lane.name='Attack lane';
    lane.rotation.x=-Math.PI/2;
    return lane;
}
function warn(object,e,reduced){
    const tell=e.tell, rig=object.userData;
    if(!tell){if(rig.area)rig.area.visible=false;return}
    if(!rig.area){
        const area=rig.area=new T.Group();
        const ring=new T.RingGeometry(.93,1,48);
        const paint=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false});
        for(let i=0;i<3;i++){
            const part=new T.Mesh(ring,paint);
            part.rotation.x=-Math.PI/2;
            area.add(part);
        }
        area.position.y=.046;object.add(area);
    }
    const area=rig.area, [outer,inner,wave]=area.children;
    if(tell.lane&&!rig.lane)area.add(rig.lane=warningLane());
    const lane=rig.lane;
    area.visible=true;
    const progress=Math.min(1,Math.max(0,1-tell.remaining/tell.duration));
    outer.material.color.setHex(tell.seal?0xb11c03:(tell.word==='tongue'||tell.wickCall)?0xff6794:tell.low?0x4dfff1:0xff6532);
    if(tell.seal&&lane&&!rig.sling)lane.add(rig.sling=slingMarks());
    if(rig.sling)rig.sling.visible=!!tell.seal;
    if(tell.counter&&tell.word==='dart'&&!tell.lane){
        if(!rig.stoneMarker)outer.add(rig.stoneMarker=crackedStone());
        area.rotation.y=-e.heading;
        const stone=rig.stoneMarker,g=stone.geometry;
        stone.visible=true;
        const split=g.userData.tall;
        if(tell.low)g.setDrawRange(split,g.attributes.position.count-split);
        else g.setDrawRange(0,tell.chain?split:g.userData.single);
        stone.scale.z=reduced||tell.low?1:.73+.36*progress;
        stone.material.color.setHex(tell.chain||tell.low?0xffffff:0xff946b);
    }else if(rig.stoneMarker)rig.stoneMarker.visible=false;
    const web=tell.silk&&tell.lane;
    outer.material.opacity=tell.seal?.3+progress*.3:web?.21+progress*.39:.43+progress*.52;
    if(web){
        if(!rig.silk)lane.add(rig.silk=silkNet());
        rig.silk.visible=true;
        rig.silk.material.opacity=.68+progress*.25;
    }else if(rig.silk)rig.silk.visible=false;
    const x=(tell.lane?(tell.x+tell.fromX)/2:tell.x)-e.x;
    const z=(tell.lane?(tell.z+tell.fromZ)/2:tell.z)-e.z;
    const cos=Math.cos(e.heading),sin=Math.sin(e.heading);
    area.position.set(x*cos-z*sin,.046,x*sin+z*cos);
    if(lane)lane.visible=!!tell.lane;
    outer.visible=!tell.lane;
    if(e.model===6&&tell.word==='note'&&!tell.lane){
        if(!rig.reeds)area.add(rig.reeds=reeds());
        rig.reeds.visible=true;
        // Keep the musical staff fixed to the marked ground if Pip turns.
        area.rotation.y=-e.heading;
        rig.reeds.scale.set(tell.radius,reduced?1:.91+.18*progress,tell.radius);
        rig.reeds.material.opacity=.64+.3*progress;
    }else if(rig.reeds)rig.reeds.visible=false;
    inner.visible=!tell.lane && tell.inner>0;
    wave.visible=!tell.lane && !reduced;
    if(tell.lane){
        const dx=tell.x-tell.fromX,dz=tell.z-tell.fromZ;
        area.rotation.y=Math.atan2(dx,dz)-e.heading;
        lane.scale.set(tell.radius*2,Math.hypot(dx,dz),1);
        lane.material.color.copy(outer.material.color).convertSRGBToLinear();
        lane.material.opacity=web||tell.seal?.55+progress*.32:.71+progress*.29;
        const g=lane.geometry;
        g.setDrawRange(0,web||tell.seal?g.userData.striped:g.index.count);
    }else{
        outer.scale.setScalar(tell.radius);
        inner.scale.setScalar(tell.inner||0);
        wave.scale.setScalar((tell.inner||0)+(tell.radius-(tell.inner||0))*progress);
    }
}
// Reduced motion keeps the warning silhouette. Sample one pose at the
// start of a cast and restore the resting pose on release or cancellation.
// An idle creature never needs a new skeleton upload as the clock advances.
function holdWarning(rig,e,run){
    const field=run?.fire;
    const source=field?.initial && field.id===e.id ? field : null;
    const word=e.echoClock>0?'echo':e.bellClock>0?'bell':e.signal?'call':
        e.markClock>0?'mark':e.chargePhase==='windup'?'charge':e.tell?.word||source?.kind||'';
    if(rig.heldWarning===word)return;
    rig.heldWarning=word;
    if(rig.poseNative){
        const body=rig.body;
        body.scale.y=e.height;
        body.rotation.set(0,0,0);
        body.position.y=0;
        const time=e.signal?e.signal-.47:source?source.next-rig.markDelay*.38:0;
        rig.poseNative(e,0,0,word?.64:0,0,0,false,false,0,time,source);
        rig.heldLift=body.position.y;
    }else if(rig.step){
        if(!word)rig.step(e.id,'idle',0);
        else if(e.model===6){
            if(word==='tongue')rig.step(e.id,'tongue',.23,Math.hypot(e.tell.x-e.x,e.tell.z-e.z));
            else rig.step(e.id,'croak',.56);
        }else rig.step(e.id,'cast',.62,{word,turn:0,side:0,forward:0,phase:0});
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
            // Load the haunches through the whole warning. The short
            // release still meets the marked target at phase .46.
            const phase=.3*p+.16*Math.max(0,(p-.7)/.3);
            rig.step(time,'tongue',phase,rig.range);
        }else rig.step(time,'croak',p*.85);
    }else if(rig.lash&&time>=rig.lash&&time-rig.lash<.19){
        rig.step(time,'tongue',.46+2.8*(time-rig.lash),rig.range);
    }else if(e.dash)rig.step(time,'hop',1-e.dash.remaining/(.28*e.dash.speed));
    else if(e.flash>0)rig.step(time,'hit',1-Math.min(1,e.flash/(e.maxHp?1:.18)));
    else if(Math.max(Math.abs(m.forward),Math.abs(m.side),Math.abs(m.turn))>.04)rig.step(time,"locomotion",m.phase,m);
    else rig.step(time);
}
function poseCreature(rig,e,time,player,laneCast=0,run,reduced=false){
    const m=footwork(rig,e,time);
    // A room challenge has its own clock. Only the caster winds up, and
    // only for the first pulse. A regular attack can take over the pose.
    const field=e.model===37 && run?.fire;
    const channel=field?.initial && !field.length && field.id===e.id && field.delay>0;
    if(reduced){
        m.word=e.echoClock>0?'echo':e.tell?.word||(channel?field.kind:null);
        rig.step(e.id,m.word?'cast':'idle',m.word?.62:0,m);
        return;
    }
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
    // Bronze Toll's first echo is timed by the room rather than its regular
    // attack sequence. Raise both strikers while the fixed circle fills.
    if(e.model===37&&e.echoClock>0){
        m.word='echo';
        m.echoAt=time+e.echoClock;
        rig.step(time,'cast',Math.max(0,1-e.echoClock/(window.DungeonCombat?.ECHO_DELAY||1.35)),m);
        return;
    }
    if(m.echoAt!=null){
        if(time>=m.echoAt-.002&&time-m.echoAt<.36&&!(e.flash>0))m.releaseAt=Math.min(time,m.echoAt);
        m.echoAt=undefined;
    }
    if(m.field){
        // burn() marks the very same object as released. Dispelled fields
        // vanish with initial=true and must never show a landing strike.
        if(!m.field.initial&&!e.tell&&!e.dash&&!(e.flash>0))m.releaseAt=time;
        m.field=null;
    }
    if(channel&&!e.tell&&!e.dash){
        m.word=field.kind;
        m.field=field;
        m.releaseAt=undefined;
        const phase=1-(field.next-run.time)/field.delay;
        rig.step(time,'cast',Math.max(0,Math.min(1,phase)),m);
        return;
    }
    if(e.chargePhase==='windup'||e.chargePhase==='rush'){
        const rush=e.chargePhase==='rush';
        m.word='charge';
        rig.step(time,rush?'dive':'cast',Math.min(1,Math.max(0,1-e.chargeClock/(rush?.85:.75))),m);
    }else if(e.dash)rig.step(time,'dive',Math.min(1,Math.max(0,1-e.dash.remaining/(.28*e.dash.speed))),m);
    else if(e.tell)rig.step(time,'cast',Math.min(1,Math.max(0,1-e.tell.remaining/e.tell.duration)),m);
    else if(e.flash>0)rig.step(time,'hit',1-Math.min(1,e.flash/(e.maxHp?1:.18)),m);
    else if(laneCast>0){
        m.word=e.tier==='sentinel'?'fissure':'volley';
        rig.step(time,'cast',laneCast,m);
    }
    else if(m.releaseAt!=null&&time-m.releaseAt<.36)rig.step(time,'release',(time-m.releaseAt)/.36,m);
    else if(Math.max(Math.abs(m.forward),Math.abs(m.side),Math.abs(m.turn))>.04)rig.step(time,'locomotion',m.phase,m);
    else rig.step(time,'idle',0,m);
}
// One ground pass for the creatures already selected by the renderer.
// A small dense footprint fades into a broader pool of indirect shade.
// Fliers cast a wider, softer mark. Leaps never lift it off the floor.
function footprints(world,families){
    const limit=64,side=64;
    const mask=new Uint8Array(side*side*4).fill(255);
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){
        const r2=((2*i+1)/side-1)**2+((2*j+1)/side-1)**2;
        const falloff=Math.max(0,1-r2);
        mask[4*(j*side+i)+3]=Math.round(255*falloff**2*(.56+.44*Math.exp(-12*r2)));
    }
    const map=new T.DataTexture(mask,side,side,T.RGBAFormat);
    map.magFilter=map.minFilter=T.LinearFilter;
    map.needsUpdate=true;
    const shape=new T.BufferGeometry(),uv=[],index=[];
    const points=new T.BufferAttribute(new Float32Array(limit*12),3).setUsage(T.DynamicDrawUsage);
    const colors=new T.BufferAttribute(new Uint8Array(limit*16).fill(255),4,true).setUsage(T.DynamicDrawUsage);
    for(let i=0;i<limit;i++){
        const a=i*4;
        uv.push(0,0,0,1,1,1,1,0);
        index.push(a,a+1,a+2,a,a+2,a+3);
    }
    shape.setAttribute('position',points);
    shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    shape.setAttribute('color',colors);
    shape.setIndex(index);
    const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({
        color:new T.Color(0x100c25).convertSRGBToLinear(),
        map,vertexColors:true,transparent:true,depthWrite:false
    }));
    mesh.name='Vault · creature shadows';
    mesh.renderOrder=-2;
    mesh.userData.noBatch=true;
    mesh.userData.disposableTexture=map;
    mesh.frustumCulled=false;
    mesh.visible=false;
    world.add(mesh);
    let count=0;
    function add(e,d2){
        if(d2>=25*25||count>=limit||e.health<=0)return;
        const airborne=families[e.model-1]?.movement==='Aerial';
        const lift=Math.max(0,e.attackLift||0);
        const w=Math.max(e.radius*2.15,e.height*.54)*(1+lift*.14);
        const l=w*(airborne?.75:.86);
        const alpha=Math.round((airborne?83:155)*Math.min(1,(625-d2)/225)/(1+lift));
        const start=count++*4;
        points.setXYZ(start,e.x-w,.024,e.z-l);
        points.setXYZ(start+1,e.x-w,.024,e.z+l);
        points.setXYZ(start+2,e.x+w,.024,e.z+l);
        points.setXYZ(start+3,e.x+w,.024,e.z-l);
        for(let i=0;i<4;i++)colors.array[(start+i)*4+3]=alpha;
    }
    function flush(){
        mesh.visible=count>0;
        shape.setDrawRange(0,count*6);
        if(!count)return;
        points.updateRange.count=count*12;
        colors.updateRange.count=count*16;
        points.needsUpdate=colors.needsUpdate=true;
        count=0;
    }
    return {add,flush};
}
window.FieldModels={create,warn,warningLane,listen,footprints,holdWarning,poseFrog,poseCreature,expressive,poseBat:poseCreature};
})();
