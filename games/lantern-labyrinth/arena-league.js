// Roster IDs stay the same as the warehouse atlas. Fighter indices only live in a bout.
(function(root, factory) {
    if (typeof module !== 'undefined' && module.exports)
        module.exports = factory(require('./maze.js'), require('./patterns.js'));
    else root.ArenaLeague = factory(root.MazeWorld, root.DungeonPatterns);
})(globalThis, function(Maze, patterns) {
    'use strict';
    const size = patterns.families.length * 5;
    function entrants(ids, random, ranger=false) {
        const pool = ids == null ? Array.from({length:size}, (_,i)=>i) : Array.from(ids);
        if (pool.length < 2 || new Set(pool).size !== pool.length ||
            pool.some(id=>!Number.isInteger(id) || id < 0 || id >= size+Number(ranger)))
            throw new RangeError('Choose at least two distinct monsters from the warehouse.');
        for (let i = pool.length-1; i > 0; --i) {
            const j = Math.floor(random()*(i+1));
            [pool[i],pool[j]] = [pool[j],pool[i]];
        }
        return pool;
    }
    function boutSeed(random) {
        return Math.floor(random()*0x100000000);
    }
    function promote(bracket, match) {
        const next = bracket.rounds[match.round+1];
        if (next) next[match.index>>1].ids[match.index%2] = match.winner;
        else bracket.champion = match.winner;
    }
    function create(ids, seed=1) {
        const random = Maze.random(seed), pool = entrants(ids, random);
        const bracket = {seed, rounds:[], current:null, champion:null};
        const depth = Math.ceil(Math.log2(pool.length));
        for (let round = 0; round < depth; round++) {
            bracket.rounds.push(Array.from({length:2**(depth-round-1)}, (_,index)=>({
                round, index, ids:[null,null], seed:boutSeed(random), winner:null, bye:false
            })));
        }
        // Distribute byes across the draw. Every slot in round two has a source.
        const first = bracket.rounds[0], byes = 2**depth - pool.length;
        for (const match of first) {
            match.ids[0] = pool.pop();
            if (Math.floor((match.index+1)*byes/first.length) > Math.floor(match.index*byes/first.length)) {
                match.bye = true;
                match.winner = match.ids[0];
                promote(bracket, match);
            } else match.ids[1] = pool.pop();
        }
        bracket.current = first.find(m=>!m.bye);
        return bracket;
    }
    function advance(bracket, winnerId) {
        const match = bracket.current;
        if (!match || !match.ids.includes(winnerId))
            throw new RangeError('Winner must be in the current bout.');
        match.winner = winnerId;
        promote(bracket, match);
        bracket.current = bracket.rounds[match.round].find(m=>m.winner === null)
            || bracket.rounds[match.round+1]?.[0] || null;
        return bracket;
    }

    // Circle schedule. A full round tests each participant once (one rests if odd).
    // Orient pairs by cyclic distance so each entrant starts each side equally often ±1.
    function* pairs(ids, seed=1, ranger=false) {
        const random = Maze.random(seed), pool = entrants(ids, random, ranger);
        const n = pool.length, cycle = n | 1;
        const slots = pool.map((_,i)=>i);
        if (n%2) slots.push(null);
        for (let round = 0; round < slots.length-1; round++) {
            for (let k = 0; k < slots.length/2; k++) {
                let a = slots[k], b = slots[slots.length-1-k];
                if (a === null || b === null) continue;
                if ((b-a+cycle)%cycle > cycle/2) [a,b] = [b,a];
                yield {ids:[pool[a],pool[b]], seed:boutSeed(random)};
            }
            slots.splice(1, 0, slots.pop());
        }
    }

    // Ranger is the first seat of a split duel. Normal cups stay monster-only.
    const rangerRoster=[size,...patterns.families.map((_,i)=>i*5+2)];
    function* rangerPairs(seed=19){
        for(const match of pairs(rangerRoster,seed,true)){
            if(match.ids[1]===size)match.ids.reverse();
            match.split=Number(match.ids[0]===size);
            yield match;
        }
    }
    function standings(ids) {
        const rows = new Map();
        const length=size+Number(ids.includes(size));
        const matrix = Array.from({length}, ()=>new Int8Array(length));
        for (const id of ids) rows.set(id, {
            id, wins:0, losses:0, timeouts:0, elo:1500, damage:0, seconds:0,
            archetype:'', uses:0, hits:0, abilities:{}
        });
        let done = 0;
        function record(state) {
            const winner = state.fighters[state.winner].id;
            const loser = state.fighters[1-state.winner].id;
            const w = rows.get(winner), l = rows.get(loser);
            const change = 24 / (1 + 10**((w.elo-l.elo)/400));
            w.elo += change;
            l.elo -= change;
            w.wins++;
            l.losses++;
            matrix[winner][loser] = 1;
            matrix[loser][winner] = -1;
            for (const fighter of state.fighters) {
                const row = rows.get(fighter.id);
                row.archetype = fighter.archetype;
                row.damage += fighter.damage;
                row.seconds += state.time;
                row.timeouts += state.timeout ? 1 : 0;
                row.uses += fighter.uses;
                row.hits += fighter.hits;
                for (const key in fighter.abilities) {
                    const source = fighter.abilities[key];
                    const total = row.abilities[key] ??= {uses:0, hits:0, damage:0};
                    total.uses += source.uses;
                    total.hits += source.hits;
                    total.damage += source.damage;
                }
            }
            done++;
        }
        function snapshot() {
            const table = Array.from(rows.values(), row=>{
                const games = row.wins + row.losses || 1;
                return {...row, elo:Math.round(row.elo), seconds:row.seconds/games, damage:row.damage/games};
            });
            table.sort((a,b)=>b.elo-a.elo || b.wins-a.wins || a.id-b.id);
            return {done, total:rows.size*(rows.size-1)/2, rows:table, matrix};
        }
        return {record, snapshot};
    }
    return {create, advance, pairs, standings, size, rangerRoster, rangerPairs};
});
