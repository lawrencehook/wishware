'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {openGame,press}=require('./harness');

test('the Eye can be answered with a Fan, one clean Longbow shot or the stone beside the door',async t=>{
    const game=openGame({town:true,motion:true,query:'?drill=fault#playtest'});
    const {api,window:w}=game,el=id=>w.document.getElementById(id);
    t.after(()=>w.close());
    const until=Date.now()+90000;
    while(el('play').disabled&&Date.now()<until)await new Promise(r=>setTimeout(r,12));
    assert.equal(el('play').textContent,'Begin',el('menuCopy').textContent);
    for(const action of ['wait','moth','guardian','fan','back','cover','fan']){
        el('play').click();
        const r=api.state.combat,initial=r.health,now=w.performance.now();
        assert.equal(r.depth,12);
        assert.equal(r.fire?.kind,'Fault');
        assert.ok(r.fire.initial&&r.fire.next-r.time>=1.5);
        assert.ok(!r.singleShot&&r.multishotLevel&&!r.arrows.length);
        const k=r.enemies.find(e=>e.id===r.fire.id),m=r.enemies.find(e=>e.guide),p=api.position;
        const kh=k.health,mh=m.health;
        for(let i=0;i<64&&api.state.phase==='playing';i++){
            if(i===7){
                if(action==='moth'||action==='guardian')press(game,'KeyX');
                if(action==='guardian')api.setHeading(Math.atan2(p.x-k.x,p.z-k.z),
                    Math.atan2(k.height*.5-1.6,Math.hypot(k.x-p.x,k.z-p.z)));
                if(action==='cover'||action==='back')press(game,'KeyS');
                if(action==='cover')press(game,'KeyA');
            }
            if(i===10&&['fan','guardian','moth'].includes(action))press(game,'KeyJ');
            if(i===11)press(game,'KeyJ','keyup');
            game.tick(now+(i+1)*1000/30);
        }
        for(const key of ['KeyX','KeyS','KeyA'])press(game,key,'keyup');
        assert.equal(api.state.phase,'drillEnd',action);
        const won=['fan','guardian','cover'].includes(action);
        assert.equal(el('menu').classList.contains('wonDrill'),won,action);
        assert.equal(r.health===initial,won,action);
        assert.equal(k.health<kh,action==='fan'||action==='guardian',action);
        assert.equal(m.health<mh,action==='fan'||action==='moth',action);
        if(action==='fan')assert.match(el('menuTitle').textContent,/Both hit/);
        if(action==='cover')assert.equal(r.fire.pulses,5);
    }
    assert.equal(w.localStorage.length,0);
    assert.deepEqual(game.errors,[]);
});
