'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('../progress');
const Story=require('../campaign');

test('the dawn ticket and height marks belong to the journal floors that unlock them',()=>{
    assert.match(Story.journal(6),/ticket for a crossing at dawn/);
    assert.match(Story.journal(13),/height is marked on a beam/);
    const read=(keepsakes,depth)=>P.heritage({keepsakes},depth).keepsakes;
    assert.equal(read('01',5),undefined);
    assert.equal(read('01',6),'0-');
    assert.equal(read('-1',12),undefined);
    assert.equal(read('-1',13),'-1');
    assert.equal(read('10',13),'10');
    for(const bad of [undefined,null,0,11,[],['0','1'],{},'','--','1','2-','00-','01\n'])
        assert.equal(read(bad,30),undefined);
});

test('independent optional keepsakes survive save and restore without changing the economy',()=>{
    const older={found:31,works:[1,2,5,7,9],credit:2,pack:'thread',pages:3171,council:'011',room:'family',roomAt:2};
    assert.deepEqual(P.heritage(older,30),older);
    const storage={getItem(){return this.value},setItem(key,value){this.value=value}};
    for(const first of ['-','0','1'])for(const second of ['-','0','1']){
        const keepsakes=first+second;
        const hero={highestDepth:30,heritage:keepsakes==='--'?older:{...older,keepsakes}};
        assert.ok(P.write(storage,hero));
        assert.deepEqual(P.read(storage).heritage,hero.heritage);
    }
    assert.deepEqual(P.heritage({keepsakes:'11',credit:2},13),{
        found:0,works:[],pack:'',credit:0,keepsakes:'11'
    });
});
