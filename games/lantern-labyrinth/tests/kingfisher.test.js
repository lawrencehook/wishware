'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press,THREE:T}=require('./harness');
const Kingfisher=require('../kingfisher');
const Soundscape=require('../soundscape');
const Critters=require('../critters');
const Maze=require('../maze');
const {Run}=require('../combat');
const Pilot=require('../dungeon-pilot'),Floor=require('../campaign-floor');
const {KEY}=require('../progress');
const point=(x,z)=>({x:x*3.2,z:z*3.2});
const runFor=i=>new Run(Floor.create(Pilot.seed(1,i),1),1);
const actor='Kingfisher';
const spill='Kingfisher · Spillway';
const grille='Kingfisher · Grate';
const ring='Kingfisher · Pull ring';
const vent='Kingfisher · Upper pipe';
const nearOutlet=point(46.8,17.012);

test('the spillway stays off the direct route and has a clear footing on 100 opening floors',()=>{
    const world=new T.Group(),memory={rescued:false};
    const run=runFor(0);
    assert.equal(Kingfisher.build(T,world,new Run(Floor.create(3,2),2),memory),null);
    assert.equal(Kingfisher.build(T,world,{depth:1,maze:{warehouse:true}},memory),null);
    assert.equal(Kingfisher.build(T,world,{depth:1,maze:{layoutId:'layout-03'}},memory),null);
    assert.equal(Kingfisher.build(T,world,{depth:0},memory),null);
    const story=Kingfisher.build(T,world,run,memory);
    assert.equal(story.view('seal'),undefined);
    assert.equal(story.rescue(point(39,23)),false);
    for(const [x,z] of run.entryRoute){
        const p=point(x,z);
        assert.equal(story.prompt(p),'');
        story.update(.05,p,0,false);
    }
    assert.equal(world.children.length,0,'no new scene objects on the direct route');
    const view=story.view('kingfisher');
    const target=world.getObjectByName(actor).position;
    assert.ok(story.prompt(view).includes('kingfisher'));
    for(let i=0;i<100;i++){
        const r=runFor(i);
        const scene=new T.Group(),branch=Kingfisher.build(T,scene,r,memory);
        for(const [x,z] of r.entryRoute)branch.update(.05,point(x,z),0,false);
        assert.equal(scene.children.length,0,'direct route leaves the spillway unloaded');
        const preview=branch.view('kingfisher');
        assert.ok(preview,'legal view on trial '+i);
        assert.ok(r.canStand(preview.x,preview.z,.55));
        assert.ok(r.canStand(nearOutlet.x,nearOutlet.z,.55));
        assert.ok(r.clearLine(preview,target));
        for(const p of [preview,nearOutlet]){
            for(const e of r.enemies)assert.ok(Math.hypot(e.x-p.x,e.z-p.z)>e.notice);
            for(const c of r.chests)assert.ok(Math.hypot(c.x-p.x,c.z-p.z)>3);
        }
        for(const d of r.maze.doors)assert.equal(branch.prompt(point(d.x,d.z)),'');
        for(const c of r.chests)assert.equal(branch.prompt(c),'');
        assert.equal(branch.prompt(preview),story.prompt(view));
    }
    assert.deepEqual(memory,{rescued:false});
});

test('the foot lever reaches the walking line from either end of the northern bend',()=>{
    const run=runFor(0),grid=run.maze.grid;
    const path=Maze.smoothRoute(grid,Maze.route(grid,[39,23],[55,21]));
    for(const route of [path,[...path].reverse()]){
        const world=new T.Group(),story=Kingfisher.build(T,world,run,{});
        const calls=[],score={cue:(_,pan,type)=>calls.push(type)};
        let timeInReach=0,earshot=0,first=0;
        for(let i=1;i<route.length;i++){
            const from=point(...route[i-1]),to=point(...route[i]);
            const dx=to.x-from.x,dz=to.z-from.z;
            const duration=Math.hypot(dx,dz)/run.speed;
            const steps=Math.ceil(duration/.05),dt=duration/steps;
            for(let j=0;j<steps;j++){
                const p={x:from.x+dx*j/steps,z:from.z+dz*j/steps};
                story.update(dt,p,Math.atan2(-dx,-dz),false,score);
                if(calls.length)earshot+=dt;
                if(!story.prompt(p))continue;
                if(!timeInReach)first=earshot;
                timeInReach+=dt;
                assert.ok(world.getObjectByName(actor).visible);
                assert.ok(run.canStand(p.x,p.z,.32));
            }
        }
        assert.deepEqual(calls,['lost'],'one directional chirp along this approach');
        assert.ok(first>1,'the chirp leaves time to look up');
        assert.ok(timeInReach>1,'at least one second to interact at ordinary walking speed');
    }
});

