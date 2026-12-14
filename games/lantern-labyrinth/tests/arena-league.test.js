const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const League = require('../arena-league.js');

test('seeded draws advance every survivor exactly once, including roster ID zero and first-round byes', ()=>{
    for (const n of [2,3,5,8,16,37,64,129,185]) {
        const ids = Array.from({length:n}, (_,i)=>i);
        const draw = League.create(ids, 19);
        assert.deepEqual(draw, League.create(ids, 19));
        assert.equal(draw.rounds[0].filter(m=>m.bye).length, 2**draw.rounds.length-n);
        const alive = new Set(ids);
        assert.throws(()=>League.advance(draw, 999));
        while (draw.current) {
            const {ids:[a,b],bye} = draw.current;
            assert.equal(bye, false);
            assert.ok(alive.has(a) && alive.has(b) && a !== b);
            alive.delete(Math.max(a,b));
            League.advance(draw, Math.min(a,b));
        }
        assert.deepEqual([...alive], [0]);
        assert.equal(draw.champion, 0);
        assert.equal(draw.rounds.flat().filter(m=>!m.bye && m.winner !== null).length, n-1);
        assert.throws(()=>League.advance(draw, 0));
    }
    assert.throws(()=>League.create([0,0]));
    assert.throws(()=>League.create([0,185]));
});

test('all 17,020 pairs appear once, with balanced starting sides and replayable seeds', ()=>{
    for (const n of [4,5,184,185]) {
        const ids = Array.from({length:n}, (_,i)=>i), seen = new Set(), balance = ids.map(()=>0);
        const repeat = League.pairs(ids, 23);
        for (const match of League.pairs(ids, 23)) {
            const [a,b] = match.ids;
            assert.deepEqual(match, repeat.next().value);
            assert.notEqual(a,b);
            balance[a]++;
            balance[b]--;
            seen.add(Math.min(a,b)*n+Math.max(a,b));
        }
        assert.equal(seen.size, n*(n-1)/2);
        assert.ok(balance.every(v=>Math.abs(v) <= 1));
    }
});

test('Elo, attack totals, duration and opposing matrix entries follow actual results', ()=>{
    const board = League.standings([0,184]);
    const fighter = id=>({id, archetype:'flier', damage:32, uses:4, hits:2,
        abilities:{dive:{uses:4,hits:2,damage:32}}});
    board.record({fighters:[fighter(184),fighter(0)], winner:1, time:12, timeout:false});
    const {rows,matrix} = board.snapshot();
    assert.deepEqual(rows.map(row=>row.elo), [1512,1488]);
    assert.deepEqual(rows[0].abilities, fighter(0).abilities);
    assert.equal(matrix[0][184], 1);
    assert.equal(matrix[184][0], -1);
});

test('worker plays the same seeded bouts as the spectator without a DOM', ()=>{
    const Sim = require('../arena-sim.js');
    const ids = [0,29,89,154,184], seed = 812, messages = [];
    let elapsed = 0;
    const context = vm.createContext({
        performance:{now:()=>elapsed+=100},
        postMessage:data=>messages.push(structuredClone(data)),
        importScripts(...files) {
            for (const file of files) {
                const source = fs.readFileSync(path.resolve(__dirname,'..',file), 'utf8');
                vm.runInContext(source,context,{filename:file});
            }
        }
    });
    context.self = context;
    context.importScripts('arena-worker.js');
    context.onmessage({data:{ids,seed}});
    assert.deepEqual(messages.map(m=>m.done), [3,6,9,10]);
    const result = messages.at(-1);
    assert.equal(result.total, 10);
    assert.equal(result.done, result.total);
    assert.ok(result.rows.every(row=>row.wins+row.losses === 4 && Number.isFinite(row.damage+row.uses+row.hits)));
    for (const match of League.pairs(ids,seed)) {
        const state = Sim.create(match.ids,match.seed);
        while (state.winner === null) Sim.step(state);
        const [a,b] = match.ids;
        assert.equal(result.matrix[a][b], state.winner === 0 ? 1 : -1);
    }
});

test('rankings retain the draw, show every opponent and replay the original seed and sides', ()=>{
    const {JSDOM} = require('jsdom');
    const dom = new JSDOM('<article></article>', {runScripts:'outside-only'});
    const w = dom.window, article = w.document.querySelector('article');
    let request, launches = 0, replay;
    w.ArenaLeague = League;
    w.ArenaUI = {name:id=>'Monster '+id, portrait:()=>'<span></span>'};
    w.Worker = class {
        postMessage(data) {
            launches++;
            request = data;
            const board = League.standings(data.ids);
            const fighters = data.ids.map(id=>({id, archetype:'Guardian', damage:10, uses:1, hits:1,
                abilities:{kick:{uses:1,hits:1,damage:10}}}));
            for (const match of League.pairs(data.ids,data.seed))
                board.record({fighters:match.ids.map(id=>fighters[id]), winner:0, time:4});
            this.onmessage({data:board.snapshot()});
        }
        terminate() {}
    };
    try {
        w.eval(fs.readFileSync(path.resolve(__dirname,'../arena-rankings.js'),'utf8'));
        w.ArenaRankings.show(article,(ids,seed)=>{ replay = {ids,seed} });
        assert.equal(article.querySelectorAll('[data-id]').length,185);
        article.querySelector('[data-id="0"]').click();
        assert.equal(article.querySelectorAll('[data-watch]').length,184);
        assert.match(article.textContent,/kick/);
        article.querySelector('[data-watch="184"] span').click();
        assert.deepEqual(replay,Array.from(League.pairs(request.ids,request.seed))
            .find(m=>m.ids.includes(0) && m.ids.includes(184)));
        article.querySelector('[data-tab="2"]').click();
        assert.match(article.textContent,/Rank 5/);
        assert.match(article.textContent,/Guardian/);
        w.ArenaRankings.show(article,()=>{});
        assert.equal(launches,1);
    } finally { w.close() }
});

test('Ranger league includes every third evolution once and preserves exact duel replays',()=>{
    const Sim=require('../arena-sim.js');
    const draw=[...League.rangerPairs(19)];
    assert.equal(draw.length,703);
    assert.equal(new Set(draw.map(m=>m.ids.slice().sort().join(','))).size,703);
    const board=League.standings(League.rangerRoster);
    for(const m of draw){
        assert.equal(m.split,Number(m.ids[0]===Sim.heroId));
        const run=record=>{
            const s=Sim.create(m.ids,m.seed,record,m.split);
            while(s.winner===null)Sim.step(s);
            return s;
        };
        const s=run(false);
        if(m.split){
            assert.equal(m.ids[1]%5,2);
            const replay=run(true);
            assert.equal(replay.winner,s.winner);
            assert.equal(replay.fighters[0].taken,s.fighters[0].taken);
        }
        board.record(s);
    }
    const {rows,done}=board.snapshot();
    assert.equal(done,703);
    assert.equal(rows.length,38);
    assert.ok(rows.every(r=>r.wins+r.losses===37));
    // The Ranger remains a strong control against the rest of the roster.
    // Its place in the standings is earned, so primaries can overtake it.
    const primary=require('../patterns').primaryModels().map(model=>model*5-3);
    const hero=rows.find(r=>r.id===Sim.heroId);
    assert.ok(hero.wins>=27);
    assert.ok(rows.some(r=>primary.includes(r.id)&&r.elo>hero.elo));
    assert.ok(rows.every((r,i)=>!i||rows[i-1].elo>=r.elo));
});
