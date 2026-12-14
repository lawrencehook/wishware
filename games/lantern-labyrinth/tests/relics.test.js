const test=require('node:test');
const assert=require('node:assert/strict');
const {Run,RELICS}=require('../combat');
const Arts=require('../arts');
const Floor=require('../campaign-floor');
const Progress=require('../progress');
const {openGame}=require('./harness');

function fresh(depth=1){
    const run=new Run(Floor.create('relic',depth),depth);
    run.enemies.length=0;
    return run;
}
test('each floor rotates three relics and guarded loot waits for its defenders',()=>{
    for(let depth=1;depth<=5;depth++){
        const run=fresh(depth);
        assert.equal(new Set(run.chests.map(c=>c.relic)).size,3);
        const [a,b,c]=run.chests;
        assert.equal(a.relic,['ember','thorn','lens'][(depth-1)%3]);
        assert.equal(run.equipRelic(a.relic),false);
        assert.ok(run.openChest(a));
        assert.equal(run.relic,a.relic);
        assert.ok(!run.openChest(a));
        assert.ok(run.openChest(b));
        assert.ok(!run.equipRelic(b.relic));
        for(const e of run.enemies)run.hurtEnemy(e,e.health);
        assert.ok(run.openChest(b));
        assert.ok(run.equipRelic(b.relic));
        assert.ok(run.openChest(c));
        assert.equal(run.relics,7);
        assert.equal(run.relic,b.relic);
        assert.ok(run.equipRelic('none'));
        assert.equal(run.relic,'none');
    }
});

test('mantle trades bounties for ground protection, clasp heals only on a landed sweep',()=>{
    const run=fresh();
    run.relics=7;
    run.equipRelic('ember');
    const foe=run.spawn('wanderer',run.maze.start);
    const player={x:foe.x,z:foe.z};
    run.fire={...player,radius:1,damage:20,pulses:1,next:0};
    run.burn(player);
    assert.equal(run.health,90);
    run.hurtEnemy(foe,foe.health);
    assert.equal(run.coins,3);
    const damage=run.damage;
    run.equipRelic('thorn');
    assert.equal(run.damage,Math.round(damage*.8));
    run.health=30;
    run.clearLine=()=>true;
    Arts.perform(run,'sweep',player,0);
    assert.equal(run.health,30);
    Arts.tick(run,10);
    for(let i=0;i<2;i++)run.spawn('sentinel',run.maze.start).z-=1;
    Arts.perform(run,'sweep',player,0);
    assert.equal(run.health,42);
});
test('lens trades Chime damage for longer headshot interruption',()=>{
    function trial(lens){
        const run=fresh();
        run.relics=RELICS.lens.bit;
        if(lens) run.equipRelic('lens');
        const foe=run.spawn('sentinel',run.maze.start);
        run.hurtEnemy(foe,1,true);
        const stagger=foe.stagger,before=foe.health;
        Arts.perform(run,'pulse',foe,0);
        return {stagger,power:before-foe.health};
    }
    const base=trial(false),lens=trial(true);
    assert.equal(lens.stagger,base.stagger+.4);
    assert.equal(lens.power,Math.round(base.power*.8));
});
test('workshop changes persist through saves and travel, locked or corrupt relics never equip',t=>{
    const invalid=Progress.read({getItem:()=>JSON.stringify({version:1,relics:32,relic:'thorn'})});
    assert.equal(invalid.relic,'none');
    assert.equal(invalid.relics,0);
    const game=openGame({town:true,saved:{version:1,relics:3,relic:'lens'}});
    t.after(()=>game.window.close());
    const {api,window}=game;
    api.start();
    assert.equal(api.state.combat.relic,'none');
    api.openShop('bowyer');
    const get=id=>window.document.getElementById(id);
    assert.ok(get('relic-lens').disabled);
    get('relic-thorn').click();
    assert.equal(Progress.read(window.localStorage).relic,'thorn');
    get('closeShop').click();
    api.openShop('waygate');
    api.fastTravel(1);
    assert.equal(api.state.combat.relic,'thorn');
    assert.equal(api.state.combat.relics,3);
    assert.deepEqual(game.errors,[]);
});
