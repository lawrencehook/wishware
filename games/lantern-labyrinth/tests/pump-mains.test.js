const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame,THREE:T}=require('./harness');
const Mains=require('../pump-mains');
const Stations=require('../pump-stations');
const Ledger=require('../village-ledger');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const {Run}=require('../combat');

// Project back to the exact segments used for both paint and arrow impacts.
function clearance(point,segments){
    let min=Infinity;
    for(const a of segments){
        const x=point.x-a.x,z=point.z-a.z;
        const t=Math.max(0,Math.min(a.length,x*a.dx+z*a.dz));
        const dx=x-a.dx*t,dz=z-a.dz*t,d=dx*dx+dz*dz;
        if(d<Math.abs(min))min=Math.sign(a.dx*dz-a.dz*dx)*d;
    }
    return Math.sign(min)*Math.sqrt(Math.abs(min));
}

function checkRelief(chest,main,works,walls){
    const group=new T.Group(),parent=new T.Group();
    const deck=Stations.build(T,group,chest,works);
    const both=Stations.build(T,parent,chest,works,main);
    assert.equal(parent.children.length,1);
    assert.equal(both.children.length,0);
    assert.ok(both.userData.noBatch&&!both.castShadow&&!both.material.transparent);
    const p=both.geometry.attributes.position,f=both.geometry.index.array;
    const start=deck.geometry.attributes.position.count;
    assert.ok(f.length>deck.geometry.index.count&&f.length-deck.geometry.index.count<550*3);
    assert.equal(both.geometry.groups.length,0);
    assert.equal(p.count,both.geometry.attributes.color.count);
    assert.ok(p.array.every(Number.isFinite));
    const w=new T.Vector3(),x=w.clone(),y=w.clone(),z=w.clone();
    const origin=new T.Vector3(chest.x,0,chest.z);
    const fits=v=>{
        const d=clearance(v.add(origin),walls);
        assert.ok(d>.006&&d<.185,'depth against masonry '+d);
        assert.ok(v.y>0&&v.y<=6);
    };
    for(let i=start;i<p.count;i++)fits(w.fromBufferAttribute(p,i));
    for(let i=deck.geometry.index.count;i<f.length;i+=3){
        x.fromBufferAttribute(p,f[i]);
        y.fromBufferAttribute(p,f[i+1]);
        z.fromBufferAttribute(p,f[i+2]);
        fits(w.copy(x).add(y).add(z).multiplyScalar(1/3));
        assert.ok(y.sub(x).cross(z.sub(x)).lengthSq()>1e-12,'no collapsed triangles');
    }
    for(const m of [deck,both]){
        m.geometry.dispose();
        m.material.dispose();
    }
}

test('all three corner fittings follow the actual waterworks walls and clear the fixtures on 100 F1 seeds',()=>{
    const game=openGame({query:'?opening=1&moment=main-mine#playtest'});
    try{
        const {world,combat,walls}=game.api.state;
        const first=world.children.findIndex(o=>o.children.some(c=>c.name==='Bellwick coffer'));
        assert.ok(first>0);
        const anchors={children:world.children.slice(0,first)};
        const mounted=anchors.children.filter(o=>o.isGroup);
        const segments=walls.flatMap(w=>(w.userData.arcs||[]).map(a=>a.path[a.i]));
        const tested=new Set();
        // Twin Moons keeps its contour and shuffles the room occupations.
        for(let i=0;i<100;i++){
            const run=new Run(Floor.create(Pilot.seed(1,i),1),1);
            assert.equal(run.maze.layoutId,combat.maze.layoutId);
            const plans=Mains.plan(run,walls,anchors);
            assert.equal(plans.size,3);
            for(const [chest,p] of plans){
                const view=Mains.view(run,plans,'main-'+chest.room.kind);
                assert.ok(view&&run.canStand(view.x,view.z,.35));
                assert.equal(run.maze.roomGrid[Math.round(view.z/3.2)][Math.round(view.x/3.2)],chest.room);
                assert.ok(run.clearLine(view,{x:p.x+p.nx*.17,z:p.z+p.nz*.17}));
                assert.ok(run.enemies.every(e=>Math.hypot(view.x-e.x,view.z-e.z)>e.notice));
                for(const k of p.knots){
                    assert.ok(!run.canStand(k.x,k.z,.22));
                    assert.ok(mounted.every(o=>Math.hypot(o.position.x-k.x,o.position.z-k.z)>2));
                }
                const type=chest.room.cx+' '+chest.room.cz+' '+chest.room.kind;
                if(tested.has(type))continue;
                tested.add(type);
                for(const state of [Ledger.preview(1),Ledger.preview(1,'0')])
                    checkRelief(chest,p,state,segments);
            }
        }
        assert.equal(tested.size,18);
        assert.equal(Mains.plan({depth:2},walls,anchors),undefined);
        assert.equal(Mains.plan(combat,[],anchors).size,0);
        assert.equal(Mains.view(combat,null,'main-mine'),undefined);
    }finally{game.window.close()}
});

test('dry and restored cistern reviews use the same legal view of the working valve',()=>{
    let initial;
    for(const restored of [false,true]){
        const game=openGame({query:'?opening=1&moment=main-cistern'+(restored?'&restored=1':'')+'#playtest'});
        try{
            const {api}=game;
            api.start();
            const {world,walls,camera,combat}=api.state;
            const station=world.getObjectByName('Sluice dial');
            assert.ok(station&&!walls.includes(station));
            assert.equal(combat.heritage.works.length,restored?1:0);
            const ray=new T.Raycaster(camera.position,camera.getWorldDirection(new T.Vector3()));
            const hit=ray.intersectObject(station)[0],wall=ray.intersectObjects(walls)[0];
            assert.ok(hit&&wall&&hit.distance<wall.distance&&wall.distance-hit.distance<.2);
            const view={x:api.position.x,z:api.position.z};
            const count=station.geometry.index.count;
            if(restored){
                assert.deepEqual(view,initial.view);
                assert.ok(count>initial.count,'water reaches the grate');
            }else initial={view,count};
            assert.deepEqual(game.errors,[]);
        }finally{game.window.close()}
    }
});
