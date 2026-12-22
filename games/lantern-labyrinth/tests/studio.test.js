const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const window={THREE};
const context=vm.createContext({window,THREE});
for(const script of ['enemy-model','design/sculpts-a','design/sculpts-b','design/sculpts-c','design/sculpts-live','design/portrait','frog-skin','creature-surface','design/studio','field-models']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..',script+'.js'),'utf8'),context,{filename:script});
}
test('all five forms of each family fit the inspection camera and animate with finite transforms',()=>{
    assert.equal(Object.keys(window.monsterSculpts).length,37);
    for(let id=1;id<=37;id++)for(let r=1;r<=5;r++){
        const rig=window.studio.sculpt(id,r);
        const tag=id+' / '+r;
        let parts=0;
        rig.pivot.traverse(o=>{
            if(!o.isMesh)return;
            parts++;
            assert.ok(o.geometry.attributes.normal && o.material.isMaterial,tag);
        });
        assert.ok(parts>=2,tag);
        for(const t of [0,1,3.67]){
            rig.pose(t);
            const box=new THREE.Box3().setFromObject(rig.pivot);
            assert.ok(box.max.y<2.15 && box.min.y> -2.15 && box.min.x> -3.1 && box.max.x<3.1,tag+JSON.stringify(box));
        }
        rig.dispose();
    }
});

test('the five dungeon rigs have readable fallback portraits',()=>{
    for(let id=33;id<=37;id++){
        const rig=window.studio.sculpt(id,1);
        rig.pose(1);
        const pixels=window.portraitPixels(rig.pivot,180,120);
        assert.ok(pixels.filter((x,i)=>i%4===3 && x>0).length>900);
        rig.dispose();
    }
});
test('one studio context serves thumbnails, animation and inspection',()=>{
    let renders=0,contexts=0;
    window.WebGLRenderingContext=class {};
    window.THREE.WebGLRenderer=class {
        constructor(){
            contexts++;
            this.domElement={addEventListener(){}};
            this.renderLists={dispose(){}};
        }
        setSize(width,height){Object.assign(this.domElement,{width,height})}
        render(scene,camera){
            assert.ok(scene.isScene && camera.isOrthographicCamera);
            assert.equal(scene.children.filter(o=>o.isGroup).length,1);
            renders++;
        }
    };
    const ctx=new Proxy({canvas:{width:300,height:200},createRadialGradient:()=>({addColorStop(){}})},
        {get:(o,k)=>o[k]??(()=>{})});
    for(const id of [1,12,25,33,37]){
        assert.ok(window.studio.draw(ctx,id,1,1));
        ctx.canvas={width:900,height:600};
        for(let i=0;i<3;i++)assert.ok(window.studio.draw(ctx,id,4,i,i*.3,true));
        window.studio.release();
        ctx.canvas={width:300,height:200};
    }
    assert.equal(contexts,1);
    assert.equal(renders,20);
});

// Count the actual merged buffers. This catches detail leaking into the
// dungeon models without depending on the test machine's frame rate.
function checkFieldBudget(mesh,tag){
    const {geometry,skeleton}=mesh;
    const bytes=[geometry.index,...Object.values(geometry.attributes)]
        .reduce((n,attribute)=>n+attribute.array.byteLength,0);
    assert.ok(geometry.index.count/3<=10000,tag+' exceeds 10k triangles');
    assert.ok(bytes<=512*1024,tag+' exceeds 512 KiB of geometry');
    assert.ok(skeleton.bones.length<=40,tag+' exceeds 40 joints');
}
test('frog surface detail shares one atlas across the five portraits and single-draw field rigs',()=>{
    let atlas;
    for(let rank=1;rank<=5;rank++){
        const portrait=window.studio.sculpt(6,rank);
        let triangles=0,marked=0;
        portrait.pivot.traverse(o=>{
            if(!o.isMesh)return;
            triangles+=(o.geometry.index||o.geometry.attributes.position).count/3;
            if(!o.userData.frogSkin)return;
            marked++;
            atlas??=o.material.normalMap;
            assert.ok(atlas?.generateMipmaps);
            assert.equal(o.material.normalMap,atlas);
            assert.equal(o.geometry.attributes.uv.count,o.geometry.attributes.position.count);
        });
        assert.ok(marked>=6&&triangles<100000);
        portrait.dispose();
        const rig=window.FieldModels.create({model:6,rank,x:0,z:0,height:1.6},true);
        const meshes=[];
        rig.traverse(o=>{if(o.isMesh)meshes.push(o)});
        assert.equal(meshes.length,1);
        const {geometry,material}=meshes[0];
        checkFieldBudget(meshes[0],'6 / '+rank);
        assert.equal(material.normalMap,atlas);
        assert.ok(geometry.index.count/3<9000);
        const {uv,position,color}=geometry.attributes;
        assert.equal(uv.count,position.count);
        assert.ok(color.array.every(Number.isFinite));
        assert.ok(uv.array.some(v=>v<0)&&uv.array.some(v=>v>1.5));
        assert.ok(uv.array.every(Number.isFinite));
    }
});

