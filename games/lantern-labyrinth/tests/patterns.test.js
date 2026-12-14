const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {Run}=require('../combat.js');
const Maze=require('../maze.js');
const patterns=require('../patterns.js');
function hall(){
    const grid=Array.from({length:25},(_,z)=>Array.from({length:25},(_,x)=>+(x===0||z===0||z===24||x===24)));
    grid.blocked=new Set();
    return new Run({grid,seed:'training',warehouse:true,start:[12,16],exit:[12,23],rooms:[]},1);
}
test('the simulation and board agree on all roster names, IDs, and unlock floors',()=>{
    const ctx=vm.createContext({window:{}});
    for(const file of ['monsters','lineages','roster'])vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../design/'+file+'.js'),'utf8'),ctx);
    assert.equal(patterns.families.length,37);
    for(const f of patterns.families){
        const row=ctx.window.lineages.find(r=>+r.id.slice(-2)===f.model);
        assert.equal(f.floor,row.floor);
        assert.deepEqual(f.names,Array.from(row.stages,s=>s.name));
        assert.equal(new Set(f.scores.map(s=>s.join('.'))).size,5);
    }
});
test('each study plays a complete score and stays in bounds',()=>{
    for(const f of patterns.families)for(let rank=1;rank<=5;rank++){
        const run=hall();
        const e=run.spawnStudy(f.model,rank,[12,12]);
        const p={x:e.x,z:e.z+2};
        const notes=[];
        assert.match(patterns.describe(f.model,rank),/\w+/);
        let last;
        for(let i=0;i<550 && !e.sequence;i++){
            run.health=run.maxHealth;
            run.update(.04,p);
            assert.ok(run.canStand(e.x,e.z,e.radius),e.name);
            if(e.tell && last!==e.tell){
                assert.ok(e.tell.duration>=.5 && e.tell.radius>e.tell.inner);
                assert.ok(Number.isFinite(e.tell.x+e.tell.z));
                notes.push(e.tell.word);last=e.tell;
            }
        }
        if(e.pattern)assert.deepEqual(notes,f.scores[rank-1],e.name+' attack score');
        assert.equal(run.enemies.length,1);
    }
});
test('training keeps targets still, cooldowns advance and no replacements arrive',()=>{
    const run=hall(),p={x:32,z:32};
    run.passive=true;
    const e=run.spawnStudy(4,4,[10,11]);
    run.spawnStudy(37,1,[10,9]);
    assert.equal(run.sealed,false);
    run.shoot({...p,y:.62},{x:0,y:0,z:1});
    for(let i=0;i<600;i++)run.update(.05,p);
    assert.equal(e.x,32);assert.equal(e.z,35.2);
    assert.ok(e.health<e.maxHealth && e.health>0);
    assert.equal(run.enemies.length,2);
    assert.equal(run.health,run.maxHealth);
    assert.equal(run.cooldown,0);
    assert.equal(e.tell,null);
    run.passive=false;
    for(let i=0;i<20;i++)run.update(.05,p);
    assert.ok(e.sequence||e.tell||e.dash||e.beat);
});
test('interrupting or losing sight cancels a timed mark, jumps clear low lines',()=>{
    const run=hall(),e=run.spawnStudy(5,1,[10,10]);
    const p={x:32,z:36};
    e.attack=0;run.update(.04,p);
    assert.ok(e.tell.lane && e.tell.low);
    assert.ok(patterns.inside(e.tell,p));
    assert.ok(!patterns.inside(e.tell,{...p,y:.5}));
    assert.ok(!patterns.inside(e.tell,{...p,x:40}));
    run.hurtEnemy(e,1);
    assert.ok(!e.tell);
    e.stagger=e.attack=0;run.update(.04,p);
    assert.ok(e.tell);
    run.maze.grid.blocked.add('10,11');
    run.update(.04,p);
    assert.ok(!e.tell);
    assert.equal(run.health,run.maxHealth);
});
test('campaign introduces the newest family, respects debuts and budgets advanced rigs',()=>{
    for(const depth of [1,2,4,5,10,15,23,34,51,70,88,125]){
        const maze=Maze.dungeon(31,'roster-'+depth,depth);
        const run=new Run(maze,depth);
        const expected=patterns.bag(depth,maze.seed)[0];
        assert.ok(run.enemies.some(e=>e.model===expected.model),depth);
        assert.ok(run.enemies.filter(e=>e.pattern).length<=10);
        assert.ok(run.enemies.every(e=>patterns.families[e.model-1].floor<=depth));
        if(depth>=5)assert.equal(run.enemies.find(e=>e.tier==='guardian').rank,Math.min(5,1+Math.floor((depth-1)/4)));
    }
});

test('committed elite attacks resist body hits but headshots and Chime interrupt',()=>{
    const run=hall(),e=run.spawnStudy(4,4,[10,10]),p={x:32,z:34};
    e.attack=0;run.update(.02,p);
    assert.ok(e.tell);
    run.hurtEnemy(e,1);
    assert.ok(e.tell);
    run.hurtEnemy(e,1,true);
    assert.equal(e.tell,null);
    e.attack=e.stagger=0;
    run.update(.02,p);
    assert.ok(e.tell);
    require('../arts.js').perform(run,'pulse',p,0);
    run.update(.02,p);
    assert.equal(e.tell,null);
    assert.ok(e.stagger>1);
});

test('a frog pulls only when the tongue lands and damage is accepted',()=>{
    for(const guarded of [true,false]){
        const run=hall(),e=run.spawnStudy(6,3,[12,12]),p={x:e.x,z:e.z+6};
        if(guarded)run.hitGraceUntil=12;
        patterns.start(e,patterns.families[5],p,6);
        patterns.act(run,e,1,p,true,6);
        if(guarded)assert.equal(run.tonguePull,undefined);
        else{
            assert.equal(run.tonguePull.x,0);
            assert.ok(Math.abs(run.tonguePull.z+1.44)<1e-6);
            assert.equal(run.tonguePull.end,run.time+.25);
        }
    }
});
