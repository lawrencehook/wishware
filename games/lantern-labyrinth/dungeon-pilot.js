// The headless runner and the in-game spectator use the same actions, map,
// draw time, line tests and health events. The renderer owns event draining.
(function(root,factory){
    if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./arts'),require('./maze'));
    else root.DungeonPilot=factory(root.Arts,root.MazeWorld);
})(typeof globalThis!=='undefined'?globalThis:this,function(Arts,Maze){
    'use strict';
    const CELL=3.2;
    function seed(depth,i){
        return i===0?'rowan-'+depth:'archer-'+i+(depth===1?'':'-'+depth);
    }
    function create(run,policy='spam',{route=Maze.smoothRoute(run.maze.grid,run.entryRoute),limit=120,profile,random,pace=false,rule}={}){
        const advanced=policy==='advanced'||policy==='ranger';
        const arrows=rule!=='arrows',melee=rule!=='melee'&&rule!=='stairsSweep',magic=!['magic','both','stairsChime','stairsBoth'].includes(rule);
        const map=run.maze;
        let draw=0,step=1,retreat,last,engaged=0;
        let lastDodgeShots=-1,emptyDodges=0;
        let noticed=0,react=0,aim=0,high=true,danger=null;
        const warnings=new Set(),motion=new Map();
        const stats={kills:0,shots:0,damage:0,beforeKill:0,warnings:0,seconds:0,clear:0,
            untouched:1,done:false,timeout:false,health:run.health,progress:0,sweeps:0,pulses:0};
        let gap=null,contact=false;
        if(pace)stats.pacing={quiet:0,longest:0,first:null,gaps:[]};
        function track(p,dt,x,z,busy){
            const t=stats.pacing;
            if(busy&&!contact){contact=true;t.first=stats.seconds}
            if((p.x===x&&p.z===z)||busy){gap=null;return}
            if(!gap){
                gap={at:stats.seconds,points:[[x,z],[p.x,p.z]],seconds:0};
                t.gaps.push(gap);
            }
            gap.seconds+=dt;
            const end=gap.points.at(-1);
            end[0]=p.x;end[1]=p.z;
            if(step>1&&p.x===route[step-1][0]*CELL&&p.z===route[step-1][1]*CELL)
                gap.points.push([p.x,p.z]);
            t.quiet+=dt;
            t.longest=Math.max(t.longest,gap.seconds);
        }
        function tick(p,dt){
            if(stats.done)return last;
            const start=run.events.length;
            Arts.tick(run,dt);
            for(const door of map.doors||[])if(!door.open&&Math.hypot(p.x-door.x*CELL,p.z-door.z*CELL)<3){
                door.open=true;
                map.grid.blocked.delete(door.x+','+door.z);
            }
            let target,d=20,near=0,threat,best=20;
            for(const e of run.enemies){
                if(e.health<=0)continue;
                const range=Math.hypot(p.x-e.x,p.z-e.z);
                if(advanced){
                    const m=motion.get(e.id)||{x:e.x,z:e.z,vx:0,vz:0};
                    m.vx=.4*m.vx+.6*(e.x-m.x)/dt;
                    m.vz=.4*m.vz+.6*(e.z-m.z)/dt;
                    m.x=e.x;m.z=e.z;
                    motion.set(e.id,m);
                }
                const priority=profile&&range>4&&e.caster?profile.caster:1;
                if(range<20&&(range*priority<best||range<5)&&run.clearLine(p,e)){
                    if(range*priority<best){target=e;d=range;best=d*priority}
                    if(range<4)near++;
                }
                if(e.tell||e.markClock>0||e.echoClock>0||e.bellClock>0||e.chargePhase==='windup'){
                    warnings.add(e.id);
                    if(!threat&&run.clearLine(p,e))threat=e;
                }
            }
            // A released attack remains visible even if the thrower dies.
            const fire=run.fire;
            if(fire && run.inFire(p)){
                warnings.add(fire.id);
                threat={x:fire.fromX,z:fire.fromZ,ground:true};
            }
            if(profile){
                if(!target)noticed=0;
                else if(!noticed)noticed=run.time+profile.delay;
                if(threat&&!danger)react=run.time+profile.reaction;
                danger=threat;
                if(run.time<react)threat=null;
                if(run.time<noticed)target=null;
            }
            const waypoint=route[Math.min(step,route.length-1)];
            let dx=target?target.x-p.x:waypoint[0]*CELL-p.x;
            let dz=target?target.z-p.z:waypoint[1]*CELL-p.z;
            let dy=0,art=null,radius=0,shot=false;
            const cut=advanced&&melee&&threat&&fire?.kind==='Briars'&&run.inFire(p)&&!run.sweepWait;
            const dispel=advanced&&magic&&threat&&!run.pulseWait&&Arts.canDispel(run,p);
            const gate=run.gate;
            if(gate&&!gate.open&&step===route.length&&!run.sealed){
                const allowed=advanced&&(gate.kind==='pulse'?magic||rule==='stairsChime'||rule==='stairsBoth':melee||rule==='stairsSweep');
                if(allowed){
                    radius=Arts.perform(run,gate.kind,p,Math.atan2(p.x-gate.x,p.z-gate.z));
                    if(radius){
                        art=gate.kind;
                        if(art==='sweep')stats.sweeps++;else stats.pulses++;
                    }
                }else stats.blocked=gate.name;
            }else if(cut||dispel){
                radius=Arts.perform(run,cut?'sweep':'pulse',p,Math.atan2(-dx,-dz));
                if(radius){
                    art=cut?'sweep':'pulse';
                    if(cut)stats.sweeps++;else stats.pulses++;
                    threat=null;
                    if(target?.health<=0)target=null;
                }
            }
            if(target){
                if(advanced&&!art){
                    const m=motion.get(target.id),lead=Math.min(d/32,.45)*(profile?.lead??1);
                    dx+=m.vx*lead;dz+=m.vz*lead;
                    const facing=Math.atan2(-dx,-dz);
                    if(melee&&(!arrows||profile?.build==='melee')&&d<Arts.profile(run,'sweep').radius&&!run.sweepWait)art='sweep';
                    else if(magic&&(!arrows||profile?.build==='magic')&&d<Arts.profile(run,'pulse').radius&&!run.pulseWait)art='pulse';
                    else if(magic&&(near>=2||threat&&!threat.ground&&threat.tier!=='guardian'&&Math.hypot(threat.x-p.x,threat.z-p.z)<4))
                        art='pulse';
                    else if(melee&&d<2.6&&(run.cooldown>0||target.ward))art='sweep';
                    if(art){
                        radius=Arts.perform(run,art,p,facing);
                        if(!radius)art=null;
                        else if(art==='pulse')stats.pulses++;
                        else stats.sweeps++;
                    }
                }
                if(profile){
                    if(!draw&&run.cooldown<=0&&!(run.actionWait>0)){
                        aim=(random()+random()-1)*profile.scatter;
                        high=random()<profile.precision;
                    }
                    const lateral=dx*aim;
                    dx-=dz*aim;dz+=lateral;
                }
                dy=target.height*(advanced&&high?.85:.5)-1.4+1.5*(d/32)**2;
            }
            const yaw=Math.atan2(-dx,-dz),pitch=Math.atan2(dy,Math.hypot(dx,dz));
            run.drawYaw=arrows&&target&&run.cooldown<=0&&!(run.actionWait>0)?yaw:null;
            if(arrows&&target&&run.cooldown<=0&&!(run.actionWait>0)){
                draw+=dt;
                if(draw>=.18){
                    const length=Math.hypot(dx,dy,dz)||1;
                    const first=run.arrows.length;
                    shot=run.shoot({x:p.x,y:1.4,z:p.z},{x:dx/length,y:dy/length,z:dz/length});
                    if(shot){Arts.volley(run,first);stats.shots++}
                    draw=0;
                }
            }else draw=0;
            // A caster just beyond a corner can start a tell on every
            // peek. After repeated empty retreats, hold long enough to fire.
            const attacks=arrows?stats.shots:stats.sweeps+stats.pulses;
            if(attacks!==lastDodgeShots)emptyDodges=0;
            if(advanced&&threat&&!retreat&&(threat.ground||emptyDodges<4)){
                const angle=Math.atan2(threat.z-p.z,threat.x-p.x);
                const side=(profile?.side??1)*Math.PI/2;
                const wide=threat.ground&&fire.radius>3;
                const stride=wide?fire.radius+.3:3;
                for(const turn of wide?[side,-side,Math.PI,0,side/2,-side/2,side*1.5,-side*1.5]:[side,-side,Math.PI]){
                    const x=Math.cos(angle+turn),z=Math.sin(angle+turn);
                    let clear=true;
                    for(let i=1;i<=Math.ceil(stride*10);i++)if(!run.canStand(p.x+x*i/10,p.z+z*i/10,.37)){clear=false;break}
                    if(clear){
                        lastDodgeShots=attacks;emptyDodges++;
                        retreat={x:p.x+x*stride,z:p.z+z*stride,home:{x:p.x,z:p.z},until:run.time+1.5,field:wide?fire:null};
                        break;
                    }
                }
            }
            const prevX=p.x,prevZ=p.z;
            let action=art|| (shot?'Loose arrow':retreat?'Sidestep':target?(arrows?'Aim':'Close distance'):'Advance');
            // After a prolonged exchange the basic pilot closes the gap
            // instead of camping on newly spawned enemies at the far edge.
            engaged=target?engaged+dt:0;
            const holdRange=!arrows?2:advanced?(profile?.range??5):engaged>4?8:16;
            if(step<route.length&&(!target||retreat||d>holdRange)){
                const home=retreat&&(retreat.field?run.fire!==retreat.field:run.time>=retreat.until);
                const goal=retreat?(home?retreat.home:retreat):{x:waypoint[0]*CELL,z:waypoint[1]*CELL};
                const x=goal.x-p.x,z=goal.z-p.z,len=Math.hypot(x,z);
                const stride=run.travelSpeed(p)*dt;
                const scale=Math.min(1,stride/(len||1)),nx=p.x+x*scale,nz=p.z+z*scale;
                if(run.canStand(nx,nz,.32)){
                    p.x=nx;p.z=nz;
                    if(len<=stride){
                        if(!retreat)step++;
                        else if(home)retreat=null;
                    }
                }else if(retreat)retreat.until=0;
            }
            if(pace)track(p,dt,prevX,prevZ,action!=='Advance'||!!threat);
            run.update(dt,p);
            for(let i=start;i<run.events.length;i++){
                const event=run.events[i];
                if(event.type==='kill')stats.kills++;
                if(event.type==='damage'){
                    stats.damage+=event.amount;
                    if(!stats.kills)stats.beforeKill+=event.amount;
                }
            }
            stats.seconds+=dt;
            stats.health=run.health;
            stats.warnings=warnings.size;
            stats.untouched=Number(!stats.damage);
            stats.progress=Math.min(1,(step-1)/(route.length-1));
            stats.clear=Number(run.health>0&&stats.progress===1&&!run.exitLocked);
            stats.timeout=stats.seconds>=limit-1e-7&&run.health>0&&!stats.clear;
            stats.done=!!stats.blocked||!!stats.clear||run.health<=0||stats.timeout;
            return last={yaw,pitch,action,draw:Math.min(1,draw/.18),done:stats.done,clear:stats.clear,target,shot,art,radius};
        }
        return {tick,stats,policy};
    }
    return {create,seed};
});
