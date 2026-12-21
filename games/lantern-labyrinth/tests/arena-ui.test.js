const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');

function arena(t,query=''){
    const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
    const {window:w}=new JSDOM(read('arena.html'),{runScripts:'outside-only',pretendToBeVisual:true,url:"http://localhost/arena.html"+query});
    t.after(()=>w.close());
    const $=id=>w.document.getElementById(id);
    const dialog=$('panel');
    dialog.showModal=()=>dialog.open=true;
    dialog.close=()=>dialog.open=false;
    w.HTMLElement.prototype.scrollIntoView=()=>{};
    let frame,state,time=0;
    w.requestAnimationFrame=fn=>frame=fn;
    w.ArenaStage={heroIcon:()=>({toDataURL:()=>''}),colors:['cyan','orange'],create:()=>({draw(s){state=s}})};
    for(const file of ['maze','patterns','ranger-builds','combat-rules','arena-sim','arena-league','arena'])w.eval(read(file+'.js'));
    function tick(){frame(time+=100);return state}
    return {$,tick,click:id=>$(id).click()};
}
test('the showcase crowns a winner, preserves the cup through replays and draws the next field',t=>{
    const {$,tick,click}=arena(t);
    const first=tick();
    assert.deepEqual(Array.from(first.fighters,f=>f.name),['Reed Choir','Hearth Bat']);
    click('skip');click('skip');
    const second=tick();
    click('bracket');
    $('content').querySelector('[data-bout]').click();
    const replay=tick();
    assert.equal(replay.fighters[0].name,first.fighters[0].name);
    click('skip');
    assert.equal(replay.winner,first.winner);
    click('return');
    assert.equal(tick(),second);
    for(let i=1;i<=6;i++){
        click('skip');
        if(i<6)click('skip');
    }
    assert.match($('decision').textContent,/Cup champion/);
    for(let i=0;i<55;i++)tick();
    assert.match($('hud').textContent,/Quarterfinals/);
    assert.equal(tick().winner,null);
});
test('full-roster draw plays every elimination and a five-rank melee can follow',t=>{
    const {$,tick,click}=arena(t);
    click('setup');click('allCup');
    const seen=new Set();
    for(let n=1;n<=184;n++){
        for(const f of tick().fighters)seen.add(f.id);
        click('skip');
        if(n!==184)click('skip');
    }
    assert.equal(seen.size,185);
    assert.match($('decision').textContent,/Cup champion/);
    click('setup');click('trial');
    assert.deepEqual(Array.from(tick().fighters,f=>f.rank),[1,2,3,4,5]);
});

test('the contact sheet keeps ten picks through reload and sends only chosen families to the cup',t=>{
    const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
    const {window:w}=new JSDOM(read('primaries.html'),{url:'http://localhost/primaries.html',runScripts:'outside-only'});
    t.after(()=>w.close());
    w.DungeonPatterns=require('../patterns.js');
    const $=id=>w.document.getElementById(id);
    w.eval(read('primaries.js'));
    const cards=[...w.document.querySelectorAll('[data-family]')];
    assert.equal(cards.length,20);
    assert.equal(w.document.querySelectorAll('.portrait').length,100);
    assert.deepEqual(cards.slice(0,3).map(c=>c.dataset.family),['6','18','31']);
    for(const card of cards.slice(0,11))card.click();
    assert.equal(cards[10].disabled,true);
    cards[9].click();
    cards[10].click();
    $('sheet').replaceChildren();
    w.eval(read('primaries.js'));
    $('filter').click();
    assert.equal(w.document.querySelectorAll('.family:not([hidden])').length,10);
    let url;
    w.open=value=>url=value;
    $('cup').click();
    const game=arena(t,new URL(url,w.location).search);
    const seen=new Set();
    for(let i=0;i<9;i++){
        for(const f of game.tick().fighters){
            assert.equal(f.rank,3);
            seen.add(f.model);
        }
        game.click('skip');game.click('skip');
    }
    assert.deepEqual(seen,new Set(cards.slice(0,11).filter((_,i)=>i!==9).map(c=>+c.dataset.family)));
});
test('trial links send exactly one family into the arena',t=>{
    const {tick}=arena(t,'?trial=31');
    assert.deepEqual(Array.from(tick().fighters,f=>f.model),[31,31,31,31,31]);
});

