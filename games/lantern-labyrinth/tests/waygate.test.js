const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press,THREE}=require('./harness');
const Waygate=require('../waygate');

test('one gate surface and one baked frame, including the fixed bell',()=>{
    const atlas=[];
    for(const depth of [0,1,5]){
        const exit=new THREE.Group(),clock={value:3};
        const gate=Waygate.build(THREE,exit,depth,clock,depth===5);
        const [arch]=exit.children;
        assert.equal(exit.children.length,2);
        assert.ok(arch.isMesh&&arch.material.vertexColors);
        assert.equal(gate.material.uniforms.time,clock);
        assert.equal(gate.material.side,THREE.DoubleSide);
        assert.ok(gate.material.fog&&!gate.material.transparent&&!gate.castShadow);
        assert.equal(gate.material.uniforms.brush.value,gate.userData.disposableTexture);
        assert.equal(gate.userData.disposableTexture.image.data.byteLength,65536);
        atlas.push(gate.userData.disposableTexture);
        const limit=depth===0?7900:depth===5?2100:4100;
        assert.ok(arch.geometry.index.count/3<limit);
        assert.ok(gate.geometry.index.count/3<=48);
        for(const part of exit.children){
            assert.ok(part.userData.noBatch&&part.children.length===0);
            const g=part.geometry;
            assert.ok(g.attributes.position.array.every(Number.isFinite));
            assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
            g.dispose();part.material.dispose();
        }
    }
    assert.notEqual(atlas[0],atlas[1]);
    assert.equal(atlas[0].image.data,atlas[1].image.data);
    for(const map of atlas)map.dispose();
});

test('a low twin-bell rail stays below the sightline and inside checkpoint lights',()=>{
    const entry=new THREE.Group();
    Waygate.arrival(THREE,entry,5);
    assert.equal(entry.children.length,1);
    const landing=entry.getObjectByName('Arrival · twin bells');
    const bounds=new THREE.Box3().setFromObject(landing);
    assert.ok(bounds.max.x<1.04&&bounds.min.x>-1.04);
    assert.ok(bounds.max.y<1.5&&bounds.min.y>=-.001);
    assert.ok(bounds.max.z<.91&&bounds.min.z>-1.86);
    assert.ok(landing.geometry.index.count/3<1300);
    landing.geometry.dispose();landing.material.dispose();
});

for(const [depth,name,tint,key] of [[2,'Thorn knot',0xffb455,'KeyV'],[3,'Silent bell',0xbbadff,'KeyR']]){
    test(name+' keeps its cue color and appears in front of the recess from either bank',()=>{
        const group=new THREE.Group();
        const exit=new THREE.Group();
        exit.add(group);
        Waygate.seal(THREE,group,depth===2);
        group.updateMatrixWorld(true);
        assert.equal(group.children.length,2);
        const carving=group.getObjectByName(name);
        const light=group.getObjectByName(name+' · light');
        assert.ok(light.material.isMeshBasicMaterial&&!light.material.toneMapped);
        assert.equal(light.material.color.getHex(),tint);
        for(const o of [carving,light]){
            assert.ok(o.isInstancedMesh&&o.count===2&&o.userData.noBatch);
            assert.ok(!o.castShadow&&o.frustumCulled);
            const point=new THREE.Vector3(),matrix=new THREE.Matrix4();
            const {position}=o.geometry.attributes;
            for(let i=0;i<2;i++){
                o.getMatrixAt(i,matrix);
                for(let k=0;k<position.count;k++){
                    point.fromBufferAttribute(position,k).applyMatrix4(matrix);
                    assert.ok(o.geometry.boundingSphere.containsPoint(point));
                }
            }
        }
        for(const side of [-1,1]){
            const ray=new THREE.Raycaster(new THREE.Vector3(0,1.55,side*3),new THREE.Vector3(0,0,-side));
            const [hit]=ray.intersectObject(carving);
            assert.ok(hit&&side*hit.point.z>.2);
        }
        exit.position.set(4,0,7);
        const eye=new THREE.Vector3();
        for(const angle of [0,Math.PI/2])for(const side of [-1,1]){
            exit.rotation.y=angle;
            const check=(distance,height,visible)=>{
                eye.set(4+Math.sin(angle)*side*distance,height,7+Math.cos(angle)*side*distance);
                Waygate.cutaway(group,eye);
                assert.equal(carving.visible,visible);
                assert.equal(light.visible,visible);
                assert.ok(group.visible,'the puzzle remains locked while inside the carving');
            };
            check(2.8,1.6,true);
            check(1.16,1.6,true);
            check(.44,1.6,false);
            check(0,1.6,false);
            check(.44,2.64,true);
            check(0,1.6,false);
            check(5,1.6,true);
        }
        group.visible=false;
        Waygate.cutaway(group,eye);
        assert.ok(!group.visible);
        for(const mesh of group.children){
            mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();
        }
    });
    test(name+' opens in reach and disappears on both faces before the stairs become usable',()=>{
        const game=openGame({query:'?opening='+depth+'&moment=seal&boss=off#playtest'});
        try{
            const {api}=game;
            api.start();
            const {world,combat}=api.state;
            const seal=world.getObjectByName(name).parent;
            const gate=world.getObjectByName('Descent · vaults');
            assert.ok(seal.visible&&gate.visible&&combat.exitLocked);
            const label=id=>game.window.document.getElementById(id).textContent;
            assert.match(label('goal'),depth===2?/thorn knot/i:/silent bell/i);
            assert.doesNotMatch(label('actionHint'),/shoot/i);
            let now=game.window.performance.now();
            const travel=game.window.document.getElementById('travel');
            press(game,'KeyW');
            for(let i=0;i<30&&travel.classList.contains('hidden');i++)game.tick(now+=50);
            press(game,'KeyW','keyup');
            assert.match(travel.textContent,depth===2?/knot|Sweep/:/bell|Chime/);
            assert.ok(Math.hypot(combat.gate.x-api.position.x,combat.gate.z-api.position.z)<3);
            assert.ok(seal.children.every(o=>o.visible));
            const z=api.position.z;
            api.position.z=combat.gate.z+.39;
            api.updateCamera(0);
            api.syncCombat();
            assert.ok(seal.visible&&seal.children.every(o=>!o.visible)&&combat.exitLocked);
            api.position.z=z;
            api.updateCamera(0);
            api.syncCombat();
            assert.ok(seal.children.every(o=>o.visible));
            press(game,key);
            press(game,key,'keyup');
            assert.ok(!seal.visible&&gate.visible&&combat.gate.open&&!combat.exitLocked);
            assert.equal(world.getObjectByName(name+(depth===2?' · cut':' · peal')),undefined,
                'reduced motion opens the way without the release effect');
            assert.doesNotMatch(label('revelation'),/roots|far bell/i);
            assert.match(travel.textContent,/Descend/);
            let freed=0;
            gate.userData.disposableTexture.addEventListener('dispose',()=>freed++);
            for(const part of seal.children)part.addEventListener('dispose',()=>freed++);
            press(game,'KeyF');
            assert.equal(api.state.depth,depth+1);
            assert.equal(freed,3);
            assert.deepEqual(game.errors,[]);
        }finally{game.window.close()}
    });
}

