const test=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');

test('Twin Moons introduces a lone lookout, then only lookouts and sentinels before the guardian',()=>{
    for(let i=0;i<100;i++){
        const run=new Run(Floor.create('opening-'+i,1),1);
        const first=run.enemies[0];
        assert.equal(first.tier,'wanderer');
        assert.ok(!first.partner);
        run.update(.05,{x:first.x+1,z:first.z});
        assert.ok(first.alert>0&&!first.signal);
        assert.equal(run.enemies.filter(e=>e.tier==='guardian').length,1);
        assert.ok(run.enemies.some(e=>e.tier==='sentinel'));
        const chest=run.chests.find(c=>c.guarded);
        assert.ok(run.openChest(chest));
        const guards=chest.guards.map(id=>run.enemies.find(e=>e.id===id).tier);
        assert.deepEqual(guards.sort(),['sentinel','wanderer']);
        for(const e of run.enemies){
            assert.ok(['wanderer','sentinel','guardian'].includes(e.tier),'seed '+i+' spawned '+e.tier);
            assert.ok(!e.pattern,'seed '+i+' spawned a lineage');
        }
    }
});

test('breaking sight interrupts the lookout and forces a fresh signal before a sentinel investigates',()=>{
    const run=new Run(Floor.create('intro',1),1);
    run.enemies.length=0;
    // On the west bridge the player is inside lookout range but outside sentinel range.
    const lookout=run.spawn('wanderer',[20,32]);
    const sentinel=run.spawn('sentinel',[23,32]);
    const player={x:19*3.2,z:32*3.2};
    const advance=n=>{for(let i=0;i<n;i++)run.update(.05,player)};
    advance(11);
    assert.ok(lookout.signal>run.time);
    assert.ok(!sentinel.search);
    const clear=run.clearLine.bind(run);
    run.clearLine=(a,b)=>a!==player&&b!==player&&clear(a,b);
    advance(6);
    assert.ok(!lookout.signal);
    run.clearLine=clear;
    advance(11);
    assert.ok(lookout.signal>run.time);
    assert.ok(!sentinel.search);
    assert.ok(!run.drainEvents().some(e=>e.type==='rally'));
    advance(12);
    assert.deepEqual(run.drainEvents().filter(e=>e.type==='rally'),[
        {type:'rally',id:lookout.id,ally:sentinel.id}
    ]);
    assert.deepEqual(sentinel.search.goal,[19,32]);
    assert.equal(sentinel.alert,0);
});

for(const depth of [8,14]){
    test('F'+depth+' places a connected pair of Rushwicks that respond to a distant hit',()=>{
        for(let i=0;i<100;i++){
            const seed='den-'+i;
            const run=new Run(Floor.create(seed,depth),depth);
            const pack=run.enemies.filter(e=>e.pack);
            assert.ok(pack.length>=2,seed+' placed '+pack.length+' pups');
            assert.ok(pack.every(e=>e.model===4&&e.pattern));
            const target=pack.find(a=>pack.some(b=>a!==b&&Math.hypot(a.x-b.x,a.z-b.z)<=13&&run.clearLine(a,b)));
            assert.ok(target,seed+' placed isolated pups');
            const [x,z]=run.maze.start;
            const source={x:x*3.2,z:z*3.2};
            assert.ok(Math.hypot(target.x-source.x,target.z-source.z)>target.notice);
            run.hurtEnemy(target,1,false,source);
            assert.ok(target.alert>0);
            const allies=pack.filter(e=>e!==target&&e.search);
            assert.ok(allies.length>0,seed+' failed to rally');
            for(const ally of allies){
                assert.deepEqual(ally.search.goal,[x,z]);
                assert.equal(ally.alert,0);
            }
            run.hurtEnemy(target,1,false,source);
            assert.deepEqual(run.drainEvents().filter(e=>e.type==='pack'),[
                {type:'pack',id:target.id,count:allies.length}
            ]);
        }
    });
}
