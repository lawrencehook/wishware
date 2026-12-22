'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const D=require('../district-book'), L=require('../village-ledger'), P=require('../progress');
const {openGame,press}=require('./harness');
const chest={type:'treasure'},boss={type:'kill',tier:'guardian'};
const founding=L.preview(5,'01011');

test('surveys need two real, distinct floors per book and neither retries nor stray kills count',()=>{
    for(const f of [-10,0,1,6,15,16.1,31,1000000])assert.equal(L.survey(founding,f,chest),founding);
    for(let i=5;i<8;i++){
        const base=D.book(i).from;
        for(let a=base;a<base+5;a++){
            assert.equal(L.districtFor(a),i);
            assert.equal(L.survey(founding,a,{type:'kill',tier:'elite'}),founding);
            const first=L.survey(founding,a,boss);
            assert.equal(L.pages(first,i),1);
            assert.equal(L.survey(first,a,chest),first);
            assert.equal(L.build(first,i,0),first);
            for(let b=base;b<base+5;b++){
                if(a===b)continue;
                const both=L.survey(first,b,chest);
                assert.equal(L.pages(both,i),2);
                assert.equal(D.sheet(both,i).filter(row=>row.done).length,2);
                for(let c=base;c<base+5;c++)assert.equal(L.survey(both,c,boss),both);
            }
        }
    }
    assert.deepEqual(founding,L.preview(5,'01011'));
});

test('v1 save validation strips future pages, unfinished districts and duplicate gifts',()=>{
    const full=D.preview(3,'11111','010');
    assert.deepEqual(P.heritage(full,30),full);
    const young=P.heritage(full,16);
    assert.deepEqual(young,{...L.preview(5,'11111'),pages:1});
    const middle=P.heritage(full,24);
    assert.equal(middle.council,'01');
    assert.equal(middle.credit,7);
    assert.equal(P.heritage({...full,council:'101010'},30).council,undefined);
    assert.equal(P.heritage({...full,works:[2,6,8]},30).council,undefined);
    assert.equal(P.heritage({...full,pages:32|64},30).council,undefined);
    const initial=L.preview(5,'11111');
    for(const pages of [null,'3',-1,1e9,1.5,0])assert.deepEqual(P.heritage({...full,pages},30),initial);
    assert.equal(P.heritage({...full,credit:100,pack:'thread'},100000).credit,7);
    assert.deepEqual(P.heritage(initial,600),initial);
    for(const depth of [Infinity, '16', undefined, null, 5.4, -8, Number.MAX_SAFE_INTEGER+1])
        assert.equal(P.heritage(undefined,depth).found,0);
    assert.equal(P.heritage(undefined,5).found,15);
    assert.equal(P.heritage(undefined,6).found,31);
    assert.equal(L.build(full,7,1),full);
    assert.equal(L.build(full,8,0),full);
    assert.equal(L.pending(full),-1);
});
test('all 256 founding and council plans reconstruct a real eight-month village',()=>{
    for(let bits=0;bits<256;bits++){
        const code=bits.toString(2).padStart(8,'0');
        const plan=D.preview(3,code.slice(0,5),code.slice(5));
        assert.equal(L.sites(plan).join(''),code);
        const loaded=P.heritage(plan,30);
        assert.deepEqual(loaded,plan);
        const town=L.settle(loaded);
        assert.equal(town.day,240);
        assert.ok(Number.isFinite(town.gdp)&&town.gdp>0);
        assert.equal(town.investment,code[5]==='0'?30:45);
        assert.equal(town.role,'Leader');
        assert.equal(town.events.length<=4,true);
    }
});
test('district goals point to missing floors, respect earlier projects and allow endless descent',()=>{
    assert.equal(D.task(founding,0,14),null);
    assert.equal(D.task(founding,2,26),null);
    assert.match(D.task(founding,0,15).hint,/checkpoint 15.*floor 16/i);
    const one=L.survey(founding,16,boss);
    assert.match(D.task(one,16,16).hint,/floor 17/);
    assert.match(D.task(one,17,17).hint,/chest.*guardian/);
    const future=L.survey(L.survey(one,21,boss),25,chest);
    assert.equal(L.pending(future),-1);
    assert.equal(L.build(future,6,1),future);
    const both=L.survey(future,18,boss);
    assert.equal(L.pending(both),5);
    assert.equal(L.pending(L.build(both,5,1)),6);
    assert.match(D.task({...both,works:[0,2,4,6],found:15},0,25).hint,/floor 5/);
    const done=D.preview(3,'11111','011');
    assert.match(D.task(done,56,56).hint,/60/);
    assert.match(D.latestLine(done,'rowan'),/tea seller/);
});

