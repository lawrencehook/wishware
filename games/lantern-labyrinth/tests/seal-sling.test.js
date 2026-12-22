'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {Run}=require('../combat'), Floor=require('../campaign-floor'), Arts=require('../arts');
const Coach=require('../combat-coach'), Patterns=require('../patterns');
const dt=1/30;
function open(){
    const run=new Run(Floor.create('rowan-1',1),1),chest=run.chests.find(c=>c.guarded);
    run.enemies.length=0;run.pastOpening=true;run.spawnClock=Infinity;
    const p={x:chest.x,z:chest.z+2.25,y:0};
    assert.ok(run.openChest(chest));
    const [scarab,scout]=run.enemies;
    return {run,p,scarab,scout,chest};
}
test('one late sidestep evades both warnings, with the throw fixed at the opening position',()=>{
    for(const side of [-1,1]){
        const {run,p,scout}=open();
        run.update(dt,p);
        const t=scout.tell,coach=Coach.create();
        assert.ok(t.seal&&t.lane&&t.duration>1.4&&Patterns.inside(t,p));
        assert.ok(run.clearLine(p,scout));
        assert.equal(scout.signal,undefined);
        const locked={x:t.x,z:t.z};
        for(let i=1;i<=90;i++){
            if(run.time<.85){
                assert.equal(coach.update(run,p),'◎ Underfoot · Sidestep');
                assert.equal(Coach.laneHint(run,p),'Seal cracked · Sling + fissure');
            }
            if(i>=26&&i<35)p.x+=side*run.speed*dt;
            run.update(dt,p);
            if(i===35)assert.ok(!Patterns.inside(t,p)&&!run.inFire(p));
            if(scout.tell){
                assert.equal(scout.tell,t);
                assert.deepEqual({x:t.x,z:t.z},locked);
            }
        }
        assert.equal(run.health,run.maxHealth);
    }
});
test('Chime returns the cracks but a sling still needs a dodge, cover or a headshot',()=>{
    for(const answer of ['stay','move','hide','headshot']){
        const {run,p,scout}=open();
        run.update(dt,p);
        assert.ok(Arts.perform(run,'pulse',p,0));
        assert.ok(!run.fire&&scout.tell.seal);
        for(let i=1;i<50;i++){
            if(i===23){
                assert.match(Coach.cue(run,p),/Dodge sling/);
                if(answer==='headshot')run.hurtEnemy(scout,1,true,p);
                if(answer==='hide')run.maze.solid=(_x,_y,z)=>Math.abs(z-scout.z-2)<.2;
            }
            if(answer==='move'&&i>=29&&i<38)p.x+=run.speed*dt;
            run.update(dt,p);
        }
        assert.equal(run.maxHealth-run.health,answer==='stay'?Math.round(.75*scout.damage):0);
        assert.ok(!scout.tell);
    }
});
test('the seal never gives a blocked or interrupted watcher a delayed throw',()=>{
    for(const failure of ['hidden','interrupted']){
        const {run,p,scout}=open();
        if(failure==='hidden')run.maze.solid=(_x,_y,z)=>Math.abs(z-scout.z-2)<.2;
        else run.hurtEnemy(scout,1,false,p);
        for(let i=0;i<72;i++){
            if(i===14)delete run.maze.solid;
            run.update(dt,p);
            assert.ok(!scout.tell);
        }
    }
});
test('a watcher that loses the Ranger mid-throw walks to the old noise',()=>{
    const {run,p,scout,chest}=open();
    run.update(dt,p);
    const first=scout.tell;
    p.x-=2.4;
    for(let i=0;i<50&&scout.tell;i++)run.update(dt,p);
    assert.ok(first.seal&&!scout.tell&&!scout.alert);
    assert.deepEqual(scout.search.goal,[chest.room.cx,chest.room.cz]);
    assert.notDeepEqual(scout.search.goal,[Math.round(p.x/3.2),Math.round(p.z/3.2)]);
});
test('an idle player suffers only the three ordinary coffer strikes',()=>{
    const {run,p,scarab}=open();
    for(let i=0;i<90;i++)run.update(dt,p);
    assert.deepEqual(run.drainEvents().filter(e=>e.type==='damage').map(e=>e.amount),Array(3).fill(scarab.damage));
});
test('the silent sling marks stay inside the real lane and disappear with the throw',()=>{
    const fs=require('node:fs'),vm=require('node:vm'),THREE=require('../../../libs/three-0.128.0/three.min.js');
    const window={THREE};
    vm.runInNewContext(fs.readFileSync(require.resolve('../field-models.js'),'utf8'),{window});
    const {run,p,scout:e}=open();
    run.update(dt,p);
    const object=new THREE.Group(),point=new THREE.Vector3();
    object.position.set(e.x,0,e.z);
    let marks;
    for(let i=0;i<100;i++){
        object.rotation.y=e.heading=i*.31;
        window.FieldModels.warn(object,e,i%2===0);
        object.updateMatrixWorld(true);
        marks??=object.userData.sling;
        assert.equal(marks,object.userData.sling);
        assert.ok(marks.visible&&object.userData.area.visible);
        const pos=marks.geometry.attributes.position;
        assert.equal(pos.count,60);
        for(let k=0;k<pos.count;k++){
            point.fromBufferAttribute(pos,k).applyMatrix4(marks.matrixWorld);
            assert.ok(Patterns.inside(e.tell,point));
        }
    }
    e.tell.seal=false;
    window.FieldModels.warn(object,e,true);
    assert.ok(!marks.visible);
    e.tell=null;
    window.FieldModels.warn(object,e,false);
    assert.ok(!object.userData.area.visible);
});
