'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const L=require('../village-ledger'),P=require('../progress');
const {openGame,press}=require('./harness');
const stored=g=>JSON.parse(g.window.localStorage.getItem(P.KEY));
const hero=g=>g.api.state.combat;
const id=(g,name)=>g.window.document.getElementById(name);
const buttons=(g,selector)=>g.window.document.querySelectorAll(selector+' button');
const town=t=>{
    const g=openGame({town:true});
    t.after(()=>g.dom.window.close());
    g.api.start();
    return g;
};
function choose(g,pick){
    const preview=buttons(g,'#findContent .findOptions');
    assert.equal(preview.length,2);
    assert.equal(id(g,'commission'),null);
    preview[pick].click();
    assert.ok(id(g,'previewChoice').textContent.includes('30-day forecast'));
    const forecast=id(g,'previewChoice').querySelector('.findStats').textContent;
    const button=id(g,'commission');
    button.click();
    assert.equal(id(g,'villageDesk').querySelector('.findStats').textContent,forecast);
    button.click(); // A queued second click must not duplicate a work or gift.
}
function claim(g){
    const r=hero(g);
    const c=r.chests.find(c=>!c.guarded)||r.chests[0];
    if(c.guarded) {
        assert.ok(r.openChest(c));
        g.api.syncCombat();
        assert.equal(L.found(r.heritage,r.depth-1),false);
        for(const e of r.enemies.filter(x=>c.guards.includes(x.id)))r.hurtEnemy(e,5000);
        g.api.syncCombat();
    }
    assert.ok(r.openChest(c));
    g.api.syncCombat();
    assert.ok(L.found(r.heritage,r.depth-1));
    assert.equal(id(g,'revelation').textContent,g.window.KingdomStory.beats[r.depth-1].question);
}
test('legacy heroes receive only cleared discoveries, corrupt branches and future projects are dropped',()=>{
    assert.deepEqual(P.heritage(undefined,1),L.preview(0));
    assert.deepEqual(P.heritage(undefined,3),L.preview(2));
    assert.deepEqual(P.heritage(undefined,500),L.preview(5));
    const bad={found:31,works:[2,3,9,-1,0],credit:100,pack:'thread'};
    assert.deepEqual(P.heritage(bad,2),{found:3,works:[2,0],credit:1,pack:'thread'});
    assert.deepEqual(P.heritage({found:'31',works:[1],pack:'flask'},4),L.preview(0));
    assert.deepEqual(P.heritage(null,3),L.preview(0));
});
test('one discovery per floor via treasure or guardian, exactly one project per discovery',()=>{
    let s=L.preview(0);
    for(let i=4;i>=0;i--){
        assert.equal(L.build(s,i,1),s);
        assert.equal(L.discover(s,i,{type:'kill',tier:'wanderer'}),s);
        s=L.discover(s,i,i%2?{type:'treasure'}:{type:'kill',tier:'guardian'});
        assert.equal(L.discover(s,i,{type:'treasure'}),s);
        assert.equal(L.build(s,i,3),s);
        s=L.build(s,i,i%2);
        assert.equal(L.build(s,i,1-i%2),s);
    }
    assert.deepEqual(s.works,[8,7,4,3,0]);
    assert.equal(s.credit,5);
    assert.equal(L.pending(s),-1);
    assert.deepEqual(L.choices(s),[0,1,0,1,0]);
    assert.equal(L.discover(s,5,{type:'treasure'}),s);
    assert.deepEqual(L.settle(s),L.settle(P.heritage(s,5)));
    assert.notDeepEqual(L.settle(s),L.settle(L.preview(5,'01010')));
});
test('the provision slot is single use, refills cost actual local prices and failed attempts are free',()=>{
    const actor={heritage:L.preview(1,'1'),coins:0,depth:1,maxHealth:100,health:100};
    assert.equal(L.pack(actor,'bad'),false);
    assert.equal(L.pack(actor,'flask'),true);
    assert.equal(L.pack(actor,'thread'),false);
    assert.match(L.use(actor,false),/full/);
    assert.equal(actor.heritage.pack,'flask');
    actor.health=89;
    assert.match(L.use(actor,false),/11 health/);
    assert.equal(actor.health,100);
    assert.equal(L.use(actor,false),'');
    assert.equal(L.pack(actor,'thread'),false);
    actor.coins=L.price(actor.heritage,L.settle(actor.heritage),'thread');
    assert.ok(actor.coins>0);
    assert.ok(L.pack(actor,'thread'));
    assert.equal(actor.coins,0);
    assert.match(L.use(actor,true),/kept/);
    assert.equal(actor.heritage.pack,'thread');
    assert.match(L.use(actor,false),/Back at the stairs/);
    assert.equal(actor.heritage.pack,'');
});
test('treasure trail, real chest, homecoming, permanent investment, visit, resupply, reuse and reset',t=>{
    const g=town(t),{api}=g;
    api.openShop('waygate');assert.equal(api.fastTravel(1),true);
    const floor=hero(g);
    press(g,'KeyM');id(g,'journalVillage').click();
    assert.equal(api.state.phase,'village');
    const now=hero(g).time;
    g.tick(g.window.performance.now()+500);
    assert.equal(hero(g).time,now);
    id(g,'findRoute').click();
    assert.equal(api.state.phase,'playing');
    assert.equal(id(g,'chestTrail').getAttribute('aria-pressed'),'true');
    claim(g);
    assert.equal(stored(g).heritage.found,1);
    press(g,'KeyH');
    assert.equal(id(g,'commission'),null);
    assert.equal(id(g,'findRoute').textContent,'Trace a trail home');
    id(g,'findRoute').click();
    assert.equal(id(g,'homeTrail').getAttribute('aria-pressed'),'true');
    api.travel();
    assert.equal(api.state.depth,0);
    press(g,'KeyH');choose(g,1);
    assert.deepEqual(stored(g).heritage,{found:1,works:[1],credit:1,pack:''});
    assert.ok(api.state.world.getObjectByName('Mill wheel'));
    buttons(g,'#villageDesk .findOptions')[0].click();
    assert.equal(stored(g).heritage.pack,'flask');
    buttons(g,'#findContent')[0].click();
    assert.equal(api.state.phase,'playing');
    assert.ok(Math.hypot(api.position.x-17.4,api.position.z-24.4)<9);
    api.openShop('waygate');api.fastTravel(1);
    assert.equal(hero(g),floor);
    assert.equal(hero(g).heritage.pack,'flask');
    hero(g).health=25;
    press(g,'KeyC');
    assert.equal(hero(g).health,50);
    assert.equal(stored(g).heritage.pack,'');
    assert.equal(id(g,'useProvision').hidden,true);
    api.die();api.start();
    assert.ok(api.state.world.getObjectByName('Mill wheel'));
    const fresh=openGame({town:true,saved:stored(g)});
    t.after(()=>fresh.dom.window.close());
    assert.ok(fresh.api.state.world.getObjectByName('Mill wheel'));
    assert.equal(fresh.api.state.world.getObjectByName('Public cistern'),undefined);
    fresh.api.start();press(fresh,'KeyH');
    assert.equal(buttons(fresh,'#findContent .findOptions').length,0);
    press(fresh,'Escape');fresh.api.pause();fresh.window.confirm=()=>true;
    id(fresh,'resetProgress').click();
    assert.deepEqual(stored(fresh).heritage,L.preview(0));
    assert.equal(fresh.api.state.world.getObjectByName('Mill wheel'),undefined);
    assert.deepEqual([...g.errors,...fresh.errors],[]);
});
test('a find survives defeat before investment and can be spent after reloading',t=>{
    const g=town(t);
    g.api.openShop('waygate');g.api.fastTravel(1);
    const r=hero(g),boss=r.enemies.find(e=>e.tier==='guardian');
    assert.ok(boss);
    r.hurtEnemy(boss,10000);g.api.syncCombat();
    assert.equal(r.heritage.found,1);
    g.api.die();g.api.start();
    const fresh=openGame({town:true,saved:stored(g)});
    t.after(()=>fresh.dom.window.close());fresh.api.start();
    assert.equal(id(fresh,'openVillage').textContent,'Build · H');
    press(fresh,'KeyH');choose(fresh,0);
    assert.deepEqual(stored(fresh).heritage.works,[0]);
    assert.deepEqual([...g.errors,...fresh.errors],[]);
});
test('return thread travels only to arrival, preserves the floor and voluntary return can resume a non-checkpoint',t=>{
    const g=openGame({town:true,query:'?opening=3#playtest'});
    t.after(()=>g.dom.window.close());g.api.start();
    const r=hero(g);
    claim(g);g.api.travel();
    press(g,'KeyH');choose(g,0);buttons(g,'#villageDesk .findOptions')[1].click();press(g,'KeyH');
    g.api.openShop('waygate');
    const resume=buttons(g,'#checkpointChoices')[0];
    assert.match(resume.textContent,/Resume floor 3/);
    assert.equal(g.api.fastTravel(2),false);
    resume.click();
    assert.equal(hero(g),r);
    press(g,'KeyC');assert.equal(r.heritage.pack,'thread');
    const sealed=r.sealed;
    const [x,z]=r.maze.exit;
    Object.assign(g.api.position,{x:x*3.2,z:z*3.2});
    g.api.jump();press(g,'KeyC');
    assert.equal(r.heritage.pack,'');
    assert.equal(g.api.position.x,r.maze.start[0]*3.2);
    assert.equal(g.api.position.z,r.maze.start[1]*3.2);
    assert.equal(r.sealed,sealed);
    assert.equal(g.api.state.verticalSpeed,0);
    g.api.travel();assert.equal(g.api.state.depth,0);
    g.api.openShop('waygate');g.api.fastTravel(3);g.api.die();g.api.start();
    g.api.openShop('waygate');assert.equal(g.api.fastTravel(3),false);
    assert.equal(stored(g),null);
    assert.deepEqual(g.errors,[]);
});
test('temporary village previews never touch progress or playtest timings and cannot be entered by search alone',t=>{
    const saved={version:1,highestDepth:3,coins:13};
    for(const [suffix,preview] of [['#playtest',true],['',false]]){
        const g=openGame({town:true,saved,query:'?homecoming=5&built=01011'+suffix});
        t.after(()=>g.dom.window.close());g.api.start();
        assert.equal(hero(g).coins,preview?0:13);
        assert.equal(hero(g).heritage.found,preview?31:3);
        assert.equal(hero(g).heritage.works.length,preview?5:0);
        if(preview){
            press(g,'KeyH');
            assert.ok(g.api.state.world.getObjectByName('River ward'));
            buttons(g,'#villageDesk .findOptions')[0].click();
            press(g,'Escape');assert.deepEqual(stored(g),saved);
            assert.equal(g.window.localStorage.getItem('bellwick-test-v1'),null);
        }
        assert.deepEqual(g.errors,[]);
    }
});
test('the normal temporary playtest records one time per step without touching the campaign',t=>{
    const g=openGame({town:true,playtest:true});
    t.after(()=>g.dom.window.close());g.api.start();
    g.api.openShop('waygate');g.api.fastTravel(1);
    claim(g);g.api.travel();press(g,'KeyH');choose(g,0);
    buttons(g,'#villageDesk .findOptions')[1].click();
    const log=JSON.parse(g.window.localStorage.getItem('bellwick-test-v1'));
    for(const key of ['start','gate','discovery','homecoming','invest','provision'])assert.ok(Number.isFinite(log[key]),key);
    assert.equal(stored(g),null);
    assert.deepEqual(g.errors,[]);
});

