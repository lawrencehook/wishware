'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,THREE}=require('./harness');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const Vault=require('../vault-craft');

test('the first five galleries put both feet in the existing wall on 100 layouts apiece',()=>{
    for(const depth of [1,2,3,4,5])for(let trial=0;trial<100;trial++){
        const map=Floor.create(Pilot.seed(depth,trial),depth);
        const run=new Run(map,depth);
        const spans=Vault.plan(map);
        const v=Vault.view(map,run);
        assert.ok(spans.length>0&&spans.length<=22);
        assert.ok(v&&run.canStand(v.x,v.z,.4)&&Number.isFinite(v.angle));
        for(const r of spans){
            assert.ok(run.canStand(r.x,r.z,.4));
            for(const side of [-1,1])for(const along of [-.43,0,.43]){
                const across=side*(.5*r.width-.12)+along*(side<0?r.left:r.right);
                const x=r.x+(r.axis?along:across),z=r.z+(r.axis?across:along);
                assert.equal(run.canStand(x,z,.27),false,'trim must lie inside the collision margin');
            }
        }
    }
});

test('the camera selects arches within the fog in one mesh and an unchanged view skips index uploads',()=>{
    const world=new THREE.Group(),map=Floor.create(Pilot.seed(1,0),1);
    const g=Vault.install(THREE,world,map,1);
    assert.equal(world.children.length,1);
    assert.equal(g.castShadow,false);
    assert.equal(g.userData.spans,Vault.plan(map).length);
    const geo=g.geometry,index=geo.index,original=index.array.slice();
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
    assert.equal(index.usage,THREE.DynamicDrawUsage);
    const visible={intersectsSphere(){return true}},c=new THREE.Vector3();
    g.userData.select(visible,c,1);
    assert.equal(geo.drawRange.count,0);
    c.copy(Vault.plan(map)[3]);c.y=3;
    g.userData.select(visible,c,1);
    assert.ok(geo.drawRange.count>0&&geo.drawRange.count<index.count);
    const version=index.version;
    assert.equal(index.updateRange.count,geo.drawRange.count);
    assert.notEqual(index.array[0],original[0]);
    g.userData.select(visible,c,1);
    assert.equal(index.version,version);
    g.userData.select({intersectsSphere(){return false}},c,300);
    assert.equal(geo.drawRange.count,0);
    g.userData.select(visible,c,300);
    assert.deepEqual(index.array,original);
    assert.equal(geo.drawRange.count,index.count);
    for(const d of [0,6,16])assert.equal(Vault.install(THREE,world,map,d),undefined);
    assert.equal(Vault.install(THREE,world,{grid:[]},1),undefined);
});

test('the same RGB maps regain their unpainted pixels and reuse the finish on return',()=>{
    const textures=Array.from({length:4},()=>new THREE.DataTexture(
        new Uint8Array(256*256*3).fill(105),256,256,THREE.RGBFormat));
    const original=textures.map(t=>t.image.data);
    const show=d=>Vault.surfaces(textures.slice(0,3),textures[3],d);
    show(1);
    const first=textures.map(t=>t.image.data);
    const version=textures[0].version;
    show(1);
    assert.equal(version,textures[0].version);
    for(const depth of [2,3,4,5]){
        show(depth);
        textures.forEach((t,i)=>assert.notDeepEqual(first[i],t.image.data));
    }
    const deep=textures.map(t=>t.image.data);
    for(const depth of [10,15,30,10000]){
        show(depth);
        textures.forEach((t,i)=>assert.equal(t.image.data,deep[i]));
    }
    for(const depth of [0,-4,NaN,.5]){
        show(depth);
        textures.forEach((t,i)=>{
            assert.equal(t.image.data,original[i]);
            assert.ok(original[i].every(c=>c===105));
        });
        show(1);
        textures.forEach((t,i)=>assert.equal(t.image.data,first[i]));
    }
});

test('the playable study starts on the gallery path and the optional controls isolate the earlier finishes',t=>{
    for(const style of ['plain','patina','waterworks']){
        const g=openGame({query:'?opening=2&moment=rib&lining='+style+'#playtest'});
        try{
            const {world,maze,combat}=g.api.state;
            const v=Vault.view(maze,combat);
            assert.ok(Math.hypot(g.api.position.x-v.x,g.api.position.z-v.z)<.001);
            assert.equal(!!world.getObjectByName('Waterworks ribs'),style==='waterworks');
            assert.deepEqual(g.errors,[]);
        }finally{g.window.close()}
    }
});

test('crossbeams stop at real stone, skip solid slices and keep their hangers on the ceiling',()=>{
    const frame=[[1,1],[9,1],[9,9],[1,9]],pillar=[[6,2],[7,2],[7,5],[6,5]];
    const map={grid:{contours:[frame,pillar]}},room={cx:5,cz:3};
    const across=Vault.beamSpan(map,room,false,0);
    const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' and '+b);
    near(across.right,3.28); // first edge, not the far side of the pillar
    near(across.left,-11.2);
    near(across.middle+across.length/2,across.right);
    near(Vault.beamSpan(map,room,true,0).left,-6.48);
    assert.equal(Vault.beamSpan(map,room,true,4.8),null);
    assert.equal(Vault.beamSpan(map,room,false,-8),null);
    const {grid}=map;
    grid.contours=[frame];
    near(Vault.beamSpan(map,room,false,0).length,22.4);
    const block={grid:Array.from({length:8},()=>Array(8).fill(0))};
    block.grid[3][3]=block.grid[3][6]=1;
    const piece=Vault.beamSpan(block,room,false,0);
    near(piece.left,-4.88);near(piece.right,1.68);
    const actual=Floor.create(Pilot.seed(4,0),4);
    const mine=actual.rooms.find(r=>r.kind==='mine');
    const bell=Vault.beamSpan(actual,mine,false,-3.2);
    assert.ok(bell.right>2.6&&bell.left<0,'the broken foundry bell can hang from the southern beam');
});
