'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {THREE,openGame,press}=require('./harness');
const Spring=require('../village-spring');
const Villagers=require('../villagers');
const Districts=require('../district-book');
const Critters=require('../critters');

const spawn={x:22.4,z:32};
const wait=(v,n,position=spawn,still=false)=>{
    for(let i=0;i<n;i++)v.update(.05,position,still);
};

test('bucket and pump stay inside the collidable basin and clear when either project opens',()=>{
    const point=new THREE.Vector3();
    for(const side of [0,1])for(const found of [2,3]){
        const basin=new THREE.Group();
        const pool=new THREE.Mesh(new THREE.CircleGeometry(),new THREE.ShaderMaterial({uniforms:{mill:{value:false}}}));
        const streams=new THREE.Mesh(new THREE.PlaneGeometry(1,1,2,2));
        basin.add(pool,streams);
        const heritage=Object.freeze({works:Object.freeze([2]),found});
        const spring=Spring.build(THREE,basin,pool,streams,heritage);
        assert.ok(!pool.visible&&!streams.visible);
        const dry=basin.getObjectByName('Dry well · blue dust');
        const pump=basin.getObjectByName('Brass pump');
        assert.equal(Boolean(pump),!!(found&1));
        assert.ok(dry.visible&&dry.userData.noBatch);
        basin.updateMatrixWorld(true);
        let visible=0;
        dry.traverseVisible(mesh=>{
            visible++;
            const g=mesh.geometry,p=g.attributes.position;
            for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
            assert.equal(g.groups.length,0);
            for(let i=0;i<p.count;i++){
                point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
                assert.ok(Math.hypot(point.x,point.z)<1.19);
            }
        });
        assert.equal(visible,pump?2:1);
        assert.ok(dry.geometry.index.count<6000);
        if(pump){
            assert.equal(pump.parent,dry);
            assert.ok(Math.abs(pump.position.y+pump.scale.y*pump.geometry.boundingBox.min.y-.915)<1e-5);
            for(const [x,z] of [[22.4,32],[20,23.23]]){
                const eye=new THREE.Vector3(x-18.56,1.6,z-20.48);
                const dir=pump.getWorldPosition(point).sub(eye).normalize();
                const ray=new THREE.Raycaster(eye,dir);
                assert.equal(ray.intersectObject(dry,true)[0]?.object,pump,'the crank leaves a sightline to the recovered pump');
            }
        }
        spring.setWorks([2,7]);
        assert.ok(dry.visible&&!pool.visible&&!streams.visible);
        spring.setWorks([2,7,side]);
        assert.ok(!dry.visible&&pool.visible&&streams.visible);
        assert.equal(pool.material.uniforms.mill.value,side===1);
        assert.equal(streams.geometry.drawRange.count,streams.geometry.index.count/(side?2:1));
        assert.equal(dry.parent,basin,'clearWorld must still see the hidden buffers');
        const complete=new THREE.Group();
        Spring.build(THREE,complete,pool,streams,{works:[2,7,side],found:15});
        assert.equal(complete.children.length,0,'no old well geometry on later arrivals');
    }
});

test('the eighth work sets a single ticket on the lip, clear of the water and Pip’s wings',()=>{
    const world=new THREE.Group(),basin=new THREE.Group();
    basin.position.set(18.56,0,20.48);world.add(basin);
    const before=Districts.preview(3,'11010','01'),after=Districts.preview(3,'11010','010');
    const pool={material:{uniforms:{mill:{}}}},jets={geometry:new THREE.PlaneGeometry(1,1,2,2)};
    const spring=Spring.build(THREE,basin,pool,jets,before);
    const name='The last ticket';
    assert.equal(basin.getObjectByName(name),undefined);
    spring.setWorks(after.works,after);
    const card=basin.getObjectByName(name);
    spring.setWorks(after.works,after);
    assert.deepEqual(basin.children,[card]);
    assert.ok(card.userData.noBatch&&card.geometry.index.count<1500);
    assert.ok(pool.visible&&pool.material.uniforms.mill.value);
    const bird=Critters.create(THREE,world),pip=world.getObjectByName('Pip');
    world.updateMatrixWorld(true);
    const v=new THREE.Vector3(),pos=card.geometry.attributes.position;
    let foot=false,gap=Infinity;
    for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i).applyMatrix4(card.matrix);
        const radius=Math.hypot(v.x,v.z);
        assert.ok(radius>.94&&radius<1.19);
        if(v.y<.86&&radius>.97&&radius<1.11)foot=true;
    }
    assert.ok(foot,'the bottom edge seats in the rim');
    const eye=new THREE.Vector3(20,1.6,23.23);
    const ray=new THREE.Raycaster(eye,card.getWorldPosition(v).sub(eye).normalize());
    assert.equal(ray.intersectObject(card)[0]?.object,card);
    card.geometry.computeBoundingBox();
    const local=new THREE.Matrix4().copy(card.matrixWorld).invert(),m=new THREE.Matrix4();
    const check=part=>{
        if(!part.isMesh)return;
        m.multiplyMatrices(local,part.matrixWorld);
        const positions=part.geometry.attributes.position;
        for(let i=0;i<positions.count;i++){
            v.fromBufferAttribute(positions,i).applyMatrix4(m);
            gap=Math.min(gap,card.geometry.boundingBox.distanceToPoint(v));
        }
    };
    for(let i=0;i<100;i++){
        const yaw=i*Math.PI/50,viewer={x:19.33+1.94*Math.sin(yaw),z:21.2+1.94*Math.cos(yaw)};
        if(Math.hypot(viewer.x-18.56,viewer.z-20.48)<1.56)continue;
        bird.update(3,viewer,false,true);
        assert.ok(bird.interact(viewer));
        for(const dt of [.2,.116,1.22,.778]){
            bird.update(dt,viewer,dt===.2,true);
            pip.updateMatrixWorld(true);
            pip.traverse(check);
        }
    }
    assert.ok(gap>.025);
});

