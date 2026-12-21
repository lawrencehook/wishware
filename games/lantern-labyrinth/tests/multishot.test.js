'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Run,BOWS}=require('../combat');
const {recommendShot}=require('../dungeon-pilot');
const {equipmentPlan}=require('../campaign-pilot');

// Real combat and contour collision, with targets placed in metres along
// the line of fire and to its side. No renderer, map RNG or UI needed.
function range(i=0){
    const angle=i*2*Math.PI/100,x=Math.cos(angle),z=Math.sin(angle);
    const origin={x:51.2,y:1.4,z:51.2},direction={x,y:0,z};
    const point=(distance,side)=>({x:origin.x+x*distance+z*side,z:origin.z+z*distance-x*side});
    const grid=Array.from({length:33},()=>Array(33).fill(0));
    grid.contours=[[[0,0],[32,0],[32,32],[0,32]]];
    const r=new Run({grid,warehouse:true,seed:'fork-'+i},8);
    r.multishotLevel=1;
    const foe=(d,u,h=2.4)=>Object.assign(r.spawn('hunter',[16,16]),point(d,u),
        {health:500,maxHealth:500,height:h,radius:.22,alert:1});
    const wall=()=>{
        // A 1 mm thick wall crossing the side ray, leaving the centre open.
        const loop=[[5.123,.88],[5.124,.88],[5.124,1.16],[5.123,1.16]].map(([d,u])=>{
            const p=point(d,u);return [p.x/3.2,p.z/3.2];
        });
        grid.contours=[grid.contours[0],loop];
    };
    return {r,foe,origin,direction,point,wall};
}

test('one release preserves centre aim, speed, damage and recovery at 100 bearings',()=>{
    for(let i=0;i<100;i++){
        const {r,foe,origin,direction}=range(i);
        const centre=foe(8,0),f=7+(i%20)*.32,u=f*(i%2?1:-1)*Math.tan((8+i%8)*Math.PI/180);
        const side=foe(f,u,1.08+.16*(i%10)),pitch=(i%11-5)*.007;
        const aim={x:direction.x*Math.cos(pitch),y:Math.sin(pitch),z:direction.z*Math.cos(pitch)};
        assert.ok(r.shoot(origin,aim));
        assert.equal(r.shoot(origin,aim),false);
        assert.equal(r.cooldown,BOWS.balanced.cooldown);
        assert.equal(r.arrows.length,3);
        const [arrow]=r.arrows.filter(a=>a.forked);
        assert.equal(r.arrows.filter(a=>a.forked).length,1);
        assert.throws(()=>{arrow.forked=false},TypeError);
        const {vx,vy,vz}=r.arrows[1];
        assert.deepEqual([vx,vy,vz],[32*aim.x,32*aim.y,32*aim.z]);
        assert.ok(r.arrows.every(a=>a.damage===Math.round(r.damage*.65)));
        assert.ok(Math.abs(Math.hypot(arrow.vx,arrow.vy,arrow.vz)-32)<1e-10);
        assert.ok(arrow.vx*aim.x+arrow.vy*aim.y+arrow.vz*aim.z>=32*Math.cos(Math.PI/9));
        const t=Math.hypot(f,u)/Math.hypot(arrow.vx,arrow.vz);
        assert.ok(Math.abs(origin.y+arrow.vy*t-1.5*t*t-side.height*.47)<1e-10);
        for(let j=0;j<18;j++)r.updateArrows(1/30);
        assert.ok(side.health<500&&centre.health<500);
    }
});

test('spread needs a visible primary and an alerted neighbour inside the 3D cone',()=>{
    const {r,foe,origin,direction}=range();
    const preview=()=>r.forkTargets(origin,1,0,0,true);
    const centre=foe(8,0);
    foe(8,-2).alert=0;
    foe(8,2).health=0;
    foe(-4,.2);foe(0,5);foe(8,3);foe(14.01,2);
    const aligned=foe(8,.1);
    foe(1.4,.42,1.2); // Inside the horizontal wedge but too steep.
    assert.equal(preview(),null);
    const side=foe(9,2);
    assert.equal(preview(),true);
    assert.equal(r.forkTargets(origin,0,0,1,true),null);
    centre.health=aligned.health=0;
    assert.equal(preview(),null);
    assert.ok(r.shoot(origin,direction));
    assert.ok(!r.arrows.some(a=>a.forked));
    assert.equal(side.health,500);
});

