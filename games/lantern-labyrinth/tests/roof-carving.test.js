const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame,THREE}=require('./harness');
const Roof=require('../roof-carving');
const Ledger=require('../village-ledger');

test('the twelve founding lights survive every council and each work lights eleven different homes',()=>{
    const fresh=Roof.record();
    assert.equal(fresh.count,12);
    assert.equal(fresh.lights.length,100);
    for(let bits=0;bits<256;bits++){
        let town=Ledger.preview(5);
        for(let i=0;i<8;i++){
            const side=bits>>i&1;
            if(i>=5)town={...town,pages:town.pages|3<<(i-5)*5};
            const before=Roof.record(town);
            town=Ledger.build(town,i,side);
            const after=Roof.record(town);
            assert.equal(after.count,12+11*(i+1));
            assert.equal(after.water,bits&1);
            after.lights.forEach((v,j)=>{
                if(before.lights[j]!==-1)assert.equal(v,before.lights[j]);
                else if(v!==-1)assert.equal(v,side);
            });
        }
    }
    const reverse={works:[9,2]};
    assert.equal(Roof.record(reverse).count,34);
    assert.equal(Roof.record(reverse).water,-1);
});

test('the relief sits inside the wall margin from side to side, including bends, and retires with its floor',t=>{
    const saved={version:1,coins:713,highestDepth:9};
    const g=openGame({query:'?opening=1&trial=2&moment=mural#playtest',town:true,saved});
    t.after(()=>g.window.close());
    const {world,walls,maze,camera}=g.api.state;
    const obj=world.getObjectByName('The hundred roofs');
    assert.deepEqual(g.errors,[]);
    assert.ok(obj&&obj.isMesh&&!obj.castShadow&&!obj.material.transparent);
    assert.equal(obj.userData.lights,12);
    assert.equal(obj.material.map,obj.userData.disposableTexture);
    assert.equal(obj.geometry.groups.length,0);
    const buffer=obj.geometry.attributes,verts=buffer.position;
    assert.ok(verts.count<850&&obj.geometry.index.count<1250);
    assert.equal(buffer.uv.count,verts.count);
    assert.ok(buffer.uv.array.every(n=>n>=0&&n<=1));
    const segments=walls.flatMap(o=>(o.userData.arcs||[]).map(a=>a.path[a.i]));
    assert.ok(segments.length>0);
    function check({x,y,z}){
        let d=Infinity;
        for(const a of segments){
            const dx=x-a.x,dz=z-a.z;
            const s=Math.max(0,Math.min(a.length,dx*a.dx+dz*a.dz));
            const b=(dx-a.dx*s)**2+(dz-a.dz*s)**2;
            if(b<Math.abs(d))d=b*Math.sign(a.dx*dz-a.dz*dx);
        }
        assert.ok(d>.004**2&&d<.19**2&&y>.01&&y<6,'mount distance '+Math.sign(d)*Math.sqrt(Math.abs(d)));
    }
    const a=new THREE.Vector3(),b=a.clone(),c=a.clone(),p=a.clone();
    const index=obj.geometry.index.array;
    for(let i=0;i<verts.count;i++)check(p.fromBufferAttribute(verts,i));
    for(let i=0;i<index.length;i+=3){
        a.fromBufferAttribute(verts,index[i]);
        b.fromBufferAttribute(verts,index[i+1]);
        c.fromBufferAttribute(verts,index[i+2]);
        check(p.copy(a).add(b).add(c).divideScalar(3));
        assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-12);
    }
    assert.equal(g.api.position.x,maze.start[0]*3.2);
    assert.equal(g.api.position.z,maze.start[1]*3.2);
    camera.updateMatrixWorld();
    obj.geometry.computeBoundingSphere();
    assert.ok(Math.abs(obj.geometry.boundingSphere.center.clone().project(camera).x)<.24);
    let disposals=0;
    obj.userData.disposableTexture.addEventListener('dispose',()=>disposals++);
    g.api.start();g.api.travel();
    assert.equal(g.api.state.depth,0);
    assert.equal(disposals,1);
    assert.deepEqual(g.errors,[]);
    assert.deepEqual(JSON.parse(g.window.localStorage.getItem('dungeon-progress-v1')),saved);
});

test('the two lighting previews compare identical framing and leave the campaign untouched',t=>{
    for(const [args,count] of [['',12],['&restored=1',23],['&restored=all',100],['&lining=plain',0],['&lining=patina',0]]){
        const g=openGame({query:'?opening=1&moment=mural'+args+'#playtest',town:true,lowGraphics:true});
        const obj=g.api.state.world.getObjectByName('The hundred roofs');
        assert.deepEqual(g.errors,[]);
        assert.equal(obj?.userData.lights||0,count);
        assert.equal(g.window.localStorage.getItem('dungeon-progress-v1'),null);
        g.window.close();
    }
    const g=openGame({query:'?opening=2&moment=mural&restored=all#playtest',town:true});
    t.after(()=>g.window.close());
    assert.equal(g.api.state.world.getObjectByName('The hundred roofs'),undefined);
    assert.equal(g.api.state.combat.heritage.works.length,0);
});

for(const touch of [false,true])test('the brass seal can mark the way to the pump and back from the same carving, touch '+touch,t=>{
    const g=openGame({query:'?opening=1&trial=2#playtest',touch,town:true});
    t.after(()=>g.window.close());
    const {api,window:w}=g,$=id=>w.document.getElementById(id);
    api.start();
    const {combat,maze}=api.state;
    api.position.x=5.06*3.2+2;api.position.z=38.94*3.2;
    api.setHeading(-Math.PI/2);api.updateHud();
    assert.doesNotMatch($('travel').textContent,/pipe/);
    api.setHeading(Math.PI/2);api.updateHud();
    assert.match($('travel').textContent,/Trace the pipe to the pump/);
    $('travel').click();
    assert.ok(maze.readRoofs);
    assert.equal(api.state.depth,1);
    assert.equal(combat.heritage.found,0);
    assert.match($('step').textContent,/rose trail/);
    assert.equal($('chestTrail').getAttribute('aria-pressed'),'true');
    assert.match($('revelation').textContent,/12 of 100 windows/);
    combat.heritage=Ledger.discover(combat.heritage,0,{type:'treasure'});
    api.updateHud();assert.match($('travel').textContent,/Trace the pipe home/);
    $('travel').click();
    assert.match($('step').textContent,/teal trail/);
    assert.equal($('homeTrail').getAttribute('aria-pressed'),'true');
    assert.equal(api.state.depth,1);
    assert.deepEqual(g.errors,[]);
});
