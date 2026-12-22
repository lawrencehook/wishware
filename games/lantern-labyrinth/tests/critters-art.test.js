'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../../../libs/three-0.128.0/three.min.js');
const Critters=require('../critters');
const Story=require('../shelter-story');

const friends=['Pip','Crumb','Ember','Clover'];

test('Ada lends her quilt at F11 and gets it back on her first night in the refuge',()=>{
    let plain;
    for(const depth of [10,11,12,13,14,15,18]){
        const world=new T.Group(),animals=Critters.create(T,world,depth);
        const cat=world.getObjectByName('Crumb'),body=cat.children[0];
        const {position,color}=body.geometry.attributes;
        const clothed=depth>=11&&depth<15;
        if(!plain)plain=position.count;
        assert.equal(!!cat.getObjectByName('Crumb · Ada’s quilt'),clothed);
        if(!clothed){assert.equal(position.count,plain);continue}
        const tail=body.children[1];
        tail.geometry.computeBoundingBox();
        const front=tail.position.z+tail.geometry.boundingBox.max.z;
        for(let i=plain;i<position.count;i++){
            assert.ok(position.getZ(i)>front+.009,'even on a full tail swing');
            assert.ok(position.getY(i)>.09&&position.getY(i)<.4,'clear of toes and face');
        }
        let triangles=0,meshes=0;
        world.traverse(o=>{if(o.isMesh){triangles+=o.geometry.index.count/3;meshes++}});
        assert.equal(meshes,13);
        assert.ok(triangles<=4940);
        // A delayed F3 project changes only the cloth colors in this visit.
        const base=color.array.slice(0,plain*color.itemSize);
        for(const choice of [-1,0,1]){
            const order=choice<0?[]:[4+choice];
            animals.setWorks(order);
            const version=color.version;
            const tint=new T.Color().fromBufferAttribute(color,plain).convertLinearToSRGB().getHex();
            assert.equal(tint,Story.quiltColors(choice)[0]);
            assert.deepEqual(color.array.slice(0,plain*color.itemSize),base);
            animals.setWorks([...order,8]);
            assert.equal(color.version,version);
            assert.equal(body.geometry.attributes.position,position);
        }
    }
});

test('village friends keep their painted details in the original draw and vertex budgets',()=>{
    const world=new T.Group();
    Critters.create(T,world);
    let meshes=0,vertices=0,triangles=0;
    const surfaces=new Set();
    const triangle=new T.Triangle(),normal=new T.Vector3(),facing=new T.Vector3(),v=new T.Vector3();
    world.traverse(o=>{
        if(!o.isMesh)return;
        const {attributes:a,index}=o.geometry;
        assert.ok(index.array.every(i=>i<a.position.count));
        for(const attribute of [a.position,a.normal,a.color]){
            assert.equal(attribute.count,a.position.count);
            assert.ok(attribute.array.every(Number.isFinite));
        }
        for(let i=0;i<index.count;i+=3){
            triangle.a.fromBufferAttribute(a.position,index.getX(i));
            triangle.b.fromBufferAttribute(a.position,index.getX(i+1));
            triangle.c.fromBufferAttribute(a.position,index.getX(i+2));
            triangle.getNormal(normal);
            facing.set(0,0,0);
            for(let j=0;j<3;j++)facing.add(v.fromBufferAttribute(a.normal,index.getX(i+j)));
            assert.ok(triangle.getArea()>1e-10,'no collapsed ears, bills or brushes');
            assert.ok(normal.dot(facing.normalize())>-.1,'painted face points outward');
        }
        surfaces.add(o.material);
        vertices+=a.position.count;
        triangles+=index.count/3;
        meshes++;
    });
    assert.equal(surfaces.size,1);
    assert.ok(meshes<=13&&vertices<=4350&&triangles<=4940);
    // Short, gripping toes meet the actual well rim, and all four
    // silhouettes have a physical contact below the chest.
    world.updateMatrixWorld(true);
    for(const name of friends){
        const animal=world.getObjectByName(name);
        const box=new T.Box3().setFromObject(animal);
        if(name!=='Pip'){
            assert.ok(Math.abs(box.min.y)<.018,name+' paw contact');
            continue;
        }
        const p=new T.Vector3(),feet=animal.children[0];
        const a=feet.geometry.attributes.position;
        let contacts=0;
        for(let i=0;i<a.count;i++){
            p.fromBufferAttribute(a,i).applyMatrix4(feet.matrixWorld);
            const r=Math.hypot(p.x-5.8*3.2,p.z-6.4*3.2);
            if(Math.hypot(r-1.04,p.y-.73)<=.151)contacts++;
        }
        assert.ok(contacts>=2);
    }
});

test('contact shadows stay on the trail under both hops and cost nothing to animate when still',()=>{
    const world=new T.Group(),animals=Critters.create(T,world);
    const p=new T.Vector3();
    for(const name of friends){
        const friend=world.getObjectByName(name),body=friend.children[0];
        const {position,color}=body.geometry.attributes;
        const patch=[];
        assert.equal(color.itemSize,4);
        for(let i=0;i<color.count;i++)if(color.getW(i)<1)patch.push(i);
        assert.equal(patch.length,name==='Pip'?0:13);
        const near={x:friend.position.x,z:friend.position.z+1};
        assert.ok(animals.interact(near));
        let raised=false;
        for(let k=0;k<100;k++){
            animals.update(.033,near,false,true);
            world.updateMatrixWorld(true);
            if(body.position.y>.15)raised=true;
            for(const i of patch){
                p.fromBufferAttribute(position,i).applyMatrix4(body.matrixWorld);
                assert.ok(Math.abs(p.y-(name==='Crumb'?.014:.035))<.001);
            }
        }
        if(name==='Clover'){
            assert.ok(raised);
            assert.equal(position.updateRange.count,patch.length*3);
        }else assert.equal(position.version,0);
        const version=position.version;
        animals.update(.1,near,false,true);
        animals.interact(near);
        animals.update(.5,near,true,true);
        assert.equal(position.version,version);
        assert.equal(color.version,0);
        animals.update(3,near,true,true);
    }
});

test('each friend blinks up close without vertex uploads and rests open in reduced motion',()=>{
    const world=new T.Group(),animals=Critters.create(T,world);
    for(const name of friends){
        const animal=world.getObjectByName(name),face=animal.getObjectByName(name+' · Face');
        const near={x:animal.position.x+.4,z:animal.position.z+1};
        const {index,attributes}=face.geometry;
        const buffers=[index,attributes.position,attributes.normal,attributes.color];
        const versions=buffers.map(a=>a.version);
        let closed=false,reopened=false;
        for(let i=0;i<360;i++){
            animals.update(1/60,near,false,true);
            const n=face.geometry.drawRange.count;
            if(n<index.count){assert.ok(n>0&&n%3===0);closed=true}
            else if(closed)reopened=true;
        }
        assert.ok(reopened,name+' blink');
        assert.ok(animals.interact(near));
        animals.update(.5,near,true,true);
        const body=animal.children[0];
        const pose=[body.position.y,body.scale.y,face.rotation.x,face.rotation.y,face.rotation.z];
        animals.update(.9,near,true,true);
        assert.deepEqual([body.position.y,body.scale.y,face.rotation.x,face.rotation.y,face.rotation.z],pose);
        assert.equal(body.position.y,0);
        assert.ok(face.geometry.drawRange.count>=index.count);
        assert.equal(face.geometry.index,index);
        assert.deepEqual(buffers.map(a=>a.version),versions);
        animals.update(2,near,true,true);
    }
});