test('a stale normal tab cannot replace another tab’s new project or loadout',t=>{
    const g=town(t);
    const inOtherTab={...stored(g),coins:80,heritage:L.preview(1,'1')};
    inOtherTab.heritage.credit=0;
    inOtherTab.heritage.pack='thread';
    g.window.localStorage.setItem(P.KEY,JSON.stringify(inOtherTab));
    // Safari and background tabs may deliver the storage event after the next
    // game tick. Even then the write must compare against the original save.
    hero(g).coins+=5;
    g.tick(g.window.performance.now()+20);
    assert.deepEqual(stored(g),inOtherTab);
    assert.equal(id(g,'saveConflict').hidden,false);
    assert.equal(id(g,'resetProgress').disabled,true);
    const next=openGame({town:true,saved:stored(g)});
    t.after(()=>next.dom.window.close());
    assert.equal(hero(next).heritage.pack,'thread');
    assert.doesNotMatch(id(next,'menuCopy').textContent,/find the brass pump/i);
    next.window.localStorage.removeItem(P.KEY);
    next.window.dispatchEvent(new next.window.StorageEvent('storage',{key:P.KEY}));
    assert.equal(id(next,'saveConflict').hidden,false);
    assert.deepEqual([...g.errors,...next.errors],[]);
});
test('switching between field journal and a future discovery stays paused and reveals no story',t=>{
    const g=openGame({town:true,opening:1});
    t.after(()=>g.dom.window.close());g.api.start();
    press(g,'KeyH');buttons(g,'#findTabs')[3].click();
    assert.match(id(g,'findContent').textContent,/map with M/);
    press(g,'KeyM');
    assert.equal(g.api.state.phase,'map');
    assert.equal(id(g,'villagePanel').classList.contains('hidden'),true);
    assert.equal(g.window.document.pointerLockElement,null);
    const time=hero(g).time;
    g.tick(g.window.performance.now()+350);
    assert.equal(hero(g).time,time);
    press(g,'KeyH');
    assert.equal(g.api.state.phase,'village');
    assert.equal(id(g,'findTabs').firstElementChild.getAttribute('aria-pressed'),'true');
    assert.deepEqual(g.errors,[]);
});
test('the forecast shows post-credit refill prices, with a real tradeoff at the loom',t=>{
    const g=openGame({town:true,query:'?homecoming=3&built=00#playtest'});
    t.after(()=>g.dom.window.close());g.api.start();
    const seen=[];
    for(let i=0;i<=1;i++){
        buttons(g,'#findContent .findOptions')[i].click();
        const text=id(g,'previewChoice').querySelector('.refills').textContent;
        const town=L.settle(L.preview(3,'00'+i));
        const price=L.price({credit:0},town,'thread');
        assert.match(text,new RegExp('Thread '+price+' coins'));
        seen.push(price);
    }
    assert.ok(seen[1]<seen[0]);
    assert.equal(hero(g).heritage.credit,2);
    assert.equal(hero(g).heritage.works.length,2);
    assert.deepEqual(g.errors,[]);
});
test('F at a constructed crossing opens that project and the newest choice changes dialogue',t=>{
    const g=openGame({town:true,query:'?homecoming=5&built=01011#playtest'});
    t.after(()=>g.dom.window.close());g.api.start();
    Object.assign(g.api.position,{x:44,z:24.3});
    press(g,'KeyF');
    assert.equal(g.api.state.phase,'village');
    assert.match(id(g,'findContent').textContent,/toll crossing/i);
    const story=g.window.KingdomStory;
    const plan=[0,-1,-1,-1,1];
    assert.equal(story.response('guide',plan,[9,0]),story.response('guide',[0]));
    assert.notEqual(story.response('guide',plan,[9,0]),story.response('guide',plan,[0,9]));
    assert.deepEqual(g.errors,[]);
});

