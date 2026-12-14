const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');

function sentinelScene(check){
    const game=openGame({motion:true,opening:1});
    try{
        const {api}=game,{combat,world}=api.state;
        const enemy=combat.enemies.find(e=>e.model===35);
        combat.enemies=[enemy];
        enemy.x=api.position.x;
        enemy.z=api.position.z-22;
        function look(yaw){
            api.setHeading(yaw,0);
            api.updateCamera(0);
            api.syncCombat();
            return world.children.find(o=>o.userData.strikeTarget===enemy);
        }
        check({api,combat,enemy,look});
        assert.deepEqual(game.errors,[]);
    }finally{game.window.close()}
}

test('hidden rigs sleep, then refresh pose and facing immediately on a fast camera turn',()=>{
    sentinelScene(({combat,enemy,look})=>{
        const object=look(0),rig=object.userData;
        const pose=rig.step;
        let poses=0;
        rig.step=(...args)=>{poses++;pose(...args)};
        enemy.x+=1;
        enemy.heading+=1.6;
        combat.time+=.12;
        assert.equal(look(Math.PI).visible,false);
        assert.equal(poses,0);
        rig.nextPose=combat.time+.08;
        assert.equal(look(0),object);
        assert.ok(object.visible);
        assert.equal(poses,1);
        assert.equal(object.position.x,enemy.x);
        assert.equal(object.rotation.y,enemy.heading);
        assert.equal(rig.motion.turn,0);
        assert.equal(rig.motion.side,0);
        assert.ok(rig.body.children[0].skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
        look(Math.PI);
        combat.enemies=[];
        assert.equal(look(Math.PI),undefined);
        assert.equal(object.parent,null);
    });
});

test('close enemies and distant attack warnings survive camera culling',()=>{
    sentinelScene(({api,enemy,look})=>{
        enemy.z=api.position.z+8;
        assert.ok(look(0).visible);
        enemy.z+=12;
        assert.equal(look(0).visible,false);
        enemy.chargePhase='windup';
        enemy.chargeClock=.5;
        const warning=look(0);
        assert.ok(warning.visible&&warning.userData.rushLane.visible);
        enemy.chargePhase='idle';
        assert.equal(look(0).visible,false);
        assert.ok(look(Math.PI).visible);
        assert.equal(warning.userData.rushLane.visible,false);
        enemy.z+=25;
        assert.equal(look(Math.PI).visible,false);
    });
});
