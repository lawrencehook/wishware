/* Small, deterministic combat simulation; rendering and input live in game.js. */
(function (root, factory) {
    if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./maze.js'),require('./patterns.js'),require('./encounters.js'),require('./ecology.js'));
    else root.DungeonCombat = factory(root.MazeWorld,root.DungeonPatterns,root.DungeonEncounters,root.DungeonEcology);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Maze, Patterns, Encounters, Ecology) {
    'use strict';
    const CELL = 3.2, SPAWN_INTERVAL = 8, AMBIENT_LIMIT = 18;
    const TIERS = {
        wanderer: { name: 'Wanderer', health: 25, damage: 7, coins: 4, speed: 1.25, radius: 0.32, height: 1.35, color: 0x788775 },
        hunter: { name: 'Hunter', health: 55, damage: 11, coins: 9, speed: 1.85, radius: 0.36, height: 1.65, color: 0x9a8165 },
        sentinel: { name: 'Sentinel', health: 90, damage: 16, coins: 16, speed: 1.05, radius: 0.43, height: 1.95, color: 0x73677f },
        guardian: { name: 'Exit guardian', health: 200, damage: 22, coins: 45, speed: 1.4, radius: 0.55, height: 2.65, color: 0x8e5144 }
    };
    const BOWS = {
        balanced: { name: 'Balanced', multiplier: 1, cooldown: 0.55, price: 0, pierce: 1 },
        quick: { name: 'Quickdraw', multiplier: 0.8, cooldown: 0.28, price: 24, pierce: 1 },
        heavy: { name: 'Longbow', multiplier: 1.6, cooldown: 0.95, price: 40, pierce: 1 },
        piercing: { name: 'Piercing', multiplier: 0.9, cooldown: 0.7, price: 60, pierce: 3 }
    };
    // Save bits are stable even if the Workshop changes its display order.
    const RELICS = {
        ember: { bit: 1, name: 'Ember mantle', text: '−50% fire & ground dmg · −25% kill coins.' },
        thorn: { bit: 2, name: 'Briar clasp', text: '+12 HP per Sweep · −20% arrow dmg.' },
        lens: { bit: 4, name: 'Keeper’s lens', text: '+0.4 s headshot stun · −20% Chime dmg.' }
    };
    // Guardians make one committed opening move on these floors. Kiln follows
    // the guardian. Soulfire attaches only after a pulse catches the player.
    const trials={
        7:{kind:'Soulfire',hint:'Chime or leave',radius:8,delay:1.55,pulses:5},
        9:{kind:'Briars',hint:'Sweep roots',radius:7,delay:1.45,pulses:5},
        10:{kind:'Kiln',hint:'Break sight',radius:12,delay:1.6,pulses:6},
        11:{kind:'Soulfire',hint:'Chime or leave',radius:8.5,delay:1.7,pulses:7},
        12:{kind:'Fault',hint:'Longbow or break sight',radius:9,delay:1.6,pulses:6},
        13:{kind:'Briars',hint:'Sweep roots',radius:8,delay:1.55,pulses:6},
        14:{kind:'Fault',hint:'Longbow or break sight',radius:10,delay:1.5,pulses:6}
    };
    const relicOrder = ['ember', 'thorn', 'lens'];
    const KILL_XP = { wanderer: 35, hunter: 65, sentinel: 95, guardian: 180 };
    const DAMAGE_PER_LEVEL = 3;
    const BELL_RADIUS = 2.35, BELL_DELAY = 0.9, ECHO_DELAY = 1.35;
    const MARK_RADIUS = 1.65, MARK_DELAY = 1.15;
    const HIT_GRACE = 0.45;
    // World-space distances. A creature already in pursuit can follow for
    // one extra tile, so stepping across the threshold won't toggle pursuit.
    const NOTICE = { wanderer: 6.5, sentinel: 8, hunter: 9.6, cinder: 10.4, guardian: 11.2 };
    const SEARCH_SECONDS = 2.5;
    const cell = p => [Math.round(p.x / CELL), Math.round(p.z / CELL)];
    function cylinderHit(from, to, enemy, height = enemy.height) {
        const dx = to.x - from.x, dz = to.z - from.z, dy = to.y - from.y;
        const ox = from.x - enemy.x, oz = from.z - enemy.z, a = dx * dx + dz * dz;
        let enter = 0, leave = 1;
        if (a < 1e-10) {
            if (ox * ox + oz * oz > enemy.radius * enemy.radius) return null;
        } else {
            const b = 2 * (ox * dx + oz * dz), c = ox * ox + oz * oz - enemy.radius * enemy.radius, d = b * b - 4 * a * c;
            if (d < 0) return null;
            enter = Math.max(enter, (-b - Math.sqrt(d)) / (2 * a));
            leave = Math.min(leave, (-b + Math.sqrt(d)) / (2 * a));
        }
        if (Math.abs(dy) < 1e-10) {
            if (from.y < 0 || from.y > height) return null;
        } else {
            const t1 = -from.y / dy, t2 = (height - from.y) / dy;
            enter = Math.max(enter, Math.min(t1, t2)); leave = Math.min(leave, Math.max(t1, t2));
        }
        return enter <= leave ? enter : null;
    }
    // Eye centres measured on the field rigs, by rank, in body heights.
    // Rows give height, forward reach and optional sideways offset and
    // glance amplitude. Angles follow the same local axes as the field rigs.
    const faces={
        4:[[.51,.68],[.45,.6],[.47,.53],[.61,.55],[.56,.47]], // Rushwick
        6:[[.48,.24],[.64,.32],[.85,.31],[.59,.26],[.66,.2]], // Reed Choir
        9:[[.91,.61],[.6,1],[.65,.48],[.66,.69],[.7,.44]], // Ribbon Eel
        12:[[.71,.42],[.63,.3],[.56,.29],[.53,.29],[.53,.23]], // Thornhart
        17:[[.66,.27,.02,.08],[.79,.08,.02,.07],[.78,.12,.02,.04],[.66,.27,.02,.04],[.74,0,0,.04]], // Bog Stilts
        18:[[.6,.22,0,.11],[.67,.14,0,.08],[.73,.16,0,.11],[.7,.13,0,.09],[.59,.15,0,.08]], // Mourning Fan
        20:[[.56,.24],[.63,.18,-.1],[.54,.01],[.61,.12],[.61,.11]], // Tin Procession
        23:[[.52,.35],[.52,.26],[.52,.34],[.49,.29],[.54,.34]], // Rust Kite
        31:[[.59,.18],[.49,.13],[.59,.09],[.57,.03],[.59,.09]], // Hearth Bat
        35:[[.63,.15],[.79,.21],[.81,.18],[.79,.17],[.72,.14]], // Keystone
    };
    const coil=[.48,.33,.18,.21,.14];
    const HEAD_HEIGHT=.85, HEAD_RADIUS=.14, BODY_HEIGHT=.72;
    const hitPoint={};
    function mark(enemy,run,head,out){
        const model=enemy.model,rank=enemy.rank;
        const shape=faces[model]?.[rank-1];
        if(!shape)return null;
        let up=shape[0],forward=shape[1],side=shape[2]||0;
        const height=enemy.height,lift=enemy.attackLift||0;
        const still=run?.stillPoses;
        const t=(run?.time||0)+(enemy.id||0)*2.28;
        const tell=enemy.tell;
        const wind=tell?.duration?1-tell.remaining/tell.duration:
            enemy.chargePhase==='windup'?1-enemy.chargeClock/.75:0;
        const p=still?0:Math.max(0,Math.min(1,wind));
        const load=p*p*(3-2*p);
        const angle=enemy.heading||0,c=Math.cos(angle),s=Math.sin(angle);
        const dx=enemy.x-(enemy.strideX??enemy.x),dz=enemy.z-(enemy.strideZ??enemy.z);
        const speed=!still&&!p&&!enemy.dash?Math.hypot(dx,dz):0;
        const travel=speed?-(dx*s+dz*c)/speed:0;
        const cross=speed?(dz*s-dx*c)/speed:0;
        if(!still&&(enemy.tier==='hunter'||enemy.tier==='wanderer'))
            up+=.025*Math.sin((t-(enemy.id||0)*.71)*3.6)/height;
        // Follow the largest motions of the face. The offset always stays
        // in the creature's own frame, independent of the shooter.
        switch(model){
            case 4:
                up+=tell?.word==='choir'?.16*p:-.05*p;
                forward-=.05*p;
                break;
            case 6:
                if(tell?.word==='tongue')up-=.155*Math.min(1,p/.48,(1-p)/.23);
                else up+=.045*p;
                break;
            case 9:{
                const sign=tell?.word==='flank'||tell?.word==='reel'?-1:1;
                const bend=coil[rank-1]*p;
                side+=sign*bend-(rank===1?.2:rank===2?.14:.08)*cross;
                up+=Math.abs(cross)*(rank===2?.075:rank===4?.045:rank===1?.03:0)-.22*bend;
                forward-=.39*bend;
                if(rank===1){up-=.025;side-=.04}
                if(still&&rank===1)up-=.055;
                break;
            }
            case 12:
                if(rank>1)up-=.13*load;
                break;
            case 17:
            case 18:{
                const owl=model===18;
                const glance=still?0:Math.tanh((owl?5:2.3)*Math.sin((owl?1.21:1.34)*t));
                side-=shape[3]*glance*(speed?.2:1-load);
                if(owl){
                    side-=.1*cross;
                    forward+=.12*travel+.04*p;
                    up-=.04*travel+.04*Math.max(0,5*p-4);
                }else up-=.025*Math.abs(travel)+.05*p;
                break;
            }
            case 20:
                up-=(rank===2?.1:.04)*p;
                break;
            case 23:
                if(still)side-=.075;
                up+=(rank<3?.21:.11)*load-(rank<3?.07:.035)*travel;
                break;
            case 31:
                up+=(rank===4?.035:.135)*load-.04*travel;
                forward-=.08*load;
                break;
            case 35:
                up-=tell?.word==='stamp'||tell?.word==='rubble'||tell?.word==='choir'?0:
                    (rank===5?.13:.185)*load;
                break;
        }

        if(!head){
            // A body shot and an aimed branch of a fan should reach the
            // chest even when a long plume takes up half the silhouette.
            out.x=enemy.x;
            // Adult stilts carry their chest above the gap between the legs.
            const chest=model===17&&rank>1 ? Math.min(.6,up-(rank===5?.16:rank===4?.20:.18))
                :Math.max(.15,Math.min(.5,up-.24));
            out.y=lift+height*chest;
            out.z=enemy.z;
            return out;
        }
        // The eye plane is at the front of the skull. Seat the centre a
        // quarter-radius behind that plane, including when seen in profile.
        forward=Math.max(0,forward-.035);
        out.x=enemy.x+height*(side*c-forward*s);
        out.y=lift+height*up;
        out.z=enemy.z-height*(side*s+forward*c);
        return out;
    }
    function enemyHit(from,to,enemy,run){
        // Longest reach is a swimming eel's snout. Eliminate distant pairs
        // before evaluating a pose. Both endpoints must miss the same side.
        const h=enemy.height,r=Math.max(enemy.radius,1.45*h);
        if(Math.min(from.x,to.x)>enemy.x+r||Math.max(from.x,to.x)<enemy.x-r||
            Math.min(from.z,to.z)>enemy.z+r||Math.max(from.z,to.z)<enemy.z-r)return null;
        const aim=mark(enemy,run,true,hitPoint);
        const lift=enemy.attackLift||0;
        const up=aim?aim.y-lift:h*HEAD_HEIGHT;
        if(lift){
            from={...from,y:from.y-lift};
            to={...to,y:to.y-lift};
        }
        const body=cylinderHit(from,to,enemy,h*BODY_HEIGHT);
        const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
        const ox=from.x-(aim||enemy).x,oy=from.y-up,oz=from.z-(aim||enemy).z;
        const radius=h*HEAD_RADIUS,a=dx*dx+dy*dy+dz*dz;
        const b=2*(ox*dx+oy*dy+oz*dz),c=ox*ox+oy*oy+oz*oz-radius*radius;
        const discriminant=b*b-4*a*c;
        let head=null;
        if(c<=0)head=0;
        else if(a>1e-10&&discriminant>=0){
            const t=(-b-Math.sqrt(discriminant))/(2*a);
            if(t>=0)head=t;
        }
        // A visor can sit inside the near side of the old body cylinder.
        // Yield only where this flight line actually crosses the face.
        // Wait for physical contact if it lands in a later tick. No hit
        // is awarded ahead of the arrow or through the back of a foe.
        const inset=aim&&body!==null&&head!==null&&(head-body)**2*a<=enemy.radius**2;
        if(head!==null&&(body===null||head<=body||inset)){
            if(head>1&&body===null)return null;
            // Check the whole reach at eye height, including its endpoint.
            // A hidden snout must not mask a visible shoulder. Wall contact
            // along the arrow still takes precedence over either hit.
            if(!aim||!run||wallContact(run.maze,{x:enemy.x,y:aim.y,z:enemy.z},aim)===Infinity)
                return head<=1?{t:head,headshot:true}:null;
        }
        return body===null?null:{t:body,headshot:false};
    }
    function wallContact(maze, from, to) {
        const grid = maze.grid;
        let first = Infinity;
        if (grid.contours) {
            if (to.y < 0) first = from.y <= 0 ? 0 : from.y/(from.y-to.y);
            // The cap is open above six metres. Intersect only the portion
            // below it, then convert contact back to the original time scale.
            if (from.y < 6 || to.y < 6) {
                let start = 0, end = 1, a = from, b = to;
                if (from.y >= 6 || to.y >= 6) {
                    const t = (6-from.y)/(to.y-from.y);
                    const cap = {x:from.x+t*(to.x-from.x), z:from.z+t*(to.z-from.z)};
                    if (from.y >= 6) { start=t; a=cap; }
                    else { end=t; b=cap; }
                }
                const hit = Maze.contourHit(grid,a,b,CELL);
                if (hit !== Infinity && (hit < 1 || to.y < 6))
                    first = Math.min(first,start+hit*(end-start));
            }
            if (!maze.solid) return first;
        }
        // Warehouse props and legacy tile maps retain their existing samples.
        const steps = Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)/.08));
        for (let i = 1; i <= steps; i++) {
            const t = i/steps;
            if (t >= first) break;
            const x = from.x+(to.x-from.x)*t, y = from.y+(to.y-from.y)*t, z = from.z+(to.z-from.z)*t;
            if (y < 0 || maze.solid?.(x,y,z)) return t;
            if (!grid.contours && y < 6) {
                const i = Math.round(x/CELL), j = Math.round(z/CELL);
                if (grid[j]?.[i] !== 0 || grid.blocked?.has(i+','+j)) return t;
            }
        }
        return first;
    }
    class Run {
        // Keep the same property layout across rooms and loadouts. Missing
        // timers and upgrades must still read as undefined until assigned.
        gate; bronzeToll; denLit; denEcho; encounterSite;
        fire; throwReady; drawYaw; volley; lastBlow; tonguePull;
        requests; talents; singleShot; actionWait; sweepWait; pulseWait; riposte; heritage;
        constructor(maze, depth = 1) {
            this.depth = depth;
            this.roosts=[];
            this.pastOpening = !!maze.concept && depth >= 2 && depth <= 5 && !maze.warehouse;
            this.archeryXP = 0;
            this.entryRoute = depth > 0 && maze.rooms ? Maze.route(maze.grid, maze.start, maze.exit) : [];
            if(maze.concept&&!maze.warehouse&&(depth===2||depth===3)){
                const roots=depth===2;
                this.gate={x:maze.exit[0]*CELL,z:maze.exit[1]*CELL,open:false,
                    kind:roots?'sweep':'pulse',name:roots?'Thorn knot':'Silent bell',
                    hint:roots?'Face the roots at the far stairs · Right click or V to Sweep':'Stand by the far bell · R to ring Chime'};
            }
            this.intro=depth===1&&maze.concept&&maze.layoutId==='layout-24'&&!maze.warehouse;
            this.maze = maze; this.rng = Maze.random(maze.seed + '-combat');
            this.relics = 0; this.relic = 'none';
            this.bowStyle = 'balanced'; this.bowUnlocks = ['balanced']; this.chests = [];
            this.health = 100; this.coins = 0; this.bowLevel = 0; this.speedLevel = 0; this.vitalityLevel = 0; this.multishotLevel = 0; this.highestDepth = Math.max(1, depth);
            this.health = this.maxHealth;
            this.hitGraceUntil = 0;
            this.enemies = []; this.arrows = []; this.events = []; this.serial = 0; this.cooldown = 0; this.spawnClock = this.spawnInterval; this.time = 0;
            if (depth === 0 || maze.warehouse) { this.spawnCells = this.cells = []; return; }
            const { queue, distance: distances } = Maze.paths(maze.grid, maze.start);
            this.cells = queue;
            // Room boundaries stay fixed. Keep door and sight checks live.
            this.spawnCells = queue.filter(p=>!this.protectedCell(p));
            const choices = this.spawnCells.filter(c => !maze.grid.blocked?.has(c.join(',')) && distances.get(c.join(',')) >= 5
                && c.join(',') !== maze.exit.join(','));
            // Reserve one ambient slot along the first passage. Prefer a sightline
            // from the stairs, and never put the first encounter inside a door.
            if (depth === 1 && this.entryRoute.length > 6) {
                const stairs = { x: maze.start[0] * CELL, z: maze.start[1] * CELL };
                const candidates = [this.entryRoute[5], this.entryRoute[4]].filter(p => !maze.grid.blocked?.has(p.join(',')));
                const point = candidates.find(([x, z]) => this.clearLine(stairs, { x: x * CELL, z: z * CELL })) || candidates[0];
                if (point) this.spawn('wanderer', point);
            }
            if (maze.roomGrid) this.placeEncounters();
            // Additional roaming enemies fill the remaining slots. On classic
            // maps without named rooms this is the entire placement algorithm.
            // Twin Moons has two long bridges. Give the first two rovers a
            // short patrol on them, keeping the room guards and spawn budget.
            const bridges=depth===1&&maze.concept&&maze.layoutId==='layout-24'?[[20,23],[41,44]]:[];
            for (let i = this.enemies.length; i < this.enemyLimit && choices.length; i++) {
                const pool = i < 3 ? choices.filter(c => distances.get(c.join(',')) <= 12) : choices;
                if (!pool.length) continue;
                const roll=this.rng(),bridge=bridges.shift();
                const point=bridge?[bridge[roll<.5?0:1],32]:pool[Math.floor(roll*pool.length)];
                if (this.enemies.some(e => Math.hypot(e.x - point[0] * CELL, e.z - point[1] * CELL) < 5)) continue;
                // A scarab holds each exposed span while the lookouts work
                // the banks. Keep the ambient draw so later rolls stay paired.
                const ambient=i < 3 && this.depth === 1 ? 'wanderer' : this.ambientTier();
                const rover=this.spawn(bridge?'sentinel':ambient,point);
                if(bridge)rover.crossing=[bridge[0]+bridge[1]-point[0],32];
            }
            for (const tier of this.intro?[]:['wanderer', 'hunter', 'sentinel']) if (!this.enemies.some(e => e.tier === tier)) {
                const point = choices.find(c => !this.enemies.some(e => Math.hypot(e.x - c[0] * CELL, e.z - c[1] * CELL) < 5));
                if (point) this.spawn(tier, point);
            }
            this.spawn('guardian', maze.exit);
            if (maze.roomGrid&&!this.intro) this.seedLineages();
            const guardian = this.enemies.find(e => e.tier === 'guardian');
            if (depth===5 && guardian.model===37 && guardian.rank===2) this.bronzeToll=guardian;
            const road = Maze.route(maze.grid, maze.exit, maze.start);
            if((depth===8||depth===14)&&maze.roomGrid&&!maze.concept)this.placePack(road);
            guardian.patrol = road[Math.min(maze.roomGrid ? 3 : 12, road.length - 1)];
            // Keep the keeper out of the actual gate on patrol. The
            // dungeon's last cell carries two posts, a veil and a lintel.
            if (this.intro && maze.drum) {
                // A crossing watch on the far side of the pump. Both banks
                // offer a chance to see the keeper before it sees the ranger.
                guardian.post=[55,23];
                guardian.patrol=[56,24];
                guardian.x=guardian.post[0]*CELL;
                guardian.z=guardian.post[1]*CELL;
                guardian.heading=Math.atan2(guardian.post[0]-guardian.patrol[0],guardian.post[1]-guardian.patrol[1]);
            } else if (maze.roomGrid && road.length>3) {
                for (const station of [road[1],road[2]]) {
                    const x=station[0]*CELL,z=station[1]*CELL;
                    if (!this.canStand(x,z,guardian.radius) ||
                        this.enemies.some(e=>e!==guardian && Math.hypot(e.x-x,e.z-z)<e.radius+guardian.radius+.35)) continue;
                    guardian.post=station;
                    guardian.x=x;
                    guardian.z=z;
                    break;
                }
            }
            for (const room of (maze.rooms || []).filter((r, i) => i > 0 && i % 2 === 0 && (r.cx !== maze.exit[0] || r.cz !== maze.exit[1])).slice(0, 3)) {
                const guarded = this.chests.length === 1;
                const relic = relicOrder[(depth - 1 + this.chests.length) % relicOrder.length];
                this.chests.push({ relic, id: ++this.serial, x: room.cx * CELL, z: room.cz * CELL, room, state: 'closed', guarded, guards: [], reward: (20 + depth * 12) * (guarded ? 1.5 : 1) });
            }
            if(depth===6&&maze.layoutId==='layout-36'&&!maze.concept){this.placePip();this.placeVanguard();}
            if(depth===8&&maze.layoutId==='layout-11'&&!maze.concept)this.placeLitter();
            if(depth===10&&maze.layoutId==='layout-18'&&!maze.concept)this.placeLoom();
            if(depth===12&&maze.layoutId==='layout-04'&&!maze.concept)this.placeEscort(guardian,road);
            if(maze.concept&&depth<=3){
                Encounters.place(this);
                Ecology.place(this);
            }
        }
        // Apply only to isolated test runs after placement, preserving the
        // roster, encounter seeds and spawn budget of the paired campaign.
        omitGuardian() {
            this.enemies=this.enemies.filter(e=>e.tier!=='guardian');
            this.bronzeToll=undefined;
            if(this.fire?.kind==='Refrain')this.fire=null;
        }
        // In Barrows the young mice bunch behind the last suitable door.
        // Keep the leader beyond the 2.6 m door trigger. Fold the shoulders
        // inward on tighter bends and retain the old den if there is no fit.
        placeLitter(){
            const pups=this.enemies.filter(e=>e.pack),road=this.entryRoute;
            if(pups.length<2)return;
            for(let i=road.length-5;i>=6;i--){
                const [x,z]=road[i], [a,b]=road[i+1],dx=a-x,dz=b-z;
                if(!this.maze.grid.blocked.has(x+','+z))continue;
                for(const [back,width] of [[3.74,1.08],[3.65,.95],[3.83,.79]]){
                    const spots=pups.map((e,j)=>{
                        const side=j===0?0:j===1?-1:1;
                        const step=side?back:2.75;
                        return {side,x:x*CELL+dx*step+dz*side*width,z:z*CELL+dz*step-dx*side*width};
                    });
                    if(spots.some((p,j)=>this.protectedCell(cell(p))||
                        !this.canStand(p.x,p.z,pups[j].radius)||!this.clearLine(p,spots[0])||
                        this.enemies.some(e=>!e.pack&&Math.hypot(e.x-p.x,e.z-p.z)<e.radius+pups[j].radius+.35)))continue;
                    pups.forEach((e,j)=>{
                        const p=spots[j];
                        e.x=p.x;e.z=p.z;e.patrol=cell(p);
                        e.heading=e.postHeading=Math.atan2(dx,dz);
                        e.litter=p;
                    });
                    return;
                }
            }
        }
        // One body per lane, even while searching the same last seen cell.
        roomForPup(pup,x,z){
            return !this.enemies.some(e=>e!==pup&&e.litter&&e.health>0&&
                Math.hypot(x-e.x,z-e.z)<pup.radius+e.radius+.06);
        }
        // The three posts share a navigation cell. Once home is visible,
        // take the final steps to the original shoulders rather than queuing
        // for the middle of a one-cell doorway.
        regroup(e,dt){
            const dx=e.litter.x-e.x,dz=e.litter.z-e.z,d=Math.hypot(dx,dz);
            if(d<.08){e.heading=e.postHeading;return true}
            // A cut corner can show the nest before the body clears it.
            // Let rejoinPath finish that correction first.
            const [col,row]=cell(e);
            if(this.maze.grid[row]?.[col]!==0||!this.clearLine(e,e.litter))return false;
            const step=Math.min(1,e.speed*dt/d),x=e.x+step*dx,z=e.z+step*dz;
            if(!this.roomForPup(e,x,z)||!this.canStand(x,z,e.radius))return false;
            e.heading=Math.atan2(-dx,-dz);e.x=x;e.z=z;e.path.length=0;
            return true;
        }
        // Pond Pip sings from the side of the first threshold. The jamb
        // conceals the spring on approach and offers cover on either bank.
        placePip(){
            const frog=this.enemies.find(e=>e.model===6);
            const i=this.entryRoute.findIndex(([x,z])=>this.maze.grid.blocked?.has(x+','+z));
            if(!frog||i<1||!this.entryRoute[i+1])return;
            const [x,z]=this.entryRoute[i], [a,b]=this.entryRoute[i+1];
            const dx=a-x,dz=b-z,peek={x:a*CELL,z:b*CELL};
            for(const [step,side] of [[2,1],[2,-1],[3,1],[3,-1],[2,2],[2,-2]]){
                const cell=[x+dx*step-dz*side,z+dz*step+dx*side];
                const spot={x:cell[0]*CELL,z:cell[1]*CELL};
                if(this.protectedCell(cell)||!this.canStand(spot.x,spot.z,frog.radius)||
                    !this.clearLine(peek,spot)||this.enemies.some(e=>e!==frog&&Math.hypot(e.x-spot.x,e.z-spot.z)<2.5))continue;
                // The new post is out of earshot of any old room partner.
                const buddy=this.enemies.find(e=>e.id===frog.partner);
                if(buddy)buddy.partner=frog.partner=undefined;
                frog.x=spot.x;frog.z=spot.z;frog.patrol=cell;
                frog.heading=frog.postHeading=Math.atan2(cell[0]-x,cell[1]-z);
                return;
            }
        }
        // Past Pond Pip, three melee rovers hold a mid-floor threshold in a
        // shallow crescent so a well-timed Multishot fan can stagger the line.
        // Excludes Hunters to avoid simultaneous counter-throws.
        placeVanguard(){
            const road=this.entryRoute;
            const rovers=this.enemies.filter(e=>!e.posted&&!e.pattern&&e.tier!=='guardian'&&
                e.tier!=='hunter'&&!e.caster&&e.model!==6);
            if(rovers.length<3||road.length<10)return;
            const chosen=rovers.slice(0,3);
            const from=Math.max(4,Math.floor(road.length*.25));
            const to=Math.min(road.length-5,Math.floor(road.length*.8));
            const tryAt=(i,back,width)=>{
                const [x,z]=road[i],[a,b]=road[i+1],dx=a-x,dz=b-z;
                const peek={x:x*CELL,z:z*CELL};
                const spots=chosen.map((_,j)=>{
                    const side=j===0?0:j===1?-1:1, step=side?back:back-.85;
                    return {x:x*CELL+dx*step+dz*side*width,z:z*CELL+dz*step-dx*side*width};
                });
                if(spots.some((p,j)=>this.protectedCell(cell(p))||
                    !this.canStand(p.x,p.z,chosen[j].radius)||!this.clearLine(peek,p)||
                    this.enemies.some(e=>!chosen.includes(e)&&Math.hypot(e.x-p.x,e.z-p.z)<(e.model===6?2.6:e.radius+chosen[j].radius+.35))))return false;
                for(const e of chosen){
                    const buddy=e.partner&&this.enemies.find(o=>o.id===e.partner);
                    if(buddy&&!chosen.includes(buddy))buddy.partner=undefined;
                }
                chosen.forEach((e,j)=>{
                    const p=spots[j];
                    e.x=p.x;e.z=p.z;e.patrol=cell(p);
                    e.heading=e.postHeading=Math.atan2(dx,dz);
                    e.posted=true;
                });
                chosen[0].partner=chosen[1].id;
                chosen[1].partner=chosen[2].id;
                chosen[2].partner=chosen[0].id;
                return true;
            };
            for(const doorsOnly of [true,false]){
                for(let i=from;i<=to;i++){
                    const [x,z]=road[i];
                    if(doorsOnly&&!this.maze.grid.blocked?.has(x+','+z))continue;
                    for(const [back,width] of [[3.4,1.25],[3.0,1.05],[4.0,1.35],[2.6,.9]]){
                        if(tryAt(i,back,width))return;
                    }
                }
            }
        }
        // In the Unblinking Eye a Cinder Moth watches a shoulder of
        // the last arch. Keep the open middle as a clear shot at the bell.
        placeEscort(keeper,road){
            const moth=this.enemies.find(e=>e.caster&&!e.pattern&&!e.partner&&!e.ward);
            if(!moth||keeper.partner||road.length<5)return;
            const free=([x,z])=>this.canStand(x*CELL,z*CELL,1.4)&&
                !this.enemies.some(e=>e!==keeper&&e!==moth&&Math.hypot(e.x-CELL*x,e.z-CELL*z)<2.8);
            for(const i of [3,2,1]){
                const [x,z]=road[i],[a,b]=road[i-1],dx=x-a,dz=z-b;
                if(!free(road[i]))continue;
                for(const s of [-1,1]){
                    const edge=[x-dz*s,z+dx*s];
                    const shoulder={x:edge[0]*CELL,z:edge[1]*CELL};
                    if(!free(edge)||!this.clearLine(shoulder,{x:x*CELL,z:z*CELL}))continue;
                    keeper.post=keeper.patrol=road[i];
                    keeper.x=x*CELL;keeper.z=z*CELL;
                    moth.patrol=edge;moth.x=shoulder.x;moth.z=shoulder.z;
                    moth.guide=true;moth.posted=true;
                    moth.heading=moth.postHeading=keeper.heading=Math.atan2(-dx,-dz);
                    this.pair(keeper,moth);
                    // Use the free spacing from the weaver pair. A step
                    // toward the moth turns aside before their bodies meet.
                    keeper.peel=true;
                    return;
                }
            }
        }
        // Hold a flank while the bell is in sight. A call turns the
        // moth toward the last sighting. A direct hit still starts pursuit.
        holdShoulder(enemy,player,visible,distance){
            const goal=enemy.lastSeen||enemy.search?.goal;
            if(enemy.stagger>0||enemy.markClock>0||!visible&&!goal)return false;
            if(visible&&distance<enemy.radius+.95)return false;
            const keeper=this.enemies.find(e=>e.id===enemy.partner&&e.health>0);
            if(!keeper||!this.clearLine(enemy,keeper))return false;
            if(enemy.provoked&&(!visible||distance>19)&&Math.hypot(enemy.x-keeper.x,enemy.z-keeper.z)>2.6)return false;
            const x=visible?player.x:goal[0]*CELL;
            const z=visible?player.z:goal[1]*CELL;
            enemy.heading=Math.atan2(enemy.x-x,enemy.z-z);
            return true;
        }
        // At the first opening in Crown of Thorns, a Threadling can borrow
        // one ordinary hunter's slot. Keep existing stats, rewards and the
        // other advanced families. Try the opposite bank before going solo.
        placeLoom(){
            const road=this.entryRoute;
            const i=road.findIndex(p=>this.maze.grid.blocked?.has(p.join(',')));
            if(i<1||!road[i+2])return;
            const first=this.enemies.find(e=>e.model===5&&e.rank===1&&e.tier==='hunter');
            if(!first)return;
            const [x,z]=road[i],[a,b]=road[i+1],dx=a-x,dz=b-z;
            const candidates=this.enemies.filter(e=>e.id!==1&&e.model===34&&!e.pattern&&!e.caster&&!e.ward);
            const second=candidates.find(e=>e.posted)||candidates[0];
            // Stagger the posts in depth. Long legs clear the jambs and
            // each other, with both bodies in view from the open doorway.
            const spot=(d,s)=>({x:x*CELL+dx*d-dz*s,z:z*CELL+dz*d+dx*s});
            const banks=[-1,1].map(side=>[spot(4.45,.88*side),spot(6.35,-.88*side)]);
            const peek={x:a*CELL,z:b*CELL};
            const fits=(p,mate)=>this.canStand(p.x,p.z,1.28)&&this.clearLine(peek,p)&&
                !this.enemies.some(e=>e!==first&&e!==mate&&Math.hypot(e.x-p.x,e.z-p.z)<2.5);
            const pair=second&&banks.find(posts=>posts.every(p=>fits(p,second)));
            const posts=pair||[banks.flat().find(p=>fits(p))];
            if(!posts[0])return;
            if(pair)Patterns.configure(second,first.model,first.rank);
            posts.forEach((p,index)=>{
                const e=index?second:first;
                const previous=this.enemies.find(a=>a.id===e.partner);
                if(previous)previous.partner=previous.flank=undefined;
                e.partner=e.flank=undefined;
                e.loom=true;e.posted=false;
                e.x=p.x;e.z=p.z;e.patrol=road[i+1+index];
                e.heading=Math.atan2(p.x-x*CELL,p.z-z*CELL);
            });
            if(pair)this.pair(first,second);
        }
        // Rushwicks nest in the penultimate passage. Use existing wanderers'
        // slots before adding pups. No off-camera reinforcement rolls or
        // surprise spawns behind the Ranger once the encounter begins.
        placePack(road){
            let sites=[];
            for(let i=4;i<road.length;i++){
                const anchor=road[i];
                const den={x:anchor[0]*CELL,z:anchor[1]*CELL};
                sites=Maze.paths(this.maze.grid,anchor,40).queue.filter(([x,z])=>
                    !this.maze.grid.blocked.has(x+','+z)&&!this.protectedCell([x,z])&&
                    Math.hypot(x-anchor[0],z-anchor[1])<=3&&this.clearLine(den,{x:x*CELL,z:z*CELL})&&
                    !this.enemies.some(e=>Math.hypot(e.x-x*CELL,e.z-z*CELL)<2));
                if(sites.length>=2)break;
            }
            if(sites.length<2)return;
            const rovers=this.enemies.filter(e=>e.tier==='wanderer'&&!e.posted&&!e.pattern);
            for(const site of sites.slice(0,this.depth===8?3:5)){
                const e=rovers.pop()||this.spawn('wanderer',site);
                e.x=site[0]*CELL;e.z=site[1]*CELL;e.patrol=site;
                e.pack=true;e.posted=true;
                Patterns.configure(e,4,Patterns.rankAt(4,this.depth));
            }
        }
        rallyPack(enemy,goal){
            if(!enemy.pack||enemy.rallied)return;
            enemy.rallied=true;
            let count=0;
            for(const pup of this.enemies){
                if(pup===enemy||!pup.pack||pup.health<=0||pup.alert||pup.rallied||pup.listenUntil>this.time||
                    Math.hypot(pup.x-enemy.x,pup.z-enemy.z)>13||!this.clearLine(pup,enemy))continue;
                this.investigate(pup,goal);
                // The pack looks up as far as the call carries. Each
                // pup still needs an unobstructed view to join the chase.
                pup.listenUntil=pup.search.until;
                pup.attack=.3+.2*count++;
                pup.bearing=count%2?1:-1;
            }
            if(count){
                // The older pack's alarm also draws the gatekeeper toward
                // the noise. It only knows the den, never the firing position.
                const keeper=this.depth===14&&this.enemies.find(e=>e.tier==='guardian'&&e.health>0&&!e.alert);
                if(keeper&&Math.hypot(keeper.x-enemy.x,keeper.z-enemy.z)<22)this.investigate(keeper,cell(enemy));
                this.events.push({type:'pack',id:enemy.id,count});
            }
        }
        seedLineages(){
            const bag=Patterns.bag(this.depth,this.maze.seed);
            const quota=Math.min(bag.length,1+Math.floor(this.depth/3),5);
            // Keep each room's sentry, pair membership and reward tier. The
            // second resident or a rover learns the new family's behavior.
            const candidates=this.enemies.filter(e=>e.id!==1 && !e.ward && !e.caster && e.tier!=='guardian' &&
                !(this.depth===1 && Maze.roomAt(this.maze,e.x/CELL,e.z/CELL)?.kind==='hall'));
            const selected=new Set();
            for(const f of bag.slice(0,quota)){
                const e=candidates.find(c=>c.tier===f.tier&&!selected.has(c)) || candidates.find(c=>!selected.has(c));
                if(!e)break;
                selected.add(e);
                Patterns.configure(e,f.model,Patterns.rankAt(f.model,this.depth));
            }
            if(this.depth>=5){
                // One advanced representative of each original family at a time.
                const seen=new Set();
                for(const e of this.enemies){
                    if(e.pattern||e.ward||seen.has(e.model))continue;
                    seen.add(e.model);
                    Patterns.configure(e,e.model,Patterns.rankAt(e.model,this.depth));
                }
            }
        }
        spawnStudy(model,rank,point){
            if(!Number.isInteger(model)||!Patterns.families[model-1]||!Number.isInteger(rank)||rank<1||rank>5)
                throw new RangeError('Unknown monster family or rank');
            const enemy=this.spawn(Patterns.families[model-1].tier,point);
            enemy.posted=true;
            enemy.postHeading=Math.PI;
            if(this.maze.warehouse && rank>1){
                enemy.maxHealth=enemy.health=Math.round(enemy.maxHealth*(1+.35*(rank-1)));
                enemy.damage=Math.round(enemy.damage*(1+.13*(rank-1)));
            }
            return Patterns.configure(enemy,model,rank);
        }
        canStand(x,z,radius){
            return Maze.canStand(this.maze.grid,x,z,CELL,radius) && (!this.maze.canStand || this.maze.canStand(x,z,0,radius));
        }
        protectedCell([x, z]) {
            if (!this.maze.roomGrid) return false;
            const room = Maze.roomAt(this.maze, x, z);
            if (room?.kind === 'arrival' || room?.kind === 'descent') return true;
            if (this.depth === 1 && room?.kind === 'hall') return true;
            if (room && room.cx === x && room.cz === z) return true;
            return !room && this.entryRoute.slice(0, 6).some(p => p[0] === x && p[1] === z);
        }
        // Forward posts on the five drawn layouts. Patrols guard the mouths
        // of their side passages, close enough to support the next group.
        // A straight run passes both squads. Side routes can outflank them.
        forwardPosts() {
            switch (this.maze.layoutId) {
                case 'layout-24': return { // Twin Moons
                    // Watch the west bend from the bank, leaving the first
                    // lookout alone and the upper passage free to outflank.
                    barracks:this.intro?[[8,31],[10,32]]:[[9,31],[11,32]],
                    chapel:[[29,30],[29,32]], gallery:[[34,34],[34,32]],
                    mine:this.intro?[[50,32],[52,32]]:[[48,32],[50,32]],
                    // The east lookout sees the bridge first. Keep its scarab
                    // visible across the bend before it can start a charge.
                    foundry:this.intro?[[58,29],[57,31]]:[[53,32],[55,32]]
                };
                case 'layout-02': return { // The Drowned Harp
                    mine:[[21,26],[21,24]], foundry:[[29,26],[31,25]],
                    chapel:[[38,26],[40,24]], barracks:[[48,24],[48,22]]
                };
                case 'layout-01': return { // Nautilus Keep
                    mine:[[19,28],[21,29]], barracks:[[31,43],[33,45]]
                };
                case 'layout-03': return { // Antler Wood
                    foundry:[[28,35],[30,34]],
                    barracks:[[35,26],[33,27]], chapel:[[32,24],[34,25]]
                };
                case 'layout-04': return { // The Unblinking Eye
                    gallery:[[20,24],[20,22]], cistern:[[32,20],[33,18]]
                };
                default: return {};
            }
        }
        placeEncounters() {
            // Give each chamber a recognizable first threat. Keep most of the
            // floor's enemies in their rooms until they actually see someone.
            const plans = {
                hall: this.depth === 1 ? ['wanderer', 'wanderer'] : ['wanderer', this.ambientTier()],
                chapel: ['cinder', 'wanderer'],
                foundry: ['sentinel', this.depth >= 5 ? 'cinder' : 'wanderer'],
                barracks: ['hunter', 'hunter'],
                gallery: ['sentinel', this.ambientTier()],
                mine: ['hunter', this.ambientTier()],
                cistern: ['wanderer', this.depth >= 10 ? 'cinder' : this.ambientTier()]
            };
            // One lesson per junction. The guide at the foot of the stair
            // is alone. Later a lookout calls a charging scarab to its side.
            if(this.intro)for(const kind of ['mine','barracks','chapel','foundry','gallery'])
                plans[kind]=['sentinel','wanderer'];
            const watch = this.maze.concept && this.depth <= 3;
            const posts = this.maze.concept ? this.forwardPosts() : {};
            const reserved = Object.values(posts).flat();
            for (const room of this.maze.rooms) {
                const roles = plans[room.kind];
                if (!roles) continue;
                const free = room.cells.filter(([x, z]) => (x !== room.cx || z !== room.cz)
                        && !this.maze.grid.blocked.has(x + ',' + z)
                    && reserved.every(([u,v]) => (x-u)**2+(z-v)**2 >= 2)
                    && this.enemies.every(e => Math.hypot(x * CELL - e.x, z * CELL - e.z) >= 5));
                let first;
                for (const role of roles) {
                    if (!free.length) break;
                    // Opposite sides of a room keep the two silhouettes distinct.
                    const apart = first && free.filter(([x, z]) =>
                        (x - room.cx) * (first.patrol[0] - room.cx) + (z - room.cz) * (first.patrol[1] - room.cz) < 0);
                    let pool = apart?.length ? apart : free;
                    // Opposite edges of large chambers used to put guards
                    // out of earshot. Prefer a loose, mutually visible pair.
                    if (watch && first && !posts[room.kind]) {
                        const connected = ([x,z]) => {
                            const p = { x:x*CELL, z:z*CELL };
                            const d = Math.hypot(p.x-first.x,p.z-first.z);
                            return d >= 4 && d <= 3*CELL && this.clearLine(first,p);
                        };
                        const support = pool.filter(connected);
                        const nearby = support.length ? support : free.filter(connected);
                        if (nearby.length) pool = nearby;
                    }
                    // Consume the same placement roll for a fixed post so it
                    // does not reroll the roaming population or the next room.
                    const roll = this.rng();
                    const point = posts[room.kind]?.[first ? 1 : 0] || pool[Math.floor(roll * pool.length)];
                    if (!posts[room.kind]) free.splice(free.indexOf(point), 1);
                    const enemy = this.spawn(role, point);
                    enemy.posted = true;
                    enemy.heading = enemy.postHeading = Math.atan2(point[0] - room.cx, point[1] - room.cz);
                    if (!first && (room.kind === 'hall' || room.kind === 'cistern')) {
                        enemy.name = room.kind === 'hall' ? 'Oathkeeper' : 'Spring keeper';
                    }
                    if (!first) first = enemy;
                    else if (watch || ['hall','barracks','mine'].includes(room.kind)) {
                        this.pair(first, enemy);
                        if (watch) first.watch = enemy.watch = true;
                    }
                }
            }
        }
        pair(first, second) {
            first.partner = second.id; second.partner = first.id;
            first.flank = -1; second.flank = 1;
        }
        ambientTier() {
            const roll = this.rng(), level = Math.max(0, this.depth - 1);
            if(this.intro)return roll<.55?'wanderer':'sentinel';
            const wanderer = Math.max(0.1, 0.55 - level * 0.045);
            const sentinel = Math.min(0.6, 0.15 + level * 0.035);
            return roll < wanderer ? 'wanderer' : roll < 1 - sentinel ? 'hunter' : 'sentinel';
        }
        get maxHealth() { return 100 + this.vitalityLevel * 20 + (this.highestDepth >= 2 ? 10 : 0) + (this.highestDepth >= 15 ? 20 : 0); }
        get enemyLimit() { return Math.min(30, AMBIENT_LIMIT + Math.floor(this.depth / 3)); }
        get spawnInterval() { return Math.max(3, SPAWN_INTERVAL - this.depth * 0.15); }
        // Only total XP travels between floors and saves. Derive all other values
        // when XP changes, including carry-over from kills worth multiple levels.
        set archeryXP(value) {
            this._archeryXP = Number.isSafeInteger(value) && value >= 0 ? value : 0;
            let remaining = this._archeryXP, level = 1, cost = 100;
            while (remaining >= cost) {
                remaining -= cost;
                level++;
                cost = Math.round(100 * 1.12 ** (level - 1));
            }
            this._archeryLevel = level;
            this._levelXP = remaining;
            this._nextLevelXP = cost;
        }
        get archeryXP() { return this._archeryXP; }
        get archeryLevel() { return this._archeryLevel; }
        get levelXP() { return this._levelXP; }
        get nextLevelXP() { return this._nextLevelXP; }
        get archeryBonus() { return (this.archeryLevel - 1) * DAMAGE_PER_LEVEL; }
        damageAtRank(rank,style=this.bowStyle) { return Math.round((25 + rank * 12 + this.archeryBonus + (this.highestDepth >= 5 ? 3 : 0)) * BOWS[style].multiplier * (this.relic === 'thorn' ? .8 : 1)); }
        get damage() { return this.damageAtRank(this.bowLevel); }
        get speed() { return 4.4 + this.speedLevel * 0.4; }
        cost(kind) {
            if (BOWS[kind]) return this.bowUnlocks.includes(kind) ? 0 : BOWS[kind].price;
            if (kind === 'bow') return 16 * (this.bowLevel + 1);
            if (kind === 'multishot') return this.multishotLevel < 2 ? [64, 160][this.multishotLevel] : null;
            if (kind === 'vitality') return 24 * (this.vitalityLevel + 1) * Math.min(4, Math.max(1, this.vitalityLevel));
            if (kind === 'speed') return this.speedLevel < 3 ? 12 * (this.speedLevel + 1) : null;
            if (kind === 'heal') return this.health < this.maxHealth && this.health > 0 ? 0 : null;
            return null;
        }
        buy(kind) {
            const cost = this.cost(kind);
            if (cost === null || this.coins < cost || this.health <= 0) return false;
            this.coins -= cost;
            if (BOWS[kind]) { if (!this.bowUnlocks.includes(kind)) this.bowUnlocks.push(kind); this.bowStyle = kind; }
            else if (kind === 'multishot') this.multishotLevel++;
            else if (kind === 'vitality') { this.vitalityLevel++; this.health += 20; }
            else if (kind === 'bow') this.bowLevel++; else if (kind === 'speed') this.speedLevel++; else this.health = this.maxHealth;
            return true;
        }
        spawn(tier, point) {
            const caster = tier === 'cinder';
            if (caster) tier = 'hunter';
            const base = TIERS[tier], level = Math.max(0, this.depth - 1);
            // After the first checkpoint, reduce how quickly encounters lengthen.
            // Damage grows independently of player purchases so Vitality always helps.
            const early = Math.min(level, 4), late = level - early;
            const healthScale = 1 + early * 0.6 + early * early * 0.06 + late * 1.12 + late * late * 0.03;
            const damageScale = 1 + early * 0.25 + early * early * 0.015 + late * 0.22;
            const stats = { ...base, speed: base.speed * (1 + 0.35 * level / (level + 8)), health: Math.round(base.health * healthScale),
                damage: Math.round(base.damage * damageScale), coins: Math.round(base.coins * (1 + level * 0.5 + level * level * 0.025)) };
            if (tier === 'guardian' && this.depth % 5 === 0) { stats.health = Math.round(stats.health * 1.5); stats.coins *= 2; }
            // A single enemy record lets the movement and aiming loops read
            // the same fields on every family. Reserve optional slots without
            // starting an attack, drawing random numbers or changing stats.
            const unset=undefined;
            const enemy = {
                id:++this.serial, tier, name:stats.name, health:stats.health, damage:stats.damage, coins:stats.coins,
                speed:stats.speed, radius:stats.radius, height:stats.height, color:stats.color,
                notice:NOTICE[caster?'cinder':tier], maxHealth:stats.health, x:point[0]*CELL, z:point[1]*CELL,
                chargePhase:'idle', chargeClock:0, chargeCooldown:2, chargeX:0, chargeZ:0, bellClock:0,
                stagger:0, staggerDuration:0, alert:0, lastSeen:null, path:[], think:0, attack:.8, flash:0,
                heading:0, returning:false, patrol:point,
                model:unset, rank:unset, pattern:unset, seesPlayer:unset, strideX:unset, strideZ:unset,
                watchSpot:unset, search:unset, provoked:unset, counterReady:unset, sidestep:unset, tell:unset,
                posted:unset, partner:unset, watch:unset, flank:unset, postHeading:unset, habitat:unset,
                crossing:unset, lastVolley:unset, laneSide:unset, laneUntil:unset, caster:unset, markClock:unset,
                markCooldown:unset, markX:unset, markZ:unset, signal:unset, called:unset,
                seal:unset, coffer:unset, listenUntil:unset, attackLift:unset, beat:unset, sequence:unset,
                bearing:unset, dash:unset, follow:unset, startX:unset, startZ:unset, originX:unset,
                originZ:unset, poolX:unset, poolZ:unset, archerX:unset, archerZ:unset, arrowUntil:unset,
                cutReady:unset, cutStart:unset, cutUntil:unset, cutX:unset, cutZ:unset, evadeReady:unset,
                fireReady:unset, aftershock:unset, echoClock:unset, echoReady:unset, echoX:unset, echoZ:unset,
                post:unset, rang:unset, resonance:unset, refrain:unset, sustain:unset, ward:unset,
                encounter:unset, guide:unset, pack:unset, rallied:unset, litter:unset, loom:unset,
                nextBound:unset, peel:unset, crossed:unset, sang:unset, committed:unset
            };
            if (caster) Object.assign(enemy, {
                caster: true, name: 'Cinder Moth', coins: Math.round(stats.coins * 1.5),
                markClock: 0, markCooldown: 0.65, markX: 0, markZ: 0
            });
            if(this.intro&&tier==='sentinel')enemy.chargeCooldown=0;
            Patterns.configure(enemy,Patterns.native[caster?'cinder':tier],1);
            this.enemies.push(enemy); return enemy;
        }
        clearLine(from, to) {
            const grid = this.maze.grid;
            if (grid.contours) {
                if (Maze.contourHit(grid,from,to,CELL) !== Infinity) return false;
                if (!this.maze.solid) return true;
            }
            const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.15));
            let lastX, lastZ;
            for (let i = 1; i < n; i++) {
                const x = Math.round((from.x + (to.x - from.x) * i / n) / CELL);
                const z = Math.round((from.z + (to.z - from.z) * i / n) / CELL);
                if(this.maze.solid?.(from.x+(to.x-from.x)*i/n,1.35,from.z+(to.z-from.z)*i/n))return false;
                if (grid.contours || (x === lastX && z === lastZ)) continue;
                lastX = x; lastZ = z;
                if (this.maze.grid[z]?.[x] !== 0 || this.maze.grid.blocked?.has(`${x},${z}`)) return false;
            }
            return true;
        }
        aimPoint(enemy,head,out={}){return mark(enemy,this,head,out)}
        // Read-only inspection in the attack sheet. Preserve both versions
        // of each frame so switching motion does not alter the encounter.
        hitVolumes(enemy,stillPoses=this.stillPoses){
            const {x,z,height,radius}=enemy,y=enemy.attackLift||0;
            const head=mark(enemy,{time:this.time,stillPoses},true,{})||{x,y:y+height*HEAD_HEIGHT,z};
            head.radius=height*HEAD_RADIUS;
            return {head,body:{x,y,z,radius,height:height*BODY_HEIGHT}};
        }
        // A fork needs a centre target. A preview stops at the first viable
        // neighbour, without building a target list or changing any state.
        forkTargets(origin,dx,dz,dy,preview=false) {
            const length=Math.hypot(dx,dz);
            if (!length) return null;
            const ux=dx/length,uz=dz/length;
            let primary=null,nearest=Infinity;
            for(const e of this.enemies){
                if(e.health<=0)continue;
                const x=e.x-origin.x,z=e.z-origin.z,f=x*ux+z*uz;
                if(f<.1||f>14||f>=nearest||Math.abs(x*uz-z*ux)>e.radius+.02*f)continue;
                if(dy!=null&&origin.y!=null){
                    const h=origin.y+dy*f/length-1.5*(f/(32*length))**2;
                    if(h<-.05||h>e.height+.05)continue;
                }
                if(this.clearLine(origin,e)){primary=e;nearest=f}
            }
            if(!primary)return null;
            let slots=null;
            for(const e of this.enemies){
                if(e===primary||e.health<=0||!(e.alert>0))continue;
                const x=e.x-origin.x,z=e.z-origin.z,f=x*ux+z*uz,u=x*uz-z*ux;
                if(f<.1||f>14||Math.abs(u)>Math.tan(Math.PI/9)*f||Math.abs(u)<.061*f)continue;
                let y=0;
                if(dy!=null&&origin.y!=null){
                    // Solve the shallow ballistic arc at 32 m/s and 3 m/s².
                    // Use this same launch vector for the cone and the arrow.
                    const chest=mark(e,this,false,hitPoint);
                    const rise=(chest?chest.y:e.height*.47)-origin.y,d2=x*x+z*z+rise*rise;
                    const a=32*32-3*rise, t2=2*d2/(a+Math.sqrt(a*a-9*d2));
                    y=rise+1.5*t2;
                    if(x*dx+y*dy+z*dz<Math.cos(Math.PI/9)*Math.hypot(length,dy)*Math.hypot(x,y,z))continue;
                }
                if(!this.clearLine(origin,e))continue;
                if(preview)return true;
                // First rank gets the closest foe on each side. Second
                // rank also gets the next closest. Preserve tie order.
                if(!slots)slots=[];
                const inner=u<0?1:3,outer=u<0?0:4;
                if(!slots[inner]||f<slots[inner].f){
                    if(this.multishotLevel>1)slots[outer]=slots[inner];
                    slots[inner]={e,x,y,z,f};
                }else if(this.multishotLevel>1&&(!slots[outer]||f<slots[outer].f)){
                    slots[outer]={e,x,y,z,f};
                }
            }
            return slots;
        }
        shoot(origin, direction) {
            if (this.cooldown > 0 || this.health <= 0) return false;
            this.cooldown = BOWS[this.bowStyle].cooldown;
            const volley = this.serial + 1;
            const spread=this.singleShot?0:this.multishotLevel;
            const fork=spread?this.forkTargets(origin,direction.x,direction.z,direction.y):null;
            const count = 1 + spread * 2, factor = [1, 0.65, 0.5][spread];
            for (let i = 0; i < count; i++) {
                const angle = (i - (count - 1) / 2) * Math.PI / 30, c = Math.cos(angle), s = Math.sin(angle);
                const arrow = { id: ++this.serial, x: origin.x, y: origin.y, z: origin.z, source: cell(origin),
                    style:this.bowStyle, originX:origin.x, originZ:origin.z, volley,
                    vx: (direction.x * c + direction.z * s) * 32, vy: direction.y * 32,
                    vz: (-direction.x * s + direction.z * c) * 32, life: 2.5,
                    damage: Math.max(1, Math.round(this.damage * factor)), pierce: BOWS[this.bowStyle].pierce, hitIds: new Set() };
                // Aim once at release. Speed, gravity, collisions and
                // pierce remain the same as on the ordinary side arrows.
                const aim=fork?.[2+i-spread];
                if(aim){
                    Object.defineProperty(arrow,'forked',{value:true,enumerable:true});
                    const y=aim.y;
                    const scale=32/Math.hypot(aim.x,y,aim.z);
                    arrow.vx=aim.x*scale; arrow.vy=y*scale; arrow.vz=aim.z*scale;
                }
                this.arrows.push(arrow);
            }
            this.mirror?.release(this,volley);
            this.events.push({ type: 'shot' }); return true;
        }
        // A direct hit overrides the notice radius, never line of sight.
        // If the shooter has already ducked behind cover, remember only
        // where the attack came from until ordinary pursuit memory expires.
        provoke(enemy, source) {
            if (this.passive || (this.duel && this.duel !== enemy)) return;
            if(enemy.habitat)Ecology.interrupt(enemy.habitat);
            enemy.provoked = true;
            enemy.alert = SEARCH_SECONDS;
            enemy.lastSeen = source || enemy.lastSeen;
            if(enemy.pack&&source)this.rallyPack(enemy,source);
            enemy.search = null;
            enemy.path.length = 0;
            enemy.think = 0;
        }
        hurtEnemy(enemy, damage, headshot = false, source, style) {
            if (enemy.health <= 0) return;
            // The roaming scarab can answer a surprise hit after staggering.
            // Hitting one during a real windup or rush still cancels it.
            const woken = this.intro && enemy.tier === 'sentinel' && !enemy.posted && !enemy.crossing &&
                !enemy.alert && enemy.chargePhase === 'idle' && enemy.chargeCooldown <= 0;
            if (damage > 0 && damage < enemy.health) this.provoke(enemy, source && cell(source));
            // In either den a witness searches the fallen wick.
            // A silent takedown cannot reveal where the attacker is now.
            if((this.depth===8||this.depth===14)&&enemy.pack&&damage>=enemy.health)this.rallyPack(enemy,cell(enemy));
            if (enemy===this.bronzeToll && enemy.echoClock>0 && damage>0 &&
                (headshot || style==='heavy' || damage>=enemy.health)) {
                enemy.echoClock=0;
                if (damage<enemy.health) this.events.push({type:'interrupt',kind:'Echo',id:enemy.id});
            }
            if (!enemy.pattern && enemy.tier === 'guardian' && !enemy.echoClock && !enemy.bellClock) {
                enemy.resonance = Math.min(2,(enemy.resonance || 0)+1);
            }
            if (enemy===this.bronzeToll && damage>=enemy.health && this.fire?.kind==='Refrain')this.fire=null;
            if((this.fire?.kind==='Undertow'||this.fire?.kind==='Fault')&&this.fire.id===enemy.id&&(style==='heavy'||damage>=enemy.health)){
                this.events.push({type:'interrupt',kind:this.fire.kind,id:enemy.id});
                this.fire=null;
            }
            if (enemy.tell?.counter && (headshot || style==='heavy')) enemy.tell = null;
            enemy.ward = false;
            enemy.health -= damage; enemy.flash = 0.18;
            // Committed elite attacks keep their tell through body hits. A
            // headshot or long stagger still breaks the entire sequence.
            // A singing Rushwick is exposed until the wick is lit. Even
            // a glancing hit can stop that call before the pack answers.
            const poised = enemy.pattern && !enemy.tell?.wickCall && !headshot && style!=='heavy' && enemy.health > 0 &&
                (enemy.rank >= 3 || enemy.tier === 'guardian') && (enemy.tell || enemy.dash || enemy.beat);
            // Beyond the first checkpoint a charging hunter can follow
            // through a glancing arrow. A sweep, pulse, longbow or aimed
            // headshot still cancels the rush. Damage always applies.
            const braced=this.depth>=5 && enemy.health>0 && style && style!=='heavy' &&
                !headshot && enemy.chargePhase!=='idle';
            if (poised || braced) {
                this.events.push({ type:'hit', id:enemy.id, headshot, amount:damage });
                return;
            }
            if (enemy.pattern) Patterns.interrupt(enemy);
            enemy.chargePhase = 'idle';
            if (!woken) enemy.chargeCooldown = 2;
            if (enemy.markClock > 0) { enemy.markClock = 0; enemy.markCooldown = 2.4; }
            if (enemy.bellClock > 0 && (headshot || style==='heavy')) {
                enemy.bellClock = 0;
                enemy.attack = 1.25;
            }
            enemy.staggerDuration = { wanderer: 0.42, hunter: 0.34, sentinel: 0.24, guardian: 0.16 }[enemy.tier];
            if (headshot && this.relic === 'lens') enemy.staggerDuration += .4;
            // A follow-up hit cannot shorten the remaining Chime stun.
            enemy.staggerDuration=Math.max(enemy.stagger,enemy.staggerDuration);
            enemy.stagger = enemy.staggerDuration;
            // An interrupted attack cannot land on the exact frame recovery ends.
            enemy.attack = Math.max(enemy.attack, enemy.stagger + 0.2);
            this.events.push({ type: 'hit', id: enemy.id, headshot, amount: damage });
            if (enemy.health <= 0) {
                if (this.depth === 1 && this.maze.roomGrid && !this.maze.warehouse) this.pastOpening = true;
                const bounty = this.highestDepth >= 10 ? Math.floor(enemy.coins * 1.25) : enemy.coins;
                const coins = this.relic === 'ember' ? Math.round(bounty * .75) : bounty;
                this.coins += coins; this.health = Math.min(this.maxHealth, this.health + 3);
                const before = this.archeryLevel;
                const xp = Math.min(Number.MAX_SAFE_INTEGER - this.archeryXP,
                    Math.round(KILL_XP[enemy.tier] * (1 + 0.3 * Math.max(0, this.depth - 1))));
                this.archeryXP += xp;
                this.events.push({ type: 'kill', coins, tier: enemy.tier, xp, x:enemy.x, z:enemy.z });
                if (this.archeryLevel > before) this.events.push({
                    type: 'levelUp', level: this.archeryLevel, bonus: (this.archeryLevel - before) * DAMAGE_PER_LEVEL
                });
            }
        }
        updateArrows(dt) {
            for (const arrow of this.arrows) {
                const from = { x: arrow.x, y: arrow.y, z: arrow.z };
                const to = { x: arrow.x + arrow.vx * dt, y: arrow.y + arrow.vy * dt, z: arrow.z + arrow.vz * dt };
                arrow.vy -= 3 * dt; arrow.life -= dt;
                const wallTime = wallContact(this.maze,from,to);
                const hits = [];
                for (const enemy of this.enemies) if (enemy.health > 0 && !arrow.hitIds.has(enemy.id)) {
                    const hit = enemyHit(from, to, enemy, this);
                    if (hit && hit.t < wallTime) hits.push({ enemy, ...hit });
                }
                hits.sort((a, b) => a.t - b.t);
                for (const hit of hits) {
                    const blocked = hit.enemy.ward && !hit.headshot;
                    if (blocked) {
                        this.provoke(hit.enemy, arrow.source);
                        hit.enemy.ward = false;
                        hit.enemy.flash = 0.14;
                        this.events.push({ type:'ward', id:hit.enemy.id });
                    } else this.hurtEnemy(hit.enemy, arrow.damage * (hit.headshot ? 2 : 1), hit.headshot, {x:arrow.originX,z:arrow.originZ},arrow.style);
                    const guardian = this.maze.concept && hit.enemy.tier==='guardian';
                    if ((this.pastOpening || guardian) && hit.enemy.health > 0 && !hit.enemy.pattern)
                        this.answerArrow(hit.enemy,arrow,blocked,hit.headshot);
                    if (this.pastOpening && hit.enemy.watch) this.coverPartner(hit.enemy, arrow);
                    arrow.hitIds.add(hit.enemy.id);
                    if (--arrow.pierce <= 0) { arrow.life = 0; break; }
                }
                if (wallTime !== Infinity) arrow.life = 0;
                arrow.x = to.x; arrow.y = to.y; arrow.z = to.z;
            }
            this.arrows = this.arrows.filter(a => a.life > 0);
        }
        // A patrol attacks on sight. Lock the mark at release, so cover and
        // real changes of direction always work. A second guard waits for
        // the first to finish before committing to the new position.
        openAttack(enemy,player,distance) {
            const seal=enemy.listenUntil>this.time&&enemy.seal;
            if (enemy.pattern || enemy.caster || enemy.tier==='guardian' ||
                enemy.stagger>0 || (enemy.attack>0&&!seal) || enemy.tell || enemy.sidestep ||
                enemy.chargePhase!=='idle' || enemy.counterReady>this.time ||
                distance<2.6 || distance>18 || this.throwReady>this.time) return;
            const scout=enemy.tier==='wanderer';
            if (this.intro&&enemy.tier==='sentinel'&&distance<11)return;
            if (scout && !seal && (this.intro||distance>8)) return;
            if (this.enemies.some(e=>e.health>0 && (e.tell || e.echoClock>0 || e.markClock>0 ||
                e.bellClock>0 || e.chargePhase==='windup'))) return;
            const hunter=enemy.tier==='hunter';
            const duration=seal?1.45:hunter?.7:scout?.8:.88;
            const dx=player.x-enemy.x,dz=player.z-enemy.z;
            const lane=hunter || scout;
            enemy.tell={counter:true,chain:!scout,word:'dart',label:seal?'Seal sling':hunter?'Hook throw':scout?'Sling stone':'Stone burst',
                fromX:enemy.x,fromZ:enemy.z,x:player.x+(lane?dx/distance:0),z:player.z+(lane?dz/distance:0),
                lane,radius:lane?.86:1.9,inner:0,low:false,duration,remaining:duration};
            enemy.heading=Math.atan2(-dx,-dz);
            if(seal)enemy.tell.seal=seal;
            enemy.counterReady=this.time+3;
            this.throwReady=this.time+.45;
        }
        // A shot gives away its point of origin, never the player's future
        // position. Leave the first kill, warehouse demos and arena unchanged.
        answerArrow(enemy,arrow,blocked,headshot) {
            const x = arrow.originX, z = arrow.originZ;
            const dx = x-enemy.x, dz = z-enemy.z, d = Math.hypot(dx,dz);
            if (d < .01 || (enemy.tier!=='guardian' && (d < 3 || d > 24)) || !this.clearLine(enemy,{x,z})) return;
            if (arrow.volley != null && enemy.lastVolley===arrow.volley) return;
            enemy.lastVolley=arrow.volley;
            const repeat = this.time < enemy.arrowUntil &&
                Math.hypot(x-enemy.archerX,z-enemy.archerZ)<1.5;
            enemy.archerX=x; enemy.archerZ=z;
            enemy.arrowUntil = this.time + 1.5;
            if (enemy.tier === 'guardian' && enemy.echoClock>0 && repeat) {
                // Only a volley from inside the warning circle sustains a second
                // peal. Both rings stay on the same patch of ground.
                if (!enemy.aftershock && Math.hypot(x-enemy.echoX,z-enemy.echoZ)<BELL_RADIUS)
                    enemy.sustain=true;
                return;
            }
            if (enemy.tier === 'hunter' && !headshot && !enemy.tell && !blocked) {
                // Break the archer's aim after stagger. The flank is chosen
                // once and ends before the hunter can attack again.
                if (!enemy.evadeReady || this.time >= enemy.evadeReady) {
                    const side = enemy.flank || (enemy.id%2 ? 1 : -1);
                    enemy.sidestep = {x:-side*dz/d,z:side*dx/d,remaining:1.5};
                    enemy.evadeReady = this.time + 3;
                }
                if (enemy.caster || d<5) return;
            }
            if (enemy.echoClock>0 || enemy.bellClock>0 || enemy.tell || enemy.counterReady>this.time ||
                this.enemies.some(e=>e.echoClock>0 || e.markClock>0 || e.tell || e.chargePhase==='windup')) return;
            if (enemy.tier === 'guardian' && (repeat || blocked) && !(enemy.echoReady > this.time)) {
                enemy.echoX=x; enemy.echoZ=z; enemy.echoClock=ECHO_DELAY; enemy.resonance=0;
            } else if (d<18 && !headshot && (blocked || enemy.tier==='sentinel' || enemy.tier==='hunter' && !enemy.caster)) {
                // Hunters throw before breaking sideways. Sentinels wind up
                // more slowly. Neither can retarget once the lane appears.
                const hunter=enemy.tier==='hunter';
                const duration=blocked?.7:hunter?.68:.84;
                enemy.tell={counter:true,word:'dart',label:blocked?'Ward rebound':hunter?'Hook throw':'Bolt return',
                    fromX:enemy.x,fromZ:enemy.z,x:x+dx/d,z:z+dz/d,lane:true,
                    radius:.86,low:false,duration,remaining:duration};
                enemy.heading=Math.atan2(-dx,-dz);
                enemy.counterReady=this.time+3;
            }
        }
        answerStep(enemy,player,dt) {
            const t=enemy.tell;
            if (t?.counter) {
                if (enemy.staggerDuration >= 1 && enemy.stagger>0) { enemy.tell=null; enemy.sidestep=null; return false; }
                enemy.stagger=Math.max(0,enemy.stagger-dt);
                t.remaining=Math.max(0,t.remaining-dt);
                if (!t.remaining) {
                    const clear=this.clearLine(enemy,player);
                    if (clear && Patterns.inside(t,player))
                        this.hurtPlayer(enemy,Math.round(enemy.damage*.75));
                    enemy.tell=null;
                    // Losing sight mid-throw should not erase the noise that
                    // brought the lookout here. Search the lid, never the hero.
                    if(t.seal&&!enemy.alert)this.investigate(enemy,t.seal);
                    // A hunter catches a first dodge with a second throw.
                    // Sentinels crack the original patch again to deny reentry.
                    // Both windups are fixed and can be interrupted independently.
                    if (t.chain && clear && enemy.alert>0 && !this.enemies.some(e=>e!==enemy &&
                        (e.tell || e.echoClock>0 || e.markClock>0 || e.bellClock>0 || e.chargePhase==='windup'))) {
                        const duration=t.lane?.65:1.1;
                        const x=t.lane?player.x:t.x,z=t.lane?player.z:t.z;
                        // Only the Sentinel’s returning ripple stays below the knees.
                        enemy.tell={...t,chain:false,label:t.lane?'Second hook':'Aftershock',
                            low:!t.lane&&enemy.tier==='sentinel',x,z,duration,remaining:duration};
                        enemy.heading=Math.atan2(enemy.x-x,enemy.z-z);
                    }
                    enemy.attack=1;
                }
                return true;
            }
            const step=enemy.sidestep;
            if (!step || enemy.stagger>0) return false;
            const stride=Math.min(step.remaining,dt*4.8);
            const x=enemy.x+step.x*stride,z=enemy.z+step.z*stride;
            if (this.canStand(x,z,enemy.radius)) {
                enemy.x=x; enemy.z=z;
                step.remaining-=stride;
            } else step.remaining=0;
            if (step.remaining<=0) enemy.sidestep=null;
            return true;
        }
        equipRelic(id) {
            if (id !== 'none' && !(this.relics & RELICS[id]?.bit)) return false;
            this.relic = id;
            return true;
        }
        openChest(chest) {
            if (!this.chests.includes(chest) || this.health <= 0 || chest.state === 'open') return false;
            if (chest.state === 'guarded' && chest.guards.some(id => this.enemies.some(e => e.id === id && e.health > 0))) return false;
            if (chest.state === 'closed' && chest.guarded) {
                const room = chest.room;
                const corners = room.cells ? [room.cells[0], room.cells[room.cells.length - 1]] : [[room.x1, room.z1], [room.x2, room.z2]];
                const guards = [];
                for (const point of corners) {
                    const guard = this.spawn(this.intro?(guards.length?'wanderer':'sentinel'):this.depth >= 2 && guards.length ? 'cinder' : 'hunter', point);
                    this.investigate(guard, cell(chest));
                    guards.push(guard);
                    chest.guards.push(guard.id);
                }
                this.pair(...guards);
                // Twin Moons. The first guard covers the lid.
                if(this.intro)guards[0].coffer={x:chest.x,z:chest.z};
                // The far lookout hears the seal for a moment. It still needs
                // sight and a free throw, and can only aim at the opening spot.
                // A sidestep clears both lanes. Chime reflects only the scarab.
                if(this.intro&&this.pastOpening&&!this.fire&&this.clearLine(guards[1],chest)){
                    guards[1].seal=cell(chest);
                    guards[1].listenUntil=this.time+.3;
                    guards[1].called=true;
                }
                chest.state = 'guarded'; return true;
            }
            chest.state = 'open'; this.coins += chest.reward; this.health = Math.min(this.maxHealth, this.health + 10);
            if (this.bellStage===3) {
                this.bronzeToll.echoClock=0;
                if(this.fire?.kind==='Refrain')this.fire=null;
            }
            const drop = RELICS[chest.relic];
            const unlock = drop && !(this.relics & drop.bit);
            if (unlock) {
                if (!this.relics) this.relic = chest.relic;
                this.relics |= drop.bit;
            }
            this.events.push({ type: 'treasure', x:chest.x, z:chest.z, coins: chest.reward, relic: unlock ? chest.relic : null });
            return true;
        }
        hurtPlayer(enemy, damage) {
            if (this.health <= 0 || this.time + 1e-9 < this.hitGraceUntil) return;
            if (this.mirror?.intercept(this,enemy)) return;
            // A fully healed player gets one chance to retreat on endless floors.
            // Report the actual loss so the damage cue agrees with the health bar.
            const amount = Math.min(damage, this.health === this.maxHealth ? this.health - 1 : this.health);
            this.health -= amount;
            const event = { type: 'damage', amount, x: enemy.x, z: enemy.z };
            if (!this.health || this.recordBlows) {
                // The next strike can replace a tell or retire the caster before
                // the HUD sees this event. Keep the move that actually landed.
                const blow = {
                    sourceName:enemy.name || enemy.kind, sourceTier:enemy.tier, sourceKind:enemy.kind,
                    sourceId:enemy.id, tell:enemy.tell, charge:enemy.chargePhase === 'rush'
                };
                if (!this.health) this.lastBlow = blow;
                if (this.recordBlows) event.blow = blow;
            }
            this.hitGraceUntil = this.time + HIT_GRACE;
            this.events.push(event);
        }
        charge(enemy, dt, player, visible, distance) {
            if (enemy.tier !== 'sentinel' || (this.fire?.coffer && this.fire.id===enemy.id)) return false;
            enemy.chargeCooldown = Math.max(0, enemy.chargeCooldown - dt);
            if (enemy.chargePhase === 'idle' && visible && distance > 3 && distance < 12 && enemy.chargeCooldown <= 0) {
                enemy.chargePhase = 'windup'; enemy.chargeClock = 0.75;
                enemy.chargeX = (player.x - enemy.x) / distance; enemy.chargeZ = (player.z - enemy.z) / distance;
                enemy.heading = Math.atan2(-enemy.chargeX, -enemy.chargeZ);
            }
            if (enemy.chargePhase === 'idle') return false;
            enemy.chargeClock -= dt;
            if (enemy.chargePhase === 'windup') {
                if (enemy.chargeClock <= 0) { enemy.chargePhase = 'rush'; enemy.chargeClock = 0.85; }
                return true;
            }
            if (enemy.chargePhase === 'recover') {
                if (enemy.chargeClock <= 0) { enemy.chargePhase = 'idle'; enemy.chargeCooldown = 3; }
                return true;
            }
            const recover = () => { enemy.chargePhase = 'recover'; enemy.chargeClock = 0.85; enemy.attack = 1; };
            const steps = Math.max(1, Math.ceil(dt * 9 / 0.1));
            for (let i = 0; i < steps; i++) {
                const nx = enemy.x + enemy.chargeX * dt * 9 / steps, nz = enemy.z + enemy.chargeZ * dt * 9 / steps;
                if (!this.canStand(nx, nz, enemy.radius)) { recover(); break; }
                enemy.x = nx; enemy.z = nz;
                if (Math.hypot(enemy.x - player.x, enemy.z - player.z) < enemy.radius + 0.5 && this.clearLine(enemy, player)) {
                    this.hurtPlayer(enemy, Math.round(enemy.damage * 1.5));
                    recover(); break;
                }
            }
            if (enemy.chargeClock <= 0) recover();
            return true;
        }
        get seals() { return this.chests.filter(chest => chest.state === 'open').length; }
        get exitLocked() {return this.sealed||!!(this.gate&&!this.gate.open)}
        get sealed() {
            return !this.maze.warehouse && this.depth > 0 && this.seals < 2 && this.enemies.some(e=>e.tier === 'guardian' && e.health > 0);
        }
        // The bell quiets on both routes. A living guardian still patrols
        // after two chest seals open the passage, and can still be fought.
        get bellStage() {
            const e=this.bronzeToll;
            if (!e) return undefined;
            if (e.health<=0) return 2;
            if (this.seals>=2) return 3;
            return e.rang ? 1 : 0;
        }
        // The rank II keeper's regular toll is a close-range attack. Give
        // its first clear sighting a single, fixed echo across the chamber.
        // Reuse the ground warning, cover check and Chime reflection.
        startToll(enemy,player) {
            if (this.bellStage!==0 || this.fire || enemy.tell || enemy.dash || enemy.beat ||
                this.enemies.some(e=>e!==enemy && (e.tell || e.markClock>0 || e.echoClock>0 ||
                    e.bellClock>0 || e.chargePhase==='windup'))) return false;
            enemy.heading=Math.atan2(enemy.x-player.x,enemy.z-player.z);
            enemy.rang=true;
            enemy.echoX=player.x; enemy.echoZ=player.z;
            enemy.echoClock=ECHO_DELAY;
            enemy.attack=Math.max(enemy.attack,ECHO_DELAY+.15);
            return true;
        }
        // After the first third of the fight, the bell sounds around
        // its keeper. A lit band hurts. Staying with the keeper, stepping
        // beyond the rim, cover or a well-timed Chime are all safe.
        refrain(enemy,player,distance) {
            const radius=6.6;
            if (enemy.refrain || this.bellStage!==1 || enemy.health*3>enemy.maxHealth*2 ||
                enemy.stagger>0 || distance>radius || this.fire || enemy.tell || enemy.dash || enemy.beat ||
                this.enemies.some(e=>e!==enemy && (e.tell || e.markClock>0 || e.echoClock>0 ||
                    e.bellClock>0 || e.chargePhase==='windup'))) return false;
            const delay=1.55;
            enemy.heading=Math.atan2(enemy.x-player.x,enemy.z-player.z);
            enemy.refrain=true;
            this.fire={kind:'Refrain',x:enemy.x,z:enemy.z,fromX:enemy.x,fromZ:enemy.z,
                dx:0,dz:1,id:enemy.id,length:0,inner:2.7,radius,delay,damage:enemy.damage,
                initial:true,pulses:1,next:this.time+delay};
            enemy.attack=Math.max(enemy.attack,delay+.25);
            this.events.push({type:'challenge',kind:'Refrain',id:enemy.id});
            return true;
        }
        // A distant guardian answers two successive blows. This final resonance
        // is attached to the ground, and keeps ringing through hit stagger.
        echo(enemy, dt, player) {
            if (enemy.echoClock > 0) {
                enemy.echoClock = Math.max(0,enemy.echoClock-dt);
                if (!enemy.echoClock) {
                    if (Math.hypot(player.x-enemy.echoX,player.z-enemy.echoZ) <= BELL_RADIUS && this.clearLine(enemy,player)) {
                        this.hurtPlayer(enemy,Math.round(enemy.damage*0.67));
                    }
                    if (enemy.sustain && this.clearLine(enemy,player)) {
                        enemy.sustain=false;
                        enemy.aftershock=true;
                        enemy.echoClock=ECHO_DELAY;
                    } else {
                        enemy.aftershock=enemy.sustain=false;
                        enemy.echoReady = this.time + 2.6;
                    }
                }
                return true;
            }
            // The first keeper rings once on sight as the ranger rounds
            // the pump. Let a closer bell strike or a posted guard go first.
            const opening=this.intro && this.maze.drum && !enemy.rang;
            if (!opening && enemy.resonance !== 2) return false;
            const d=Math.hypot(player.x-enemy.x,player.z-enemy.z);
            if (this.time < enemy.echoReady || enemy.bellClock > 0 || d<3.5 ||
                this.enemies.some(e=>e.markClock>0) || !this.clearLine(enemy,player)) return false;
            if (opening) {
                if (d>enemy.notice || this.fire || enemy.stagger>0 ||
                    this.enemies.some(e=>e.tell||e.echoClock>0||e.chargePhase==='windup')) return false;
                enemy.rang=true;
                enemy.heading=Math.atan2(enemy.x-player.x,enemy.z-player.z);
            }
            enemy.echoX=player.x; enemy.echoZ=player.z;
            enemy.echoClock=ECHO_DELAY; enemy.resonance=0;
            return true;
        }
        // Guardians stand their ground for a bell strike. Players can step out
        // of the marked circle, move behind cover, or interrupt with a headshot.
        ringBell(enemy, dt, visible, distance) {
            if (enemy.bellClock <= 0) {
                if (!visible || distance > BELL_RADIUS || enemy.attack > 0) return false;
                enemy.bellClock = BELL_DELAY;
            }
            enemy.bellClock = Math.max(0, enemy.bellClock - dt);
            if (enemy.bellClock === 0) {
                if (visible && distance <= BELL_RADIUS) this.hurtPlayer(enemy, enemy.damage);
                enemy.attack = 1.25;
            }
            return true;
        }
        // A Cinder Moth anchors its spell to the floor once. Interrupting
        // the cast, breaking sight, or leaving the ring all prevent damage.
        markGround(enemy, dt, player, visible, distance) {
            if (!visible) {
                enemy.markClock = 0;
                enemy.markCooldown = Math.max(enemy.markCooldown, 0.65);
                return false;
            }
            if (enemy.markClock > 0) {
                enemy.markClock = Math.max(0, enemy.markClock - dt);
                if (!enemy.markClock) {
                    if (Math.hypot(player.x - enemy.markX, player.z - enemy.markZ) <= MARK_RADIUS) {
                        this.hurtPlayer(enemy, enemy.damage);
                    }
                    enemy.attack = 1.25;
                    enemy.markCooldown = 3.2;
                }
                return true;
            }
            enemy.markCooldown = Math.max(0, enemy.markCooldown - dt);
            if (distance < 4 || distance > 16 || enemy.markCooldown || enemy.attack > 0) return false;
            // Avoid stacking multiple ground markers on a single player.
            if (this.enemies.some(e => e.markClock > 0 || e.echoClock > 0 || e.bellClock > 0)) return false;
            enemy.markX = player.x; enemy.markZ = player.z;
            enemy.markClock = MARK_DELAY;
            return true;
        }
        // Patrols take turns covering an approach while their partner closes.
        // Ordinary volleys persist at the release point after their thrower dies.
        supportFire(enemy,player,distance) {
            if(enemy.pack || this.bronzeToll?.echoClock>0)return false;
            const trial=trials[this.depth];
            if(trial&&enemy.tier==='guardian'&&!enemy.committed&&distance<=19){
                if(this.fire)return false;
                // The alarm carries the location of the first toll. Nearby
                // defenders converge there and must reacquire a moving target.
                const allies=this.enemies.filter(e=>e!==enemy&&e.health>0&&!e.alert&&
                    Math.hypot(e.x-enemy.x,e.z-enemy.z)<24);
                for(const ally of allies.slice(0,3))this.investigate(ally,cell(player));
                enemy.heading=Math.atan2(enemy.x-player.x,enemy.z-player.z);
                enemy.committed=true;
                this.fire={...trial,x:player.x,z:player.z,fromX:enemy.x,fromZ:enemy.z,
                    dx:0,dz:1,id:enemy.id,length:0,damage:enemy.damage,initial:true,next:this.time+trial.delay};
                if(trial.kind==='Kiln'){
                    this.fire.x=enemy.x;this.fire.z=enemy.z;
                }
                enemy.fireReady=this.time+10;
                enemy.attack=trial.delay;
                this.events.push({type:'challenge',kind:trial.kind,id:enemy.id});
                return true;
            }
            // Late guards anchor a flood to one spot. Killing its source or
            // striking it with a Longbow breaks the channel even after release.
            // Cinder fields are released spells and persist after a kill.
            if(this.depth>=6&&!this.fire&&!enemy.stagger&&!(enemy.fireReady>this.time)&&
                !enemy.tell&&!enemy.dash&&enemy.chargePhase==='idle'&&distance<=19){
                const tide=this.depth>=10&&(enemy.tier==='guardian'||enemy.tier==='sentinel'&&enemy.posted);
                if(tide||enemy.caster){
                    this.fire={x:player.x,z:player.z,fromX:enemy.x,fromZ:enemy.z,
                        kind:tide?'Undertow':'Pyre',dx:0,dz:1,id:enemy.id,
                        radius:tide?5.8:4.8,length:0,damage:enemy.damage,
                        delay:1.55,next:this.time+1.55,pulses:4,initial:true};
                    enemy.heading=Math.atan2(enemy.x-player.x,enemy.z-player.z);
                    enemy.fireReady=this.time+8;
                    enemy.markCooldown=4;
                    enemy.attack=1.25;
                    return true;
                }
            }
            // One opening action in place of the immediate lunge. If a
            // different field is already active, leave the ordinary charge.
            const lid=enemy.coffer;
            if(lid)enemy.coffer=null;
            const cover=lid&&distance<12&&Math.hypot(lid.x-player.x,lid.z-player.z)<CELL&&this.clearLine(enemy,lid);
            if(this.intro&&enemy.tier==='sentinel'&&distance<10&&!enemy.crossing&&!cover)return false;
            // The narrow fork on Antler Wood needs mobile hunters off the
            // central lane. They close behind the sentinel's covering fire.
            if (enemy.tier==='hunter' && !enemy.caster && (this.maze.layoutId==='layout-03' ||
                (this.maze.layoutId==='layout-01' && distance<12))) return false;
            // Scouts join covering fire only after watching an opponent
            // hold one patch of ground. Repositioning breaks their setup.
            if (enemy.tier==='wanderer') {
                if(this.intro)return false;
                if (!enemy.watchSpot || Math.hypot(player.x-enemy.watchSpot.x,player.z-enemy.watchSpot.z)>1.2)
                    enemy.watchSpot={x:player.x,z:player.z,since:this.time};
                if (this.time-enemy.watchSpot.since<1.2)return false;
            }
            if (this.fire || (!enemy.posted && !enemy.crossing && !cover) || (enemy.pattern && (this.depth<5 || enemy.dash || enemy.beat)) ||
                enemy.fireReady>this.time || enemy.stagger>0 || (enemy.attack>0&&!cover) || enemy.tell ||
                enemy.chargePhase!=='idle' || distance<4 || distance>22) return false;
            const kind=enemy.caster?'Embers':enemy.tier==='sentinel'?'Fissure':'Volley';
            this.fire={x:player.x,z:player.z,fromX:enemy.x,fromZ:enemy.z,kind,
                dx:(player.x-enemy.x)/distance,dz:(player.z-enemy.z)/distance,
                id:enemy.id,radius:enemy.caster?MARK_RADIUS:1.12,length:enemy.caster?0:7,
                damage:enemy.damage,next:this.time+MARK_DELAY,pulses:enemy.pattern?2:3,initial:true};
            enemy.heading=Math.atan2(enemy.x-player.x,enemy.z-player.z);
            if(cover){
                this.fire.coffer=true;
                this.fire.x=lid.x;this.fire.z=lid.z;
                this.fire.dx=0;this.fire.dz=1;
                enemy.heading=Math.atan2(enemy.x-lid.x,enemy.z-lid.z);
            }
            // A bridge patrol holds the approach. Commit the lane toward
            // the scarab once, leaving the same sidestep and a shorter retreat.
            if(this.intro&&enemy.crossing&&kind==='Fissure'){
                const step=Math.min(CELL,distance/2);
                this.fire.x-=step*this.fire.dx;
                this.fire.z-=step*this.fire.dz;
            }
            // The gallery overlooks the east-west bridge. A posted Sentinel
            // splits the length of the deck, leaving both banks safe to step to.
            if(this.intro&&kind==='Fissure'&&enemy.patrol[0]===34&&
                Math.abs(player.z/CELL-32)<.5&&Math.abs(player.x/CELL-32)<4){
                this.fire.dx=1;this.fire.dz=0;
            }
            enemy.fireReady=this.time+7;
            enemy.attack=1.25;
            enemy.markCooldown=3.2;
            // Let all three strikes on the lid finish before a counter.
            enemy.counterReady=this.time+(cover?3:1.25);
            return true;
        }
        travelSpeed(player){
            return this.fire?.kind==='Briars'&&!this.fire.initial&&this.inFire(player)&&!(player.y>.4)
                ?this.speed*.16:this.speed;
        }
        inFire(player) {
            const f=this.fire;
            if(!f)return false;
            const x=player.x-f.x,z=player.z-f.z;
            if(!f.length)return x*x+z*z<=f.radius*f.radius && (!f.inner||x*x+z*z>=f.inner*f.inner);
            return Math.abs(x*f.dz-z*f.dx)<f.radius && Math.abs(x*f.dx+z*f.dz)<f.length;
        }
        burn(player) {
            const f=this.fire;
            if (this.time<f.next) return;
            const source=f.kind==='Fault'||f.kind==='Kiln'?this.enemies.find(e=>e.id===f.id):f;
            if(source&&this.inFire(player)&&this.clearLine(source,player)&&!(f.kind==='Briars'&&player.y>.4)){
                if(f.kind==='Soulfire')f.attached=true;
                this.hurtPlayer(f,this.relic==='ember'&&f.kind!=='Briars'&&f.kind!=='Fault'?Math.ceil(f.damage/2):f.damage);
            }
            f.initial=false;
            f.next=this.time+.85;
            if (!--f.pulses) this.fire=null;
        }
        investigate(enemy, goal) {
            enemy.search = { goal, until: this.time + 5 };
            enemy.path = []; enemy.think = 0;
        }
        coverPartner(enemy, arrow) {
            const partner = this.warnPartner(enemy, arrow.source);
            if (!partner || partner.pattern || partner.caster || partner.stagger > 0 ||
                partner.chargePhase !== 'idle' || partner.attack > 0 ||
                (partner.tier !== 'hunter' && partner.tier !== 'sentinel')) return;
            // Crossfire uses the same telegraph, cooldown and line-of-sight
            // checks as a direct counter. The first tell gets priority.
            this.answerArrow(partner, arrow, false, false);
        }
        // A witnessed arrow gives away one firing cell to one nearby ally.
        // A routine call still requires the player's own proximity.
        warnPartner(enemy, goal, player) {
            const partner = this.enemies.find(e => e.id === enemy.partner && e.health > 0);
            if (!partner || (player && partner.alert) ||
                Math.hypot(partner.x - enemy.x, partner.z - enemy.z) > 3 * CELL ||
                (player ? Math.hypot(partner.x-player.x,partner.z-player.z) > partner.notice :
                    Math.hypot(partner.x-goal[0]*CELL,partner.z-goal[1]*CELL) > 5 * CELL) ||
                !this.clearLine(enemy, partner)) return;
            if (!partner.alert && !partner.search) this.investigate(partner, goal);
            return partner;
        }
        sense(enemy, dt, player, distance) {
            if (enemy.search && this.time >= enemy.search.until) {
                enemy.search = null; enemy.think = 0; enemy.path = [];
            }
            // Bridge patrols share the posts' alarm. They must see both
            // the passing shot and the shooter before beginning pursuit.
            if (this.pastOpening && this.maze.concept && (enemy.posted || enemy.crossing) && !enemy.alert &&
                distance<=22 && this.arrows.length && this.clearLine(enemy,player) &&
                this.arrows.some(a=>Math.hypot(a.x-enemy.x,a.z-enemy.z)<13 && this.clearLine(enemy,a)))
                this.provoke(enemy,cell(player));
            const engaged = enemy.alert > 0;
            const listening=enemy.listenUntil>this.time&&distance<=13;
            const inRange = listening || (engaged && enemy.provoked) || distance <= enemy.notice + (engaged ? CELL : 0);
            if (!inRange || !this.clearLine(enemy, player)) {
                enemy.alert = inRange ? Math.max(0, enemy.alert - dt) : 0;
                if (engaged && !enemy.alert) {
                    enemy.provoked = false;
                    enemy.lastSeen = null; enemy.think = 0; enemy.path = [];
                }
                if (enemy.tier === 'guardian') enemy.resonance = 0;
                return false;
            }
            enemy.alert = SEARCH_SECONDS;
            enemy.lastSeen = cell(player);
            enemy.search = null;
            if (!engaged) {
                enemy.think = 0; enemy.path = [];
                if(enemy.pack)this.rallyPack(enemy,enemy.lastSeen);
                // A partner can hear a call nearby, never inherit live sight.
                if (enemy.partner&&!(this.intro&&enemy.tier==='wanderer')) this.warnPartner(enemy, enemy.lastSeen, player);
            }
            return true;
        }
        // Commit on seeing the bow come up. The shooter can lead, switch
        // targets or miss. Nothing here knows the trajectory after release.
        evadeDraw(enemy,dt,player,visible,distance) {
            if (enemy.tier==='guardian' || enemy.pattern || enemy.caster || enemy.chargePhase!=='idle' || enemy.tell) return false;
            if (!(enemy.cutUntil>this.time)) {
                if (!visible || !Number.isFinite(this.drawYaw) || enemy.cutReady>this.time || distance<5 || distance>16) return false;
                const dx=(enemy.x-player.x)/distance,dz=(enemy.z-player.z)/distance;
                if (-Math.sin(this.drawYaw)*dx-Math.cos(this.drawYaw)*dz<.95) return false;
                const side=enemy.flank||enemy.laneSide||(enemy.id%2?1:-1);
                enemy.cutX=-dz*side;enemy.cutZ=dx*side;
                enemy.cutStart=this.time+.19+.04*(enemy.id%4);
                enemy.cutUntil=enemy.cutStart+.33;
                enemy.cutReady=this.time+2.1;
            }
            if(this.time<enemy.cutStart)return false;
            const travel=enemy.speed*dt;
            const x=enemy.x+enemy.cutX*travel,z=enemy.z+enemy.cutZ*travel;
            if (!this.canStand(x,z,enemy.radius)) {
                enemy.cutUntil=0;
                return false;
            }
            enemy.x=x; enemy.z=z; enemy.path.length=0; enemy.think=0;
            return true;
        }
        // Break a file into two approaches. Commit to the chosen side for a
        // short run so the archer can lead the shot. No aim or input reads.
        approachLane(enemy,dx,dz,distance,travel) {
            if (distance <= 2.6 || enemy.tier === 'guardian' || enemy.pattern) return false;
            if (!(enemy.laneUntil > this.time)) {
                let side = enemy.flank || 0;
                for (const ally of this.enemies) {
                    if (ally === enemy || ally.health <= 0) continue;
                    const x = ally.x - enemy.x, z = ally.z - enemy.z;
                    const ahead = dx*x + dz*z, across = dx*z - dz*x;
                    if (ahead > 0 && ahead < Math.min(distance, 5) && Math.abs(across) < 1) {
                        side = Math.abs(across) > .1 ? -Math.sign(across) : side || 1;
                        break;
                    }
                }
                if (!side && (enemy.tier === 'hunter' || enemy.search || enemy.health < enemy.maxHealth))
                    side = -enemy.laneSide || (enemy.id%2 ? 1 : -1);
                enemy.laneSide = side;
                enemy.laneUntil = this.time + (side ? .85 + (enemy.id%4)*.12 : .25);
            }
            if (!enemy.laneSide) return false;
            // Open a gap, then drive in hard while a partner draws fire.
            // A continuous wide spiral used to cost half the closing speed.
            const crossing = enemy.laneUntil-this.time>.55;
            const side = enemy.laneSide * Math.min(crossing?.82:.26,(distance-2.6)*.4);
            const forward = Math.sqrt(1-side*side);
            const x = enemy.x + travel*(dx*forward - dz*side);
            const z = enemy.z + travel*(dz*forward + dx*side);
            if (!this.canStand(x,z,enemy.radius)) {
                enemy.laneSide = -enemy.laneSide;
                return false;
            }
            enemy.x=x; enemy.z=z; enemy.path.length=0; enemy.think=0;
            return true;
        }
        rejoinPath(enemy) {
            const [x,z]=cell(enemy), [u,v]=enemy.path[0], grid=this.maze.grid;
            // Sample only local strides, with the actor's normal body radius.
            const clear=(x0,z0,a,b)=>{
                const dx=a*CELL-x0,dz=b*CELL-z0;
                const steps=Math.ceil(Math.hypot(dx,dz)/.08);
                for(let i=1;i<=steps;i++){
                    if(!this.canStand(x0+dx*i/steps,z0+dz*i/steps,enemy.radius))return false;
                }
                return true;
            };
            if(grid[z]?.[x]===0&&(x!==u||z!==v)){
                // The usual tight turn only needs a return to center.
                enemy.path.unshift([x,z]);
            }else{
                // At a curved wall, rounding can point into solid stone.
                // Walk to a reachable neighbor and keep the original goal.
                let anchor, best=Infinity;
                for(let a=x-1;a<=x+1;a++)for(let b=z-1;b<=z+1;b++){
                    if(grid[b]?.[a]!==0 || a===u&&b===v)continue;
                    const d=Math.hypot(a*CELL-enemy.x,b*CELL-enemy.z);
                    if(d<.04||d>=best||!clear(enemy.x,enemy.z,a,b))continue;
                    best=d;
                    anchor=[a,b];
                }
                enemy.path=anchor?Maze.route(grid,anchor,enemy.path.at(-1)):[];
            }
            // A narrow edge can block this body even between two valid
            // centers. Wait and retry instead of pacing out and back.
            const [first,second]=enemy.path;
            if(!first||second&&!clear(first[0]*CELL,first[1]*CELL,second[0],second[1])){
                enemy.path.length=0;
                enemy.think=Math.max(enemy.think,.25);
            }
        }
        update(dt, player) {
            if (this.health <= 0 || this.depth === 0) return;
            this.time += dt; this.cooldown = Math.max(0, this.cooldown - dt);
            this.updateArrows(dt);
            if(this.fire?.attached){this.fire.x=player.x;this.fire.z=player.z}
            if(this.fire?.kind==='Kiln'){
                const owner=this.enemies.find(e=>e.id===this.fire.id&&e.health>0);
                if(!owner)this.fire=null;
                else {this.fire.x=owner.x;this.fire.z=owner.z}
            }
            if(this.fire)this.burn(player);
            for (const door of this.maze.doors || []) {
                if (door.open) continue;
                const x=door.x*CELL, z=door.z*CELL;
                for (const e of this.enemies) {
                    if (!(e.health>0 && e.stagger<=0) || Math.abs(e.x-x)>=2.6 || Math.abs(e.z-z)>=2.6) continue;
                    if (Math.hypot(e.x-x,e.z-z)<2.6) {
                        door.open=true;
                        this.maze.grid.blocked.delete(door.x+','+door.z);
                        break;
                    }
                }
            }
            for (const enemy of this.enemies) {
                if (enemy.health <= 0) continue;
                if(faces[enemy.model]){enemy.strideX=enemy.x;enemy.strideZ=enemy.z}
                enemy.flash = Math.max(0, enemy.flash - dt); enemy.attack = Math.max(0, enemy.attack - dt); enemy.think -= dt;
                if (this.passive || (this.duel && this.duel!==enemy)) {
                    if(enemy.pattern)Patterns.interrupt(enemy);
                    enemy.stagger=Math.max(0,enemy.stagger-dt);
                    enemy.bellClock=enemy.echoClock=enemy.markClock=0;
                    enemy.chargePhase='idle';
                    enemy.alert=0; enemy.provoked=false; enemy.lastSeen=null;
                    continue;
                }
                const distance = Math.hypot(enemy.x - player.x, enemy.z - player.z);
                const visible = this.sense(enemy, dt, player, distance);
                enemy.seesPlayer=visible;
                const patrol=this.pastOpening&&this.maze.concept || this.depth>5&&this.maze.roomGrid&&!this.maze.warehouse;
                if (!visible)enemy.watchSpot=null;
                if(this.intro&&visible&&enemy.tier==='wanderer'&&enemy.id!==1&&!enemy.called){
                    if(!enemy.signal)enemy.signal=this.time+.95;
                    if(this.time>=enemy.signal){
                        enemy.called=true;
                        const ally=this.enemies.find(e=>e.health>0&&e.tier==='sentinel'&&!e.alert&&
                            Math.hypot(e.x-enemy.x,e.z-enemy.z)<16&&this.clearLine(enemy,e));
                        if(ally){
                            this.investigate(ally,cell(player));
                            ally.chargeCooldown=0;
                            this.events.push({type:'rally',id:enemy.id,ally:ally.id});
                        }
                        enemy.signal=0;
                    }
                }else if(!visible)enemy.signal=0;
                if(enemy.habitat&&(enemy.alert||enemy.search||enemy.stagger>0))Ecology.interrupt(enemy.habitat);
                if(this.maze.concept&&this.depth<=3&&!this.maze.warehouse&&Encounters.act(this,enemy,dt,player,visible,distance))continue;
                if (enemy===this.bronzeToll) {
                    if (enemy.echoClock>0) this.echo(enemy,dt,player);
                    else if (this.fire?.kind==='Refrain'){
                        enemy.stagger=Math.max(0,enemy.stagger-dt);
                        continue;
                    } else if (visible && (enemy.rang?this.refrain(enemy,player,distance):this.startToll(enemy,player))) continue;
                }
                if (visible && patrol && this.supportFire(enemy,player,distance)) continue;
                if(enemy.guide&&this.holdShoulder(enemy,player,visible,distance))continue;
                if (visible && this.pastOpening && this.maze.concept) this.openAttack(enemy,player,distance);
                if (!enemy.pattern && enemy.tier === 'guardian' && (visible || enemy.echoClock > 0) && this.echo(enemy, dt, player)) continue;
                if (this.pastOpening && this.answerStep(enemy,player,dt)) continue;
                if (enemy.stagger > 0) {
                    if (enemy.pattern && (enemy.tell || enemy.dash || enemy.beat)) Patterns.interrupt(enemy);
                    enemy.stagger = Math.max(0, enemy.stagger - dt);
                    continue;
                }
                if (enemy.pattern && Patterns.act(this,enemy,dt,player,visible,distance)) continue;
                if (!enemy.pattern && this.charge(enemy, dt, player, visible, distance)) continue;
                if (visible) enemy.heading = Math.atan2(enemy.x - player.x, enemy.z - player.z);
                if (!enemy.pattern && enemy.caster && this.markGround(enemy, dt, player, visible, distance)) continue;
                if (!enemy.pattern && enemy.tier === 'guardian' && this.ringBell(enemy, dt, visible, distance)) continue;
                if (enemy.tier !== 'guardian' && distance < enemy.radius + 0.95 && visible && enemy.attack <= 0) {
                    this.hurtPlayer(enemy, enemy.damage);
                    enemy.attack = 1.25;
                }
                const tactical = this.maze.concept && this.depth <= 5 && (this.depth !== 1 || this.pastOpening);
                if (tactical && this.evadeDraw(enemy,dt,player,visible,distance)) continue;
                // A partner's warning only gives away the shooter's old cell.
                if (tactical && !visible && enemy.search && !enemy.pattern && enemy.tier !== 'guardian') {
                    const [u,v] = enemy.search.goal;
                    const x = u*CELL, z = v*CELL, dx = x-enemy.x, dz = z-enemy.z;
                    const range = Math.hypot(dx,dz);
                    if (range > 3 && this.clearLine(enemy,{x,z}) &&
                        this.approachLane(enemy,dx/range,dz/range,range,enemy.speed*dt)) {
                        enemy.heading = Math.atan2(-dx,-dz);
                        continue;
                    }
                }
                // Travel directly across clear ground before paying for pathfinding.
                // Partners take opposite arcs, closing in for the last few steps.
                if (visible) {
                    if (distance <= enemy.radius + 0.65) continue;
                    const travel = Math.min(distance - enemy.radius - 0.65, enemy.speed * dt);
                    const dx = (player.x - enemy.x) / distance, dz = (player.z - enemy.z) / distance;
                    let nx = enemy.x + dx * travel, nz = enemy.z + dz * travel;
                    if (tactical) {
                        if (this.approachLane(enemy,dx,dz,distance,travel)) continue;
                    } else if ((enemy.tier === 'hunter' || enemy.flank) && distance > 3) {
                        const weave = Math.sin(this.time * 3.9 + enemy.id * 2.4);
                        const drift = travel * Math.min(1, (distance - 3) / 3) * (enemy.flank ? 0.65 * enemy.flank + 0.34 * weave : weave);
                        if (this.canStand(nx - dz * drift, nz + dx * drift, enemy.radius)) {
                            nx -= dz * drift; nz += dx * drift;
                        }
                    }
                    if (this.canStand(nx, nz, enemy.radius)) {
                        enemy.x = nx; enemy.z = nz; enemy.path = []; enemy.think = 0;
                        continue;
                    }
                }
                if(enemy.habitat&&!enemy.alert&&!enemy.search&&Ecology.idle(this,enemy,dt))continue;
                if(enemy.litter&&!enemy.alert&&!enemy.search&&this.regroup(enemy,dt))continue;
                const nearCenter = Math.hypot(enemy.x - Math.round(enemy.x / CELL) * CELL, enemy.z - Math.round(enemy.z / CELL) * CELL) < 0.08;
                if (enemy.think <= 0 && (!enemy.path.length || nearCenter)) {
                    let goal, search;
                    if (enemy.alert > 0 && enemy.lastSeen) goal = enemy.lastSeen;
                    else if (enemy.search) goal = enemy.search.goal;
                    else if (enemy.crossing) {
                        if(Math.hypot(enemy.x-enemy.crossing[0]*CELL,enemy.z-enemy.crossing[1]*CELL)<.2)
                            [enemy.patrol,enemy.crossing]=[enemy.crossing,enemy.patrol];
                        goal=enemy.crossing;
                    }
                    else if (enemy.posted) {
                        // Both shoulders fit within 1.3 m of the den centre.
                        // A pup drawn farther away still walks home.
                        if (Math.hypot(enemy.x - enemy.patrol[0] * CELL, enemy.z - enemy.patrol[1] * CELL) < (enemy.litter ? 1.3 : .2)) {
                            enemy.heading = enemy.postHeading ?? enemy.heading;
                            continue;
                        }
                        goal = enemy.patrol;
                    }
                    else if (enemy.tier === 'guardian') {
                        if (Math.hypot(enemy.x - enemy.patrol[0] * CELL, enemy.z - enemy.patrol[1] * CELL) < 0.2) enemy.returning = true;
                        const post=enemy.post||this.maze.exit;
                        if (Math.hypot(enemy.x - post[0] * CELL, enemy.z - post[1] * CELL) < 0.2) enemy.returning = false;
                        goal = enemy.returning ? post : enemy.patrol;
                    } else {
                        // Keep the same eight nearby choices and reuse their parent links.
                        search = Maze.paths(this.maze.grid, cell(enemy), 9);
                        const i = 1 + Math.floor(this.rng() * (search.queue.length - 1));
                        goal = search.queue[i] || search.queue[0];
                    }
                    enemy.path = Maze.route(this.maze.grid, cell(enemy), goal, search).slice(1);
                    // Pursuit may have ended between the post and its cell edge.
                    if (!enemy.path.length && ((enemy.posted && goal === enemy.patrol) || enemy.crossing && goal === enemy.crossing)) enemy.path.push(goal);
                    enemy.think = enemy.alert > 0 ? 0.25 : 1.5;
                }
                const next = enemy.path[0];
                if (next && distance > enemy.radius + 0.65) {
                    const dx = next[0] * CELL - enemy.x, dz = next[1] * CELL - enemy.z, length = Math.hypot(dx, dz);
                    if (length < 0.04) { enemy.x = next[0] * CELL; enemy.z = next[1] * CELL; enemy.path.shift(); }
                    else {
                        const travel = Math.min(length, enemy.speed * dt), nx = enemy.x + dx / length * travel, nz = enemy.z + dz / length * travel;
                        if(enemy.litter&&!this.roomForPup(enemy,nx,nz))continue;
                        if (this.canStand(nx, nz, enemy.radius)) { enemy.x = nx; enemy.z = nz; }
                        else this.rejoinPath(enemy);
                        enemy.heading = Math.atan2(-dx, -dz);
                    }
                }
            }
            this.enemies = this.enemies.filter(e => e.health > 0);
            if(this.maze.warehouse)return;
            this.spawnClock -= dt;
            if (this.spawnClock <= 0) {
                this.spawnClock = this.spawnInterval;
                if (this.enemies.filter(e => e.tier !== 'guardian').length < this.enemyLimit) {
                    const options = this.spawnCells.filter(([x, z]) => {
                        const p = { x: x * CELL, z: z * CELL }, d = Math.hypot(p.x - player.x, p.z - player.z);
                        return d > 10 && d < 26 && !this.maze.grid.blocked?.has(`${x},${z}`) && !this.clearLine(p, player) && !this.enemies.some(e => Math.hypot(e.x - p.x, e.z - p.z) < 4);
                    });
                    if (options.length) {
                        const tier = this.ambientTier();
                        this.spawn(tier, options[Math.floor(this.rng() * options.length)]);
                    }
                }
            }
        }
        drainEvents() { return this.events.splice(0); }
    }
    return { Run, trials, TIERS, BOWS, RELICS, BELL_RADIUS, BELL_DELAY, ECHO_DELAY, MARK_RADIUS, MARK_DELAY, cylinderHit, enemyHit };
});
