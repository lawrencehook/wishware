const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const Maze=require('../maze');
const {Run,enemyHit}=require('../combat');
const Patterns=require('../patterns');

function fieldModels(){
    const window={THREE},context=vm.createContext({window,THREE});
    for(const script of ['enemy-model','design/sculpts-a','design/sculpts-b','design/sculpts-c','design/sculpts-live',
        'frog-skin','creature-surface','design/studio','field-models']){
        vm.runInContext(fs.readFileSync(path.join(__dirname,'..',script+'.js'),'utf8'),context,{filename:script});
    }
    return window.FieldModels;
}
function arena(){
    const run=new Run(Maze.generate(31,'primary-aim'));
    run.maze.grid=Array.from({length:21},(_,z)=>Array.from({length:21},(_,x)=>!x||!z||x===20||z===20?1:0));
    run.maze.doors=[];
    run.enemies=[];
    return run;
}

test('a player sighting the actual eyes and a pilot share the same target on all 50 field rigs',()=>{
    const field=fieldModels(),run=arena();
    let critical=false;
    run.hurtEnemy=(enemy,damage,headshot)=>{critical=headshot};
    const models=Patterns.primaryModels();
    assert.equal(models.length,10);
    for(const model of models)for(let rank=1;rank<=5;rank++){
        run.enemies.length=0;
        const enemy=run.spawn(Patterns.families[model-1].tier,[10,10]);
        Patterns.configure(enemy,model,rank);
        enemy.id=1;
        const group=field.create(enemy,true),rig=group.userData,mesh=rig.body.children[0];
        const eyes=mesh.skeleton.bones.filter(b=>model===6?b.userData.preserveEye:b.name==='Gaze');
        assert.ok(eyes.length,enemy.name);
        let hits=0;
        // Freeze each pose for the arrow's flight. Vary idle clock, bearing
        // and range (4–12 m) independently of the aiming code under test.
        for(let i=0;i<100;i++){
            run.time=(i*37%100)*.063;
            group.rotation.y=enemy.heading=(i*61%100-49.5)/49.5*Math.PI*.18;
            const from=new THREE.Vector3(enemy.x,1.6,enemy.z-4-(i*81%100)*8/99);
            const clock=run.time+enemy.id*1.57;
            rig.body.position.y=enemy.tier==='hunter'||enemy.tier==='wanderer'?.025*Math.sin(clock*3.6):0;
            rig.motion=null;
            if(model===6)field.poseFrog(rig,enemy,clock);
            else field.poseCreature(rig,enemy,clock+enemy.id*.71,from);
            group.updateMatrixWorld(true);
            const target=new THREE.Vector3();
            for(const eye of eyes)target.add(new THREE.Vector3().setFromMatrixPosition(eye.matrixWorld).applyMatrix4(mesh.matrixWorld));
            target.divideScalar(eyes.length);
            const label=enemy.name+' '+i;
            const direction=target.clone().sub(from).normalize();
            const hit=enemyHit(from,from.clone().addScaledVector(direction,65),enemy,run);
            assert.ok(hit?.headshot,label+' sight');
            assert.ok(target.distanceTo(run.aimPoint(enemy,true))<=enemy.height*.14,label+' pilot');
            const aim=from.clone().addScaledVector(direction,65*hit.t);
            // The first-person rest inherits the camera’s pitch and yaw.
            const start=new THREE.Vector3(-.22,-.32,-.63-.13*.85)
                .applyEuler(new THREE.Euler(Math.atan2(direction.y,Math.hypot(direction.x,direction.z)),
                    Math.atan2(-direction.x,-direction.z),0,'YXZ')).add(from);
            run.arrows.length=run.events.length=run.cooldown=0;
            critical=false;
            assert.ok(run.shoot(start,aim.sub(start).normalize()),label+' release');
            for(let tick=0;tick<40&&run.arrows.length;tick++)run.updateArrows(1/60);
            if(critical)hits++;
        }
        // The arrow still falls under gravity at range.
        assert.ok(hits>=80,enemy.name+' '+hits+'/100');
        mesh.skeleton.dispose();mesh.geometry.dispose();mesh.material.dispose();
    }
});

test('a recessed visor scores only at contact and an exposed snout respects cover',()=>{
    const run=arena(),enemy=run.spawn('sentinel',[10,10]);
    Patterns.configure(enemy,20,3);
    const face=run.aimPoint(enemy,true),z=enemy.z;
    const start={...face,z:z-2},near={...face,z:z-.42};
    assert.equal(enemyHit(start,near,enemy,run),null);
    assert.ok(enemyHit(near,face,enemy,run).headshot);
    assert.equal(enemyHit({...start,y:.3},{...face,y:.3},enemy,run).headshot,false);
    Patterns.configure(enemy,9,2);
    enemy.z=30.7;
    const snout=run.aimPoint(enemy,true),from={...snout,z:snout.z-3};
    assert.ok(enemyHit(from,snout,enemy,run).headshot);
    run.maze.grid.blocked=new Set(['10,9']);
    assert.equal(enemyHit(from,snout,enemy,run),null);
});

