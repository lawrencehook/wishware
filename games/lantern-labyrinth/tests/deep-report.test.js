const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../campaign-pilot');
const {report}=require('../design/deep-report');

test('the campaign keeps the original arrival goals and adds clearing floor 30',()=>{
    for(const goal of [2,10,15,31])assert.equal(create({goal}).goal,goal);
    for(const goal of [0,1,15.5,16,29,30,32])assert.throws(()=>create({goal}),RangeError);
});

test('deep report separates initial fights, repeat clears and the checkpoint shop',()=>{
    const rows=Array.from({length:100},(_,seed)=>{
        const kit={bow:11,vitality:8,mastery:33,hp:290,maxHealth:290};
        const arrival={kit,time:610.9};
        const first={time:627.5,field:'kit-'+seed,kit:{...kit,bow:seed<50?15:17},seconds:30,
            damage:seed?0:290,won:seed!==0,purchases:seed<50?4:6,spent:1200,metres:115};
        const loss=seed?null:{seed,at:650,cause:'Sentinel'};
        return {seed,won:false,arrival,attempts:5,purchases:4,deaths:seed?0:1,
            floors:{15:{arrival,first,loss,cleared:true,deaths:seed?0:1}}};
    });
    const fixed=rows.map(({seed,arrival})=>({seed,arrival,floors:{},deaths:0}));
    fixed[1].floors[15]={arrival:fixed[1].arrival,deaths:0,cleared:false};
    fixed[3].floors[15]={...rows[0].floors[15],loss:{seed:3,at:630,cause:'Undertow'}};
    const {results}=report(rows,fixed);
    const [f15,f16]=results;
    assert.equal(results.length,16);
    assert.equal(f15.before.bow,11);
    assert.equal(f15.kit.bow,16);
    assert.equal(f15.firstWins,99);
    assert.equal(f15.clears,100);
    assert.equal(f15.purchases,5);
    assert.equal(f15.noBuyReached,2);
    assert.equal(f15.noBuyAttempted,1);
    assert.equal(f15.noBuyFirstWins,0);
    assert.equal(f15.noBuyDeaths,1);
    assert.deepEqual(f15.noBuyExample,{seed:3,at:610,field:'kit-0'});
    assert.deepEqual(f15.noBuyLoss,{seed:3,at:630,cause:'Undertow'});
    assert.equal(f15.untouched,99);
    assert.equal(f15.damage,2.9);
    assert.deepEqual(f15.example,{seed:16,at:610,field:'kit-16'});
    assert.deepEqual(f15.loss,{seed:0,at:650,cause:'Sentinel'});
    assert.equal(f16.kit,null);
    assert.equal(f16.damage,null);
    assert.equal(f16.example,null);
    assert.equal(f16.noBuyReached,0);
    assert.equal(f16.noBuyExample,null);
    assert.equal(f16.noBuyLoss,null);
    fixed[3].arrival={};
    assert.throws(()=>report(rows,fixed),/Different pre-shop history/);
});
