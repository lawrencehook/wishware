// One WebGL context and one field rig at a time. The contact sheet keeps
// only flat snapshots. Motion is rendered on demand inside the viewer.
(function(){
    'use strict';
    const T=window.THREE;
    // The widest Bog Stilts extension and the Rust Glider's trailing claws
    // both fit this same crop. Never adjust it to flatter an individual pose.
    const width=224,height=196,viewW=960,viewH=540;
    // A volume guide for the replay only. Keep clear of the contact sheet
    // readback so even an enabled guide never changes the silhouette score.
    function guide(scene){
        const group=new T.Group();
        group.visible=false;
        scene.add(group);
        const body=[];
        for(let i=0;i<32;i++){
            const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
            for(const y of [0,1])body.push(Math.cos(a),y,Math.sin(a),Math.cos(b),y,Math.sin(b));
            if(i%8===0)body.push(Math.cos(a),0,Math.sin(a),Math.cos(a),1,Math.sin(a));
        }
        const wire=new T.BufferGeometry();
        wire.setAttribute('position',new T.Float32BufferAttribute(body,3));
        const overlay={depthTest:false,depthWrite:false,toneMapped:false,transparent:true};
        const waist=new T.LineSegments(wire,new T.LineBasicMaterial({...overlay,color:0x43f4df,opacity:.94}));
        const rim=new T.Mesh(new T.RingGeometry(.91,1,48),new T.MeshBasicMaterial({...overlay,color:0xffda5a}));
        const shadow=new T.Mesh(new T.RingGeometry(.842,1.061,48),new T.MeshBasicMaterial({...overlay,color:0x18132f}));
        group.add(waist,shadow,rim);
        waist.renderOrder=100;shadow.renderOrder=101;rim.renderOrder=102;
        const delta=new T.Vector3();
        return {
            show(bounds,camera){
                group.visible=!!bounds;
                if(!bounds)return;
                const {head,body}=bounds;
                waist.position.copy(body);
                waist.scale.set(body.radius,body.height,body.radius);
                // Project the actual silhouette of the sphere, including
                // its apparent size when the camera is close to a snout.
                delta.copy(head).sub(camera.position);
                const share=head.radius**2/delta.lengthSq();
                rim.visible=shadow.visible=share<1;
                if(!rim.visible)return;
                rim.position.copy(head).addScaledVector(delta,-share);
                rim.scale.setScalar(head.radius*Math.sqrt(1-share));
                rim.lookAt(camera.position);
                shadow.position.copy(rim.position);
                shadow.scale.copy(rim.scale);
                shadow.quaternion.copy(rim.quaternion);
            },
            dispose(){
                for(const child of group.children){child.geometry.dispose();child.material.dispose()}
                scene.remove(group);
            }
        };
    }
    function create(canvas){
        const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
        const canMove=renderer.capabilities.floatVertexTextures!==false;
        renderer.outputEncoding=T.sRGBEncoding;
        renderer.toneMapping=T.ACESFilmicToneMapping;
        renderer.toneMappingExposure=1.23;
        const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,viewW/viewH,.06,80);
        const sun=new T.DirectionalLight(0xffdcaa,1.12),torch=new T.PointLight(0xffbe7d,1.4,10,1.2);
        sun.position.set(6,20,8);
        scene.add(new T.HemisphereLight(0xd3e3ff,0x957095,.95),sun,torch);
        const grid=new T.GridHelper(32,32,0x405e69,0x344858);
        grid.position.set(38.4,0,38.4);
        scene.add(grid);
        let volumes;
        let actor,current,reduced,ward,lane,beacon;
        function mesh(geometry,material,parent,x=0,y=0,z=0){
            const m=new T.Mesh(geometry,material);
            m.position.set(x,y,z);parent.add(m);
            return m;
        }
        function discard(){
            if(!actor)return;
            scene.remove(actor);
            const materials=new Set(),geometry=new Set();
            actor.traverse(o=>{
                o.skeleton?.dispose();
                if(o.geometry)geometry.add(o.geometry);
                if(o.material)materials.add(o.material);
            });
            // The surface atlas is a shared game asset, retained across rigs.
            for(const g of geometry)g.dispose();
            for(const m of materials)m.dispose();
            renderer.renderLists.dispose();
            actor=current=ward=lane=beacon=null;
        }
        function prepare(clip,quiet){
            if(current!==clip||reduced!==quiet){
                discard();
                actor=clip.actor.native?makeDungeonEnemy(T,mesh,clip.actor,DungeonCombat):
                    FieldModels.create(clip.actor,canMove&&!quiet);
                scene.add(actor);
                current=clip;reduced=quiet;
            }
            // The shared fur/feather surface loads asynchronously on first
            // use. Avoid painting a permanently blank coat into the strip.
            const atlas=actor.userData.stone.normalMap;
            return !atlas||!!atlas.image?.width;
        }
        function warnings(s){
            const rig=actor.userData;
            if(s.signal&&!beacon)beacon=mesh(new T.RingGeometry(.77,1,24),new T.MeshBasicMaterial({
                color:0xffd05f,transparent:true,side:T.DoubleSide,depthWrite:false
            }),actor,0,current.actor.height+.32,0);
            if(beacon){
                const t=1-Math.max(0,s.signal-s.time)/.95;
                beacon.visible=!!s.signal;
                beacon.scale.setScalar(reduced?.25:.12+.28*t);
                beacon.material.opacity=.5+.5*t;
            }
            if(rig.warning){
                const show=s.winding>0||s.markClock>0;
                rig.warning.visible=rig.sparks.visible=show;
                rig.sweep.visible=show&&!reduced;
                rig.warning.material.opacity=.58+.42*s.winding;
                rig.sweep.scale.setScalar(s.winding);
                const dx=s.markClock?s.markX-s.x:0,dz=s.markClock?s.markZ-s.z:0;
                const c=Math.cos(s.heading),sn=Math.sin(s.heading);
                rig.warning.position.set(dx*c-dz*sn,.035,dx*sn+dz*c);
                rig.sweep.position.copy(rig.warning.position);
                rig.sparks.position.copy(rig.warning.position);
                rig.sparks.rotation.y=-s.heading;
            }
            if(s.tell||rig.area)FieldModels.warn(actor,s,reduced);
            if(s.charge==='windup'&&!lane){
                lane=new T.Mesh(new T.PlaneGeometry(2*(current.actor.radius+.5),7.65),
                    new T.MeshBasicMaterial({color:0xff633b,transparent:true,depthWrite:false}));
                lane.position.set(0,.047,-7.65/2);
                lane.rotation.x=-Math.PI/2;
                actor.add(lane);
            }
            if(lane){
                lane.visible=s.charge==='windup';
                lane.material.opacity=.58-.4*s.chargeClock/.75;
            }
            if(s.ward&&!ward){
                ward=new T.Mesh(new T.OctahedronGeometry(.22),new T.MeshBasicMaterial({color:0xffce62}));
                ward.position.set(0,.48,-.33);
                ward.scale.set(.86,1,.28);rig.body.add(ward);
            }
            if(ward)ward.visible=s.ward;
        }
        function pose(tick,track,replay,aim){
            const s=current.frames[tick],rig=actor.userData;
            actor.position.set(s.x,0,s.z);
            actor.rotation.y=s.heading;
            rig.stone.emissive.setHex(current.actor.caster?0xb12dff:0xff380d);
            rig.stone.emissiveIntensity=s.winding>0?.22+s.winding*.7:0;
            rig.step?.(...s.pose);
            rig.body.position.y=s.lift+(reduced?0:s.sway);
            rig.body.rotation.x=reduced?0:s.pitch;
            rig.body.scale.y=current.actor.height*(reduced?1:s.scale);
            if(!reduced&&rig.poseNative)rig.poseNative(s,s.pose[0],s.swing,s.winding,s.strike,
                0,s.moving,false,0,s.time);
            if(replay)warnings(s);
            else {
                if(rig.warning)rig.warning.visible=rig.sweep.visible=rig.sparks.visible=false;
                if(beacon)beacon.visible=false;
                if(lane)lane.visible=false;
                if(ward)ward.visible=false;
                if(rig.area)rig.area.visible=false;
            }
            grid.visible=replay;
            camera.position.set(track?s.x:s.eyeX,1.6,track?s.z+8:s.eyeZ);
            camera.rotation.set(track?-.025:-.14,0,0,'YXZ');
            torch.position.set(camera.position.x,2.7,camera.position.z);
            if(aim&&!volumes)volumes=guide(scene);
            volumes?.show(aim&&(reduced?s.stillAim:s.aim),camera);
            renderer.render(scene,camera);
        }
        function strip(target){
            // Crop the middle of a regular 960 × 540 frame. No per-species
            // fitting or zoom. All four poses retain their world-space size.
            if(canvas.width!==4*width)renderer.setSize(4*width,height,false);
            // Leave headroom for tall forms and the 1st-stage crown.
            // Moving the crop up by 24px preserves the same scale at 8m.
            const tall=current.actor.rank===1||current.actor.height>=2.4;
            camera.setViewOffset(viewW,viewH,(viewW-width)/2,tall?174:198,width,height);
            renderer.setScissorTest(true);
            for(const [i,tick] of current.marks.entries()){
                renderer.setViewport(i*width,0,width,height);
                renderer.setScissor(i*width,0,width,height);
                pose(tick,true,false);
            }
            target.width=width*4;target.height=height;
            const ctx=target.getContext('2d',{willReadFrequently:true});
            ctx.drawImage(canvas,0,0);
            const shift=TellCapture.outline(ctx.getImageData(0,0,width*4,height).data,width,height);
            discard();
            return shift;
        }
        function frame(tick,track,aim=false){
            if(canvas.width!==viewW){
                renderer.setSize(viewW,viewH,false);
                renderer.setScissorTest(false);
                renderer.setViewport(0,0,viewW,viewH);
                camera.clearViewOffset();
            }
            pose(tick,track,true,aim);
        }
        function dispose(){
            volumes?.dispose();discard();grid.material.dispose();grid.geometry.dispose();renderer.dispose();
        }
        return {prepare,strip,frame,discard,dispose,canMove};
    }
    window.TellStage={create};
})();