test('all five live chest shortcuts award the right model, show a walkable way back and remain temporary',t=>{
    for(let d=1;d<=5;d++){
        const g=openGame({town:true,query:'?opening='+d+'&moment=treasure#playtest'});
        try{
            g.api.start();
            const {maze,combat,world}=g.api.state;
            const name=g.window.VillagePanel.names[d-1];
            assert.match(id(g,'travel').textContent,new RegExp('F · Claim '+name,'i'));
            press(g,'KeyF');
            assert.equal(combat.heritage.found,1<<(d-1));
            const item=world.getObjectByName(name);
            assert.ok(item?.isMesh);
            const p=item.position.clone();
            combat.time+=.8;
            g.api.syncCombat();
            assert.deepEqual(item.position,p,'reduced motion holds the find still');
            press(g,'KeyH');id(g,'findRoute').click();
            const guide=g.window.Trail.route(maze,g.api.position,true);
            assert.ok(guide.cells.length>1,'F'+d);
            assert.equal(guide.fog,false);
            assert.deepEqual([...guide.cells.at(-1)],[...maze.start]);
            assert.ok(world.getObjectByName('Wayfinding · lantern trail').visible);
            combat.time+=4;g.api.syncCombat();
            assert.equal(world.getObjectByName(name),undefined);
            assert.equal(stored(g),null);
            assert.deepEqual(g.errors,[]);
        }finally{g.dom.window.close()}
    }
});

