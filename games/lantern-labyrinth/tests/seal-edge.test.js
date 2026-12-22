'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {openGame,press}=require('./harness');
test('a touch sidestep clears the sling prompt immediately, even before release',t=>{
    const game=openGame({opening:1,touch:true}),{api,window}=game;
    t.after(()=>window.close());
    api.start();
    const r=api.state.combat,chest=r.chests.find(c=>c.guarded);
    r.enemies=[];r.pastOpening=true;
    Object.assign(api.position,{x:chest.x,z:chest.z+2.25});
    api.setHeading(0);
    const doc=window.document,step=doc.getElementById('step'),cue=doc.getElementById('threatCue');
    press(game,'KeyF');
    game.tick(window.performance.now()+100);
    assert.ok(r.enemies[1].tell.seal);
    assert.match(step.textContent,/Sling/);
    assert.ok(!cue.hidden);
    api.position.x+=1.4;
    api.updateHud();
    assert.ok(r.enemies[1].tell.seal);
    assert.ok(cue.hidden);
    assert.match(step.textContent,/Stay clear/);
    for(const id of ['joystick','world','fire'])for(const cancelable of [false,true]){
        const event=new window.Event('touchend',{cancelable});
        doc.getElementById(id).dispatchEvent(event);
        assert.equal(event.defaultPrevented,cancelable);
    }
    assert.deepEqual(game.errors,[]);
});
