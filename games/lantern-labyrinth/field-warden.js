// A Warden can lend a mirror on the far side of the Silent bell. The shield is a
// response to a visible lane, with the same recharge and lost Chime as in
// Ranger Studio. Neither a normal Ranger nor a replay acquires it implicitly.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./ranger-builds'));
    else root.FieldWarden=factory(root.RangerBuilds);
})(globalThis,function(Builds){
    'use strict';
    const warden=Builds.resolve('warden'),duration=.68;
    class Mirror {
        get cooldown(){return warden.reflectLane}
        raised=-Infinity;
        deflected=-Infinity;
        readyUntil=-Infinity;
        face(p,yaw){
            this.x=p.x;this.z=p.z;
            this.dx=-Math.sin(yaw);this.dz=-Math.cos(yaw);
        }
        covers(e){
            const t=e.tell;
            if(!t?.lane)return false;
            const x=(t.fromX??e.x)-this.x,z=(t.fromZ??e.z)-this.z;
            const d=Math.hypot(x,z);
            return d>.01&&x*this.dx+z*this.dz>=d*.5;
        }
        timing(run,e){
            if(!this.covers(e))return '';
            const left=e.tell.remaining;
            if(this.up(run)&&run.time+left<=this.raised+duration+1e-9)return 'Hold Fire';
            if(this.primed(run))return 'Sidestep and Fire';
            if(left>duration||run.pulseWait>0||run.actionWait>0)return '';
            return this.touch?'Tap Guard':'R to guard';
        }
        raise(run,p,yaw){
            if(!run.depth||run.health<=0||run.pulseWait>0||run.actionWait>0)return false;
            this.face(p,yaw);
            this.raised=run.time;
            run.actionWait=duration;
            run.pulseWait=this.cooldown;
            return true;
        }
        up(run){return this.deflected<this.raised && run.time-this.raised<=duration+1e-9}
        intercept(run,e){
            if(!this.up(run)||!this.covers(e))return false;
            this.deflected=run.time;
            this.readyUntil=run.time+.9;
            run.actionWait=0;
            run.cooldown=0;
            run.events.push({type:'deflect',id:e.id});
            return true;
        }
        primed(run){return run.time<this.readyUntil}
        hint(run){
            if(!this.lesson)return '';
            if(this.up(run))return this.touch?'Mirror up · Hold Fire':'Mirror up · Hold J or left click';
            if(this.primed(run))return this.touch?'Hold Fire':'Hold J or left click';
            if(this.deflected>=0)return 'Clear the second line';
            return this.touch?'Face Hunter · Tap Guard':'Face Hunter · R to guard';
        }
        release(run,volley){
            if(!this.primed(run))return;
            this.readyUntil=-Infinity;
            // Arrows can hit and expire in the same tick. Keep just this
            // volley until scoring, so a follow-up hit cannot earn credit.
            run.events.push({type:'returnFire',arrows:run.arrows.filter(a=>a.volley===volley)});
        }
    }
    // The player can revisit the entrance. No switching in a fight or
    // freeing the shared action slot while its current art is recharging.
    // The Skills panel hides an absent rack, shows the reason when
    // locked and enables the button when the message is empty.
    function rack(run,atStairs){
        if(!run||(run.depth!==4&&run.depth!==5)||run.health<=0||run.maze?.warehouse)return;
        if(!atStairs)return 'Visit the entrance stairs to switch.';
        if(run.fire||run.arrows?.length||run.enemies.some(e=>e.health>0&&
            (e.tell||e.chargePhase==='rush'||e.echoClock>0||e.markClock>0||e.bellClock>0||e.alert>0)))
            return 'Finish the fight before switching.';
        if(run.pulseWait>0||run.actionWait>0)return 'Wait for your art to recharge.';
        return '';
    }
    function equip(run){
        if(!run.depth||run.mirror)return false;
        run.mirror=new Mirror();
        return run.mirror;
    }
    function begin(drill,run,p,yaw,e){
        const mirror=equip(run);
        mirror.lesson=true;
        const cast=e.tell,started=run.time;
        mirror.face(p,yaw);
        let result,caught,shot,damage=0;
        function finish(won,line,advice){
            result={won,line,damage,seconds:run.time-started,advice};
        }
        function observe(event){
            if(result)return;
            if(event.type==='deflect'&&event.id===e.id)caught=true;
            if(event.type==='returnFire'&&caught)shot=event.arrows;
            if(event.type==='hit'&&event.id===e.id&&shot?.some(a=>a.hitIds.has(e.id)))
                finish(true,'Hook caught · Shot returned','The mirror only catches one line. You’ll need Chime again for a ground spell.');
            if(event.type==='damage'){
                damage+=event.amount;
                finish(false,'Hit for '+damage+' HP',caught?'Hold Fire during the block. Your next arrow leaves early.':
                    'Face the Hunter. Raise the shield while the line is lit.');
            }
        }
        function tick(){
            if(!result){
                if(!caught&&e.tell!==cast)
                    finish(false,'The hook missed the shield','Keep your feet on the line. Face the Hunter and raise the mirror.');
                else if(caught&&!shot&&!mirror.primed(run))
                    finish(false,'The bow lost its charge','Hold Fire as the shield catches the hook.');
                else if(shot&&!shot.some(a=>run.arrows.includes(a)))
                    finish(false,'The arrow missed','Aim at the Hunter while the mirror is up.');
                else if(run.time-started>4)
                    finish(false,'The moment passed','Guard first, then hold Fire.');
            }
            return result;
        }
        return {observe,tick,get result(){return result},
            get goal(){return shot?'Second hook incoming':caught?'Return the shot':mirror.up(run)?'Catch the hook':drill.goal}};
    }
    return {equip,begin,duration,rack};
});
