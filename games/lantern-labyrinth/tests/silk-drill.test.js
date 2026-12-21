'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press}=require('./harness');

test('the silk crossing can be jumped, sidestepped or cut with one Fan from a real arrival',async t=>{
    const game=openGame({town:true,query:'?drill=silk#playtest'});
    const {api,window:w}=game,el=id=>w.document.getElementById(id);
    t.after(()=>w.close());
    const until=Date.now()+90000;
    while(el('play').disabled&&Date.now()<until)await new Promise(r=>setTimeout(r,12));
    assert.equal(el('play').textContent,'Begin');
    for(const action of ['wait','single','early jump','left','right','jump','fan']){
        el('play').click();
        const r=api.state.combat,initial=r.health,now=w.performance.now();
        assert.equal(r.depth,10);
        assert.equal(r.enemies.filter(e=>e.tell?.silk&&e.tell.remaining>=.85).length,2);
        assert.ok(!r.singleShot&&r.multishotLevel&&!r.arrows.length);
        for(let i=0;i<45&&api.state.phase==='playing';i++){
            if(i===4&&action==='early jump'||i===15&&action==='jump')press(game,'Space');
            if(i===7){
                if(action==='left')press(game,'KeyA');
                if(action==='right')press(game,'KeyD');
                if(action==='single')press(game,'KeyX');
            }
            if(i===9&&(action==='single'||action==='fan'))press(game,'KeyJ');
            game.tick(now+(i+1)*1000/30);
        }
        for(const key of ['KeyX','KeyJ','KeyA','KeyD','Space'])press(game,key,'keyup');
        assert.equal(api.state.phase,'drillEnd',action);
        const won=['left','right','jump','fan'].includes(action);
        assert.equal(el('menu').classList.contains('wonDrill'),won,action);
        assert.equal(r.health===initial,won,action);
        if(action==='fan')assert.match(el('menuTitle').textContent,/Both strands broken/);
    }
    assert.equal(w.localStorage.length,0);
    assert.deepEqual(game.errors,[]);
});
