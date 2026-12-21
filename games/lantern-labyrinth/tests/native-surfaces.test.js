const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const Combat=require('../combat');

const window={THREE};
const context=vm.createContext({window,THREE});
for(const name of ['creature-surface.js','enemy-model.js']){
    vm.runInContext(fs.readFileSync(require.resolve('../'+name),'utf8'),context,{filename:name});
}
function mesh(geometry,material,parent,x,y,z){
    const part=new THREE.Mesh(geometry,material);
    parent.add(part);
    part.position.set(x,y,z);
    return part;
}
function rig(enemy){
    return window.makeDungeonEnemy(THREE,mesh,{x:0,z:0,height:1,...enemy},Combat).userData;
}
// Model 35 uses the separate articulated scarab from FieldModels, even at rank I.
const forms=[
    {tier:'wanderer',model:33},
    {tier:'hunter',model:34},
    {tier:'hunter',model:36,caster:true},
    {tier:'guardian',model:37}
];

test('paint and pupils fit the original draw count with one shared coat atlas',()=>{
    let atlas;
    for(const enemy of forms){
        const {stone,body,eyes}=rig(enemy);
        atlas??=stone.normalMap;
        assert.ok(atlas?.isTexture);
        assert.equal(stone.normalMap,atlas);
        assert.equal(body.children.length,enemy.tier==='guardian'?6:4);
        assert.ok(eyes.material.isMeshBasicMaterial&&eyes.userData.preserveEye);
        let vertices=0,triangles=0;
        for(const part of body.children){
            const {index,attributes:{position,normal,color,uv}}=part.geometry;
            assert.equal(part.children.length,0);
            assert.ok(index.array.every(i=>i<position.count));
            assert.equal(index.count%3,0);
            assert.equal(position.count,color.count);
            assert.ok(position.array.every(Number.isFinite)&&color.array.every(Number.isFinite));
            assert.equal(position.count,normal.count);
            for(let i=0;i<normal.count;i++){
                const n=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i));
                assert.ok(Math.abs(n-1)<.0001,'normal must survive nonuniform scaling');
            }
            if(part===eyes)assert.equal(uv,undefined);
            else {
                assert.equal(part.material,stone);
                assert.equal(position.count,uv.count);
                assert.ok(uv.normalized&&uv.array.every(x=>x>0&&x<65535));
            }
            vertices+=position.count;
            triangles+=index.count/3;
        }
        assert.ok(vertices<5500&&triangles<5500);
        const shader={fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}};
        stone.onBeforeCompile(shader);
        assert.ok(shader.uniforms.coatRect);
        assert.equal(shader.fragmentShader.match(/texture2D\(normalMap,/g).length,1);
        assert.match(shader.fragmentShader,/totalEmissiveRadiance \*=/);
    }
});

test('only baked array data is shared across live actors and disposal',()=>{
    const a=rig(forms[2]),b=rig(forms[2]),other=rig(forms[1]);
    const first=a.body.children[0].geometry,second=b.body.children[0].geometry;
    assert.notEqual(a.stone,b.stone);
    assert.notEqual(first,second);
    assert.notEqual(first.attributes.color,second.attributes.color);
    assert.equal(first.attributes.color.array,second.attributes.color.array);
    assert.notEqual(first.attributes.color.array,other.body.children[0].geometry.attributes.color.array);
    const disposed=[];
    for(const resource of [first,second,a.stone,b.stone,b.stone.normalMap])
        resource.addEventListener('dispose',()=>disposed.push(resource));
    first.dispose();
    a.stone.dispose();
    assert.deepEqual(disposed,[first,a.stone]);
    const ward=rig({...forms[2],ward:true});
    assert.equal(ward.body.children.length,5);
    assert.equal(ward.body.children[0].geometry.attributes.color.array,second.attributes.color.array);
    assert.equal(ward.ward.material,ward.eyes.material);
    assert.equal(rig(forms[2]).body.children.length,4);
    for(const form of forms){
        const [left,right]=rig(form).limbs;
        const lhs=left.arm.geometry.attributes.position.array;
        const rhs=right.arm.geometry.attributes.position.array;
        assert.equal(lhs===rhs,form.tier!=='hunter','left and right wings need different markings');
    }
});

test('a blink closes the pupils independently and never hides a warning',()=>{
    for(const enemy of forms){
        const a=rig(enemy),b=rig(enemy);
        const pose=(e,clock,winding=0,fire)=>a.poseNative(e,clock,0,winding,0,0,false,false,0,0,fire);
        pose(enemy,4.45);
        assert.ok(a.eyes.scale.y<.1);
        assert.equal(b.eyes.scale.y,1);
        pose(enemy,4.7);
        assert.equal(a.eyes.scale.y,1);
        pose(enemy,4.45,.5);
        assert.equal(a.eyes.scale.y,1);
        assert.equal(a.eyes.position.x,0);
        if(enemy.model===33)pose({...enemy,signal:.55},4.45);
        if(enemy.model===36)pose({...enemy,id:7,x:1,z:6,heading:0},4.45,0,
            {initial:true,kind:'Embers',id:7,next:.42,x:0,z:0});
        assert.equal(a.eyes.scale.y,1);
    }
});