function start(t,opts={}){
    const g=openGame({town:true,...opts});
    t.after(()=>g.window.close());
    g.api.start();
    const el=id=>g.window.document.getElementById(id);
    return {g,el,api:g.api,stored:()=>JSON.parse(g.window.localStorage.getItem(P.KEY))};
}
function descend(g){
    const {maze,combat}=g.api.state;
    combat.chests.slice(0,2).forEach(c=>c.state='open');
    g.api.position.x=maze.exit[0]*3.2;
    g.api.position.z=maze.exit[1]*3.2;
    press(g,'KeyF');
}
test('a live charter survives defeat, paid work, reloading and checkpoint travel',t=>{
    const {g,el,api,stored}=start(t,{saved:{version:1,highestDepth:15,heritage:founding}});
    api.openShop('waygate');
    assert.ok(api.fastTravel(15));
    for(const floor of [16,17]){
        descend(g);
        assert.equal(api.state.depth,floor);
        const r=api.state.combat;
        assert.ok(r.heritage);
        const guard=r.enemies.find(e=>e.tier==='guardian');
        assert.ok(guard);
        r.hurtEnemy(guard,50000);
        api.syncCombat();
        assert.equal(L.pages(stored().heritage,5),floor-15);
        assert.match(el('revelation').textContent,/Yard plan/);
    }
    api.die();api.start();
    assert.equal(api.state.depth,0);
    assert.match(el('openVillage').textContent,/Build/);
    press(g,'KeyH');
    assert.match(el('findTitle').textContent,/Two keys/);
    el('findContent').querySelectorAll('.findOptions button')[1].click();
    const preview=el('previewChoice').querySelector('.findStats').textContent;
    const commit=el('commission');commit.click();commit.click();
    assert.equal(el('villageDesk').querySelector('.findStats').textContent,preview);
    assert.equal(stored().heritage.council,'1');
    assert.equal(stored().heritage.credit,6);
    const again=start(t,{saved:stored()});
    assert.equal(again.api.state.combat.heritage.council,'1');
    assert.equal(again.api.state.combat.highestDepth,17);
    press(again.g,'KeyH');
    assert.equal(again.el('findTabs').children.length,8);
    assert.equal(again.el('findTabs').children[5].lastChild.textContent,'Built');
    assert.deepEqual([...g.errors,...again.g.errors],[]);
});
test('preview links never modify saves or observation timings and query fields alone have no powers',t=>{
    const saved={version:1,highestDepth:4,coins:42};
    for(const query of ['?survey=17&charted=16#playtest','?district=2&council=0#playtest','?district=3','?survey=16&kit=1']){
        const {api,el,g,stored}=start(t,{query,saved});
        if(query.startsWith('?district=2')){
            assert.equal(api.state.phase,'village');
            el('findContent').querySelector('.findOptions button').click();
            el('commission').click();
            assert.equal(api.state.combat.heritage.council,'00');
        }else if(query.startsWith('?survey=17')){
            assert.equal(api.state.depth,17);assert.equal(api.state.combat.heritage.pages,1);
            press(g,'KeyH');
            assert.equal(el('findContent').querySelectorAll('.surveyStrip li').length,5);
            assert.equal(el('findContent').querySelectorAll('li.collected').length,1);
            el('findRoute').click();assert.equal(api.state.phase,'playing');
        }else{
            assert.equal(api.state.depth,0);
            assert.equal(api.state.combat.highestDepth,4);
            assert.equal(api.state.combat.coins,42);
            assert.equal(api.state.combat.heritage.pages,undefined);
        }
        if(query.endsWith('#playtest'))assert.deepEqual(stored(),saved);
        assert.equal(g.window.localStorage.getItem('bellwick-test-v1'),null);
        assert.deepEqual(g.errors,[]);
    }
});

