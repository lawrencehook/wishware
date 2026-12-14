/* Quiet routines occupy a pair's own half of the route between posts.
   All locations are world coordinates. No player coordinates enter this module. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.DungeonEcology=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
    'use strict';
    function role(e){
        if(e.caster||e.model===1)return 'moth';
        if(e.model===4||e.tier==='wanderer')return 'forager';
        return e.tier==='sentinel'?'keeper':'stalker';
    }
    function inhabit(e,roost){
        const dx=roost.x-e.x,dz=roost.z-e.z,length=Math.hypot(dx,dz);
        const task=role(e),reach=Math.min(3.5,length-.75);
        e.habitat={roost,role:task,homeX:e.x,homeZ:e.z,phase:0,carrying:false,
            x:e.x+reach*dx/length,z:e.z+reach*dz/length,
            activity:null,wait:0,inspected:0,look:Math.atan2(-dx,-dz)};
    }
    function place(run){
        // Keep the tutorial, mobile patrols and scripted ambushes intact.
        for(const e of run.enemies){
            if(!e.posted||!e.partner||e.id>e.partner||e.encounter||e.crossing)continue;
            const other=run.enemies.find(p=>p.id===e.partner);
            if(!other?.posted||other.encounter||other.crossing)continue;
            const x=(other.x+e.x)*.5,z=(other.z+e.z)*.5;
            const site=run.encounterSite;
            if(site&&Math.hypot(site.x-x,site.z-z)<2)continue;
            if(Math.hypot(x-e.x,z-e.z)<1.3||!run.canStand(x,z,.5)||!run.clearLine(e,other))continue;
            const roles=[role(e),role(other)];
            const kind=roles.includes('moth')?'ember':roles.includes('stalker')?'tracks':'wax';
            const roost={x,z,kind,deliveries:0};
            run.roosts.push(roost);
            inhabit(e,roost);
            inhabit(other,roost);
        }
    }
    function turn(e,angle,dt){
        const delta=angle-e.heading;
        e.heading+=Math.max(-dt*4,Math.min(dt*4,Math.atan2(Math.sin(delta),Math.cos(delta))));
    }
    // Pursuit and investigation own navigation until the animal gets back
    // to its original post. The interruption also drops any carried wax.
    function interrupt(h){
        h.phase=0;h.activity=null;h.carrying=false;
    }
    function idle(run,e,dt){
        const h=e.habitat;
        if(!h.phase){
            if((e.x-h.homeX)**2+(e.z-h.homeZ)**2>.04)return false;
            e.path.length=0;e.think=0;
            h.phase=1;h.wait=.3+(e.id%5)*.34;
        }
        const r=h.roost;
        if(h.phase===1){
            const watch=h.role==='keeper';
            h.activity=watch?'watch':h.role==='forager'?'gather':h.role==='moth'?'circle':'listen';
            turn(e,(watch?e.postHeading:h.look)+.67*Math.sin(run.time*(watch?.88:2)+e.id),dt);
            h.wait-=dt;
            if(h.wait>0||watch&&h.inspected===r.deliveries)return true;
            h.phase=2;
            h.carrying=h.role==='forager';
        }
        if(h.phase===3){
            turn(e,h.look+.24*Math.sin(4*run.time),dt);
            h.wait-=dt;
            if(h.wait>0)return true;
            h.phase=4;
        }
        const out=h.phase===2;
        h.activity=h.carrying?'deliver':h.role==='moth'?'circle':'prowl';
        const dx=(out?h.x:h.homeX)-e.x,dz=(out?h.z:h.homeZ)-e.z;
        const distance=Math.hypot(dx,dz);
        if(distance<.04){
            if(out){
                if(h.carrying){r.deliveries++;h.carrying=false}
                h.inspected=r.deliveries;
                h.phase=3;h.wait=h.role==='moth'?.08:1.2;
                h.activity=h.role==='stalker'?'listen':'feed';
            }else{
                h.phase=1;h.wait=1.2+(e.id%3)*.35;
            }
            return true;
        }
        // Flutter to either side of the route, nose along a scent trail in
        // short bursts, or carry wax at a steady walk. Never cross a closed door.
        const stalk=h.role==='stalker',wing=h.role==='moth';
        const speed=stalk?(.55+.35*Math.sin(run.time*4+e.id)):wing?.9:.65;
        const advance=Math.min(distance,e.speed*dt*speed)/distance;
        const side=wing?Math.min(1,distance)*.95:0;
        const tx=dx-dz*side,tz=dz+dx*side;
        turn(e,Math.atan2(-tx,-tz),dt);
        const x=e.x+tx*advance,z=e.z+tz*advance;
        if(run.canStand(x,z,e.radius)){e.x=x;e.z=z}
        else {interrupt(h);return false}
        return true;
    }
    return {place,idle,interrupt};
});
