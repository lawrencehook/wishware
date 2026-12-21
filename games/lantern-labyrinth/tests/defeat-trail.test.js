const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');
const {Run}=require('../combat');
const Coach=require('../combat-coach');
const Drills=require('../field-drills');

const p={x:0,z:0}, alarm={x:0,z:2,name:'Hunter',tier:'hunter',tell:{label:'Hook throw',counter:true,chain:true,lane:true}};
const fault={x:0,z:0,kind:'Fault'};

function scenario() {
    const run=new Run({},0), coach=Coach.create();
    run.recordBlows=true;
    function take(time,attacker,loss) {
        run.time=time;
        run.hurtPlayer(attacker,loss);
        for (const e of run.drainEvents())coach.hit(run,e,p);
    }
    return {run,coach,take};
}

test('the last four entries keep HP actually lost and the original direction, even when a move changes',()=>{
    const {run,coach,take}=scenario();
    const enemy={...alarm};
    take(0,enemy,4);
    take(.1,enemy,50); // within grace
    take(1,enemy,25);
    enemy.tell={...enemy.tell,label:'Second hook',chain:false};
    take(1.95,enemy,30);
    take(2.3,fault,80); // within grace
    take(2.5,fault,36);
    assert.equal(coach.recap(run),null);
    take(3,enemy,60);
    const r=coach.recap(run);
    assert.deepEqual(r.hits.map(h=>[h.name,h.ago,h.hp]),[
        ['Hunter’s hook throw',2,25],['Hunter’s second hook',1.1,30],['Fault',.5,36],['Hunter’s second hook',0,5]
    ]);
    assert.equal(r.hits[0].side,'↓ Behind');
    assert.equal(r.hits[2].side,'◎ Ground');
    assert.equal(r.drill,'hook');
    assert.match(r.advice,/across the lane/);
    assert.equal(coach.recap({health:0}),null);
    coach.update(null,p);
    assert.equal(coach.recap(run),null);
});

test('ignore hits from a different visit or over 12 seconds ago, and teach a repeated lethal hazard before a glancing final hit',()=>{
    const {run,coach,take}=scenario();
    take(0,alarm,4);
    take(13,fault,40);
    take(14,fault,48);
    take(15,alarm,60);
    const r=coach.recap(run);
    assert.equal(r.hits.length,3);
    assert.equal(r.drill,'fault');
    assert.equal(r.source,'Fault');
    assert.match(r.advice,/Longbow/);
    assert.equal(r.hits.at(-1).hp,8);
    run.health=7;
    coach.update(run,p);
    take(17,alarm,70);
    assert.equal(coach.recap(run).hits.length,1);
});

test('practice only opens for known moves and every link resolves to an isolated drill',()=>{
    for (const [source,drill] of [
        [alarm,'hook'],[{...alarm,tier:'scout'},''],
        ...['Soulfire','Fault','Fissure','Refrain','Briars'].map(kind=>[{...fault,kind},kind.toLowerCase()]),
        [{...alarm,tell:{word:'note'}},'note'],[{...alarm,tell:{word:'thread'}},'silk'],
        [{...alarm,tell:{word:'wick',wickCall:true}},'wick'],[{...alarm,tell:{word:'wick'}},''],
        [{...alarm,tell:undefined},''],[{...fault,kind:'Pyre'},'']
    ]) {
        const {run,coach,take}=scenario();
        run.health=5;
        take(0,source,10);
        const r=coach.recap(run);
        assert.equal(r.drill,drill);
        if(drill) {
            const d=Drills.all.find(d=>d.id===drill);
            assert.equal(Drills.link(d),'./?drill='+drill+'#playtest');
        }
    }
});

test('the actual return menu keeps the saved run separate from practice and clears the recap in town',()=>{
    const game=openGame(),{api,window}=game,$=id=>window.document.getElementById(id);
    try {
        api.start();
        const run=api.state.combat;
        run.coins=8;
        run.health=50;
        run.hurtPlayer(fault,30);
        api.syncCombat();
        run.time+=1;
        run.hurtPlayer(fault,30);
        api.syncCombat();
        api.die();
        assert.equal($('lastHits').children.length,2);
        assert.match($('lastHits').lastChild.textContent,/Fault.*20 HP/);
        assert.match($('counterMove').textContent,/Longbow/);
        assert.equal($('tryCounter').hidden,false);
        assert.equal($('tryCounter').getAttribute('href'),'./?drill=fault#playtest');
        assert.equal($('tryCounter').target,'_blank');
        assert.equal(window.document.activeElement,$('play'));
        assert.equal(JSON.parse(window.localStorage.getItem('dungeon-progress-v1')).coins,6);
        $('play').click();
        assert.equal($('fall').hidden,true);
        assert.equal($('lastHits').children.length,0);
        assert.equal($('tryCounter').hidden,true);
        assert.equal(api.state.depth,0);
        assert.deepEqual(game.errors,[]);
    } finally { game.dom.window.close(); }
});
