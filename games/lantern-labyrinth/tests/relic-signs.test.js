const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press}=require('./harness');
const {RELICS}=require('../combat');

const trade={
    ember:['Half fire damage','−25% coins from kills'],
    thorn:['Sweep heals 12','−20% arrow damage'],
    lens:['Headshot stun +0.4 s','−20% Chime damage']
};

test('the first relic shows its upside and trade before opening, again at pickup, then free removal above skills',t=>{
    const g=openGame({playtest:true}),{api,window:w}=g;
    t.after(()=>w.close());
    const el=id=>w.document.getElementById(id);
    api.start();
    const r=api.state.combat,c=r.chests.find(c=>!c.guarded);
    Object.assign(api.position,{x:c.x,z:c.z});
    for (const [key,[benefit,cost]] of Object.entries(trade)){
        c.relic=key;
        api.updateHud();
        assert.match(el('travel').textContent,/auto-equip/);
        assert.equal(el('step').textContent,benefit+' · '+cost);
    }
    api.travel();
    assert.equal(r.relic,'lens');
    assert.equal(r.relics,RELICS.lens.bit);
    assert.match(el('favorAlert').textContent,/Keeper’s lens equipped · −20% Chime damage\s+P for effects/);
    press(g,'KeyP');
    assert.equal(el('markWorkshop').hidden,true);
    assert.match(el('relicStatus').textContent,/Keeper’s lens .*remove it for free.*Workshop/);
    assert.ok(el('relicStatus').compareDocumentPosition(el('paths'))&w.Node.DOCUMENT_POSITION_FOLLOWING);
    assert.deepEqual(g.errors,[]);
});

test('touch keeps later drops in the pack and never suggests that a second relic is now active',t=>{
    const g=openGame({playtest:true,touch:true}),{api,window:w}=g;
    t.after(()=>w.close());
    api.start();
    const r=api.state.combat,c=r.chests.find(c=>!c.guarded);
    r.relic='ember';r.relics=RELICS.ember.bit;
    c.relic='thorn';
    Object.assign(api.position,{x:c.x,z:c.z});
    api.updateHud();
    const text=id=>w.document.getElementById(id).textContent;
    assert.doesNotMatch(text('step'),/−20% arrow damage/);
    assert.doesNotMatch(text('travel'),/auto-equip/);
    api.travel();
    assert.equal(r.relic,'ember');
    assert.equal(r.relics,3);
    assert.match(text('favorAlert'),/Briar clasp found · Equip for free at the Workshop/);
    assert.deepEqual(g.errors,[]);
});

test('a returning Ranger can pin the Workshop from Skills without changing their relic',t=>{
    const g=openGame({town:true,saved:{version:1,relics:3,relic:'thorn'}}),{api,window:w}=g;
    t.after(()=>w.close());
    const el=id=>w.document.getElementById(id);
    api.start();
    press(g,'KeyP');
    assert.equal(el('markWorkshop').hidden,false);
    el('markWorkshop').click();
    assert.ok(el('arts').classList.contains('hidden'));
    assert.match(el('step').textContent,/Workshop pinned/);
    assert.equal(api.state.combat.relic,'thorn');
    press(g,'KeyM');
    assert.equal(w.document.querySelector('#mapPanel [data-stop="bowyer"]').getAttribute('aria-pressed'),'true');
    assert.deepEqual(g.errors,[]);
});
