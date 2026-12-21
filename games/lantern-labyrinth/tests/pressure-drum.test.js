const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');
const Pilot=require('../dungeon-pilot');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const Ledger=require('../village-ledger');
const Drum=require('../pressure-drum');
const Arts=require('../arts');

function scene(seed=0){
    const run=new Run(Floor.create(Pilot.seed(1,seed),1),1);
    const keeper=run.enemies.find(e=>e.tier==='guardian');
    const {x,z,radius}=run.maze.drum;
    const point=(dx,dz)=>({x:(x+dx)*3.2,z:(z+dz)*3.2,y:0});
    return {run,keeper,point,radius};
}

test('both banks lead around a solid drum, for players, arrows and patrols',()=>{
    const {run,keeper,point,radius}=scene();
    assert.equal(Floor.create('control',2).drum,undefined);
    for(let i=0;i<128;i++){
        const th=Math.PI*i/64;
        const at=r=>point(r*Math.cos(th),r*Math.sin(th));
        const clear=at(radius+.27),inside=at(radius-.02);
        assert.ok(run.canStand(clear.x,clear.z,.55),'room for a guardian on both banks');
        assert.ok(!run.canStand(inside.x,inside.z,0),'inside of housing');
    }
    const a=point(0,radius+.5),b=point(0,-radius-.5);
    assert.ok(!run.clearLine(a,b));
    keeper.x=b.x;keeper.z=b.z;
    const hp=keeper.health;
    assert.ok(run.shoot({...a,y:1.6},{x:0,y:0,z:-1}));
    for(let i=0;i<14;i++)run.updateArrows(1/30);
    assert.equal(keeper.health,hp);
    assert.equal(run.arrows.length,0);
});

test('the pump delays aggro and leaves a real signal to reflect, dodge or shelter from',()=>{
    for(const response of ['wait','dispel','sidestep','cover']){
        const {run,keeper,point,radius}=scene();
        // Move the keeper and Ranger to opposite sides of the drum.
        run.enemies=[keeper];
        Object.assign(keeper,point(0,-radius-.5));
        const concealed=point(0,radius+.5);
        run.update(1/30,concealed);
        assert.ok(!keeper.seesPlayer&&!keeper.alert&&!keeper.echoClock);
        const edge=point(radius+.13,.4);
        Object.assign(keeper,point(radius+.19,-1.45));
        const hp=run.health;
        assert.ok(run.canStand(keeper.x,keeper.z,keeper.radius));
        run.update(1/30,edge);
        assert.ok(keeper.seesPlayer&&keeper.echoClock>1.2);
        if(response==='dispel')assert.ok(Arts.perform(run,'pulse',edge,0));
        // A short step behind the drum still leaves the Ranger *inside*
        // the mark. Only a real line-of-sight check can protect this route.
        const p=response==='cover'?point(radius-.165,.855):response==='sidestep'?point(radius+.13,1.4):edge;
        if(response==='cover'){
            assert.ok(run.canStand(p.x,p.z,.32));
            assert.ok(Math.hypot(p.x-edge.x,p.z-edge.z)<2);
            assert.ok(!run.clearLine(keeper,p));
        }
        for(let i=0;i<42;i++)run.update(1/30,p);
        assert.equal(run.health<hp,response==='wait',response);
        assert.ok(!keeper.echoClock);
    }
});

test('the pressure gauge records the actual project, including a return from later districts',()=>{
    assert.equal(Drum.plan(), 'dry');
    assert.equal(Drum.plan(Ledger.preview(1,'0')), 'cistern');
    assert.equal(Drum.plan(Ledger.preview(5,'10101')), 'mill');
    for(let i=0;i<100;i++){
        const {run}=scene(i);
        const p=Drum.view(run,'drum');
        assert.ok(p&&run.canStand(p.x,p.z,.32));
        assert.ok(run.enemies.every(e=>!run.clearLine(p,e)||Math.hypot(p.x-e.x,p.z-e.z)>e.notice),String(i));
        assert.ok(run.enemies.every(e=>run.canStand(e.x,e.z,e.radius)),String(i));
    }
});

test('each drum preview is one removable mesh and leaves the save unchanged',t=>{
    const saved={food:172};
    for(const [suffix,mode] of [['','dry'],['&restored=1','cistern'],['&restored=mill','mill']]){
        const game=openGame({town:true,saved,query:'?opening=1&moment=drum'+suffix+'#playtest'});
        t.after(()=>game.window.close());
        assert.deepEqual(game.errors,[]);
        const {world,combat}=game.api.state;
        const body=world.getObjectByName('Pressure drum');
        assert.equal(body.userData.mode,mode);
        assert.equal(body.userData.disposableTexture,body.material.map);
        assert.ok(body.geometry.index.count<4096);
        const p=Drum.view(combat,'drum');
        assert.equal(p.x,game.api.position.x);
        assert.equal(p.z,game.api.position.z);
        assert.equal(game.window.localStorage.getItem('dungeon-progress-v1'),JSON.stringify(saved));
    }
});
