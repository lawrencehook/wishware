const test = require('node:test');
const assert = require('node:assert/strict');
const {openGame,press} = require('./harness');
const Arts = require('../arts');
const {Run} = require('../combat');
const Maze = require('../maze');

function arena() {
    const run = new Run(Maze.dungeon(31,123),1);
    run.enemies.length = 0;
    const [x,z] = run.maze.start;
    return {run, origin:{x:x*3.2,z:z*3.2}};
}

test('Sweep respects heading, cooldown and cover. Chime reaches behind the player',()=>{
    const {run,origin} = arena();
    const [front,back,blocked] = [0,1,2].map(()=>run.spawn('hunter',run.maze.start));
    front.z-=1; back.z+=1; blocked.z-=2;
    run.clearLine = (_,e)=>e!==blocked;
    assert.ok(Arts.perform(run,'sweep',origin,0));
    assert.equal(Arts.perform(run,'sweep',origin,0),false);
    assert.ok(front.health < front.maxHealth);
    assert.equal(back.health,back.maxHealth);
    Arts.tick(run,0.4);
    assert.ok(Arts.perform(run,'pulse',origin,0));
    assert.equal(back.stagger,1.2);
    assert.equal(blocked.health,blocked.maxHealth);
    assert.equal(Arts.perform(run,'pulse',origin,0),false);
});

test('new hero gets one rank, can earn six total and cannot exceed a branch cap',()=>{
    const {run,origin} = arena();
    assert.equal(Arts.points(run),1);
    assert.equal(Arts.learn(run,0),true);
    assert.equal(Arts.learn(run,1),false);
    run.archeryXP = 5000;
    for (const i of [0,0,1,1,1]) assert.ok(Arts.learn(run,i));
    assert.equal(Arts.learn(run,0),false);
    assert.equal(Arts.points(run),0);
    for (let i=1;i<=3;i++) {
        run.cooldown=0;
        run.shoot({...origin,y:1},{x:0,y:0,z:-1});
        Arts.volley(run,i-1);
        assert.equal(run.arrows.at(-1).damage,Math.round(run.damage*(i===3?1.5:1)));
        assert.equal(run.arrows.at(-1).pierce,2);
    }
});

test('ward absorbs a body shot, while the chime breaks it and stuns the keeper',()=>{
    const {run,origin} = arena();
    const foe = run.spawn('wanderer',run.maze.start);
    foe.ward=true; foe.z-=1;
    run.shoot({...origin,y:0.55},{x:0,y:0,z:-1});
    run.updateArrows(0.04);
    assert.equal(foe.health,foe.maxHealth);
    assert.equal(foe.ward,false);
    foe.ward=true;
    Arts.perform(run,'pulse',origin,0);
    assert.equal(foe.ward,false);
    assert.ok(foe.health<foe.maxHealth && foe.stagger>1);
});

test('skills survive a reload, refund in town, and pause cooldowns in the dungeon',()=>{
    const game=openGame({town:true});
    try {
        game.api.start(); press(game,'KeyP');
        const doc=game.window.document;
        assert.equal(game.api.state.phase,'arts');
        doc.querySelector('#paths>div:nth-child(2) button').click();
        const saved=JSON.parse(game.window.localStorage.getItem('dungeon-progress-v1'));
        assert.equal(saved.talents,4);
        const fresh=openGame({town:true,saved});
        try {
            fresh.api.start(); press(fresh,'KeyP');
            assert.equal(Arts.rank(fresh.api.state.combat,1),1);
            fresh.window.document.getElementById('respec').click();
            assert.equal(Arts.points(fresh.api.state.combat),1);
        } finally {fresh.window.close();}
        press(game,'KeyP');
        game.api.openShop('waygate'); game.api.fastTravel(1);
        const run=game.api.state.combat;
        const enemy=run.spawn('wanderer',run.maze.start);
        game.api.setHeading(0);
        press(game,'KeyR'); press(game,'KeyP');
        assert.equal(doc.getElementById('respec').disabled,true);
        const now=game.window.performance.now();
        game.tick(now+5000);
        assert.equal(run.pulseWait,13);
        press(game,'Escape');
        for (let i=1;i<=10;i++) game.tick(now+5000+i*50);
        press(game,'KeyV');
        assert.ok(enemy.health<=0);
        assert.equal(run.archeryXP,35);
        assert.deepEqual(game.errors,[]);
    } finally {game.window.close();}
});

test('Skills compares one next rank per path, keeps all nine reachable and reports live reach after purchase',t=>{
    const game=openGame({town:true,touch:true}),doc=game.window.document;
    t.after(()=>game.window.close());
    const branches=()=>[...doc.querySelectorAll('#paths>div')];
    const choices=()=>branches().map(b=>b.querySelector('.currentRank'));
    const all=doc.getElementById('toggleRanks');
    game.api.start();
    press(game,'KeyP');
    assert.ok(choices().every(b=>b&&!b.disabled));
    assert.deepEqual(choices().map(b=>b.firstChild.textContent),['+ Swift string','+ Wide crescent','+ Resonance']);
    assert.match(branches()[2].querySelector('small').textContent,/4 m stun/);
    assert.equal(all.getAttribute('aria-expanded'),'false');
    all.click();
    assert.ok(doc.getElementById('paths').classList.contains('allRanks'));
    assert.equal(all.getAttribute('aria-expanded'),'true');
    assert.equal(doc.querySelectorAll('#paths button').length,9);
    choices()[2].click();
    assert.ok(choices().every(b=>b.disabled));
    assert.match(branches()[2].querySelector('small').textContent,/6 m stun/);
    assert.match(choices()[2].getAttribute('aria-label'),/Magic · Rank 2 · Stillness/);
    assert.ok(doc.getElementById('paths').classList.contains('allRanks'));
    doc.getElementById('respec').click();
    assert.ok(choices().every(b=>!b.disabled));
    assert.match(branches()[2].querySelector('small').textContent,/4 m stun/);
    doc.getElementById('closeArts').click();
    press(game,'KeyP');
    assert.equal(all.getAttribute('aria-expanded'),'false');
    assert.deepEqual(game.errors,[]);
});
