// Loaded only by the Ranger Studio worker. Two independent arrows per pose.
// Never tick the actor between aiming and impact. This isolates placement,
// parallax and gravity from the moving encounters in the other view.
'use strict';

const rangeGrid=Array.from({length:21},(_,z)=>Array.from({length:21},(_,x)=>
    Number(!x||!z||x===20||z===20)));

function specimen(model,rank,trial){
    // A clear warehouse lane, no neighbouring displays. A fresh run prevents
    // overkill, XP, stagger or an arrow in flight carrying into the next shot.
    const run=new DungeonCombat.Run({warehouse:true,grid:rangeGrid,seed:'sight-line'});
    run.passive=true;
    JumpKit.apply(run,new URLSearchParams(kit));
    const enemy=run.spawnStudy(model,rank,[10,10]);
    run.time=(trial*37%100)*.063;
    enemy.heading=(trial*61%100-49.5)/49.5*Math.PI*.18;
    const from=new THREE.Vector3(enemy.x,1.6,enemy.z-4-(trial*81%100)*8/99);
    return {run,enemy,from};
}

function eyePosition(group,eyes,{run,enemy,from}){
    const {model,tier,id}=enemy,rig=group.userData,mesh=rig.body.children[0];
    const clock=run.time+id*1.57;
    group.rotation.y=enemy.heading;
    rig.body.position.y=tier==='hunter'||tier==='wanderer'?.025*Math.sin(clock*3.6):0;
    rig.motion=null;
    if(model===6)FieldModels.poseFrog(rig,enemy,clock);
    else FieldModels.poseCreature(rig,enemy,clock+id*.71,from);
    group.updateMatrixWorld(true);
    // FieldModels bakes the sculpture into one skinned mesh. The eye anchors
    // live in that mesh's coordinates. Do not aim at the collision sphere.
    const point=new THREE.Vector3();
    for(const eye of eyes)point.add(new THREE.Vector3().setFromMatrixPosition(eye.matrixWorld).applyMatrix4(mesh.matrixWorld));
    return point.divideScalar(eyes.length);
}

function arrowRest(from,direction){
    // The weapon follows the standing camera in YXZ order. The stave rolls
    // about Z in portrait view, leaving the rest on that axis unchanged.
    const pitch=Math.atan2(direction.y,Math.hypot(direction.x,direction.z));
    const yaw=Math.atan2(-direction.x,-direction.z);
    return new THREE.Vector3(-.22,-.32,-.63-.13*.85)
        .applyEuler(new THREE.Euler(pitch,yaw,0,'YXZ')).add(from);
}

function playerShot({run,enemy,from},point){
    // The sight ray starts at the camera but the arrow leaves the bow.
    const direction=point.clone().sub(from).normalize();
    const visible=visibleTarget(run,from,from.clone().addScaledVector(direction,65));
    const aim=from.clone().addScaledVector(direction,65*(visible?.t??1));
    const origin=arrowRest(from,direction);
    if(!run.canStand(origin.x,origin.z,.06)||!run.clearLine(from,origin))throw new Error('Blocked bow');
    if(!run.shoot(origin,aim.sub(origin).normalize()))throw new Error('Cannot release study arrow');
    while(run.arrows.length)run.updateArrows(1/60);
    const hit=run.drainEvents().find(e=>e.type==='hit'&&e.id===enemy.id);
    return {sight:visible?.headshot,critical:hit?.headshot,amount:hit?.amount||0};
}

function recordShot(row,shot,head){
    if(shot.sight===head)row.aligned++;
    if(!shot.amount)return;
    row.hits++;
    if(shot.critical)row.critical++;
    if(shot.amount>=row.hp)row.fatal++;
    row.damage+=shot.amount;
}

function measureForm(model,rank){
    const {run,enemy}=specimen(model,rank,0);
    const group=FieldModels.create(enemy,true),mesh=group.userData.body.children[0];
    const eyes=mesh.skeleton.bones.filter(b=>model===6?b.userData.preserveEye:b.name==='Gaze');
    const sample=()=>({hp:enemy.maxHealth,aligned:0,hits:0,critical:0,damage:0,fatal:0});
    const face=sample(),chest=sample(),arena={hits:0,damage:0,landed:0,steps:0,rim:0};
    try{
        if(!eyes.length)throw new Error('Missing eye anchors for '+enemy.name);
        for(let trial=0;trial<100;trial++){
            const a=specimen(model,rank,trial),b=specimen(model,rank,trial);
            recordShot(face,playerShot(a,eyePosition(group,eyes,a)),true);
            const point=b.run.aimPoint(b.enemy,false,new THREE.Vector3());
            recordShot(chest,playerShot(b,point),false);
            const fight=duel({model,rank,trial},true);
            const rim=ArenaSim.rimTrial(fight.matchup,fight.seed,false);
            const hero=rim.fighters[0];
            while(rim.winner===null&&(!hero.uses||hero.tell))ArenaSim.step(rim);
            if(hero.hits)arena.rim++;
            if(!!hero.hits!==!!fight.cast.amount)arena.contrast??=fight.seed;
            arena.hp=fight.hp;
            if(fight.cast.amount)arena.hits++;
            if(fight.cast.sidestep)arena.steps++;
            const hit=fight.log.find(e=>e.amount);
            if(hit){
                arena.landed++;
                arena.damage+=hit.amount;
            }
        }
        return {model,rank,name:enemy.name,power:run.damage,face,chest,arena};
    }finally{
        mesh.skeleton.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
    }
}

function anatomy(rank){
    if(!Number.isInteger(rank)||rank<1||rank>5)throw new RangeError('Unknown evolution');
    const models=DungeonPatterns.primaryModels();
    for(const [i,model] of models.entries()){
        const row=measureForm(model,rank);
        self.postMessage({row,done:i+1,forms:models.length,trials:100,params:String(new URLSearchParams(kit))});
    }
}
