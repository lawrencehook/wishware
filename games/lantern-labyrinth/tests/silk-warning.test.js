'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const THREE=require('../../../libs/three-0.128.0/three.min.js');

test('the silk follows the fixed hit lane through turns and releases with its own cast',()=>{
    const window={THREE};
    vm.runInNewContext(fs.readFileSync(require.resolve('../field-models.js'),'utf8'),{window});
    const object=new THREE.Group(),rig=object.userData,point=new THREE.Vector3();
    const e={model:5,x:7,z:-4,heading:0};
    object.position.set(e.x,0,e.z);
    let net;
    for(let i=0;i<100;i++){
        const a=i*Math.PI*.07,dx=Math.sin(a),dz=Math.cos(a),length=.7+i*7/99;
        const t=e.tell={word:'thread',radius:.58,lane:true,low:true,duration:.91,remaining:.91-i*.009,
            fromX:e.x,fromZ:e.z,x:e.x+dx*length,z:e.z+dz*length,silk:true};
        // The partner can die without cancelling this Threadling's cast.
        e.loom=i<50;
        object.rotation.y=e.heading=a+.8;
        window.FieldModels.warn(object,e,i%2===0);
        net??=rig.silk;
        assert.equal(rig.silk,net);
        assert.ok(net.visible&&rig.area.visible);
        object.updateMatrixWorld(true);
        const pos=net.geometry.attributes.position;
        assert.ok(pos.count<=300);
        let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity;
        for(let k=0;k<pos.count;k++){
            point.fromBufferAttribute(pos,k).applyMatrix4(net.matrixWorld);
            const x=point.x-e.x,z=point.z-e.z,across=x*dz-z*dx,along=x*dx+z*dz;
            left=Math.min(left,across);right=Math.max(right,across);
            near=Math.min(near,along);far=Math.max(far,along);
        }
        assert.ok(Math.abs(left+t.radius)<1e-5&&Math.abs(right-t.radius)<1e-5);
        assert.ok(Math.abs(near)<1e-5&&Math.abs(far-length)<1e-5);
    }
    e.tell.silk=false;
    window.FieldModels.warn(object,e,false);
    assert.ok(!net.visible&&rig.area.visible);
    e.tell=null;
    window.FieldModels.warn(object,e,false);
    assert.equal(rig.area.visible,false);
});
