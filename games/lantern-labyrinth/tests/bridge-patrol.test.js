const test=require('node:test');
const assert=require('node:assert/strict');
const {Run,MARK_DELAY}=require('../combat');
const Floor=require('../campaign-floor');
const Arts=require('../arts');
const Coach=require('../combat-coach');
const CELL=3.2;

function onDeck(east=false){
    const run=new Run(Floor.create('rowan-1',1),1);
    const scarab=run.enemies.find(e=>e.crossing&&(e.patrol[0]>30)===east);
    // Three cells up the approach from the near end of each patrol.
    const player={x:(Math.min(scarab.patrol[0],scarab.crossing[0])-3)*CELL,y:0,z:32*CELL};
    assert.ok(run.clearLine(player,scarab));
    run.enemies=[scarab];
    run.pastOpening=true;
    scarab.attack=0;
    run.provoke(scarab,[Math.round(player.x/CELL),32]);
    run.update(1/30,player);
    return {player,scarab,run};
}

test('the patrols cover both bridge approaches and leave a short retreat',()=>{
    for(const east of [false,true]){
        const {player,run}=onDeck(east);
        const f=run.fire;
        assert.equal(f.kind,'Fissure');
        assert.equal(f.next,run.time+MARK_DELAY);
        assert.equal(f.pulses,3);
        assert.ok(run.inFire(player));
        assert.match(Coach.laneHint(run,player),/Chime/);
        assert.ok(run.inFire({x:player.x+8,z:player.z}));
        assert.ok(!run.inFire({x:player.x-4,z:player.z}));
    }
});

test('a half-second reaction and a short sidestep escape the entire warning',()=>{
    for(const east of [false,true])for(const side of [-1,1]){
        const {run,player,scarab}=onDeck(east);
        const f=run.fire,x=f.x,z=f.z;
        run.hurtEnemy(scarab,scarab.health,true,player);
        for(let i=0;i<90;i++){
            if(i>=15&&i<24)player.z+=side*run.speed/30;
            assert.ok(run.canStand(player.x,player.z,.32));
            run.update(1/30,player);
            if(run.fire){
                assert.equal(run.fire,f);
                assert.equal(f.x,x);
                assert.equal(f.z,z);
            }
        }
        assert.equal(run.fire,null);
        assert.equal(run.health,run.maxHealth);
    }
});

test('Chime reflects the same three strikes that a stationary player takes',()=>{
    for(const useChime of [false,true]){
        const {run,player,scarab}=onDeck();
        const stored=run.fire.damage*run.fire.pulses;
        if(useChime){
            assert.ok(Arts.perform(run,'pulse',player,0));
            assert.equal(run.fire,null);
            assert.equal(scarab.maxHealth-scarab.health,stored);
        }else{
            run.hurtEnemy(scarab,scarab.health,true,player);
            for(let i=0;i<90;i++)run.update(1/30,player);
            assert.equal(run.health,run.maxHealth-stored);
        }
    }
});
