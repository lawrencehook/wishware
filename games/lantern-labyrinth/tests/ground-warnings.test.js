'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Paint=require('../ground-warnings');
const Sight=require('../dungeon-sight');
const {Run}=require('../combat');
const {THREE:T,openGame,press}=require('./harness');
const {create}=require('../campaign-floor');

test('lanes and circles match combat bounds at 100 positions each, even on a diagonal',t=>{
    const g=openGame({town:true,opening:1});
    t.after(()=>g.window.close());
    const {combat:r,world}=g.api.state;
    assert.equal(world.getObjectByName('Ground warning'),undefined);
    const kinds=['Fissure','Volley','Undertow','Kiln','Fault','Soulfire','Pyre','Embers','Refrain','Briars'];
    let previous,calls=0;
    for(const kind of kinds){
        const length=kind==='Fissure'||kind==='Volley'?7:0;
        const f=r.fire={kind,x:3,z:12,dx:Math.sin(.94),dz:Math.cos(.94),initial:true,
            next:r.time+1.15,length,radius:length?1.12:1.65,inner:kind==='Refrain'?.675:0,pulses:3};
        g.api.syncCombat();
        const o=world.getObjectByName('Ground warning');
        assert.equal(world.children.filter(n=>n.name==='Ground warning').length,1);
        assert.equal(o.children.length,0);
        assert.equal(o.geometry.drawRange.count,kind==='Embers'?o.geometry.index.count:6);
        assert.ok(o.geometry.index.count<=122*3,'one quad and twenty double-sided ember tips');
        assert.equal(o.material.side,T.DoubleSide);
        assert.ok(o.visible&&!o.castShadow&&!o.receiveShadow);
        if(previous)assert.equal(o,previous);
        previous=o;
        assert.equal(o.material.depthWrite,false);
        const {ink,progress,still,lane}=o.material.uniforms;
        assert.equal(still.value,1);
        assert.equal(lane.value,Number(!!length));
        assert.equal(o.material.uniforms.inner.value,f.inner/f.radius);
        assert.equal(progress.value,0);
        world.updateMatrixWorld(true);
        const paint=ink.value;
        paint.addEventListener('dispose',()=>calls++);
        for(let j=0;j<100;j++){
            const x=1.32*Math.cos(j*4.1),z=1.21*Math.sin(j*23.3);
            const p=o.localToWorld(new T.Vector3(x,0,z));
            const hit=length?Math.max(Math.abs(x),Math.abs(z))<1:x*x+z*z<=1&&Math.hypot(x,z)>=o.material.uniforms.inner.value;
            assert.equal(r.inFire(p),hit);
        }
        f.initial=false;f.next=r.time+.425;
        g.api.syncCombat();
        assert.equal(ink.value,paint);
        assert.ok(Math.abs(.5-progress.value)<1e-6);
        r.fire=null;g.api.syncCombat();
        assert.equal(o.visible,false);
    }
    assert.equal(calls,kinds.length-1);
    g.api.createMaze(31,'new');
    assert.equal(calls,kinds.length);
    assert.deepEqual(g.errors,[]);
});

test('the ink follows the real three-pulse clock without affecting a live Ranger',()=>{
    const r=new Run(create('three-strikes',1),1),f={x:7,z:8,kind:'Volley',length:7,
        radius:1.12,dx:0,dz:-1,delay:1.25,initial:true,next:8.5,pulses:3};
    const doc=global.document;
    try{
        global.document={createElement:()=>({getContext:()=>null})};
        const scene=new T.Scene(),cue=Paint.build(T,scene,false);
        for(const time of [7,7.25,7.875,8.5,9]){
            const before={...f};
            cue.update(f,time,1.15);
            assert.equal(cue.surface.material.uniforms.still.value,0);
            assert.equal(cue.surface.material.uniforms.progress.value,Math.max(0,Math.min(1,1-(8.5-time)/1.25)));
            assert.deepEqual(f,before);
            assert.equal(r.health,r.maxHealth);
        }
    }finally{
        if(doc===undefined)delete global.document;
        else global.document=doc;
    }
});

