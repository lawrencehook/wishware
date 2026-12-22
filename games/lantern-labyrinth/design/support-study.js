// node design/support-study.js [--arena] [--check-set]
// Isolated approach to the foundry, with campaign collision and live AI.
// The frog debuts on F6. These placements deliberately stay out of the game.
'use strict';
const Floor=require('../campaign-floor');
const Combat=require('../combat');
const Arts=require('../arts');
const Maze=require('../maze');
const Pilot=require('../dungeon-pilot');
const {playerProfile}=require('../campaign-pilot');
const Patterns=require('../patterns');
const CELL=3.2,dt=1/30,trials=100;
const modes=['residents','pair','flank'];
const position=([x,z])=>({x:x*CELL,z:z*CELL,y:0});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];

// Use the exact Mob Study seeds, ordering and tie-breaks. Restricting to
// one trio by default saves the cost of the full 12,000-bout table.
function arena(full=false){
    const self={postMessage:data=>self.result=data};
    const source=require('node:fs').readFileSync(require.resolve('../arena-mobs-worker'),'utf8');
    require('node:vm').runInNewContext(source,{self,importScripts(){},MazeWorld:Maze,ArenaSim:require('../arena-sim')});
    const trio=[6,20,35].map(model=>(model-1)*5);
    const ids=full?Patterns.primaryModels().map(model=>(model-1)*5).sort((a,b)=>a-b):trio;
    self.onmessage({data:{ids,seed:19}});
    const {rows,games}=self.result;
    const i=rows.findIndex(r=>r.trio.join()===trio.join());
    if(i<0||games!==trials)throw Error('Expected the rank I trio in the Mob Study');
    const {wins,hp,pressure}=rows[i];
    return {trio:trio.map(id=>Patterns.families[id/5].names[0]),wins,games,hp,pressure,
        ...(full?{position:i+1,teams:rows.length,tied:rows.filter(r=>r.wins===wins).length}:{})};
}

// Use the same section of the live path for all arms. Stop at the far
// mouth before the next group. Neither reaching it nor killing this pair
// is a full floor clear.
function section(run){
    const [start,bend,next]=Maze.smoothRoute(run.maze.grid,run.entryRoute);
    const atX=(a,b,x)=>[x,a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])];
    if(run.depth===2&&run.maze.layoutId==='layout-02')return [atX(start,bend,18),bend,atX(bend,next,36)];
    if(run.depth===4&&run.maze.layoutId==='layout-03')return [start,bend];
    throw RangeError('Expected The Drowned Harp or Antler Wood');
}
function setup(depth,seed,mode){
    if(![2,4].includes(depth)||!Number.isInteger(seed)||seed<0||seed>=2*trials||!modes.includes(mode))
        throw RangeError('Choose F2 or F4, seed 0–199 and residents, pair or flank');
    const map=Floor.create(Pilot.seed(depth,seed),depth);
    const run=new Combat.Run(map,depth),route=section(run);
    const posts=run.forwardPosts().foundry;
    const original=posts.map(pt=>run.enemies.find(e=>e.posted&&same(e.patrol,pt)));
    // Test one room. Keep the actual depth, closed doors, starting gear,
    // tier budgets and sight checks. No roaming replacements mid-test.
    run.spawnClock=Infinity;
    let fallback=false;
    if(mode==='residents')run.enemies=original;
    else{
        // The flank trades places. On the Harp the controller can also
        // tuck behind the lip of the southern channel, if it is vacant.
        const points=mode==='pair'?posts:[posts[1],posts[0]];
        if(mode==='flank'&&depth===2){
            const lip=[29,27];
            fallback=run.enemies.some(e=>!original.includes(e)&&distance(e,position(lip))<5);
            if(!fallback)points[1]=lip;
        }
        run.enemies=[];
        run.serial=original[0].id-1;
        const guard=run.spawnStudy(35,1,points[0]),pip=run.spawnStudy(6,1,points[1]);
        for(const [i,e] of run.enemies.entries()){
            const old=original[i];
            if(['id','tier','maxHealth','damage','speed'].some(k=>e[k]!==old[k])||
                !run.canStand(e.x,e.z,e.radius)||run.protectedCell(e.patrol))
                throw Error('Foundry slot no longer matches its resident');
            e.watch=old.watch;
        }
        if(distance(guard,pip)>3*CELL||!run.clearLine(guard,pip))throw Error('Disconnected partners');
        run.pair(guard,pip);
    }
    const profile=playerProfile(seed);
    const pilot=Pilot.create(run,'ranger',{route,limit:45,profile,random:Maze.random('foundry/'+seed)});
    return {run,route,p:position(route[0]),profile,pilot,fallback};
}