test('a second tab changing the campaign updates an already open building confirmation',t=>{
    const g=town(t);
    g.api.openShop('waygate');g.api.fastTravel(1);claim(g);g.api.travel();
    press(g,'KeyH');buttons(g,'#findContent .findOptions')[0].click();
    const confirm=id(g,'commission');
    assert.equal(confirm.textContent,'Build permanently');
    const newer={...stored(g),coins:70,heritage:L.preview(1,'1')};
    g.window.localStorage.setItem(P.KEY,JSON.stringify(newer));
    g.window.dispatchEvent(new g.window.StorageEvent('storage',{key:P.KEY}));
    assert.equal(confirm.textContent,'Build for this session');
    confirm.click();
    assert.deepEqual(stored(g),newer);
    assert.match(id(g,'villageNotice').textContent,/this session/);
    assert.deepEqual(g.errors,[]);
});

test('an explicitly observed first visit records only its own first 30 minutes and keeps the ordinary playtest intact',t=>{
    const g=openGame({town:true,query:'?observe=3#playtest'});
    const {window:w,api}=g;
    t.after(()=>w.close());
    const key='bellwick-visit-v1-3',read=()=>JSON.parse(w.localStorage.getItem(key));
    assert.equal(read(),null);
    const normal='{"start":0,"gate":16}';
    w.localStorage.setItem('bellwick-test-v1',normal);
    api.start();api.openShop('waygate');api.fastTravel(1);
    claim(g);api.travel();press(g,'KeyH');choose(g,0);
    assert.equal(read().start,0);
    assert.equal(read().walkHome,read().homecoming);
    assert.ok(Number.isInteger(read().invest));
    press(g,'Escape');
    const before=read();
    g.tick(w.performance.now()+1801000);
    api.openShop('waygate');api.fastTravel(1);
    press(g,'KeyV');
    assert.deepEqual(read(),before);
    assert.equal(w.localStorage.getItem('bellwick-test-v1'),normal);
    assert.equal(stored(g),null);
    assert.deepEqual(g.errors,[]);
});

test('a project visit frames the chosen work and leaves F on it until the player turns away',t=>{
    const g=openGame({town:true,query:'?homecoming=1&built=1#playtest'});
    t.after(()=>g.dom.window.close());
    const {api,window:w}=g;
    api.start();press(g,'KeyH');buttons(g,'#findContent')[0].click();
    const now=w.performance.now();
    g.tick(now+50);
    assert.equal(id(g,'goal').textContent,'Mill wheel');
    assert.match(id(g,'step').textContent,/flour dust/);
    assert.match(id(g,'travel').textContent,/Inspect Mill wheel/);
    press(g,'KeyF');
    assert.equal(api.state.phase,'village');
    assert.match(id(g,'findContent').textContent,/Restart the mill/);
    press(g,'Escape');
    api.setHeading(Math.PI);
    g.tick(now+100);
    assert.notEqual(id(g,'goal').textContent,'Mill wheel');
    assert.doesNotMatch(id(g,'travel').textContent,/Inspect Mill wheel/);
    assert.deepEqual(g.errors,[]);
});
