const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,THREE}=require('./harness');
const fs=require('node:fs');
const Sim=require('../arena-sim');

function setup(t,webgl){
    const {window:w}=openGame({webgl,motion:true});
    t.after(()=>w.close());
    const badges=[],frames=[];
    const gradient=()=>({addColorStop(){}});
    const canvas=w.document.createElement('canvas');
    Object.defineProperties(canvas,{clientWidth:{value:1200},clientHeight:{value:640}});
    const original=w.HTMLCanvasElement.prototype.getContext;
    w.HTMLCanvasElement.prototype.getContext=()=>({
        ...original(),scale(){},quadraticCurveTo(){},strokeRect(){},drawImage(){},
        createRadialGradient:gradient,createLinearGradient:gradient,
        fillText(value){badges.push(value)}
    });
    const render=w.THREE.WebGLRenderer.prototype.render;
    w.THREE.WebGLRenderer.prototype.render=function(scene,camera){
        render.call(this,scene,camera);
        frames.push({scene,camera});
    };
    w.eval(fs.readFileSync(require.resolve('../arena-stage.js'),'utf8'));
    const stage=w.ArenaStage.create(canvas);
    return {stage,badges,frames};
}
const ids=[29,89,154,74,113,123,171,182,37,32];

test('team stage assigns stable numbered sides, draws ally feedback and clears it for the next match',t=>{
    const {stage,badges,frames}=setup(t,true);
    const s=Sim.create(ids,17,true,5);
    stage.draw(s);
    assert.deepEqual(badges,['1','2','3','4','5','1','2','3','4','5']);
    const {scene,camera}=frames[0];
    const getRigs=()=>scene.children.filter(o=>o.userData.body);
    const bars=getRigs().map(rig=>rig.children.find(o=>o.children.some(c=>c.renderOrder===21)));
    const color=b=>b.children.find(c=>c.renderOrder===21).material.color;
    for(let i=0;i<10;i++)assert.equal(color(bars[i]).equals(color(bars[0])),i<5);
    const link=getRigs()[3].children.find(o=>o.isLine);
    s.events.push({kind:'heal',time:s.time,source:2,target:3});
    stage.draw(s);
    assert.ok(link.visible);
    assert.ok(link.geometry.attributes.position.array.every(Number.isFinite));
    stage.setCamera('overhead');
    for(let i=0;i<32;i++)stage.draw(s);
    for(const b of bars){
        const p=b.getWorldPosition(new THREE.Vector3()).project(camera);
        assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1);
    }
    s.time+=1;
    stage.draw(s);
    assert.equal(link.visible,false);
    stage.setCamera('orbit');
    stage.draw(Sim.create([1,2],1));
    assert.equal(getRigs().length,2);
    assert.ok(getRigs().every(r=>!r.children.some(o=>o.isLine)));
    stage.dispose();
});

test('flat fallback supports uneven teams and removes badges in a free-for-all',t=>{
    const {stage,badges}=setup(t,false);
    assert.ok(stage.flat);
    stage.draw(Sim.create(ids.slice(0,4),19,true,1));
    assert.deepEqual(badges,['1','1','2','3']);
    badges.length=0;
    stage.draw(Sim.create(ids.slice(0,4),19));
    assert.deepEqual(badges,[]);
    stage.dispose();
});

test('Bellwick Ranger has distinct ranged, melee and nova poses, including in the flat view',t=>{
    const {stage,frames}=setup(t,true);
    const s=Sim.create([185,27,87,152],31,true,1);
    const hero=s.fighters[0];
    const poses=[];
    for(const word of ['arrow','slash','nova']){
        hero.action=word;
        s.time+=.16;
        stage.draw(s);
        const rig=frames[0].scene.children.find(o=>o.userData.body);
        const visible=[];
        rig.userData.body.traverseVisible(node=>{
            if(node.isMesh){
                visible.push(node.geometry.uuid);
                assert.ok(node.geometry.attributes.position.count>0);
                assert.ok(node.geometry.attributes.position.array.every(Number.isFinite));
                assert.ok(node.matrixWorld.elements.every(Number.isFinite));
            }
        });
        poses.push(visible.join());
    }
    assert.equal(new Set(poses).size,3);
    const flat=setup(t,false).stage;
    for(let i=0;i<210&&s.winner===null;i++){
        Sim.step(s);
        if(i%10===0){stage.draw(s);flat.draw(s)}
    }
    stage.dispose();flat.dispose();
});

test('anticipation, recoil and pooled impact particles reset on recovery',t=>{
    const {stage,frames}=setup(t,true),s=Sim.create([87,27],12);
    stage.draw(s);
    const scene=frames[0].scene,body=scene.children.find(o=>o.userData.body).userData.body;
    const spray=scene.getObjectByName('Impact sparks'),rest=body.scale.clone(),f=s.fighters[0];
    f.tell={word:'slash',duration:1,remaining:.1,x:f.x,z:f.z,radius:2};
    stage.draw(s);
    assert.ok(body.scale.y<rest.y);
    f.tell=null;f.flash=.7;
    stage.draw(s);
    assert.ok(spray.visible);
    assert.equal(spray.geometry.drawRange.count,8);
    f.flash=0;
    stage.draw(s);
    assert.ok(!spray.visible);
    assert.ok(body.scale.equals(rest));
    assert.equal(body.position.z,0);
    stage.dispose();
});

test('Ranger kits have distinct cloth colors without adding moving meshes',t=>{
    const {stage,frames}=setup(t,true),flat=setup(t,false).stage;
    const palettes=new Set(),builds=require('../ranger-builds').builds;
    let baseline;
    for(const kit of builds){
        const run=Sim.create([185,27],19,true,1,kit.id);
        stage.draw(run);flat.draw(run);
        const body=frames.at(-1).scene.children.find(o=>o.userData.body).userData.body;
        const meshes=[];
        body.traverseVisible(o=>{
            if(!o.isMesh)return;
            assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
            meshes.push(o);
        });
        const coat=meshes[0].geometry.attributes.color;
        palettes.add([coat.getX(0),coat.getY(0),coat.getZ(0)].join());
        baseline??=meshes.length;
        assert.ok(meshes.length<=baseline,kit.name);
    }
    assert.equal(palettes.size,builds.length);
    stage.dispose();flat.dispose();
});
