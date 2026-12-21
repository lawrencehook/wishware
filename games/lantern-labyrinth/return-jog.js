// Shared by manual movement and first-homecoming replays. Call only after
// opting in with a find in hand. The trail owns routing and fog of war.
(function(root){
    'use strict';
    const CELL=3.2;
    function clear(run,p){
        if(run.depth<=0||run.maze.warehouse||run.health<=0||p.y>.05||run.tonguePull||
            run.fire||run.arrows.length||run.actionWait>0||run.cooldown>0||
            run.drawYaw!=null||run.hitGraceUntil>run.time)return false;
        const start=run.maze.start;
        if((start[0]*CELL-p.x)**2+(start[1]*CELL-p.z)**2<6*6)return false;
        for(const door of run.maze.doors){
            if(!door.open&&(door.x*CELL-p.x)**2+(door.z*CELL-p.z)**2<5*5)return false;
        }
        for(const e of run.enemies){
            if(e.health<=0)continue;
            if(e.alert>0||e.search||e.tell||e.signal||e.dash||e.beat||
                e.chargePhase&&e.chargePhase!=='idle'||e.echoClock>0||e.markClock>0||e.bellClock>0)return false;
            // Keep a buffer even around blind corners. Visible ranged
            // threats stop the jog before the pilot could acquire a target.
            const d2=(e.x-p.x)**2+(e.z-p.z)**2;
            if(d2<14*14||d2<22*22&&run.clearLine(p,e))return false;
        }
        return true;
    }
    function create(){
        let clock=0;
        function reset(){clock=0;return 1}
        function factor(run,p,dt,forward,strafe,yaw,trail,blocked=false){
            if(blocked||!trail?.home||forward<.9||Math.abs(strafe)>.1||!(dt>0&&dt<=.1))return reset();
            const next=trail.cells[2]||trail.cells[1];
            if(!next)return reset();
            const x=next[0]*CELL-p.x,z=next[1]*CELL-p.z;
            if(!(-Math.sin(yaw)*x-Math.cos(yaw)*z>.92*Math.hypot(x,z))||!clear(run,p))return reset();
            // Every interruption requires a fresh stretch of safe movement.
            clock+=dt;
            return 1+.6*Math.max(0,Math.min(1,(clock-1.5)/.4));
        }
        return {factor,reset,get active(){return clock>1.5}};
    }
    const api={create};
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.ReturnJog=api;
})(globalThis);
