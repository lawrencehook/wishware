/* Small, deterministic combat simulation; rendering and input live in game.js. */
(function (root, factory) {
    if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./maze.js'),require('./patterns.js'));
    else root.DungeonCombat = factory(root.MazeWorld,root.DungeonPatterns);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Maze, Patterns) {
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
    function enemyHit(from, to, enemy) {
        if(enemy.attackLift){
            from={...from,y:from.y-enemy.attackLift};
            to={...to,y:to.y-enemy.attackLift};
        }
        const body = cylinderHit(from, to, enemy, enemy.height * 0.72);
        const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
        const ox = from.x - enemy.x, oy = from.y - enemy.height * 0.85, oz = from.z - enemy.z;
        const radius = enemy.height * 0.14, a = dx * dx + dy * dy + dz * dz;
        const b = 2 * (ox * dx + oy * dy + oz * dz), c = ox * ox + oy * oy + oz * oz - radius * radius;
        const discriminant = b * b - 4 * a * c;
        let head = null;
        if (c <= 0) head = 0;
        else if (a > 1e-10 && discriminant >= 0) {
            const t = (-b - Math.sqrt(discriminant)) / (2 * a);
            if (t >= 0 && t <= 1) head = t;
        }
        if (head !== null && (body === null || head <= body)) return { t: head, headshot: true };
        return body === null ? null : { t: body, headshot: false };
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
        constructor(maze, depth = 1) {
            this.depth = depth;
            this.archeryXP = 0;
            this.entryRoute = depth > 0 && maze.rooms ? Maze.route(maze.grid, maze.start, maze.exit) : [];
            this.maze = maze; this.rng = Maze.random(maze.seed + '-combat');
            this.bowStyle = 'balanced'; this.bowUnlocks = ['balanced']; this.chests = [];
            this.health = 100; this.coins = 0; this.bowLevel = 0; this.speedLevel = 0; this.vitalityLevel = 0; this.multishotLevel = 0; this.highestDepth = Math.max(1, depth);
            this.health = this.maxHealth;
            this.hitGraceUntil = 0;
            this.enemies = []; this.arrows = []; this.events = []; this.serial = 0; this.cooldown = 0; this.spawnClock = this.spawnInterval; this.time = 0;
            if (depth === 0 || maze.warehouse) { this.cells = []; return; }
            const { queue, distance: distances } = Maze.paths(maze.grid, maze.start);
            this.cells = queue;
            const choices = this.cells.filter(c => !maze.grid.blocked?.has(c.join(',')) && distances.get(c.join(',')) >= 5
                && c.join(',') !== maze.exit.join(',') && !this.protectedCell(c));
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
            for (let i = this.enemies.length; i < this.enemyLimit && choices.length; i++) {
                const pool = i < 3 ? choices.filter(c => distances.get(c.join(',')) <= 12) : choices;
                if (!pool.length) continue;
                const point = pool[Math.floor(this.rng() * pool.length)];
                if (this.enemies.some(e => Math.hypot(e.x - point[0] * CELL, e.z - point[1] * CELL) < 5)) continue;
                this.spawn(i < 3 && this.depth === 1 ? 'wanderer' : this.ambientTier(), point);
            }
            for (const tier of ['wanderer', 'hunter', 'sentinel']) if (!this.enemies.some(e => e.tier === tier)) {
                const point = choices.find(c => !this.enemies.some(e => Math.hypot(e.x - c[0] * CELL, e.z - c[1] * CELL) < 5));
                if (point) this.spawn(tier, point);
            }
            this.spawn('guardian', maze.exit);
            if (maze.roomGrid) this.seedLineages();
            const guardian = this.enemies.find(e => e.tier === 'guardian');
            const road = Maze.route(maze.grid, maze.exit, maze.start);
            guardian.patrol = road[Math.min(maze.roomGrid ? 3 : 12, road.length - 1)];
            for (const room of (maze.rooms || []).filter((r, i) => i > 0 && i % 2 === 0 && (r.cx !== maze.exit[0] || r.cz !== maze.exit[1])).slice(0, 3)) {
                const guarded = this.chests.length === 1;
                this.chests.push({ id: ++this.serial, x: room.cx * CELL, z: room.cz * CELL, room, state: 'closed', guarded, guards: [], reward: (20 + depth * 12) * (guarded ? 1.5 : 1) });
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
            for (const room of this.maze.rooms) {
                const roles = plans[room.kind];
                if (!roles) continue;
                const free = room.cells.filter(([x, z]) => (x !== room.cx || z !== room.cz)
                    && !this.maze.grid.blocked.has(x + ',' + z)
                    && this.enemies.every(e => Math.hypot(x * CELL - e.x, z * CELL - e.z) >= 5));
                let first;
                for (const role of roles) {
                    if (!free.length) break;
                    // Opposite sides of a room keep the two silhouettes distinct.
                    const apart = first && free.filter(([x, z]) =>
                        (x - room.cx) * (first.patrol[0] - room.cx) + (z - room.cz) * (first.patrol[1] - room.cz) < 0);
                    const pool = apart?.length ? apart : free;
                    const point = pool[Math.floor(this.rng() * pool.length)];
                    free.splice(free.indexOf(point), 1);
                    const enemy = this.spawn(role, point);
                    enemy.posted = true;
                    enemy.heading = enemy.postHeading = Math.atan2(point[0] - room.cx, point[1] - room.cz);
                    if (!first && (room.kind === 'hall' || room.kind === 'cistern')) {
                        enemy.ward = true;
                        enemy.name = room.kind === 'hall' ? 'Oathkeeper' : 'Spring keeper';
                    }
                    if (!first) first = enemy;
                    else if (['hall','barracks','mine'].includes(room.kind)) this.pair(first, enemy);
                }
            }
        }
        pair(first, second) {
            first.partner = second.id; second.partner = first.id;
            first.flank = -1; second.flank = 1;
        }
        ambientTier() {
            const roll = this.rng(), level = Math.max(0, this.depth - 1);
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
        damageAtRank(rank) { return Math.round((25 + rank * 12 + this.archeryBonus + (this.highestDepth >= 5 ? 3 : 0)) * BOWS[this.bowStyle].multiplier); }
        get damage() { return this.damageAtRank(this.bowLevel); }
        get speed() { return 4.4 + this.speedLevel * 0.4; }
        cost(kind) {
            if (BOWS[kind]) return this.bowUnlocks.includes(kind) ? 0 : BOWS[kind].price;
            if (kind === 'bow') return 16 * (this.bowLevel + 1);
            if (kind === 'multishot') return this.multishotLevel < 2 ? [64, 160][this.multishotLevel] : null;
            if (kind === 'vitality') return 24 * (this.vitalityLevel + 1);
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
            const enemy = { id: ++this.serial, tier, ...stats, notice: NOTICE[caster ? 'cinder' : tier], maxHealth: stats.health, x: point[0] * CELL, z: point[1] * CELL,
                chargePhase: 'idle', chargeClock: 0, chargeCooldown: 2, chargeX: 0, chargeZ: 0, bellClock: 0, stagger: 0, staggerDuration: 0, alert: 0, lastSeen: null, path: [], think: 0, attack: 0.8, flash: 0, heading: 0, returning: false, patrol: point };
            if (caster) Object.assign(enemy, {
                caster: true, name: 'Cinder Moth', coins: Math.round(stats.coins * 1.5),
                markClock: 0, markCooldown: 0.65, markX: 0, markZ: 0
            });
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
        shoot(origin, direction) {
            if (this.cooldown > 0 || this.health <= 0) return false;
            this.cooldown = BOWS[this.bowStyle].cooldown;
            const count = 1 + this.multishotLevel * 2, factor = [1, 0.65, 0.5][this.multishotLevel];
            for (let i = 0; i < count; i++) {
                const angle = (i - (count - 1) / 2) * Math.PI / 30, c = Math.cos(angle), s = Math.sin(angle);
                const arrow = { id: ++this.serial, x: origin.x, y: origin.y, z: origin.z, source: cell(origin),
                    originX:origin.x, originZ:origin.z,
                    vx: (direction.x * c + direction.z * s) * 32, vy: direction.y * 32,
                    vz: (-direction.x * s + direction.z * c) * 32, life: 2.5,
                    damage: Math.max(1, Math.round(this.damage * factor)), pierce: BOWS[this.bowStyle].pierce, hitIds: new Set() };
                this.arrows.push(arrow);
            }
            this.events.push({ type: 'shot' }); return true;
        }
        hurtEnemy(enemy, damage, headshot = false) {
            if (enemy.health <= 0) return;
            if (!enemy.pattern && enemy.tier === 'guardian' && !enemy.echoClock && !enemy.bellClock) {
                enemy.resonance = Math.min(2,(enemy.resonance || 0)+1);
            }
            if (enemy.tell?.counter && headshot) enemy.tell = null;
            enemy.ward = false;
            enemy.health -= damage; enemy.flash = 0.18;
            // Committed elite attacks keep their tell through body hits. A
            // headshot or long stagger still breaks the entire sequence.
            const poised = enemy.pattern && !headshot && enemy.health > 0 &&
                (enemy.rank >= 3 || enemy.tier === 'guardian') && (enemy.tell || enemy.dash || enemy.beat);
            if (poised) {
                this.events.push({ type:'hit', id:enemy.id, headshot, amount:damage });
                return;
            }
            if (enemy.pattern) Patterns.interrupt(enemy);
            enemy.chargePhase = 'idle'; enemy.chargeCooldown = 2;
            if (enemy.markClock > 0) { enemy.markClock = 0; enemy.markCooldown = 2.4; }
            if (enemy.bellClock > 0 && headshot) {
                enemy.bellClock = 0;
                enemy.attack = 1.25;
            }
            enemy.staggerDuration = { wanderer: 0.42, hunter: 0.34, sentinel: 0.24, guardian: 0.16 }[enemy.tier];
            enemy.stagger = enemy.staggerDuration;
            // An interrupted attack cannot land on the exact frame recovery ends.
            enemy.attack = Math.max(enemy.attack, enemy.stagger + 0.2);
            this.events.push({ type: 'hit', id: enemy.id, headshot, amount: damage });
            if (enemy.health <= 0) {
                if (this.depth === 1 && this.maze.roomGrid && !this.maze.warehouse) this.pastOpening = true;
                const coins = this.highestDepth >= 10 ? Math.floor(enemy.coins * 1.25) : enemy.coins;
                this.coins += coins; this.health = Math.min(this.maxHealth, this.health + 3);
                const before = this.archeryLevel;
                const xp = Math.min(Number.MAX_SAFE_INTEGER - this.archeryXP,
                    Math.round(KILL_XP[enemy.tier] * (1 + 0.3 * Math.max(0, this.depth - 1))));
                this.archeryXP += xp;
                this.events.push({ type: 'kill', coins, tier: enemy.tier, xp });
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
                    const hit = enemyHit(from, to, enemy);
                    if (hit && hit.t < wallTime) hits.push({ enemy, ...hit });
                }
                hits.sort((a, b) => a.t - b.t);
                for (const hit of hits) {
                    // A struck enemy can investigate where the shot came from.
                    // It has no information about where the archer went next.
                    if (!hit.enemy.alert && Math.hypot(hit.enemy.x - arrow.source[0] * CELL, hit.enemy.z - arrow.source[1] * CELL) <= 5 * CELL) {
                        this.investigate(hit.enemy, arrow.source);
                    }
                    const blocked = hit.enemy.ward && !hit.headshot;
                    if (blocked) {
                        hit.enemy.ward = false;
                        hit.enemy.flash = 0.14;
                        this.events.push({ type:'ward', id:hit.enemy.id });
                    } else this.hurtEnemy(hit.enemy, arrow.damage * (hit.headshot ? 2 : 1), hit.headshot);
                    if (this.pastOpening && hit.enemy.health > 0 && !hit.enemy.pattern)
                        this.answerArrow(hit.enemy,arrow,blocked,hit.headshot);
                    arrow.hitIds.add(hit.enemy.id);
                    if (--arrow.pierce <= 0) { arrow.life = 0; break; }
                }
                if (wallTime !== Infinity) arrow.life = 0;
                arrow.x = to.x; arrow.y = to.y; arrow.z = to.z;
            }
            this.arrows = this.arrows.filter(a => a.life > 0);
        }
        // A shot gives away its point of origin, never the player's future
        // position. Leave the first kill, warehouse demos and arena unchanged.
        answerArrow(enemy,arrow,blocked,headshot) {
            const x = arrow.originX, z = arrow.originZ;
            const dx = x-enemy.x, dz = z-enemy.z, d = Math.hypot(dx,dz);
            if (d < 3 || d > 24 || !this.clearLine(enemy,{x,z})) return;
            const repeat = this.time < enemy.arrowUntil;
            enemy.arrowUntil = this.time + 1.5;
            if (enemy.tier === 'hunter' && !headshot) {
                // Break the archer's aim after stagger. The flank is chosen
                // once and ends before the hunter can attack again.
                if (!enemy.evadeReady || this.time >= enemy.evadeReady) {
                    const side = enemy.flank || (enemy.id%2 ? 1 : -1);
                    enemy.sidestep = {x:-side*dz/d,z:side*dx/d,remaining:1.5};
                    enemy.evadeReady = this.time + 3;
                }
                return;
            }
            if (enemy.echoClock>0 || enemy.bellClock>0 || enemy.tell || enemy.counterReady>this.time ||
                this.enemies.some(e=>e.echoClock>0 || e.markClock>0 || e.tell || e.chargePhase==='windup')) return;
            if (enemy.tier === 'guardian' && repeat && !(enemy.echoReady > this.time)) {
                enemy.echoX=x; enemy.echoZ=z; enemy.echoClock=ECHO_DELAY; enemy.resonance=0;
            } else if (d<15 && !headshot && (blocked || (enemy.tier==='sentinel' && repeat))) {
                // The gold shield returns a blocked arrow. Sentinels need
                // two body hits. Both wind up along a fixed, sidesteppable lane.
                const duration=blocked?.7:.92;
                enemy.tell={counter:true,word:'dart',label:blocked?'Ward rebound':'Bolt return',
                    fromX:enemy.x,fromZ:enemy.z,x:x+dx/d,z:z+dz/d,lane:true,
                    radius:.86,low:false,duration,remaining:duration};
                enemy.heading=Math.atan2(-dx,-dz);
                enemy.counterReady=this.time+3;
            }
        }
        answerStep(enemy,player,dt) {
            const t=enemy.tell;
            if (t?.counter) {
                if (enemy.staggerDuration >= 1) { enemy.tell=null; return false; }
                t.remaining=Math.max(0,t.remaining-dt);
                if (!t.remaining) {
                    if (Patterns.inside(t,player) && this.clearLine(enemy,player))
                        this.hurtPlayer(enemy,Math.round(enemy.damage*.75));
                    enemy.tell=null;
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
        openChest(chest) {
            if (!this.chests.includes(chest) || this.health <= 0 || chest.state === 'open') return false;
            if (chest.state === 'guarded' && chest.guards.some(id => this.enemies.some(e => e.id === id && e.health > 0))) return false;
            if (chest.state === 'closed' && chest.guarded) {
                const room = chest.room;
                const corners = room.cells ? [room.cells[0], room.cells[room.cells.length - 1]] : [[room.x1, room.z1], [room.x2, room.z2]];
                const guards = [];
                for (const point of corners) {
                    const guard = this.spawn(this.depth >= 2 && guards.length ? 'cinder' : 'hunter', point);
                    this.investigate(guard, cell(chest));
                    guards.push(guard);
                    chest.guards.push(guard.id);
                }
                this.pair(...guards);
                chest.state = 'guarded'; return true;
            }
            chest.state = 'open'; this.coins += chest.reward; this.health = Math.min(this.maxHealth, this.health + 10);
            this.events.push({ type: 'treasure', coins: chest.reward }); return true;
        }
        hurtPlayer(enemy, damage) {
            if (this.health <= 0 || this.time + 1e-9 < this.hitGraceUntil) return;
            // A fully healed player gets one chance to retreat on endless floors.
            // Report the actual loss so the damage cue agrees with the health bar.
            const amount = Math.min(damage, this.health === this.maxHealth ? this.health - 1 : this.health);
            this.health -= amount;
            this.hitGraceUntil = this.time + HIT_GRACE;
            this.events.push({ type: 'damage', amount, x: enemy.x, z: enemy.z });
        }
        charge(enemy, dt, player, visible, distance) {
            if (enemy.tier !== 'sentinel') return false;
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
        get sealed() {
            return !this.maze.warehouse && this.depth > 0 && this.seals < 2 && this.enemies.some(e=>e.tier === 'guardian' && e.health > 0);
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
                    enemy.echoReady = this.time + 2.6;
                }
                return true;
            }
            if (enemy.resonance !== 2 || this.time < enemy.echoReady || enemy.bellClock > 0 ||
                Math.hypot(player.x-enemy.x,player.z-enemy.z) < 3.5 ||
                this.enemies.some(e=>e.markClock>0) || !this.clearLine(enemy,player)) return false;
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
        investigate(enemy, goal) {
            enemy.search = { goal, until: this.time + 5 };
            enemy.path = []; enemy.think = 0;
        }
        sense(enemy, dt, player, distance) {
            if (enemy.search && this.time >= enemy.search.until) {
                enemy.search = null; enemy.think = 0; enemy.path = [];
            }
            const engaged = enemy.alert > 0;
            const inRange = distance <= enemy.notice + (engaged ? CELL : 0);
            if (!inRange || !this.clearLine(enemy, player)) {
                enemy.alert = inRange ? Math.max(0, enemy.alert - dt) : 0;
                if (engaged && !enemy.alert) {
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
                // A partner can hear a call nearby, never inherit live sight.
                if (enemy.partner) {
                    const partner = this.enemies.find(e => e.id === enemy.partner && e.health > 0);
                    if (partner && !partner.alert &&
                        Math.hypot(partner.x - player.x, partner.z - player.z) <= partner.notice &&
                        Math.hypot(partner.x - enemy.x, partner.z - enemy.z) <= 3 * CELL &&
                        this.clearLine(enemy, partner)) this.investigate(partner, enemy.lastSeen);
                }
            }
            return true;
        }
        update(dt, player) {
            if (this.health <= 0 || this.depth === 0) return;
            this.time += dt; this.cooldown = Math.max(0, this.cooldown - dt);
            this.updateArrows(dt);
            for (const door of this.maze.doors || []) if (!door.open && this.enemies.some(e => e.health > 0 && e.stagger <= 0 && Math.hypot(e.x - door.x * CELL, e.z - door.z * CELL) < 2.6)) {
                door.open = true; this.maze.grid.blocked.delete(`${door.x},${door.z}`);
            }
            for (const enemy of this.enemies) {
                if (enemy.health <= 0) continue;
                enemy.flash = Math.max(0, enemy.flash - dt); enemy.attack = Math.max(0, enemy.attack - dt); enemy.think -= dt;
                if (this.passive || (this.duel && this.duel!==enemy)) {
                    if(enemy.pattern)Patterns.interrupt(enemy);
                    enemy.stagger=Math.max(0,enemy.stagger-dt);
                    enemy.bellClock=enemy.echoClock=enemy.markClock=0;
                    enemy.chargePhase='idle';
                    enemy.alert=0;
                    continue;
                }
                const distance = Math.hypot(enemy.x - player.x, enemy.z - player.z);
                const visible = this.sense(enemy, dt, player, distance);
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
                // Travel directly across clear ground before paying for pathfinding.
                // Partners take opposite arcs, closing in for the last few steps.
                if (visible) {
                    if (distance <= enemy.radius + 0.65) continue;
                    const travel = Math.min(distance - enemy.radius - 0.65, enemy.speed * dt);
                    const dx = (player.x - enemy.x) / distance, dz = (player.z - enemy.z) / distance;
                    let nx = enemy.x + dx * travel, nz = enemy.z + dz * travel;
                    if ((enemy.tier === 'hunter' || enemy.flank) && distance > 3) {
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
                const nearCenter = Math.hypot(enemy.x - Math.round(enemy.x / CELL) * CELL, enemy.z - Math.round(enemy.z / CELL) * CELL) < 0.08;
                if (enemy.think <= 0 && (!enemy.path.length || nearCenter)) {
                    let goal, search;
                    if (enemy.alert > 0 && enemy.lastSeen) goal = enemy.lastSeen;
                    else if (enemy.search) goal = enemy.search.goal;
                    else if (enemy.posted) {
                        if (Math.hypot(enemy.x - enemy.patrol[0] * CELL, enemy.z - enemy.patrol[1] * CELL) < 0.2) {
                            enemy.heading = enemy.postHeading ?? enemy.heading;
                            continue;
                        }
                        goal = enemy.patrol;
                    }
                    else if (enemy.tier === 'guardian') {
                        if (Math.hypot(enemy.x - enemy.patrol[0] * CELL, enemy.z - enemy.patrol[1] * CELL) < 0.2) enemy.returning = true;
                        if (Math.hypot(enemy.x - this.maze.exit[0] * CELL, enemy.z - this.maze.exit[1] * CELL) < 0.2) enemy.returning = false;
                        goal = enemy.returning ? this.maze.exit : enemy.patrol;
                    } else {
                        // Keep the same eight nearby choices and reuse their parent links.
                        search = Maze.paths(this.maze.grid, cell(enemy), 9);
                        const i = 1 + Math.floor(this.rng() * (search.queue.length - 1));
                        goal = search.queue[i] || search.queue[0];
                    }
                    enemy.path = Maze.route(this.maze.grid, cell(enemy), goal, search).slice(1);
                    // Pursuit may have ended between the post and its cell edge.
                    if (!enemy.path.length && enemy.posted && goal === enemy.patrol) enemy.path.push(goal);
                    enemy.think = enemy.alert > 0 ? 0.25 : 1.5;
                }
                const next = enemy.path[0];
                if (next && distance > enemy.radius + 0.65) {
                    const dx = next[0] * CELL - enemy.x, dz = next[1] * CELL - enemy.z, length = Math.hypot(dx, dz);
                    if (length < 0.04) { enemy.x = next[0] * CELL; enemy.z = next[1] * CELL; enemy.path.shift(); }
                    else {
                        const travel = Math.min(length, enemy.speed * dt), nx = enemy.x + dx / length * travel, nz = enemy.z + dz / length * travel;
                        if (this.canStand(nx, nz, enemy.radius)) { enemy.x = nx; enemy.z = nz; }
                        else enemy.path.unshift(cell(enemy));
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
                    const options = this.cells.filter(([x, z]) => {
                        const p = { x: x * CELL, z: z * CELL }, d = Math.hypot(p.x - player.x, p.z - player.z);
                        return d > 10 && d < 26 && !this.protectedCell([x, z]) && !this.maze.grid.blocked?.has(`${x},${z}`) && !this.clearLine(p, player) && !this.enemies.some(e => Math.hypot(e.x - p.x, e.z - p.z) < 4);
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
    return { Run, TIERS, BOWS, BELL_RADIUS, BELL_DELAY, ECHO_DELAY, MARK_RADIUS, MARK_DELAY, cylinderHit, enemyHit };
});
