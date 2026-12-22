'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Arts=require('../arts');
const Pilot=require('../dungeon-pilot');
const Floor=require('../campaign-floor');
const CELL=3.2,dt=1/30;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function floor(i,depth=8){
    return new Run(Floor.create(Pilot.seed(depth,i),depth),depth);
}
function den(i=65){
    const r=floor(i),pups=r.enemies.filter(e=>e.litter);
    const lead=pups.find(e=>!e.litter.side);
    const gate=r.maze.doors.find(d=>Math.hypot(d.x*CELL-lead.x,d.z*CELL-lead.z)<3);
    const x=gate.x*CELL,z=gate.z*CELL;
    const dx=Math.sign(lead.x-x),dz=Math.sign(lead.z-z);
    const p={x:x-dx*2.8,z:z-dz*2.8,y:0};
    assert.equal(Math.abs(dx)+Math.abs(dz),1);
    assert.ok(r.canStand(p.x,p.z,.32));
    // Isolate the litter from unrelated patrols. Use the actual wall,
    // doorway, formation, health and speeds from this floor.
    r.enemies=pups;
    for(let i=0;i<30;i++)r.update(dt,p);
    assert.ok(!gate.open&&pups.every(e=>!e.alert&&!r.clearLine(p,e)));
    gate.open=true;
    r.maze.grid.blocked.delete(gate.x+','+gate.z);
    r.update(dt,p);
    assert.equal(r.drainEvents().filter(e=>e.type==='pack').length,1);
    return {r,pups,p,dx,dz,lead};
}

test('Barrows gathers the existing mice behind an actual threshold without overlapping',()=>{
    let nests=0;
    for(let i=0;i<100;i++){
        const r=floor(i),pack=r.enemies.filter(e=>e.pack);
        assert.ok(pack.length>=2&&pack.length<=3);
        if(!pack[0].litter)continue;
        nests++;
        const lead=pack.find(e=>!e.litter.side);
        const gate=r.maze.doors.find(d=>Math.hypot(d.x*CELL-lead.x,d.z*CELL-lead.z)<3);
        assert.ok(gate&&!gate.open);
        for(const e of pack){
            assert.ok(e.litter&&e.model===4&&e.rank===2);
            assert.ok(r.canStand(e.x,e.z,e.radius)&&!r.protectedCell(e.patrol));
            assert.ok(r.maze.doors.every(d=>Math.hypot(d.x*CELL-e.x,d.z*CELL-e.z)>2.6));
            assert.ok(r.enemies.every(a=>e===a||gap(a,e)>e.radius+a.radius));
        }
    }
    assert.ok(nests>=90);
    assert.ok(!floor(65,14).enemies.some(e=>e.litter));
});

test('the yip precedes one harmless approach and the full marked sidestep',()=>{
    for(const retreat of [false,true]){
        const {r,pups,p,dx,dz}=den(),base=r.time;
        const start=pups.map(e=>({x:e.x,z:e.z}));
        let air=false,warn,loss;
        for(let i=0;i<51;i++){
            if(retreat&&warn&&r.time-warn<.58){
                p.x-=dx*r.speed*dt;p.z-=dz*r.speed*dt;
                assert.ok(r.canStand(p.x,p.z,.32));
            }
            r.update(dt,p);
            for(const [j,e] of pups.entries()){
                assert.ok(r.canStand(e.x,e.z,e.radius));
                assert.ok(pups.every(a=>a===e||gap(e,a)>=a.radius+e.radius));
                if(r.time-base<.26)assert.equal(gap(e,start[j]),0);
                if(e.attackLift>0)air=true;
                if(e.tell&&!warn){
                    assert.equal(e.tell.word,'sidestep');
                    assert.equal(e.tell.remaining,e.tell.duration);
                    assert.ok(e.tell.duration>=.7);
                    warn=r.time;
                }
            }
            if(r.health<r.maxHealth&&!loss)loss=r.time;
        }
        assert.ok(air&&warn&&warn-base>.52);
        if(retreat)assert.equal(r.health,r.maxHealth);
        else assert.ok(loss>=warn+.7);
    }
});

test('a fan can strike separate shoulders and a timely Chime cancels the group approach',()=>{
    for(const fan of [false,true]){
        const {r,pups,p,lead}=den(),m=r.aimPoint(lead,false);
        const x=m.x-p.x,z=m.z-p.z,y=m.y-1.4+1.5*(x*x+z*z)/1024;
        const len=Math.hypot(x,y,z);
        r.multishotLevel=1;r.singleShot=!fan;
        assert.ok(r.shoot({...p,y:1.4},{x:x/len,y:y/len,z:z/len}));
        for(let i=0;i<8;i++)r.update(dt,p);
        assert.equal(pups.filter(e=>e.health<e.maxHealth).length,fan?3:1);
    }
    const {r,pups,p,dx,dz}=den();
    p.x+=dx*.5;p.z+=dz*.5;
    r.talents=1<<4; // Resonance
    assert.ok(Arts.perform(r,'pulse',p,0));
    assert.ok(pups.every(e=>e.stagger>0));
    for(let i=0;i<45;i++){
        r.update(dt,p);
        assert.ok(pups.every(e=>!e.dash));
    }
    assert.equal(r.health,r.maxHealth);
});

test('after a retreat, the litter rounds the bend and regroups without piling into the door',()=>{
    // The landing, a curved corner near the descent and the practice arch.
    for(const seed of [0,63,65]){
        const {r,pups,p,lead}=den(seed);
        const [a,b]=lead.patrol;
        const route=r.entryRoute;
        let i=route.findIndex(([x,z])=>x===a&&z===b)-2,walk=0,excursion=0;
        r.spawnClock=30;
        const home={x:a*CELL,z:b*CELL};
        for(let tick=1;tick<18*30;tick++){
            if(tick>=19&&i>=0&&walk<17){
                const dx=route[i][0]*CELL-p.x,dz=route[i][1]*CELL-p.z;
                const d=Math.hypot(dx,dz),step=Math.min(d,r.speed*dt);
                p.x+=dx*step/(d||1);p.z+=dz*step/(d||1);walk+=step;
                if(step===d)i--;
                assert.ok(r.canStand(p.x,p.z,.32));
            }
            r.update(dt,p);
            for(const e of pups){
                excursion=Math.max(excursion,gap(e,home));
                assert.ok(r.canStand(e.x,e.z,e.radius));
                assert.ok(pups.every(a=>a===e||gap(e,a)>=a.radius+e.radius));
            }
        }
        assert.ok(excursion>5);
        assert.ok(pups.every(e=>!e.alert&&!e.search&&gap(e,home)<1.6));
    }
});
