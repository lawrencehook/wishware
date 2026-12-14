const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const Teams=require('../arena-teams.js'),Sim=require('../arena-sim.js');
const ids=[0,9,29,54,89,102,104,140,154,157,166,184];

test('balanced samples place every monster in every slot equally often without duplicates',()=>{
    for(const format of ['2v2','3v3','5v5','1v3']){
        const fixtures=[...Teams.schedule({format,games:36})];
        const slots=fixtures[0].ids.length;
        const blocks=format==='1v3'?36:Math.ceil(36/slots);
        assert.equal(fixtures.length,blocks*185);
        const visits=Array.from({length:185},()=>Array(slots).fill(0));
        for(const match of fixtures){
            assert.equal(new Set(match.ids).size,slots);
            match.ids.forEach((id,i)=>visits[id][i]++);
        }
        assert.ok(visits.every(row=>row.every(n=>n===blocks)));
    }
    assert.throws(()=>[...Teams.schedule({format:'4v8'})]);
    assert.throws(()=>Teams.run({ids:[0,0,1,2],format:'2v2'}));
    assert.throws(()=>Teams.run({ids:[0,1,2],format:'2v2'}));
});
test('worker records team results, tactical averages and replayable partners with stable Elo',()=>{
    const options={format:'3v3',ids,games:12,seed:123};
    const messages=[];
    let clock=0;
    const context=vm.createContext({
        performance:{now:()=>clock+=100},
        postMessage:data=>messages.push(structuredClone(data)),
        importScripts(...files){
            for(const file of files){
                vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),context,{filename:file});
            }
        }
    });
    context.self=context;
    context.importScripts('arena-team-worker.js');
    context.onmessage({data:options});
    const result=messages.pop(), expected=Teams.run(options);
    assert.ok(messages.length>0&&messages.every(m=>m.done<m.total&&!m.rows));
    assert.deepEqual(result.rows,expected.rows);
    assert.equal(result.rows.length,ids.length);
    assert.equal(result.done,24);
    assert.equal(result.compositions.reduce((sum,r)=>sum+r.wins+r.losses,0),48);
    assert.equal(result.rows.reduce((sum,r)=>sum+r.wins,0),72);
    for(const row of result.rows){
        assert.equal(row.wins+row.losses,12);
        assert.equal(row.partners.reduce((sum,p)=>sum+p.wins+p.losses,0),24);
        for(const stat of ['elo','seconds','damage','healing','prevented','control','interrupts','survival','attention'])
            assert.ok(Number.isFinite(row[stat])&&row[stat]>=0);
        const p=row.partners[0], m=p.match;
        assert.ok(Number.isFinite(p.lift));
        assert.equal(m.ids.indexOf(p.id)<m.split,m.ids.indexOf(row.id)<m.split);
        const s=Sim.create(m.ids,m.seed,true,m.split);
        while(s.winner===null)Sim.step(s);
        assert.equal(s.winningTeam,m.winner);
    }
});
test('1v3 ranks solo and mob performance separately',()=>{
    const {rows,mobs,total}=Teams.run({format:'1v3',ids,games:4,seed:421});
    assert.equal(total,48);
    for(const board of [rows,mobs]){
        assert.ok(Math.abs(board.reduce((s,r)=>s+r.elo,0)/ids.length-1500)<=.5);
        for(const row of board){
            assert.equal(row.wins+row.losses,board===rows?4:12);
            assert.equal(row.partners.length===0,board===rows);
        }
    }
    assert.equal(rows.reduce((a,r)=>a+r.wins,0)+mobs.reduce((a,r)=>a+r.wins,0)/3,total);
});

test('default sampled formats credit 100 trials per rated monster even in incomplete blocks',()=>{
    for(const format of ['2v2','3v3','5v5','1v3','hero']){
        const result=Teams.run({ids,format});
        assert.equal(result.games,100);
        for(const row of [...result.rows,...result.mobs])assert.equal(row.wins+row.losses,100,format);
    }
});
