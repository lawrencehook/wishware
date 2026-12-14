const {test}=require('node:test');
const assert=require('node:assert/strict');
const Sim=require('../arena-sim');
const fs=require('node:fs'),vm=require('node:vm');

test('every evolution can isolate each combo beat, hit a stationary target and finish recovery',()=>{
    let count=0;
    for(let id=0;id<185;id++){
        const abilities=Sim.abilities(id);
        assert.ok(abilities.length);
        for(const {word,index} of abilities){
            const s=Sim.demonstration(id,index),e=s.fighters[0];
            assert.equal(e.tell.word,word);
            assert.ok(Number.isFinite(e.tell.duration));
            while(s.time<s.castSeconds+.9)Sim.step(s);
            assert.ok(e.hits>0,word);
            assert.equal(e.uses,1);
            assert.ok(!e.tell&&!e.dash);
            assert.ok(s.fighters.slice(1).every(f=>!f.uses));
            count++;
        }
    }
    assert.equal(count,452);
});

test('stress fixtures preserve the Ranger and normal match and replay the sampled results',()=>{
    const results=[],self={postMessage:m=>results.push(m)};
    vm.runInNewContext(fs.readFileSync(require.resolve('../arena-limits-worker.js'),'utf8'),
        {self,ArenaSim:Sim,MazeWorld:require('../maze'),DungeonPatterns:require('../patterns'),importScripts(){}});
    self.onmessage();
    assert.equal(results.length,6);
    assert.ok(results.at(-1).done);
    assert.equal(results.at(-1).fights,4200);
    for(const row of results)for(const cell of row.cells){
        assert.equal(!!cell.examples[0],cell.losses<row.total);
        assert.equal(!!cell.examples[1],cell.losses>0);
        cell.examples.forEach(({ids,seed,factor,windup,hp,seconds},team)=>{
            const s=Sim.trial(ids,seed,true,factor,windup);
            const normal=Sim.create(ids,seed,true,1);
            assert.deepEqual(s.fighters[0],normal.fighters[0]);
            assert.equal(s.fighters.length,cell.n+1);
            assert.equal(s.fighters[1].speed,normal.fighters[1].speed*factor);
            while(s.winner===null)Sim.step(s);
            assert.equal(s.winningTeam,team);
            assert.equal(s.time,seconds);
            assert.equal(s.fighters[0].hp,hp);
        });
    }
});