test('survey build respects six points and an over-budget temporary kit remains explicit after travel', t=>{
    for(const override of ['', '&kit=1&magic=3&archery=3&melee=3']){
        const {g,api,el}=start(t,{query:'?survey=16'+override+'#playtest'});
        const expected=override?63:42;
        assert.equal(api.state.combat.talents,expected);
        assert.doesNotMatch(el('openArts').textContent,/\+-/);
        press(g,'KeyP');
        assert.match(el('points').textContent,override?/Temporary build.*over the usual budget/:/0 available · 6 learned/);
        assert.equal(el('paths').querySelectorAll('button:enabled').length,0);
        press(g,'Escape');
        descend(g);
        assert.equal(api.state.depth,17);
        assert.equal(api.state.combat.talents,expected);
        assert.deepEqual(g.errors,[]);
    }
});
test('a project forecast compares two outcomes on the same date without spending early',()=>{
    const before=D.preview(1,'01011','');
    const wait=L.settle(before,true);
    const funded=L.settle(L.build(before,5,1));
    assert.equal(wait.day,180);assert.equal(funded.day,180);
    assert.equal(wait.investment,0);assert.equal(funded.investment,45);
    assert.equal(before.council,undefined);
    assert.notEqual(wait.gdp,funded.gdp);
});
test('district hints honor unlocked checkpoints, old discoveries and the return journey',()=>{
    const ready=D.preview(1,'01011','0');
    assert.match(D.task(ready,0,17).hint,/checkpoint 15.*floor 21/);
    const next=D.preview(2,'01011','10');
    assert.match(D.task(next,0,22).hint,/checkpoint 20.*floor 26/);
    const legacy=P.heritage(undefined,18);
    const pages=L.survey(L.survey(legacy,16,chest),17,boss);
    assert.match(D.task(pages,17,17).hint,/home to build/);
    assert.equal(D.task(pages,0,17),null);
    assert.match(D.task(L.survey(founding,20,boss),20,20).hint,/home.*checkpoint 15/);
    assert.match(D.task(founding,31,31).hint,/home.*checkpoint 15/);
    for(let highest=15;highest<=40;highest++){
        for(const s of [founding,ready,next]){
            const hint=D.task(s,0,highest).hint;
            const stop=Number(hint.match(/checkpoint (\d+)/)?.[1]||0);
            assert.ok(stop<=highest,hint);
        }
    }
});
test('a rested campaign witness has a separate, restricted survey shortcut',t=>{
    const {api,el,stored}=start(t,{query:'?survey=27&build=returning#playtest'});
    const r=api.state.combat;
    assert.equal(api.state.depth,27);
    assert.equal(r.health,290);
    assert.equal(r.archeryLevel,33);
    assert.equal(r.bowLevel,12);
    assert.equal(r.talents,27);
    assert.equal(r.damage,268);
    assert.equal(r.relic,'ember');
    assert.equal(stored(),null);
    assert.match(el('testMode').textContent,/Seed 16/);
    const ordinary=start(t,{query:'?survey=27&build=returning'});
    assert.equal(ordinary.api.state.depth,0);
    assert.equal(ordinary.api.state.combat.archeryLevel,1);
});

test('ready districts never crash floor 1-5 startup, respect survey council, and stay honest out of order',t=>{
    const ready=D.preview(1,'01011','');
    const g=openGame({town:true,opening:1,saved:{version:1,highestDepth:17,heritage:ready}});
    t.after(()=>g.window.close());
    assert.deepEqual(g.errors,[]);
    const town=start(t,{query:'?district=1#playtest'});
    assert.equal(town.g.window.localStorage.getItem('bellwick-test-v1'),null);
    const survey=start(t,{query:'?survey=21&council=1#playtest'});
    assert.equal(survey.api.state.combat.heritage.council,'1');
    const outOfOrder=start(t,{saved:{version:1,highestDepth:22,heritage:L.survey(founding,21,chest)}});
    outOfOrder.api.openShop('waygate');
    assert.ok(outOfOrder.api.fastTravel(20));
    descend(outOfOrder.g);
    descend(outOfOrder.g);
    assert.equal(outOfOrder.api.state.depth,22);
    const guard=outOfOrder.api.state.combat.enemies.find(e=>e.tier==='guardian');
    outOfOrder.api.state.combat.hurtEnemy(guard,50000);
    outOfOrder.api.syncCombat();
    assert.match(outOfOrder.el('revelation').textContent,/Earlier works first/);
    assert.deepEqual(outOfOrder.g.errors,[]);
    const floor1=P.read({getItem:()=>JSON.stringify({version:1,heritage:{found:1,works:[0],credit:1,pack:''}})});
    assert.deepEqual(floor1.heritage,{found:1,works:[0],credit:1,pack:''});
});
