const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const Warehouse=require('../warehouse.js');
const Town=require('../town.js');
const Maze=require('../maze.js');

test('the warehouse door is on foot beyond the meadow and the back wall is solid',()=>{
    const world=new THREE.Group(), map=Maze.town(), town=Town.build(map);
    const entry=Warehouse.entrance(THREE,world,map,town);
    const [x,z]=map.start.map(n=>n*3.2);
    for(let i=0;i<=200;i++){
        const f=i/200;
        assert.equal(Town.canStand(map,town,x+(entry.x-x)*f,z+(entry.z-z)*f,0),true);
    }
    assert.ok(Town.canStand(map,town,25,48,0),'Clover remains approachable');
    assert.ok(Town.canStand(map,town,35,49,0),'meadow path remains open');
    assert.equal(Town.canStand(map,town,entry.x,entry.z+1.6,0),false);
    assert.equal(Town.canStand(map,town,entry.x,entry.z+7,0),false);
    world.updateMatrixWorld(true);
    const ray=new THREE.Raycaster(new THREE.Vector3(entry.x,1.6,entry.z),new THREE.Vector3(0,0,1));
    assert.ok(ray.intersectObjects(entry.walls)[0].distance<1.4);
});

test('all five display pads have unobstructed sightlines with a bounded scenery budget',()=>{
    const map=Warehouse.map(),world=new THREE.Group(),walls=Warehouse.build(THREE,world,map);
    assert.equal(map.visited.size,map.size**2);
    assert.equal(map.pads.length,5);
    assert.equal(Maze.paths(map.grid,map.start).queue.length,23*23);
    const origin=new THREE.Vector3(map.start[0]*3.2,1.6,map.start[1]*3.2);
    world.updateMatrixWorld(true);
    for(const [x,z] of map.pads){
        const target=new THREE.Vector3(x*3.2,.7,z*3.2);
        assert.ok(Maze.canStand(map.grid,target.x,target.z,3.2,.7));
        assert.ok(map.canStand(target.x,target.z,0,.7));
        const ray=new THREE.Raycaster(origin,target.clone().sub(origin).normalize());
        assert.ok(ray.intersectObjects(walls)[0].distance>origin.distanceTo(target));
    }
    assert.ok(world.children.length<=5);
    let count=0;
    for(const mesh of world.children){
        count+=mesh.geometry.index.count/3;
        mesh.geometry.computeBoundingSphere();
        assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius));
        assert.ok(mesh.geometry.index.array.every(index=>index<mesh.geometry.attributes.position.count));
    }
    assert.ok(count<27000,'static scenery budget: '+count);
});

test('jump boxes share support, shot and collision geometry. Slalom alternates open sides',()=>{
    const map=Warehouse.map();
    const x=9.6,z=51.2;
    assert.equal(map.canStand(x,z,0),false);
    assert.equal(map.solid(x,.49,z),true);
    assert.equal(map.solid(x,.58,z),false);
    assert.equal(map.canStand(x,z,.52),true);
    assert.equal(Warehouse.support(x,z,.52),.52);
    // Rise from the first box onto the next at the unmodified running speed.
    const time=1.77/4.4, feet=.52+5*time-8*time*time;
    assert.ok(map.canStand(x,z-1.77,feet));
    assert.equal(Warehouse.support(x,z-2,feet),1.04);
    assert.equal(Warehouse.support(x,z-1.6,feet),0);
    for(let i=0;i<8;i++){
        const direction=i%2?1:-1;
        assert.ok(!map.canStand(64+direction*2,z-i*4.8,0));
        assert.ok(map.canStand(64-direction*2,z-i*4.8,0));
    }
});
