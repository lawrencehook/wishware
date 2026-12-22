const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const {openGame,press}=require('./harness');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
const saved={version:1,coins:48,highestDepth:20};
function page(t,query=''){
    const {window:w}=new JSDOM(read('jumps.html'),{url:'http://localhost/jumps.html'+query,runScripts:'outside-only'});
    t.after(()=>w.close());
    for(const script of w.document.scripts)w.eval(read(script.getAttribute('src').split('?')[0]));
    return id=>w.document.getElementById(id);
}
test('shortcuts cover every warehouse form and keep arena builds separate',t=>{
    const $=page(t,'?build=warden&focus=vitality&accessory=anchor&seed=118');
    const room=$('room').querySelector('a[href*="study=room"]');
    assert.equal(room.getAttribute('href'),'economy.html?study=room&built=01011&yard=bakery');
    assert.equal($('model').options.length,37);
    for(const option of $('model').options){
        $('model').value=option.value;$('model').onchange();
        for(const [i,button] of Array.from($('ranks').children).entries()){
            button.click();
            const duel=new URL($('duel').href).searchParams;
            assert.equal(duel.get('model'),option.value);
            assert.equal(Number(duel.get('rank')),i+1);
            assert.equal(duel.get('build'),null);
            const watch=new URL($('watch').href).searchParams;
            assert.equal(Number(watch.get('matchup')),(Number(option.value)-1)*5+i);
            assert.equal(watch.get('build'),'warden~anchor~vitality');
            assert.equal(watch.get('seed'),'118');
        }
    }
    for(const pilot of ['ranger','spam','']){
        $('pilot').value=pilot;$('pilot').onchange();
        for(const a of $('floors').children){
            const url=new URL(a.href);
            assert.equal(url.hash,'#playtest');
            assert.equal(url.searchParams.get('pilot'),pilot||null);
            assert.equal(url.searchParams.get('trial'),pilot?'0':null);
        }
    }
});
test('warehouse and opening jump links apply identical temporary skills and preserve saves',t=>{
    const $=page(t,'?model=31&rank=4');
    $('preset').value='full';$('preset').onchange();
    $('bow').value='quick';$('bow').onchange();
    for(const link of [$('duel'),$('visit'),$('floors').children[3]]){
        const url=new URL(link.href);
        const game=openGame({query:url.search+url.hash,saved,town:true});
        try{
            const {api,window:w}=game;
            const run=api.state.combat;
            assert.equal(run.bowLevel,3);
            assert.equal(run.bowStyle,'quick');
            assert.equal(run.archeryLevel,10);
            assert.equal(run.talents,63);
            assert.equal(run.multishotLevel,2);
            assert.equal(run.vitalityLevel,3);
            assert.equal(run.health,run.maxHealth);
            if(link===$('duel')){
                assert.equal(run.duel.model,31);
                assert.equal(run.duel.rank,4);
                assert.equal(run.passive,false);
                assert.equal(w.document.getElementById('labHeal').checked,false);
                press(game,'KeyH');
                assert.equal(run.duel,null);
                assert.equal(run.archeryLevel,10);
            }else if(link===$('visit'))assert.equal(run.passive,true);
            else assert.equal(api.state.depth,4);
            assert.equal(w.localStorage.getItem('bellwick-test-v1'),null);
            assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')),saved);
            assert.deepEqual(game.errors,[]);
        }finally{game.dom.window.close()}
    }
});
test('invalid jumps fall back to defaults, ordinary campaign ignores all kit overrides',t=>{
    const $=page(t,'?kit=1&power=999&speed=-1&multi=3&bow=constructor&mastery=1e9&melee=20');
    for(const key of ['power','speed','multi','melee'])assert.equal($(key).value,'0');
    assert.equal($('bow').value,'balanced');
    assert.equal($('mastery').value,'1');
    const game=openGame({query:'?kit=1&power=10&speed=3&opening=1',town:true,saved});
    try{
        assert.equal(game.api.state.depth,0);
        assert.equal(game.api.state.combat.bowLevel,0);
        assert.equal(game.api.state.combat.coins,saved.coins);
    }finally{game.dom.window.close()}
});

test('the practice index preserves deep links while changing a build and exposes every drill once',t=>{
    const $=page(t,'#drills');
    const win=$('drillGrid').ownerDocument.defaultView;
    assert.equal(win.location.hash,'#drills');
    $('model').value='6';$('model').onchange();
    assert.equal(win.location.hash,'#drills');
    const links=[...$('drillGrid').querySelectorAll('a')];
    const field=require('../field-drills');
    assert.equal(links.length,field.all.length);
    for(const [i,d] of field.all.entries()){
        const link=links[i];
        assert.equal(link.id,'drill-'+d.id);
        assert.equal(link.getAttribute('href'),field.link(d));
        assert.ok(link.textContent.includes(d.goal));
        assert.ok(link.querySelector('svg path'));
    }
});
