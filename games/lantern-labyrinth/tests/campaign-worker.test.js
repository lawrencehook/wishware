const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {trial,aggregate}=require('../campaign-worker');
test('the campaign worker reproduces the same seed from the replay engine without storage',()=>{
    const rows=[];
    const root=vm.createContext({
        postMessage(r){rows.push(JSON.parse(JSON.stringify(r)))},
        importScripts(...files){
            for(const f of files)vm.runInContext(fs.readFileSync(require.resolve('../'+f),'utf8'),root,{filename:f});
        }
    });
    root.importScripts('campaign-worker.js');
    root.onmessage({data:{build:'melee',goal:2,start:99}});
    assert.deepEqual(rows,[trial({seed:99,build:'melee',goal:2})]);
    const pinned={build:'population',goal:2,player:7,rule:'shop'};
    root.onmessage({data:{...pinned,start:99}});
    assert.deepEqual(rows[1],trial({...pinned,seed:99}));
});
test('rare recoveries stay visible in the Overview snapshot',()=>{
    const report=aggregate(Array.from({length:100},(_,seed)=>({seed,deaths:Number(seed===80),highestDepth:15,success:true,
        seconds:seed+600,chests:4,spent:231,attempt:3,archeryLevel:20})));
    assert.equal(report.deaths,1);
    assert.equal(report.recovered,80);
    assert.equal(report.n,100);
    assert.equal(report.wins,100);
});
