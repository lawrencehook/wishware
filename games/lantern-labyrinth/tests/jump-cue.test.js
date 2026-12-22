'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {openGame,press}=require('./harness');

test('the first visible jump prompt clears the Coal Beetle vent from within the radius',t=>{
    const g=openGame({town:true,query:'?opening=4#playtest'}),{api,window:w}=g;
    t.after(()=>w.close());
    api.start();
    const r=api.state.combat,p=api.position,e=r.enemies.find(a=>a.name==='Coal Beetle');
    for(let i=0;i<40;i++){
        const x=e.x+Math.cos(i*.15)*2.1,z=e.z+Math.sin(i*.15)*2.1;
        if(r.canStand(x,z,.32)&&r.clearLine(e,{x,z})){p.x=x;p.z=z;break}
    }
    api.setHeading(Math.atan2(p.x-e.x,p.z-e.z),0);
    const visible=id=>{
        const el=w.document.getElementById(id);
        return el.hidden?'':el.textContent;
    };
    const now=w.performance.now(),health=r.health;
    let cast,jumped=false;
    for(let i=1;i<=90;i++){
        g.tick(now+i*1000/30);
        if(e.tell?.word==='vent')cast=e.tell;
        if(!cast)continue;
        if(cast.remaining>.5)assert.match(visible('step'),/Low strike/);
        if(/Jump/.test(visible('step')+visible('threatCue'))&&!jumped){
            assert.ok(cast.remaining<=.5&&cast.remaining>.1);
            assert.ok(w.DungeonPatterns.inside(cast,p));
            press(g,'Space');
            jumped=true;
        }
        if(!e.tell)break;
    }
    assert.ok(jumped&&cast.remaining<=0&&p.y>.4);
    assert.equal(r.health,health);
    assert.equal(w.localStorage.length,0);
    assert.deepEqual(g.errors,[]);
});
