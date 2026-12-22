(function (root) {
    'use strict';
    const KEY = 'dungeon-progress-v1';
    // Keep three checkpoint intervals of mutable floor state. Fresh visits to
    // evicted floors roll a new expedition, while the hero keeps every unlock.
    function cacheFloor(floors, depth, state) {
        floors.delete(depth);
        floors.set(depth, state);
        if (floors.size > 15) floors.delete(floors.keys().next().value);
    }
    // A work is encoded as 2 * discovery index + branch. Order matters
    // because a project changes the economy inherited by its successor.
    function heritage(data,depth){
        const safeDepth=Number.isSafeInteger(depth)?Math.max(0,depth):0;
        const count=Math.min(5,safeDepth);
        const valid=(1<<count)-1;
        // Old heroes already paid the cost of clearing previous floors.
        const legacy=(1<<Math.min(5,Math.max(0,safeDepth-1)))-1;
        const found=data===undefined?legacy:
            Number.isInteger(data?.found)&&data.found>=0&&data.found<=31 ? data.found&valid : 0;
        const works=[];
        let built=0;
        if(Array.isArray(data?.works))for(const code of data.works.slice(0,5)){
            if(!Number.isInteger(code)||code<0||code>=10)continue;
            const bit=1<<(code>>1);
            if(!(found&bit)||(built&bit))continue;
            works.push(code);built|=bit;
        }
        const pack=works.length&&['flask','thread'].includes(data?.pack)?data.pack:'';
        // One survey page per floor from 16 to 30. A district requires two
        // different floors in its five-floor district, in addition to the
        // founding works. Reject unearned choices and their free provisions.
        const extra={};
        if(Number.isInteger(data?.pages)&&data.pages>0&&data.pages<32768&&safeDepth>=16){
            const pages=data.pages&((1<<Math.min(15,safeDepth-15))-1);
            if(pages)extra.pages=pages;
            if(works.length===5&&typeof data.council==='string'&&/^[01]{1,3}$/.test(data.council)){
                for(let i=0;i<data.council.length;i++){
                    const bits=(pages>>(i*5))&31;
                    if(!(bits&(bits-1)))break;
                    extra.council=(extra.council||'')+data.council[i];
                }
            }
        }
        if(extra.council&&Number.isInteger(data.roomAt)&&data.roomAt>=1&&data.roomAt<=extra.council.length&&
            (data.room==='family'||data.room===(extra.council[0]==='0'?'oven':'kiln'))){
            extra.room=data.room;
            extra.roomAt=data.roomAt;
        }
        // The dawn ticket and height marks are journal finds on floors 6
        // and 13. Each keepsake is optional and never earns a project credit.
        if(safeDepth>=6 && typeof data?.keepsakes==='string' && /^[-01]{2}$/.test(data.keepsakes)){
            const pair=data.keepsakes[0]+(safeDepth>=13?data.keepsakes[1]:'-');
            if(pair!=='--')extra.keepsakes=pair;
        }
        const total=works.length+(extra.council?.length||0);
        const credit=Number.isInteger(data?.credit)?Math.min(total-(pack?1:0),Math.max(0,data.credit)):0;
        return {found,works,credit,pack,...extra};
    }
    function read(storage) {
        try { return decode(storage.getItem(KEY)); } catch (_) { return decode(null); }
    }
    function decode(raw) {
        try {
            const data = JSON.parse(raw);
            if (!data || data.version !== 1) return { bowLevel: 0, speedLevel: 0, coins: 0 };
            const number = (value, max) => Number.isInteger(value) ? Math.max(0, Math.min(Math.floor(max), value)) : 0;
            const styles = ['balanced', 'quick', 'heavy', 'piercing'];
            const unlocks = ['balanced', ...new Set(Array.isArray(data.bowUnlocks) ? data.bowUnlocks.filter(style => styles.includes(style)) : [])];
            const bow = data.bowStyle ? { bowUnlocks: [...new Set(unlocks)], bowStyle: unlocks.includes(data.bowStyle) ? data.bowStyle : 'balanced' } : {};
            const extra = {};
            if (data.relics !== undefined) {
                const mask = data.relics;
                extra.relics = Number.isInteger(mask) && mask >= 0 && mask < 8 ? mask : 0;
                const bit = typeof data.relic === 'string' && { ember:1, thorn:2, lens:4 }[data.relic];
                extra.relic = (extra.relics & bit) ? data.relic : 'none';
            }
            if (data.talents !== undefined) extra.talents = number(data.talents, 63);
            if (data.requests !== undefined) extra.requests = number(data.requests, Number.MAX_SAFE_INTEGER);
            if (data.archeryXP !== undefined) extra.archeryXP = number(data.archeryXP, Number.MAX_SAFE_INTEGER);
            if (data.multishotLevel !== undefined) extra.multishotLevel = number(data.multishotLevel, 2);
            if (data.vitalityLevel !== undefined) extra.vitalityLevel = number(data.vitalityLevel, Number.MAX_SAFE_INTEGER / 100);
            if (data.highestDepth !== undefined) extra.highestDepth = Math.max(1, number(data.highestDepth, 1000000));
            if(data.heritage!==undefined)extra.heritage=heritage(data.heritage,extra.highestDepth??1);
            return { ...extra, ...bow, bowLevel: number(data.bowLevel, Number.MAX_SAFE_INTEGER / 100), speedLevel: number(data.speedLevel, 3), coins: number(data.coins, Number.MAX_SAFE_INTEGER) };
        } catch (_) { return { bowLevel: 0, speedLevel: 0, coins: 0 }; }
    }
    function encode(hero) {
        return JSON.stringify({ version: 1, heritage: hero.heritage, relics: hero.relics, relic: hero.relic, talents: hero.talents, requests: hero.requests, archeryXP: hero.archeryXP, multishotLevel: hero.multishotLevel, vitalityLevel: hero.vitalityLevel, highestDepth: hero.highestDepth, bowStyle: hero.bowStyle, bowUnlocks: hero.bowUnlocks, bowLevel: hero.bowLevel, speedLevel: hero.speedLevel, coins: hero.coins });
    }
    function write(storage, hero) {
        try { storage.setItem(KEY,encode(hero)); return true; }
        catch (_) { return false; }
    }
    // Hold the exact value used for restoration. A tab opened before another
    // expedition's latest save must not replace that expedition's purchases.
    function session(storage) {
        let snapshot = storage.getItem(KEY);
        return {
            initial: decode(snapshot),
            stale() { return storage.getItem(KEY) !== snapshot; },
            save(hero) {
                const next = encode(hero);
                if (storage.getItem(KEY) !== snapshot) return false;
                storage.setItem(KEY,next);
                snapshot = next;
                return true;
            }
        };
    }
    function visible(map, from, to) {
        const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.16));
        const tx = Math.round(to.x / 3.2), tz = Math.round(to.z / 3.2);
        let lastX, lastZ, height;
        for (let i = 1; i < steps; i++) {
            const t = i / steps, x = Math.round((from.x + (to.x - from.x) * t) / 3.2), z = Math.round((from.z + (to.z - from.z) * t) / 3.2);
            const y = from.y + (to.y - from.y) * t;
            if (x === tx && z === tz) continue;
            if (x !== lastX || z !== lastZ) {
                lastX = x; lastZ = z;
                height = map.grid.blocked?.has(`${x},${z}`) ? 3.25 : map.grid[z]?.[x] !== 0 ?
                    (map.seed === 'town' ? (map.buildings?.find(b => b.cells.some(c => c[0] === x && c[1] === z))?.height ?? 1.1) : 6) : 0;
            }
            if (height > y) return false;
        }
        return true;
    }
    function reveal(map, position, clearLine, view = {}) {
        if (!map.visited) map.visited = new Set();
        if (map.seed === 'town') {
            if (map.visited.size === map.size * map.size) return;
            for (let z = 0; z < map.size; z++) for (let x = 0; x < map.size; x++) map.visited.add(`${x},${z}`);
            return;
        }
        const { yaw = 0, pitch = 0, fov = 68, aspect = 1, height = 1.6, range = 28 } = view;
        const cx = Math.round(position.x / 3.2), cz = Math.round(position.z / 3.2), cells = Math.ceil(range / 3.2);
        const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
        const vertical = Math.tan(fov * Math.PI / 360), horizontal = vertical * aspect;
        const eye = { x: position.x, y: height, z: position.z };
        for (let z = Math.max(0, cz - cells); z <= Math.min(map.size - 1, cz + cells); z++) {
            for (let x = Math.max(0, cx - cells); x <= Math.min(map.size - 1, cx + cells); x++) {
                if (map.visited.has(`${x},${z}`)) continue;
                const dx = x * 3.2 - eye.x, dz = z * 3.2 - eye.z;
                if (Math.hypot(dx, dz) >= range) continue;
                for (const y of map.grid[z][x] || map.grid.blocked?.has(`${x},${z}`) ? [1, 3, 5] : [0.05]) {
                    const dy = y - height, forward = -sy * cp * dx + sp * dy - cy * cp * dz;
                    const right = cy * dx - sy * dz, up = sy * sp * dx + cp * dy + cy * sp * dz;
                    if (forward <= 0 || Math.abs(right) > forward * horizontal || Math.abs(up) > forward * vertical) continue;
                    const point = { x: x * 3.2, y, z: z * 3.2 };
                    if (clearLine(eye, point)) { map.visited.add(`${x},${z}`); break; }
                }
            }
        }
        map.visited.add(`${cx},${cz}`);
    }
    const api = { KEY, read, write, session, heritage, reveal, visible, cacheFloor };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.DungeonProgress = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