test('static figures keep a fixed face and rises move the whole hit volume',()=>{
    const run=arena(),enemy=run.spawn('hunter',[10,10]);
    assert.equal(run.aimPoint(enemy,true),null);
    Patterns.configure(enemy,18,1);
    run.stillPoses=true;
    const rest=run.aimPoint(enemy,true);
    run.time+=1;enemy.tell={duration:1,remaining:.22};
    assert.deepEqual(run.aimPoint(enemy,true),rest);
    enemy.attackLift=1.4;
    const lifted=run.aimPoint(enemy,true);
    assert.equal(lifted.y,rest.y+1.4);
    assert.equal(enemyHit({...rest,z:rest.z-2},rest,enemy,run),null);
    assert.ok(enemyHit({...lifted,z:lifted.z-2},lifted,enemy,run).headshot);
});

test('a head tucked into cover leaves the visible shoulder hittable, never through the door',()=>{
    for(const smooth of [false,true])for(const tuck of [.03,.10]){
        const run=arena(),grid=run.maze.grid;
        if(smooth)grid.contours=[[[0,0],[20,0],[20,20],[0,20]]];
        run.stillPoses=true;
        const eel=run.spawn('hunter',[10,10]);
        Patterns.configure(eel,9,2);
        // Swim alongside the door at x=30.4, then turn the eyes just inside.
        eel.x=30.4-eel.radius-.008;eel.z=29.45;
        const reach=eel.z-run.aimPoint(eel,true).z;
        eel.heading=-Math.asin((30.4+tuck-eel.x)/reach);
        const y=run.aimPoint(eel,true).y;
        const from={x:30.08,y,z:21.45},to={x:30.375,y,z:eel.z};
        assert.equal(enemyHit(from,to,eel,run).headshot,true);
        grid.blocked=new Set(['10,9']);
        assert.equal(enemyHit(from,to,eel,run).headshot,false);
        const dir=new THREE.Vector3().subVectors(to,from).normalize();
        run.shoot(from,dir);
        for(let i=0;i<10;i++)run.updateArrows(1/30);
        assert.equal(eel.health,eel.maxHealth-run.damage);
        run.cooldown=0;
        run.shoot({x:34.1,y,z:eel.z},{x:-1,y:0,z:0});
        run.updateArrows(.2);
        assert.equal(eel.health,eel.maxHealth-run.damage);
    }
});

test('an adult Bog Stilt presents its breast above the leg gap during movement and attacks',()=>{
    for(let rank=2;rank<=5;rank++){
        const run=arena();
        run.spawnClock=Infinity;
        const enemy=run.spawn('hunter',[10,10]);
        Patterns.configure(enemy,17,rank);
        for(let i=0;i<100;i++){
            const t=.2*i,range=6+1.8*Math.sin(t*1.85),bearing=.38*t;
            const player={x:32+range*Math.sin(bearing),z:32-range*Math.cos(bearing),y:0};
            for(let t=0;t<6;t++){
                run.health=run.maxHealth;
                run.update(1/30,player);
            }
            const chest=run.aimPoint(enemy,false),eye=run.aimPoint(enemy,true);
            assert.ok(chest.y-(enemy.attackLift||0)>=enemy.height*.4);
            assert.ok(eye.y-chest.y>enemy.height*.14);
            const hit=enemyHit({...player,y:1.4},chest,enemy,run);
            assert.equal(hit?.headshot,false,enemy.name+' '+i);
        }
    }
});

test('replay markers use the same motion, lift and physical radii as arrow impacts',()=>{
    const run=arena(),e=run.spawn('hunter',[10,10]);
    const plain=run.hitVolumes(e);
    assert.equal(plain.head.y,e.height*.85);
    assert.equal(plain.head.radius,e.height*.14);
    assert.equal(plain.body.height,e.height*.72);
    assert.equal(plain.body.radius,e.radius);
    Patterns.configure(e,9,1);
    const initial={...e};
    for(let i=0;i<100;i++){
        run.time=i*.094;
        e.attackLift=i/93;
        e.heading=i*.55;
        e.tell={word:'flank',duration:1,remaining:1-i/100};
        const live=run.hitVolumes(e,false);
        const still=run.hitVolumes(e,true);
        assert.deepEqual(live.head,{...run.aimPoint(e,true),radius:e.height*.14});
        assert.equal(still.body.y,e.attackLift);
        assert.equal(still.body.x,e.x);
        assert.equal(live.body.z,e.z);
        assert.equal(run.stillPoses,undefined);
        if(i)assert.notDeepEqual(live.head,still.head);
        const {head}=live;
        const above={x:head.x,y:head.y+2,z:head.z};
        const contact=enemyHit(above,head,e,run);
        assert.ok(contact.headshot);
        assert.ok(Math.abs(2*contact.t-(2-head.radius))<1e-8);
    }
    assert.equal(e.height,initial.height);
    assert.equal(e.health,initial.health);
});
