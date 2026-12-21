const test=require('node:test');
const assert=require('node:assert/strict');
const {create,sceneFor,scenes,summarize}=require('../frame-probe');
const {openGame}=require('./harness');

test('only the two scripted preview URLs can start a frame pass',()=>{
    for(const [key,scene] of Object.entries(scenes)){
        assert.equal(sceneFor(scene.path),key);
        assert.equal(sceneFor(scene.path.split('#')[0]),undefined);
        assert.equal(sceneFor(scene.path.replace('bench=','bench=&other=')),undefined);
    }
    assert.equal(sceneFor('?bench=market#playtest'),undefined);
    assert.equal(sceneFor('?bench=patrol'),undefined);
});
test('the warmup is separate and the interval includes the last rendered frame',()=>{
    const messages=[],probe=create('market',r=>messages.push(r));
    let t=0;
    for(let i=-12;i<100;i++){
        const keys=new Set();
        assert.ok(probe.begin(t,700,400,keys));
        assert.deepEqual([...keys],i<0?[]:[i<50?'KeyW':'KeyS']);
        if(i===59)probe.enemy();
        probe.drawing(t+3,i===29);
        probe.end(t+7,{calls:50,triangles:1000});
        t+=i<0?1200:i+1;
    }
    assert.equal(probe.begin(t,700,400,new Set()),false);
    const {rows,stats}=messages.at(-1);
    assert.equal(rows.length,100);
    assert.equal(stats.interval.mean,50.5);
    assert.equal(stats.interval.p95,95);
    assert.equal(stats.interval.max,100);
    assert.equal(stats.long,50);
    assert.equal(stats.created,1);
    assert.equal(stats.shadow,1);
    assert.equal(stats.draw.mean,4);
    assert.equal(stats.update.mean,3);
    assert.equal(stats.calls.mean,50);
    assert.throws(()=>summarize(rows.slice(1)));
});
test('a changed buffer or cancelled pass never presents partial statistics',()=>{
    for(const resize of [false,true]){
        const messages=[],probe=create('patrol',r=>messages.push(r));
        probe.begin(10,700,400,new Set());probe.drawing(14);probe.end(20);
        if(!resize)probe.stop('Hidden');
        assert.equal(probe.begin(30,740,400,new Set()),false);
        assert.ok(messages.at(-1).error);
        assert.equal(messages.at(-1).stats,undefined);
    }
});
for(const key of ['market','patrol'])test(key+' follows the live route and stops at 100 measured frames',t=>{
    const g=openGame({town:true,query:scenes[key].path,motion:true});
    t.after(()=>g.window.close());
    const {window:w,api:a}=g;
    assert.equal(a.state.phase,'playing');
    let now=w.performance.now()+50;
    const messages=[];
    // A scene mounted in the monitor reports to its parent at completion.
    Object.defineProperty(w,'parent',{value:{postMessage:({bellwickFrames:m})=>messages.push(m)},configurable:true});
    w.performance.now=()=>now;
    let closest=100,shadows=0;
    for(let i=0;i<113;i++){
        a.state.renderer.shadowMap.needsUpdate=false;
        g.tick(now+=20);
        if(a.state.renderer.shadowMap.needsUpdate)shadows++;
        closest=Math.min(closest,a.position.x);
    }
    assert.equal(a.state.phase,'finished');
    assert.match(w.document.querySelector('#frameStats').textContent,/20.0 ms p95/);
    const report=messages.at(-1);
    assert.equal(report.rows.length,100);
    assert.match(report.graphics,/^Full · /);
    if(key==='market'){
        assert.ok(closest<17.64,'pass through the inn door');
        assert.ok(Math.abs(a.position.x-24.4)<.01);
        assert.equal(shadows,2);
        assert.equal(report.stats.shadow,2);
    }else{
        assert.equal(a.state.depth,3);
        assert.equal(report.stats.created,2);
        assert.match(w.document.getElementById('pilotStats').textContent,/[1-9]\d* kills/);
    }
    assert.equal(w.localStorage.getItem('dungeon-progress-v1'),null);
    assert.deepEqual(g.errors,[]);
});
