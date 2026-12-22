const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const Patterns=require('../patterns'),{Run,enemyHit}=require('../combat');
const window={THREE},context=vm.createContext({window,THREE});
for(const script of ['enemy-model','design/sculpts-a','creature-surface','design/studio','field-models']){
    vm.runInContext(fs.readFileSync(require.resolve('../'+script),'utf8'),context,{filename:script});
}
const {FieldModels}=window;
function field(rank){
    const grid=Array.from({length:21},(_,z)=>Array.from({length:21},(_,x)=>+(!z||!x||x===20||z===20)));
    const run=new Run({warehouse:true,grid,seed:'thread'});
    run.passive=true;
    const e=run.spawnStudy(5,rank,[10,10]);
    e.heading=0;
    const actor=FieldModels.create(e,true),rig=actor.userData,mesh=rig.body.children[0];
    actor.updateMatrixWorld(true);
    const bones=name=>mesh.skeleton.bones.filter(b=>b.name===name);
    const point=(b,x=0,y=0,z=0)=>new THREE.Vector3(x,y,z).applyMatrix4(b.matrixWorld).applyMatrix4(mesh.matrixWorld);
    return {run,e,actor,rig,mesh,bones,point};
}

test('five weavers reuse the creature atlas and one field draw, including static displays',()=>{
    assert.ok(FieldModels.expressive.has(5));
    let atlas;
    for(let r=1;r<=5;r++){
        const {e,rig,mesh}=field(r);
        atlas??=mesh.material.normalMap;
        assert.ok(atlas);
        assert.equal(rig.body.children.length,1);
        assert.ok(mesh.isSkinnedMesh&&mesh.skeleton.bones.length<=40);
        const still=FieldModels.create(e,false).userData;
        assert.equal(still.step,null);
        for(const m of [mesh,still.body.children[0]]){
            const g=m.geometry;
            const bytes=[g.index,...Object.values(g.attributes)].reduce((n,a)=>n+a.array.byteLength,0);
            assert.ok(bytes<=512*1024&&g.index.count/3<=10000);
            assert.equal(m.material.normalMap,atlas);
            assert.ok(g.attributes.uv.array.some(Boolean));
        }
    }
});

test('jointed gaits plant at least four feet, with silk held between each wrist and fang',()=>{
    for(let r=1;r<=5;r++){
        const {rig,mesh,bones,point}=field(r);
        const toes=bones('Toe'),guides=bones('Silk guide'),fangs=bones('Fang');
        assert.equal(toes.length,8);
        assert.equal(guides.length,2);
        const frame=(action,p,m)=>{
            rig.step(.78,action,p,m);
            return mesh.skeleton.bones.flatMap(b=>b.matrixWorld.elements);
        };
        const rest=frame('idle',0);
        const strides=new Set();
        for(const [forward,side,turn] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
            const step=p=>frame('locomotion',p,{forward,side,turn});
            const a=step(0),b=step(1);
            assert.ok(a.every((n,i)=>Math.abs(n-b[i])<1e-6));
            for(const phase of [.18,.4,.72,.89]){
                const pose=step(phase);
                assert.ok(pose.every(Number.isFinite));
                if(phase===.18)strides.add(pose.join());
                assert.ok(toes.filter(t=>point(t,0,1).y<.08).length>=4);
            }
        }
        assert.equal(strides.size,6);
        for(const word of Patterns.families[4].scores[r-1]){
            const hold=frame('cast',1,{word});
            for(const g of guides){
                assert.ok(g.scale.x>.5);
                assert.ok(toes.some(t=>point(t).distanceTo(point(g,0,1))<1e-6));
                assert.ok(fangs.some(f=>point(f,-Math.sign(f.position.x)*.058,-.322,.053).distanceTo(point(g))<1e-6));
            }
            const release=frame(word==='reel'?'dive':'release',0,{word});
            assert.ok(hold.every((n,i)=>Math.abs(n-release[i])<1e-6));
            frame('hit',.2);
            assert.ok(guides.every(g=>g.scale.x<.01));
        }
        assert.deepEqual(frame('idle',0),rest);
    }
});

test('the Threadling stays within its floor-ten post through the windup and release',()=>{
    const {e,rig,mesh}=field(1),p=new THREE.Vector3();
    const vertices=mesh.geometry.attributes.position;
    for(const action of ['idle','cast','release'])for(const phase of [0,.3,.55,1]){
        rig.step(.91*phase,action,phase,{word:'thread'});
        let reach=0;
        for(let i=0;i<vertices.count;i++){
            p.fromBufferAttribute(vertices,i);
            mesh.boneTransform(i,p).applyMatrix4(mesh.matrixWorld);
            reach=Math.max(reach,Math.hypot(p.x-e.x,p.z-e.z));
        }
        assert.ok(reach<1.25,action+' '+reach);
    }
});

test('the principal eyes line up with the existing physical target through a turn',()=>{
    for(let r=1;r<=5;r++){
        const {run,e,actor,rig,bones,point}=field(r),eyes=bones('Gaze');
        assert.equal(eyes.length,2);
        let hits=0,criticals=0;
        run.hurtEnemy=(enemy,amount,critical)=>{hits++;if(critical)criticals++};
        for(let i=0;i<100;i++){
            const t=i*37%100*.063;
            const from=new THREE.Vector3(e.x,1.6,e.z-4-(i*81%100)*8/99);
            actor.rotation.y=e.heading=(i*71%100/100-.5)*Math.PI*.36;
            rig.body.position.y=.025*Math.sin(t*3.6);
            rig.motion=null;
            e.seesPlayer=true;e.alert=2;
            FieldModels.poseCreature(rig,e,t+.71,from);
            actor.updateMatrixWorld(true);
            const dir=point(eyes[0]).lerp(point(eyes[1]),.5).sub(from).normalize();
            const hit=enemyHit(from,from.clone().addScaledVector(dir,65),e,run);
            assert.ok(hit?.headshot,e.name+' sight '+i);
            const aim=from.clone().addScaledVector(dir,65*hit.t);
            const rot=new THREE.Euler(Math.asin(dir.y),Math.atan2(-dir.x,-dir.z),0,'YXZ');
            const start=new THREE.Vector3(-.22,-.32,-.63-.13*.85).applyEuler(rot).add(from);
            run.arrows.length=run.events.length=run.cooldown=0;
            run.shoot(start,aim.sub(start).normalize());
            for(let tick=0;tick<35&&run.arrows.length;tick++)run.updateArrows(1/60);
        }
        assert.equal(hits,100,e.name);
        assert.ok(criticals>=80,e.name);
    }
});