test('the severed knot and answering bell clear instantly, with one short two-sided effect',()=>{
    for(const [depth,name,key] of [[2,'Thorn knot · cut','KeyV'],[3,'Silent bell · peal','KeyR']]){
        const game=openGame({motion:true,query:'?opening='+depth+'&moment=seal&boss=off#playtest'});
        try{
            const {api}=game;
            api.start();
            const {world,walls,combat}=api.state;
            let now=game.window.performance.now();
            press(game,'KeyW');
            for(let i=0;i<30&&Math.hypot(combat.gate.x-api.position.x,combat.gate.z-api.position.z)>2.8;i++)
                game.tick(now+=50);
            press(game,'KeyW','keyup');
            press(game,key);
            press(game,key,'keyup');
            const effect=world.getObjectByName(name);
            assert.ok(combat.gate.open&&!combat.exitLocked&&effect);
            assert.ok(!walls.includes(effect)&&!effect.material.depthWrite&&effect.children.length===0);
            const {position}=effect.geometry.attributes;
            const first=position.array.slice();
            let released=0;
            for(const item of [effect.geometry,effect.material])item.addEventListener('dispose',()=>released++);
            for(let j=0;j<100;j++){
                combat.time+=.0075;
                api.syncCombat();
                assert.ok(position.array.every(Number.isFinite));
                assert.ok(position.getZ(0)<0&&position.getZ(position.count/2)>0);
                assert.ok(world.getObjectByName(name)===effect);
            }
            assert.notDeepEqual(first,position.array);
            combat.time+=.04;
            api.syncCombat();
            assert.equal(world.getObjectByName(name),undefined);
            assert.equal(released,2);
            assert.deepEqual(game.errors,[]);
        }finally{game.window.close()}
    }
});

test('review cameras use legal positions without adding scenery to arrow targets',()=>{
    for(const [depth,id] of [[0,'gate'],[1,'return'],[2,'seal'],[3,'seal'],[3,'return'],[5,'return']]){
        const game=openGame({town:true,query:'?'+(depth?'opening='+depth+'&':'')+'moment='+id+'#playtest'});
        try{
            const {api}=game;
            const {combat,world,walls}=api.state;
            assert.equal(combat.depth,depth);
            const view=Waygate.view(combat,id);
            assert.ok(view&&Number.isFinite(view.angle)&&Number.isFinite(view.pitch));
            assert.equal(api.position.x,view.x);
            assert.equal(api.position.z,view.z);
            assert.ok(combat.canStand(view.x,view.z,.32));
            assert.equal(Waygate.view(combat,'other'),undefined);
            const surface=world.getObjectByName(depth?'Descent · vaults':'Waygate · current');
            const frame=world.getObjectByName(depth?'Descent · arch':'Waygate · autumn belfry');
            const stairs=world.getObjectByName('Arrival · twin bells');
            assert.ok(surface&&frame);
            assert.equal(!!stairs,!!depth);
            assert.ok(!walls.includes(surface)&&!walls.includes(frame)&&!walls.includes(stairs));
            if(id==='seal'){
                assert.equal(combat.gate.kind,depth===2?'sweep':'pulse');
                assert.ok(!combat.gate.open&&combat.exitLocked);
            }
            if(depth===5)assert.ok(world.getObjectByName('Six lights and the family mark'));
            assert.deepEqual(game.errors,[]);
        }finally{game.window.close()}
    }
});

