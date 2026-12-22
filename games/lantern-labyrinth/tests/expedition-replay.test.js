'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const {openGame,press}=require('./harness');
const data=require('../homecoming-results');
const Progress=require('../progress');
const Home=require('../homecoming-run');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');

test('first expedition links replay each exact seed, including failures and missing means',t=>{
    const dom=new JSDOM(read('heritage-trials.html'),{
        url:'http://localhost/heritage-trials.html?plan=01011#return-trip',runScripts:'outside-only'
    });
    t.after(()=>dom.window.close());
    const {window:w}=dom,d=w.document;
    for(const file of ['homecoming-results.js','homecoming-view.js'])w.eval(read(file));
    const pick=d.querySelector('#returnSeed'),rows=d.querySelectorAll('#returnRows tr');
    assert.equal(d.querySelector('#return-trip').open,true);
    assert.equal(rows.length,6);
    assert.equal(pick.options.length,100);
    assert.equal(d.querySelector('#returnValue').textContent.includes(data.projects[0].gdp.toFixed(2)),true);
    pick.value='99';
    pick.dispatchEvent(new w.Event('change'));
    for(const [index,row] of Array.from(d.querySelectorAll('#returnRows tr')).entries()){
        const mode=index%2?'spam':'ranger',target=['nearest','guarded','guardian'][Math.floor(index/2)];
        const result=(target==='nearest'?data:data[target])[mode];
        const replay=(link,seed)=>{
            const url=new URL(link.href);
            assert.equal(url.hash,'#playtest');
            assert.deepEqual(Object.fromEntries(url.searchParams),{
                opening:'1',mission:'home',pilot:mode,target,trial:String(seed)
            });
        };
        replay(row.cells[1].querySelector('a'),99);
        for(const [i,key] of ['safe','retained','noFind','timeout'].entries()){
            const link=row.cells[2+i].querySelector('a');
            if(result[key])replay(link,result.samples[key]);
            else assert.equal(link,null);
        }
        assert.equal(row.cells[8].textContent,result.found?result.returnDamage.toFixed(1):'—');
    }
    const pace=d.getElementById('returnPace');
    pace.value='jog';pace.dispatchEvent(new w.Event('change'));
    assert.equal(new URL(w.location.href).searchParams.get('pace'),'jog');
    assert.equal(d.querySelectorAll('#returnTiming div').length,3);
    for (const link of d.querySelectorAll('#returnRows a'))assert.equal(new URL(link.href).searchParams.get('pace'),'jog');
    const changed=data.jog.guarded.spam.changed;
    if(changed.length){
        const links=d.querySelectorAll('#paceChanges a[href*="target=guarded"][href*="pilot=spam"]');
        assert.equal(links.length,2);
        assert.equal(new URL(links[0].href).searchParams.get('trial'),String(changed[0].seed));
        assert.equal(new URL(links[1].href).searchParams.get('pace'),'jog');
    }
    assert.equal(w.localStorage.length,0);
});

