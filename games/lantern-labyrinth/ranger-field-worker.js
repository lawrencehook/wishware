// A disposable floor and an ordinary recorded duel. Match the first lock by
// model and rank. The two seed sequences and their clocks stay independent.
'use strict';
const window=self; // JumpKit uses the same allowlist as the in-game URL.
importScripts('design/layouts.js','plan-geometry.js','maze.js','campaign-floor.js',
    'patterns.js','combat-rules.js','arts.js','encounters.js','ecology.js','combat.js',
    'dungeon-pilot.js','jump-kit.js','ranger-builds.js','arena-sim.js');

// Exactly the launcher's temporary loadout. Keep the warehouse and floor in step.
const kit={kit:1,bow:'balanced',mastery:2,melee:1,magic:1};

// The target label in game.js uses the nearest visible contact, including
// the leading edge of the body. Always consult the live door/contour state.
function visibleTarget(run,from,to){
    let nearest;
    for(const enemy of run.enemies){
        const hit=DungeonCombat.enemyHit(from,to,enemy,run);
        if(hit&&(!nearest||hit.t<nearest.t)&&run.clearLine(from,enemy))nearest={enemy,...hit};
    }
    return nearest;
}

function opening(trial){
    // Mastery 2 pays for Wide crescent and Resonance, the fixed arena ranks.
    const params=new URLSearchParams({opening:1,trial,...kit});
    const map=CampaignFloor.create(DungeonPilot.seed(1,trial),1);
    const run=new DungeonCombat.Run(map,1);
    JumpKit.apply(run,params);
    const power=run.damage;
    const player={x:map.start[0]*3.2,y:0,z:map.start[1]*3.2};
    const pilot=DungeonPilot.create(run,'ranger');
    const log=[],names=new Map(run.enemies.map(e=>[e.id,e.name]));
    const [tx,tz]=run.entryRoute[4];
    let yaw=Math.atan2(map.start[0]-tx,map.start[1]-tz),pitch=-.025;
    let first,switched=false,release,arrow;
    for(let i=0;i<30*20&&!pilot.stats.done;i++){
        const step=pilot.tick(player,1/30);
        const {target,shot,art}=step;
        const time=pilot.stats.seconds;
        if(!first&&target)first=target;
        // Mirror stepTrial's Watch Ranger camera. The camera follows the
        // head. The pilot itself leads moving prey and compensates for drop.
        if(!release){
            const head=target&&run.hitVolumes(target).head;
            const dx=head&&player.x-head.x,dz=head&&player.z-head.z;
            const delta=(head?Math.atan2(dx,dz):step.yaw)-yaw;
            const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
            yaw+=turn*(head&&Math.abs(turn)<.1 ? .7 : target ? .55 : .21);
            pitch+=((head?Math.atan2(head.y-1.6,Math.hypot(dx,dz)):step.pitch)-pitch)*.4;
            if(shot){
                const {x,z}=player,d=20*Math.cos(pitch);
                const seen=visibleTarget(run,{x,y:1.6,z},
                    {x:x-d*Math.sin(yaw),y:1.6+20*Math.sin(pitch),z:z-d*Math.cos(yaw)});
                release={visible:seen?.enemy===first,hit:false,critical:false};
                arrow=run.arrows[0]; // Single balanced arrow, retained after contact.
            }
        }
        if(shot||art){
            const other=target&&target!==first?target.name:'';
            if(other)switched=true;
            log.push({time,action:art||'release',other});
        }
        for(const event of run.drainEvents()){
            if(event.type!=='hit'||!first)continue;
            // A shot can kill a different enemy. Don't credit its hit to
            // the first lock, even if both monsters have the same name.
            const other=event.id===first.id?'':names.get(event.id)||'another foe';
            log.push({time,action:event.headshot?'headshot':'hit',amount:event.amount,other});
            // A point-blank arrow can expire on the very tick it launches.
            if(!other&&release&&!release.hit&&(arrow?arrow.hitIds.has(first.id):shot&&pilot.stats.shots===1)){
                release.hit=true;
                release.critical=event.headshot;
            }
        }
        if(first&&first.health<=0)break;
    }
    if(!first)throw new Error('No first contact on F1 trial '+trial);
    return {model:first.model,rank:first.rank,trial,name:first.name,hp:first.maxHealth,
        speed:run.speed,health:run.maxHealth,power,switched,release,log,params:String(params)};
}
function duel(floor,firstHitOnly=false){
    const matchup=(floor.model-1)*5+floor.rank-1,seed=19+floor.trial;
    const state=ArenaSim.create([ArenaSim.heroId,matchup],seed,true,1,'baseline');
    const [hero,foe]=state.fighters;
    let sidestep=false;
    while(state.winner===null&&state.time<20){
        ArenaSim.step(state);
        // A lane sidestep can occur mid-cast. A 'dodge' event describes
        // another manoeuvre and the creature's action may still say 'cast'.
        if(hero.uses===1&&foe.stepTick===state.tick)sidestep=true;
        if(firstHitOnly&&hero.hits)break;
    }
    const log=[];
    for(const e of state.events){
        if(e.source!==hero.index||e.target!==foe.index)continue;
        if(e.kind==='cast')log.push({time:e.time,action:e.word});
        if(e.kind==='hit')log.push({time:e.time,action:'hit',amount:e.amount});
    }
    // Arena casts resolve before another can start. A second cast in the
    // next log slot means the first one did no damage.
    const cast={word:log[0]?.action,amount:log[1]?.amount||0,sidestep};
    return {matchup,seed,hp:foe.maxHp,speed:hero.speed,health:hero.maxHp,cast,log};
}
// Use only the first damaging event on the initial target. Compare that
// recorded amount with each starting HP, without replaying a different fight.
function hitSummary(hits,arenaHP,floorHP){
    const times=hits.map(e=>e.time).sort((a,b)=>a-b);
    const damage=hits.map(e=>e.amount);
    const n=times.length;
    return {hits:n,min:n?Math.min(...damage):null,max:n?Math.max(...damage):null,
        median:n?(times[(n-1)>>1]+times[n>>1])/2:null,
        atArena:damage.filter(x=>x>=arenaHP).length,atFloor:damage.filter(x=>x>=floorHP).length};
}
function compareOpenings(rows){
    const groups=new Map();
    for(const {arena,floor} of rows){
        // Keep distinct HP bands separate even for the same family and rank.
        const key=[floor.model,floor.rank,arena.hp,floor.hp].join('/');
        if(!groups.has(key))groups.set(key,{
            model:floor.model,rank:floor.rank,arenaHP:arena.hp,floorHP:floor.hp,
            matchup:arena.matchup,seed:arena.seed,trial:floor.trial,params:floor.params,
            count:0,arena:[],floor:[]});
        const group=groups.get(key);
        group.count++;
        for(const [side,hits] of [[arena,group.arena],[floor,group.floor]]){
            const hit=side.log.find(e=>e.amount>0&&!e.other);
            if(hit)hits.push(hit);
        }
    }
    const targets=[...groups.values()].sort((a,b)=>b.count-a.count).map(g=>({...g,
        arena:hitSummary(g.arena,g.arenaHP,g.floorHP),floor:hitSummary(g.floor,g.arenaHP,g.floorHP)}));
    const total=(source,hp)=>targets.reduce((n,g)=>n+g[source][hp],0);
    const shots={casts:0,landed:0,releases:0,seen:0,hits:0,heads:0};
    for(const {arena,floor} of rows){
        if(arena.cast?.word){
            shots.casts++;
            if(arena.cast.amount)shots.landed++;
        }
        if(floor.release){
            shots.releases++;
            if(floor.release.visible)shots.seen++;
            if(floor.release.hit)shots.hits++;
            if(floor.release.critical)shots.heads++;
        }
    }
    return {shots,targets,arenaKills:total('arena','atArena'),floorKills:total('floor','atFloor'),
        arenaAtFloor:total('arena','atFloor'),floorAtArena:total('floor','atArena')};
}
self.onmessage=({data}={})=>{
    try{
        if(data?.type==='anatomy'){
            // Meshes and bone transforms only. No renderer, skins or GPU context.
            importScripts('../../libs/three-0.128.0/three.min.js','enemy-model.js',
                'design/sculpts-a.js','design/sculpts-b.js','design/sculpts-c.js','design/sculpts-live.js',
                'design/studio.js','field-models.js','ranger-anatomy.js');
            return anatomy(data.rank);
        }
        const pairs=100,examples=[],rows=[];
        let switches=0;
        for(let trial=0;trial<pairs;trial++){
            const floor=opening(trial),arena=duel(floor);
            rows.push({arena,floor});
            // Always show the first pair and, if present, the first
            // counterexample where the pilot changes its mind mid-fight.
            if(!trial||floor.switched&&!switches)examples.push({floor,arena});
            if(floor.switched)switches++;
            if((trial+1)%10===0&&trial+1<pairs)self.postMessage({done:trial+1,pairs});
        }
        self.postMessage({done:pairs,pairs,switches,examples,...compareOpenings(rows)});
    }catch(error){self.postMessage({error:error.message})}
};
