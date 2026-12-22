'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press}=require('./harness');

test('the first singer needs a real hit before ignition. Retrying restores its voice and its witnesses',async t=>{
    const game=openGame({town:true,motion:true,query:'?drill=wick#playtest'});
    const {api,window:w}=game,el=id=>w.document.getElementById(id);
    t.after(()=>w.close());
    const until=Date.now()+90000;
    while(el('play').disabled&&Date.now()<until)await new Promise(r=>setTimeout(r,12));
    assert.equal(el('play').textContent,'Begin',el('menuCopy').textContent);
    let initial;
    for(const action of ['wait','fire','wait','late','fire']){
        el('play').click();
        const r=api.state.combat,now=w.performance.now(),e=r.enemies.find(e=>e.tell?.wickCall);
        assert.equal(r.depth,14);
        assert.ok(e&&!e.tell.wickReply&&e.tell.remaining>.95);
        const scene=[e.id,e.health,e.x,e.z,r.enemies.filter(e=>e.pack&&e.health>0).length,r.health,r.time];
        assert.ok(scene[4]>1);
        if(!initial)initial=scene;
        assert.deepEqual(scene,initial);
        for(let i=0;i<54&&api.state.phase==='playing';i++){
            const fire=action==='late'?32:action==='fire'?10:-2;
            if(i===fire)press(game,'KeyJ');
            if(i===fire+1)press(game,'KeyJ','keyup');
            game.tick(now+(i+1)*1000/30);
        }
        assert.equal(api.state.phase,'drillEnd',action);
        const win=action==='fire';
        assert.equal(el('menu').classList.contains('wonDrill'),win,action+' · '+el('menuTitle').textContent);
        assert.equal(e.health<scene[1],win);
        if(win){
            assert.match(el('menuTitle').textContent,/First call stopped/);
            assert.match(el('menuCopy').textContent,/reply/);
            assert.equal(r.health,scene[5]);
            assert.ok(!r.fire);
        }else assert.equal(r.fire?.kind,'Embers');
    }
    assert.equal(w.localStorage.length,0);
    assert.deepEqual(game.errors,[]);
});
