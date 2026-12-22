'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../../../libs/three-0.128.0/three.min.js');
const Maze=require('../maze');
const Town=require('../town');
const Refuge=require('../refuge');

test('the forge lights at F5 with one bounded ember mesh and the village clock',()=>{
    const clock={value:7};
    function scene(depth){
        const map=Maze.town(),town=Town.build(map),world=new T.Group();
        Refuge.build(T,world,town,depth,{clock});
        const meshes=[];
        world.traverse(o=>{if(o.isMesh)meshes.push(o)});
        const triangles=meshes.reduce((n,m)=>n+(m.count||1)*m.geometry.index.count/3,0);
        return {world,town,map,meshes,triangles};
    }
    const dark=scene(4),lit=scene(5);
    assert.equal(dark.world.getObjectByName('Bram’s forge'),undefined);
    const fire=lit.world.getObjectByName('Forge · banked coals');
    assert.equal(fire.parent.name,'Bram’s forge');
    assert.equal(lit.meshes.length,dark.meshes.length+1,'masonry stays in the existing batches');
    assert.ok(lit.triangles-dark.triangles<1900);
    assert.ok(fire.geometry.index.count/3<=232);
    assert.equal(fire.material.uniforms.clockTime,clock);
    assert.equal(fire.material.depthWrite,false);
    assert.equal(fire.castShadow,false);
    for(const a of Object.values(fire.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    assert.equal(lit.town.boxes.length,dark.town.boxes.length+1);
    assert.ok(!Town.canStand(lit.map,lit.town,16.6,10,0));
    for(const [x,z] of [[15.04,10],[18.16,10],[16.6,11.09],[17.04,13.68]])
        assert.ok(Town.canStand(lit.map,lit.town,x,z,0),'clear approach at '+[x,z]);
});
