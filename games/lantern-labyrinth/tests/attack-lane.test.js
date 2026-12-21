'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const T=require('../../../libs/three-0.128.0/three.min.js'),Patterns=require('../patterns');
const window={THREE:T};
vm.runInNewContext(fs.readFileSync(require.resolve('../field-models.js'),'utf8'),{window});
const Field=window.FieldModels;

test('one strip stays within the locked lane through turns, irrespective of reduced motion',()=>{
    const body=new T.Group(),rig=body.userData;
    const tell={fromX:3,fromZ:1,x:-4,z:7,lane:true,duration:1,radius:.89,word:'hook'};
    const enemy={tell,x:1,z:3,heading:0},p=new T.Vector3();
    let lane,geometry,ink;
    for(let i=0;i<100;i++){
        enemy.x=2+Math.cos(.09*i);enemy.z=6-Math.sin(.27*i);
        body.position.set(enemy.x,0,enemy.z);
        enemy.heading=body.rotation.y=.42*i;
        tell.remaining=1-i*.01;
        Field.warn(body,enemy,i%2===0);
        body.updateMatrixWorld(true);
        lane??=rig.lane;geometry??=lane.geometry;
        assert.equal(lane,rig.lane);
        assert.equal(lane.geometry,geometry);
        assert.equal(lane.children.length,0);
        assert.equal(lane.material.depthWrite,false);
        assert.ok(lane.visible);
        if(i)assert.ok(lane.material.opacity>=ink);
        ink=lane.material.opacity;
        const coords=geometry.attributes.position;
        assert.equal(geometry.attributes.color.itemSize,4);
        assert.ok(geometry.index.count<=300);
        // Centre of either short edge and the four corners stay at
        // combat-space endpoints. Allow float error at the exact border.
        const h=Math.hypot(tell.x-tell.fromX,tell.z-tell.fromZ);
        for(let j=0;j<coords.count;j++){
            p.fromBufferAttribute(coords,j).applyMatrix4(lane.matrixWorld);
            const d=(p.x-tell.fromX)*(tell.x-tell.fromX)+(p.z-tell.fromZ)*(tell.z-tell.fromZ);
            const across=(p.x-tell.fromX)*(tell.z-tell.fromZ)-(p.z-tell.fromZ)*(tell.x-tell.fromX);
            assert.ok(Math.abs(across)<=tell.radius*h+.00001&&d>=-.00001&&d<=h*h+.00001);
            if(!i&&Math.abs(coords.getX(j))<.49&&Math.abs(coords.getY(j))<.49)
                assert.ok(Patterns.inside(tell,p));
        }
        assert.ok(Math.abs(lane.localToWorld(p.set(0,.5,0)).x-tell.fromX)<1e-5);
        assert.ok(Math.abs(lane.localToWorld(p.set(0,-.5,0)).z-tell.z)<1e-5);
    }
    tell.silk=true;Field.warn(body,enemy,false);
    assert.ok(geometry.drawRange.count<geometry.index.count,'leave the centre to the web');
    tell.silk=false;Field.warn(body,enemy,true);
    assert.equal(geometry.drawRange.count,geometry.index.count);
    tell.lane=false;Field.warn(body,enemy,true);
    assert.equal(lane.visible,false);
    enemy.tell=null;Field.warn(body,enemy,true);
    assert.equal(rig.area.visible,false);
});
