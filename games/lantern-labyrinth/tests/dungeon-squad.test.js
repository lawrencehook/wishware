const test = require('node:test');
const assert = require('node:assert/strict');
const { Run } = require('../combat');
const Floor = require('../campaign-floor');

test('Opening watch pairs leave the tutorial scout and guardian independent', () => {
    for (let depth=1; depth<=4; depth++) {
        const run = new Run(Floor.create('guard', depth), depth);
        const watch = run.enemies.filter(e => e.watch);
        assert.equal(watch.length, depth === 4 ? 0 : 14);
        if (depth === 1) assert.ok(!run.enemies[0].watch);
        for (const e of watch) {
            assert.ok(e.posted && e.tier !== 'guardian');
            const partner = watch.find(p => p.id === e.partner);
            assert.equal(partner.partner, e.id);
            assert.equal(partner.flank, -e.flank);
        }
    }
});

test('Only one nearby witness can cover a pinned ally, with a visible warning', () => {
    for (const blocked of [true,false]) {
        const run = new Run(Floor.create('guard', 2), 2);
        run.maze.grid = Array.from({length:10}, () => Array(10).fill(0));
        run.enemies.length = 0;
        const scout = run.spawn('wanderer',[5,2]);
        const guard = run.spawn('sentinel',[5,4]);
        const other = run.spawn('sentinel',[6,2]);
        run.pair(scout,guard);
        scout.watch = guard.watch = true;
        guard.attack = other.attack = 0;
        if (blocked) run.maze.grid[3][5] = 1;
        run.shoot({x:3.2, y:.7, z:6.4}, {x:1, y:0, z:0});
        for (let i=0; i<15; i++) run.updateArrows(1/30);
        assert.ok(scout.health < scout.maxHealth);
        assert.equal(Boolean(guard.tell?.counter), !blocked);
        assert.equal(guard.alert,0);
        assert.equal(guard.lastSeen,null);
        if (!blocked) assert.deepEqual(guard.search.goal,[1,2]);
        else assert.ok(!guard.search);
        assert.ok(!other.tell && !other.search);
        assert.equal(run.health,run.maxHealth);
    }
});