test('a close approach can complete the staged metalwork at any frame without duplicating the bird',()=>{
    for(let i=0;i<=3;i++){
        const world=new T.Group(),memory={},run=runFor(0);
        const story=Kingfisher.build(T,world,run,memory);
        for(let j=0;j<i;j++)story.update(.05,point(39,22.35),0,false);
        const spot=point(43.44,18.3);
        assert.ok(story.rescue(spot,0));
        assert.ok(memory.rescued);
        story.update(.05,spot,0,true);
        assert.equal(world.children.filter(c=>c.name===actor).length,1);
        assert.ok(world.getObjectByName(grille).position.y>.69);
        assert.equal(world.children.filter(c=>c.name===vent).length,1);
    }
});

function rig(){
    const world=new T.Group(),run=runFor(0),memory={rescued:false},calls=[];
    const story=Kingfisher.build(T,world,run,memory);
    const view=story.view('kingfisher');
    const find=name=>world.getObjectByName(name);
    const score={cue:(...args)=>calls.push(args)};
    const tick=(dt,p=view,reduced=false)=>story.update(dt,p,view.angle,reduced,score);
    return {world,run,memory,story,view,score,tick,find,calls};
}

test('one ring lifts one grate. The flight can finish later without a deadline or an inventory change',()=>{
    const {world,run,story,memory,view,score,tick,find,calls}=rig();
    const before=()=>JSON.stringify([run.enemies.map(e=>[e.id,e.x,e.z,e.health]),run.health,
        run.coins,run.maze.doors,run.chests.map(c=>c.state),run.events,run.heritage]);
    const untouched=before();
    const bars=find(grille),pull=find(ring),bird=find(actor),other=find(vent);
    tick(.05);
    for(let i=0;i<130;i++)tick(.05);
    assert.equal(calls.length,1,'no repeating ambient cue while a player lingers');
    assert.equal(calls[0][2],'lost');
    assert.ok(story.rescue(view,view.angle,score));
    assert.ok(memory.rescued,'even an immediate return home keeps this rescue');
    assert.ok(story.rescue(view,view.angle,score));
    assert.equal(calls.length,2);
    assert.match(story.prompt(view),/well/);
    let maximum=0,open=false,closed=false;
    const wing=find('Kingfisher · Wing'),face=find('Kingfisher · Face');
    for(let i=0;i<220;i++){
        tick(.05);
        assert.ok(Math.abs(bars.position.y+pull.position.y)<1e-8);
        assert.ok(bars.position.y>=0&&bars.position.y<=.698);
        assert.ok(run.canStand(bird.position.x,bird.position.z,.062),'stays in the passage until diving home');
        maximum=Math.max(maximum,bird.position.y);
        if(Math.abs(wing.rotation.y)>1)open=true;
        if(face.geometry.drawRange.count<face.geometry.index.count)closed=true;
    }
    assert.ok(maximum>2.65&&maximum<3.3&&open&&closed);
    assert.equal(story.prompt(view),'');
    assert.equal(story.rescue(view,view.angle,score),false);
    assert.ok(bird.visible&&Math.hypot(other.position.x-bird.position.x,other.position.z-bird.position.z)<.24);
    tick(72);
    assert.ok(bird.visible,'holds the upper perch until approached');
    for(let i=0;i<65;i++)tick(.05,nearOutlet);
    assert.ok(!bird.visible);
    assert.ok(calls.every(c=>c[0]==='kingfisher'&&Math.abs(c[1])<=1));
    assert.deepEqual(calls.map(c=>c[2]),['lost','lift','reply']);
    assert.equal(before(),untouched);
    const repeat=new T.Group(),returning=Kingfisher.build(T,repeat,run,memory);
    returning.update(.05,view,0,false);
    assert.equal(returning.prompt(view),'');
    assert.ok(repeat.getObjectByName(grille).position.y>.68);
    assert.equal(repeat.getObjectByName(actor),undefined);
    for(const p of [point(32,32),point(55,21)]){
        tick(.05,p);
        assert.ok(world.children.every(o=>!o.visible));
    }
});

