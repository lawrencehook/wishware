// A deterministic animation sample, not a win-rate trial. Feed the same
// living enemy through combat and the field pose controller in tick order.
// Seek by replaying its recorded rig commands, never interpolating portraits.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./combat'),require('./warehouse'));
    else root.TellCapture=factory(root.DungeonCombat,root.Warehouse);
})(globalThis,function(Combat,Warehouse){
    'use strict';
    const hz=30;
    const seconds=ticks=>ticks/hz;
    const meters=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

    // In the game e.tell changes in place, then is removed at release. The
    // pose controller needs that last zero to distinguish an interrupted cast.
    function recorder(fields){
        let args,previous,stride=0;
        const rig={step(t,action,phase,m){
            const motion=m&&typeof m==='object'?{
                phase:m.phase,forward:m.forward,side:m.side,turn:m.turn,word:m.word,
                focus:m.focus,lookX:m.lookX,lookY:m.lookY
            }:m;
            args=[t,action,phase,motion];
        }};
        return (e,time,player)=>{
            const clock=time+e.id*1.57;
            if(e.model===6)fields.poseFrog(rig,e,clock);
            else if(fields.expressive.has(e.model))fields.poseCreature(rig,e,clock+e.id*.71,player);
            else rig.step(clock);
            const travel=previous?meters(e,previous):0;
            stride+=(e.tier==='sentinel'?13:7)*travel/e.height;
            const winding=e.markClock>0?1-e.markClock/Combat.MARK_DELAY:
                e.bellClock>0?1-e.bellClock/Combat.BELL_DELAY:e.tell?1-e.tell.remaining/e.tell.duration:
                e.chargePhase==='windup'?1-e.chargeClock/.75:0;
            const floating=e.tier==='hunter'||e.tier==='wanderer';
            const sway=floating?.025*Math.sin(clock*3.6):travel>.00001?.02*Math.abs(Math.sin(stride)):0;
            // Root transforms in game.js animateEnemy sit outside the skin.
            previous={model:e.model,x:e.x,z:e.z,heading:e.heading,pose:args,eyeX:player.x,eyeZ:player.z,tier:e.tier,caster:e.caster,
                time,signal:e.signal,markClock:e.markClock,markX:e.markX,markZ:e.markZ,bellClock:e.bellClock,
                swing:travel>.00001?Math.sin(stride):0,moving:travel>.00001,strike:Math.max(0,(e.attack-1)*4),
                tell:e.tell&&{...e.tell},charge:e.chargePhase,chargeClock:e.chargeClock,
                ward:!!e.ward,lift:e.attackLift||0,sway,winding,
                pitch:e.chargePhase==='rush'?-.12:-.055*Math.max(0,(e.attack-1)*4),
                scale:e.chargePhase==='windup'?1-.065*winding:1};
            return previous;
        };
    }
    function counter(t){
        if(t.word==='signal')return 'Break sight before a Sentinel answers.';
        if(t.word==='bell')return 'Step outside the bell or interrupt with a headshot.';
        if(t.word==='brand')return 'Leave the violet ring or hit the moth.';
        if(t.word==='charge')return 'Step sideways before the rush.';
        if(t.low)return 'Jump as the low mark lands.';
        if(t.inner)return 'Stay inside the hollow center.';
        if(t.lane)return t.word==='tongue'?'Sidestep the tongue to avoid the pull.':'Move across the lane.';
        if(t.word==='guard')return 'Back out of the shield bash.';
        return 'Leave the marked ground.';
    }
    function capture(fields,model,rank){
        // The amber Hunter has contact damage but no timed opening warning.
        if(model===34&&rank===1)return null;
        const native=rank===1&&[33,36,37].includes(model);
        const run=new Combat.Run(Warehouse.map(),1);
        const lookout=native&&model===33;
        if(lookout)run.intro=true;
        run.serial=(model-1)*5+rank-1;
        const e=run.spawnStudy(model,rank,[12,12]);
        run.duel=e;
        e.heading=Math.PI;
        const start=lookout?8:Math.min(8,e.notice-.3);
        const player={x:e.x,y:0,z:e.z+start};
        const actor={model,rank,native,tier:e.tier,height:e.height,radius:e.radius,caster:e.caster,x:e.x,z:e.z};
        const frames=[],beats=[],record=recorder(fields);
        let end;
        for(let i=0;i<15*hz;i++){
            // Enter sight once to trigger the floor-one lookout signal.
            if(lookout)player.z=Math.max(actor.z+e.notice-.1,player.z-3.6/hz);
            // No movement input. The frog can still reel the Ranger in
            // across the clear floor, exactly as in game.js move().
            if(run.tonguePull){
                const pull=run.tonguePull,share=Math.min(1/hz,Math.max(0,pull.end-run.time))/.25;
                player.x+=pull.x*share;player.z+=pull.z*share;
                if(run.time+1/hz>=pull.end)run.tonguePull=null;
            }
            run.update(1/hz,player);
            const sample=record(e,run.time,player);
            sample.aim=run.hitVolumes(e,false);
            sample.stillAim=run.hitVolumes(e,true);
            frames.push(sample);
            const warning=e.tell||(e.chargePhase==='windup'?{word:'charge',duration:.75,lane:true}:
                e.signal?{word:'signal',duration:.95}:e.bellClock?{word:'bell',duration:Combat.BELL_DELAY}:
                e.markClock?{word:'brand',duration:Combat.MARK_DELAY}:null);
            const previous=beats.at(-1);
            if(warning&&(!previous||previous.release!=null)){
                beats.push({word:warning.word,at:i,duration:warning.duration,
                    range:meters(e,player),response:counter(warning)});
            }else if(!warning&&previous&&previous.release==null)previous.release=i;
            if(end==null&&((e.sequence&&!e.dash)||e.chargePhase==='recover'||(native&&previous?.release!=null))){
                end=Math.max(i,beats.at(-1).release+7);
            }
            if(end!=null&&i>=end+15)break;
        }
        const first=beats[0];
        if(!first||end==null||beats.at(-1).release==null)return null;
        // Compare the first warning and strike, then show recovery only
        // once the *entire* combination ends. Recasts are not safe windows.
        const marks=[first.at-1,Math.round(first.at+.75*(first.release-first.at)),first.release+3,end+4];
        const offset=Math.max(0,first.at-10);
        for(const beat of beats){beat.at-=offset;beat.release-=offset}
        return {actor,player,start,frames:frames.slice(offset),beats,marks:marks.map(t=>t-offset),end:end-offset};
    }
    function phase(clip,tick){
        if(tick<clip.beats[0].at)return 'Approach';
        if(tick>=clip.end)return 'Recovery';
        const beat=clip.beats.findLast(b=>b.at<=tick);
        return tick<beat.release?'Wind-up · '+beat.word:'Release · '+beat.word;
    }
    // Compare masks at a fixed scale, excluding floor graphics and color.
    // Union normalizes for body size. Cropped pixels invalidate a reading.
    function outline(data,w,h){
        const stride=4*w;
        let union=0,change=0;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const a=4*(y*stride+x)+3;
            const first=data[a]>=128,second=data[a+w*4]>=128;
            if(!first&&!second)continue;
            if(x===0||x===w-1||y===0||y===h-1)return null;
            union++;
            if(first!==second)change++;
        }
        return union?change/union:null;
    }
    return {capture,phase,outline,hz,seconds};
});
