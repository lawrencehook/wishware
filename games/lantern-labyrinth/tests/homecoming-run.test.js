'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Floor=require('../campaign-floor'),Pilot=require('../dungeon-pilot');
const Combat=require('../combat'),Maze=require('../maze'),Ledger=require('../village-ledger');
const Home=require('../homecoming-run'),report=require('../homecoming-results');
const {openGame,press}=require('./harness');
const delta=1/30;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b);

test('three F1 paths walk both ways in one live run and earn their finds through real events',()=>{
    for(const target of ['nearest','guarded','guardian']){
        const map=Floor.create(Pilot.seed(1,0),1),run=new Combat.Run(map,1);
        const start={x:map.start[0]*3.2,y:0,z:map.start[1]*3.2},p={...start};
        const agent=Home.create(run,'ranger',{target});
        let damage=0,backDamage=0,guards,treasures=0,guardian=0,turn=null;
        assert.equal(run.coins,0);assert.equal(run.archeryXP,0);
        assert.equal(run.health,run.maxHealth);
        assert.equal(agent.record.found,0);
        for(let n=0;n<30*Home.limit&&!agent.stats.done;n++){
            const from={...p},distance=run.travelSpeed(p)*delta;
            const step=agent.tick(p,delta);
            assert.ok(Number.isFinite(step.yaw+step.pitch+step.draw));
            assert.ok(Math.hypot(from.x-p.x,from.z-p.z)<=distance+1e-7);
            assert.ok(run.canStand(p.x,p.z,.32));
            assert.equal(Maze.contourHit(map.grid,from,p,3.2),Infinity);
            assert.equal(run.heritage,undefined,'the spectator owns its ledger');
            if(agent.stats.leg==='ambush'&&!guards){
                guards=run.chests.find(c=>c.state==='guarded').guards;
                assert.equal(guards.length,2);
                assert.equal(agent.record.found,0);
                for(const id of guards)assert.ok(run.enemies.some(e=>e.id===id));
            }
            for(const e of run.drainEvents()){
                if(e.type==='damage'){damage+=e.amount;if(turn)backDamage+=e.amount}
                if(e.type==='kill'&&e.tier==='guardian')guardian++;
                if(e.type==='treasure'){
                    treasures++;
                    const chest=run.chests.find(c=>c.state==='open');
                    assert.ok(Math.hypot(chest.x-p.x,chest.z-p.z)<2.4);
                    assert.ok(run.clearLine(p,chest));
                    assert.ok(!guards||!run.enemies.some(e=>guards.includes(e.id)&&e.health>0));
                }
            }
            assert.equal(agent.stats.found,!!(treasures||guardian));
            if(agent.stats.found&&!turn){
                turn={health:run.health,time:run.time,doors:map.doors.filter(d=>d.open)};
                close(turn.time,agent.stats.foundAt);
            }
            if(turn)for(const door of turn.doors)assert.equal(door.open,true);
            close(run.time,agent.stats.seconds);
            close(run.health,agent.stats.health);
        }
        assert.equal(agent.stats.outcome,'safe');
        assert.ok(Math.hypot(p.x-start.x,p.z-start.z)<3);
        assert.ok(run.time>turn.time&&agent.stats.returnDistance>100);
        assert.equal(agent.stats.damage,damage);
        assert.equal(agent.stats.returnDamage,backDamage);
        assert.equal(agent.stats.ambush,target==='guarded');
        assert.equal(agent.stats.retraced,false);
        assert.equal(guardian,Number(target==='guardian'));
        assert.equal(treasures,Number(target!=='guardian'));
        assert.equal(run.sealed,target!=='guardian','one chest need not unlock the far stairs');
        if(target==='guarded')assert.ok(guards&&turn.doors.length);
        assert.ok(Ledger.ready(agent.record,0));
        const before=run.time;
        assert.ok(agent.tick(p,delta).done);
        assert.equal(run.time,before);
    }
});

