const {test}=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const Town=require('../town');
const Refuge=require('../refuge');
const Warehouse=require('../warehouse');
const Maze=require('../maze');
const HeritageTown=require('../heritage-town');

function village(){
    const map=Maze.town(),town=Town.build(map),world=new THREE.Group();
    Refuge.build(THREE,world,town,15);
    Warehouse.entrance(THREE,world,map,town);
    const home=new THREE.Group();
    world.add(home);
    return {map,town,home,clear:(x,z)=>Town.canStand(map,town,x,z,0)};
}

test('all 32 village plans leave residents, critical routes and permanent project footprints clear',()=>{
    const {town,home,clear}=village();
    const original=town.boxes.slice();
    const people=[[23.85,27.2],[17.4,15.8],[19.1,30.9],[25.6,9.6],[27.8,21.3],[26.6,22.8]];
    const stops=[[22.4,32],[22.4,6.4],[35.2,12.8],[14.4,12.8],[17.6,35.2],[25.6,52.2]];
    // Pass north of the original shelter on the way to Foxglove Meadow.
    const trail=[[22.4,24.5],[22.4,21.7],[31,21.7],[40,25],[46,23],[50,24],[52,32],[47,40],[43,46],[35,49],[25,48],[23,41],[22.4,32]];
    const routes=[trail,[[22.4,32],[22.4,6.4]],[[14.4,12.8],[35.2,12.8]],[[25,48],[25.6,52.2]]];
    for(let mask=0;mask<32;mask++){
        const plan=Array.from({length:5},(_,i)=>(mask>>i)&1);
        const project=HeritageTown.build(THREE,home,town,plan);
        assert.equal(project.landmarks.length,5);
        for(const {x,z} of project.landmarks.map(p=>p.view))assert.ok(clear(x,z),'camera at '+[x,z]);
        for(const [x,z] of [...people,...stops]){
            assert.ok(clear(x,z),'route target '+[x,z]);
            assert.deepEqual(project.safePoint(x,z),{x,z});
        }
        for(const route of routes)for(let i=1;i<route.length;i++){
            const [x,z]=route[i-1],[x2,z2]=route[i];
            for(let j=0;j<=64;j++){
                const px=x+(x2-x)*j/64,pz=z+(z2-z)*j/64;
                assert.ok(clear(px,pz),'route point '+[px,pz]+' plan '+mask);
            }
        }
        for(const box of town.boxes.slice(original.length)){
            assert.equal(box.kind,box.index===0&&plan[0]===0?'fountain':'heritage');
            assert.equal(clear(box.x,box.z),false);
            for(const dx of [-.5,0,.5])for(const dz of [-.5,0,.5]){
                const beforeX=box.x+dx*box.w,beforeZ=box.z+dz*box.d;
                const {x,z}=project.safePoint(beforeX,beforeZ);
                assert.ok(clear(x,z),'safe landing at '+[x,z]);
                assert.ok([[.3,0],[-.3,0],[0,.3],[0,-.3]].some(([dx,dz])=>clear(x+dx,z+dz)),'room to exit');
                assert.ok(Math.hypot(x-beforeX,z-beforeZ)<4,'player remains nearby');
            }
        }
        project.dispose();
        assert.deepEqual(town.boxes,original);
        assert.equal(home.children.length,0);
    }
});

test('projects batch details, animate moving parts, respect reduced motion and release owned assets',()=>{
    const {town,home}=village();
    const titles=new Set();
    const budget=new Array(5).fill(0);
    for(const side of [0,1]){
        const project=HeritageTown.build(THREE,home,town,new Array(5).fill(side));
        const meshes=[];
        let tris=0,disposed=0;
        home.traverse(o=>{
            if(!o.isMesh)return;
            meshes.push(o);
            const g=o.geometry;
            tris+=g.index.count/3;
            for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite),o.name);
            assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
            g.addEventListener('dispose',()=>disposed++);
        });
        for(const [i,site] of home.children[0].children.entries()){
            const cost=site.children.reduce((sum,mesh)=>sum+mesh.geometry.index.count/3,0);
            budget[i]=Math.max(budget[i],cost);
        }
        assert.ok(tris<22000&&meshes.length<=7);
        assert.equal(new Set(meshes.map(m=>m.material)).size,1);
        for(const item of project.landmarks)titles.add(item.name);
        function pose(t,reduced){
            project.update(t,reduced);
            home.updateMatrixWorld(true);
            return meshes.map(m=>m.matrixWorld.clone());
        }
        const first=pose(0,false),live=pose(.25,false);
        assert.equal(first.filter((m,i)=>!m.equals(live[i])).length,2);
        assert.deepEqual(pose(.25,true),first);
        assert.deepEqual(pose(8,true),first);
        project.dispose();project.dispose();
        assert.equal(disposed,meshes.length);
    }
    assert.ok(budget.reduce((a,b)=>a+b,0)<22000,'worst-case triangle budget '+budget);
    assert.equal(titles.size,10);
});

test('unassigned plots, including a partially restored town, do not acquire phantom landmarks',()=>{
    const {town,home}=village();
    const empty=HeritageTown.build(THREE,home,town,[-1,-1,-1,-1,-1]);
    assert.equal(home.children.length,0);
    assert.deepEqual(empty.landmarks,[]);
    empty.dispose();
    const partial=HeritageTown.build(THREE,home,town,[0,null,-1,1,undefined]);
    assert.deepEqual(partial.landmarks.map(m=>m.index),[0,3]);
    partial.dispose();
});
