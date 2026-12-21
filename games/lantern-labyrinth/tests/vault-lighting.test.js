'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {openGame,THREE}=require('./harness');
const VaultLighting=require('../vault-lighting');

test('only the three previews opt into a lighting change outside an embedded capture',()=>{
    for(const id of ['control','sheet','unknown','',null])assert.equal(VaultLighting.open(id),null);
    assert.deepEqual(VaultLighting.studies.map(p=>p.code),['L0','L1','L2','L3']);
    for(const p of VaultLighting.studies.slice(1))assert.equal(VaultLighting.open(p.id).sheet,false);
});

test('a playable preview shares one projected map and retires it on returning home',t=>{
    const saved={untouched:true};
    const game=openGame({query:'?opening=1&moment=bridge&lighting=ember#playtest',town:true,saved});
    t.after(()=>game.window.close());
    const {world,sunlight,maze}=game.api.state;
    const lamp=sunlight.parent.children.find(o=>o.isPointLight);
    assert.equal(lamp.color.getHex(),VaultLighting.studies[1].lamp);
    const maps=new Set();
    let walls=0,floors=0,owners=0,disposed=0;
    world.traverse(o=>{
        const texture=o.material?.lightMap;
        if(!texture)return;
        maps.add(texture);
        if(o.name==='Curved masonry')walls++;
        else floors++;
        if(o.userData.disposableTexture===texture)owners++;
        const {position,uv2}=o.geometry.attributes;
        assert.equal(uv2.count,position.count);
        assert.ok(uv2.array.every(Number.isFinite));
    });
    assert.ok(walls>0&&floors>0);
    assert.equal(maps.size,1);
    assert.equal(owners,1);
    const [texture]=maps;
    assert.equal(texture.image.data.length,256*256*4);
    texture.addEventListener('dispose',()=>disposed++);
    game.api.start();
    game.api.position.x=maze.start[0]*3.2;
    game.api.position.z=maze.start[1]*3.2;
    game.api.travel();
    assert.equal(game.api.state.depth,0);
    assert.equal(lamp.color.getHex(),0xffbe7d);
    assert.equal(disposed,1);
    assert.equal(game.window.localStorage.getItem('dungeon-progress-v1'),JSON.stringify(saved));
    assert.deepEqual(game.errors,[]);
});

test('one capture context is released before completion, even after a failed readback',async ()=>{
    const script=fs.readFileSync(require.resolve('../vault-lighting'),'utf8');
    for(const fail of [false,true]){
        const events=[];
        const parent={postMessage({vaultStudy:msg},origin,transfer){
            assert.equal(origin,'http://localhost');
            if(msg.id)assert.equal(transfer[0],msg.bitmap);
            events.push(msg.id||msg.error||'done');
        }};
        const frame={THREE,parent,location:{origin:'http://localhost'},
            async createImageBitmap(){if(fail)throw Error('No readback');return {}}};
        vm.runInNewContext(script,frame);
        const study=frame.VaultLighting.open('sheet');
        const renderer={getContext:()=>({isContextLost:()=>false}),info:{render:{}},
            dispose(){events.push('dispose')},forceContextLoss(){events.push('release')}};
        const scene={background:new THREE.Color(),fog:new THREE.Fog(0)};
        study.lights({renderer,scene,hemisphere:new THREE.HemisphereLight(),
            sunlight:new THREE.DirectionalLight(),light:new THREE.PointLight()});
        study.surfaces({world:new THREE.Group(),depth:1});
        await study.capture(()=>events.push('draw'));
        const frames=fail?['draw','No readback']:['control','ember','tide','orchid'].flatMap(id=>['draw',id]);
        assert.deepEqual(events,[...frames,'dispose','release','done']);
    }
});
