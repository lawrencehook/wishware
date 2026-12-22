const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');
const {Run}=require('../combat');
const {seed}=require('../dungeon-pilot');
const Floor=require('../campaign-floor');

test('the original floor 2 bookmark keeps its crowded approach on all 100 opening seeds',()=>{
    const host={DungeonCombat:require('../combat')};
    const source=require('node:fs').readFileSync(require.resolve('../jump-kit'),'utf8');
    require('node:vm').runInNewContext(source,{window:host});
    const params=new URLSearchParams('opening=2&moment=fan&kit=1&multi=1&bow=balanced');
    for(let i=0;i<100;i++){
        const r=new Run(Floor.create(seed(2,i),2),2);
        const initial=JSON.stringify(r.enemies);
        assert.ok(host.JumpKit.apply(r,params));
        const view=host.JumpKit.warning(r,params.get('moment'));
        assert.equal(view.title,'Crowded approach');
        assert.ok(r.canStand(view.x,view.z,.32));
        assert.ok(r.enemies.filter(e=>Math.hypot(e.x-view.x,e.z-view.z)<e.notice&&r.clearLine(e,view)).length>=2);
        assert.ok(r.enemies.every(e=>Math.hypot(e.x-view.x,e.z-view.z)>e.radius+.32));
        assert.equal(JSON.stringify(r.enemies),initial);
    }
});

test('the practice camera frames a real pair and its first fan lands on both',t=>{
    const saved={version:1,coins:486,highestDepth:18};
    const query='?opening=3&trial=54&moment=fan&kit=1&multi=1&bow=balanced#playtest';
    const game=openGame({town:true,query,saved});
    t.after(()=>game.window.close());
    const {api,window:w}=game,{camera,combat:r}=api.state,p=api.position;
    const original=new Run(Floor.create(seed(3,54),3),3);
    assert.deepEqual(JSON.parse(JSON.stringify(r.enemies)),JSON.parse(JSON.stringify(original.enemies)));
    assert.equal(r.time,0);
    assert.equal(r.multishotLevel,1);
    assert.equal(r.bowStyle,'balanced');
    assert.ok(r.canStand(p.x,p.z,.32));
    assert.ok(camera.rotation.x<-.1&&camera.rotation.x>-.2);
    assert.match(w.document.getElementById('revelation').textContent,/fan can hit both/);
    const distance=e=>Math.hypot(e.x-p.x,e.z-p.z);
    const visible=r.enemies.filter(e=>distance(e)<e.notice&&r.clearLine(p,e));
    assert.equal(visible.length,2);
    const [near,far]=visible.sort((a,b)=>distance(a)-distance(b));
    assert.ok(distance(near)>4&&near.model===33&&far.model===1);
    const angle=Math.acos(((near.x-p.x)*(far.x-p.x)+(near.z-p.z)*(far.z-p.z))/
        (distance(near)*distance(far)))*180/Math.PI;
    assert.ok(angle>14&&angle<20);
    assert.ok(!near.alert&&!far.alert);
    assert.equal(w.JumpKit.warning(original,'fan'),undefined);
    api.start();
    assert.ok(api.shoot());
    for(let i=0;i<6;i++){r.update(1/30,p);api.animateBow(1/30)}
    assert.ok(near.alert&&far.alert);
    assert.equal(r.arrows.filter(a=>a.forked).length,1);
    assert.ok(r.arrows[1].vy<0);
    for(let i=0;i<14;i++){r.update(1/30,p);api.animateBow(1/30)}
    assert.ok(near.health<near.maxHealth&&far.health<far.maxHealth);
    api.syncCombat();api.updateHud();
    assert.equal(w.document.getElementById('goal').textContent,'Two targets hit');
    assert.equal(w.document.getElementById('revelation').textContent,'');
    r.time+=3.5;
    api.updateHud();
    assert.notEqual(w.document.getElementById('goal').textContent,'Two targets hit');
    assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')),saved);
    assert.deepEqual(game.errors,[]);
});
