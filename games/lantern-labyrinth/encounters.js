// A site spends existing bodies from the floor budget. Do not roll the
// combat random stream or spawn reinforcements after the player arrives.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.DungeonEncounters=factory();
})(globalThis,function(){
    'use strict';
    const CELL=3.2;
    function moveTo(e,x,z){
        e.x=x*CELL;e.z=z*CELL;e.patrol=[x,z];
    }
    function place(run){
        if(!run.maze.concept||run.maze.warehouse)return;
        const at=(x,z)=>run.enemies.find(e=>e.posted&&e.patrol[0]===x&&e.patrol[1]===z);
        const rovers=run.enemies.filter(e=>!e.posted&&!e.pattern&&e.tier!=='guardian');
        const station=(kind,x,z,lead,guard)=>{
            run.encounterSite={kind,x:x*CELL,z:z*CELL,lead:lead.id,guard:guard.id,triggered:false};
            lead.encounter=kind;
            guard.encounter='reserve';
        };
        if(run.intro){
            // A free scarab crosses the shelf on its way off watch.
            // Leave the bridges intact and frame both animals from the
            // stairs. The lookout can still be shot down the right lane.
            const shift=rovers.find(e=>e.tier==='sentinel'&&!e.crossing);
            const scout=run.enemies[0];
            if(shift&&scout.tier==='wanderer'){
                scout.x+=CELL*.65;
                shift.x=7.17*CELL;
                shift.z=40.36*CELL;
                shift.patrol=[6,40];
                shift.path=[shift.patrol];
                shift.think=2;
                shift.heading=Math.atan2(1.17,.36);
            }
            // The lookout walks out onto the exposed span. The scarab
            // stays on the inside bend, out of detection range during the call.
            const lookout=at(29,32),scarab=at(29,30);
            if(!lookout||!scarab)return;
            station('junction',29,32,lookout,scarab);
            lookout.x=27*CELL;
        }else if(run.depth===2&&run.maze.layoutId==='layout-02'){
            // At the first spring the sentry takes the front of the pair.
            // Keep the original pair and both of its clear standing places.
            const spring=run.maze.rooms.find(r=>r.kind==='cistern');
            const keeper=spring&&run.enemies.find(e=>e.watch&&e.tier==='wanderer'&&
                spring.cells.some(([x,z])=>x===e.patrol[0]&&z===e.patrol[1]));
            const sentry=keeper&&run.enemies.find(e=>e.id===keeper.partner&&e.tier!=='wanderer');
            if(sentry){
                const approach={x:12*CELL,z:22*CELL};
                const gap=e=>Math.hypot(e.x-approach.x,e.z-approach.z);
                if(gap(sentry)>gap(keeper))for(const key of ['patrol','x','z','heading','postHeading']){
                    [keeper[key],sentry[key]]=[sentry[key],keeper[key]];
                }
            }
            const moth=at(38,26),guard=rovers.find(e=>e.patrol.join(',')==='39,29')||rovers.find(e=>e.tier==='hunter')||rovers[0];
            if(!moth||!guard)return;
            station('alcove',38,26,moth,guard);
            moveTo(guard,39,29);
            guard.heading=0;
        }else if(run.depth===3&&run.maze.layoutId==='layout-01'){
            const pup=run.enemies.find(e=>e.model===4);
            // Reassign a rover to the pup's old watch. Restore both ends
            // of the pair so an arrow there cannot alarm the distant den.
            if(!pup||!pup.posted||rovers.length<2)return;
            // Prefer the residents already occupying either nest cell.
            const priority=e=>e.patrol.join(',')==='21,37'||e.patrol.join(',')==='23,42'?0:e.tier==='wanderer'?1:2;
            const [replacement,guard]=rovers.sort((a,b)=>priority(a)-priority(b));
            const mate=run.enemies.find(e=>e.id===pup.partner);
            // Clear each slot in place so the actor keeps its movement fields.
            for(const key of ['patrol','x','z','heading','postHeading','posted','partner','watch','flank']){
                replacement[key]=pup[key];
                pup[key]=undefined;
            }
            if(mate)mate.partner=replacement.id;
            station('spiral',21,38,pup,guard);
            moveTo(pup,21,37);pup.heading=0;
            moveTo(guard,23,42);guard.heading=0;
        }
    }
    function act(run,e,dt,player,visible,distance){
        if(!e.encounter)return false;
        const site=run.encounterSite;
        if(site.triggered||site.ended)return false;
        if(e.encounter==='junction'){
            if(e.called){
                const scarab=run.enemies.find(a=>a.id===site.guard);
                site.triggered=!!scarab?.search;
                site.ended=true;
            }
            // A short beat on the bridge, then a return to the lantern.
            if(e.alert||e.search||e.stagger)site.awake=true;
            if(site.awake||site.ended)return false;
            const goal=(Math.floor(run.time/6)%2?29:27)*CELL;
            const dx=goal-e.x,step=Math.sign(dx)*Math.min(Math.abs(dx),dt*e.speed);
            if(step&&run.canStand(e.x+step,e.z,e.radius))e.x+=step;
            e.heading=step?Math.atan2(-step,0):Math.PI/2;
            return true;
        }
        if(e.encounter==='alcove'){
            site.marked=!!e.markClock;
            return false;
        }
        if(e.encounter==='reserve'){
            if(site.kind==='junction')return false;
            if(e.alert||e.search||e.stagger){
                site.ended=true;site.warning=false;
                return false;
            }
            if(site.kind==='alcove'&&(run.fire?.id===site.lead||site.marked)){
                // The flash summons a sentry to the mouth of the side
                // tunnel. It still has to find the Ranger itself.
                run.investigate(e,[38,26]);
                site.triggered=true;
                return false;
            }
            if(site.kind==='spiral'&&site.warning&&!run.enemies.some(a=>a.id===site.lead&&a.health>0)){
                site.warning=false;site.ended=true;
            }
            return true;
        }
        if(e.encounter!=='spiral')return false;
        // On first contact the pup bolts toward the wax nest. Hitting it
        // commits it to the fight here and prevents the call.
        if(e.health<e.maxHealth||e.stagger||e.provoked||visible&&distance<2){
            site.ended=true;site.warning=false;
            return false;
        }
        if(!visible&&!site.warning)return true;
        site.warning=true;
        const step=Math.min(site.z-e.z,dt*e.speed);
        if(step>.001&&run.canStand(e.x,e.z+step,e.radius)){
            e.heading=Math.PI;e.z+=step;
            return true;
        }
        const guard=run.enemies.find(a=>a.id===site.guard&&a.health>0);
        if(guard&&!guard.alert&&!guard.search&&run.clearLine(e,guard)){
            run.investigate(guard,[21,38]);
            site.triggered=true;
        }
        site.ended=true;site.warning=false;
        return false;
    }
    return {place,act};
});
