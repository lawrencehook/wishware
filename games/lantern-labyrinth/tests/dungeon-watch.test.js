const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');
const {runPair}=require('../dungeon-trials-worker');
const Floor=require('../campaign-floor');
const Maze=require('../maze');
for(const [mode,noBoss] of [['spam',false],['ranger',false],['spam',true],['ranger',true]])test('Live dungeon matches worker for '+mode+(noBoss?' without guardian':''),t=>{
    const game=openGame({town:true,query:'?opening=1&pilot='+mode+'&trial=0'+(noBoss?'&boss=off':'')+'#playtest'});
    t.after(()=>game.dom.window.close());
    const expected=runPair(1,0,noBoss)[mode],doc=game.window.document;
    assert.equal(game.api.state.combat.enemies.some(e=>e.tier==='guardian'),!noBoss);
    doc.getElementById('pilotRate').value='8';
    let now=game.window.performance.now();
    for(let i=0;i<500&&game.api.state.phase==='playing';i++)game.tick(now+=50);
    const {phase,combat}=game.api.state;
    assert.equal(phase,'finished');
    assert.equal(combat.health,expected.health);
    assert.equal(combat.time,expected.seconds);
    assert.ok(doc.getElementById('pilotStats').textContent.includes(expected.kills+' kills · '+expected.shots+' shots · '+expected.damage+' damage taken'));
    assert.deepEqual(game.errors,[]);
});
test('All drawn floors connect arrival, encounter sites and descent with clearance',()=>{
    for(let depth=1;depth<=5;depth++){
        const {grid,start,rooms}=Floor.create('check',depth);
        assert.ok(grid.contours.length);
        grid.blocked.clear();
        const reach=Maze.paths(grid,start);
        for(const {cx,cz} of rooms){
            assert.ok(reach.distance.has(cx+','+cz));
            const route=Maze.route(grid,start,[cx,cz],reach);
            for(let i=1;i<route.length;i++){
                const [x,z]=route[i-1],[u,v]=route[i];
                for(let j=0;j<=4;j++)assert.ok(Maze.canStand(grid,x+(u-x)*j/4,z+(v-z)*j/4,1,.245));
            }
        }
    }
});

for(const [mode,target,noBoss,seed] of [['spam','nearest',true,0],['ranger','guarded',false,0],['spam','nearest',false,145]]) {
    test('two chest spectator matches legal F result for '+mode+' via '+target+' '+seed,t=>{
        const expected=require('../design/detour-report').run(mode,seed,{target,noBoss});
        const suffix=noBoss?'&boss=off':'';
        const g=openGame({town:true,query:'?opening=1&mission=detour&pilot='+mode+'&target='+target+'&trial='+seed+suffix+'#playtest'});
        t.after(()=>g.window.close());
        const d=g.window.document;
        d.getElementById('pilotRate').value='8';
        let now=g.window.performance.now();
        for(let i=0;i<320&&g.api.state.phase==='playing';i++)g.tick(now+=50);
        const {phase,combat}=g.api.state;
        assert.equal(phase,'finished');
        assert.ok(Math.abs(combat.time-expected.seconds)<.006);
        assert.equal(combat.health,expected.hp);
        assert.equal(combat.coins,expected.coins);
        assert.equal(combat.seals,expected.pickups.length);
        assert.equal(combat.archeryXP,expected.xp);
        assert.ok(d.getElementById('pilotStats').textContent.endsWith(expected.damage+' damage taken'));
        assert.ok(d.getElementById('pilotTrials').href.endsWith(noBoss?'?boss=off#detours':seed>=100?'?bank=check#detours':'.html#detours'));
        assert.ok(d.getElementById('pilotHome').hidden);
        assert.equal(g.window.localStorage.getItem('dungeon-progress-v1'),null);
        assert.deepEqual(g.errors,[]);
    });
}