function spectator(t,mode,outcome,jog=false){
    const group=jog?data.jog:data;
    const target=group[mode].samples[outcome]===null ? 'guarded' : 'nearest';
    const seed=(target==='nearest'?group:group.guarded)[mode].samples[outcome];
    assert.notEqual(seed,null);
    const saved={version:1,highestDepth:10,coins:153};
    const g=openGame({town:true,saved,query:'?opening=1&mission=home&pilot='+mode+
        '&target='+target+'&trial='+seed+(jog?'&pace=jog':'')+'&boss=off&kit=1&bow=4#playtest'});
    t.after(()=>g.dom.window.close());
    const {api,window:w}=g,$=id=>w.document.getElementById(id),run=api.state.combat;
    assert.ok(run.enemies.some(e=>e.tier==='guardian'));
    assert.equal(run.bowLevel,0);
    assert.doesNotMatch($('pilotName').textContent,/No guardian/);
    $('pilotRate').value='8';
    const t0=w.performance.now();
    for(let i=1;i<=460&&api.state.phase==='playing';i++) g.tick(t0+i*50);
    const reference=Home.trial(mode,seed,{target,jog});
    assert.ok(Math.abs(reference.stats.seconds-run.time)<.001);
    assert.equal(reference.stats.outcome,outcome);
    assert.equal(api.state.phase,'finished');
    assert.equal(run.coins,reference.run.coins);
    assert.equal(run.archeryXP,reference.run.archeryXP);
    assert.equal(run.health,reference.run.health);
    assert.equal(run.heritage.found,Number(reference.stats.found));
    assert.equal($('pilotHome').hidden,!reference.stats.found);
    assert.deepEqual(g.errors,[]);
    const verify=()=>assert.deepEqual(JSON.parse(w.localStorage.getItem(Progress.KEY)),saved);
    verify();
    return {g,api,$,run,verify};
}
test('spectator continues from the real trip, with loot, no second chest and no writes to the campaign',t=>{
    const {g,api,$,run,verify}=spectator(t,'ranger','safe');
    $('pilotHome').click();
    assert.equal(api.state.depth,0);
    assert.equal(api.state.phase,'village');
    assert.ok($('pilotPanel').hidden);
    assert.equal(api.state.combat.archeryXP,run.archeryXP);
    $('findContent').querySelectorAll('.findOptions button')[0].click();
    $('commission').click();
    $('villageDesk').querySelectorAll('.findOptions button')[1].click();
    press(g,'Escape');
    api.openShop('waygate');
    assert.ok(api.fastTravel(1));
    assert.equal(api.state.combat,run);
    assert.equal(run.seals,1);
    assert.equal(run.heritage.pack,'thread');
    assert.equal(run.heritage.works.length,1);
    assert.ok(run.chests.some(c=>c.state==='open'));
    assert.deepEqual(g.errors,[]);
    verify();
});
test('a failed return keeps the pump and takes the ordinary defeat penalty exactly once',t=>{
    const {g,api,$,run,verify}=spectator(t,'spam','retained');
    const expected=run.coins-Math.ceil(run.coins*.25);
    $('pilotHome').click();
    $('pilotHome').click();
    assert.equal(api.state.phase,'village');
    assert.equal(api.state.combat.heritage.found,1);
    assert.equal(api.state.combat.health,api.state.combat.maxHealth);
    assert.equal(api.state.combat.coins,expected);
    assert.deepEqual(g.errors,[]);
    verify();
});
test('a death on the outbound leg cannot yield an unearned commission',t=>{
    const {api,$,verify}=spectator(t,'spam','noFind');
    $('pilotHome').click();
    assert.equal(api.state.phase,'finished');
    assert.equal(api.state.depth,1);
    verify();
});
test('the floor 5 jump uses a fixed, interruptible world-space warning and the six-tag unlock',t=>{
    const g=openGame({town:true,query:'?opening=5&moment=bell#playtest'});
    t.after(()=>g.dom.window.close());
    const {api,window:w}=g,{combat:run,world}=api.state;
    const keeper=run.bronzeToll,ring=world.getObjectByName('Bronze Toll · echo');
    assert.equal(ring.visible,false);
    assert.equal(run.bellStage,0);
    api.start();
    const t0=w.performance.now();
    for(let i=1;i<=5;i++)g.tick(t0+50*i);
    assert.equal(run.bellStage,1);
    assert.equal(ring.visible,true);
    assert.equal(ring.position.x,keeper.echoX);
    assert.equal(ring.position.z,keeper.echoZ);
    assert.equal(ring.children[0].geometry.parameters.outerRadius,w.DungeonCombat.BELL_RADIUS);
    assert.match(w.document.getElementById('step').textContent,/Bell echo.*R to reflect/);
    press(g,'KeyR');
    g.tick(t0+300);
    assert.equal(ring.visible,false);
    assert.ok(keeper.health<keeper.maxHealth);
    run.hurtEnemy(keeper,keeper.health+100);
    api.syncCombat();
    assert.equal(run.bellStage,2);
    assert.equal(world.getObjectByName('Six lights and the family mark').visible,true);
    assert.equal(run.heritage.found,1<<4);
    assert.equal(w.localStorage.getItem(Progress.KEY),null);
    assert.deepEqual(g.errors,[]);
});

test('jogging replays keep the same fixed clock as the paired report and link back to the selected pace',t=>{
    const {api,$,verify}=spectator(t,'ranger','safe',true);
    assert.ok($('pilotTrials').href.endsWith('?pace=jog#return-trip'));
    assert.ok($('pilotSwap').href.includes('pace=jog'));
    $('pilotHome').click();
    assert.equal(api.state.phase,'village');
    assert.ok($('testMode').querySelector('a').href.endsWith('?pace=jog#return-trip'));
    verify();
});

test('only the explicit Jog home choice accelerates a forward walk on the explored path',t=>{
    const distance=(id,shift=false)=>{
        const g=openGame({town:true,query:'?opening=1&moment=treasure#playtest'});
        t.after(()=>g.window.close());
        const {api,window:w}=g,$=name=>w.document.getElementById(name);
        api.start();press(g,'KeyH');
        assert.equal($('findJog'),null);
        press(g,'Escape');press(g,'KeyF');press(g,'KeyH');
        assert.equal($('findJog').textContent,'Jog home');
        $(id).click();
        const start=api.position.z;
        api.setHeading(Math.PI,0);
        press(g,'KeyW');
        if(shift)press(g,'ShiftLeft');
        for(let i=0;i<41;i++)api.move(.05);
        const end=api.position.z;
        press(g,'ShiftLeft');
        api.move(.05);
        assert.ok(Math.abs(api.position.z-end-.05*api.state.combat.speed)<1e-6);
        assert.deepEqual(g.errors,[]);
        assert.equal(w.localStorage.getItem(Progress.KEY),null);
        return end-start;
    };
    const walk=distance('findRoute');
    assert.ok(distance('findJog')>walk+.3);
    assert.ok(Math.abs(distance('findJog',true)-walk)<1e-6);
});
test('the west bridge jump places a fresh hero near a marked crossing without advancing the save',t=>{
    const g=openGame({town:true,query:'?opening=1&moment=bridge#playtest'});
    t.after(()=>g.window.close());
    const {api,window:w}=g,{combat:run,world}=api.state;
    assert.ok(run.canStand(api.position.x,api.position.z,.32));
    const cover=world.getObjectByName('Pump mains').children[0].position;
    assert.ok(Math.hypot(cover.x-api.position.x,cover.z-api.position.z)<12);
    assert.ok(run.clearLine(api.position,cover));
    assert.match(w.document.getElementById('revelation').textContent,/scarabs/);
    assert.equal(run.heritage.found,0);
    assert.equal(w.localStorage.getItem(Progress.KEY),null);
    assert.deepEqual(g.errors,[]);
});