test('retained finds pay the defeat penalty and support four isolated project and provision branches',()=>{
    const result=Home.trial('spam',report.guarded.spam.samples.retained,{target:'guarded'});
    assert.equal(result.stats.outcome,'retained');
    assert.ok(result.stats.returnDamage>0);
    assert.equal(result.run.health,0);
    const earned=result.run.coins;
    assert.ok(earned>0);
    for(const side of [0,1])for(const item of ['flask','thread']){
        const {hero,town,lost,refill}=Home.provision(result,side,item);
        assert.equal(lost,Math.ceil(earned*.25));
        assert.equal(hero.coins,earned-lost);
        assert.deepEqual(hero.heritage,{found:1,works:[side],credit:0,pack:item});
        assert.equal(town.day,30);
        assert.equal(+town.gdp.toFixed(2),report.projects[side].gdp);
        assert.equal(refill,report.projects[side][item]);
        assert.equal(result.run.coins,earned);
        assert.equal(result.record.works.length,0);
    }
    const failure=Home.trial('spam',report.spam.samples.noFind);
    const late=Home.trial('ranger',0,{limit:40});
    assert.equal(failure.stats.outcome,'noFind');
    assert.equal(late.stats.outcome,'timeout');
    assert.equal(late.stats.leg,'return');
    assert.equal(late.stats.found,true);
    for(const end of [failure,late])assert.equal(Home.provision(end,1,'thread'),null);
});

test('the six reported cohorts account for all 100 worlds and their replay links reproduce outcomes',()=>{
    assert.equal(report.seeds,100);
    assert.equal(report.limit,Home.limit);
    for(const target of ['nearest','guarded','guardian'])for(const policy of ['ranger','spam']){
        const row=(target==='nearest'?report:report[target])[policy];
        assert.equal(row.safe+row.noFind+row.retained+row.timeout,100);
        assert.equal(row.safe+row.retained,row.supplied);
        assert.ok(row.found>=row.supplied&&row.found<=row.supplied+row.timeout);
        for(const [outcome,n] of Object.entries(row.samples)){
            if(!row[outcome])assert.equal(n,null);
            else{
                const {stats,run}=Home.trial(policy,n,{target});
                assert.equal(stats.outcome,outcome);
                assert.equal(run.maze.seed,Pilot.seed(1,n));
            }
        }
    }
});

test('a walked return funds a real town project and an item usable on the next trip',t=>{
    const g=openGame({town:true,opening:1});
    t.after(()=>g.dom.window.close());
    const {api,window}=g;
    const $=id=>window.document.getElementById(id);
    api.start();
    const run=api.state.combat,agent=Home.create(run,'ranger',{target:'guarded'});
    while(!agent.stats.done)agent.tick(api.position,delta);
    assert.equal(agent.stats.outcome,'safe');
    assert.equal(run.heritage.found,0);
    api.syncCombat();
    assert.equal(run.heritage.found,1,'the game can still process the actual event queue');
    const before={coins:run.coins,xp:run.archeryXP,hp:run.health};
    api.travel();
    assert.equal(api.state.depth,0);
    press(g,'KeyH');
    $('findContent').querySelectorAll('.findOptions button')[1].click();
    $('commission').click();
    assert.ok(api.state.world.getObjectByName('Mill wheel'));
    $('villageDesk').querySelectorAll('.findOptions button')[1].click();
    press(g,'Escape');
    api.openShop('waygate');
    assert.ok(api.fastTravel(1));
    assert.equal(api.state.combat,run);
    assert.equal(run.health,before.hp);
    assert.equal(run.coins,before.coins);
    assert.equal(run.archeryXP,before.xp);
    assert.equal(run.heritage.pack,'thread');
    assert.equal(run.seals,1);
    assert.ok(run.maze.doors.some(d=>d.open));
    const atStairs=()=>Math.hypot(api.position.x-run.maze.start[0]*3.2,api.position.z-run.maze.start[1]*3.2)<3;
    press(g,'KeyW');
    for(let i=0;i<30;i++)api.move(delta);
    press(g,'KeyW','keyup');
    assert.equal(atStairs(),false);
    press(g,'KeyC');
    assert.equal(atStairs(),true);
    assert.equal(run.heritage.pack,'');
    assert.equal(run.heritage.credit,0);
    assert.equal(window.localStorage.getItem('dungeon-progress-v1'),null);
    assert.deepEqual(g.errors,[]);
});
