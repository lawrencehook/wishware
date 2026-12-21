const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const T=require('../../../libs/three-0.128.0/three.min.js');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Maze=require('../maze');
const Pilot=require('../dungeon-pilot');
const Marks=require('../bridge-marks');

function setup(seed=0){
    return new Run(Floor.create(Pilot.seed(1,seed),1),1);
}

test('only the first-floor Twin Moons gets the pump fittings',()=>{
    const world=new T.Group();
    for(const [depth,concept,layoutId,warehouse] of [
        [0,true,'layout-24'],[2,true,'layout-24'],[1,false,'layout-24'],
        [1,true,'layout-2'],[1,true,'layout-24',true]
    ]){
        assert.equal(Marks.build(T,world,{depth,maze:{concept,layoutId,warehouse}}),null);
    }
    assert.equal(world.children.length,0);
});

test('mirrored covers match both actual patrols and leave room for reeds, trails and combat',()=>{
    const first=setup(),world=new T.Group();
    const mains=Marks.build(T,world,first);
    world.updateMatrixWorld(true);
    assert.equal(mains.children.length,2);
    for(const mesh of mains.children){
        const points=mesh.geometry.attributes.position;
        for(let i=0;i<points.count;i++){
            const p=new T.Vector3().fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld);
            assert.ok(Math.abs(p.z-32*3.2)>=.99,'clear two-metre central lane');
            assert.ok(p.y>0&&p.y<.04,'above stone and below the route guides');
            assert.ok(Maze.canStand(first.maze.grid,p.x,p.z,3.2,1.15),'clear of curved walls and foliage');
        }
    }
    for(let seed=0;seed<100;seed++){
        const run=setup(seed);
        const guards=run.enemies.filter(e=>e.crossing).sort((a,b)=>a.patrol[0]-b.patrol[0]);
        assert.equal(guards.length,2);
        for(const [i,guard] of guards.entries()){
            const p=mains.children[i].position;
            assert.equal(p.x,(guard.patrol[0]+guard.crossing[0])*1.6);
            assert.ok(Math.abs(Math.abs(p.z-guard.crossing[1]*3.2)-1.68)<1e-6);
            for(const o of [...run.chests,...run.roosts,run.encounterSite])
                assert.ok(Math.hypot(p.x-o.x,p.z-o.z)>4);
        }
    }
});

test('browser build uses one static shared geometry, with no textures, lights or live patrol dependency',()=>{
    const browser={};
    vm.runInNewContext(fs.readFileSync(require.resolve('../bridge-marks'),'utf8'),browser);
    const run=setup();
    run.enemies=[];
    const world=new T.Group();
    browser.BridgeMarks.build(T,world,Object.freeze(run));
    const meshes=[];
    world.traverse(o=>{assert.ok(!o.isLight);if(o.isMesh)meshes.push(o)});
    assert.equal(meshes.length,2);
    const {geometry,material}=meshes[0];
    assert.equal(meshes[1].geometry,geometry);
    assert.equal(meshes[1].material,material);
    assert.ok(meshes.every(m=>!m.matrixAutoUpdate&&!m.castShadow));
    assert.ok(material.vertexColors&&!material.map&&!material.transparent);
    assert.ok(!Array.isArray(material)&&!geometry.groups.length);
    assert.ok(geometry.index.count<3300);
    const {position,color}=geometry.attributes;
    assert.equal(position.count,color.count);
    assert.ok(color.array.every(n=>Number.isFinite(n)&&n>=0&&n<=1));
    for(let i=0;i<geometry.index.count;i+=3){
        const [a,b,c]=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(position,geometry.index.getX(i+j)));
        assert.ok(b.sub(a).cross(c.sub(a)).y>0,'visible from above with front-side faces');
    }
});