test('Kit follows the dry well, notices her neighbor on return and answers only from earshot',()=>{
    const gate=new THREE.Group();
    const town=Villagers.create(THREE,gate);
    const kit=town.people[0];
    const original=kit.group.rotation.y,attr=kit.head.geometry.attributes.position;
    const uploads=new Set();
    for(let frame=0;frame<60;frame++){
        town.update(.05,spawn,false);
        uploads.add(attr.version);
    }
    assert.ok(uploads.size>=4&&uploads.size<8,'blink, with no idle uploads');
    assert.ok(attr.updateRange.count<attr.array.length*.4);
    assert.ok(kit.group.rotation.y<original-1&&!kit.near);
    assert.ok(kit.head.rotation.x<.1);
    const load=Villagers.create(THREE,new THREE.Group(),1,[],true);
    const [guide,,keeper]=load.people;
    const coat=guide.torso.geometry;
    wait(load,54);
    assert.ok(!guide.near&&!keeper.near);
    assert.ok(guide.group.rotation.y>original+.12&&keeper.group.rotation.y>1.8);
    assert.match(guide.errand,/quilt.*cistern/);
    assert.match(keeper.errand,/miners.*wheel/);
    const approach={x:guide.x,z:guide.z+1.8};
    wait(load,32,approach);
    assert.ok(guide.near&&Math.abs(guide.group.rotation.y)<.02);
    const face=guide.head.geometry.attributes.position;
    const version=face.version;
    wait(load,100,approach);
    assert.equal(face.version,version,'an F portrait cannot be frozen mid-blink');
    load.setWorks([3]);
    assert.match(guide.errand,/quilt/);
    assert.ok(coat.drawRange.count>=coat.index.count);
    load.setWorks([3,0]);
    assert.equal(guide.errand,'');
    assert.ok(coat.drawRange.count<coat.index.count);
    wait(load,5,approach);
    assert.ok(face.version>version,'the relieved reaction reaches her face');
    assert.ok(face.array.every(Number.isFinite));
});

test('Kit unpacks at a public cistern, or later at the river ward or refuge on the mill route',()=>{
    const arrive=(depth,works,pending=false)=>Villagers.create(THREE,new THREE.Group(),depth,works,pending);
    const packed=v=>{
        const coat=v.people[0].torso.geometry;
        return coat.drawRange.count>=coat.index.count;
    };
    assert.ok(packed(arrive(1,[])));
    assert.ok(!packed(arrive(1,[0])));
    const mill=arrive(1,[1]);
    assert.ok(packed(mill));
    const stages=Object.freeze([1,3,5,7]);
    const ward=arrive(5,stages);
    assert.ok(packed(ward));
    ward.setWorks([...stages,9]);
    assert.ok(!packed(ward));
    assert.ok(!packed(arrive(5,[9,1])),'the order of the two investments is immaterial');
    assert.ok(packed(arrive(14,[...stages,8])),'the archive has no beds');
    assert.ok(!packed(arrive(15,[...stages,8])));
    for(const late of [arrive(5,[9],true),arrive(15,[],true)]){
        assert.ok(!packed(late));
        assert.match(late.people[0].homeLine,/bed now.*cistern/);
        assert.doesNotMatch(late.people[0].homeLine,/quilt/);
    }
});

test('reduced motion holds the dry-well scene, including the pending conversation',()=>{
    const v=Villagers.create(THREE,new THREE.Group(),1,[],true);
    const [guide,,keeper]=v.people;
    wait(v,1,spawn,true);
    const attr=guide.head.geometry.attributes.position,version=attr.version;
    wait(v,310,spawn,true);
    assert.equal(attr.version,version);
    assert.equal(guide.group.rotation.y,guide.yaw);
    assert.equal(keeper.group.rotation.y,keeper.yaw);
    assert.equal(v.mapRevision,0);
    assert.match(guide.errand,/cistern/);
    assert.match(keeper.errand,/miners/);
});

