const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press,THREE}=require('./harness');
const key='dungeon-progress-v1';
test('all 185 portraits lead to their own occupied pad, with a bounded number of nearby rigs',()=>{
    const game=openGame({warehouse:true,motion:true,saved:{version:1,coins:55,highestDepth:15}});
    try{
        const {api,window}=game,doc=window.document;
        const save=window.localStorage.getItem(key);
        assert.equal(api.state.phase,'roster');
        const {world,combat}=api.state;
        assert.equal(combat.coins,0);
        const buttons=[...doc.querySelectorAll('.shelf button')];
        assert.equal(buttons.length,185);
        assert.equal(combat.enemies.length,185);
        assert.equal(new Set(combat.enemies.map(e=>e.x+','+e.z)).size,185);
        assert.equal(new Set(combat.enemies.map(e=>e.model+'-'+e.rank)).size,185);
        const cards=world.getObjectByName('Warehouse · distant exhibits');
        assert.equal(cards.geometry.index.count,185*6);
        let now=window.performance.now(),max=0;
        for(const [i,b] of buttons.entries()){
            const e=combat.enemies[i];
            assert.ok(b.getAttribute('aria-label').startsWith(e.name+' ·'));
            b.click();
            assert.equal(api.state.phase,'playing');
            assert.equal(e.x,api.position.x);
            assert.ok(Math.abs(e.z+3.25-api.position.z)<1e-6);
            for(let j=0;j<8;j++)game.tick(now+=40);
            assert.ok(doc.getElementById('targetInfo').textContent.startsWith(e.name+' ·'),e.name);
            let count=0;
            world.traverseVisible(o=>{
                if(!o.isSkinnedMesh)return;
                count++;
                assert.ok(o.material.skinning);
                o.skeleton.update();
                assert.ok(o.skeleton.boneMatrices.every(Number.isFinite));
            });
            max=Math.max(max,count);
            assert.ok(world.children.filter(o=>o.userData.body).length<50);
            press(game,'KeyB');
            assert.equal(api.state.phase,'roster');
        }
        assert.ok(max>0&&max<=21);
        assert.equal(window.localStorage.getItem(key),save);
        assert.deepEqual(game.errors,[]);
    }finally{game.dom.window.close()}
});
test('direct walk, rig reuse, loadout and campaign isolation',()=>{
    const game=openGame({warehouse:true,motion:true});
    try{
        const {api,window}=game,doc=window.document;
        const {world,combat}=api.state;
        press(game,'KeyW');press(game,'KeyW','keyup');
        assert.equal(api.state.phase,'playing');
        const first=world.children.find(o=>o.userData.step);
        press(game,'KeyH');
        assert.ok(world.children.includes(first));
        const skin=first.userData.body.children[0].skeleton;
        const texture=skin.boneTexture=new THREE.DataTexture();
        skin.update();
        const version=texture.version;
        skin.update();assert.equal(texture.version,version);
        first.userData.step(1);skin.update();assert.equal(texture.version,version+1);
        press(game,'KeyM');assert.equal(api.state.phase,'map');press(game,'KeyM');
        press(game,'KeyP');assert.equal(api.state.phase,'bench');
        doc.getElementById('labBow').value='heavy';
        doc.getElementById('labSpeed').value='3';
        doc.getElementById('labMagic').value='1';
        doc.getElementById('labRun').click();
        assert.equal(combat.bowStyle,'heavy');
        assert.equal(combat.speedLevel,3);
        assert.equal(window.Arts.rank(combat,2),1);
        assert.equal(combat.enemies.length,185);
        press(game,'KeyB');doc.querySelectorAll('.shelf button')[61].click();
        assert.equal(skin.boneTexture,null);
        assert.equal(window.localStorage.getItem(key),null);
        assert.deepEqual(game.errors,[]);
    }finally{game.dom.window.close()}
});
test('only the selected opponent attacks; jump course and abilities still work',()=>{
    const game=openGame({warehouse:true});
    try{
        const {api,window}=game,doc=window.document;
        doc.querySelectorAll('.shelf button')[29].click();
        const {combat}=api.state;
        let now=window.performance.now(),warned=false;
        press(game,'KeyG');
        const duel=combat.duel;
        assert.equal(duel.model,1);
        assert.equal(duel.rank,5);
        for(let i=0;i<100;i++){
            game.tick(now+=33);
            if(duel.tell)warned=true;
        }
        assert.ok(warned);
        assert.ok(combat.enemies.every(e=>e===duel||(!e.alert&&!e.tell)));
        press(game,'KeyR');assert.ok(combat.pulseWait>0);
        press(game,'KeyH');assert.equal(combat.pulseWait,0);
        api.position.x=9.6;api.position.z=53;
        press(game,'KeyW');press(game,'Space');
        for(let i=0;i<14;i++)game.tick(now+=33);
        press(game,'KeyW','keyup');
        for(let i=0;i<12;i++)game.tick(now+=33);
        assert.equal(api.state.groundHeight,.52);
        assert.equal(api.state.jumpHeight,0);
        assert.equal(window.localStorage.getItem(key),null);
        assert.deepEqual(game.errors,[]);
    }finally{game.dom.window.close()}
});
