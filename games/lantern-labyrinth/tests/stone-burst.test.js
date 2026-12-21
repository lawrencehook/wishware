'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const Drills=require('../field-drills'), Replay=require('../campaign-replay'), Coach=require('../combat-coach');
const Arts=require('../arts'), Patterns=require('../patterns'), Sight=require('../dungeon-sight');
const task=Drills.parse(new URLSearchParams('drill=burst'));
let bank;
function start(){
    if(!bank){
        const job=Replay.prepare(task);
        while(!job.done)job.advance();
        bank=Replay.checkpoint(job.finish());
    }
    const {run:r,x,z,yaw}=Drills.frame(task.drill,bank.restore()),p={x,z,y:0};
    const e=r.enemies.find(e=>e.tell?.label==='Stone burst');
    assert.ok(e&&e.tell.remaining>=.8&&r.clearLine(p,e)&&Patterns.inside(e.tell,p));
    const score=Drills.begin(task.drill,r,p,yaw),coach=Coach.create();
    r.recordBlows=true;
    function step(side=0){
        const d=side*r.travelSpeed(p)/30/2;
        for(let i=0;i<2;i++){
            if(r.canStand(p.x+Math.cos(yaw)*d,p.z,.32))p.x+=Math.cos(yaw)*d;
            if(r.canStand(p.x,p.z-Math.sin(yaw)*d,.32))p.z-=Math.sin(yaw)*d;
        }
        Arts.tick(r,1/30);r.update(1/30,p);
        for(const event of r.drainEvents()){
            score.observe(event);
            coach.hit(r,event,p,yaw);
        }
        return score.tick();
    }
    return {r,e,p,step,coach,score};
}

test('stepping left keeps a reminder until the aftershock lands. Cover on the right stops a second cast',()=>{
    const {r,e,p,step,score}=start(),first=e.tell;
    assert.match(Coach.cue(r,p),/Step out · Two shocks/);
    for(let i=0;i<24;i++)assert.equal(step(i>=10?-1:0),null);
    assert.match(Coach.cue(r,p),/Stay clear/);
    while(e.tell===first)assert.equal(step(-1),null);
    assert.equal(e.tell.label,'Aftershock');
    assert.equal(e.tell.low,true);
    assert.deepEqual([e.tell.x,e.tell.z],[first.x,first.z]);
    assert.match(Coach.cue(r,p),/Stay clear · Aftershock/);
    assert.equal(Coach.cue(r,{x:p.x+30,z:p.z}),'');
    assert.equal(score.goal,'One shock left');
    for(let i=0;i<40&&!score.result;i++)step();
    assert.equal(score.result.won,true);
    assert.equal(score.result.damage,0);
    assert.match(score.result.line,/Both shocks/);
    assert.doesNotMatch(Coach.cue(r,p),/Aftershock/);

    const covered=start();
    for(let i=0;i<30&&!covered.score.result;i++)covered.step(i>=10?1:0);
    assert.ok(!covered.r.clearLine(covered.e,covered.p));
    assert.match(covered.score.result.line,/cover/);
    assert.equal(covered.score.result.won,true);
    assert.equal(covered.score.result.damage,0);
    assert.equal(covered.e.tell,null);
});

test('waiting and returning too soon teach different responses and both lead to this practice from defeat',()=>{
    for(const late of [false,true]){
        const {r,p,step,coach,score}=start();
        r.health=12;
        for(let i=0;i<70&&!score.result;i++)step(late&&i>=10&&i<48?(i<29?-1:1):0);
        const report=coach.recap(r);
        assert.equal(score.result.won,false);
        assert.equal(score.result.damage,12);
        assert.match(score.result.advice,late?/aftershock/:/first shock/);
        assert.match(report.source,late?/aftershock/:/stone burst/);
        assert.equal(report.drill,'burst');
        assert.equal(Coach.cue(r,p),'');
    }
});

test('an interruption during either real windup ends the drill without manufacturing a second attack',()=>{
    for(const late of [false,true]){
        const {r,e,p,step}=start();
        if(late)for(let i=0;i<27;i++)assert.equal(step(-1),null);
        assert.equal(e.tell.chain,!late);
        r.hurtEnemy(e,1,true,p);
        assert.equal(e.tell,null);
        const outcome=step();
        assert.ok(outcome.won&&!outcome.damage);
        assert.match(outcome.line,/interrupted/);
    }
    const {r,e,p,step}=start();
    r.hurtEnemy(e,e.health+1,false,p);
    assert.match(step().line,/interrupted/);
});

