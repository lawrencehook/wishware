'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openGame,press,THREE}=require('./harness');
const Doors=require('../vault-doors');

for(const touch of [false,true])test('a blocked door gives a reason and reopens its action on '+(touch?'touch':'keyboard'),t=>{
    const g=openGame({town:true,touch,query:'?opening=1&moment=door#playtest'});
    t.after(()=>g.window.close());
    const {api}=g,button=g.window.document.getElementById('travel');
    api.start();
    const {combat:r,maze}=api.state,v=Doors.view(r),door=v.door;
    const at=(p,d)=>{
        p.x=door.x*3.2+d*Math.sin(v.angle);
        p.z=door.z*3.2+d*Math.cos(v.angle);
        api.updateHud();
    };
    const act=()=>{
        if(touch)button.click();
        else{press(g,'KeyF');press(g,'KeyF','keyup')}
    };
    const action=label=>{
        assert.equal(button.disabled,false);
        assert.equal(button.textContent,(touch?'':'F · ')+label);
    };
    const blocked=reason=>{
        assert.equal(button.disabled,true);
        assert.equal(button.classList.contains('hidden'),false);
        assert.equal(button.textContent,reason);
        act();
        assert.equal(door.open,true);
        assert.ok(!maze.grid.blocked.has(door.x+','+door.z));
    };
    at(api.position,2.5);action('Open door');act();
    assert.equal(door.open,true);
    at(api.position,1.5);blocked('Step clear to close the door');
    at(api.position,2.5);action('Close door');
    const enemy=r.enemies[0];
    at(enemy,0);blocked('Lure the enemy out of the doorway');
    at(enemy,-2.8);action('Close door');act();
    assert.equal(door.open,false);
    assert.ok(maze.grid.blocked.has(door.x+','+door.z));
    action('Open door');
    assert.deepEqual(g.errors,[]);
});

test('the open leaf clears both casters from the first Fault sightline',t=>{
    const g=openGame({town:true,query:'?field=1.12.52.0.12.214.11.2.02.3.8.1.1.20084.15.1.7.1658.11#playtest'});
    t.after(()=>g.window.close());
    const {api}=g;
    api.start();
    const {combat:r,world,maze}=api.state;
    const moth=r.enemies.find(e=>e.guide),bell=r.enemies.find(e=>e.id===moth.partner);
    const door=maze.doors.find(d=>d.x===15&&d.z===20);
    api.position.x=door.x*3.2;api.position.z=door.z*3.2-2.45;
    let leaf;
    world.traverse(m=>{
        if(m.name==='Guild door'&&m.parent.parent.position.x===door.x*3.2&&m.parent.parent.position.z===door.z*3.2)leaf=m;
    });
    const seen=new THREE.Vector3(api.position.x,1.6,door.z*3.2-1.52);
    function hidden(e,x=0){
        world.updateMatrixWorld(true);
        const aim=new THREE.Vector3(e.x+x,e.height*.52,e.z).sub(seen);
        const far=aim.length();
        return new THREE.Raycaster(seen,aim.normalize(),0,far).intersectObject(leaf.parent,true).length>0;
    }
    assert.ok(hidden(moth)&&hidden(bell));
    api.travel();
    assert.ok(door.open);
    for(const actor of [moth,bell]){
        for(const side of [-1,0,1])assert.ok(!hidden(actor,side*actor.radius));
    }
    api.travel();
    assert.ok(!door.open&&hidden(moth)&&hidden(bell));
    assert.deepEqual(g.errors,[]);
});