test('primary showcase reshuffles the same ten families and hero mode retains the solo adventurer',t=>{
    const game=arena(t,'?primaryBattle');
    for(let i=0;i<2;i++){
        const state=game.tick();
        assert.equal(state.split,5);
        assert.deepEqual(Array.from(state.fighters,f=>f.model).sort((a,b)=>a-b),[4,6,9,12,17,18,20,23,31,35]);
        game.click('skip');game.click('skip');
    }
    game.click('setup');game.click('hero');
    const fight=game.tick();
    assert.equal(fight.fighters[0].hero,true);
    assert.equal(fight.fighters[0].elite,false);
    game.click('skip');
    assert.match(game.$('decision').textContent,/Mob|Ranger/);
    game.click('stats');
    assert.match(game.$('content').textContent,/Bellwick Ranger/);
});
test('all primary trios have 100 trials and recorded examples reproduce each outcome',()=>{
    const Sim=require('../arena-sim.js');
    const vm=require('node:vm');
    let result;
    const self={postMessage:r=>result=r};
    vm.runInNewContext(fs.readFileSync(require.resolve('../arena-mobs-worker.js'),'utf8'),
        {self,ArenaSim:Sim,MazeWorld:require('../maze.js'),importScripts(){}});
    self.onmessage({data:{ids:[6,18,31,23,9,12,35,4,20,17].map(n=>n*5-3),seed:19}});
    assert.equal(result.games,100);
    assert.equal(new Set(result.rows.map(r=>r.trio.join(','))).size,120);
    for(const r of result.rows){
        assert.equal(!!r.examples[0],r.wins<100);
        assert.equal(!!r.examples[1],r.wins>0);
        assert.ok(r.pressure>=0&&r.pressure<=r.time);
        r.examples.forEach(({ids,seed,split,hp},winner)=>{
            const fight=Sim.create(ids,seed,true,split);
            while(fight.winner===null)Sim.step(fight);
            assert.equal(fight.winningTeam,winner);
            assert.equal(fight.fighters[0].hp,hp);
        });
    }
});

test('matrix replays reproduce seeded builds and keep equipment for rematches',t=>{
    const Sim=require('../arena-sim.js');
    const catalog=require('../ranger-builds.js');
    for(const [i,kit] of [...catalog.builds,catalog.resolve('warden~anchor~vitality')].entries()){
        const id=25+i%5,seed=i?118:19;
        const {$,tick,click}=arena(t,'?matchup='+id+'&build='+kit.id+'&seed='+seed);
        assert.equal($('loop').checked,false);
        for(const part of [kit.name,kit.gear,kit.skill,'Seed '+seed])assert.ok($('hud').textContent.includes(part),part);
        const verify=seed=>{
            const view=tick();
            click('skip');
            const expected=Sim.create([Sim.heroId,id],seed,true,1,kit.id);
            while(expected.winner===null)Sim.step(expected);
            assert.equal(view.winningTeam,expected.winningTeam);
            assert.equal(JSON.stringify(view.events),JSON.stringify(expected.events));
        };
        verify(seed);
        click('replay');
        verify(seed);
        click('skip');
        click('stats');
        const details=$('content').textContent;
        assert.ok(details.includes(kit.description));
        click('close');
        verify(Number(details.match(/Seed ([0-9]+)/)[1]));
        click('setup');click('hero');
        assert.ok(!$('hud').textContent.includes(kit.gear));
    }
});

test('overview keeps the final seed of a 100-trial comparison',t=>{
    const {$,click}=arena(t,'?rival=27&sample=118');
    click('stats');
    assert.match($('content').textContent,/Ranger duel · Seed 118/);
});

test('the field check rim link keeps its start on replay and rematch without affecting ordinary builds',t=>{
    const Sim=require('../arena-sim.js');
    const url='?matchup=27&build=baseline&seed=118&start=rim';
    const {$,tick,click}=arena(t,url);
    assert.match($('hud').textContent,/Rim duel/);
    for(const action of ['', 'replay','skip']){
        if(action)click(action);
        const view=tick(),seed=Number($('hud').textContent.match(/Seed (\d+)/)[1]);
        if(action!=='skip')assert.equal(seed,118);
        click('skip');
        const expected=Sim.rimTrial(27,seed);
        while(expected.winner===null)Sim.step(expected);
        assert.equal(JSON.stringify(view.events),JSON.stringify(expected.events));
    }
    const ordinary=arena(t,url.replace('baseline','duelist'));
    assert.doesNotMatch(ordinary.$('hud').textContent,/Rim duel/);
});