test('a late jump beats the returning ripple only, and midair cues never prompt a second jump',()=>{
    const {r,e,p,step,score}=start(),first=e.tell;
    assert.equal(first.low,false);
    assert.ok(Patterns.inside(first,{...p,y:.78}));
    while(e.tell===first)assert.equal(step(-1),null);
    const t=e.tell,center={x:t.x,z:t.z,y:0};
    assert.ok(Patterns.inside(t,{...center,y:.399}));
    assert.ok(!Patterns.inside(t,{...center,y:.4}));
    assert.match(Coach.cue(r,center),/Step out/);
    assert.doesNotMatch(Coach.cue(r,center),/Jump/);
    while(t.remaining>.45)assert.equal(step(1),null);
    assert.match(Coach.cue(r,p),/Jump or step/);
    for(const y of [.2,.4,.75])assert.equal(Coach.cue(r,{...p,y}),'Low aftershock');
    while(t.remaining>.05)assert.equal(step(),null);
    assert.doesNotMatch(Coach.cue(r,p),/Jump/);
    for(let i=0;i<4&&!score.result;i++)step();
    assert.equal(score.result.damage,12);
});

test('both stone silhouettes stay inside the true radius and above the lower edge of a level camera',()=>{
    const window={THREE};
    vm.runInNewContext(fs.readFileSync(require.resolve('../field-models.js'),'utf8'),{window});
    const object=new THREE.Group(),point=new THREE.Vector3();
    const {e,p}=start(),t=e.tell;
    object.position.set(e.x,0,e.z);
    let stone,count;
    const views=[Sight.aspects.wide,Sight.aspects.narrow].map(aspect=>{
        const camera=new THREE.PerspectiveCamera(Sight.vertical(aspect),aspect,.06,80);
        camera.position.set(p.x,1.6,p.z);
        return camera;
    });
    for(let i=0;i<100;i++){
        object.rotation.y=e.heading=i*.28;
        t.chain=i%2===0;
        t.low=!t.chain;
        window.FieldModels.warn(object,e,(i%4)<2);
        object.updateMatrixWorld(true);
        stone??=object.userData.stoneMarker;
        assert.ok(stone===object.userData.stoneMarker&&stone.visible);
        const pos=stone.geometry.attributes.position,n=stone.geometry.drawRange.count;
        count??=n;
        assert.equal(n<count,!t.chain);
        for(const camera of views){
            camera.rotation.y=i*Math.PI/50;
            camera.updateMatrixWorld(true);
            let visible=false;
            const offset=stone.geometry.drawRange.start;
            for(let k=offset;k<offset+n;k++){
                point.fromBufferAttribute(pos,k).applyMatrix4(stone.matrixWorld);
                assert.ok(Patterns.inside(t,point),'Each silhouette stays in its own hit volume');
                point.project(camera);
                visible||=Math.abs(point.x)<1&&Math.abs(point.y)<1&&Math.abs(point.z)<1;
            }
            assert.ok(visible);
        }
    }
    e.tell={...t,low:false,lane:true,label:'Bolt return'};
    window.FieldModels.warn(object,e,false);
    assert.ok(!stone.visible);
    e.tell=null;
    window.FieldModels.warn(object,e,false);
    assert.ok(!object.userData.area.visible);
});

test('the native Sentinel loads with its own material, replays both dodges and leaves saves untouched',async t=>{
    const {openGame,press}=require('./harness');
    const g=openGame({town:true,query:'?drill=burst#playtest'});
    t.after(()=>g.window.close());
    const el=id=>g.window.document.getElementById(id),end=Date.now()+30000;
    while(!g.errors.length&&el('play').disabled&&Date.now()<end)await new Promise(r=>setTimeout(r,10));
    assert.deepEqual(g.errors,[]);
    assert.equal(el('play').textContent,'Begin');
    for(const [key,outcome] of [['KeyA',/Both shocks/],['KeyD',/cover/]]){
        el('play').click();
        const now=g.window.performance.now();
        for(let i=1;i<110&&g.api.state.phase==='playing';i++){
            if(i===10)press(g,key);
            g.tick(now+i*1000/30);
        }
        assert.equal(g.api.state.phase,'drillEnd');
        assert.match(el('menuTitle').textContent,outcome);
    }
    // Step out first. Reverse into the original mark. Both controls must
    // clear the low crest on the cue, but jumping at its start lands early.
    for(const action of ['early','keys','touch']){
        el('play').click();
        const now=g.window.performance.now();
        let jumped=false;
        for(let i=1;i<95&&g.api.state.phase==='playing';i++){
            if(i===9)press(g,'KeyA');
            if(i===28){press(g,'KeyA','keyup');press(g,'KeyD')}
            if(i===47)press(g,'KeyD','keyup');
            if(!jumped&&(action==='early'?i===28:el('threatCue').textContent.includes('Jump'))){
                if(action==='touch')el('jump').click();
                else press(g,'Space');
                jumped=true;
            }
            g.tick(now+i*1000/30);
        }
        press(g,'Space','keyup');
        assert.equal(jumped,true);
        assert.equal(g.api.state.phase,'drillEnd');
        assert.match(el('menuTitle').textContent,action==='early'?/Hit for 12 HP/:/Jumped the aftershock/);
    }
    assert.equal(el('nextDrill').getAttribute('href'),'./?drill=knot#playtest');
    assert.equal(g.window.localStorage.length,0);
    assert.deepEqual(g.errors,[]);
});