test('rank two assigns at most two distinct targets per side in nearest-first order',()=>{
    const {r,foe,origin,direction}=range();
    r.multishotLevel=2;
    foe(8,0);
    const far=foe(10,-2),near=foe(5,-1),right=foe(7,1.5);
    foe(12,-3);
    const slots=r.forkTargets(origin,1,0,0);
    assert.deepEqual([slots[0].e,slots[1].e,slots[3].e],[far,near,right]);
    assert.ok(r.shoot(origin,direction));
    assert.deepEqual(r.arrows.map(a=>!!a.forked),[true,true,false,true,false]);
    assert.ok(r.arrows.every(a=>a.damage===Math.round(r.damage*.5)));
});

test('a foe can dodge after launch and another body can intercept',()=>{
    for(const intercept of [false,true]){
        const {r,foe,origin,direction,point}=range();
        foe(9,0);
        const side=foe(10,2);
        r.shoot(origin,direction);
        const arrow=r.arrows.find(a=>a.forked),{vx,vz}=arrow;
        r.updateArrows(1/60);
        Object.assign(side,point(10,5));
        const other=intercept&&foe(6,1.2);
        r.updateArrows(.4);
        assert.deepEqual([arrow.vx,arrow.vz],[vx,vz]);
        assert.equal(side.health,500);
        if(other)assert.ok(other.health<500);
    }
});

test('thin contours prevent acquisition and stop piercing shots already in flight',()=>{
    for(let i=0;i<100;i++){
        const {r,foe,origin,direction,wall}=range(i);
        r.bowStyle='piercing';
        const centre=foe(9,0),side=foe(10,2);
        const grid=r.maze.grid,open=grid.contours;
        wall();
        assert.equal(r.clearLine(origin,side),false);
        assert.equal(r.forkTargets(origin,direction.x,direction.z,0,true),null);
        grid.contours=open;
        r.shoot(origin,direction);
        const dart=r.arrows.find(a=>a.forked);
        r.updateArrows(1/60);
        const before=foe(3.6,.72),behind=foe(7,1.4);
        wall();
        r.updateArrows(.45); // Traverse all three bodies and the wall in one step.
        assert.ok(centre.health<500&&before.health<500);
        assert.deepEqual([...dart.hitIds],[before.id]);
        assert.equal(r.arrows.includes(dart),false);
        grid.contours=open;
        r.updateArrows(.3);
        assert.equal(behind.health,500);assert.equal(side.health,500);
    }
});

test('ordinary single shots and unavailable hints never perform fork selection',()=>{
    const {r,foe,origin,direction}=range();
    foe(9,0);foe(10,2);
    const query=r.forkTargets,hint=()=>recommendShot(r,origin,1,0);
    let calls=0;
    r.forkTargets=function(...args){calls++;return query.apply(this,args)};
    r.multishotLevel=0;
    assert.equal(hint(),null);r.shoot(origin,direction);
    r.cooldown=0;r.multishotLevel=1;r.singleShot=true;
    hint();r.shoot(origin,direction);
    assert.equal(r.arrows.length,2);
    assert.ok(r.arrows.every(a=>a.damage===r.damage));
    r.singleShot=false;
    assert.equal(hint(),null);
    r.cooldown=0;r.actionWait=.1;assert.equal(hint(),null);
    r.actionWait=0;r.health=0;assert.equal(hint(),null);
    assert.equal(calls,0);
    r.health=100;
    assert.equal(hint(),'spread');
    assert.equal(calls,1);assert.equal(r.singleShot,false);
});

test('a ranged buyer waits for core upgrades and two observed pairs before buying',()=>{
    const profile={range:8,precision:.75,fan:false};
    const buy=(bowLevel,split,rule='normal')=>equipmentPlan(
        {highestDepth:5,bowStyle:'quick',bowLevel,relics:0},profile,rule,{split}).fan;
    assert.equal(buy(2,10),false);assert.equal(buy(3,1),false);
    assert.equal(buy(3,2),true);assert.equal(buy(3,2,'arrows'),false);
});
