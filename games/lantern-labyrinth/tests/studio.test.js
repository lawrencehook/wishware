const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const window={THREE};
const context=vm.createContext({window,THREE});
for(const script of ['enemy-model','design/sculpts-a','design/sculpts-b','design/sculpts-c','design/sculpts-live','design/portrait','frog-skin','design/studio','field-models']){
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
