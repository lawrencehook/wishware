'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const Maze=require('../maze');
const Town=require('../town');
const Warehouse=require('../warehouse');
const Refuge=require('../refuge');
const Villagers=require('../villagers');
const HeritageTown=require('../heritage-town');
const DistrictBook=require('../district-book');

function village(){
    const map=Maze.town(),town=Town.build(map),world=new THREE.Group(),district=new THREE.Group();
    Refuge.build(THREE,world,town,15);
    Warehouse.entrance(THREE,world,map,town);
    const clear=(x,z,r=.32)=>Town.canStand(map,town,x,z,0,r);
    return {town,district,clear,build:choices=>HeritageTown.build(THREE,district,town,choices)};
}
test('only completed survey projects appear, at the same plot for either decision',()=>{
    const {town,district,build}=village(),original=town.boxes.slice();
    for(const count of [0,1,2,3])for(const choice of [0,1]){
        const project=build(Array(5+count).fill(choice));
        assert.equal(project.landmarks.length,5+count);
        for(const {name,index,x,z} of project.landmarks.slice(5)){
            assert.equal(name,DistrictBook.books[index-5].choices[choice][0]);
            assert.ok(HeritageTown.onFoundation(x,z));
        }
        project.dispose();
        assert.deepEqual(town.boxes,original);
        assert.equal(district.children.length,0);
    }
});

test('all eight sites preserve the walking loop, camera views, errands and an approach for F',()=>{
    const {town,build,clear}=village(),original=town.boxes.length;
    // Superimpose all sixteen alternatives. Every real village layout is
    // a subset of these footprints.
    const plans=[0,1].map(side=>build(Array(8).fill(side)));
    const loop=[[22.4,24.5],[22.4,21.7],[31,21.7],[40,25],[46,23],[50,24],[52,32],
        [47,40],[43,46],[35,49],[25,48],[23,41],[22.4,32]];
    const trail=new THREE.CatmullRomCurve3(loop.map(([x,z])=>new THREE.Vector3(x,0,z)));
    for(const {x,z} of trail.getSpacedPoints(550))assert.ok(clear(x,z,.48),'Foxglove bend '+[x,z]);
    for(const [x,z] of [[22.4,32],[22.4,6.4],[25.6,52.2],[50,24],[25,48]])
        assert.ok(clear(x,z,.55),'spawn, gate, warehouse and wildlife');
    for(const {view,x,z,index} of plans[0].landmarks){
        assert.ok(clear(view.x,view.z,.42),'framed view '+index);
        if(index<5)continue;
        const length=Math.hypot(view.x-x,view.z-z);
        for(let d=length;d>3;d-=.08){
            assert.ok(clear(x+(view.x-x)*d/length,z+(view.z-z)*d/length,.44),'approach '+index);
        }
    }
    for(const box of town.boxes.slice(original).filter(b=>b.index>=5)){
        for(let x=box.x-box.w/2-.52;x<=box.x+box.w/2+.52;x+=.16)
            for(let z=box.z-box.d/2-.52;z<=box.z+box.d/2+.52;z+=.16)
                assert.equal(Villagers.onPath(x,z),false,'delivery lane '+[x,z]);
    }
    for(const plan of plans)plan.dispose();
});

test('a council build moves a player out of the new walls without stranding them',()=>{
    const {town,clear,build}=village();
    const original=town.boxes.length;
    for(const side of [0,1]){
        const project=build(Array(8).fill(side));
        for(const box of town.boxes.slice(original).filter(b=>b.index>=5)){
            assert.equal(clear(box.x,box.z),false);
            for(const dx of [-.5,-.25,0,.25,.5])for(const dz of [-.5,-.25,0,.25,.5]){
                const u=box.x+dx*box.w,v=box.z+dz*box.d;
                const {x,z}=project.safePoint(u,v);
                assert.ok(clear(x,z),'stand at '+[x,z]);
                assert.ok(Math.hypot(x-u,z-v)<3,'remain at site '+box.index);
                assert.ok([[.3,0],[-.3,0],[0,.3],[0,-.3]].some(([a,b])=>clear(x+a,z+b)),'room to leave');
            }
        }
        const fair=project.landmarks[7];
        if(side)assert.ok(clear(fair.x,fair.z,.55),'aisle under silk canopy');
        project.dispose();
    }
});

