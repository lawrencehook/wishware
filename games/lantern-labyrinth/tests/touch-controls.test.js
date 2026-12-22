const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,press}=require('./harness');
function game(t,query='?opening=1&kit=1&multi=1#playtest'){
    const g=openGame({town:true,query,touch:true});
    const {api,window:w}=g;
    t.after(()=>w.close());
    const $=id=>w.document.getElementById(id);
    Object.defineProperty(w,'innerWidth',{value:390});
    $('joystick').getBoundingClientRect=()=>({left:0,top:0,width:96,height:96});
    function touch(target,type,id,x=20,y=30){
        const event=new w.Event('pointer'+type,{bubbles:true,cancelable:true});
        Object.assign(event,{button:0,pointerType:'touch',pointerId:id,clientX:x,clientY:y});
        $(target).dispatchEvent(event);
    }
    let now=w.performance.now()+80;
    const tick=n=>{for(let i=0;i<n;i++)g.tick(now+=50)};
    api.start();
    return {g,api,$,touch,tick};
}
test('two thumbs can move, steer a held shot and let go independently',t=>{
    const {api,$,touch,tick,g}=game(t);
    const c=api.state.combat,shot=c.shoot.bind(c);
    let shots=0;
    c.shoot=(...args)=>{const ok=shot(...args);shots+=Number(!!ok);return ok};
    const yaw=api.state.camera.quaternion.clone(),x=api.position.x,z=api.position.z;
    touch('joystick','down',5,48,6);
    touch('fire','down',6);
    touch('fire','move',6,45,32);
    tick(6);
    assert.ok(yaw.angleTo(api.state.camera.quaternion)>.1);
    assert.ok(Math.hypot(api.position.x-x,api.position.z-z)>.5);
    touch('joystick','up',5);
    assert.equal($('stick').style.transform,'');
    touch('world','cancel',7);
    tick(21);
    assert.ok(shots>=2);
    touch('fire','up',6);
    tick(10);const end=shots;
    tick(16);assert.equal(shots,end);
    assert.deepEqual(g.errors,[]);
});
test('a cancelled or paused Fire gesture never restarts on resume',t=>{
    const {api,touch,tick,g}=game(t);
    const c=api.state.combat,shot=c.shoot.bind(c);
    let shots=0;
    c.shoot=(...args)=>{const ok=shot(...args);shots+=Number(!!ok);return ok};
    touch('fire','down',7);tick(6);
    touch('fire','cancel',7);tick(18);
    assert.equal(shots,1);
    touch('fire','down',8);tick(6);
    press(g,'KeyM');press(g,'KeyM');tick(18);
    assert.equal(shots,2);
});
test('a touch build can switch arrow modes and open a close view without revealing the floor',t=>{
    const {api,$,g}=game(t,'?opening=2&moment=lift&kit=1&multi=2#playtest');
    const c=api.state.combat;
    assert.equal($('openMap').textContent,'Map');
    assert.equal($('sweep').textContent,'Sweep');
    assert.equal($('switchShot').hidden,false);
    const prior=!!c.singleShot;
    $('switchShot').click();assert.equal(!!c.singleShot,!prior);
    press(g,'KeyX');assert.equal(!!c.singleShot,prior);
    assert.doesNotMatch($('travel').textContent,/^F · /);
    $('travel').click();
    $('openMap').click();
    const visited=[...api.state.maze.visited];
    const size=$('exploredMap').width;
    assert.equal($('localMap').getAttribute('aria-pressed'),'true');
    $('fullMap').click();
    assert.equal($('fullMap').getAttribute('aria-pressed'),'true');
    assert.ok($('exploredMap').width>size);
    $('localMap').click();
    assert.equal(size,$('exploredMap').width);
    assert.deepEqual([...api.state.maze.visited],visited);
    $('closeMap').click();
    $('travel').click();$('travel').click();
    assert.equal(api.state.depth,0);
    assert.equal($('fire').hidden,true);
    assert.equal($('switchShot').hidden,true);
    $('openMap').click();assert.ok($('mapScale').hidden);
    assert.deepEqual(g.errors,[]);
});
test('unlearned multishot is unavailable on a fresh hero even through the button handler',t=>{
    const {api,$}=game(t,'?opening=1#playtest');
    const c=api.state.combat;
    assert.equal($('switchShot').hidden,true);
    const before=c.singleShot;
    $('switchShot').click();
    assert.equal(c.singleShot,before);
});

test('ending a gesture cannot click the menu that appeared under the thumb',t=>{
    const {g,$,api,touch}=game(t);
    const ended=id=>$(id).dispatchEvent(new g.window.Event('touchend',{bubbles:true,cancelable:true}));
    touch('joystick','down',4,70,48);
    api.pause();
    for(const surface of ['joystick','fire','world'])assert.equal(ended(surface),false);
    for(const button of ['play','keepPlaying','nextDrill','pulse'])assert.equal(ended(button),true);
    assert.equal(api.state.phase,'paused');
});
