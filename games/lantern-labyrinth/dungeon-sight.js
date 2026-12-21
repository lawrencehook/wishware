// Optional bow and camera constraint for a trial. The regular Ranger, arrow
// control and campaign profiles keep their existing targeting policy.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.DungeonSight=factory();
})(globalThis,function(){
    'use strict';
    const aspects={keys:Infinity,wide:16/9,narrow:390/844};
    const names={reference:'Reference',keys:'Turn limit',wide:'Wide view',narrow:'Portrait view'};
    const fov=68,turn=1.8,tilt=.82;
    // Very tall displays used to cut both flanking enemies in half.
    // Widen the lens below ~0.60 aspect. Cap vertical distortion on split screens.
    const vertical=aspect=>Math.max(fov,Math.min(86,
        Math.atan(Math.tan(22*Math.PI/180)/Math.max(.01,aspect))*360/Math.PI));
    const half=aspect=>Math.atan(Math.tan(vertical(aspect)*Math.PI/360)*aspect);
    const delta=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
    const clamp=(v,b)=>Math.min(b,Math.max(-b,v));
    function start(run){
        const [sx,sz]=run.maze.start,[tx,tz]=run.entryRoute[4];
        return {yaw:Math.atan2(sx-tx,sz-tz),pitch:-.025};
    }
    // Use the horizontal camera opening. A target whose silhouette just
    // grazes the edge still counts. Walls are checked separately in the pilot.
    function within(yaw,angle,p,e){
        if(angle>=Math.PI)return true;
        const x=p.x-e.x,z=p.z-e.z,range=Math.hypot(x,z);
        if(range<=e.radius)return true;
        return Math.abs(delta(Math.atan2(x,z),yaw))<=angle+Math.asin(e.radius/range);
    }
    function create(run,id){
        if(!Object.hasOwn(aspects,id))return null;
        const angle=id==='keys'?Math.PI:half(aspects[id]);
        const lens={...start(run),id,angle,ready:false,holding:0,turning:0};
        let alert=0,bearing;
        lens.sees=(p,e)=>within(lens.yaw,angle,p,e);
        // An off-screen warning can prompt a turn. Give the bow no target
        // coordinates from it. The bearing is quantized like the HUD arrow.
        lens.hear=(p,e)=>{
            if(alert>0||angle===Math.PI)return;
            const step=Math.PI/4,desired=Math.atan2(p.x-e.x,p.z-e.z);
            bearing=lens.yaw+step*Math.round(delta(desired,lens.yaw)/step);
            alert=Math.abs(delta(bearing,lens.yaw))/turn+.3;
        };
        lens.aim=(dt,target,yaw,pitch)=>{
            if(target)alert=0;
            else if(alert>0){
                yaw=bearing;
                alert=Math.max(0,alert-dt);
            }
            const horizontal=delta(yaw,lens.yaw),vertical=clamp(pitch,1.35)-lens.pitch;
            lens.ready=Math.abs(horizontal)<=dt*turn&&Math.abs(vertical)<=dt*tilt&&Math.abs(pitch)<=1.35;
            lens.yaw+=clamp(horizontal,dt*turn);
            lens.pitch+=clamp(vertical,dt*tilt);
            if(target&&!lens.ready)lens.turning+=dt;
        };
        return lens;
    }
    return {names,aspects,fov,vertical,half,turn,tilt,start,within,create};
});
