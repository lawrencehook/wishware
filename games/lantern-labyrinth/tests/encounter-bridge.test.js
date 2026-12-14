const test=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');

test('gallery fissure runs along the bridge, leaving both flanks safe and never tracking a dodge',()=>{
    const run=new Run(Floor.create('east-bank',1),1);
    const e=run.enemies.find(a=>a.tier==='sentinel'&&a.patrol[0]===34);
    const player={x:30*3.2,z:32*3.2};
    e.attack=0;
    assert.ok(run.supportFire(e,player,Math.hypot(e.x-player.x,e.z-player.z)));
    assert.equal(run.fire.kind,'Fissure');
    assert.ok(run.inFire({...player,x:player.x+3}));
    for(const side of [-1,1])assert.ok(!run.inFire({...player,z:player.z+side*1.5}));
});

test('the first bridge stops unattended arrow fire across 100 maps even without the guardian',()=>{
    const {runPair}=require('../dungeon-trials-worker');
    for(const noBoss of [false,true]){
        const escapes=[];
        for(let seed=0;seed<100;seed++){
            const {spam}=runPair(1,seed,noBoss);
            if(spam.clear||spam.timeout||spam.blocked)escapes.push(seed);
        }
        assert.deepEqual(escapes,[],noBoss?'Patrol only':'Full floor');
    }
});