// A separate matched branch asks whether a player who stops shooting at
// the first warning can step 3 m back towards the approach. Prefer a diagonal
// escape, like the pilot. No teleport, clairvoyance or paused enemy timers.
function withdraw({run,route,p,profile}){
    const home=position(route[0]),bearing=Math.atan2(home.z-p.z,home.x-p.x);
    const blocked=q=>!run.canStand(q.x,q.z,.37)||run.enemies.some(e=>distance(q,e)<e.radius+.32);
    for(const side of [profile.side,-profile.side,0]){
        const angle=bearing+side*Math.PI/3,x=Math.cos(angle),z=Math.sin(angle);
        const origin={...p},at=d=>({x:origin.x+x*d,z:origin.z+z*d});
        if(distance(at(3),home)>=distance(origin,home))continue;
        let clear=true;
        for(let j=1;j<=30;j++)if(blocked(at(j/10))){clear=false;break}
        if(!clear)continue;
        run.drawYaw=null;
        let moved=0,hurt=false;
        for(let j=0;j<54&&run.health>0;j++){
            Arts.tick(run,dt);
            if(j*dt>=profile.reaction&&moved<3){
                const step=Math.min(3,moved+run.travelSpeed(p)*dt);
                if(!blocked(at(step))){Object.assign(p,at(step));moved=step}
            }
            run.update(dt,p);
            // A kill from an arrow already in flight can restore health.
            if(run.drainEvents().some(event=>event.type==='damage'))hurt=true;
        }
        return {path:true,moved:moved===3,clean:moved===3&&!hurt};
    }
    return {path:false,moved:false,clean:false};
}
function trial(depth,seed,mode,retreat=null){
    const scene=setup(depth,seed,mode);
    const {run,p,pilot,fallback}=scene,{stats}=pilot;
    const [guard,other]=run.enemies;
    let note=false,overlap=false,warning=false,hidden;
    while(!stats.done&&stats.progress<1){
        pilot.tick(p,dt);
        run.drainEvents();
        if(!run.health)break;
        const visible=e=>e.health>0&&run.clearLine(p,e);
        if(hidden==null&&other.health>0&&distance(p,other)<20)hidden=!visible(other);
        const casting=other.health>0&&other.tell?.word==='note';
        if(casting&&retreat==='note')return withdraw(scene);
        if(casting)note=true;
        const covering=run.fire?.id===guard.id||guard.health>0&&(guard.tell||guard.echoClock>0||
            guard.chargePhase==='windup'||guard.chargePhase==='rush');
        if(casting&&covering)overlap=true;
        if(!warning&&(run.inFire(p)||run.enemies.some(e=>
            (e.tell||e.echoClock>0||e.chargePhase==='windup')&&visible(e)))){
            warning=true;
            if(retreat==='opening')return withdraw(scene);
        }
    }
    if(retreat)return null;
    return {seed,fallback,hidden,note,overlap,warning,resolved:note&&other.sequence>0,
        passed:stats.progress===1&&run.health>0,defeated:!run.health,timeout:stats.timeout,
        damage:stats.damage,hurt:stats.damage>0,seconds:stats.seconds};
}
function compare(depth,mode,check=false){
    const rows=[],escapes=[],notes=[];
    for(let i=0;i<trials;i++){
        const seed=check?i+trials:i;
        const row=trial(depth,seed,mode);
        rows.push(row);
        if(row.warning)escapes.push(trial(depth,seed,mode,'opening'));
        if(row.note)notes.push(trial(depth,seed,mode,'note'));
    }
    const count=(k,list=rows)=>list.filter(r=>r[k]).length;
    const avg=k=>Number((rows.reduce((s,r)=>s+r[k],0)/trials).toFixed(2));
    return {depth,mode,trials,fallback:count('fallback'),hidden:count('hidden'),note:count('note'),
        resolved:count('resolved'),overlap:count('overlap'),passed:count('passed'),defeated:count('defeated'),
        timeout:count('timeout'),hurt:count('hurt'),damage:avg('damage'),seconds:avg('seconds'),
        warnings:escapes.length,path:count('path',escapes),moved:count('moved',escapes),clean:count('clean',escapes),
        notePath:count('path',notes),noteMoved:count('moved',notes),noteClean:count('clean',notes)};
}
if(require.main===module){
    const check=process.argv.includes('--check-set');
    console.log('Rank I Mob Study',arena(process.argv.includes('--arena')));
    console.log(check?'Check profiles 100–199':'Standard profiles 0–99');
    console.log('F2 · The Drowned Harp    F4 · Antler Wood    Passage only · Starting gear');
    const rows=[2,4].flatMap(depth=>modes.map(mode=>compare(depth,mode,check)));
    console.table(rows.map(({warnings,path,moved,clean,notePath,noteMoved,noteClean,...result})=>result));
    console.log('Hidden means the second post was out of sight on entering bow range. Overlap counts a note during guard pressure.');
    console.log('Separate replays at the first warning and the first note. Clean means 3 m back and no health lost over 1.8 s.');
    console.table(rows.map(({depth,mode,warnings,path,moved,clean,note,notePath,noteMoved,noteClean})=>
        ({depth,mode,warnings,path,moved,clean,note,notePath,noteMoved,noteClean})));
}
module.exports={arena,setup,trial,compare};
