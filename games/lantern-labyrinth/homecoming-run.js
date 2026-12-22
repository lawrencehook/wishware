// A fresh first expedition. The spectator and Node use exactly the same pilot
// and combat events. The renderer still owns the queue and the player's save.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(
        require('./campaign-floor'),require('./combat'),require('./dungeon-pilot'),
        require('./maze'),require('./village-ledger'),require('./progress'),require('./trail'),require('./return-jog'));
    else root.HomecomingRun=factory(root.CampaignFloor,root.DungeonCombat,root.DungeonPilot,
        root.MazeWorld,root.VillageLedger,root.DungeonProgress,root.Trail,root.ReturnJog);
})(globalThis,function(Floor,Combat,Pilot,Maze,Ledger,Progress,Trail,ReturnJog){
    'use strict';
    const CELL=3.2,limit=180,dt=1/30;
    const cell=p=>[Math.round(p.x/CELL),Math.round(p.z/CELL)];
    const distance=(p,[x,z])=>Math.hypot(p.x-x*CELL,p.z-z*CELL);
    function outbound(run,target){
        const {grid,start}=run.maze;
        const candidates=target==='guardian'?run.enemies.filter(e=>e.tier==='guardian'&&e.health>0):
            run.chests.filter(c=>c.state!=='open'&&(target!=='guarded'||c.guarded));
        const path=Maze.closestRoute(grid,start,candidates.map(cell));
        if(path.length<2)throw new Error('No path to '+target+' on '+run.maze.seed);
        const goal=path.at(-1);
        const chest=target==='guardian'?null:candidates.find(c=>distance(c,goal)<.01);
        return {route:Maze.smoothRoute(grid,path),goal,chest};
    }
    function mark(seen,u,v){
        for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++)seen.add(i+','+j);
    }
    function returnPath(map,footsteps){
        // A kill can be earned mid-dodge. Return from that exact point and
        // only use grid shortcuts along the walked corridor. A diagonal can
        // leave visited cells disconnected. Allow the cell on either side
        // of the stride for steering. Never jump from one cell to another.
        const here=footsteps.at(-1);
        const seen=new Set();
        let last='';
        for(const [x,z] of footsteps){
            const u=Math.round(x),v=Math.round(z),key=u+','+v;
            if(key===last)continue;
            last=key;
            mark(seen,u,v);
        }
        const path=Trail.fromPosition(map.grid,here,[map.start],seen);
        if(path.length){
            const [x,z]=here,[u,v]=path[0];
            let clear=true;
            const n=Math.max(12,Math.ceil(Math.hypot(u-x,v-z)/.08));
            for(let i=0;i<=n;i++){
                if(!Maze.canStand(map.grid,x+(u-x)*i/n,z+(v-z)*i/n,1,.14)){clear=false;break}
            }
            if(clear)return {route:Maze.smoothRoute(map.grid,[here,...path],seen),retraced:false,seen};
        }
        return {route:footsteps.reverse(),retraced:true,seen};
    }
    function returnStride({grid,seed,start},visited,stats){
        // Keep the pilot's discoveries independent of the spectator's map.
        const markers={grid,seed,start,visited},jog=ReturnJog.create();
        let lastX,lastZ;
        return (run,p,dt,yaw,blocked)=>{
            const x=Math.round(p.x/CELL),z=Math.round(p.z/CELL);
            if(x!==lastX||z!==lastZ){mark(visited,x,z);lastX=x;lastZ=z}
            const trail=blocked?null:Trail.route(markers,p,true);
            const factor=jog.factor(run,p,dt,1,0,yaw,trail,blocked);
            stats.jogging=jog.active;
            if(jog.active)stats.jogSeconds+=dt;
            return factor;
        };
    }
    function create(run,policy='ranger',{target='nearest',limit:seconds=limit,jog=false}={}){
        if(!['ranger','spam'].includes(policy)||!['nearest','guarded','guardian'].includes(target))
            throw new RangeError('Unknown first expedition policy or destination.');
        if(run.depth!==1||run.maze.warehouse||!Number.isFinite(seconds)||seconds<=0)
            throw new RangeError('A first expedition requires floor 1 and a positive time limit.');
        const map=run.maze,{route,goal,chest}=outbound(run,target);
        let pilot=Pilot.create(run,policy,{route,limit:seconds});
        const stats={...pilot.stats,leg:'outbound',found:false,foundAt:null,source:'',outcome:'',
            ambush:false,retraced:false,returnDamage:0,returnDistance:0,distance:0,jogging:false,jogSeconds:0};
        const footsteps=[map.start.slice()];
        const counters=['kills','shots','damage','sweeps','pulses','warnings'];
        let last,previous=null,record=Progress.heritage({},1);
        let span=distance({x:map.start[0]*CELL,z:map.start[1]*CELL},goal);
        function finish(outcome){
            stats.outcome=outcome;
            stats.done=true;
            stats.clear=Number(outcome==='safe');
            stats.timeout=outcome==='timeout';
            if(stats.clear)stats.progress=1;
        }
        function tick(p,delta=dt){
            if(stats.done)return last;
            const index=run.events.length,px=p.x,pz=p.z;
            const step=pilot.tick(p,delta);
            const walked=Math.hypot(px-p.x,pz-p.z);
            stats.distance+=walked;
            stats.seconds+=delta;
            for(const key of counters)stats[key]=(previous?.[key]||0)+pilot.stats[key];
            stats.untouched=Number(!stats.damage);
            if(!previous?.kills)stats.beforeKill=(previous?.beforeKill||0)+pilot.stats.beforeKill;
            const remaining=distance(p,previous?map.start:goal);
            const fraction=Math.min(.99,1-remaining/span);
            stats.progress=Math.max(stats.progress,((previous?1:0)+fraction)/2);
            if(previous){
                stats.returnDamage=stats.damage-previous.damage;
                stats.returnDistance+=walked;
            }else{
                if(walked)footsteps.push([p.x/CELL,p.z/CELL]);
                // Match F in game.js. A guarded chest needs a second interaction
                // after its guards die. A guardian kill can earn the find first.
                if(chest&&remaining<2.4&&run.clearLine(p,chest)&&run.openChest(chest)){
                    stats.ambush=stats.ambush||chest.state==='guarded';
                    if(chest.state==='guarded')stats.leg='ambush';
                }
                for(let i=index;i<run.events.length;i++){
                    const e=run.events[i],next=Ledger.discover(record,0,e);
                    if(next===record)continue;
                    record=next;
                    stats.source=e.type==='kill'?'guardian':'chest';
                    stats.found=true;
                    stats.foundAt=stats.seconds;
                    break;
                }
            }
            stats.health=run.health;
            if(run.health<=0)finish(stats.found?'retained':'noFind');
            else if(stats.found&&distance(p,map.start)<3)finish('safe');
            else if(stats.seconds>=seconds-1e-7)finish('timeout');
            else if(stats.found&&!previous){
                // Replace only the navigator. The same enemies, player, arrows,
                // open doors, cooldowns, spawns and health continue ticking.
                const back=returnPath(map,footsteps);
                previous={...stats};
                stats.leg='return';stats.progress=.5;stats.retraced=back.retraced;
                span=distance(p,map.start);
                pilot=Pilot.create(run,policy,{route:back.route,limit:seconds,
                    strideScale:jog?returnStride(map,back.seen,stats):undefined});
            }
            return last={...step,done:stats.done,clear:stats.clear};
        }
        return {tick,stats,policy,get record(){return record}};
    }
    function trial(policy,seed,options){
        if(!Number.isSafeInteger(seed)||seed<0||seed>=100)throw new RangeError('Expected seed 0–99.');
        const map=Floor.create(Pilot.seed(1,seed),1),run=new Combat.Run(map,1);
        const position={x:map.start[0]*CELL,y:0,z:map.start[1]*CELL};
        const agent=create(run,policy,options);
        while(!agent.stats.done){
            agent.tick(position,dt);
            run.drainEvents();
        }
        return {run,position,stats:agent.stats,record:agent.record};
    }
    // Fork only after the expedition ends. A retained find reaches Bellwick
    // via the ordinary defeat penalty. No branch can affect the first trip.
    function provision({run,record,stats},side,item){
        if(!['safe','retained'].includes(stats.outcome)||!Ledger.ready(record,0))return null;
        const heritage=Ledger.build(record,0,side);
        if(heritage===record)return null;
        const lost=stats.outcome==='retained'?Math.ceil(run.coins*.25):0;
        const hero={heritage,coins:run.coins-lost};
        const town=Ledger.settle(heritage);
        if(!Ledger.pack(hero,item))return null;
        return {hero,town,lost,refill:Ledger.price(hero.heritage,town,item)};
    }
    return {create,trial,provision,limit};
});