test('the wall furniture is mounted in the collision margin and reuses one opaque material',()=>{
    const {world,find,view,tick}=rig();
    tick(0);
    const surfaces=new Set(),tips=[];
    let count=0,triangles=0;
    world.traverse(o=>{
        if(!o.isMesh)return;
        count++;triangles+=o.geometry.index.count/3;
        surfaces.add(o.material);
        assert.ok(!o.castShadow&&!o.material.transparent&&o.material.vertexColors);
        assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
        assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));
    });
    assert.equal(surfaces.size,1);
    assert.ok(count<=8&&triangles<=4600);
    for(const name of [spill,ring,grille,vent]){
        const p=find(name).geometry.attributes.position;
        for(let i=0;i<p.count;i++){
            const y=p.getY(i),z=p.getZ(i);
            if(y<.05){tips.push(y);continue}
            assert.ok(z>0&&z<.265,'upright metal clears the near plane');
        }
    }
    assert.ok(tips.length>0&&tips.every(y=>y>.004));
    world.updateMatrixWorld(true);
    const eye=find('Kingfisher · Face').localToWorld(new T.Vector3(.132,.019,.066));
    const origin=new T.Vector3(view.x,1.6,view.z);
    const ray=new T.Raycaster(origin,eye.clone().sub(origin).normalize(),.02,5);
    const hit=ray.intersectObject(world,true)[0];
    assert.equal(hit.object.name,'Kingfisher · Face');
    assert.ok(hit.point.distanceTo(eye)<.015,'the iris clears the grille');
});

test('reduced motion keeps each perch still and allows one unhurried interaction',()=>{
    const {story,view,tick,find}=rig();
    const bird=find(actor),face=find('Kingfisher · Face');
    tick(.3,view,true);
    const start=bird.position.clone();
    for(let i=0;i<200;i++)tick(.05,view,true);
    assert.ok(start.equals(bird.position));
    assert.equal(face.geometry.drawRange.count,Infinity);
    assert.ok(story.rescue(view,view.angle));
    tick(.05,view,true);
    assert.ok(find(grille).position.y>.68);
    const perch=bird.position.clone();
    assert.ok(perch.distanceTo(start)>15);
    for(let i=0;i<120;i++)tick(.05,view,true);
    assert.ok(perch.equals(bird.position));
    assert.ok(bird.visible);
});

test('Pip shares the well with the rescued bird and stays in charge of the one interaction',()=>{
    const world=new T.Group(),critters=Critters.create(T,world);
    const well=new T.Group();
    well.name='Bellwick spring';
    well.position.set(18.56,0,20.48);
    world.add(well);
    const memory={rescued:true},calls=[];
    const friend=Kingfisher.build(T,world,{depth:0},memory),bird=world.getObjectByName(actor);
    const position={x:20,z:23.23},score={cue:(...args)=>calls.push(args)};
    assert.equal(friend.prompt(position),'');
    assert.equal(friend.rescue(position),false);
    assert.equal(critters.prompt(position),'F · Whistle to Pip');
    assert.ok(bird.position.distanceTo(world.getObjectByName('Pip').position)>.5);
    const y=bird.position.y;
    friend.answer({x:25.6,z:25.4},0,score);
    assert.deepEqual(calls,[],'the cat still purrs alone');
    for(let i=0;i<10;i++)friend.answer(position,.48,score);
    assert.equal(calls.length,1);
    assert.equal(calls[0][2],'duet');
    assert.ok(calls[0][3]>calls[0][1],'the third note comes from the nearer right perch');
    friend.update(.636,position,.48,false);
    assert.ok(bird.position.y>y+.05);
    friend.update(.02,position,.48,true);
    assert.equal(bird.position.y,y);
    friend.update(.02,{x:48,z:52},0,true);
    assert.ok(!bird.visible);
});

