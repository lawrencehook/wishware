// One short score per rank. Each beat snapshots its own destination before
// it resolves. These names and debut floors are checked against the 3D board.
(function (root, factory) {
    if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./maze.js'));
    else root.DungeonPatterns = factory(root.MazeWorld);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Maze) {
    'use strict';
    function family(model,floor,type,movement,stages,tier,style,range,windup,technique,score) {
        const names = stages.split('|');
        return {model,floor,type,movement,names,name:names[model>32?0:2],tier,style,range,windup,technique,
            scores:score.split(' ').map(sequence=>sequence.split('.'))};
    }
    const families = [
        family(1, 2, "Critter", "Aerial", "Dusk Moth|Flutterwing|Vesper Crown|Night Sovereign|Eclipse Monarch", "hunter", "circle", 7, 0.77, "Wingfold", "dive bank dive.spark spark.dive.choir eclipse.bank.dive"),
        family(2, 4, "Construct", "Grounded", "Coal Beetle|Cinder Shell|Kilnback|Traveling Forge|Smelter Regent", "sentinel", "guard", 5, 1.12, "Furnace vent", "vent guard.vent vent.rush mend.rush.vent vent.left.right.blast"),
        family(3, 8, "Construct", "Aerial", "Bell Drop|Chapel Weight|Toll Diver|Vault Knell|Last Toll", "hunter", "swing", 8, 0.84, "Clapper", "drop drop.bounce swing.drop drop.bounce.echo drop.ripple.outer"),
        family(4, 1, "Critter", "Grounded", "Wax Pup|Lantern Mouse|Rushwick|Torchrunner|Keeper of Embers", "wanderer", "scurry", 4, 0.74, "Wick leap", "hop sidestep.hop hop.hop hop.ember.hop choir.hop.ring.hop"),
        family(5, 10, "Critter", "Grounded", "Threadling|Lace Spinner|Lace Mother|Silk Matron|Weaver of Bridges", "hunter", "skirt", 7, 0.91, "Silk snare", "thread thread.reel thread.brood thread.mend.brood bridge.thread.brood.reel"),
        family(6, 6, "Critter", "Rooted", "Pond Pip|Gillwhisker|Reed Choir|Briar Cantor|Lotus King", "wanderer", "root", 9, 0.98, "Reed song", "note note.ripple tongue.left.right choir.thorn.tongue ripple.outer.choir.blast"),
        family(7, 25, "Magic", "Aerial", "Ice Bead|Winter Dial|Icebound Orrery|Glass Astronomer|Moon of Still Water", "sentinel", "circle", 8, 1.02, "Ice dial", "orbit orbit.reverse ring.orbit.reverse orbit.shard.reverse ring.shard.cage.core"),
        family(8, 58, "Humanoid", "Grounded", "Coal Child|Dust Walker|Ash Pilgrim|False Guide|Pilgrim King", "wanderer", "guard", 6, 1.06, "Ash step", "stamp stamp.shadow shade.stamp fork.stamp.shade fork.shadow.fork.stamp"),
        family(9, 13, "Critter", "Swimming", "Brook Thread|Wake Runner|Ribbon Eel|Mirror Eel|River Serpent", "hunter", "weave", 6, 0.73, "River cut", "tail leap.tail flank.tail leap.echo.tail loop.reel.tail"),
        family(10, 34, "Magic", "Aerial", "Loose Leaf|Runaway Chapter|The Unwritten|Errant Index|Library of One", "hunter", "flutter", 8, 0.79, "Ink dart", "dart dart.page flock.dart flock.page.exchange memory.return.repeat"),
        family(11, 61, "Construct", "Grounded", "Coal Crab|Lamp Lifter|Hearth Thief|Housebreaker|Walking Inn", "sentinel", "scurry", 4, 1.09, "Stolen hearth", "pinch sidestep.pinch lure.pinch rush.pinch.spark lure.shadow.pinch.blast"),
        family(12, 28, "Critter", "Grounded", "Briar Fawn|Thorn Buck|Thornhart|Grove Warden|Stag of the Old Wood", "sentinel", "guard", 5, 0.93, "Thorn rack", "stamp rush.left guard.left.right rush.thorns.left rush.thorns.right.branches"),
        family(13, 22, "Spirit", "Aerial", "Rain Cap|Veil Drifter|Drowned Parasol|Undertow Mantle|Queen of Rain", "hunter", "drift", 7, 1.15, "Veil sting", "rain veil.rain drop.veil reel.drop.veil curtain.rain.reverse.blast"),
        family(14, 64, "Construct", "Grounded", "Hot Hoop|Spoke Spark|Cinder Wheel|Furnace Rim|Sun Axle", "sentinel", "wheel", 7, 0.83, "Rolling cinder", "roll roll.spark roll.skid roll.skid.ember roll.cross.roll.skid"),
        family(15, 67, "Magic", "Rooted", "Ink Cut|Soft Rip|Violet Seam|Door Eater|World Stitch", "wanderer", "root", 7, 0.96, "Rift bite", "rift rift.snap rift.arch rift.arch.snap stitch.arch.snap.rift"),
        family(16, 19, "Plant", "Rooted", "Rosebud|Sailing Bloom|Rosewake|Briar Nursery|Rose of Returning", "wanderer", "root", 8, 0.91, "Rose thorn", "thorn petal.thorn petal.seed.thorn seed.mend.petal seed.thorn.mend.bloom"),
        family(17, 70, "Critter", "Grounded", "Mudstep|Marsh Strider|Bog Stilts|Fen Dancer|Long Reflection", "hunter", "wade", 5, 0.87, "Fen dance", "step step.kick leap.kick step.leap.triangle reflection.step.kick.triangle"),
        family(18, 40, "Spirit", "Rooted", "Downy Mourner|Dusk Sentry|Mourning Fan|Veiled Oracle|Court of Echoes", "sentinel", "root", 9, 1.04, "Mask gaze", "gaze gaze.mirror gaze.tail.mirror guard.gaze.mirror.shard mirror.gaze.flock.reverse"),
        family(19, 55, "Magic", "Aerial", "Wandering Shadow|Gilded Crescent|Pocket Eclipse|Midnight Sun|The Longest Night", "hunter", "drift", 9, 1.08, "Dark orbit", "dim dim.orbit orbit.spark.dim outer.ring.core orbit.eclipse.ring.core"),
        family(20, 16, "Humanoid", "Grounded", "Tin Pilgrim|Shoulder Guard|Tin Procession|Marching Chapter|Parade Marshal", "sentinel", "march", 5, 0.96, "Tin march", "march guard.march march.stamp.guard march.split.rush choir.march.split.stamp"),
        family(21, 73, "Critter", "Grounded", "Loose Latch|Purse Jaw|The Borrower|Strongbox|Royal Treasury", "sentinel", "ambush", 4, 0.77, "Latch snap", "snap lure.snap lure.reel.snap hop.guard.snap lure.guard.reel.snap"),
        family(22, 46, "Spirit", "Swimming", "Little Oarsman|Fog Pilot|Ferry Wisp|Toll Collector|Ferryman of Names", "wanderer", "swing", 8, 1.11, "Oar stroke", "swing spark.swing bridge.repeat.swing bridge.reel.swing swing.cross.reverse.reel"),
        family(23, 76, "Construct", "Aerial", "Tin Dart|Rust Glider|Rust Kite|Razor Sail|Storm Pennant", "hunter", "skirt", 9, 0.75, "Kite shear", "dive bank.dart bank.dive.tail dive.return.bank bank.flock.dive.return"),
        family(24, 31, "Magic", "Swimming", "Drain Drop|Pearl Pair|Gutter Pearls|Sluice Swarm|The Living Well", "wanderer", "weave", 6, 0.89, "Pearl tide", "splash splash.pair pair.core.splash split.splash.pair loop.splash.ripple.outer"),
        family(25, 52, "Construct", "Rooted", "Chapel Pipe|Twin Stops|Chapel Organ|Choirmaster|Cathedral Voice", "sentinel", "root", 10, 1.15, "Pipe chord", "pipe pipe.repeat pipe.left.right left.pipe.right.pipe choir.pipe.repeat.blast"),
        family(26, 79, "Critter", "Grounded", "Briar Lamb|Budhorn|Bramble Ram|Thicket Runner|Hedge Monarch", "sentinel", "march", 7, 1.12, "Briar rush", "rush guard.rush rush.thorns rush.thorns.rush rush.branches.thorns.rush"),
        family(27, 82, "Humanoid", "Grounded", "Chalk Hand|Salt Reader|Salt Scribe|White Archivist|Keeper of Names", "wanderer", "skirt", 8, 1.05, "Salt sigil", "chalk chalk.return chalk.ring ring.chalk.return ring.chalk.repeat.cage"),
        family(28, 49, "Humanoid", "Grounded", "Wax Child|Candle Double|Wax Twins|Tallow Dancers|Keepers of the Vigil", "wanderer", "waltz", 6, 0.93, "Tallow dance", "melt melt.double double.exchange double.thread.exchange double.mend.exchange.flare"),
        family(29, 43, "Critter", "Rooted", "Drain Bud|Gutter Jaw|Magenta Maw|Tunnel Gullet|Mouth of the Deep", "sentinel", "root", 6, 0.85, "Drain maw", "bite bite.bite bite.ripple.outer rift.bite.echo reel.bite.ripple.snap"),
        family(30, 37, "Construct", "Grounded", "Loose Spring|Skipjack|Windspool|Coil Courier|Master of Tension", "hunter", "scurry", 7, 0.83, "Vault spring", "hop hop.bounce leap.bounce leap.spark.bounce bridge.leap.thread.bounce"),
        family(31, 85, "Spirit", "Aerial", "Soot Pup|Coal Listener|Hearth Bat|Dusk Harrier|Solar Flying Fox", "wanderer", "flutter", 9, 0.98, "Ember flight", "spark spark.echo ember.dive bank.ember.dive eclipse.dive.bank.flare"),
        family(32, 88, "Spirit", "Aerial", "Star Cradle|Dream Nest|Night Nursery|Midnight Roost|Mother of Night", "hunter", "drift", 9, 1.12, "Star nest", "star guard.star star.pair star.pair.reverse star.flock.pair.eclipse"),
        family(33, 1, "Spirit", "Grounded", "Wanderer|Wickbearer|Mist Tender|Lantern Bailiff|Last Lamplighter", "wanderer", "drift", 6, 0.88, "Lamplight", "- wick stamp.shade choir.wick.shade shade.wick.choir.flare"),
        family(34, 1, "Critter", "Aerial", "Hunter|Glasswing|Splitwing|Sun Hunter|Amber Regent", "hunter", "circle", 8, 0.78, "Amber swoop", "- dive dive.bank bank.flare.dive flock.loop.dive.tail"),
        family(35, 1, "Construct", "Grounded", "Sentinel|Gate Scarab|Keystone|Vaultbreaker|Citadel", "sentinel", "guard", 7, 1.02, "Gate rush", "- guard.rush bank.rush rush.rubble.stamp guard.rush.rubble.choir"),
        family(36, 1, "Magic", "Aerial", "Cinder Moth|Sootwing|Violet Brand|Ash Cantor|Pyre Saint", "cinder", "flutter", 10, 1.04, "Pyre brand", "- loop spark.repeat brand.choir.repeat core.ripple.outer.flare"),
        family(37, 1, "Construct", "Grounded", "Exit guardian|Bronze Toll|Vigil Bell|Peal Keeper|Cathedral Heart", "guardian", "march", 8, 1.16, "Bell peal", "- toll.echo guard.toll.wave wave.cross.toll toll.wave.outer.echo")
    ];

    // Use the same shortlist in the arena, studio and development views.
    function primaryModels(){
        try{
            const ids=JSON.parse(localStorage.getItem('bellwick.primaries.v1'));
            if(Array.isArray(ids)&&ids.length===10&&new Set(ids).size===10&&
                ids.every(id=>Number.isInteger(id)&&id>=1&&id<=families.length))return ids;
        }catch{}
        return [6,18,31,23,9,12,35,4,20,17];
    }
    const order = families.filter(f=>f.model<=32).sort((a,b)=>a.floor-b.floor);
    const native = {wanderer:33,hunter:34,sentinel:35,cinder:36,guardian:37};
    const stepNames = {
        circle:'Circles', guard:'Stands guard', swing:'Swings across the aisle', scurry:'Scampers',
        skirt:'Flanks', root:'Stays rooted', weave:'Weaves', flutter:'Banks', drift:'Drifts',
        wheel:'Rolls', wade:'Stalks', march:'Marches', ambush:'Waits in ambush', waltz:'Dances'
    };
    // All tests use the same world-space shapes as the warning meshes. Lanes have
    // square ends. Annuli leave an inner safe pocket. Low attacks can be jumped.
    const beats = {};
    function moves(words,shape,radius,extra={}) {
        for (const word of words.split(' ')) beats[word]={shape,radius,...extra};
    }
    moves('dive','lane',.84,{move:true,lift:.6});
    moves('bank','lane',1.1,{move:true,offset:.75,lift:.32});
    moves('rush','lane',.98,{move:true,overshoot:1.4,power:1.16});
    moves('roll','lane',.68,{move:true,overshoot:2.4,low:true});
    moves('skid','cross',.88,{offset:.52,low:true});
    moves('march','lane',1.12,{move:true,power:.8});
    moves('dart shard','lane',.57,{pace:.82});
    moves('chalk pipe','lane',.82);
    moves('wave','lane',1.52,{low:true});
    moves('thorn','lane',.64,{low:true});
    moves('tongue','lane',.82,{pace:.89,overshoot:1.14,power:.87});
    moves('stitch arch','lane',1.17,{pace:1.32});
    moves('fork','lane',.95,{offset:.55});
    moves('left','lane',1.18,{offset:-.9});
    moves('right','lane',1.18,{offset:.9});
    moves('repeat','lane',.78,{pace:.87});
    moves('return','trace',1);
    moves('thread','cross',.58,{low:true});
    moves('bridge','cross',1.13,{low:true,pace:1.16});
    moves('cross','cross',.92);
    moves('reflection tail','cross',.77,{low:true,pace:.86});
    moves('curtain split','cross',1.32,{offset:.65});
    moves('kick swing','cross',1.16,{offset:-.39});
    moves('hop','disc',1.16,{move:true,lift:.48});
    moves('bounce','disc',1.32,{move:true,lift:.77,pace:.83});
    moves('drop','disc',1.89,{move:true,lift:.94,pace:1.18});
    moves('leap','disc',1.63,{move:true,lift:.76});
    moves('step','disc',1.29,{move:true,offset:.73});
    moves('sidestep flank','disc',1.5,{move:true,offset:1.03});
    moves('exchange','disc',1.84,{move:true,offset:-1.2});
    moves('vent','disc',1.88,{advance:1,low:true});
    moves('guard','disc',2.04,{advance:.7,shield:true});
    moves('veil','disc',2.41,{advance:1.7,low:true});
    moves('stamp','disc',2.28,{advance:1.3,low:true});
    moves('toll','disc',2.52,{advance:0});
    moves('blast flare','disc',2.27,{pace:1.43,power:1.12});
    moves('rubble brood','disc',1.88,{offset:.75});
    moves('petal mirror','disc',1.53,{offset:-.97});
    moves('note wick star','disc',1.33);
    moves('seed','disc',1.25,{offset:.69,low:true});
    moves('pair double','disc',1.53,{offset:1.03,pace:.91});
    moves('spark rain','disc',1.5,{pace:.85});
    moves('bite pinch','disc',1.57,{pace:.8,advance:1.55});
    moves('snap','disc',1.22,{pace:.74});
    moves('mark brand gaze','disc',1.72,{pace:1.18});
    moves('melt splash rift','disc',1.58,{low:true});
    moves('reel','disc',2.02,{move:true,pace:1.24});
    moves('memory','disc',1.43,{trace:true});
    moves('shade shadow ember echo page','echo',1.76);
    moves('dim lure','disc',1.42,{pace:1.42});
    moves('choir','disc',2.13,{buff:true,pace:1.43});
    moves('mend','disc',1.85,{heal:true,pace:1.47});
    moves('core','disc',1.91,{center:true});
    moves('cage loop','ring',3.27,{inner:1.83,center:true});
    moves('reverse','ring',2.94,{inner:1.46,offset:-1.85});
    moves('orbit','ring',2.94,{inner:1.46,offset:1.85});
    moves('ring','ring',3.52,{inner:1.86,center:true});
    moves('ripple','ring',3.6,{inner:1.78,center:true,low:true});
    moves('outer','ring',5.32,{inner:3.52,center:true,low:true});
    moves('bloom branches eclipse','ring',4.6,{inner:1.37,center:true,pace:1.24});
    moves('flock triangle','ring',3.7,{inner:1.34,offset:1.63});
    moves('thorns','lane',1.23,{low:true,pace:1.23});

    function describe(model,rank) {
        const f=families[model-1],score=f.scores[rank-1];
        if(score[0]==='-')return ['Closes in to strike.','Weaves between approaches.','Sidestep the rush.',
            'Leave the violet mark.','Step back before the bell rings.'][model-33];
        const warnings=[];
        if(rank>=3||model===37)warnings.push('Headshots interrupt.');
        if(score.some(word=>beats[word].low)) warnings.push('Jump low attacks.');
        if(score.some(word=>beats[word].inner)) warnings.push('The hollow center is safe.');
        if(score.some(word=>['lane','cross','trace'].includes(beats[word].shape))) warnings.push('Sidestep the lane.');
        return stepNames[f.style]+' · '+f.technique+' · '+score.join(' → ')+'. '+(warnings.join(' ')||'Escape the marked area.');
    }

    function configure(enemy,model,rank) {
        const family=families[model-1];
        enemy.model=model; enemy.rank=rank; enemy.name=family.names[rank-1];
        enemy.pattern=model<=32 || rank>1;
        if(!enemy.pattern)return enemy;
        enemy.notice=Math.max(enemy.notice,family.range+.8);
        enemy.attackLift=0;
        enemy.beat=0;
        enemy.sequence=0;
        enemy.tell=null;
        enemy.bearing=enemy.id%2===0?1:-1;
        const broad=[1,2,5,7,9,12,14,16,18,23,26,29,34,35,36].includes(model);
        const small=[4,5,9,11,21,24,29].includes(model);
        enemy.height=(model===37?2.44:small?1.13:broad?1.5:1.73)+.115*(rank-1);
        enemy.radius=(broad?.53:small?.4:.44)+rank*.023;
        if(model===37)enemy.radius=.65;
        if(family.style==='root')enemy.posted=true;
        return enemy;
    }
    // The bag only consumes its own random stream so encounter changes never
    // perturb room, chest, or ambient rolls. Include the newest family first.
    function bag(depth,seed) {
        const unlocked=order.filter(f=>f.floor<=depth);
        const newest=unlocked.pop(),random=Maze.random(seed+'-lineages');
        for(let i=unlocked.length-1;i>0;i--){
            const j=Math.floor(random()*(i+1));
            [unlocked[i],unlocked[j]]=[unlocked[j],unlocked[i]];
        }
        if(newest)unlocked.unshift(newest);
        return unlocked;
    }
    function rankAt(model,depth){
        const debut=families[model-1].floor;
        return Math.max(1,Math.min(5,1+Math.floor((depth-debut)/(model>32?4:5))));
    }
    function interrupt(e){
        e.tell=null;e.follow=null;e.beat=0;e.attackLift=0;e.dash=null;
    }
    function inside(t,p) {
        if(t.low && p.y>=.4)return false;
        if(t.lane){
            const dx=t.x-t.fromX,dz=t.z-t.fromZ,px=p.x-t.fromX,pz=p.z-t.fromZ;
            const d2=dx*dx+dz*dz,along=px*dx+pz*dz,across=px*dz-pz*dx;
            return d2>0 && along>=0 && along<=d2 && across*across<=t.radius*t.radius*d2;
        }
        const d=(p.x-t.x)**2+(p.z-t.z)**2;
        return d<=t.radius*t.radius && d>=t.inner*t.inner;
    }

    function start(e,f,p,distance,word=f.scores[e.rank-1][e.beat]) {
        const effect=beats[word];
        const dx=distance?(p.x-e.x)/distance:0,dz=distance?(p.z-e.z)/distance:1;
        if(!e.beat){
            e.originX=p.x;e.originZ=p.z;
            e.startX=e.x;e.startZ=e.z;
        }
        let x=p.x,z=p.z,fromX=e.x,fromZ=e.z;
        const shift=(effect.offset||0)*e.bearing;
        x-=dz*shift;z+=dx*shift;
        if(effect.shape==='echo' || effect.center || effect.trace){
            x=e.originX; z=e.originZ;
        }
        if(effect.advance!==undefined){
            const amount=Math.min(distance,effect.advance);
            x=e.x+dx*amount;z=e.z+dz*amount;
        }
        const lane=['lane','cross','trace'].includes(effect.shape);
        if(effect.shape==='lane'){
            const extra=effect.overshoot||.65;
            x+=dx*extra;z+=dz*extra;
        }else if(effect.shape==='cross'){
            fromX=p.x+dz*3+dx*shift;fromZ=p.z-dx*3+dz*shift;
            x=p.x-dz*3+dx*shift;z=p.z+dx*3+dz*shift;
        }else if(effect.shape==='trace'){
            fromX=e.startX;fromZ=e.startZ;
            const vx=e.originX-fromX,vz=e.originZ-fromZ, length=Math.hypot(vx,vz);
            x=e.originX+(length?vx/length:dx)*.7;
            z=e.originZ+(length?vz/length:dz)*.7;
        }
        // Frog calls land on a spot, then the low ring grows out from it.
        // A tadpole has a short call, a small footprint, and no follow-up.
        let pace=effect.pace||1;
        if(e.model===6){
            if(word==='note')pace=.72;
            if(word==='choir')pace=e.rank===5?1.17:1.28;
            if(word==='blast')pace=1.17;
            if(word==='left'||word==='right')pace=1.08;
        }
        const duration=Math.max(.52,f.windup*(e.beat?.81:1)*pace);
        e.tell={x,z,fromX,fromZ,lane,low:!!effect.low,inner:effect.inner||0,radius:effect.radius,
            duration,remaining:duration,word,label:f.technique+' · '+word+(effect.low?' · Jump':'')};
        e.heading=Math.atan2(-dx,-dz);
    }
    function beginDash(e,t,effect){
        if(effect.move){
            // A movement beat crosses the marked ground only. The collision
            // sweep is stepped to avoid sliding through a pillar at low FPS.
            const dx=t.x-e.x,dz=t.z-e.z,d=Math.hypot(dx,dz);
            const travel=Math.max(0,d-e.radius-.33);
            if(travel>.05)e.dash={dx:dx/d,dz:dz/d,remaining:travel,speed:travel/.28,lift:effect.lift||0};
        }
    }
    // Only dungeon encounters at or beyond each debut change the score.
    // Capture targets at the tell, never at impact or during a dash.
    function signature(e,p){
        const t=e.tell;
        if(e.model===20 && t.word==='march'){
            t.rally=e.lastSeen;
            t.label='March · Interrupt the rally';
        }else if(e.model===18 && (t.word==='gaze'||(e.rank===5&&!e.beat))){
            t.x=p.x;t.z=p.z;
            if(e.sequence%2===0){
                t.inner=1.45;t.radius=3.8;
                t.label='Hollow gaze · Hold center';
            }else t.label='Piercing gaze · Leave center';
        }else if(e.model===12 && t.word==='rush'){
            t.ram=true;
            t.label='Antler rush · Bait into rock';
        }else if(e.model===23 && (t.word==='dive'||t.word==='bank') && !e.beat){
            t.follow='return';
            t.label='Kite shear · Doubles back';
        }else if(e.model===17 && (t.word==='step'||t.word==='leap')){
            t.follow='ripple';
            t.label='Fen dance · Watch takeoff';
        }else if(e.model===31 && !e.beat){
            t.embers=true;
            t.label='Hearth spark · Leave the embers';
        }
    }
    function afterDash(e){
        const {word,x,z}=e.follow;
        e.follow=null;
        const effect=beats[word],lane=word==='return';
        e.heading=Math.atan2(e.x-x,e.z-z);
        e.tell={word,x,z,fromX:e.x,fromZ:e.z,lane,low:!!effect.low,inner:effect.inner||0,
            radius:effect.radius,duration:.9,remaining:.9,reprise:true,
            label:lane?'Return · Stay off the lane':'Wake · Jump the ripple'};
    }
    function rally(run,e,goal){
        let called=0;
        for(const ally of run.enemies){
            if(ally===e||ally.health<=0||ally.alert||ally.search||ally.tier==='guardian'||
                Math.hypot(ally.x-e.x,ally.z-e.z)>13||!run.clearLine(e,ally))continue;
            run.investigate(ally,goal);
            run.events.push({type:'rally',id:e.id,ally:ally.id});
            if(++called===2)break;
        }
    }
    function resolve(run,e,f,p) {
        const t=e.tell, effect=beats[t.word];
        if(inside(t,p)){
            const before=run.health;
            run.hurtPlayer(e,Math.max(1,Math.round(e.damage*(effect.power||1)*(e.beat?.64:.87))));
            if(t.word==='tongue'&&run.health>0&&run.health<before){
                const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz);
                const travel=Math.min(1.6,d*.24,d-e.radius-.55);
                // Resolve the pull over time through normal player collision.
                if(travel>0)run.tonguePull={x:dx*travel/d,z:dz*travel/d,end:run.time+.25};
            }
        }
        beginDash(e,t,t.reprise && t.lane?beats.dive:effect);
        if(t.ram && e.dash)e.dash.ram=true;
        if(t.rally)rally(run,e,t.rally);
        if(t.wickCall)run.denLit=true;
        if(t.embers && !run.fire){
            run.fire={x:t.x,z:t.z,fromX:e.x,fromZ:e.z,kind:'Embers',dx:0,dz:1,id:e.id,
                radius:2.2,length:0,damage:e.damage,delay:1.3,next:run.time+1.3,pulses:2,initial:true};
        }
        if(t.follow && e.dash){
            // Rank four already scores a return immediately after its dive.
            if(f.scores[e.rank-1][e.beat+1]===t.follow)e.beat++;
            e.follow={word:t.follow,x:e.x,z:e.z};
            e.attack=.4;
            e.tell=null;
            return;
        }
        if(effect.heal)e.health=Math.min(e.maxHealth,e.health+Math.ceil(e.maxHealth*.09));
        if(effect.shield && !run.maze?.roomGrid)e.ward=true;
        if(effect.buff && !run.maze?.roomGrid)for(const ally of run.enemies){
            if(ally!==e && ally.health>0 && ally.tier!=='guardian' && Math.hypot(ally.x-e.x,ally.z-e.z)<5 && run.clearLine(e,ally)){
                ally.ward=true;
                break;
            }
        }
        e.tell=null;
        e.beat = t.wickCall ? f.scores[e.rank-1].length : e.beat+1;
        if(e.beat>=f.scores[e.rank-1].length){
            e.bearing*=-1;
            e.beat=0;e.sequence++;
            e.attack=1.35+f.windup*.57;
        }else e.attack=.16;
    }
    function dash(run,e,dt){
        const d=e.dash;
        let step=Math.min(d.remaining,dt*d.speed);
        while(step>0){
            const amount=Math.min(.1,step);
            const x=e.x+d.dx*amount,z=e.z+d.dz*amount;
            if(!run.canStand(x,z,e.radius)||(e.litter&&!run.roomForPup(e,x,z))){
                if(d.ram){
                    interrupt(e);
                    e.stagger=1.35;
                    e.attack=1.35;
                    return;
                }
                d.remaining=0;break;
            }
            e.x=x;e.z=z;
            step-=amount;d.remaining-=amount;
        }
        if(d.remaining<=1e-5){e.dash=null;e.attackLift=0}
        else e.attackLift=d.lift*Math.sin(Math.PI*d.remaining/(d.speed*.28));
    }
    // A singer guards a small pool. Move between phrases only, keeping
    // the target in view and the committed attack warnings stationary.
    function frogFootwork(run,e,p,dt,d){
        if(e.rank<2||d<.01||e.attack<=.09||e.beat||e.tell||e.dash||e.stagger>0)return;
        e.poolX??=e.x;e.poolZ??=e.z;
        const dx=(p.x-e.x)/d,dz=(p.z-e.z)/d;
        const forward=d>6.8?1:d<3.6?-1:0;
        const side=forward?0:e.bearing*(e.sequence%2?-1:1);
        const step=dt*Math.min(1.6,e.speed)*(e.slow>0?.42:1);
        let x=e.x+step*(dx*forward-dz*side),z=e.z+step*(dz*forward+dx*side);
        const reach=Math.hypot(x-e.poolX,z-e.poolZ);
        if(reach>2.5){
            x=e.poolX+(x-e.poolX)*2.5/reach;
            z=e.poolZ+(z-e.poolZ)*2.5/reach;
            if(Math.hypot(x-e.x,z-e.z)>step+.00001)return;
        }
        if(run.canStand(x,z,e.radius)){e.x=x;e.z=z}
    }
    // The yip gives one short beat to see the raised ears. Only a pup
    // with company bounds in. Damage still needs a normal marked attack.
    function gather(run,e,p,d){
        const group=e.litter;
        if(!group.ready){
            group.ready=run.time+.27;
            if(group.side)e.bearing=group.side;
        }
        if(run.time<group.ready)return true;
        group.used=true;
        // Losing the moment to cover or a stun breaks the joint approach.
        if(run.time>group.ready+.2||d<=4.2||d>13||!run.enemies.some(a=>a!==e&&a.litter&&a.health>0&&
            (a.alert||a.listenUntil>run.time)&&run.clearLine(e,a)))return false;
        const dx=(p.x-e.x)/d,dz=(p.z-e.z)/d;
        const step=Math.min(3.6,d-(group.side?3.85:3.55)),side=group.side*step/d;
        const x=e.x+dx*step-dz*side,z=e.z+dz*step+dx*side;
        if(!run.canStand(x,z,e.radius)||!run.clearLine(e,{x,z}))return false;
        e.heading=Math.atan2(e.x-x,e.z-z);
        // beginDash stops a body length shy of the target.
        const stop=e.radius+.33;
        beginDash(e,{x:x+dx*stop,z:z+dz*stop},beats.hop);
        return !!e.dash;
    }
    function approach(run,e,f,p,dt,d){
        if(e.model===6)return frogFootwork(run,e,p,dt,d);
        if(f.style==='root' || d<.001)return;
        const t=run.time+e.id;
        let forward=d>f.range*.63?1:0,side=0;
        switch(f.style){
            case 'circle': side=.92;forward-=d<3?.51:0;break;
            case 'drift': side=.45*Math.sin(t*1.75);forward=d>2?.73:0;break;
            case 'waltz': side=Math.sin(t*2.7);forward+=.38*Math.cos(t*2.7);break;
            case 'scurry':
                // Split while closing, then cut inward. The trailing pup takes
                // the open side instead of running single file into a shot.
                if(e.pack){
                    // Young siblings hold a line for the first tackle.
                    if(e.litter&&!e.sequence)side=e.litter.side?Math.min(.35,1/d):0;
                    else side=d>5?.64:.16;
                    forward=d>2?Math.sqrt(1-side*side):0;
                }else{
                    forward*=Math.sin(t*6.8)>.15?1.87:.22;side=.48;
                }
                break;
            case 'guard': forward=d>2?.8:0;break;
            case 'swing': side=1.2*Math.sin(t*2.4);break;
            case 'weave': side=1.35*Math.sin(t*4);break;
            case 'flutter': side=.7*Math.sin(t*6);forward=d<3?-.72:forward;break;
            case 'skirt': side=1.12;forward=d>f.range?.84:.14;break;
            case 'march': forward=d>2?(Math.sin(t*4.2)>.06?1.5:.3):0;break;
            case 'wheel': forward*=Math.min(2.2,1+e.sequence*.31);break;
            case 'wade': side=.63;forward*=Math.max(0,Math.sin(3*t))*2.75;break;
            case 'ambush': forward=d>2.2?.56:0;break;
        }
        if(d<e.radius+.77)forward=Math.min(0,forward);
        if(!forward&&!side)return;
        const rate=e.speed*dt/d,dx=(p.x-e.x)*rate,dz=(p.z-e.z)*rate;
        const x=e.x+dx*forward-dz*side*e.bearing,z=e.z+dz*forward+dx*side*e.bearing;
        // The two long-legged weavers split apart. When they circle
        // back around, turn before crossing the other creature's body.
        if(e.peel){
            const mate=run.enemies.find(a=>a.id===e.partner&&a.health>0);
            if(!mate)e.peel=false;
            else if(Math.hypot(x-mate.x,z-mate.z)<2.5){
                e.bearing*=-1;
                return;
            }
        }
        if(e.litter&&!run.roomForPup(e,x,z))return;
        if(run.canStand(x,z,e.radius)){e.x=x;e.z=z}
        else if(e.pack&&forward&&run.canStand(e.x+dx,e.z+dz,e.radius)&&
            (!e.litter||run.roomForPup(e,e.x+dx,e.z+dz))){e.x+=dx;e.z+=dz}
        else if(side)e.bearing*=-1;
    }
    // A witness in the older pack can signal before its double leap.
    // Once interrupted, a single witness may answer from the same den.
    // It has to see both the original call site and the Ranger.
    function wickCall(run,e,f,p,d) {
        if(run.denLit || run.fire || e.sang || e.attack>0 || d<=3 || d>=11)return false;
        const first=run.denEcho;
        if(first){
            if(run.time>=first.until || Math.hypot(e.x-first.x,e.z-first.z)>=13 ||
               run.enemies.some(a=>a.pack && a.health>0 && a.tell?.wickCall) ||
               !run.clearLine(e,first))return false;
            run.denLit=true;
        }else{
            const heard=run.enemies.some(a=>a!==e && a.pack && a.health>0 && a.listenUntil>run.time && run.clearLine(a,e));
            if(!heard)return false;
            run.denEcho={x:e.x,z:e.z,until:run.time+3};
        }
        e.sang=true;
        start(e,f,p,d,'wick');
        e.tell.duration=e.tell.remaining=1.12;
        e.tell.label=first?'Last call · Stop the singer':'Wick call · Stop the singer';
        e.tell.embers=e.tell.wickCall=true;
        e.tell.wickReply=!!first;
        return true;
    }
    // Two quick bounds in a shallow zigzag on first contact. The animals
    // can be hit in flight. Only the later, marked attacks deal damage.
    function bound(run,e,p,d){
        if(e.crossed || e.nextBound>run.time || d<=4 || d>=13)return false;
        const returning=e.nextBound>0;
        e.crossed=returning;
        e.nextBound=run.time+.55;
        const ux=(p.x-e.x)/d,uz=(p.z-e.z)/d;
        const fore=Math.min(d-1.55,4.3),side=e.bearing*(returning?-1.45:1.1);
        const x=e.x+ux*fore-uz*side,z=e.z+uz*fore+ux*side;
        if(!run.canStand(x,z,e.radius)||!run.clearLine(e,{x,z}))return false;
        e.heading=Math.atan2(e.x-x,e.z-z);
        beginDash(e,{x,z},beats.hop);
        return true;
    }
    function act(run,e,dt,p,visible,d) {
        if(e.dash){dash(run,e,dt);return true}
        const f=families[e.model-1];
        // A real hit outside the pair's reach draws them off the posts.
        // Never move a marked lane or react before the hit lands.
        let mate=e.loom&&run.enemies.find(a=>a.id===e.partner&&a.health>0);
        if(mate&&e.provoked&&!e.tell&&!mate.tell&&(!visible||d>f.range||
            Math.hypot(mate.x-p.x,mate.z-p.z)>f.range||!run.clearLine(mate,p))){
            e.loom=mate.loom=false;
            e.peel=mate.peel=true;
            if(visible){
                const side=(mate.x-e.x)*(p.z-e.z)-(mate.z-e.z)*(p.x-e.x);
                e.bearing=Math.sign(side)||e.bearing;
                mate.bearing=-e.bearing;
            }
            mate=null;
        }
        // A solo post waits for contact. Once struck or orphaned, seek
        // the last known position even when the shooter has ducked away.
        if(e.loom&&!mate&&(visible||e.provoked||e.partner))e.loom=false;
        if(!visible){
            if(e.tell||e.beat||e.follow)interrupt(e);
            return f.style==='root'||!!e.loom;
        }
        e.path.length=0;
        if(e.pack && run.depth===14 && e.model===4 && !e.beat && !e.tell &&
            (wickCall(run,e,f,p,d) || bound(run,e,p,d)))return true;
        if(e.follow){
            afterDash(e);
            return true;
        }
        if(e.tell){
            e.tell.remaining=Math.max(0,e.tell.remaining-dt);
            if(!e.tell.remaining)resolve(run,e,f,p);
        }else{
            e.heading=Math.atan2(e.x-p.x,e.z-p.z);
            if(e.litter&&!e.litter.used&&!e.beat&&gather(run,e,p,d))return true;
            const opener=beats[f.scores[e.rank-1][0]];
            const reach=f.style==='root' || opener.advance===undefined ? f.range : Math.min(f.range,opener.advance+opener.radius-.1);
            if(e.attack<=0 && (d<=reach || e.beat)){
                // Pups stagger their attacks. The two silk lanes can start
                // on the same frame, leaving a single jump window.
                const pack=e.pack && e.model===4 && (run.depth===8||run.depth===14);
                if(mate&&(run.fire?.initial||Math.hypot(mate.x-p.x,mate.z-p.z)>reach||
                    !run.clearLine(mate,p)))return true;
                if(!e.beat && !run.maze.warehouse && run.enemies.some(a=>a!==e &&
                    !(pack && a.pack && a.model===4) &&
                    !(a===mate&&a.tell&&a.tell.remaining===a.tell.duration) &&
                    (a.tell||a.markClock>0||a.echoClock>0||
                     (mate&&(a.chargePhase==='windup'||a.chargePhase==='rush'))))){
                    e.attack=.2;
                }else{
                    const late=run.depth>=f.floor && run.depth>15 && run.maze.roomGrid && !run.maze.warehouse;
                    const ram=late && e.model===12 && !e.beat && !(e.sequence%2);
                    start(e,f,p,d,ram?'rush':undefined);
                    if(e.loom){
                        // Show the entire low strand from fang to floor.
                        // Lock the crossing at the player's original stance.
                        const t=e.tell,extra=.7/Math.max(d,.01);
                        t.fromX=e.x;t.fromZ=e.z;
                        t.x=p.x+(p.x-e.x)*extra;t.z=p.z+(p.z-e.z)*extra;
                        t.silk=true;
                        t.label='Low silk · Step aside or interrupt';
                    }
                    if(late)signature(e,p);
                    return true;
                }
            }
            if(!e.beat&&!e.loom)approach(run,e,f,p,dt,d);
        }
        return true;
    }
    return {families,primaryModels,describe,native,configure,interrupt,act,bag,rankAt,inside,beats,start,approach,beginDash,dash,frogFootwork};
});
