'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../../../libs/three-0.128.0/three.min.js');
const {Run}=require('../combat'),Doors=require('../vault-doors'),Pilot=require('../dungeon-pilot'),Floor=require('../campaign-floor');
const floor=i=>new Run(Floor.create(Pilot.seed(8,i),8),8);

test('only an actual litter leaves prints. Wax stays on its frame or the floor in the existing mesh',()=>{
    let marked=0;
    for(let i=0;i<100;i++){
        const {maze:m,enemies}=floor(i),lead=enemies.find(e=>e.litter?.side===0);
        const original=JSON.stringify(m.doors),pups=enemies.filter(e=>e.litter);
        const plain=Doors.windows(T,m.doors,8,!!m.grid.doorBounds);
        // Even after a chase the stain belongs to the original doorway.
        for(const e of pups){e.x+=18;e.z-=7;e.heading+=1}
        const fan=Doors.windows(T,m.doors,8,!!m.grid.doorBounds,pups.slice(i%pups.length));
        assert.equal(JSON.stringify(m.doors),original);
        assert.ok(fan.isMesh&&!fan.children.length&&!Array.isArray(fan.material));
        const start=plain.geometry.attributes.position.count,pos=fan.geometry.attributes.position;
        if(lead){
            const gate=m.doors.find(d=>Math.hypot(d.x*3.2-lead.litter.x,d.z*3.2-lead.litter.z)<3);
            assert.ok(gate);
            const sign=Math.sign(gate.axis==='x'?gate.x*3.2-lead.litter.x:gate.z*3.2-lead.litter.z);
            let collar=0,prints=0;
            for(let k=start;k<pos.count;k++){
                const x=pos.getX(k)-gate.x*3.2,z=pos.getZ(k)-gate.z*3.2,y=pos.getY(k);
                const offset=Math.abs(gate.axis==='x'?z:x),distance=sign*(gate.axis==='x'?x:z);
                if(y<.04){
                    assert.ok(y>.012&&offset<1.18&&distance>.09&&distance<1.36);
                    prints++;
                }else{
                    assert.ok(offset>1.32&&offset<1.6&&y>1&&y<2&&distance>.25&&distance<.36);
                    collar++;
                }
            }
            assert.ok(collar&&prints);
            assert.ok(fan.geometry.index.count-plain.geometry.index.count<=1500);
            marked++;
        }else assert.equal(pos.count,start);
        for(const mesh of [plain,fan]){mesh.geometry.dispose();mesh.material.dispose()}
    }
    assert.ok(marked>=90);
});

test('an unrelated floor never inherits a litter marker even with a reused roster',()=>{
    const {maze:m,enemies}=floor(65);
    const bare=Doors.windows(T,m.doors,14,false),fan=Doors.windows(T,m.doors,14,false,enemies);
    assert.deepEqual(fan.geometry.attributes.position.array,bare.geometry.attributes.position.array);
});

test('only the den pull carries paw marks and they stay against the oak as the door opens',()=>{
    const r=floor(65),world=new T.Group(),timber=new T.MeshStandardMaterial();
    const lead=r.enemies.find(e=>e.litter?.side===0);
    const target=r.maze.doors.find(d=>Math.hypot(d.x*3.2-lead.litter.x,d.z*3.2-lead.litter.z)<3);
    const sign=Math.sign(target.axis==='x'?target.x*3.2-lead.litter.x:target.z*3.2-lead.litter.z);
    const doc=global.document;
    let kit;
    try{
        global.document={createElement:()=>({getContext:()=>null})};
        kit=Doors.build(T,world,r.maze,8,timber,timber,false,r.enemies);
    }finally{if(doc===undefined)delete global.document;else global.document=doc}
    const fan=world.getObjectByName('Gallery fanlights');
    for(const door of r.maze.doors){
        const hinge=new T.Group(),leaf=new T.Mesh(new T.BoxGeometry(2.64,3.25,.17),timber);
        hinge.add(leaf);
        leaf.position.set(1.32,1.625,0);
        kit.mount(leaf,hinge,door);
        const mark=hinge.getObjectByName('Waxy paw prints');
        if(door!==target){assert.ok(!mark);continue}
        assert.equal(mark.parent,hinge);
        assert.equal(mark.material,fan.material);
        assert.deepEqual(leaf.children,[]);
        const point=new T.Vector3(),pos=mark.geometry.attributes.position;
        for(const angle of [0,-Math.PI/4,-Math.PI/2]){
            hinge.rotation.y=angle;
            hinge.updateMatrixWorld(true);
            for(let i=0;i<pos.count;i++){
                point.fromBufferAttribute(pos,i);
                leaf.worldToLocal(mark.localToWorld(point));
                assert.ok(Math.abs(point.x)<1.32&&Math.abs(point.y)<1.625);
                assert.ok(sign*point.z>.085&&sign*point.z<.095);
            }
        }
    }
});

test('a hidden call can mean a search. Seeing the pack gives a low aim cue and a playable fan shot',async t=>{
    const {openGame,press}=require('./harness');
    const g=openGame({town:true,query:'?approach=den#playtest'});
    const {api,window:w}=g,el=id=>w.document.getElementById(id);
    t.after(()=>w.close());
    const timeout=Date.now()+90000;
    while(!g.errors.length&&el('play').disabled&&Date.now()<timeout)await new Promise(r=>setTimeout(r,10));
    assert.deepEqual(g.errors,[]);
    assert.match(el('menuCopy').textContent,/Aim low/);
    el('play').click();
    const r=api.state.combat,pups=r.enemies.filter(e=>e.litter);
    assert.ok(pups.every(e=>!r.clearLine(api.position,e)));
    assert.ok(api.state.world.getObjectByName('Waxy paw prints'));
    r.events.push({type:'pack',id:pups[0].id,count:2});
    api.syncCombat();api.updateHud();
    assert.match(el('favorAlert').textContent,/searching/);
    let now=w.performance.now();
    const frames=n=>{for(let i=0;i<n;i++)g.tick(now+=1000/30)};
    press(g,'KeyW');frames(2);press(g,'KeyW','keyup');
    press(g,'KeyF');frames(5);
    assert.match(el('favorAlert').textContent,/Mice closing · Aim low/);
    assert.ok(pups.some(e=>e.alert>0&&r.clearLine(api.position,e)));
    press(g,'KeyK');frames(6);press(g,'KeyK','keyup');
    press(g,'KeyX');press(g,'KeyJ');frames(10);press(g,'KeyJ','keyup');frames(10);
    assert.ok(pups.filter(e=>e.health<e.maxHealth).length>=2);
    assert.equal(w.localStorage.length,0);
    assert.deepEqual(g.errors,[]);
});