test('kingfisher calls follow the effects mix and leave room for urgent warnings',()=>{
    const notes=[],voice={
        active:{size:0},ctx:{currentTime:2},effects:{},movement:{},sound:(...args)=>notes.push(args),
        enabled:true,effectsEnabled:true,protectedUntil:3
    };
    const play=phrase=>Soundscape.prototype.cue.call(voice,'kingfisher',-.8,phrase);
    play('lost');
    voice.ctx.currentTime=4;voice.active.size=33;play('lift');
    voice.active.size=0;voice.enabled=false;play('duet');
    voice.enabled=true;voice.effectsEnabled=false;play('reply');
    assert.equal(notes.length,0);
    voice.effectsEnabled=true;
    for(const [phrase,count] of [['lost',3],['reply',6],['lift',8],['duet',9]]){
        notes.length=0;
        play(phrase);
        assert.equal(notes.length,count);
        for(const [,frequency,volume,duration,offset,pan,bus] of notes){
            assert.ok(frequency>0&&duration>0&&offset>=0&&volume>0&&volume<.14);
            assert.ok(pan<0&&pan>=-1);
            assert.equal(bus,voice.movement);
        }
    }
});

function start(t,query,extra={}){
    const saved={version:1,highestDepth:4,coins:17};
    const g=openGame({town:true,query:query+'#playtest',saved,...extra});
    const {api,window:w}=g;
    t.after(()=>{
        try{
            assert.deepEqual(g.errors,[]);
            assert.equal(w.localStorage.getItem(KEY),JSON.stringify(saved));
            assert.equal(w.localStorage.getItem('bellwick-test-v1'),null);
        }finally{w.close()}
    });
    api.start();
    const el=id=>w.document.getElementById(id);
    return {g,api,el,action:()=>extra.touch?el('travel').click():press(g,'KeyF')};
}

test('a ranger entering through the ordinary north door can free and follow the bird without a preview',t=>{
    const {g,api,el,action}=start(t,'?opening=1',{motion:true});
    const {world,combat}=api.state;
    assert.ok(!world.getObjectByName(actor));
    // Approach from the south of the door. Move the whole remaining bend
    // through regular controls and clocks, with combat and collision live.
    Object.assign(api.position,point(39,23.65));
    api.setHeading(0);
    api.updateHud();
    assert.match(el('travel').textContent,/Open door/);
    action();
    let time=g.window.performance.now();
    g.tick(time);
    function walk(x,z,stopAtRing=false){
        const dest=point(x,z),p=api.position;
        api.setHeading(Math.atan2(p.x-dest.x,p.z-dest.z));
        press(g,'KeyW');
        for(let i=0;i<164;i++){
            g.tick(time+=50);
            if(stopAtRing&&/Free the kingfisher/.test(el('travel').textContent))break;
            if(Math.hypot(p.x-dest.x,p.z-dest.z)<.13)break;
        }
        press(g,'KeyW','keyup');
    }
    walk(39,22);
    walk(45,17,true);
    assert.match(el('travel').textContent,/Free the kingfisher/);
    const bird=world.getObjectByName(actor);
    assert.ok(bird.visible);
    action();
    walk(45,17);
    walk(46.8,17.012);
    assert.ok(Math.hypot(api.position.x-nearOutlet.x,api.position.z-nearOutlet.z)<.14);
    for(let i=0;i<90;i++)g.tick(time+=50);
    assert.ok(!bird.visible,'the bird leaves through the high pipe');
    assert.equal(api.state.phase,'playing');
    assert.equal(combat.health,100);
});

