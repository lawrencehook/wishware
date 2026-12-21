const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {JSDOM}=require('jsdom');
const {openGame}=require('./harness');
const Pilot=require('../dungeon-pilot');
const Floor=require('../campaign-floor');
const Combat=require('../combat');
const Arts=require('../arts');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
const host={DungeonCombat:Combat};
vm.runInNewContext(read('jump-kit.js'),{window:host});
const Kit=host.JumpKit;
const lessons={lookout:1,fissure:1,guardian:1,embers:2};
const link=id=>'./?opening='+lessons[id]+'&moment='+id+'#playtest';

test('both practice strips link directly to the same four temporary starts',()=>{
    for(const file of ['tells.html','jumps.html']){
        const {window:w}=new JSDOM(read(file));
        const links=Array.from(w.document.querySelectorAll('#practice a[href*="moment="]'),a=>a.getAttribute('href'));
        assert.deepEqual(links,Object.keys(lessons).map(link));
        w.close();
    }
});

test('practice views are legal and leave every actor, timer and hero unchanged on 100 opening seeds',()=>{
    for(const [moment,depth] of Object.entries(lessons)){
        for(let i=0;i<100;i++){
            const run=new Combat.Run(Floor.create(Pilot.seed(depth,i),depth),depth);
            const original=JSON.stringify(run.enemies);
            const view=Kit.warning(run,moment);
            assert.ok(view&&[view.x,view.z,view.angle,view.pitch].every(Number.isFinite),moment+' '+i);
            assert.ok(run.canStand(view.x,view.z,.32));
            assert.ok(run.enemies.every(e=>Math.hypot(view.x-e.x,view.z-e.z)>e.radius+.32));
            assert.equal(JSON.stringify(run.enemies),original);
            assert.equal(run.health,run.maxHealth);
            assert.equal(run.time,0);
            assert.equal(run.pastOpening,depth===2);
            assert.equal(Kit.warning(run,'constructor'),undefined);
            assert.equal(Kit.warning(run,depth===1?'embers':'lookout'),undefined);
        }
    }
});

test('the gallery requires a real defeat and a second arrow before Fissure and Chime',t=>{
    const saved={coins:431,highestDepth:18};
    const game=openGame({town:true,query:link('fissure').slice(2),saved,motion:true});
    t.after(()=>game.window.close());
    const {api}=game,{combat:run}=api.state;
    const lookout=run.enemies.find(e=>e.patrol[0]===34&&e.tier==='wanderer');
    assert.match(game.window.document.getElementById('revelation').textContent,/Fire again/);
    assert.ok(!run.fire&&!run.pastOpening&&lookout.health>0);
    api.start();
    for(let i=0;i<52;i++){
        if(i===7||i===31)assert.ok(api.shoot());
        run.update(1/30,api.position);
        api.animateBow(1/30);
        if(i===30)assert.ok(!run.fire&&run.pastOpening&&lookout.health<=0);
    }
    assert.equal(run.fire.kind,'Fissure');
    assert.ok(run.inFire(api.position)&&run.fire.next-run.time>.5);
    assert.equal(run.health,run.maxHealth);
    assert.ok(Arts.perform(run,'pulse',api.position,0));
    assert.ok(!run.fire);
    assert.equal(game.window.localStorage.getItem('dungeon-progress-v1'),JSON.stringify(saved));
    assert.deepEqual(game.errors,[]);
});

test('unknown moments, a missing guardian and an AI pilot retain normal campaign entrances',()=>{
    for(const query of ['?opening=1&moment=guardian&boss=off#playtest','?opening=1&moment=embers#playtest',
        '?opening=1&moment=lookout&pilot=ranger#playtest','?opening=1&moment=bogus#playtest']){
        const game=openGame({town:true,query});
        try{
            const {api}=game,{maze}=api.state;
            assert.equal(api.position.x,maze.start[0]*3.2);
            assert.equal(api.position.z,maze.start[1]*3.2);
            assert.deepEqual(game.errors,[]);
        }finally{game.window.close()}
    }
});