test('frog gaze is repeatable, converges for a lash and blinks without flattening the eye',()=>{
    for(let rank=1;rank<=5;rank++){
        const study=window.studio.sculpt(6,rank);
        const {eyes}=study.pivot.userData.frog;
        const [left,right]=eyes;
        const read=()=>eyes.map(({globe,pupil,upper,lower})=>[
            globe.rotation.y,globe.position.z,pupil.scale.y,upper.rotation.x,lower.rotation.x
        ]);
        study.pose(.64);
        assert.ok(left.globe.rotation.y<0&&right.globe.rotation.y<0);
        const glance=read();
        study.pose(.64,'tongue',.35);
        assert.ok(left.globe.rotation.y>0&&right.globe.rotation.y<0);
        assert.ok(left.pupil.scale.y>glance[0][2]);
        study.pose(.64,'knockout',1);
        assert.ok(left.upper.rotation.x>-.2&&left.lower.rotation.x<Math.PI);
        assert.equal(left.socket.scale.y,1);
        study.pose(.64);
        assert.deepEqual(read(),glance);
        study.dispose();
    }
});

test('field footwork follows forward, reverse, lateral and angular travel without mistaking a wrap for a spin',()=>{
    const seen=[],rig={step:(t,action,p,m)=>seen.push({action,p,...m})};
    const e={x:0,z:0,height:2,heading:0};
    const sample=t=>window.FieldModels.poseFrog(rig,e,t);
    sample(0);
    e.z=-.15;sample(.1);assert.ok(seen.at(-1).forward>.8);
    e.z=0;sample(.2);assert.ok(seen.at(-1).forward<-.6);
    e.x=-.15;sample(.3);assert.ok(seen.at(-1).side>.8);
    e.x=0;sample(.4);assert.ok(seen.at(-1).side<-.6);
    e.heading=Math.PI-.005;sample(1);
    e.heading=.005-Math.PI;sample(1.1);
    assert.ok(Math.abs(seen.at(-1).turn)<.1);
    e.heading+=.2;sample(1.2);
    assert.ok(seen.at(-1).turn>.8);
    assert.equal(seen.at(-1).action,'locomotion');
    e.tell={word:'tongue',duration:1,remaining:.2,x:3,z:0};
    window.FieldModels.poseFrog({step:(t,action,p,range)=>assert.equal(range,3)},e,2);
});
test('all frog gaits wrap cleanly and restore the idle rig after a pivot',()=>{
    for(let rank=1;rank<=5;rank++){
        const rig=window.studio.sculpt(6,rank);
        function pose(action,phase,gait){
            rig.pose(.4,action,phase,gait);
            rig.pivot.updateMatrixWorld(true);
            const out=[];
            rig.pivot.traverse(o=>out.push(...o.matrixWorld.elements));
            return out;
        }
        const idle=pose('idle');
        for(const gait of [{forward:1},{forward:-1},{side:1},{side:-1},{turn:1},{turn:-1}]){
            const a=pose('locomotion',0,gait),b=pose('locomotion',1,gait);
            assert.ok(a.every((v,i)=>Math.abs(v-b[i])<1e-6));
            assert.notDeepEqual(a,pose('locomotion',.31,gait));
        }
        assert.deepEqual(pose('idle'),idle);
        rig.dispose();
    }
});

