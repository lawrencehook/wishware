// Short, repeatable practice from real campaign decisions. Select by what is
// happening on the floor. No authored positions, free casts or frozen enemies.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./patterns'),require('./arts'),require('./field-warden'));
    else root.FieldDrills=factory(root.DungeonPatterns,root.Arts,root.FieldWarden);
})(globalThis,function(Patterns,Arts,Warden){
    'use strict';
    const gap=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
    function faces({player:p,last},e){
        const d=gap(p,e);
        return d>0&&((p.x-e.x)*Math.sin(last.yaw)+(p.z-e.z)*Math.cos(last.yaw))/d>.9;
    }
    function ready(r,ability){return !r.actionWait&&!r[ability+'Wait']}
    function field(sim,kind,ability,delay){
        const {run:r,player:p}=sim,f=r.fire;
        return f?.initial && f.kind===kind && f.next-r.time>=delay && ready(r,ability) &&
            r.inFire(p) && r.clearLine(f,p);
    }
    function lock({run:r,player:p}){
        return r.gate && !r.gate.open && !r.sealed && ready(r,r.gate.kind) &&
            gap(p,r.gate)<2.4 && r.clearLine(p,r.gate);
    }
    function bursting(r,p){
        return r.enemies.find(e=>e.tier==='sentinel' && e.health>0 && e.tell?.counter &&
            e.tell.word==='dart' && e.tell.chain && !e.tell.lane && e.tell.remaining>=.8 && Patterns.inside(e.tell,p) && r.clearLine(e,p));
    }
    function hunter(sim){
        const {run:r,player:p}=sim;
        return r.enemies.find(e=>e.tier==='hunter' && e.tell?.counter && e.tell.remaining>.55 &&
            Patterns.inside(e.tell,p) && faces(sim,e) && r.clearLine(e,p));
    }
    function singer({run:r,player:p}){
        return r.enemies.find(e=>e.model===6 && e.tell?.word==='note' && e.tell.remaining>.51 &&
            Patterns.inside(e.tell,p) && r.clearLine(e,p));
    }
    function wick({run:r,player:p}){
        return r.enemies.find(e=>e.health>0 && e.tell?.wickCall && !e.tell.wickReply &&
            e.tell.remaining>.95 && gap(p,e)<9 && r.clearLine(p,e));
    }
    const all=[
        {id:'fissure',floor:1,seed:19,at:9,title:'Three strikes',goal:'Avoid all three strikes',
            detail:'Cross the red lane and stay out, or cancel it with Chime.',
            keys:'A or D to move · R to ring Chime',tap:'Move sideways or tap Chime',
            when:s=>field(s,'Fissure','pulse',.85)&&s.run.fire.pulses===3},
        {id:'burst',floor:1,seed:91,at:10,title:'Stone burst',goal:'Dodge both shocks',
            detail:'The Sentinel cracks the same circle twice. Step left and stay out, or break its line of sight to the right.',
            keys:'Hold A to dodge · D for cover',tap:'Drag left to dodge · Right for cover',
            when:s=>{
                const {run:r,player:p}=s;
                if(r.fire||r.arrows.length||r.hitGraceUntil>r.time)return false;
                const e=bursting(r,p);
                return e&&faces(s,e);
            }},
        {id:'knot',floor:2,seed:19,at:171,title:'Thorn knot',goal:'Cut the roots on the stairs',
            detail:'Face the knot and Sweep across it. Arrows leave the roots intact.',
            keys:'Right click or V to Sweep',tap:'Tap Sweep at the knot',
            when:s=>lock(s)&&s.run.gate.kind==='sweep'&&faces(s,s.run.gate)},
        {id:'chime',floor:3,seed:8,at:183,title:'Silent bell',goal:'Wake the stair bell',
            detail:'Ring Chime within earshot of the bell to open the stairs.',
            keys:'R to ring Chime',tap:'Tap Chime near the bell',
            when:s=>lock(s)&&s.run.gate.kind==='pulse'},
        {id:'hook',floor:4,seed:2,at:210,title:'Hook throw',goal:'Dodge the Hunter’s counter',
            detail:'Your shot gave you away. The Hunter throws at the spot where you fired. Move across the line.',
            keys:'Hold A or D to sidestep',tap:'Drag the pad sideways',
            when:s=>!s.run.fire&&!s.run.arrows.length&&!!hunter(s)},
        {id:'echo',floor:5,seed:87,at:370,title:'Bronze Toll',goal:'Reflect the bell echo',
            detail:'The circle stays where you stood. Ring Chime inside it before the echo lands.',
            keys:'R to reflect',tap:'Tap Chime inside the ring',
            when:s=>s.run.bronzeToll?.echoClock>1 && ready(s.run,'pulse') &&
                Arts.canDispel(s.run,s.player)&&faces(s,s.run.bronzeToll)},
        {id:'refrain',floor:5,seed:25,at:309,title:'Six brass tags',goal:'Avoid the bronze band',
            detail:'The bronze band strikes once. Walk inside its inner edge, close to the guardian.',
            keys:'Hold W · Stop near the guardian',tap:'Move forward and stop near the guardian',
            when:s=>{
                const {run:r,player:p}=s,f=r.fire;
                return f?.kind==='Refrain'&&f.initial&&f.next-r.time>1.33&&
                    r.inFire(p)&&r.clearLine(f,p)&&gap(p,f)>4&&faces(s,f)&&!r.arrows.length;
            }},
        {id:'note',floor:6,seed:62,at:338,title:'Reed song',goal:'Escape Pond Pip’s note',
            detail:'The note lands where the frog aimed. Back out of the doorway before it sounds.',
            keys:'Hold S to retreat',tap:'Pull back on the pad',
            when:s=>{const e=singer(s);return !!e&&faces(s,e)&&!s.run.arrows.length}},
        {id:'soulfire',floor:7,seed:39,at:361,title:'Soulfire',goal:'Dispel the violet fire',
            detail:'Once it sticks, the fire can move with you. Ring Chime before the first burn.',
            keys:'R to dispel',tap:'Tap Chime in the fire',
            when:s=>field(s,'Soulfire','pulse',1.15)},
        {id:'den',floor:8,seed:65,at:370,title:'The listening den',goal:'Hit two mice with separate arrows',
            detail:'Fire one fan at the nearest mouse. A green bracket marks a side shot.',
            keys:'X to switch · Hold J or left click to fire',tap:'Tap Use fan · Aim with Fire',
            when:({run:r,player:p})=>r.multishotLevel>0&&r.singleShot&&!r.arrows.length&&
                !r.actionWait&&!r.cooldown&&r.enemies.filter(e=>e.pack&&gap(p,e)<11&&r.clearLine(p,e)).length>=3},
        {id:'briars',floor:9,seed:3,at:442,title:'Briars',goal:'Sever the briars',
            detail:'Cut the roots at your feet before they catch you. Chime cannot break a vine.',
            keys:'Right click or V to Sweep',tap:'Tap Sweep inside the briars',
            when:s=>field(s,'Briars','sweep',1.15)},
        {id:'silk',floor:10,seed:10,at:406,title:'The silk crossing',goal:'Escape both silk lines',
            detail:'Two strands meet at your feet. Step sideways, fire a Fan into both spiders or jump on cue.',
            keys:'A or D to step · J to fire · Space on Jump',tap:'Move sideways · Tap Fire or jump on cue',
            when:s=>{
                const {run:r,player:p}=s;
                return r.multishotLevel>0&&!r.singleShot&&!r.arrows.length&&!r.actionWait&&!r.cooldown&&!r.fire&&
                    r.enemies.filter(e=>e.loom&&e.tell?.word==='thread'&&e.tell.remaining>=.85&&
                        Patterns.inside(e.tell,p)&&r.clearLine(e,p)&&faces(s,e)).length===2;
            }},
        {id:'fault',floor:12,seed:52,at:507,title:'A bell and a moth',goal:'Avoid the first Fault pulse',
            detail:'Fire a Fan at the moth to hit both foes. One Longbow shot at the bell guardian also stops Fault.',
            keys:'J to fire · X to switch · S + A for cover',tap:'Tap Fire · Move back and left for cover',
            when:s=>{
                const {run:r,player:p}=s,f=r.fire;
                if(f?.kind!=='Fault'||!f.initial||f.next-r.time<1.5||!r.inFire(p)||
                    r.bowStyle!=='heavy'||!r.multishotLevel||r.singleShot||r.arrows.length||r.cooldown||r.actionWait)return false;
                const moth=r.enemies.find(e=>e.guide&&e.partner===f.id&&e.health>0);
                const bell=r.enemies.find(e=>e.id===f.id&&e.health>0);
                return moth&&bell&&faces(s,moth)&&faces(s,bell)&&r.clearLine(p,moth)&&r.clearLine(p,bell);
            }},
        {id:'wick',floor:14,seed:54,at:549,title:'The first spark',goal:'Interrupt the first singer',
            detail:'Shoot the mouse with glowing ears before it lights the floor. Another may answer.',
            keys:'J or left click to fire',tap:'Tap Fire to shoot',
            when:s=>!s.run.fire&&!s.run.arrows.length&&!s.run.cooldown&&!s.run.actionWait&&!!wick(s)}
    ];
    const byId=new Map(all.map(d=>[d.id,d]));
    // An opt-in companion to Hook throw. Keep the seed, moment, health
    // and Hunter identical, and leave the normal drill sequence alone.
    const hook=byId.get('hook');
    const mirror={...hook,id:'mirror',title:'Mirror shield',goal:'Guard and return fire',
        when:s=>hook.when(s)&&ready(s.run,'pulse')&&hunter(s).tell.lane,
        detail:'Borrow the Warden’s shield in place of Chime. Face the Hunter and catch one throw. Hold Fire while the shield is up to answer before the second hook.',
        keys:'R to guard · Then hold J or left click',tap:'Tap Guard · Then hold Fire'};
    byId.set(mirror.id,mirror);
    function link(d){return './?drill='+d.id+'#playtest'}
    function parse(params){
        const approach=params.get('approach')==='den';
        const drill=byId.get(approach?'den':params.get('drill'));
        if(!drill||[...params].length!==1)return null;
        const {seed,at,floor}=drill;
        // The estimate is only for the progress bar. Require an actual
        // actionable moment, within a bounded replay of the original plan.
        const options={seed,goal:15,build:'population',player:(seed*37+13)%100,rule:'normal'};
        return {options,floor,drill:approach?null:drill,ticks:30*(at*2+90),estimate:30*at,
            when:s=>s.run.time>=s.run.hitGraceUntil&&(approach?atDoor(s):!!drill.when(s))};
    }
    function atDoor(s){
        const {run:r,player:p}=s;
        if(!r.maze.doors.some(d=>{
            const door={x:d.x*3.2,z:d.z*3.2},dist=gap(p,door);
            return !d.open&&dist<=3.11&&dist>2.75&&faces(s,door);
        }))return false;
        return r.enemies.filter(e=>e.health>0&&e.pack&&!e.alert&&gap(p,e)<11&&!r.clearLine(p,e)).length>=3;
    }
    function next(d){return d===mirror?byId.get('hook'):all[all.indexOf(d)+1]}
    // Frame the subject once, before the timer starts. A doorway can put a
    // mouse well below a level bow. This never follows a moving target.
    // A raw takeover keeps the pilot's exact unadjusted view.
    function frame(d,scene){
        const {run:r,x,z}=scene,p={x,z};
        if(d.id==='mirror'){
            const e=hunter({run:r,player:p,last:scene});
            if(e){
                // Set up one ordinary body shot at the current position.
                // The player still owns all aim after pressing Begin.
                const range=gap(p,e),drop=1.5*(range/32)**2;
                return {...scene,yaw:Math.atan2(x-e.x,z-e.z),pitch:Math.atan2(e.height*.8-1.6+drop,range)};
            }
        }
        if(d.id==='wick'){
            const e=wick({run:r,player:p});
            if(e)return {...scene,yaw:Math.atan2(x-e.x,z-e.z),
                pitch:Math.atan2(e.height*.52-1.6,gap(p,e))};
        }
        if(d.id==='burst'){
            const e=bursting(r,p);
            if(e)return {...scene,yaw:Math.atan2(x-e.x,z-e.z),pitch:-.34};
        }
        if(d.id==='refrain')return {...scene,yaw:Math.atan2(x-r.fire.x,z-r.fire.z),pitch:-.26};
        if(d.id==='den'||d.id==='silk'||d.id==='fault'){
            const e=r.enemies.filter(e=>(d.id==='den'?e.pack:d.id==='fault'?e.guide:e.loom)&&e.health>0&&r.clearLine(p,e))
                .sort((a,b)=>gap(a,p)-gap(b,p))[0];
            if(e)return {...scene,yaw:Math.atan2(x-e.x,z-e.z),
                pitch:Math.atan2(e.height*.52-1.6,gap(p,e))};
        }
        if(['fissure','soulfire','briars','echo'].includes(d.id))
            return {...scene,pitch:Math.min(-.16,scene.pitch)};
        if(d.id==='note')return {...scene,pitch:Math.min(-.2,scene.pitch)};
        return scene;
    }
    // The referee only observes existing combat events. If a field changes
    // or the player breaks the cast, no extra damage or reward is applied.
    function begin(drill,run,player,yaw){
        if(drill===mirror)return Warden.begin(drill,run,player,yaw,hunter({run,player,last:{yaw}}));
        const {id}=drill,start=run.time,field=run.fire;
        const foe=id==='note'?singer({run,player}):id==='hook'?hunter({run,player,last:{yaw}}):
            id==='wick'?wick({run,player}):null;
        const tell=foe?.tell;
        const stone=id==='burst'&&bursting(run,player),first=stone?.tell;
        let shock=null;
        const silk=id==='silk'?run.enemies.filter(e=>e.loom&&e.tell?.word==='thread')
            .map(e=>({e,cast:e.tell})):null;
        const pack=id==='den'?new Set(run.enemies.filter(e=>e.pack).map(e=>e.id)):null;
        const moth=id==='fault'?run.enemies.find(e=>e.guide&&e.partner===field.id):null;
        let struck=false,cutAt;
        const limit=pack?14:8;
        const deadline=tell?start+tell.remaining:id==='echo'?start+run.bronzeToll.echoClock:field?.next;
        const volleys=pack?[]:null;
        let result=null,hurt=0,escape=0,split=null,most=0;
        const tips={
            knot:'A clean cut. Keep moving while Sweep recharges.',
            chime:'Sound reaches the bell from either side. The stair is open.',
            hook:'The Hunter aimed at your old position. Keep moving after a shot.',
            echo:'Chime turns this attack back on the guardian.',
            note:'Cover breaks the singer’s line of sight. Watch for the next call.',
            soulfire:'The fire is gone. A late Chime can also put out attached flames.',
            briars:'Sweep cuts the roots at your feet. You can move at full speed.'
        };
        function finish(won,line,advice='',early){
            if(result)return result;
            const margin=won&&early>0?(early<.05?'Under 0.1':early.toFixed(1))+' s to spare. ':'';
            result={won,line,damage:hurt,seconds:run.time-start,advice:margin+(advice||won&&tips[id]||'')};
            return result;
        }
        function observe(event){
            if(result)return;
            if(event.type==='damage'){
                hurt+=event.amount;
                if(!pack){
                    const late=id==='fissure'&&event.x===field.x&&event.z===field.z&&field.pulses<2;
                    finish(false,'Hit for '+event.amount+' HP',late?'Stay out until the third strike lands.':
                        stone?(shock?'Stay clear of the aftershock or jump on the cue.':'Clear the whole circle before the first shock.'):
                        id==='wick'?'Fire at the pink ears as soon as the call starts.':
                        moth?(struck?'The moth took the hit. Aim the Longbow at the guardian on the left.':'Fire a Fan at the moth or aim a single shot at the guardian.'):
                        silk?'Move sideways at once or wait for the Jump cue. Each spider holds one strand.':
                        id==='refrain'?'The inner circle and the ground beyond the rim are both safe.':'');
                }
            }
            if(event.type==='unseal' && (id==='knot'||id==='chime'))finish(true,'The stairs are open');
            if(event.type==='dispel'){
                if(id==='fissure'&&event.kind==='Fissure'){
                    const n=field.pulses;
                    finish(true,n===3?'Three strikes dispelled':n===2?'Two strikes dispelled':'Last strike dispelled',
                        'Try again on foot. Cross the lane and stay out for three strikes.',field.next-run.time);
                }
                if(id==='refrain'&&event.kind==='Refrain')
                    finish(true,'Refrain reflected','Try stepping close next time. The middle is safe.',deadline-run.time);
                if(id==='echo'&&event.kind==='Echo')finish(true,'Echo reflected','',deadline-run.time);
                if(id==='soulfire'&&event.kind==='Soulfire')finish(true,'Soulfire dispelled','',deadline-run.time);
            }
            if(id==='briars'&&event.type==='interrupt'&&event.kind==='Briars')
                finish(true,'Briars severed','',deadline-run.time);
            if(moth){
                if(event.type==='hit'&&event.id===moth.id&&event.amount>0)struck=true;
                if(event.type==='interrupt'&&event.kind==='Fault'&&event.id===field.id&&field.initial)cutAt=run.time;
            }
            if(pack&&event.type==='hit'&&event.amount>0&&pack.has(event.id)){
                for(const volley of volleys){
                    if(volley.confirm(event.id))split=volley;
                    most=Math.max(most,volley.targets);
                }
            }
        }
        function tick(){
            if(result)return result;
            if(run.health<=0)return finish(false,'You fell');
            if(moth){
                if(cutAt!=null){
                    // The side arrow reaches the nearer guardian a few frames
                    // before the center arrow. Let that release finish flying.
                    if(!struck&&run.arrows.length&&run.time-cutAt<.14)return null;
                    return finish(true,struck?'Both hit · Fault interrupted':'Fault interrupted',
                        struck?'One direct Longbow hit can also silence the guardian.':'Try a Fan at the moth to hit both foes.',deadline-cutAt);
                }
                if(!field.initial)return finish(true,'Clear of the first pulse',
                    'Five pulses remain. Keep the wall between you or interrupt the guardian with the Longbow.');
            }
            if(stone){
                // The follow-up is optional. A headshot, cover or a competing
                // warning can end this sequence before the second cast.
                const next=stone.tell;
                if(!shock&&!first.remaining&&next?.counter&&!next.chain&&!next.lane&&
                    next.x===first.x&&next.z===first.z)shock=next;
                const cast=shock||first;
                if(stone.health<=0||next!==cast){
                    if(cast.remaining>0)return finish(true,'Attack interrupted','You stopped the Sentinel before it struck.');
                    if(shock?.low&&player.y>=.4&&gap(shock,player)<=shock.radius&&
                        run.hitGraceUntil<=run.time&&run.clearLine(stone,player))
                        return finish(true,'Jumped the aftershock','Only the low, teal shock passes beneath your feet.');
                    if(shock)return finish(true,'Both shocks missed','You can also jump the low aftershock on the cue.');
                    if(!run.clearLine(stone,player))return finish(true,'Safe behind cover',
                        'The Sentinel lost sight of you. Try stepping left next time to see the aftershock.');
                    return finish(true,'Clear of the burst','The Sentinel did not follow up. Watch for fresh cracks.');
                }
            }
            if(id==='fissure'&&run.fire!==field)
                return finish(true,'Clear of all three strikes','Chime can also stop the lane while you stand inside it.');
            if(id==='refrain'){
                if(run.fire!==field){
                    if(field.initial)return finish(true,'The bell fell silent','Opening two chests or defeating the guardian ends this attack.');
                    const inside=gap(player,field)<field.inner;
                    const outside=gap(player,field)>field.radius;
                    return finish(true,inside?'Safe in the center':outside?'Clear of the rim':'Sheltered',
                        inside?'This close, Sweep can reach the guardian.':'You can also move into the clear center for a melee attack.',escape);
                }
                if(run.inFire(player))escape=0;
                else if(!escape)escape=deadline-run.time;
            }
            // A single interruption leaves the other warning live. Track
            // only these two casts, even if a new one starts straight away.
            if(silk&&silk.length===2&&silk.every(({e,cast})=>e.health<=0||e.tell!==cast)){
                const broken=silk.filter(({cast})=>cast.remaining>0).length;
                return finish(true,broken===2?'Both strands broken':broken?'One broken, one avoided':'Clear of both strands',
                    broken===2?'A sidestep can save your shot.':'A Fan can interrupt both spiders before they strike.');
            }
            if(tell){
                if(!foe.health||foe.tell!==tell){
                    const interrupted=tell.remaining>0;
                    if(id==='wick')return interrupted?
                        finish(true,'First call stopped','Listen for a reply. Another mouse can take over for a few seconds.',deadline-run.time):
                        finish(false,'The wick caught','A dodge saves you from the hit. Shoot the singer to stop the fire.');
                    return finish(true,interrupted?'Attack interrupted':id==='hook'?'Clear of the hook':'The note missed',
                        interrupted?'You stopped the attack before it landed.':'',interrupted?0:escape);
                }
                if(Patterns.inside(tell,player))escape=0;
                else if(!escape)escape=deadline-run.time;
            }
            if(id==='echo'&&!(run.bronzeToll.echoClock>0))return finish(false,'The echo ended before you reflected it');
            if((id==='soulfire'||id==='briars')&&(run.fire!==field||!field.initial))
                return finish(false,'The first pulse passed');
            if(pack){
                // A Longbow can pierce the two nearest mice one frame before
                // a side arrow finds the third. Score the entire release.
                if(split)return finish(true,(split.targets===3?'Three':'Two')+' mice hit with one volley',
                    'A side arrow connected. The brackets show which mice are in reach at release.');
                const left=run.enemies.filter(e=>pack.has(e.id)&&e.health>0).length;
                if(left<2&&(!left||!volleys.some(v=>!v.expired&&v.targets)))
                    return finish(false,most>1?'One arrow pierced two mice':'Fewer than two mice left',
                        'Catch a second mouse with a side arrow. Watch for a green bracket.');
            }
            if(run.time-start>=limit)return finish(false,'Time’s up');
            return null;
        }
        return {observe,tick,get result(){return result},get goal(){return shock?'One shock left':drill.goal},
            volley(v){
                if(!pack)return;
                for(let i=volleys.length-1;i>=0;i--)if(volleys[i].expired)volleys.splice(i,1);
                volleys.push(v);
            }};
    }
    return {all,mirror,parse,link,next,begin,frame};
});
