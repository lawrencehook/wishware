// One simulation tick drives both the watch page and the batch worker.
// No DOM or persistent storage. A run owns its own hero and floor cache.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(
        require('./maze'),require('./combat'),require('./arts'),require('./requests'),
        require('./campaign'),require('./progress'),require('./campaign-floor'),require('./dungeon-pilot'),require('./deep-routes'));
    else root.CampaignPilot=factory(root.MazeWorld,root.DungeonCombat,root.Arts,root.Requests,
        root.Campaign,root.DungeonProgress,root.CampaignFloor,root.DungeonPilot,root.DeepRoutes,root.CampaignSupply);
})(globalThis,function controller(Maze,Combat,Arts,Requests,Campaign,Progress,Floor,Pilot,Deep,Supply){
    'use strict';
    const CELL=3.2,HZ=30;
    const plans={
        balanced:{skills:[0,1,2,0,0,1],bow:'balanced',relic:'ember',vitality:1},
        archery:{skills:[0,0,0,2,1,2],bow:'quick',relic:'lens',vitality:.6},
        melee:{skills:[1,1,1,0,0,0],bow:'heavy',relic:'thorn',vitality:1.3},
        magic:{skills:[2,2,2,0,0,0],bow:'piercing',relic:'ember',vitality:.85}
    };
    const names={bow:'Bow',vitality:'Vitality',speed:'Boots',multishot:'Multishot'};
    const carried=['talents','requests','archeryXP','coins','multishotLevel','singleShot','vitalityLevel',
        'highestDepth','bowStyle','bowLevel','speedLevel','health','relic','relics','heritage'];
    function transfer(from,to){
        for(const key of carried)if(from[key]!==undefined)to[key]=from[key];
        to.bowUnlocks=[...from.bowUnlocks];
        to.arrows=[];
        to.cooldown=to.hitGraceUntil=0;
        const max=to.maxHealth;
        to.highestDepth=Math.max(to.depth,from.highestDepth);
        to.health+=to.maxHealth-max;
    }
    // Explore one affordable detour. A guarded chest can extend the fight
    // and may have to be abandoned if its defenders haven't fallen yet.
    function routeFor(run,plan,explore){
        if(!explore)return Maze.smoothRoute(run.maze.grid,run.entryRoute);
        const {grid,start,exit}=run.maze;
        const owned=chest=>!!(Combat.RELICS?.[chest.relic]?.bit & run.relics);
        let best,score=Infinity;
        for(const chest of run.chests){
            if(chest.state==='open')continue;
            const cell=[chest.room.cx,chest.room.cz];
            const a=Maze.route(grid,start,cell),b=Maze.route(grid,cell,exit);
            if(!a.length||!b.length)continue;
            const extra=a.length+b.length-1-run.entryRoute.length;
            const preferred=chest.relic===plan.relic&&!owned(chest);
            if(extra>(preferred?32:14))continue;
            const cost=extra+(chest.guarded?5:0)-(preferred?16:0);
            if(cost<score){score=cost;best=[a,b]}
        }
        return best?Maze.smoothRoute(grid,best[0]).concat(Maze.smoothRoute(grid,best[1]).slice(1)):
            Maze.smoothRoute(grid,run.entryRoute);
    }
    // Stratify builds, then vary behaviour independently of world generation.
    function playerProfile(id){
        const rng=Maze.random('player/'+id),between=(a,b)=>a+(b-a)*rng();
        const build=['archery','melee','magic','balanced'][id%4];
        const range={archery:9,melee:2.2,magic:4,balanced:5.5}[build];
        return {id,build,range:range*between(.75,1.25),precision:between(.35,.95),
            reaction:between(.07,.46),delay:between(.04,.35),lead:between(.35,1.15),
            scatter:between(.018,.11),side:rng()<.5?-1:1,caster:between(.43,1),
            explore:between(.2,1),returnAt:between(.18,.66),defense:between(.55,1.55),
            fan:build==='melee'||(build!=='archery'&&rng()<.38)};
    }
    const rules={
        normal:'All choices',legacy:'Previous gear AI',both:'No swaps or magic',locked:'No unequips or swaps',arrows:'No arrows',melee:'No melee',magic:'No magic',
        stairsChime:'Chime only at stairs',stairsSweep:'Sweep only at stairs',stairsBoth:'No swaps, Chime only at stairs',
        starter:'Starter kit',shop:'No purchases',weapon:'Starting bow style',
        longbow:'Longbow when affordable',quickdraw:'Quickdraw when affordable',fan:'Skip Multishot',
        damage:'No bow upgrades',vitality:'No vitality',health:'Buy only vitality',skills:'No skills',relic:'No relics',rescue:'Buy after first defeat'
    };
    // This experiment gives everyone the same first Multishot rank at F2.
    // Keep these arms separate from the shop rule that skips the purchase.
    const routes=Object.freeze({checkpoint:'Repeat from checkpoints',...Supply?.routes});
    const arrowModes={single:'Single only',spread:'Spread only',adaptive:'Switch by aim'};
    function summarizeArrowMode(rows){
        const ordered=[...rows].sort((a,b)=>a.seed-b.seed);
        if(ordered.length!==100||ordered.some((row,i)=>row.seed!==i))throw RangeError('Expected seeds 0 through 99');
        const sum=key=>ordered.reduce((n,r)=>n+r[key],0);
        const first=ordered.find(r=>r.firstSwitch!=null);
        return {wins:ordered.filter(r=>r.success).length,clean:ordered.filter(r=>r.success&&!r.deaths).length,
            deaths:sum('deaths'),single:sum('singleShots'),spread:sum('spreadShots'),
            outcomes:ordered.map(r=>r.success?(r.deaths?1:2):0).join(''),
            clip:first&&{seed:first.seed,at:Math.max(0,Math.floor(first.firstSwitch)-3)}};
    }
    // Decide once per village visit. Use the last expedition's visible cues
    // and actual damage, never future rooms, enemy placements or trial IDs.
    function equipmentPlan(hero,profile,rule,trip){
        // The stairs-only control restricts casts, leaving the original
        // close-range profile and its workshop choices available.
        const arrows=rule!=='arrows',melee=rule!=='melee';
        const close=melee&&(!arrows||profile.range<=3);
        const aim=trip.shots>=15?trip.headshots/trip.shots:profile.precision;
        const underFire=trip.fire>0&&trip.fire*3>=trip.damage;
        const pressure=trip.sentinelHits>0&&aim<.6;
        const late=hero.highestDepth>=10;
        const plan={bow:'quick',reason:'Fast follow-up shots',fan:arrows&&(close&&profile.fan||hero.bowLevel>=3&&trip.split>=2),
            relic:'none',benefit:'Keep full arrow and Chime damage'};
        if(late||pressure||close){
            plan.bow='heavy';
            plan.reason=late?'Interrupt sustained casts':pressure?'Interrupt sentinel charges':'Interrupt at close range';
        }
        if(!late&&trip.dead&&hero.bowStyle===plan.bow&&arrows){
            // After a defeat try a different recovery/impact tradeoff.
            plan.bow=plan.bow==='heavy'?'quick':'heavy';
            plan.reason=plan.bow==='heavy'?'Break attacks after defeat':'Recover faster after defeat';
        }
        const owns=id=>!!(hero.relics&Combat.RELICS[id].bit);
        if(owns('ember')&&(late||underFire||(!close&&arrows))){
            plan.relic='ember';
            plan.benefit=late?'Guard against sustained ground attacks':underFire?'Reduce the ground attacks that hit last trip':'Cover ranged exchanges';
        }else if(owns('thorn')&&close&&(!arrows||trip.sweeps>0)){
            plan.relic='thorn';
            plan.benefit='Recover health on Sweep';
        }else if(owns('lens')&&arrows&&aim>.35){
            plan.relic='lens';
            plan.benefit='Extend headshot staggers';
        }else if(owns('ember')){
            plan.relic='ember';
            plan.benefit='Reduce ground damage';
        }
        return plan;
    }
    function freshTrip(){
        return {damage:0,fire:0,sentinelHits:0,sweeps:0,shots:0,split:0,headshots:0,dead:false};
    }
    function create({seed=0,build='balanced',goal=15,maxAttempts=12,rule='normal',player=(seed*37+13)%100,freeze=false}={}){
        if(!Number.isInteger(player)||player<0||player>=100)throw RangeError('Invalid player');
        const profile=build==='population'?playerProfile(player):null;
        if(profile)build=profile.build;
        const tripRule=Object.hasOwn(routes,rule)?rule:null;
        const supply=tripRule&&tripRule!=='checkpoint'?Supply.create(tripRule,profile):null;
        if(tripRule)rule='normal';
        const modeTrial=Object.hasOwn(arrowModes,rule);
        if(!modeTrial&&!Object.hasOwn(rules,rule))throw RangeError('Invalid trial rule');
        const shotMode=modeTrial?rule:profile?'adaptive':undefined;
        const starter=rule==='starter',locked=rule==='locked'||rule==='both'||rule==='stairsBoth';
        if(!Object.hasOwn(plans,build)||!Number.isInteger(seed)||seed<0||seed>=100||
            !Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>36||
            !Number.isInteger(goal)||goal<2||(goal>15&&goal!==31))throw RangeError('Invalid campaign options');
        if(typeof freeze!=='boolean' || (freeze && goal!==31))throw RangeError('Late purchase comparison requires goal 31');
        if(goal===31&&!Deep?.create)throw Error('Load the deep routes for the floor 30 trial');
        const plan=plans[build],floors=new Map();
        let gear=plan,trip=freshTrip();
        const totals={seconds:0,kills:0,shots:0,sweeps:0,pulses:0,damage:0,deaths:0,chests:0,spent:0,earned:0,returns:0,lost:0,
            bowSwaps:0,relicSwaps:0,dispels:0,breaks:0,singleShots:0,spreadShots:0,firstSwitch:null};
        let lastShot;
        let ticks=0,wait=0,pilot,turnBack=false,spendingClosed=false,returnFloor=0;
        const sim={profile,seed,build,goal,maxAttempts,done:false,phase:'village',depth:0,attempt:0,cleared:0,
            run:new Combat.Run({},0),map:null,player:{x:0,z:0,y:0},route:[],stop:'inn',
            action:'Preparing for the expedition',last:null,log:[],totals,step,summary};
        if(supply){
            sim.run.heritage=Progress.heritage({},1);
            sim.village=supply.report;
        }
        function note(text){
            sim.log.push({time:totals.seconds,text});
        }
        function summary(){
            const r=sim.run;
            return {...totals,seed,build,goal,depth:sim.depth,attempt:sim.attempt,cleared:sim.cleared,
                highestDepth:r.highestDepth,phase:sim.phase,done:sim.done,success:sim.phase==='complete',
                archeryXP:r.archeryXP,archeryLevel:r.archeryLevel,coins:r.coins,talents:r.talents||0,
                health:r.health,maxHealth:r.maxHealth,bowStyle:r.bowStyle,bowLevel:r.bowLevel,
                speedLevel:r.speedLevel,vitalityLevel:r.vitalityLevel,multishotLevel:r.multishotLevel,
                relic:r.relic||'none',relics:r.relics||0,projects:Campaign.status(r.highestDepth).projects};
        }
        function finish(success,text){
            sim.phase=success?'complete':'exhausted';
            sim.done=true;
            sim.action=text;
            note(text);
        }
        function learn(r){
            if(starter||rule==='skills'||!Arts.points(r))return;
            const path=plan.skills[Arts.spent(r)];
            if(Arts.learn(r,path))note('Learned '+Arts.paths[path][Arts.rank(r,path)+1][0]);
        }
        function purchase(r){
            if(starter||rule==='shop'||(rule==='rescue'&&!totals.deaths))return;
            const choices=[];
            if(!r.bowLevel)choices.push('bow');
            if(!r.vitalityLevel)choices.push('vitality');
            const style=rule==='longbow'?'heavy':rule==='quickdraw'?'quick':gear.bow;
            if(r.bowStyle!==style)choices.push(style);
            if(!modeTrial&&rule!=='arrows'&&rule!=='fan'&&gear.fan&&r.multishotLevel<1)choices.push('multishot');
            if(r.speedLevel<Math.min(3,1+Math.floor(r.highestDepth/5)))choices.push('speed');
            const defense=r.vitalityLevel<r.bowLevel*plan.vitality*(profile?.defense??1);
            choices.push(...(defense?['vitality','bow']:['bow','vitality']));
            for(const kind of choices){
                if(((locked||rule==='weapon'||rule==='arrows')&&Combat.BOWS[kind])||(rule==='damage'&&kind==='bow'))continue;
                if((rule==='vitality'&&kind==='vitality')||(rule==='health'&&kind!=='vitality'))continue;
                const price=r.cost(kind);
                // Stop spending at the first shop after reaching floor 15.
                // Free equipment changes, rest, skill points and XP still work.
                if(price===null || (spendingClosed && price>0) || !r.buy(kind))continue;
                totals.spent+=price;
                if(Combat.BOWS[kind])totals.bowSwaps++;
                if(Combat.BOWS[kind]&&profile){
                    const why=kind===gear.bow?gear.reason:'Trial bow';
                    return Combat.BOWS[kind].name+' · '+why+(price?' · −'+price+' coins':' · free switch');
                }
                return (Combat.BOWS[kind]?.name || names[kind]+' '+r[kind+'Level'])+' · −'+price+' coins';
            }
        }
        function visit(stop,text){
            sim.stop=stop;sim.action=text;
            note(text);wait=HZ;
        }
        function errands(){
            const r=sim.run;
            if(sim.stop==='waygate'){
                sim.attempt++;
                enter(destination());
                returnFloor=0;
                return;
            }
            const favor=Requests.status(r);
            if(favor?.ready&&Requests.claim(r,favor.npc)){
                totals.earned+=favor.coins;
                return visit(favor.npc,favor.name+' · '+favor.title+' · +'+favor.coins+' coins');
            }
            if(r.buy('heal'))return visit('inn','Tansy restored full health');
            const work=supply?.build(r,totals.seconds);
            if(work)return visit('guide',work);
            if(Arts.points(r))learn(r);
            if(!starter&&!locked&&rule!=='relic'&&r.relic!==gear.relic&&r.equipRelic?.(gear.relic)){
                totals.relicSwaps++;
                return visit('workshop',(gear.relic==='none'?'Removed relic':'Equipped '+Combat.RELICS[gear.relic].name)+
                    (gear.benefit?' · '+gear.benefit:''));
            }
            const item=purchase(r);
            if(item)return visit('workshop',item);
            const provision=supply?.pack(r,totals.seconds,spendingClosed);
            if(provision){
                totals.spent+=provision.cost;
                return visit('keeper',provision.label);
            }
            visit('waygate','Expedition '+(sim.attempt+1)+' · '+(returnFloor?'Resume floor ':'Gate to floor ')+destination());
        }
        function destination(){
            if(returnFloor && floors.has(returnFloor))return returnFloor;
            return Math.max(1,5*Math.floor(sim.run.highestDepth/5));
        }
        function village(dead){
            const r=sim.run;
            // Walking home leaves the arrival stairs available for this expedition.
            // Defeat resets the cached floors and the Waygate to the last checkpoint.
            returnFloor=dead||tripRule==='checkpoint'?0:r.depth;
            if(dead){
                const lost=Math.ceil(r.coins*.25);
                totals.lost+=lost;totals.deaths++;
                r.coins-=lost;
                floors.clear();
                note('Defeated on floor '+r.depth+' · −'+lost+' coins');
            }
            if(sim.attempt>=maxAttempts)return finish(false,'Expedition limit reached');
            if(profile){
                trip.dead=dead;
                gear=rule==='legacy'?{...plan,fan:profile.fan}:equipmentPlan(r,profile,rule,trip);
                trip=freshTrip();
            }
            if(freeze && r.highestDepth>=15 && !spendingClosed){
                spendingClosed=true;
                note('Floor 15 · No further spending. Free rest and training continue.');
            }
            totals.returns++;
            sim.run=new Combat.Run({},0);
            transfer(r,sim.run);
            if(dead)sim.run.health=sim.run.maxHealth;
            sim.player={x:0,z:0,y:0};
            sim.map=null;sim.depth=0;sim.last=null;sim.route=[];
            sim.phase='village';
            visit('inn',dead?'Recovered in Bellwick':'Back in Bellwick');
        }
        function enter(depth){
            const previous=sim.run;
            // A new death rolls fresh rooms. Returning alive resumes the
            // same chests, enemies and doors left on this landing.
            const key=Pilot.seed(depth,seed)+(totals.deaths?'-retry-'+totals.deaths:'');
            // Use the same three hand-drawn routes and fallback as the live stairs.
            const run=floors.get(depth)||new Combat.Run(Deep?.create(key,depth)||Floor.create(key,depth),depth);
            Progress.cacheFloor(floors,depth,run);
            transfer(previous,run);
            if(modeTrial&&depth===2&&!run.multishotLevel){
                run.multishotLevel=1;
                run.singleShot=rule==='single';
                note('Arrow test · Rank 1 Multishot granted for free');
            }
            sim.map=run.maze;sim.run=run;sim.depth=depth;
            supply?.enter(run);
            sim.player={x:run.maze.start[0]*CELL,z:run.maze.start[1]*CELL,y:0};
            sim.phase='dungeon';sim.last=null;sim.stop=null;sim.route=[];
            const first=depth>previous.highestDepth;
            sim.action='Floor '+depth+' · '+run.maze.layout;
            note(sim.action);
            if(run.gate&&!run.gate.open)note(run.gate.hint);
            if(Combat.trials[depth])note(Combat.trials[depth].kind+' · '+Combat.trials[depth].hint);
            if(first){
                const project=Campaign.projects.find(p=>p.floor===depth);
                if(project)note(project.name+' · '+project.benefit);
            }
            if(depth===goal)return finish(true,goal===31?'Floor 30 cleared':Campaign.journal(depth));
            // Returning from the arrival stairs is legal. There is no
            // mid-floor teleport, nor an unlocked gate on every floor.
            turnBack=first && sim.attempt<maxAttempts && (depth===2 || depth%5===0 ||
                (run.health<run.maxHealth*(profile?.returnAt??.42) && run.coins>=run.cost('vitality')));
            const stream=player+'/'+player+'/'+depth+'/'+totals.deaths;
            sim.route=routeFor(run,plan,depth>sim.cleared&&(!profile||Maze.random(stream+'/loot')()<profile.explore));
            // Only the population workshop studies missed opportunities.
            // The live game never scans for an unowned upgrade.
            const observePair=profile&&!modeTrial&&!run.multishotLevel&&run.bowLevel>=3&&
                rule!=='arrows'&&rule!=='fan'&&rule!=='legacy'?()=>trip.split++:null;
            pilot=Pilot.create(run,'ranger',{route:sim.route,limit:240,rule,profile,shotMode,observePair,random:Maze.random(stream)});
            wait=HZ;
        }
        function step(){
            if(sim.done)return sim;
            totals.seconds=++ticks/HZ;
            if(wait>0){wait--;return sim}
            if(sim.phase==='village'){errands();return sim}
            if(turnBack){village(false);return sim}
            const r=sim.run,p=sim.player;
            const used=supply?.use(r,p,totals.seconds,sim.attempt>=maxAttempts);
            if(used){
                note(used.label);
                if(used.recall){
                    // C puts the player back at the actual stairs. F on
                    // the next step makes the same voluntary return.
                    sim.last=null;sim.action=used.label;turnBack=true;
                    return sim;
                }
            }
            const fire=r.fire;
            sim.last=pilot.tick(p,1/HZ);
            sim.action=sim.last.action;
            if(sim.last.art==='sweep'){totals.sweeps++;trip.sweeps++}
            if(sim.last.art==='pulse')totals.pulses++;
            if(r.health>0)for(const c of r.chests){
                if(c.state!=='open'&&Math.hypot(c.x-p.x,c.z-p.z)<2.4&&r.clearLine(p,c)){
                    r.openChest(c);
                    // Retain the same detours and rewards. Unequip the automatic first drop.
                    if(starter||rule==='relic')r.equipRelic('none');
                    break;
                }
            }
            for(const e of r.drainEvents()){
                Requests.record(r,e);
                const find=supply?.find(r,e);
                if(find)note(find);
                if(e.type==='kill'){totals.kills++;totals.earned+=e.coins}
                if(e.type==='unseal')note(e.name+' opened');
                if(e.type==='challenge')note(e.kind+' · Guardian attack');
                if(e.type==='dispel'){totals.dispels++;note('Chime dispelled '+e.kind)}
                if(e.type==='interrupt'){totals.breaks++;note(e.kind+' interrupted')}
                if(e.type==='shot'){
                    totals.shots++;trip.shots++;
                    if(r.multishotLevel){
                        const mode=r.singleShot?'single':'spread';
                        if(r.singleShot)totals.singleShots++;else totals.spreadShots++;
                        if(lastShot&&mode!==lastShot&&totals.firstSwitch==null){
                            totals.firstSwitch=totals.seconds;
                            note('First switch to '+mode+' · Floor '+sim.depth);
                        }
                        lastShot=mode;
                    }
                }
                if(e.type==='hit'&&e.headshot)trip.headshots++;
                if(e.type==='damage'){
                    totals.damage+=e.amount;r.riposte=2;
                    trip.damage+=e.amount;
                    if(fire&&fire.x===e.x&&fire.z===e.z)trip.fire+=e.amount;
                    else if(r.enemies.some(foe=>foe.tier==='sentinel'&&foe.x===e.x&&foe.z===e.z))trip.sentinelHits++;
                }
                if(e.type==='treasure'){
                    totals.chests++;totals.earned+=e.coins;
                    note('Chest · +'+e.coins+' coins'+(e.relic?' · '+Combat.RELICS[e.relic].name:''));
                }
                if(e.type==='levelUp')learn(r);
            }
            if(r.health<=0)village(true);
            else if(pilot.stats.blocked)finish(false,'Blocked on floor '+sim.depth+' · '+pilot.stats.blocked);
            else if(pilot.stats.clear){
                sim.cleared=Math.max(sim.cleared,sim.depth);
                enter(sim.depth+1);
            }else if(pilot.stats.timeout)finish(false,'Time limit on floor '+sim.depth);
            return sim;
        }
        return sim;
    }
    // Explicit composition keeps village prices out of the combat-only
    // worker and lets both engines run side by side without mutable globals.
    function withVillage(service){
        return controller(Maze,Combat,Arts,Requests,Campaign,Progress,Floor,Pilot,Deep,service);
    }
    return {create,rules,arrowModes,routes,withVillage,summarizeArrowMode,playerProfile,equipmentPlan};
});