for(const touch of [true,false])test((touch?'touch':'keyboard')+' rescue, immediate return, whistle and revisit use real game prompts',t=>{
    const {g,api,el,action}=start(t,'?opening=1&moment=kingfisher',{motion:!touch,touch});
    const {world,combat,maze,camera}=api.state,find=name=>world.getObjectByName(name);
    const before=JSON.stringify(combat.heritage);
    assert.equal(el('travel').textContent,(touch?'':'F · ')+'Free the kingfisher');
    assert.equal(el('actionHint').textContent,'','no firing instruction on a rescue');
    assert.equal(api.state.depth,1);
    assert.ok(combat.canStand(api.position.x,api.position.z,.55));
    world.updateMatrixWorld(true);
    const iris=find('Kingfisher · Face').localToWorld(new T.Vector3(.132,.019,.066));
    const ray=new T.Raycaster(camera.position,iris.clone().sub(camera.position).normalize(),.02,4);
    const hit=ray.intersectObject(world,true).find(h=>h.object.isMesh&&h.object.visible&&
        h.object.material.visible&&!h.object.material.transparent);
    assert.equal(hit?.object.name,'Kingfisher · Face','the iris is visible in the finished room');
    action();action();
    assert.match(el('travel').textContent,/Pip.*well/);
    assert.equal(el('actionHint').textContent,'','leave room for the answer');
    assert.equal(api.state.phase,'playing');
    assert.equal(api.state.depth,1);
    const clock=g.window.performance.now();
    for(let i=0;i<15;i++)g.tick(clock+i*50);
    assert.ok(find(grille).position.y>.66);
    let done=0;
    find(ring).material.addEventListener('dispose',()=>done++);
    // Start the ordinary return at the arrival stairs while the flight
    // is still in progress. The choice was made when the grate moved.
    Object.assign(api.position,point(...maze.start));
    api.updateHud();
    assert.match(el('travel').textContent,/Return to town/);
    action();
    assert.equal(api.state.depth,0);
    assert.equal(done,1);
    assert.equal(JSON.stringify(api.state.combat.heritage),before);
    assert.ok(api.state.world.getObjectByName(actor));
    assert.ok(!api.state.world.getObjectByName(grille));
    Object.assign(api.position,{x:20,z:23.23});
    api.updateHud();assert.match(el('travel').textContent,/Whistle to Pip/);
    action();
    assert.equal(el('travel').textContent,'Pip sings. The kingfisher answers.');
    const kit=api.state.world.getObjectByName('guide').position;
    Object.assign(api.position,{x:kit.x,z:kit.z+.94});
    api.updateHud();assert.match(el('travel').textContent,/Talk to Kit/);
    action();assert.equal(el('speaker').textContent,'Kit');
    press(g,'Escape');
    api.openShop('waygate');assert.ok(api.fastTravel(1));
    assert.equal(api.state.depth,1);
    assert.ok(!api.state.world.getObjectByName(actor));
    Object.assign(api.position,{x:136.48,z:57.85});
    g.tick(clock+1930);
    assert.ok(api.state.world.getObjectByName(grille).position.y>.65);
    assert.ok(!api.state.world.getObjectByName(actor));
    assert.ok(el('travel').classList.contains('hidden'));
});

test('the well shortcut frames both birds without overriding the final ticket',t=>{
    const dry=start(t,'?moment=well&bird=1',{touch:true});
    assert.ok(dry.api.state.world.getObjectByName(actor));
    assert.equal(dry.el('travel').textContent,'Whistle to Pip');
    dry.action();assert.equal(dry.el('travel').textContent,'Pip sings. The kingfisher answers.');
    const full=start(t,'?district=3&built=01011&council=010&moment=well&bird=1');
    const {g,api,el,action}=full;
    assert.ok(api.state.world.getObjectByName(actor));
    assert.match(el('travel').textContent,/last ticket/i);
    api.setHeading(Math.atan2(api.position.x-19.33,api.position.z-21.2));
    api.updateHud();
    assert.match(el('travel').textContent,/Whistle to Pip/);
    action();assert.equal(el('travel').textContent,'Pip sings. The kingfisher answers.');
    api.setHeading(.48238);api.updateHud();
    action();assert.ok(el('ticketSheet'));
    press(g,'Escape');
    assert.equal(api.state.phase,'playing');
});

test('a rescue survives defeat on this trip and leaves the next trip and regular save alone',t=>{
    const {api,action,el}=start(t,'?opening=1&moment=kingfisher');
    action();
    assert.match(el('travel').textContent,/Pip.*well/);
    api.die();
    assert.equal(api.state.phase,'dead');
    api.start();
    assert.equal(api.state.depth,0);
    let count=0;
    api.state.world.traverse(node=>{if(node.name===actor)count++});
    assert.equal(count,1);
    Object.assign(api.position,{x:20,z:23.23});
    api.updateHud();action();
    assert.equal(el('travel').textContent,'Pip sings. The kingfisher answers.');
    const fresh=start(t,'?moment=well');
    assert.ok(!fresh.api.state.world.getObjectByName(actor));
    fresh.action();
    assert.equal(fresh.el('travel').textContent,'Pip sings two notes back.');
});
