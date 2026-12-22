const {test}=require('node:test');
const assert=require('node:assert/strict');
const {apply,run,compare}=require('../economy-study');
const {create,step}=require('../economy');
test('paired outcomes reproduce scheduled actions, end states and skipped investments',()=>{
    const plan=[{key:'irrigation',day:0},{key:'loom',day:0},{key:'bakery',day:0},{key:'road',day:30},{key:'tax',day:50,value:.19}];
    const {pairs,metrics}=compare(plan,plan.slice(0,3),180);
    assert.equal(pairs.length,100);
    for(const {seed,a,b} of pairs){
        assert.equal(b.skipped,0);
        const village=create(seed);
        let missed=0;
        for(let d=0;d<180;d++){
            for(const item of plan)if(item.day===d&&!apply(village,item))missed++;
            step(village);
        }
        assert.equal(a.skipped,missed);
        assert.equal(a.treasury,village.treasury);
        assert.equal(a.population,village.population);
        assert.ok(Object.values(a).every(Number.isFinite));
    }
    assert.equal(metrics.gdp.higher,pairs.filter(({a,b})=>a.gdp>b.gdp+1e-7).length);
    assert.ok(metrics.gdp.low<=metrics.gdp.high);
    assert.deepEqual(run(0,plan,180),pairs[0].a);
});
test('identical plans give zero differences, including tax and policy changes',()=>{
    const plan=[{key:'mill',day:2},{key:'tax',value:.18,day:4},{key:'reserve',day:40,value:true}];
    const {metrics}=compare(plan,plan,180);
    for(const m of Object.values(metrics))assert.deepEqual([m.delta,m.low,m.high,m.higher,m.lower],[0,0,0,0,0]);
});
