const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press,THREE:T}=require('./harness');
const Stations=require('../pump-stations');
const Ledger=require('../village-ledger');
const Floor=require('../campaign-floor');
const Pilot=require('../dungeon-pilot');
const {Run}=require('../combat');

const sites={mine:'Pit drain',gallery:'Ore grate',chapel:'Chapel basin',
    barracks:'Miners’ basin',cistern:'Sluice dial',foundry:'Cooling jacket'};

test('the painted relief stays below the guide and outside the coffer footprint',()=>{
    for(const [kind,name] of Object.entries(sites)){
        const group=new T.Group();
        const part=Stations.build(T,group,{room:{kind}});
        assert.equal(part.name,name);
        assert.equal(group.children.length,1);
        assert.equal(part.children.length,0);
        assert.ok(part.isMesh&&part.userData.noBatch&&!part.matrixAutoUpdate);
        assert.ok(!part.castShadow&&!part.material.transparent&&!part.material.map);
        assert.ok(part.material.fog&&part.material.vertexColors);
        const g=part.geometry,{position,color}=g.attributes,idx=g.index.array;
        assert.equal(position.count,color.count);
        assert.equal(g.groups.length,0);
        assert.ok(idx.length/3<1000&&idx.every(i=>i<position.count));
        assert.ok(position.array.every(Number.isFinite)&&color.array.every(Number.isFinite));
        const a=new T.Vector3(),b=a.clone(),c=a.clone();
        for(let i=0;i<idx.length;i+=3){
            a.fromBufferAttribute(position,idx[i]);
            b.fromBufferAttribute(position,idx[i+1]);
            c.fromBufferAttribute(position,idx[i+2]);
            const points=[a,b,c];
            assert.ok(points.every(p=>p.y>.01&&p.y<.042));
            assert.ok(points.every(p=>Math.hypot(p.x,p.z)<1.61));
            assert.ok(points.every(p=>p.x<-.6)||points.every(p=>p.x>.6)||
                points.every(p=>p.z<-.45)||points.every(p=>p.z>.45),'reserve the lid and feet');
            assert.ok(b.sub(a).cross(c.sub(a)).y>0,'visible from above');
        }
        g.dispose();
        part.material.dispose();
    }
});

test('both water routes fill the channels on a return trip, finding a pump alone does not',()=>{
    for(const kind of Object.keys(sites)){
        const chest={room:{kind}};
        function pigments(ledger){
            const m=Stations.build(T,new T.Group(),chest,ledger);
            const colors=Array.from(m.geometry.attributes.color.array);
            m.material.dispose();m.geometry.dispose();
            return colors;
        }
        const dry=pigments();
        assert.deepEqual(dry,pigments(Ledger.preview(1)));
        const cistern=pigments(Ledger.preview(1,'0'));
        assert.notDeepEqual(dry,cistern);
        assert.deepEqual(cistern,pigments(Ledger.preview(1,'1')));
    }
});

test('every station camera finds a legal clear approach and leaves all three chests untouched over 100 F1 seeds',()=>{
    const seen=new Set();
    for(let i=0;i<100;i++){
        const run=new Run(Floor.create(Pilot.seed(1,i),1),1);
        for(const chest of run.chests){
            const kind=chest.room.kind;
            seen.add(kind);
            const p=Stations.view(run,kind);
            assert.ok(run.canStand(p.x,p.z,.32)&&run.clearLine(p,chest));
            assert.ok(Math.hypot(p.x-chest.x,p.z-chest.z)<2.4);
            assert.ok(Math.cos(p.angle)>.8);
            assert.ok(Math.abs(p.angle-Math.atan2(p.x-chest.x,p.z-chest.z))<1e-6);
            assert.equal(chest.state,'closed');
            assert.equal(chest.guards.length,0);
        }
        assert.equal(Stations.view(run,'hall'),undefined);
        assert.equal(Stations.view(run,'constructor'),undefined);
    }
    assert.deepEqual(seen,new Set(Object.keys(sites)));
    assert.equal(Stations.view({depth:2},'chapel'),undefined);
});

for(const [kind,room] of [['mine','Deep Vein'],['chapel','Bell Chapel'],['cistern','Old Cistern']]){
    test(kind+' plays the actual claim or ambush, retaining the lift and release of the casting',()=>{
        const game=openGame({query:'?opening=1&moment='+kind+'#playtest'});
        try{
            const {api}=game;
            api.start();
            const {world,combat,walls}=api.state;
            const spot=Stations.view(combat,kind);
            assert.equal(api.position.x,spot.x);
            assert.equal(api.position.z,spot.z);
            const m=world.getObjectByName(sites[kind]);
            const chest=combat.chests.find(c=>c.room.kind===kind);
            assert.equal(chest.room.name,room);
            assert.equal(m.parent.position.x,chest.x);
            assert.equal(m.parent.position.z,chest.z);
            assert.ok(world.getObjectByName('Water lift')&&!walls.includes(m));
            const lid=m.parent.getObjectByName('Star seal');
            function checkView(){
                m.parent.updateMatrixWorld(true);
                const eye=api.state.camera.position;
                for(const dx of [-1.06,1.06]){
                    const mark=new T.Vector3(chest.x+dx,.03,chest.z);
                    const ray=new T.Raycaster(eye,mark.sub(eye).normalize());
                    assert.equal(ray.intersectObject(m.parent,true)[0]?.object,m);
                }
            }
            checkView();
            assert.equal(lid.rotation.x,0);
            press(game,'KeyF');
            checkView();
            if(chest.guarded){
                assert.equal(chest.state,'guarded');
                assert.equal(chest.guards.length,2);
                assert.equal(lid.rotation.x,0);
                assert.ok(!world.getObjectByName('Brass pump'));
            }else{
                assert.equal(chest.state,'open');
                assert.equal(lid.rotation.x,-1.4);
                assert.ok(world.getObjectByName('Brass pump'));
                assert.ok(world.getObjectByName('Water lift'));
            }
            let removed=0;
            m.material.addEventListener('dispose',()=>removed++);
            m.geometry.addEventListener('dispose',()=>removed++);
            api.newMaze();
            assert.equal(removed,2);
            assert.deepEqual(game.errors,[]);
        }finally{game.window.close()}
    });
}
