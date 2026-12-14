const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('../arena-sim.js'),P=require('../patterns.js');

function finishCast(s,e){
    for(let i=0;e.tell&&i<100;i++)S.step(s);
    assert.equal(e.tell,null);
}
test('manual casts use live geometry, snapshot the target and refuse invalid cues',()=>{
    for(let rank=1;rank<=5;rank++){
        const moves=S.frogMoves(rank);
        assert.deepEqual(moves.map(m=>m.word),P.families[5].scores[rank-1]);
        for(const m of moves){
            assert.ok(m.name&&m.description&&m.counter);
            const s=S.create([24+rank,34,16,87],10,true,2);
            const [e,ally,opponent]=s.fighters;
            for(const f of s.fighters)f.attack=10;
            assert.equal(S.setFrogAI(s,1,'manual'),false);
            assert.equal(S.setFrogAI(s,0,'missing'),false);
            assert.ok(S.setFrogAI(s,0,'manual'));
            assert.equal(S.frogCast(s,0,m.word,ally.index),false);
            assert.equal(S.frogCast(s,0,'constructor',opponent.index),false);
            assert.ok(S.frogCast(s,0,m.word,opponent.index));
            assert.equal(S.frogCast(s,0,m.word),false);
            const {word,x,z,duration}=e.tell;
            assert.equal(word,m.word);
            assert.ok(duration>=.52);
            opponent.z+=2;
            S.step(s);
            assert.equal(e.tell.x,x);
            assert.equal(e.tell.z,z);
            finishCast(s,e);
            for(let j=0;j<30;j++)S.step(s);
            assert.equal(e.uses,1);
            assert.equal(ally.taken,0);
            if(m.word==='choir')assert.ok(ally.ward);
        }
    }
});

test('prediction leads an observed runner, basic tracks only the current position',()=>{
    for(const mode of ['basic','tactical','predictive','cooperative']){
        const s=S.create([27,17],4),[e,p]=s.fighters;
        S.setFrogAI(s,0,mode);
        e.attack=.3;p.attack=99;p.posted=true;
        for(let i=0;i<8;i++){
            p.z+=.1;
            S.step(s);
        }
        p.posted=false;
        e.attack=0;
        S.step(s);
        assert.equal(e.tell.word,'tongue');
        const leading=mode==='predictive'||mode==='cooperative';
        assert.equal(e.intent==='Lead the moving target',leading);
        assert.equal(e.tell.z>1.25,leading);
    }
});

test('froglet jumps a low wave while a tadpole stays rooted',()=>{
    for(const id of [25,26]){
        const s=S.create([id,27],3),[e,p]=s.fighters;
        e.attack=1;
        assert.ok(S.frogCast(s,1,'thorn',0));
        p.tell.remaining=.15;
        for(let i=0;i<5;i++)S.step(s);
        if(id===26){
            assert.equal(e.action,'Hop');
            assert.ok(e.y>.4);
            assert.equal(e.taken,0);
            assert.ok(s.events.some(ev=>ev.kind==='dodge'&&ev.word==='hop'));
        }else assert.ok(e.taken>0);
    }
});

test('a coordinated call targets the midpoint of nearby rivals and protects a wounded ally',()=>{
    const s=S.create([28,29,25,25],14,true,2);
    const [e,ally,a,b]=s.fighters;
    ally.hp-=30;ally.attack=a.attack=b.attack=20;
    e.attack=0;
    S.step(s);
    assert.equal(e.tell.word,'choir');
    assert.equal(e.tell.z,(a.z+b.z)/2);
    assert.equal(e.intent,'Catch two rivals in the chorus');
    finishCast(s,e);
    assert.ok(ally.ward&&a.taken&&b.taken);
});
