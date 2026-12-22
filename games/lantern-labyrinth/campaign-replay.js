// A takeover link is a campaign recipe and an exact 30 Hz tick. The game
// reconstructs it locally, so no untrusted actor or map data enter a Run.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./campaign-pilot'));
    else root.CampaignReplay=factory(root.CampaignPilot);
})(globalThis,function(Pilot){
    'use strict';
    const hz=30,max=2*60*60*hz;
    const builds=['balanced','archery','melee','magic','population'];
    function available(sim){
        return sim.phase==='dungeon' && sim.last && !sim.done && sim.run.health>0 &&
            sim.totals.seconds<=max/hz;
    }
    // Detect an out-of-date clip when combat or route rules change. The
    // identifying fields are compared only. They never set game values.
    function mark(sim){
        const r=sim.run,p=sim.player;
        const standing=r.enemies.filter(e=>e.health>0);
        return [sim.depth,sim.totals.deaths,r.health,r.bowLevel,Math.round(r.time*hz),
            Math.round(p.x*100),Math.round(p.z*100),standing.length,
            Math.round(standing.reduce((n,e)=>n+e.health,0)),r.arrows.length,
            r.chests.filter(c=>c.state==='open').length].join('.');
    }
    function url(sim,request){
        if(!available(sim))return null;
        const fields=[1,sim.seed,sim.goal,sim.profile?'population':sim.build,request.rule||'normal',
            sim.profile?.id??100,request.freeze?1:0,Math.round(sim.totals.seconds*hz),mark(sim)];
        return './?take='+fields.join('.')+'#playtest';
    }
    function parse(params,engine=Pilot){
        if([...params.keys()].length!==1)return null;
        const value=params.get('take');
        if(!value||value.length>169)return null;
        const fields=value.split('.');
        if(fields.length!==19||fields[0]!=='1')return null;
        const [version,s,g,build,rule,p,f,t,...stamp]=fields;
        if(![s,g,p,f,t,...stamp].every(n=>/^(?:0|[1-9]\d{0,6})$/.test(n)))return null;
        const seed=+s,goal=+g,player=+p,ticks=+t,floor=+stamp[0];
        if(!builds.includes(build)||(!Object.hasOwn(engine.rules,rule)&&!Object.hasOwn(engine.arrowModes,rule)&&!Object.hasOwn(engine.routes,rule)))return null;
        if(seed>99||goal<2||(goal>15&&goal!==31)||floor<1||floor>=goal||ticks<1||ticks>max)return null;
        if((build==='population'?player>99:player!==100)||(+f>1||(+f===1&&goal!==31)))return null;
        const options={seed,goal,build,rule,...(player===100?{}:{player}),...(+f?{freeze:true}:{})};
        return {options,ticks,floor,stamp:stamp.join('.')};
    }
    function viewer({options,ticks}){
        const params=new URLSearchParams({...options,speed:1,at:Math.max(0,Math.floor(ticks/hz)-4)});
        if(options.freeze)params.set('freeze','1');
        return 'campaign-trials.html?'+params;
    }
    function prepare(spec,engine=Pilot){
        const sim=engine.create(spec.options);
        // A named drill may look for a specific event instead of a fixed
        // tick. Only game code supplies that predicate. Raw links always
        // require their exact clock and state fingerprint.
        let i=0,room,visited,lastCell,found=false;
        function advance(){
            if(found||i>=spec.ticks)return;
            sim.step();i++;
            if(sim.done)throw Error('The campaign ended before this moment.');
            if(sim.depth!==spec.floor)return;
            // Only mark ground this Ranger actually traversed. The combat
            // simulator does not model the view-dependent fog of war.
            if(sim.map!==room){
                room=sim.map;
                visited=new Set();
                lastCell='';
            }
            const cell=Math.round(sim.player.x/3.2)+','+Math.round(sim.player.z/3.2);
            if(lastCell!==cell){lastCell=cell;visited.add(cell)}
            if(spec.when&&available(sim))found=spec.when(sim);
        }
        function finish(){
            const matches=spec.when?found:i===spec.ticks&&mark(sim)===spec.stamp;
            if(!matches||!available(sim))
                throw Error('The encounter changed since this link was made.');
            room.visited=visited;
            return {run:sim.run,x:sim.player.x,z:sim.player.z,yaw:sim.last.yaw,pitch:sim.last.pitch,
                action:sim.last.action,target:sim.last.target?.name,viewer:viewer({options:spec.options,ticks:i}),
                time:sim.totals.seconds,seed:sim.seed,trip:sim.attempt};
        }
        return {advance,finish,get current(){return i},get done(){return found||i>=spec.ticks}};
    }
    // A drill lasts seconds, while replaying the whole approach can take
    // minutes of simulated play. Keep one private starting point in memory.
    // Clone the graph as a unit so e.g. bronzeToll is still the same object
    // as its entry in enemies. Repeat draws from the combat RNG on retries.
    function checkpoint(scene){
        const {run,...rest}=scene,proto=Object.getPrototypeOf(run);
        const {rng,...initial}=run,draws=[];
        let continuing=false;
        function restore(){
            if(continuing)throw Error('Practice is over.');
            let cursor=0;
            const run=Object.assign(Object.create(proto),structuredClone(initial));
            run.rng=()=>{
                if(cursor<draws.length)return draws[cursor++];
                if(continuing)return rng();
                const n=rng();
                draws.push(n);
                cursor++;
                return n;
            };
            return {...rest,run};
        }
        return {restore,release(){continuing=true}};
    }
    // Limit each slice so controls and the load indicator stay responsive.
    function seek(spec,progress,ready,failed){
        let replay;
        function slice(){
            try{
                replay??=prepare(spec);
                const until=performance.now()+12;
                do{replay.advance()}while(!replay.done&&performance.now()<until);
                if(replay.done){
                    ready(replay.finish());
                    return;
                }
                progress(Math.min(.99,replay.current/(spec.estimate||spec.ticks)));
                setTimeout(slice,0);
            }catch(error){failed(error)}
        }
        slice();
    }
    return {url,parse,prepare,seek,viewer,checkpoint};
});
