// The headless runner and the in-game spectator use the same actions, map,
// draw time, line tests and health events. The renderer owns event draining.
(function(root,factory){
    if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./arts'));
    else root.DungeonPilot=factory(root.Arts);
})(typeof globalThis!=='undefined'?globalThis:this,function(Arts){
    'use strict';
    const CELL=3.2;
    function seed(depth,i){
        return i===0?'rowan-'+depth:'archer-'+i+(depth===1?'':'-'+depth);
    }
    function create(run,policy='spam'){
        const advanced=policy==='advanced'||policy==='ranger';
        const map=run.maze,route=run.entryRoute;
        let draw=0,step=1,retreat,last,engaged=0;
        const warnings=new Set(),motion=new Map();
        const stats={kills:0,shots:0,damage:0,beforeKill:0,warnings:0,seconds:0,clear:0,
            untouched:1,done:false,timeout:false,health:run.health,progress:0,sweeps:0,pulses:0};
        function tick(p,dt){
            if(stats.done)return last;
            const start=run.events.length;
            Arts.tick(run,dt);
            for(const door of map.doors||[])if(!door.open&&Math.hypot(p.x-door.x*CELL,p.z-door.z*CELL)<3){
                door.open=true;
                map.grid.blocked.delete(door.x+','+door.z);
            }
            let target,d=20,near=0,threat;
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
                if((range<d||range<5)&&run.clearLine(p,e)){
                    if(range<d){target=e;d=range}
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
            const waypoint=route[Math.min(step,route.length-1)];
            let dx=target?target.x-p.x:waypoint[0]*CELL-p.x;
            let dz=target?target.z-p.z:waypoint[1]*CELL-p.z;
            let dy=0,art=null,radius=0,shot=false;
            if(target){
                if(advanced){
                    const m=motion.get(target.id),lead=Math.min(d/32,.45);
                    dx+=m.vx*lead;dz+=m.vz*lead;
                    const facing=Math.atan2(-dx,-dz);
                    if(near>=2||threat&&!threat.ground&&threat.tier!=='guardian'&&Math.hypot(threat.x-p.x,threat.z-p.z)<4)
                        art='pulse';
                    else if(d<2.6&&(run.cooldown>0||target.ward))art='sweep';
                    if(art){
                        radius=Arts.perform(run,art,p,facing);
                        if(!radius)art=null;
                        else if(art==='pulse')stats.pulses++;
                        else stats.sweeps++;
                    }
                }
                dy=target.height*(advanced?.85:.5)-1.4+1.5*(d/32)**2;
            }
            const yaw=Math.atan2(-dx,-dz),pitch=Math.atan2(dy,Math.hypot(dx,dz));
            if(target&&run.cooldown<=0&&!(run.actionWait>0)){
                draw+=dt;
                if(draw>=.18){
                    const length=Math.hypot(dx,dy,dz)||1;
                    const first=run.arrows.length;
                    shot=run.shoot({x:p.x,y:1.4,z:p.z},{x:dx/length,y:dy/length,z:dz/length});
                    if(shot){Arts.volley(run,first);stats.shots++}
                    draw=0;
                }
            }else draw=0;
            if(advanced&&threat&&!retreat){
                const angle=Math.atan2(threat.z-p.z,threat.x-p.x);
                for(const turn of [Math.PI/2,-Math.PI/2,Math.PI]){
                    const x=Math.cos(angle+turn),z=Math.sin(angle+turn);
                    let clear=true;
                    for(let i=1;i<=30;i++)if(!run.canStand(p.x+x*i/10,p.z+z*i/10,.32)){clear=false;break}
                    if(clear){
                        retreat={x:p.x+x*3,z:p.z+z*3,home:{x:p.x,z:p.z},until:run.time+1.5};
                        break;
                    }
                }
            }
            let action=art|| (shot?'Loose arrow':retreat?'Sidestep':target?'Aim':'Advance');
            // After a prolonged exchange the basic pilot closes the gap
            // instead of camping on newly spawned enemies at the far edge.
            engaged=target?engaged+dt:0;
            const holdRange=advanced?5:engaged>4?8:16;
            if(step<route.length&&(!target||retreat||d>holdRange)){
                const home=retreat&&run.time>=retreat.until;
                const goal=retreat?(home?retreat.home:retreat):{x:waypoint[0]*CELL,z:waypoint[1]*CELL};
                const x=goal.x-p.x,z=goal.z-p.z,len=Math.hypot(x,z);
                const scale=Math.min(1,run.speed*dt/(len||1)),nx=p.x+x*scale,nz=p.z+z*scale;
                if(run.canStand(nx,nz,.32)){
                    p.x=nx;p.z=nz;
                    if(len<=run.speed*dt){
                        if(!retreat)step++;
                        else if(home)retreat=null;
                    }
                }else if(retreat)retreat.until=0;
            }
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
            stats.clear=Number(run.health>0&&stats.progress===1&&!run.sealed);
            stats.timeout=stats.seconds>=120-1e-7&&run.health>0&&!stats.clear;
            stats.done=!!stats.clear||run.health<=0||stats.timeout;
            return last={yaw,pitch,action,draw:Math.min(1,draw/.18),done:stats.done,clear:stats.clear,target,shot,art,radius};
        }
        return {tick,stats,policy};
    }
    return {create,seed};
});
