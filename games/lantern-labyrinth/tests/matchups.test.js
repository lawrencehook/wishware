const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const Sim=require('../arena-sim'),catalog=require('../ranger-builds');
function run(models,builds=catalog.builds){
    const rows=[],self={postMessage:row=>rows.push(row)};
    vm.runInNewContext(fs.readFileSync(require.resolve('../matchups-worker.js'),'utf8'),{
        self,importScripts(){},DungeonPatterns:require('../patterns'),ArenaSim:Sim,RangerBuilds:{...catalog,builds}
    });
    self.onmessage({data:{models}});
    return JSON.parse(JSON.stringify(rows));
}
test('paired trials are independent of catalog order and replay the correct winning side',()=>{
    const rows=run([6]);
    assert.equal(rows.length,5);
    const reverse=run([6],[...catalog.builds].reverse());
    for(const [i,row] of rows.entries()){
        assert.equal(row.id,25+i);
        assert.equal(row.trials,100);
        assert.equal(row.done,i+1);
        assert.deepEqual(row.results,reverse[i].results.reverse());
        for(const r of row.results){
            assert.ok(r.seed>=19&&r.seed<=118&&r.wins>=r.knockouts&&r.wins<=100);
            const s=Sim.create([185,row.id],r.seed,true,1,r.build);
            while(s.winner===null)Sim.step(s);
            assert.equal(s.winningTeam,r.wins?0:1);
        }
    }
    assert.equal(run([6,6])[0].type,'error');
});
test('the explicit baseline is identical to the original default for all paired seeds',()=>{
    for(let seed=19;seed<=118;seed++){
        const original=Sim.create([185,27],seed,true,1);
        const baseline=Sim.create([185,27],seed,true,1,'baseline');
        while(original.winner===null)Sim.step(original);
        while(baseline.winner===null)Sim.step(baseline);
        assert.deepEqual(baseline.events,original.events);
        assert.deepEqual(baseline.fighters,original.fighters);
    }
});
test('100 Ranger trials per cell expose a real tradeoff between two pieces of equipment',()=>{
    const rows=run([6,31],catalog.builds.filter(b=>['ranger','duelist'].includes(b.id)));
    const advantage=row=>row.results.find(r=>r.build==='ranger').wins-row.results.find(r=>r.build==='duelist').wins;
    assert.ok(advantage(rows[2])>0);
    assert.ok(advantage(rows[7])<0);
});