test('Hearth Bat studies fold their wings to dive and retain the single field draw',()=>{
    for(let rank=1;rank<=5;rank++){
        const rig=window.studio.sculpt(31,rank);
        const wing=rig.pivot.getObjectByName('Hearth wing');
        const ear=rig.pivot.getObjectByName('Listening ear');
        assert.ok(rig.pivot.getObjectByName('Ember membrane').geometry.attributes.color);
        rig.pose(.1);
        const span=Math.abs(wing.scale.x), tilt=ear.rotation.z;
        rig.pose(.1,'dive',.5);
        assert.ok(Math.abs(wing.scale.x)<span);
        assert.notEqual(ear.rotation.z,tilt);
        rig.dispose();
        const field=window.FieldModels.create({model:31,rank,x:0,z:0,height:1.5},true);
        window.FieldModels.poseBat(field.userData,{tell:{duration:.7,remaining:.2}},.4);
        let meshes=0;
        field.traverse(o=>{if(o.isMesh){
            meshes++;
            assert.ok(o.geometry.attributes.color.array.every(Number.isFinite));
            assert.ok(o.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
        }});
        assert.equal(meshes,1);
    }
});

test('primary cast and directional poses survive the single-draw bake at every rank',()=>{
    const {FieldModels}=window;
    for(const model of [4,9,12,17,18,20,23,31,35]){
        assert.ok(FieldModels.expressive.has(model));
        for(let rank=1;rank<=5;rank++){
            const e={model,rank,x:0,z:0,height:1.6,heading:0};
            const field=FieldModels.create(e,true);
            const mesh=field.userData.body.children[0],tag=model+' / '+rank;
            assert.ok(mesh.isSkinnedMesh,tag);
            checkFieldBudget(mesh,tag);
            assert.equal(field.userData.body.children.length,1);
            const snapshot=()=>mesh.skeleton.bones.flatMap(b=>b.matrixWorld.elements);
            field.userData.step(.3);
            const rest=snapshot();
            const m={forward:.84,turn:.46,side:-.6,word:'bank'};
            const strides=new Set();
            for(const [forward,side,turn] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
                field.userData.step(.3,'locomotion',.19,{forward,side,turn});
                const pose=snapshot();
                assert.ok(pose.every(Number.isFinite),tag);
                strides.add(pose.map(v=>v.toFixed(5)).join(','));
            }
            assert.equal(strides.size,6,tag);
            for(const action of ['locomotion','cast','release','dive','hit']){
                field.userData.step(.3,action,.71,m);
                const now=snapshot();
                assert.ok(now.every(Number.isFinite),tag+' '+action);
                assert.notDeepEqual(now,rest,tag+' '+action);
            }
            field.userData.step(.3);
            assert.deepEqual(snapshot(),rest,tag+' restores idle');
            mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();
        }
    }
});

test('eel, stag and scarab studies have painted surfaces and readable attack tells at every rank',()=>{
    for(const [model,joint] of [[9,'Pearl jaw'],[12,'Thornhart brow'],[35,'Locking pincer']]){
        for(let rank=1;rank<=5;rank++){
            const rig=window.studio.sculpt(model,rank);
            let painted=0;
            rig.pivot.traverse(o=>{
                if(!o.material?.vertexColors)return;
                const {color,position}=o.geometry.attributes;
                assert.equal(position.count,color.count);
                assert.ok(color.array.every(Number.isFinite));
                painted++;
            });
            assert.ok(painted>0);
            const tell=rig.pivot.getObjectByName(joint);
            rig.pose(.4);
            const rest=tell.quaternion.clone();
            rig.pose(.4,'cast',.9);
            assert.ok(rest.angleTo(tell.quaternion)>.25,joint+' rank '+rank);
            rig.pose(.4);
            assert.ok(rest.angleTo(tell.quaternion)<1e-6);
            rig.dispose();
        }
    }
});
test('native charge progresses through the same sentinel brace and rush poses',()=>{
    const calls=[],rig={step:(time,action,p,m)=>calls.push([action,p,m.word])};
    const e={x:0,z:0,heading:0,height:2,chargePhase:'windup',chargeClock:.375};
    window.FieldModels.poseCreature(rig,e,1);
    e.chargePhase='rush';e.chargeClock=.425;
    window.FieldModels.poseCreature(rig,e,1.2);
    assert.deepEqual(calls,[['cast',.5,'charge'],['dive',.5,'charge']]);
});

test('all primary stages carry their shared pigment in the study and field without tinting eyes',()=>{
    const {sculpt,stages}=window.studio;
    assert.equal(new Set(stages).size,5);
    for(const field of [false,true])for(const id of [6,18,31,23,9,12,35,4,20,17])for(let rank=1;rank<=5;rank++){
        const rig=sculpt(id,rank,field);
        let dyed=0;
        rig.pivot.traverse(o=>{
            if(!o.userData.stageDye)return;
            assert.equal(o.userData.stageDye,stages[rank-1]);
            assert.ok(o.geometry.attributes.color&&o.material.vertexColors);
            for(let parent=o;parent;parent=parent.parent)assert.ok(!parent.userData.preserveEye);
            dyed++;
        });
        assert.ok(dyed>0,'Missing accent for model '+id+' rank '+rank);
        rig.dispose();
    }
});

test('surface detail reaches all nine primary families in Studio and the single-draw field bake',()=>{
    let atlas;
    const finishes=new Set();
    for(const model of [4,9,12,17,18,20,23,31,35])for(let rank=1;rank<=5;rank++){
        const tag=model+' / '+rank;
        const study=window.studio.sculpt(model,rank);
        let covered=0;
        study.pivot.traverse(o=>{
            if(!o.userData.surface)return;
            finishes.add(o.userData.surface);
            assert.ok(window.CreatureSurface.kinds.includes(o.userData.surface),tag);
            assert.equal(o.geometry.attributes.uv?.count,o.geometry.attributes.position.count,tag);
            assert.ok(o.geometry.attributes.uv.array.every(Number.isFinite),tag);
            atlas??=o.material.normalMap;
            assert.ok(atlas?.generateMipmaps);
            assert.equal(o.material.normalMap,atlas,tag);
            covered++;
        });
        assert.ok(covered>0,tag);
        study.dispose();
        const rig=window.FieldModels.create({model,rank,x:0,z:0,height:1.5},true);
        const meshes=[];
        rig.traverse(o=>{if(o.isMesh)meshes.push(o)});
        assert.equal(meshes.length,1,tag);
        const mesh=meshes[0],uv=mesh.geometry.attributes.uv;
        assert.equal(mesh.material.normalMap,atlas,tag);
        assert.ok(uv.normalized&&uv.array.some(n=>n>0)&&uv.array.some(n=>n===0),tag);
        assert.equal(uv.count,mesh.geometry.attributes.position.count);
        checkFieldBudget(mesh,tag);
        const gaze=mesh.skeleton.bones.find(b=>b.name==='Gaze');
        const lid=mesh.skeleton.bones.find(b=>b.name==='Upper lid');
        assert.ok(gaze&&lid,tag);
        const enemy={model,rank,x:0,z:0,height:1.5,heading:0,alert:1,seesPlayer:true};
        const look=x=>{
            window.FieldModels.poseCreature(rig.userData,enemy,.52,{x,z:-3});
            return gaze.rotation.y;
        };
        assert.ok(look(-2)>look(2),tag);
        enemy.seesPlayer=false;
        assert.equal(look(-2),look(2),tag);
        rig.userData.step(.52,'knockout',1);
        assert.ok(Math.abs(lid.rotation.x)<.1,tag);
        mesh.skeleton.dispose();mesh.material.dispose();mesh.geometry.dispose();
    }
    for(const kind of ['fur','scale','hide','feather','metal','shell','membrane'])assert.ok(finishes.has(kind),kind);
});

test('all 45 new faces track a target, blink, brace and recover on the same animation clock',()=>{
    for(const model of [4,9,12,17,18,20,23,31,35])for(let rank=1;rank<=5;rank++){
        const tag=model+' / '+rank;
        const rig=window.studio.sculpt(model,rank);
        assert.ok(rig.faces.length,tag);
        const target={focus:1,lookX:-1,forward:0,turn:0,side:0};
        rig.pose(.4,'idle',0,target);
        const start=rig.faces.map(e=>[e.globe.rotation.y,e.pupil.scale.x,e.top.rotation.x]);
        target.lookX=1;
        rig.pose(.4,'cast',.7,target);
        rig.faces.forEach((e,i)=>{
            assert.ok(e.globe.rotation.y>start[i][0],tag);
            assert.ok(e.pupil.scale.x<start[i][1],tag);
        });
        for(const [action,phase] of [['hit',.5],['knockout',1],['idle',0]]){
            rig.pose(.4,action,phase,{...target,blink:action==='idle'?1:0});
            for(const e of rig.faces)assert.ok(Math.abs(e.top.rotation.x)<.1,tag);
        }
        target.lookX=-1;
        rig.pose(.4,'idle',0,target);
        assert.deepEqual(rig.faces.map(e=>[e.globe.rotation.y,e.pupil.scale.x,e.top.rotation.x]),start,tag);
        rig.dispose();
    }
});

test('only a completed windup triggers recovery and the attack word carries through',()=>{
    const actions=[],rig={step:(t,a,p,m)=>actions.push([a,m.word])};
    const e={x:0,z:0,height:1.6,heading:0,tell:{word:'bank',remaining:.1,duration:.7}};
    const pose=t=>window.FieldModels.poseCreature(rig,e,t);
    pose(0);e.tell=null;pose(.1);
    e.tell={word:'slam',remaining:.1,duration:.7};pose(.2);
    e.tell.remaining=0;e.tell=null;pose(.3);pose(.6);pose(.7);
    assert.deepEqual(actions.map(a=>a[0]),['cast','idle','cast','release','release','idle']);
    assert.equal(actions[4][1],'slam');
});

test('Lantern Mouse ears light for the search, preserve attack poses and reset on reuse',()=>{
    const {create,listen}=window.FieldModels;
    const mouse=Object.freeze({model:4,rank:2,x:0,z:0,height:1.2,pack:true,listenUntil:11,health:40});
    for(const skin of [true,false]){
        const rig=create(mouse,skin).userData,mesh=rig.body.children[0];
        assert.equal(rig.body.children.length,1);
        const color=mesh.geometry.attributes.color,rest=color.array.slice(),version=color.version;
        const pose=action=>{
            rig.step(3,action,.62,{forward:.4});
            return mesh.skeleton.bones.filter(b=>b.name==='Wax ear').map(b=>b.rotation.z);
        };
        const actions=['idle','locomotion','cast','release','hit','dive'];
        const before=skin&&actions.map(pose);
        listen(rig,mouse,6);
        assert.ok(color.array.some((v,i)=>v>rest[i]+2));
        assert.ok(color.array.filter((v,i)=>v!==rest[i]).length<color.array.length*.1);
        for(let i=0;i<150;i++)listen(rig,mouse,6+i/30);
        assert.equal(color.version,version+1,'only the edge uploads vertex colors');
        if(skin){
            checkFieldBudget(mesh,'listening Lantern Mouse');
            listen(rig,mouse,7);
            const raised=actions.map(pose);
            assert.equal(raised[0].length,2);
            for(let i=0;i<2;i++)assert.ok(raised[i].every((angle,j)=>Math.abs(angle-before[i][j])>.6));
            assert.deepEqual(raised.slice(2),before.slice(2));
            assert.deepEqual(actions.map(pose),raised,'no drift from repeating a pose');
        }else assert.equal(rig.step,null);
        listen(rig,mouse,11);
        assert.equal(color.version,version+2);
        assert.deepEqual(color.array,rest);
        if(skin)assert.deepEqual(actions.map(pose),before);
        listen(rig,mouse,7);
        listen(rig,{...mouse,pack:false},7.1);
        assert.deepEqual(color.array,rest);
        mesh.skeleton?.dispose();mesh.material.dispose();mesh.geometry.dispose();
    }
});

test('later guardians use articulated clappers, masks and distinct cast poses on one shared-atlas draw',()=>{
    let atlas;
    for(let rank=2;rank<=5;rank++){
        const rig=window.studio.sculpt(37,rank,true);
        assert.equal(rig.faces.length,2);
        assert.equal(!!rig.pivot.getObjectByName('Tuning fork'),rank===4);
        assert.equal(!!rig.pivot.getObjectByName('Rose window'),rank===5);
        rig.dispose();
        const actor=window.FieldModels.create({model:37,rank,x:0,z:0,height:2.55},true);
        const {body,stone,step}=actor.userData;
        assert.equal(body.children.length,1);
        assert.ok(stone.normalMap);
        atlas??=stone.normalMap;
        assert.equal(stone.normalMap,atlas);
        const mesh=body.children[0],bones=mesh.skeleton.bones;
        checkFieldBudget(mesh,'Guardian '+rank);
        const arm=bones.find(b=>b.name==='East striker');
        const clapper=bones.find(b=>b.name==='Clapper');
        assert.ok(clapper&&arm);
        const take=word=>{
            step(1,'cast',.75,{word});
            assert.ok(bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
            return arm.matrixWorld.elements.join(',');
        };
        assert.equal(new Set(['echo','guard','wave','toll','Soulfire','Briars','Kiln','Fault','Undertow'].map(take)).size,9);
        step(.23,'idle');
        const rest=clapper.rotation.z;
        take('echo');
        assert.ok(Math.abs(clapper.rotation.z-rest)>.6);
        step(.23,'idle');
        assert.equal(clapper.rotation.z,rest);
        mesh.skeleton.dispose();mesh.geometry.dispose();stone.dispose();
    }
});

test('Bronze Toll lifts both strikers during the first echo and releases only at expiry',()=>{
    const sequence=[];
    const pose=window.FieldModels.poseCreature;
    const e={model:37,rank:2,x:0,z:0,heading:0,height:2.55,echoClock:1.35};
    const rig={step(t,action,phase,m){sequence.push([action,m.word,+phase.toFixed(3)])}};
    for(let i=0;i<8;i++){
        e.echoClock=Math.max(0,1.35-.225*i);
        pose(rig,e,.225*i);
    }
    assert.deepEqual(sequence[0],['cast','echo',0]);
    assert.deepEqual(sequence[3],['cast','echo',.5]);
    assert.deepEqual(sequence[6],['release','echo',0]);
    e.echoClock=1.35;pose(rig,e,1.8);
    e.echoClock=0;e.flash=.18;pose(rig,e,1.9);
    assert.equal(sequence.at(-1)[0],'hit');
});

test('field poses belong to the caster and follow only a completed first pulse',()=>{
    const pose=window.FieldModels.poseCreature;
    const keeper={id:22,model:37,rank:3,x:0,z:0,heading:0,height:2.55};
    for(const result of ['arrive','break','attack','other','reduced']){
        const cast={kind:'Fault',length:0,id:result==='other'?21:22,initial:true,next:11.6,delay:1.6};
        const records=[];
        const rig={step(t,action,phase,m){records.push([action,m.word,+phase.toFixed(2)])}};
        const e={...keeper},run={time:10,fire:cast};
        for(let i=0;i<=8;i++){
            run.time=10+i*.2;
            if(i===8){
                if(result==='break')run.fire=null;
                else {cast.initial=false;cast.next+=.85}
                if(result==='attack')e.tell={word:'toll',duration:1,remaining:.8};
            }
            pose(rig,e,run.time+25,undefined,0,run,result==='reduced');
        }
        if(result==='other'){assert.ok(records.every(r=>r[0]==='idle'));continue}
        if(result==='reduced'){
            assert.deepEqual(records[3],['cast','Fault',.62]);
            assert.deepEqual(records[3],records[7]);
            assert.equal(records[8][0],'idle');
            continue;
        }
        assert.deepEqual(records[0],['cast','Fault',0]);
        assert.deepEqual(records[4],['cast','Fault',.5]);
        if(result==='attack')assert.deepEqual(records[8],['cast','toll',.2]);
        else if(result==='break')assert.equal(records[8][0],'idle');
        else {
            assert.deepEqual(records[8],['release','Fault',0]);
            pose(rig,e,36.8,undefined,0,run);
            pose(rig,e,37.01,undefined,0,run);
            assert.equal(records.at(-1)[0],'idle');
        }
    }
});

test('the Rushwick singer stands apart from listening pack mates without new meshes or frame uploads',()=>{
    const {create,listen}=window.FieldModels;
    const mouse={model:4,rank:3,x:0,z:0,height:1.3,pack:true,listenUntil:7,health:40};
    for(const skin of [true,false]){
        const rig=create(mouse,skin).userData,mesh=rig.body.children[0];
        assert.equal(rig.body.children.length,1);
        const color=mesh.geometry.attributes.color,rest=color.array.slice(),version=color.version;
        listen(rig,mouse,4);
        const warm=color.array.slice();
        assert.notDeepEqual(warm,rest);
        const caller={...mouse,tell:{wickCall:true,remaining:.89}};
        for(let tick=0;tick<20;tick++)listen(rig,caller,4+tick/30);
        assert.ok(color.array.some((c,i)=>i%3===2 && c>warm[i]+1));
        assert.equal(color.version,version+2);
        listen(rig,mouse,5);
        assert.deepEqual(color.array,warm);
        listen(rig,{...caller,health:0},5);
        assert.deepEqual(color.array,rest);
        mesh.skeleton?.dispose();mesh.material.dispose();mesh.geometry.dispose();
    }
});
