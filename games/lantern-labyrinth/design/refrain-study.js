// node design/refrain-study.js
// Compare responses on 100 real floor 5 casts that would catch the Ranger.
// This is conditional on standing in the band when the warning appears.
// Report the number of starts separately from the matched response count.
'use strict';
const {create}=require('../campaign-floor');
const {Run}=require('../combat');
const {checkpoint}=require('../campaign-replay');
const Pilot=require('../dungeon-pilot');
const Arts=require('../arts');
const dt=1/30, sample=100;

function respond({run,x,z},mode,delay){
    const player={x,z,y:0},band=run.fire,start=run.time;
    const distance=Math.hypot(band.x-x,band.z-z);
    const dx=(band.x-x)/distance,dz=(band.z-z)/distance;
    if(mode==='nearest')mode=distance<(band.inner+band.radius)/2?'in':'out';
    const across=mode==='side';
    const forward=mode==='in'||across?1:mode==='out'?-1:0;
    let hit=false,cast=false,dispelled=false,escaped=false;
    // Other creatures continue to move and strike. Count only damage
    // from this bronze band, and report overall survival separately.
    const hurt=run.hurtPlayer.bind(run);
    run.hurtPlayer=(enemy,amount)=>{
        const hp=run.health;
        hurt(enemy,amount);
        if(enemy===band&&hp>run.health)hit=true;
    };
    while(run.health>0&&run.fire===band&&run.time-start<3){
        Arts.tick(run,dt);
        if(run.time-start>=delay-1e-8){
            if(mode==='chime'&&!cast)cast=!!Arts.perform(run,'pulse',player,0);
            // Hold the initial direction. Stop before crossing the guardian.
            if(forward && (mode!=='in'||Math.hypot(band.x-player.x,band.z-player.z)>1.65)){
                const travel=run.travelSpeed(player)*dt*forward;
                const nx=player.x+(across?-dz:dx)*travel;
                const nz=player.z+(across?dx:dz)*travel;
                if(run.canStand(nx,nz,.32)){player.x=nx;player.z=nz}
            }
        }
        escaped=!run.inFire(player);
        run.update(dt,player);
        if(run.drainEvents().some(e=>e.type==='dispel'&&e.kind===band.kind))dispelled=true;
    }
    return {hit,dispelled,escaped:escaped&&!dispelled,alive:run.health>0};
}

function firstMark(index){
    const map=create(Pilot.seed(5,index),5),run=new Run(map,5);
    const player={x:map.start[0]*3.2,z:map.start[1]*3.2,y:0};
    const agent=Pilot.create(run,'ranger');
    for(let j=0;j<121*30;j++){
        const frame=agent.tick(player,dt);
        run.drainEvents();
        if(frame.done)break;
        if(run.fire?.kind!=='Refrain'||!run.inFire(player))continue;
        const {x,z}=player;
        return {distance:Math.hypot(x-run.fire.x,z-run.fire.z),saved:checkpoint({run,x,z})};
    }
}

function study(){
    const rows=[];
    for(const delay of [.25,.9])for(const mode of ['wait','nearest','in','out','side','chime']){
        if(delay===.9&&['wait','chime'].includes(mode))continue;
        rows.push({mode,delay,hit:0,dispelled:0,escaped:0,alive:0});
    }
    let starts=0,eligible=0,totalDistance=0;
    while(eligible<sample){
        if(starts===sample*3)throw Error('Too few marked players for a matched study');
        const mark=firstMark(starts++);
        if(!mark)continue;
        eligible++;
        totalDistance+=mark.distance;
        for(const row of rows){
            const response=respond(mark.saved.restore(),row.mode,row.delay);
            for(const key of Object.keys(response))row[key]+=Number(response[key]);
        }
    }
    return {eligible,starts,meanDistance:+(totalDistance/eligible).toFixed(2),rows};
}

if(require.main===module){
    const {rows,...summary}=study();
    console.log(summary);
    console.table(rows);
}
module.exports={study};