test('the six alternatives share the village material, animate in place and release owned geometry',()=>{
    const {district,build}=village(),budget=[0,0,0];
    const original=build(Array(5).fill(1));
    const bridge=district.children[0].children[3].children[0].geometry.index.count/3;
    original.dispose();
    for(const side of [0,1]){
        const project=build(Array(8).fill(side)),plots=district.children[0].children;
        const meshes=plots.slice(5).flatMap(p=>p.children);
        assert.ok(meshes.length<=6);
        assert.equal(new Set(plots.flatMap(p=>p.children).map(m=>m.material)).size,1);
        let disposed=0;
        for(const [i,plot] of plots.slice(5).entries()){
            let tris=0;
            for(const mesh of plot.children){
                const geometry=mesh.geometry;
                tris+=geometry.index.count/3;
                const count=geometry.attributes.position.count;
                for(const a of Object.values(geometry.attributes)){
                    assert.equal(a.count,count);
                    assert.ok(a.array.every(Number.isFinite));
                }
                assert.ok(geometry.index.array.every(index=>index<count));
                const n=geometry.attributes.normal;
                for(let j=0;j<count;j++)assert.ok(n.getX(j)**2+n.getY(j)**2+n.getZ(j)**2>.99);
                geometry.addEventListener('dispose',()=>disposed++);
            }
            // The tea tray is part of the bridge mesh when the fair opens.
            if(i===2&&side)tris+=plots[3].children[0].geometry.index.count/3-bridge;
            budget[i]=Math.max(budget[i],tris);
        }
        function pose(time,reduced){
            project.update(time,reduced);
            district.updateMatrixWorld(true);
            return meshes.map(mesh=>mesh.matrixWorld.clone());
        }
        const still=pose(0,true),live=pose(.41,false);
        assert.equal(still.filter((m,i)=>!m.equals(live[i])).length,side?3:0);
        assert.deepEqual(pose(80,true),still);
        project.dispose();project.dispose();
        assert.equal(disposed,meshes.length);
    }
    assert.ok(budget.reduce((a,b)=>a+b)<12500,'worst-case extra triangles '+budget);
});

test('the project camera leaves the story header clear of central roof peaks',()=>{
    const {district,build}=village();
    // Match the vertical field of view, eye position and 1152 × 704 browser capture.
    const camera=new THREE.PerspectiveCamera(68,1152/704,.06,80),vertex=new THREE.Vector3();
    for(const side of [0,1]){
        const project=build(Array(8).fill(side));
        district.updateMatrixWorld(true);
        for(const {name,x,z,height,view} of project.landmarks.slice(5)){
            camera.position.set(view.x,1.6,view.z);
            camera.lookAt(x,height,z);
            camera.updateMatrixWorld();
            let top=Infinity,bottom=-Infinity;
            district.getObjectByName(name).traverse(o=>{
                if(!o.isMesh)return;
                const positions=o.geometry.attributes.position;
                for(let i=0;i<positions.count;i++){
                    vertex.fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld);
                    if(vertex.y<.05)continue; // Road setts extend under the viewer.
                    vertex.project(camera);
                    if(Math.abs(vertex.x)>.4)continue;
                    const y=352*(1-vertex.y);
                    top=Math.min(y,top);bottom=Math.max(y,bottom);
                }
            });
            assert.ok(top>=115&&bottom<605&&bottom-top>365,name+' in frame '+[top,bottom]);
        }
        project.dispose();
    }
});
