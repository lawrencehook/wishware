const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Entry=require('../campaign-entry');
const Campaign=require('../campaign-pilot');
const Pilot=require('../dungeon-pilot');
const Combat=require('../combat');
const Floor=require('../campaign-floor');
const Deep=require('../deep-routes');

function until(sim,ready){
    for(let frame=0;frame<5000&&!sim.done&&!ready();frame++)sim.step();
    assert.ok(ready(),JSON.stringify(sim.summary()));
}
function fresh(seed,depth){
    return new Combat.Run(Deep.create(seed,depth)||Floor.create(seed,depth),depth);
}
function roundTrip(s){
    assert.ok(s);
    const href=Entry.url(s);
    assert.match(href,/^\.\/\?field=[.0-9]+#playtest$/);
    const replay=Entry.parse(new URL(href,'https://game.invalid/').searchParams);
    assert.deepEqual(replay,s);
    const run=fresh(replay.mapSeed,replay.depth);
    assert.equal(Entry.apply(run,replay),true);
    assert.notEqual(run.bowUnlocks,replay.bowUnlocks);
    assert.deepEqual(Entry.capture({run,depth:s.depth,seed:s.seed,totals:{deaths:s.retry}}),s);
    return run;
}

test('a checkpoint expedition transfers its hero across shopping, a cached floor and a reroll',()=>{
    const sim=Campaign.create({seed:21,goal:5,rule:'checkpoint'});
    assert.equal(Entry.capture(sim),null);
    until(sim,()=>sim.depth===1);
    const start=Entry.capture(sim),first=sim.run;
    assert.equal(start.mapSeed,'archer-21');
    assert.equal(start.health,100);
    assert.ok(Object.isFrozen(start)&&Object.isFrozen(start.bowUnlocks));
    assert.notEqual(first.bowUnlocks,start.bowUnlocks);
    until(sim,()=>sim.depth===2);
    roundTrip(Entry.capture(sim));
    until(sim,()=>sim.phase==='village');
    assert.equal(Entry.capture(sim),null);
    until(sim,()=>sim.depth===1);
    assert.equal(first,sim.run);
    const equipped=Entry.capture(sim);
    assert.equal(equipped.highestDepth,2);
    assert.ok(equipped.bowLevel>0&&equipped.archeryXP>0);
    const played=roundTrip(equipped);
    assert.equal(played.damage,first.damage);
    assert.equal(played.time,0);
    assert.ok(played.chests.every(c=>c.state!=='open'));
    assert.ok(first.chests.some(c=>c.state==='open'));
    first.health=0;
    until(sim,()=>sim.phase==='village');
    until(sim,()=>sim.depth===1);
    const next=Entry.capture(sim);
    assert.equal(next.mapSeed,'archer-21-retry-1');
    assert.equal(next.retry,1);
    roundTrip(next);
    assert.equal(start.archeryXP,0);
    assert.equal(start.health,100);
});

test('100 seed and retry combinations preserve floor geometry, actor placement and first movements',()=>{
    const bows=['balanced','piercing','heavy','quick'];
    for(let seed=0;seed<100;seed++){
        const depth=seed%30+1,retry=[0,1,2,35][seed%4];
        const key=Pilot.seed(depth,seed)+(retry?'-retry-'+retry:'');
        const a=fresh(key,depth);
        Object.assign(a,{highestDepth:depth===10?13:depth,bowUnlocks:[...bows],
            bowStyle:bows[seed%4],archeryXP:34098,talents:27,requests:9,
            relic:['none','ember','thorn','lens'][seed%4],relics:7,coins:seed*87,
            bowLevel:seed%42,vitalityLevel:seed%41,speedLevel:seed%4,
            multishotLevel:seed%3,singleShot:seed%3>0&&seed%2===0});
        a.health=a.maxHealth-seed%50;
        const b=roundTrip(Entry.capture({depth,seed,totals:{deaths:retry},run:a}));
        const state=r=>[r.maze.start,r.maze.exit,r.maze.layout,r.maze.doors,
            r.maze.grid.map(row=>row.join('')),r.entryRoute,r.damage,r.archeryLevel,
            r.speed,r.maxHealth,r.health,r.arrows,r.chests.map(c=>[c.x,c.z,c.state,c.relic]),
            r.enemies.map(e=>[e.id,e.tier,e.health,e.x,e.z,e.attack])];
        assert.deepEqual(state(a),state(b));
        function advance(run){
            const pilot=Pilot.create(run,'ranger');
            const player={x:run.maze.start[0]*3.2,z:run.maze.start[1]*3.2,y:0};
            const actions=[];
            for(let i=0;i<15;i++){
                const t=pilot.tick(player,1/30);
                actions.push([t.action,t.yaw,t.pitch,t.target?.id,t.shot,t.art]);
            }
            return [player,actions,state(run),run.drainEvents(),run.rng()];
        }
        assert.deepEqual(advance(a),advance(b),'seed '+seed);
    }
});

test('only a single bounded canonical field link is accepted',()=>{
    const sim=Campaign.create({seed:0,goal:2});
    until(sim,()=>sim.depth===1);
    const s=Entry.capture(sim);
    assert.equal(s.mapSeed,'rowan-1');
    const raw=new URL(Entry.url(s),'https://game.invalid/').searchParams.get('field');
    const params=field=>new URLSearchParams({field});
    for(const [index,value] of [[0,2],[1,0],[1,31],[2,100],[3,36],[4,0],[4,5],[5,0],[5,101],
        [6,256],[7,2],[8,'011'],[8,'04'],[8,'20'],[9,4],[10,256],[11,3],[12,1],[12,2],
        [13,16777216],[14,2],[14,63],[15,1],[15,4],[16,8],[17,16777216],[18,999],
        [2,''],[3,''],[2,'00'],[5,'1e2'],[9,'-1'],[8,'__proto__']]){
        const parts=raw.split('.');
        parts[index]=value;
        assert.equal(Entry.parse(params(parts.join('.'))),null,'field '+index+' = '+value);
    }
    for(const field of ['',JSON.stringify(s),'1'.repeat(5000),raw+'.0',raw.slice(2),raw+'\n'])
        assert.equal(Entry.parse(params(field)),null);
    for(const query of ['','field='+raw+'&field='+raw,'field='+raw+'&kit=1','save='+raw])
        assert.equal(Entry.parse(new URLSearchParams(query)),null);
    for(const bad of [null,{},{...s,seed:null},{...s,retry:undefined},{...s,health:NaN},
        {...s,coins:-1},{...s,mapSeed:'stray'},{...s,bowUnlocks:['balanced',,]},
        {...s,constructor:{}},{...s,['__proto__']:{}},{...s,arrows:[]}]){
        assert.equal(Entry.url(bad),null);
        assert.equal(Entry.apply(sim.run,bad),false);
        assert.deepEqual(Entry.capture(sim),s);
    }
    for(const bad of [{...sim,seed:undefined},{...sim,totals:{}},{...sim,depth:2},{...sim,run:{}}])
        assert.equal(Entry.capture(bad),null);
    const wrong=fresh('archer-4',1);
    assert.equal(Entry.apply(wrong,s),false);
    wrong.maze.seed=s.mapSeed;
    wrong.maze.warehouse=true;
    assert.equal(Entry.apply(wrong,s),false);
    assert.equal(Entry.capture({...sim,run:wrong}),null);
});

test('browser API operates without opening storage',()=>{
    const page={DungeonCombat:Combat,DungeonPilot:Pilot,Arts:require('../arts'),Requests:require('../requests')};
    Object.defineProperty(page,'localStorage',{get(){assert.fail('unexpected save access')}});
    vm.runInNewContext(fs.readFileSync(require.resolve('../campaign-entry'),'utf8'),page);
    const api=page.CampaignEntry,sim=Campaign.create({seed:11,goal:2});
    until(sim,()=>sim.depth===1);
    const url=new URL(api.url(api.capture(sim)),'https://game.invalid/');
    const s=api.parse(url.searchParams);
    assert.equal(s.mapSeed,'archer-11');
    assert.equal(api.apply(fresh(s.mapSeed,s.depth),s),true);
});
