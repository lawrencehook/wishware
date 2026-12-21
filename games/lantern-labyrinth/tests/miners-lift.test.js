const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../../../libs/three-0.128.0/three.min.js');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const {Run}=require('../combat');
const Lift=require('../miners-lift');

function floor(depth,trial=0){
    return new Run(Floor.create(Pilot.seed(depth,trial),depth),depth);
}
function build(run,motion=false){
    const world=new T.Group();
    const lift=Lift.build(T,world,run,!motion);
    world.updateMatrixWorld();
    return {lift,rig:world.children[0]};
}

test('freight fittings are confined to the three intended expedition layouts',()=>{
    for(const [depth,id,concept,warehouse] of [
        [0,'layout-24',true,false],[1,'layout-24',true,true],[1,'layout-24',false,false],
        [2,'layout-24',true,false],[3,'layout-02',true,false],[4,'layout-01',true,false]
    ]){
        const world=new T.Group();
        assert.equal(Lift.build(T,world,{depth,maze:{layoutId:id,concept,warehouse}}),null);
        assert.equal(world.children.length,0);
    }
});

test('a lamp faces each side chest, leaves the combat lane free and costs three draws at most',()=>{
    for(const depth of [1,2,3]){
        const run=floor(depth),{lift,rig}=build(run),p=rig.position;
        const q=lift.view;
        assert.ok(run.canStand(p.x,p.z,3.1),'continuous floor includes the full interaction circle');
        assert.ok(run.canStand(q.x,q.z,.32)&&run.clearLine(q,p));
        assert.ok(Math.min(...run.entryRoute.map(([x,z])=>Math.hypot(p.x-x*3.2,p.z-z*3.2)))>30);
        const chest=run.chests.find(c=>Math.hypot(c.x-p.x,c.z-p.z)<24&&run.clearLine(c,p));
        assert.ok(chest);
        const line=Math.atan2(chest.x-p.x,chest.z-p.z);
        assert.ok(Math.cos(line-q.angle)>.9999);
        assert.equal(rig.children.length,3);
        let triangles=0;
        for(const mesh of rig.children){
            assert.ok(mesh.isMesh&&!mesh.castShadow&&!mesh.receiveShadow&&!mesh.material.map);
            const {index,attributes:{position,color}}=mesh.geometry;
            assert.equal(position.count,color.count);
            assert.ok(index.array.every(i=>i<position.count));
            assert.ok(color.array.every(Number.isFinite));
            triangles+=index.count/3;
            const v=new T.Vector3();
            for(let i=0;i<position.count;i++){
                mesh.localToWorld(v.fromBufferAttribute(position,i));
                if(!mesh.material.transparent)assert.ok(v.y<.046||v.y>2.4);
                assert.ok(run.canStand(v.x,v.z,.1),'no tracks, braces or spill across the wall');
            }
        }
        assert.ok(triangles<3000);
        const away={x:run.maze.start[0]*3.2,z:run.maze.start[1]*3.2};
        lift.update(away);
        assert.equal(rig.visible,false);
        assert.equal(lift.prompt(away),'');
        assert.equal(lift.use(away),null);
        lift.update(q);
        assert.equal(rig.visible,true);
    }
});

test('a plate remembers the delivery address on first reading only for that cached floor',()=>{
    for(const [works,address] of [[[],'well'],[[0],'cistern'],[[1],'mill wheel']]){
        const run=floor(2);
        run.heritage={works,credit:1,pack:'thread'};
        const {lift}=build(run);
        assert.equal(lift.journal(),'');
        const first=lift.use(lift.view);
        assert.equal(first.ride,false);
        assert.ok(first.text.includes(address));
        run.heritage.works=works.includes(0)?[1]:[0];
        const second=build(run).lift;
        assert.equal(second.journal(),lift.journal());
        assert.ok(second.journal().includes(first.text));
        assert.equal(second.use(second.view).ride,true);
        assert.equal(run.heritage.pack,'thread');
        assert.equal(run.heritage.credit,1);
        assert.equal(build(floor(2)).lift.journal(),'');
    }
});

test('no escape through a lift during an attack, threat, windup or search',()=>{
    const run=floor(1),{lift}=build(run),p=lift.view;
    const enemy=run.enemies[0],before=run.enemies;
    const blocked=()=>{
        assert.doesNotMatch(lift.prompt(p),/^F/);
        assert.equal(lift.use(p).ride,false);
    };
    for(const [field,value] of [['fire',{}],['arrows',[{}]],['hitGraceUntil',1],
        ['cooldown',.1],['drawYaw',0],['actionWait',.2]]){
        const saved=run[field];
        run[field]=value;
        blocked();
        run[field]=saved;
    }
    assert.equal(lift.journal(),'');
    assert.equal(lift.use(p).ride,false);
    for(const change of [{alert:1},{search:{}},{chargePhase:'windup'},{tell:{}},
        {markClock:.1},{signal:.3},{beat:1},{x:p.x+1,z:p.z}]){
        run.enemies=[{...enemy,...change}];
        blocked();
    }
    run.enemies=before;
    assert.equal(lift.use(p).ride,true);
    run.health=0;
    assert.equal(lift.prompt(p),'');
    assert.equal(lift.use(p),null);
});

test('operating the hoist turns its drum once, or snaps to the same state for reduced motion',()=>{
    const run=floor(3),{lift,rig}=build(run,true),drum=rig.getObjectByName('Lift signal');
    lift.use(lift.view);
    assert.equal(drum.rotation.z,0);
    run.time=.375;
    lift.update(lift.view);
    const turning=drum.rotation.z;
    run.time=1;
    lift.update(lift.view);
    assert.ok(turning>0&&turning<drum.rotation.z);
    const fresh=floor(3),still=build(fresh);
    still.lift.use(still.lift.view);
    assert.equal(still.rig.getObjectByName('Lift signal').rotation.z,drum.rotation.z);
    const tint=still.rig.getObjectByName('Lift signal').material.color;
    assert.ok(tint.equals(drum.material.color));
    still.lift.update(still.lift.view);
    const light=still.rig.getObjectByName('Lift lamplight').material;
    const opacity=light.opacity;
    fresh.time=5;
    still.lift.update(still.lift.view);
    assert.equal(light.opacity,opacity);
});
