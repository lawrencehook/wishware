'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,THREE}=require('./harness');
const Doors=require('../vault-doors');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const {Run}=require('../combat');

test('the three gallery views use real, reachable doors on 100 layouts per floor',()=>{
    for(const d of [1,2,3]){
        let shown=0;
        for(let i=0;i<100;i++){
            const map=Floor.create(Pilot.seed(d,i),d),run=new Run(map,d);
            const v=Doors.view(run);
            if(!map.doors.length){assert.equal(v,undefined);continue}
            assert.ok(v,'F'+d+' seed '+i);
            shown++;
            assert.ok(run.canStand(v.x,v.z,.38));
            const tx=v.door.x*3.2,tz=v.door.z*3.2;
            const dist=Math.hypot(tx-v.x,tz-v.z);
            assert.ok(dist>=2.69&&dist<=4.61);
            assert.ok(Math.hypot(v.x-Math.sin(v.angle)*dist-tx,v.z-Math.cos(v.angle)*dist-tz)<1e-8);
            for(let p=dist;p>=2.35;p-=.085)
                assert.ok(run.canStand(tx+p*Math.sin(v.angle),tz+p*Math.cos(v.angle),.32));
        }
        assert.ok(shown>0);
    }
});

test('each district shares its oak painting and keeps fanlights and pulls off the collision list',t=>{
    for(const depth of [1,2,3]){
        const g=openGame({town:true,query:'?opening='+depth+'&moment=door#playtest'});
        try{
            const {api,window:w}=g;
            const {maze,combat,world}=api.state;
            const v=Doors.view(combat);
            assert.ok(v);
            assert.ok(Math.hypot(api.position.x-v.x,api.position.z-v.z)<1e-6);
            assert.equal(w.document.getElementById('play').textContent,'Visit the gallery');
            const leaves=[],pulls=[],lights=[];
            world.traverse(o=>{
                if(o.name==='Guild door')leaves.push(o);
                if(o.name==='Brass pull')pulls.push(o);
                if(o.name==='Gallery fanlights')lights.push(o);
            });
            assert.equal(leaves.length,maze.doors.length);
            assert.equal(new Set(leaves.map(o=>o.material)).size,1);
            assert.equal(pulls.length,2*leaves.length);
            assert.equal(new Set(pulls.map(o=>o.geometry)).size,1);
            assert.equal(lights.length,1);
            assert.equal(lights[0].castShadow,false);
            const positions=lights[0].geometry.attributes.position;
            assert.ok(positions.array.every(Number.isFinite));
            for(let i=0;i<positions.count;i++)
                assert.ok(positions.getY(i)>2.8&&positions.getY(i)<=6);
            if(maze.grid.doorBounds)assert.ok([...positions.array].some((n,i)=>i%3===1&&n===6));
            for(const fixture of pulls.concat(lights))assert.ok(!api.state.walls.includes(fixture));
            api.start();
            const {door}=v,leaf=leaves[maze.doors.indexOf(door)];
            const x=3.2*door.x,z=3.2*door.z;
            api.position.x=x+Math.sin(v.angle)*2.42;
            api.position.z=z+Math.cos(v.angle)*2.42;
            api.setHeading(v.angle,0);
            api.updateHud();
            const blocked=()=>{
                world.updateMatrixWorld(true);
                const ray=new THREE.Raycaster(new THREE.Vector3(api.position.x,1.6,api.position.z),
                    new THREE.Vector3(-Math.sin(v.angle),0,-Math.cos(v.angle)),0,3);
                return ray.intersectObjects(api.state.walls).some(hit=>hit.object===leaf);
            };
            const toggle=()=>{api.travel();api.syncCombat();api.updateHud()};
            assert.ok(blocked());
            assert.equal(combat.canStand(x,z,.32),false);
            toggle();
            assert.ok(door.open);
            assert.ok(!blocked());
            assert.equal(combat.canStand(x,z,.32),true);
            assert.equal(leaf.parent.rotation.y,-Math.PI/2);
            toggle();
            assert.equal(door.open,false);
            assert.ok(blocked());
            assert.deepEqual(g.errors,[]);
        }finally{g.window.close()}
    }
});

test('the material comparison changes only the finish and hardware, even across repeated switches',()=>{
    const world=new THREE.Group();
    const T=THREE,doors=[{x:3,z:0,axis:'x'}],timber=new T.MeshStandardMaterial();
    const map={doors};
    const before=JSON.stringify(map);
    const hinge=new T.Group(),leaf=new T.Mesh(new T.BoxGeometry(2.64,3.25,.17),timber);
    const doc=global.document;
    try{
        global.document={createElement:()=>({getContext:()=>null})};
        const kit=Doors.build(T,world,map,1,timber,timber,true);
        world.add(hinge);hinge.add(leaf);kit.mount(leaf,hinge);
        const gallery=world.getObjectByName('Gallery fanlights');
        for(const id of ['patina','ribs','plain','sunset','plain','ribs']){
            kit.select(id);
            assert.equal(gallery.visible,id==='ribs'||id==='sunset');
            const count=hinge.children.filter(o=>o.visible&&o.name==='Brass pull').length;
            assert.equal(count,id==='plain'?0:2);
            assert.equal(hinge.children.filter(o=>o.visible).length,id==='plain'?4:3);
            assert.equal(JSON.stringify(map),before);
            assert.ok(leaf.visible);
        }
    }finally{
        if(doc===undefined)delete global.document;
        else global.document=doc;
    }
});
