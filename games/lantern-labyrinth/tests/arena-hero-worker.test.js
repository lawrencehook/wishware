const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const Teams=require('../arena-teams.js'),Sim=require('../arena-sim.js');

test('hero fixtures rotate all forms fairly, with a fixed hero and three unique monsters',()=>{
    const appearances=Array.from({length:185},()=>[0,0,0]);
    let total=0;
    for(const match of Teams.schedule({format:'hero',games:36,seed:19})){
        assert.equal(match.ids[0],185);
        assert.equal(new Set(match.ids).size,4);
        assert.equal(match.split,1);
        match.ids.slice(1).forEach((id,i)=>appearances[id][i]++);
        total++;
    }
    assert.equal(total,2220);
    assert.ok(appearances.every(visits=>visits.every(n=>n===12)));
});
test('hero worker scores monsters by win rate and replays each sampled role composition',()=>{
    const options={ids:[0,28,61,89,124,154,183,184],seed:31,games:9};
    const messages=[];
    const context=vm.createContext({
        performance,postMessage:data=>messages.push(structuredClone(data)),
        importScripts(...files){
            for(const file of files)
                vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),context,{filename:file});
        }
    });
    context.self=context;
    context.importScripts('arena-hero-worker.js');
    context.onmessage({data:options});
    const {hero,format,rows,total,mobs,compositions}=messages.pop();
    assert.equal(format,'hero');
    assert.equal(hero.id,185);
    assert.equal(hero.wins+hero.losses,total);
    assert.equal(total,24);
    assert.equal(rows.length,options.ids.length);
    assert.equal(rows,mobs);
    assert.ok(rows.every((r,i)=>r.wins+r.losses===9&&(!i||rows[i-1].wins>=r.wins)));
    assert.equal(rows.reduce((sum,r)=>sum+r.wins,0),hero.losses*3);
    assert.equal(compositions.reduce((sum,r)=>sum+r.wins+r.losses,0),total);
    for(const {ids,match} of compositions){
        assert.deepEqual(ids,match.ids.slice(1));
        const state=Sim.create(match.ids,match.seed,true,match.split);
        assert.ok(!state.fighters[0].elite);
        while(state.winner===null)Sim.step(state);
        assert.equal(state.winningTeam,match.winner);
    }
});
