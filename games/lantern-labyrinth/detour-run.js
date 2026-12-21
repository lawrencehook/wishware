// Two chests and the far stairs in a single, timed floor 1 expedition.
// The spectator owns the combat event queue. A new route only replaces
// steering, so enemies, doors, equipment, wounds and cooldowns persist.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./dungeon-pilot'),require('./maze'));
    else root.DetourRun=factory(root.DungeonPilot,root.MazeWorld);
})(globalThis,function(Pilot,Maze){
    'use strict';
    const CELL=3.2,limit=120;
    const cell=p=>[Math.round(p.x/CELL),Math.round(p.z/CELL)];
    const distance=(p,[x,z])=>Math.hypot(p.x-x*CELL,p.z-z*CELL);
    const round=n=>+n.toFixed(2);
    function canDescend(run,p){
        // This is the F threshold in game.js. A completed leg to a chest
        // never counts as clearing the floor, even without a guardian.
        return run.health>0&&!run.exitLocked&&distance(p,run.maze.exit)<3;
    }
    function create(run,policy='ranger',{target='nearest',verifyCenter=false}={}){
        if(!['spam','ranger'].includes(policy)||!['nearest','guarded'].includes(target)||
            run.depth!==1||run.maze.warehouse)throw new RangeError('Choose a first-floor pilot and chest route.');
        const map=run.maze;
        const stats={seconds:0,ticks:0,shots:0,sweeps:0,pulses:0,kills:0,damage:0,interactions:0,
            health:run.health,pickups:[],leg:'first',progress:0,outcome:'',done:false,
            clear:false,center:false,timeout:false};
        let last,arrival,result,pilot,route,goal,chest,span;
        function readings(p){
            const {ticks,seconds,shots,sweeps,pulses,damage,interactions}=stats;
            return {ticks,seconds:round(seconds),shots,sweeps,pulses,damage,interactions,
                hp:run.health,coins:run.coins,xp:run.archeryXP,relic:run.relic,
                guardianAlive:run.enemies.some(e=>e.tier==='guardian'&&e.health>0),
                exitDistance:distance(p,map.exit)};
        }
        function navigate(p){
            const leg=stats.pickups.length;
            const choices=run.chests.filter(c=>c.state!=='open'&&(leg>0||c.guarded===(target==='guarded')));
            const path=Maze.closestRoute(map.grid,cell(p),leg===2?[map.exit]:choices.map(cell));
            if(!path.length)throw new Error('No detour path on '+map.seed+' leg '+leg);
            goal=path.at(-1);
            chest=leg===2?null:choices.find(c=>distance(c,goal)<.01);
            if(leg<2&&!chest)throw new Error('No chest at route endpoint');
            span=Math.max(.01,distance(p,goal));
            if(leg)path.unshift([p.x/CELL,p.z/CELL]);
            route=Maze.smoothRoute(map.grid,path);
            pilot=Pilot.create(run,policy,{route,limit:limit-stats.seconds});
        }
        function interact(p){
            if(distance(p,goal)>=2.4||!run.clearLine(p,chest)||
                chest.guards.some(id=>run.enemies.some(e=>e.id===id&&e.health>0)))return '';
            if(!run.openChest(chest))throw new Error('Rejected F interaction on '+map.seed);
            stats.interactions++;
            if(chest.state==='guarded'){
                stats.leg='ambush';
                return 'Wake the chest guards';
            }
            stats.pickups.push({index:run.chests.indexOf(chest),guarded:chest.guarded,
                at:stats.ticks,reward:chest.reward});
            stats.leg=stats.pickups.length===1?'second':'exit';
            stats.progress=stats.pickups.length/3;
            pilot=null;
            return 'Claim treasure · '+stats.pickups.length+'/2';
        }
        function tick(p,dt=1/30){
            if(stats.done)return last;
            if(!pilot)navigate(p);
            const start=run.events.length;
            const step=pilot.tick(p,dt);
            stats.ticks++;stats.seconds+=dt;
            stats.shots+=Number(step.shot);
            stats.sweeps+=Number(step.art==='sweep');
            stats.pulses+=Number(step.art==='pulse');
            for(let i=start;i<run.events.length;i++){
                const event=run.events[i];
                if(event.type==='damage')stats.damage+=event.amount;
                if(event.type==='kill')stats.kills++;
            }
            const fraction=Math.min(.99,1-distance(p,goal)/span);
            stats.progress=Math.max(stats.progress,(stats.pickups.length+fraction)/3);
            let action=step.action;
            if(run.health>0&&chest){
                action=interact(p)||action;
                // Without a guardian, hold this waypoint during an ambush.
                // This keeps the pilot fighting instead of treating the lid
                // as an open exit. Every stationary tick costs combat time.
                if(chest.state==='guarded'&&Math.round(pilot.stats.progress*(route.length-1))>=route.length-2)
                    route.push(route.at(-1));
            }else if(!chest&&canDescend(run,p)){
                // A report may keep walking to compare the stricter center
                // condition. The actual outcome is frozen at the first F.
                arrival??=readings(p);
                stats.center=!!step.clear&&distance(p,map.exit)<1e-6;
            }
            stats.health=run.health;
            if(run.health<=0||stats.seconds>=limit-1e-7||arrival&&(!verifyCenter||stats.center)){
                stats.done=true;
                stats.clear=!!arrival;
                stats.timeout=!arrival&&run.health>0;
                stats.outcome=arrival?'clear':stats.timeout?'timeout':'defeat';
                if(arrival)stats.progress=1;
                result=arrival||readings(p);
            }else if(pilot&&step.done)throw new Error('Pilot stopped short on '+map.seed+' leg '+stats.leg);
            return last={...step,action,done:stats.done,clear:stats.clear};
        }
        return {tick,stats,policy,get result(){return result}};
    }
    return {create,canDescend,limit};
});
