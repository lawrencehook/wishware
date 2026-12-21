const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');
const Ledger=require('../village-ledger');

test('the four well visits share a view, keep genuine project states and never replace the arrival flow',()=>{
    const save={highestDepth:8,coins:112};
    for(const [start,pick,found] of [['',-1,false],['&homecoming=1',-1,true],
        ['&homecoming=1&built=0',0,true],['&homecoming=1&built=1',1,true]]){
        const g=openGame({query:'?moment=well'+start+'#playtest',town:true,saved:save});
        try{
            assert.deepEqual(g.errors,[]);
            const {api,window:w}=g;
            assert.equal(w.document.getElementById('play').textContent,'Visit the well');
            api.start();
            const {combat:r,depth,phase}=api.state;
            assert.equal(depth,0);
            assert.equal(phase,'playing');
            assert.equal(Ledger.found(r.heritage,0),found);
            assert.equal(Ledger.choices(r.heritage)[0],pick);
            assert.ok(Math.abs(api.position.x-20)<.01&&Math.abs(api.position.z-23.23)<.01);
            assert.deepEqual(g.errors,[]);
            assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')),save);
            assert.equal(w.localStorage.length,1);
        }finally{g.window.close()}
    }
    const g=openGame({query:'?homecoming=1#playtest',town:true});
    try{
        g.api.start();
        assert.equal(g.api.state.phase,'village');
    }finally{g.window.close()}
});