test('the first embers reach a level gaze from inside the ring, on narrow as well as wide screens',t=>{
    const game=openGame({town:true,query:'?opening=2&moment=embers#playtest'});
    t.after(()=>game.window.close());
    const {api}=game,{combat:r,world,camera}=api.state;
    api.start();
    while(!r.fire&&r.time<3)r.update(1/30,api.position);
    api.syncCombat();
    assert.equal(r.fire?.kind,'Embers');
    assert.equal(r.fire.radius,1.65);
    assert.ok(r.inFire(api.position));
    const o=world.getObjectByName('Ground warning');
    assert.ok(o.visible&&o.material.uniforms.still.value===1);
    world.updateMatrixWorld(true);
    const tips=[],vertices=o.geometry.attributes.position;
    const crests=new Set(),lean=new Set();
    for(let i=0,k=4;i<20;i++){
        const x=vertices.getX(k+6),z=vertices.getZ(k+6);
        crests.add(Math.round(vertices.getY(k+6)*100));
        lean.add(Math.sign(x*Math.cos(i*Math.PI/10)-z*Math.sin(i*Math.PI/10)));
        k+=i%2?7:11;
    }
    assert.ok(crests.size>10&&lean.size===2,'the twenty flames vary in height and lean either way');
    for(let i=4;i<vertices.count;i++){
        const p=new T.Vector3().fromBufferAttribute(vertices,i);
        const high=p.clone();high.y*=1.08;
        assert.ok(o.geometry.boundingSphere.containsPoint(high));
        o.localToWorld(p);
        assert.ok(Math.abs(Math.hypot(p.x-r.fire.x,p.z-r.fire.z)-r.fire.radius)<1e-5);
        if(p.y-o.position.y>.84)tips.push(p);
    }
    assert.ok(tips.length>=20);
    const lens=camera.clone();
    function projects(p){
        const v=p.clone().project(lens);
        return Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1;
    }
    for(const aspect of [16/9,390/844,320/688]){
        lens.aspect=aspect;
        lens.fov=Sight.vertical(aspect);
        lens.updateProjectionMatrix();
        lens.rotation.x=0;
        for(let i=0;i<100;i++){
            lens.rotation.y=i*Math.PI/50;
            lens.updateMatrixWorld(true);
            assert.ok(tips.filter(projects).length>=2,'readable with the floor out of view');
        }
    }
    assert.equal(r.health,r.maxHealth);
    press(game,'KeyR');
    assert.ok(!r.fire&&!o.visible,'the whole crown clears on Chime');
    assert.deepEqual(game.errors,[]);
});

test('the rising reeds stay on the actual note perimeter as the frog turns and walks away',t=>{
    const game=openGame({opening:1});
    t.after(()=>game.window.close());
    const {warn}=game.window.FieldModels;
    const object=new T.Group(),target=new T.Vector3();
    const tell={word:'note',x:5.31,z:-2.4,radius:1.33,remaining:.84,duration:.84};
    const frog={model:6,tell,heading:0,x:2,z:-7};
    for(let i=0;i<100;i++){
        frog.x+=.013;
        object.position.set(frog.x,0,frog.z);
        object.rotation.y=frog.heading=i*.083;
        tell.remaining=tell.duration*(1-i/100);
        warn(object,frog,false);
        object.updateMatrixWorld(true);
        const ring=object.getObjectByName('Reed song · perimeter');
        assert.ok(ring.visible&&!ring.material.depthWrite);
        const {position}=ring.geometry.attributes;
        for(let j=0;j<position.count;j+=7){
            target.fromBufferAttribute(position,j).applyMatrix4(ring.matrixWorld);
            assert.ok(Math.abs(Math.hypot(target.x-tell.x,target.z-tell.z)-tell.radius)<1e-5);
        }
        assert.ok(ring.scale.y>.9&&ring.scale.y<=1.09);
    }
    const {reeds,area}=object.userData;
    warn(object,frog,true);
    assert.equal(reeds.scale.y,1);
    tell.word='tongue';
    warn(object,frog,true);
    assert.equal(reeds.visible,false);
    assert.equal(area.visible,true);
    frog.tell=null;
    warn(object,frog,true);
    assert.equal(area.visible,false);
});