test('the live first return puts the find in the well, both residents make a case, and H restores flow',t=>{
    const g=openGame({town:true,query:'?opening=1&moment=treasure#playtest'});
    t.after(()=>g.dom.window.close());
    const {api,window}=g,doc=window.document;
    api.start();
    press(g,'KeyF');
    assert.equal(api.state.combat.heritage.found,1);
    const [x,z]=api.state.maze.start;
    Object.assign(api.position,{x:3.2*x,z:3.2*z});
    press(g,'KeyF');
    assert.equal(api.state.depth,0);
    const basin=api.state.world.getObjectByName('Bellwick spring');
    const dry=basin.getObjectByName('Dry well · blue dust');
    assert.ok(dry.visible&&dry.getObjectByName('Brass pump'));
    const surfaces=basin.children.filter(p=>p.material?.isShaderMaterial);
    assert.equal(surfaces.length,2);
    assert.ok(surfaces.every(p=>!p.visible));
    for(const [resident,speech] of [['guide',/quilt.*cistern/],['keeper',/miners.*wheel/]]){
        const {x,z}=api.state.world.getObjectByName(resident).position;
        Object.assign(api.position,{x:x+.25,z:z+1.35});
        press(g,'KeyF');
        assert.equal(api.state.phase,'dialogue');
        assert.match(doc.getElementById('speech').textContent,speech);
        assert.match(doc.getElementById('advice').textContent,/H.*water/);
        assert.equal(doc.getElementById('talkAction').textContent,'Compare water projects');
        assert.equal(doc.getElementById('talkInn').hidden,resident!=='keeper');
        press(g,'KeyH');
        assert.equal(api.state.phase,'village');
        assert.match(doc.getElementById('findTitle').textContent,/well/i);
        press(g,'Escape');
        assert.equal(api.state.phase,'playing');
    }
    press(g,'KeyF');
    doc.getElementById('talkInn').click();
    assert.equal(api.state.phase,'shop');
    assert.equal(doc.getElementById('shopTitle').textContent,'Inn');
    press(g,'Escape');
    press(g,'KeyH');
    doc.querySelector('#findContent .findOptions button').click();
    doc.getElementById('commission').click();
    assert.ok(!dry.visible&&surfaces.every(p=>p.visible));
    assert.equal(surfaces[0].material.uniforms.mill.value,false);
    assert.equal(surfaces[1].geometry.drawRange.count,surfaces[1].geometry.index.count);
    assert.ok(api.state.world.getObjectByName('Public cistern'));
    assert.equal(window.localStorage.getItem('dungeon-progress-v1'),null);
    assert.deepEqual(g.errors,[]);
});

test('touch players can compare both appeals, visit the inn and return to normal conversations',t=>{
    const g=openGame({town:true,touch:true,query:'?homecoming=1&moment=well#playtest'});
    t.after(()=>g.dom.window.close());
    const {api,window}=g,el=id=>window.document.getElementById(id);
    api.start();
    for(const resident of ['guide','keeper']){
        const {x,z}=api.state.world.getObjectByName(resident).position;
        Object.assign(api.position,{x:x+.25,z:z+1.35});
        api.updateHud();
        el('travel').click();
        assert.equal(api.state.phase,'dialogue');
        assert.match(el('advice').textContent,/compare/i);
        assert.equal(el('talkInn').hidden,resident!=='keeper');
        el('talkAction').click();
        assert.equal(api.state.phase,'village');
        assert.equal(el('findContent').querySelectorAll('.findOptions button').length,2);
        el('closeVillage').click();
    }
    el('travel').click();
    el('talkInn').click();
    assert.equal(el('shopTitle').textContent,'Inn');
    el('closeShop').click();
    el('travel').click();
    el('talkAction').click();
    el('findContent').querySelectorAll('.findOptions button')[1].click();
    el('commission').click();
    const basin=api.state.world.getObjectByName('Bellwick spring');
    const [pool,jets]=basin.children.filter(p=>p.material?.isShaderMaterial);
    assert.ok(pool.visible&&jets.visible&&pool.material.uniforms.mill.value);
    assert.equal(jets.geometry.drawRange.count,jets.geometry.index.count/2);
    el('closeVillage').click();
    el('travel').click();
    assert.equal(el('talkAction').textContent,'Visit Inn');
    assert.equal(el('talkInn').hidden,true);
    assert.equal(window.localStorage.getItem('dungeon-progress-v1'),null);
    assert.deepEqual(g.errors,[]);
});
