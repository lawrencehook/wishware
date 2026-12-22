// The spectator and the standings worker run the same fixed-step fight.
// Pattern geometry, locomotion, windups and dash paths come from the dungeon.
(function(root,factory){
    if(typeof module!=='undefined' && module.exports)module.exports=factory(require('./maze.js'),require('./patterns.js'),require('./ranger-builds.js'),require('./combat-rules.js'));
    else root.ArenaSim=factory(root.MazeWorld,root.DungeonPatterns,root.RangerBuilds,root.CombatRules);
})(typeof globalThis!=='undefined'?globalThis:this,function(Maze,P,Builds,Rules){
    'use strict';
    const dt=1/30,limit=45,radius=10;
    const heroId=185;
    // Arena proxy for the dungeon's balanced bow, sweep and lantern pulse.
    // All casts use the same fixed-step warnings and collision tests as monsters.
    const ranger={tier:'hunter',technique:'Lantern arts',style:'ranger'};
    // Historical Ranger uses Wide crescent and Resonance. No progression
    // from a dungeon save can alter the control fighter.
    const crescent=Rules.sweep[1],chime=Rules.pulse[1];
    const arts={
        arrow:{damage:28,duration:.32,radius:.74,lane:true},
        volley:{damage:34,duration:.38,radius:1.3,lane:true},
        slash:{damage:Rules.power('sweep'),duration:.2,radius:crescent.radius},
        nova:{damage:Rules.power('pulse'),duration:.3,radius:chime.radius}
    };
    // The five original rank-I enemies usually use player-specific contact logic.
    // Express their opening strike as a telegraphed beat for monster duels.
    const native=['bite','dive','rush','spark','toll'];
    const families=P.families.map(f=>f.model<=32?f:{
        ...f,scores:[[native[f.model-33]],...f.scores.slice(1)]
    });
    const roles={
        circle:'Predator',guard:'Guardian',swing:'Skirmisher',scurry:'Predator',
        skirt:'Flanker',root:'Controller',weave:'Trickster',flutter:'Artillery',
        drift:'Artillery',wheel:'Bruiser',wade:'Skirmisher',march:'Bruiser',
        ambush:'Ambusher',waltz:'Trickster'
    };
    function canStand(x,z,r){return x*x+z*z<=(radius-r)**2}
    // Split is the number of fighters in the left formation. With no split
    // each fighter has its own team, even if multiple entries use the same id.
    function create(ids,seed=1,record=true,split=0,build='baseline'){
        if(!Array.isArray(ids)||ids.length<2||ids.length>10)throw new RangeError('Choose 2–10 fighters');
        if(!Number.isInteger(split)||split<0||split>=ids.length)throw new RangeError('Invalid team split');
        const loadout=build==='baseline'?null:Builds?.resolve(build);
        if(build!=='baseline'&&(!loadout||ids[0]!==heroId||split!==1))throw new RangeError('Invalid Ranger build');
        const random=Maze.random(seed);
        const squads=split>0&&ids.length>2;
        const fighters=ids.map((id,index)=>{
            const hero=id===heroId&&split===1&&index===0;
            if(!hero&&(!Number.isInteger(id)||id<0||id>=families.length*5))throw new RangeError('Unknown monster');
            const model=Math.floor(id/5)+1, rank=hero?3:id%5+1,f=hero?ranger:families[model-1];
            const team=split?Number(index>=split):index;
            const angle=squads?(team?1:-1)*Math.PI/2:index*2*Math.PI/ids.length-Math.PI/2;
            const spawn=ids.length===2?4:6;
            const size=team?ids.length-split:split,slot=team?index-split:index;
            const front=f.style==='march'||f.style==='guard'||f.style==='wheel';
            const back=f.style==='root'||f.style==='drift'||f.style==='flutter';
            const x=squads?(team?1:-1)*(front?3.3:back?5.5:4.5):spawn*Math.sin(angle);
            const z=squads?(slot-(size-1)/2)*Math.min(2.5,12/size):spawn*Math.cos(angle);
            // Only the asymmetric 1v3 trial promotes the solo fighter.
            const elite=!hero&&squads&&ids.length===4&&size===1;
            const maxHp=hero?(loadout?.hp??100):(elite?3:1)*(70+rank*9+(f.tier==='sentinel'?11:f.tier==='guardian'?16:0));
            const speed=hero?(loadout?.speed??5):(f.tier==='hunter'?3.4:f.tier==='sentinel'?2.5:2.95)+rank*.08;
            const e={
                id,index,team,elite,hero,notice:0,x,z,y:0,
                healing:0,prevented:0,control:0,interrupts:0,survival:0,attention:0,
                wardSource:-1,slowSource:-1,steadfast:0,
                height:model===37?2.44:1.53,radius:.48,heading:angle,
                speed,attack:.32+random()*.58,beat:0,sequence:0,attackLift:0,tell:null,
                hp:maxHp,maxHp,damage:0,taken:0,kills:0,hits:0,uses:0,abilities:{},
                archetype:roles[f.style],technique:f.technique,action:'Ready',target:-1,
                flash:0,strike:0,ward:false,dodge:0,slow:0,dash:null
            };
            if(hero)Object.assign(e,{name:'Bellwick Ranger',model,rank,archetype:'Ranger',height:1.8,
                shots:0,pulseReady:0,sweepReady:0});
            else P.configure(e,model,rank);
            if(hero&&loadout)Object.assign(e,{build:loadout.base||build,loadout,technique:loadout.skill,gearReady:0});
            if(model===6)Object.assign(e,{ai:'cooperative',intent:'Watch the bank',poolX:x,poolZ:z});
            e.bearing=random()<.5?-1:1;
            return e;
        });
        return {fighters,split,squads,random,record,canStand,events:[],time:0,tick:0,
            winner:null,winningTeam:null,timeout:false};
    }
    // Field check fixture. The same Ranger and opening draw, starting
    // 1.7 m apart with the Ranger's back near the rim. Both can move.
    function rimTrial(id,seed=19,record=true){
        const s=create([heroId,id],seed,record,1);
        const [hero,foe]=s.fighters;
        hero.x=-9.3;
        foe.x=-7.6;
        if(foe.model===6)foe.poolX=foe.x;
        return s;
    }
    // Stress multipliers are opt-in fixtures. Never change either side in regular matches.
    function trial(ids,seed,record,factor=1,windup=1){
        if(ids[0]!==heroId||!Number.isFinite(factor)||factor<1||!(windup>0&&windup<=1))throw new RangeError('Invalid Ranger trial');
        const s=create(ids,seed,record,1);
        for(const e of s.fighters)if(!e.hero){
            e.maxHp=e.hp=Math.round(e.maxHp*factor);
            e.speed*=factor;
            e.trialWindup=windup;
        }
        return s;
    }
    function log(s,kind,e,p,word,amount,text){
        s.events.push({time:s.time,kind,source:e.index,target:p?p.index:-1,word,amount,text});
    }
    function target(s,e){
        let best=Infinity, pick;
        for(const p of s.fighters){
            if(p.team===e.team||!p.hp)continue;
            // Prefer to finish the current exchange. Opportunists stalk wounded prey.
            let cost=(e.x-p.x)**2+(e.z-p.z)**2+(e.target===p.index?-5:0)
                +(e.archetype==='Ambusher'||e.archetype==='Predator'?24*p.hp/p.maxHp:0);
            if(e.model===6&&e.ai==='basic')cost=(e.x-p.x)**2+(e.z-p.z)**2;
            else if(s.squads&&(e.model!==6||e.ai==='cooperative')){
                if(e.model===6){
                    const ally=s.fighters[p.target];
                    if(ally&&ally.team===e.team&&ally!==e&&ally.hp<ally.maxHp*.55)cost-=28;
                    if(p.steadfast>0)cost+=9;
                }
                // Focus disabled enemies. Controllers disrupt windups, guards
                // intercept threats to teammates and flankers look past tanks.
                if(p.slow>0)cost-=13;
                if(e.archetype==='Controller'&&p.tell)cost-=20;
                if(e.archetype==='Guardian'&&p.target>=0&&p.target!==e.index)cost-=10;
                if(e.archetype==='Flanker'&&(p.posted||p.archetype==='Artillery'))cost-=22;
            }
            if(cost<best){pick=p;best=cost}
        }
        e.target=pick?pick.index:-1;
        return pick;
    }
    function clamp(e){
        const r=radius-e.radius,d2=e.x*e.x+e.z*e.z;
        if(d2>r*r){const k=r/Math.sqrt(d2);e.x*=k;e.z*=k}
    }
    function dodge(s,e,f,route){
        if(e.posted||e.dodge>0||e.beat)return false;
        for(const p of s.fighters){
            const t=p.tell;
            if(e.team===p.team||!t||t.remaining>.43||!P.inside(t,e))continue;
            if(!e.hero&&(t.lane||e.rank>=3&&tactics[e.model])&&!canEvade(s,e,p))continue;
            e.dodge=(e.hero?1:2.1)+s.random()-(e.loadout?.recovery||0);
            const chance=e.hero?.78:f.tier==='hunter'?.57:f.tier==='sentinel'?.22:.39;
            if(s.random()>chance)return false;
            const dx=p.z-e.z,dz=e.x-p.x,d=Math.hypot(dx,dz)||1;
            const length=t.low?.92:1.88;
            if(!route&&!canStand(e.x+dx/d*e.bearing*length,e.z+dz/d*e.bearing*length,e.radius))e.bearing*=-1;
            e.dash={dx:route?route.x:dx/d*e.bearing,dz:route?route.z:dz/d*e.bearing,remaining:length,speed:length/.28,lift:t.low?.86:.24};
            e.action='Dodge';
            if(s.record)log(s,'dodge',e,p,t.word,0,e.name+' evades '+t.word);
            return true;
        }
        return false;
    }
    function cast(s,e,p,f,d,word=f.scores[e.rank-1][e.beat],aim=p){
        const effect=P.beats[word];
        // A fast opponent can escape from the near edge of a sweeping attack.
        // When they stop to cast, align the sweep's center at that spot.
        if(effect.offset&&p.tell&&p.speed>e.speed*1.3&&d>Math.abs(effect.offset)&&!s.demo&&
            e.rank>=3&&tactics[e.model]&&(e.model!==6||e.ai==='cooperative')){
            const shift=effect.offset*e.bearing,dx=p.x-e.x,dz=p.z-e.z;
            if(effect.shape==='cross'){
                const k=1-shift/d;
                aim={x:e.x+dx*k,z:e.z+dz*k};
            }else{
                const sn=shift/d,cs=Math.sqrt(1-sn*sn);
                const k=effect.shape==='disc'?cs:1;
                aim={x:e.x+k*(cs*dx+sn*dz),z:e.z+k*(cs*dz-sn*dx)};
            }
        }
        P.start(e,f,aim,aim===p?d:Math.hypot(aim.x-e.x,aim.z-e.z),word);
        const t=e.tell;
        const plan=e.rank>=3&&tactics[e.model];
        if(plan&&(p.tell||e.counterUntil>s.time)&&(e.model!==6||e.ai==='cooperative')&&!s.demo){
            t.duration=t.remaining=Math.min(t.duration,plan[1]);
            e.counterUntil=0;
            t.label+=' · Counter';
        }
        if(e.trialWindup)t.remaining=t.duration=t.duration*e.trialWindup;
        // Rooted duelists can face another stationary creature across the ring.
        // Send a ground eruption instead of firing their close-range bite at empty air.
        if(e.posted && effect.advance!==undefined && d>effect.advance+t.radius){
            t.x=p.x;t.z=p.z;
        }
        // Aim the damaging rim, not the hollow middle, at a stationary mark.
        if(t.inner && !effect.offset){
            const offset=(t.radius+t.inner)*.5;
            t.x-=(d?(p.z-e.z)/d:1)*offset*e.bearing;
            t.z+=(d?(p.x-e.x)/d:0)*offset*e.bearing;
        }
        if(e.model===6){
            t.label=frogBook[word][0]+(t.low?' · Jump':'')+(t.label.endsWith(' · Counter')?' · Counter':'');
            e.observed=-1;
        }
        recordCast(s,e,p,t);
    }
    function recordCast(s,e,p,t){
        const word=t.word;
        e.action=word;
        const stats=e.abilities[word]||(e.abilities[word]={uses:0,hits:0,damage:0});
        stats.uses++;e.uses++;
        if(s.record)log(s,'cast',e,p,word,0,e.name+' · '+t.label);
    }
    // Track only observed motion. Long casts are commitments, so keep a
    // motion history even during recovery, dodges and the bow draw itself.
    function observe(s,e){
        if(!e.tracks)e.tracks=s.fighters.map(p=>({x:p.x,z:p.z,vx:0,vz:0}));
        for(const p of s.fighters){
            if(p.team===e.team||!p.hp)continue;
            const a=e.tracks[p.index];
            a.vx=.45*a.vx+.55*(p.x-a.x)/dt;
            a.vz=.45*a.vz+.55*(p.z-a.z)/dt;
            a.x=p.x;a.z=p.z;
        }
    }
    function aimAt(e,p,delay){
        const a=e.tracks[p.index];
        let x=p.x,z=p.z;
        if(p.dash){
            const travel=Math.min(p.dash.remaining,delay*p.dash.speed);
            x+=p.dash.dx*travel;z+=p.dash.dz*travel;
        }else if(p.tell){
            // The marked landing point predicts where a committed leap will go.
            const t=p.tell;
            if(P.beats[t.word]?.move&&t.remaining<delay){
                const dx=t.x-x,dz=t.z-z,d=Math.hypot(dx,dz)||1;
                const stride=Math.max(0,1-(p.radius+.33)/d)*Math.min(1,(delay-t.remaining)/.28);
                x+=dx*stride;z+=dz*stride;
            }
        }else if(!p.posted){
            const lead=Math.min(delay*.8,1.25/(Math.hypot(a.vx,a.vz)||1));
            x+=a.vx*lead;z+=a.vz*lead;
        }
        a.aimX=x-e.x;a.aimZ=z-e.z;
    }
    // Signed clearance from the nearest safe edge. A warning can be escaped
    // through the end of a lane or the hollow center of a ring.
    function clearance(t,x,z){
        if(!t.lane){
            const d=Math.sqrt((x-t.x)**2+(z-t.z)**2);
            return t.inner?Math.max(d-t.radius,t.inner-d):d-t.radius;
        }
        const dx=t.x-t.fromX,dz=t.z-t.fromZ,d=Math.sqrt(dx*dx+dz*dz);
        if(!d)return Infinity;
        x-=t.fromX;z-=t.fromZ;
        const along=(x*dx+z*dz)/d;
        return Math.max(-along,along-d,Math.abs(x*dz-z*dx)/d-t.radius);
    }
    const routes=Array.from({length:16},(_,i)=>({x:Math.cos(i*Math.PI/8),z:Math.sin(i*Math.PI/8)}));
    function rangerAct(s,e,p,d){
        const speed=e.speed*(e.slow>0?.42:1),ready=e.attack<=0;
        const shot=(e.loadout?.noVolley||Rules.nextVolley(e.shots))?'arrow':'volley';
        let urgent,close=0,interruptible=true;
        for(const q of s.fighters){
            if(!q.hp||q.team===e.team)continue;
            if(q.tell&&P.inside(q.tell,e)){
                if(!urgent||q.tell.remaining<urgent.tell.remaining)urgent=q;
                if(!Rules.canStagger(families[q.model-1].tier)||Math.hypot(q.x-e.x,q.z-e.z)>chime.radius-.1)interruptible=false;
            }
            if(ready){
                aimAt(e,q,arts[shot].duration);
                const a=e.tracks[q.index];
                if(a.aimX*a.aimX+a.aimZ*a.aimZ<chime.radius**2-1&&Rules.canStagger(families[q.model-1].tier))close++;
            }
        }
        // Only commit to a cast inside a mark when the pulse can interrupt
        // it first. A missed shot costs less than a full chain of slows.
        const pulse=!e.loadout?.noPulse&&!e.loadout?.melee&&ready&&s.time>=e.pulseReady&&d<=chime.radius&&
            (close>=2||urgent)&&interruptible&&
            (!urgent||urgent.tell.remaining>arts.nova.duration+dt);
        if(e.loadout?.melee){
            if(ready&&d<=1.8)return rangerFire(s,e,p,d,'slash',false);
        }else if(ready&&d<=13&&(!urgent||pulse))return rangerFire(s,e,p,d,shot,pulse);
        rangerMove(s,e,speed,urgent);
    }
    function rangerFire(s,e,p,d,shot,pulse){
        let word=pulse?'nova':shot;
        let best=-Infinity,dx=0,dz=0;
        // Compare possible aim lines, rewarding a finishing shot or a
        // volley through several opponents over chipping the nearest tank.
        for(const q of s.fighters){
            if(!q.hp||q.team===e.team)continue;
            const dist=Math.hypot(q.x-e.x,q.z-e.z);
            if(dist>13)continue;
            const a=e.tracks[q.index],len=Math.hypot(a.aimX,a.aimZ)||1;
            const ux=a.aimX/len,uz=a.aimZ/len;
            const range=Math.min(dist+1.1,13);
            let value=-dist*.1,slashes=0;
            for(const foe of s.fighters){
                if(!foe.hp||foe.team===e.team)continue;
                const {aimX:x,aimZ:z}=e.tracks[foe.index],along=x*ux+z*uz;
                if(along>0&&x*x+z*z<10.5)slashes++;
                if(along<=0||along>range||Math.abs(x*uz-z*ux)>arts[shot].radius)continue;
                value+=(foe.ward?.45:1)+(foe.hp<=arts[shot].damage?1.2:1-foe.hp/foe.maxHp);
            }
            const sweep=!pulse&&s.time>=e.sweepReady&&dist<=3&&
                (slashes>=2||slashes&&q.hp<=arts.slash.damage);
            if(sweep)value+=.3*slashes;
            if(value>best){
                best=value;dx=ux;dz=uz;p=q;d=dist;
                word=pulse?'nova':sweep?'slash':shot;
            }
        }
        if(word==='nova')e.pulseReady=s.time+chime.cooldown;
        else if(word==='slash')e.sweepReady=s.time+crescent.cooldown;
        else e.shots++;
        let {duration,radius,lane=false}=arts[word],label=word;
        const kit=e.loadout;
        // Commit the modified geometry before publishing the warning. Even
        // a return shot keeps its original direction if the target moves.
        if(kit?.melee){radius=1.9;duration=.46;label=kit.skill}
        const burst=lane&&kit?.burst;
        if(lane&&kit){
            if(kit.quickRange){
                duration=d>=kit.quickRange?.24:.48;
                if(d>=kit.quickRange)label=kit.skill;
            }
            if(burst){lane=false;radius=1.55;duration=.54;label=kit.skill}
            if(e.primed){duration=.14;radius=1.45;label=kit.skill;e.primed=false}
        }
        const range=lane?Math.min(d+1.1,13):burst?d:0;
        e.target=p.index;e.heading=Math.atan2(-dx,-dz);
        e.tell={word,duration,remaining:duration,radius,lane,inner:0,low:false,
            x:e.x+range*dx,z:e.z+range*dz,fromX:e.x,fromZ:e.z,label};
        recordCast(s,e,p,e.tell);
    }
    function rangerMove(s,e,speed,urgent){
        // Sample a short, legal stride in each direction. Reconsider soon
        // enough to turn the corner at the wall or stop inside a safe pocket.
        let best=-Infinity,route,walkSafe=false;
        for(const v of routes){
            const reach=speed*.36,x=e.x+v.x*reach,z=e.z+v.z*reach;
            if(!canStand(e.x+v.x*speed*dt,e.z+v.z*speed*dt,e.radius))continue;
            const rim=Math.sqrt(x*x+z*z);
            // Distance to the arena boundary along this ray. Never count
            // off-map ground as an escape from a telegraph at the rim.
            const dot=e.x*v.x+e.z*v.z;
            const room=Math.sqrt(dot*dot+(radius-e.radius)**2-e.x*e.x-e.z*e.z)-dot;
            let cost=2*Math.max(0,rim-8)+.12*rim;
            let near=Infinity,safe=true;
            for(const q of s.fighters){
                if(!q.hp||q.team===e.team)continue;
                const t=q.tell;
                if(t){
                    const stride=Math.min(room,speed*Math.min(.48,t.remaining));
                    const margin=clearance(t,e.x+v.x*stride,e.z+v.z*stride);
                    if(margin<=0){cost+=30/(t.remaining+.3);safe=false}
                    cost+=18*Math.max(0,.26-margin);
                }
                const dist=Math.sqrt((x-q.x)**2+(z-q.z)**2);
                near=Math.min(near,dist);
                if(!e.loadout?.melee)cost+=Math.max(0,5-dist)*.6;
            }
            cost+=Math.abs(near-(e.loadout?.melee?1.8:10.5));
            if(e.stride)cost-=1.15*(v.x*e.stride.x+v.z*e.stride.z);
            if(-cost>best){best=-cost;route=v;walkSafe=safe}
        }
        if(!route)return;
        e.stride=route;
        // A low warning needs the apex of the jump at impact. Hold the
        // dodge until then, retaining the shared cooldown and success roll.
        if(urgent&&!walkSafe&&(!urgent.tell.low||urgent.tell.remaining<=.2)&&dodge(s,e,ranger,route))return;
        e.x+=route.x*speed*dt;e.z+=route.z*speed*dt;
        e.action=urgent?'Evade':'Kite';
    }
    const frogBook={
        note:['Pond plink','Pop a bubble under a single target.','Step off the marked pool.'],
        ripple:['Ripple song','Send a low wave across the lily bed.','Jump the wave or enter its quiet center.'],
        tongue:['Tongue lash','Pull a rival closer and slow its escape.','Sidestep the narrow pink lane.'],
        left:['Reed sweep','Sweep the near flank after a pull.','Cross to the unmarked flank.'],
        right:['Echo sweep','Answer from the opposite side.','Cut back behind the first sweep.'],
        choir:['Shelter song','Strike a patch of ground and shield a nearby ally.','Leave the pool and interrupt the call.'],
        thorn:['Briar flick','Flick a low barb across the bank.','Jump the thin marked lane.'],
        outer:['Far tide','Carry the chorus farther out across the pond.','Move inside the expanding ring.'],
        blast:['Lotus bloom','Burst the flower beneath a cluster of rivals.','Escape the wide mark before it blooms.']
    };
    function abilities(id){
        const model=Math.floor(id/5)+1,rank=id%5+1;
        return families[model-1].scores[rank-1].map((word,index)=>{
            const effect=P.beats[word];
            const name=model===6?frogBook[word][0]:word[0].toUpperCase()+word.slice(1);
            return {index,word,name,shape:effect.shape,low:!!effect.low};
        });
    }
    // Isolate a beat of the actual combo. Keep the cast, collision, dash and
    // support rules intact while the target holds still for the demonstration.
    function demonstration(id,index){
        const {word}=abilities(id)[index],effect=P.beats[word];
        const ally=effect.buff||effect.shield||effect.heal||id>=75&&id<80||id>=155&&id<160;
        const dummy=id===2?17:2;
        const s=create(ally?[id,52,dummy]:[id,dummy],19,true,ally?2:0);
        s.demo=true;
        const e=s.fighters[0],p=s.fighters.at(-1);
        const d=effect.advance==null?5:Math.max(1.95,effect.advance+effect.radius*.6);
        e.x=-d/2;e.z=0;p.x=d/2;p.z=0;
        if(ally){
            const a=s.fighters[1];
            a.x=e.x-.8;a.z=2.5;a.hp=Math.floor(a.maxHp*.45);
            e.hp=Math.floor(e.maxHp*.7);
        }
        e.target=p.index;e.beat=index;
        e.originX=p.x;e.originZ=p.z;e.startX=e.x;e.startZ=e.z;
        cast(s,e,p,families[e.model-1],d,word);
        const t=e.tell;
        // A stationary target would miss offset sweeps. Place it in the lane
        // after the aim locks, like an opponent stepping into the attack.
        if(!P.inside(t,p)){
            if(t.lane){p.x=(t.fromX+t.x)*.5;p.z=(t.fromZ+t.z)*.5}
            else{p.x=t.x;p.z=t.z+(t.inner?(t.radius+t.inner)*.5:0)}
        }
        s.castSeconds=t.duration;
        return s;
    }
    const frogModes=['basic','tactical','predictive','cooperative','manual'];
    function frogMoves(rank){
        return families[5].scores[rank-1].map(word=>{
            const [name,description,counter]=frogBook[word];
            return {word,name,description,counter};
        });
    }
    function setFrogAI(s,index,mode){
        const e=s.fighters[index];
        if(!e||e.model!==6||!frogModes.includes(mode))return false;
        e.ai=mode;
        e.intent=mode==='manual'?'Awaiting a cue':'Watch the bank';
        return true;
    }
    function frogCast(s,index,word,targetIndex){
        const e=s.fighters[index];
        if(!e||e.model!==6||!Object.hasOwn(frogBook,word)||!e.hp||e.tell||e.dash||s.winner!==null)return false;
        const p=targetIndex===undefined?target(s,e):s.fighters[targetIndex];
        if(!p||p.team===e.team||!p.hp)return false;
        e.target=p.index;
        e.intent='Manual · '+frogBook[word][0];
        e.beat=0;
        cast(s,e,p,families[5],Math.hypot(p.x-e.x,p.z-e.z),word);
        e.tell.manual=true;
        return true;
    }
    function frogHop(s,e,d){
        // A rooted singer stays near its pool. Froglets can spring clear of
        // a marked lane, but only between phrases and after a rest.
        if(e.rank===1||e.beat||e.dodge>0||d<.01)return false;
        for(const enemy of s.fighters){
            const t=enemy.tell;
            if(enemy.team===e.team||!t||!P.inside(t,e))continue;
            if((t.lane||e.rank>=3&&e.ai==='cooperative')&&!canEvade(s,e,enemy))continue;
            // A .28s leap should crest at impact for low waves. For a lane
            // leave enough time to land outside the telegraph instead.
            if(t.low ? t.remaining>.17||t.remaining<.09 : t.remaining>.34||t.remaining<.17)continue;
            const lengthToEnemy=Math.hypot(enemy.x-e.x,enemy.z-e.z)||1;
            const dx=(enemy.x-e.x)/lengthToEnemy,dz=(enemy.z-e.z)/lengthToEnemy;
            for(const side of [e.bearing,-e.bearing]){
                const x=-dz*side,z=dx*side;
                const length=t.low?.95:1.68;
                const end={x:e.x+x*length,z:e.z+z*length,y:t.low?.78:0};
                if((end.x-e.poolX)**2+(end.z-e.poolZ)**2>6.25||
                    !canStand(end.x,end.z,e.radius)||P.inside(t,end))continue;
                e.dodge=3.85;
                e.dash={dx:x,dz:z,remaining:length,speed:length/.28,lift:.82};
                e.action='Hop';e.intent=t.low?'Jump the ground wave':'Spring out of the mark';
                if(s.record)log(s,'dodge',e,enemy,'hop',0,e.name+' springs clear of '+t.word);
                return true;
            }
        }
        return false;
    }
    function frogAct(s,e,p,f,d){
        const advanced=e.ai!=='basic',predict=e.ai==='predictive'||e.ai==='cooperative';
        if(e.observed!==p.index){
            e.observed=p.index;
            e.lastX=p.x;e.lastZ=p.z;e.estimateX=e.estimateZ=0;
        }
        // Smooth observed motion and cap the lead to a single stride. A dash
        // or sudden reversal must still be able to fool a committed attack.
        e.estimateX=e.estimateX*.7+(p.x-e.lastX)*.3/dt;
        e.estimateZ=e.estimateZ*.7+(p.z-e.lastZ)*.3/dt;
        e.lastX=p.x;e.lastZ=p.z;
        if(advanced&&e.stepTick!==s.tick&&frogHop(s,e,d))return;
        if(e.ai==='cooperative'&&e.rank>=3&&e.attack<=0&&!shouldCommit(e,p)){
            positioning(s,e,p,d,9);
            e.intent='Wait for a committed shot';
            return;
        }
        if(e.attack>0){
            if(e.ai==='cooperative'&&e.rank>=3&&positioning(s,e,p,d,9))return;
            if(advanced&&!e.beat&&e.rank>=2)P.frogFootwork(s,e,p,dt,d);
            e.action=e.beat?'Recover':'Focus';
            e.intent=e.beat?'Breathe between calls':predict?'Read the target’s stride':'Wait for an opening';
            return;
        }
        const score=f.scores[e.rank-1];
        if(!e.beat){
            e.scoreOffset=0;
            if(advanced&&e.rank===3){
                const cross=(p.z-e.z)*e.estimateX-(p.x-e.x)*e.estimateZ;
                e.bearing=cross>=0?1:-1;
            }
            if(advanced&&e.sequence&&e.rank>=4){
                // Hold the ward for the final beat when the team is healthy.
                const exposed=s.squads&&e.ai==='cooperative'&&s.fighters.some(a=>
                    a.team===e.team&&a!==e&&a.hp&&a.hp<a.maxHp*.8&&!a.ward);
                if(e.rank===4&&!exposed&&d>3)e.scoreOffset=1;
                if(e.rank===5&&exposed)e.scoreOffset=2;
            }
        }
        const word=score[(e.beat+(e.scoreOffset||0))%score.length];
        const effect=P.beats[word];
        let x=p.x,z=p.z;
        e.intent=frogBook[word][0];
        if(e.ai==='cooperative'&&s.squads&&effect.buff)e.intent='Shelter a nearby ally';
        if(predict&&!p.tell&&!p.posted&&!effect.inner&&!effect.offset){
            const speed=Math.hypot(e.estimateX,e.estimateZ);
            if(speed>.5){
                const lead=Math.min(.44,1.35/speed);
                x+=e.estimateX*lead;z+=e.estimateZ*lead;
                e.intent='Lead the moving target';
            }
        }
        if(e.ai==='cooperative'&&s.squads&&effect.shape==='disc'){
            // Split the difference between nearby rivals when both will
            // remain inside the call, instead of aiming at the empty middle.
            for(const q of s.fighters){
                if(!q.hp||q===p||q.team===e.team)continue;
                if((q.x-x)**2+(q.z-z)**2<(1.6*effect.radius)**2){
                    x=(x+q.x)*.5;z=(z+q.z)*.5;
                    e.intent='Catch two rivals in the chorus';break;
                }
            }
        }
        cast(s,e,p,f,d,word,{x,z});
    }
    // Arena footwork belongs to the species, independent of the shortlist.
    // The first number is a preferred closing range, the second a counter
    // windup in seconds when the opponent has already committed to a cast.
    const tactics={
        4:[8.5,.32],6:[9,.28],9:[7,.34],12:[5,.39],17:[7,.36],
        18:[9,.38],20:[8,.37],23:[9,.36],31:[9,.32],35:[8,.35]
    };
    // After seeing a lane attack, circle through the next draw. Close to
    // striking distance on a diagonal. Leave space to turn near the rim
    // and never step back into the lane just cleared by a sidestep.
    function positioning(s,e,p,d,reach){
        if(d<.01||!e.rangedUntil||s.time>e.rangedUntil)return false;
        const stride=e.speed*(e.slow>0?.42:1)*dt;
        const dx=(p.x-e.x)/d,dz=(p.z-e.z)/d;
        const close=e.posted?0:Math.max(-.6,Math.min(.95,(d-reach*.65)*.48));
        const side=Math.sqrt(1-close*close);
        const warning=p.tell&&(!p.tell.lane||canEvade(s,e,p))?p.tell:null;
        let best=-Infinity,dir;
        const cx=e.model===6?e.poolX:0,cz=e.model===6?e.poolZ:0;
        for(const v of routes){
            const x=e.x+v.x*stride,z=e.z+v.z*stride;
            if(!canStand(x,z,e.radius))continue;
            if(warning&&clearance(warning,x,z)<=0)continue;
            if(e.model===6&&(x-cx)**2+(z-cz)**2>6.25)continue;
            const rim=Math.hypot(x+v.x*.65-cx,z+v.z*.65-cz);
            const cost=Math.max(0,rim-(e.model===6?2:8))*2;
            const score=(v.x*dx+v.z*dz)*close+(v.z*dx-v.x*dz)*side*(e.orbit||e.bearing)-cost;
            if(score>best){best=score;dir=v}
        }
        // When the mark covers every step, keep pursuing instead of
        // freezing in the line of fire. Never step back into a cleared lane.
        if(!dir)return !warning?.lane||!P.inside(warning,e);
        e.orbit=Math.sign(dir.z*dx-dir.x*dz)||e.bearing;
        e.x+=dir.x*stride;e.z+=dir.z*stride;
        e.action=close>.6?'Pursue':'Circle';
        return true;
    }
    // Counters can start two ticks after the opponent begins a cast.
    function readWarning(t){
        return t&&t.duration-t.remaining+1e-6>=2*dt;
    }
    // Changing course needs a read on the lane. Check every third tick,
    // starting at age four. Anticipate another shot from a known shooter.
    // Inside the Ranger's sweep reach, allow the full six ticks to react.
    function canEvade(s,e,p){
        const t=p.tell;
        if(!t?.lane)return readWarning(t);
        // Later fighters have yet to count down their warning this tick.
        const age=Math.round((t.duration-t.remaining)/dt)+(p.index>e.index?1:0);
        const start=s.tick-age;
        const prepared=e.rangedBy===p.index&&e.rangedUntil>start*dt;
        const close=(t.fromX-e.x)**2+(t.fromZ-e.z)**2<9;
        return age>=(close?6:prepared?3:6-(start+e.index)%3);
    }
    function sidestep(s,e,p,d){
        if(d<.01)return false;
        const t=p.tell;
        if(!canEvade(s,e,p))return false;
        if(t.lane){e.rangedBy=p.index;e.rangedUntil=s.time+1.6}
        if(!P.inside(t,e))return false;
        const stride=e.speed*(e.slow>0?.42:1);
        // An earlier fighter has already counted down this tick.
        const horizon=Math.max(dt,Math.min(.55,t.remaining+(p.index<e.index?dt:0)))*stride;
        // Pick a single bearing for this warning. If it stops being
        // legal at the wall or pool edge, stop instead of reversing mid-step.
        const held=t.lane&&e.stepLane===t;
        let best=-Infinity,dir=held?e.stepDir:null;
        if(!held)for(const v of routes){
            const x=e.x+v.x*horizon,z=e.z+v.z*horizon;
            if(!canStand(x,z,e.radius))continue;
            if(e.model===6&&(x-e.poolX)**2+(z-e.poolZ)**2>6.25)continue;
            const margin=clearance(t,x,z);
            if(margin<.005)continue;
            const gap=Math.hypot(x-p.x,z-p.z);
            const score=Math.min(margin,.32)-.19*Math.abs(gap-tactics[e.model][0]*.55);
            if(score>best){dir=v;best=score}
        }
        if(t.lane&&!held){e.stepLane=t;e.stepDir=dir}
        if(!dir)return false;
        const x=e.x+dir.x*stride*dt,z=e.z+dir.z*stride*dt;
        if(!canStand(x,z,e.radius)||e.model===6&&(x-e.poolX)**2+(z-e.poolZ)**2>6.25)return false;
        e.x=x;e.z=z;
        e.action='Sidestep';
        e.stepTick=s.tick;
        e.counterUntil=s.time+.45;
        return true;
    }

    // Against faster opponents hold for a visible cast, leaving at least
    // three ticks to punish it. Limit the wait even against a passive foe.
    function shouldCommit(e,p){
        return p.speed<=e.speed*1.3||(readWarning(p.tell)&&p.tell.remaining>=3*dt)||e.attack<=-1.35;
    }
    function act(s,e){
        e.survival=s.time;
        if(e.hero)observe(s,e);
        e.steadfast-=dt;
        if(e.slow>0&&e.slowSource>=0)s.fighters[e.slowSource].control+=Math.min(dt,e.slow);
        e.flash=Math.max(0,e.flash-dt*4);
        e.strike=Math.max(0,e.strike-dt*3.5);
        e.attack-=dt;e.slow-=dt;e.dodge-=dt;
        if(e.dash){
            P.dash(s,e,dt);e.y=e.attackLift;
            const hunter=s.fighters[0];
            if(!e.dash&&hunter.loadout?.snare&&hunter.hp&&hunter!==e&&s.time>=hunter.gearReady&&
                Math.hypot(e.x-hunter.x,e.z-hunter.z)<=3.5){
                hunter.gearReady=s.time+hunter.loadout.snare;
                slow(s,hunter,e,2.1);
                e.attack=Math.max(e.attack,1.12);
                if(s.record)log(s,'snare',hunter,e,'net',0,hunter.name+' pins '+e.name);
            }
            return;
        }
        if(e.tell){
            // Keep the advertised strike fixed while slipping a visible shot.
            // A committed dash still travels to its original landing point.
            if(e.rank>=3&&tactics[e.model]&&!s.demo&&(e.model!==6||e.ai==='cooperative')){
                const foe=s.fighters[e.target];
                if(foe?.tell?.lane&&sidestep(s,e,foe,Math.hypot(foe.x-e.x,foe.z-e.z)))
                    e.action=e.tell.word;
            }
            e.tell.remaining=Math.max(0,e.tell.remaining-dt);return
        }
        if(s.demo)return;
        const p=target(s,e),f=e.hero?ranger:families[e.model-1];
        if(!p)return;
        const dx=p.x-e.x,dz=p.z-e.z;
        let d=Math.hypot(dx,dz);
        e.heading=Math.atan2(-dx,-dz);
        const plan=e.rank>=3&&tactics[e.model];
        if(plan&&(e.model!==6||e.ai==='cooperative')&&sidestep(s,e,p,d)){
            if(e.attack>0||!shouldCommit(e,p))return;
            d=Math.hypot(p.x-e.x,p.z-e.z);
        }
        if(e.model===6){
            if(e.ai==='manual'){e.action='Ready';e.intent='Awaiting a cue';return}
            return frogAct(s,e,p,f,d);
        }
        if(e.hero)return rangerAct(s,e,p,d);
        if(e.stepTick!==s.tick&&dodge(s,e,f))return;
        const opener=P.beats[f.scores[e.rank-1][0]];
        const reach=opener.advance===undefined?(plan?plan[0]:f.range):Math.min(f.range,opener.advance+opener.radius-.1);
        // A guard also opens a defensive sequence against a distant shooter.
        const defend=plan&&opener.shield&&readWarning(p.tell);
        if(e.attack<=0 && (e.beat||e.posted||d<=reach||defend)&&(!plan||shouldCommit(e,p))){
            cast(s,e,p,f,d);
            return;
        }
        if(e.stepTick===s.tick)return;
        e.action=e.posted?'Focus':e.beat?'Recover':'Stalk';
        if(plan&&positioning(s,e,p,d,reach))return;
        if(e.posted||e.beat||!d)return;
        const pace=dt*(e.slow>0?.42:1);
        if(d>reach){
            // Close decisively when a ranged opponent retreats out of reach.
            const k=pace*e.speed/d;
            e.x+=dx*k;e.z+=dz*k;clamp(e);
        }else P.approach(s,e,f,p,pace,d);
    }
    function heal(s,e,amount,word,p=e){
        amount=Math.min(amount,p.maxHp-p.hp);
        if(amount<=0||!p.hp)return;
        p.hp+=amount;
        if(e!==p)e.healing+=amount;
        if(s.record)log(s,'heal',e,p,word,amount,e===p?e.name+' recovers '+amount:e.name+' heals '+p.name+' for '+amount);
    }
    function ward(s,e,p,word){
        if(!p.ward)p.wardSource=e.index;
        p.ward=true;
        if(s.record)log(s,'ward',e,p,word,0,e===p?e.name+' raises a ward':e.name+' shields '+p.name);
    }
    function support(s,e,word,effect){
        // The garden and nursery lines tend the wounded even before rank IV
        // unlocks the rarer mend/choir beats on other lines.
        const cure=effect.heal||(e.model===16&&(word==='petal'||word==='thorn'&&!e.beat))
            ||(e.model===32&&word==='star');
        if(!cure&&!effect.shield&&!effect.buff)return;
        let ally,urgency=-1;
        for(const p of s.fighters){
            if(!p.hp||p.team!==e.team||p===e||(!cure&&p.ward))continue;
            if((p.x-e.x)**2+(p.z-e.z)**2>(effect.shield?25:64))continue;
            const score=1-p.hp/p.maxHp;
            if(score>urgency){urgency=score;ally=p}
        }
        if(!ally)return;
        if(cure)heal(s,e,effect.heal?18+2*e.rank:8+2*e.rank,word,ally);
        else ward(s,e,ally,word);
    }
    function slow(s,e,p,duration){
        if(p.loadout?.slowScale)duration*=p.loadout.slowScale;
        if(!s.squads||duration>p.slow){
            p.slow=duration;
            p.slowSource=e.index;
        }
    }
    function resolve(s,e){
        const t=e.tell,word=t.word,effect=e.hero?arts[word]:P.beats[word],f=families[e.model-1];
        const stats=e.abilities[word];
        e.strike=1;
        for(const p of s.fighters){
            if(e.team===p.team||!p.hp||!P.inside(t,p))continue;
            if(e.hero&&word==='slash'){
                const dx=p.x-e.x,dz=p.z-e.z;
                if(!Rules.arcContains(crescent,e.heading,dx,dz))continue;
            }
            const kit=p.loadout;
            if(kit&&s.time>=p.gearReady&&((kit.reflectLane&&t.lane)||(kit.melee&&effect.move&&p.tell?.word==='slash'))){
                p.gearReady=s.time+(kit.reflectLane||2.2);
                if(kit.reflectLane){p.primed=true;p.attack=Math.min(p.attack,.08)}
                if(s.record)log(s,'block',p,e,word,0,p.name+' · '+kit.skill+' blocks '+word);
                continue;
            }
            const power=e.hero?effect.damage:(19+e.rank*2)*(effect.power||1)*(e.beat?.8:1)*(e.elite?2.25:1);
            const roll=power*(.91+s.random()*.18);
            const protectedHit=p.ward&&!e.loadout?.pierceWard;
            const amount=Math.min(p.hp,Math.round(roll*(protectedHit?.44:1)));
            if(protectedHit&&p.wardSource>=0&&p.wardSource!==p.index){
                const saved=Math.min(p.hp,Math.round(roll))-amount;
                const source=s.fighters[p.wardSource];
                source.prevented+=saved;
                if(s.record)log(s,'block',source,p,word,saved,source.name+' blocks '+saved+' for '+p.name);
            }
            p.hp-=amount;p.taken+=amount;p.flash=1;p.ward=false;
            e.damage+=amount;e.hits++;stats.hits++;stats.damage+=amount;
            if(s.record)log(s,'hit',e,p,word,amount,e.name+' · '+word+' hits '+p.name+' for '+amount);
            if(!p.hp){
                e.kills++;P.interrupt(p);p.action='Out';
                if(s.record)log(s,'ko',e,p,word,amount,e.name+' defeats '+p.name);
                continue;
            }
            if(e.hero&&word==='nova'&&Rules.canStagger(families[p.model-1].tier)){
                if(p.tell){
                    e.interrupts++;
                    if(s.record)log(s,'interrupt',e,p,word,0,e.name+' interrupts '+p.name);
                }
                P.interrupt(p);p.y=0;
                slow(s,e,p,chime.stagger);Rules.delayAttack(p,chime);
            }
            // The marsh chorus drags prey, the owl arrests a fleeing target,
            // and the flying fox replenishes itself on a successful dive.
            if(e.model===6 && e.rank>=3 && word==='tongue'){
                p.x+=(e.x-p.x)*.24;p.z+=(e.z-p.z)*.24;
                slow(s,e,p,.65);
            }
            if(e.model===18 && word==='gaze'){
                slow(s,e,p,1.3);
                if(e.rank>=3)p.attack+=.36;
            }
            if(e.model===31 && word==='dive')heal(s,e,Math.ceil(amount*.33),word);
            if(word==='thread'||word==='bridge'||word==='thorns')slow(s,e,p,1.2);
            if(s.squads&&e.archetype==='Controller'){
                slow(s,e,p,.75);
                // A brief period of immunity prevents stacked controllers
                // from permanently denying one opponent's attack.
                if(!e.beat&&p.tell&&p.steadfast<=0){
                    P.interrupt(p);
                    p.steadfast=4.5;p.attack=.45;p.action='Staggered';
                    e.interrupts++;
                    if(s.record)log(s,'interrupt',e,p,word,0,e.name+' interrupts '+p.name);
                }
            }
        }
        if(e.hero){
            e.tell=null;
            e.attack=e.loadout?.melee&&word==='slash'?1.08:t.lane?.28:Rules.recovery;
            return;
        }
        P.beginDash(e,t,effect);
        if(effect.heal)heal(s,e,Math.ceil(e.maxHp*.09),word);
        if(effect.shield||effect.buff)ward(s,e,e,word);
        if(s.squads)support(s,e,word,effect);
        e.tell=null;
        if(t.manual){e.beat=0;e.attack=.5;return}
        e.beat++;
        if(e.beat===f.scores[e.rank-1].length){
            e.beat=0;e.sequence++;e.bearing*=-1;e.attack=.92+.38*f.windup;
            if(e.model===6&&e.rank===1)e.attack=.98;
        }else e.attack=.16;
    }
    function separate(s){
        const list=s.fighters;
        for(let i=0;i<list.length;i++){
            const e=list[i];
            if(!e.hp)continue;
            for(let j=i+1;j<list.length;j++){
                const p=list[j];
                if(!p.hp)continue;
                const dx=p.x-e.x,dz=p.z-e.z,min=e.radius+p.radius+.13;
                if(dx*dx+dz*dz>=min*min)continue;
                const d=Math.hypot(dx,dz),gap=min-d;
                if(gap<=0)continue;
                const x=d?dx/d*gap:gap,z=d?dz/d*gap:0;
                const share=e.posted?0:p.posted?1:.5;
                e.x-=x*share;e.z-=z*share;
                p.x+=x*(1-share);p.z+=z*(1-share);
                clamp(e);clamp(p);
            }
        }
    }
    function teamResult(s){
        let left,right;
        for(const f of s.fighters)if(f.hp){
            // The winner index identifies a survivor, not an atlas id.
            if(f.team===0){if(!left||f.hp>left.hp)left=f}
            else if(!right||f.hp>right.hp)right=f;
        }
        if(left&&right&&s.time<limit)return;
        s.timeout=!!(left&&right);
        let captain=left||right;
        if(s.timeout){
            // Fraction of team health remaining is comparable across 1v3.
            // Break ties on damage, then a seeded lot.
            let hp0=0,hp1=0,max0=0,max1=0,damage=0;
            for(const f of s.fighters){
                if(f.team===0){hp0+=f.hp;max0+=f.maxHp;damage+=f.damage}
                else {hp1+=f.hp;max1+=f.maxHp;damage-=f.damage}
            }
            const margin=hp0*max1-hp1*max0||damage||s.random()-.5;
            captain=margin>0?left:right;
        }
        s.winner=captain.index;
        s.winningTeam=captain.team;
        if(s.record)log(s,'win',captain,null,'',0,'Team '+(captain.team+1)+(s.timeout?' wins on points':' wins'));
    }
    function step(s){
        if(s.winner!==null)return s;
        s.time=++s.tick/30;
        for(const e of s.fighters)if(e.hp){
            act(s,e);
            if(e.target>=0&&s.fighters[e.target].hp)s.fighters[e.target].attention+=dt;
        }
        separate(s);
        // A seeded initiative roll only when multiple casts land together
        // avoids a persistent advantage for the left side of a bracket.
        let ready=0;
        for(const e of s.fighters)if(e.tell&&!e.tell.remaining)ready++;
        if(ready){
            const n=s.fighters.length,start=ready>1?Math.floor(s.random()*n):0;
            for(let i=0;i<n;i++){
                const e=s.fighters[(start+i)%n];
                if(e.tell&&!e.tell.remaining)resolve(s,e);
            }
        }
        if(s.squads){teamResult(s);return s}
        let alive=0,last;
        for(const e of s.fighters)if(e.hp){alive++;last=e}
        if(alive===1||s.time>=limit){
            s.timeout=alive>1;
            if(s.timeout){
                // Judges compare remaining health fraction, then damage, then seeded lot.
                let best=-1;
                for(const e of s.fighters)if(e.hp){
                    const score=Math.round(1e6*e.hp/e.maxHp)*1e5+e.damage+s.random();
                    if(score>best){last=e;best=score}
                }
            }
            s.winner=last.index;
            s.winningTeam=last.team;
            if(s.record)log(s,'win',last,null,'',0,last.name+(s.timeout?' wins on points':' wins'));
        }
        return s;
    }
    return {create,trial,rimTrial,abilities,demonstration,step,dt,limit,radius,heroId,frogMoves,setFrogAI,frogCast};
});
