'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { THREE, openGame, press } = require('./harness');
const Maze = require('../maze');
const Town = require('../town');
const Warehouse = require('../warehouse');
const Refuge = require('../refuge');
const HeritageTown = require('../heritage-town');
const Villagers = require('../villagers');

const spawn = { x:22.4, z:32 };
function run(v, seconds, position = spawn, reduced = false) {
    for (let i=0;i<Math.round(seconds*20);i++) v.update(.05,position,reduced);
}

test('every errand and its return clear all thirty-two plans, the market and the player landings', () => {
    // Superimpose both alternatives for each of the five footprints.
    // Every real village is a subset of this obstacle course.
    const world = new THREE.Group(), map = Maze.town(), town = Town.build(map);
    Refuge.build(THREE,world,town,15);
    Warehouse.entrance(THREE,world,map,town);
    const home = [0,1].map(side => HeritageTown.build(THREE,world,town,Array(5).fill(side)));
    const stops = [spawn, ...home[0].landmarks.map(p=>p.view)];
    const loads = new Set();
    for (const side of [0,1]) {
        const cast = new THREE.Group();
        const village = Villagers.create(THREE,cast,15,[side,side+2,side+4,side+6,side+8]);
        const completed = new Set();
        let visible = 0;
        cast.traverseVisible(part=>{ if (part.isMesh) visible++; });
        // 9 draws per resident, 7 per traveler, one for all contact shadows.
        assert.ok(visible<=4*9+2*7+1);
        for (const p of village.people) {
            p.group.traverse(part=>assert.equal(part.castShadow,false));
        }
        for (let t=0;t<110*20;t++) {
            village.update(.05,spawn,false);
            for (const p of village.people) {
                const {x,z,trip,id} = p;
                assert.equal(x,p.group.position.x);
                assert.equal(z,p.group.position.z);
                assert.ok(Number.isFinite(p.group.rotation.y));
                // The H camera should never take a worker's attention.
                for (const pt of stops) assert.ok(Math.hypot(x-pt.x,z-pt.z)>3.4,
                    id+' in earshot of '+[pt.x,pt.z]+' at '+[x,z]);
                if (!trip) {
                    assert.deepEqual([x,z],p.home);
                    assert.equal(p.errand,'');
                    continue;
                }
                if (trip.returning && trip.index < 0) completed.add(id+trip.code);
                if (p.loads) loads.add(p.item.name);
                assert.equal(p.errand,trip.returning ? trip.job.back : trip.job.out);
                assert.ok(Town.canStand(map,town,x,z,0,.55),id+' in scenery at '+[x,z]);
                assert.ok(!town.bounds.some(b=>x>b.x1 && x<b.x2 && z>b.z1 && z<b.z2));
                assert.ok(Villagers.onPath(x,z),id+' has left the delivery lane');
                for (const q of village.people) if (q!==p) assert.ok(Math.hypot(x-q.x,z-q.z)>1.3);
            }
        }
        assert.equal(completed.size,6,'Kit and Tansy each visit two sites, Bram and Rowan one each');
        assert.ok(village.mapRevision>0 && village.mapRevision<=220);
    }
    assert.deepEqual([...loads].sort(),['Cistern jug','Fresh loaves','Orchard pears','Ripe barley','Sack of flour']);
    assert.equal(Villagers.onPath(16,26.4),false,'flowers still grow just beside the lane');
});

test('Kit and Tansy compare routes at the waterworks, pause on approach and trade bread for the local goods', () => {
    for (const side of [0,1]) {
        const v = Villagers.create(THREE,new THREE.Group(),1);
        const [kit,,tansy] = v.people;
        run(v,6);
        assert.equal(v.mapRevision,0);
        assert.equal(kit.trip,null);
        v.setWorks([side]);
        run(v,2.3);
        assert.ok(kit.gait>.6 && tansy.gait>.6);
        assert.equal(kit.legs[0].rotation.x,-kit.legs[1].rotation.x);
        assert.ok(kit.x<kit.home[0] && tansy.z<tansy.home[1]);
        run(v,5);
        assert.ok(Math.sin(kit.group.rotation.y)<-.8 && Math.sin(tansy.group.rotation.y)>.8);
        const atRest = tansy.group.position.clone();
        run(v,4,{x:tansy.x,z:tansy.z+2.9});
        assert.ok(tansy.near && tansy.group.position.equals(atRest));
        assert.equal(tansy.item.name,'Fresh loaves');
        run(v,1,{x:tansy.x,z:tansy.z+3.2});
        assert.ok(tansy.near && tansy.group.position.equals(atRest));
        run(v,5);
        assert.equal(tansy.near,false);
        assert.ok(tansy.trip.returning && tansy.z>atRest.z);
        assert.equal(tansy.item.name,side ? 'Sack of flour' : 'Cistern jug');
        assert.match(tansy.errand,side ? /flour/ : /cistern/);
        assert.equal(tansy.loads.filter(m=>m.visible).length,1);
        run(v,5);
        assert.equal(tansy.trip,null);
        assert.equal(tansy.item.name,'Fresh loaves');
    }
});

test('restoring a new site never teleports a worker or moves a waiting favor recipient', () => {
    const v = Villagers.create(THREE,new THREE.Group(),2,[0]);
    const [kit,,tansy] = v.people;
    kit.awaitingPickup = true;
    run(v,3);
    const prev = tansy.group.position.clone();
    v.setWorks([0,3]);
    assert.ok(tansy.group.position.equals(prev));
    assert.equal(tansy.trip.code,0);
    run(v,17);
    assert.deepEqual([kit.x,kit.z],kit.home);
    assert.equal(kit.trip,null);
    assert.equal(tansy.trip,null);
    kit.awaitingPickup = false;
    run(v,8);
    assert.equal(tansy.trip.code,3);
    assert.equal(kit.trip.code,0);
    const still = v.people.map(p=>p.group.position.clone());
    run(v,32,spawn,true);
    v.people.forEach((p,i)=>assert.ok(p.group.position.equals(still[i]) && p.gait===0));
    const quiet = Villagers.create(THREE,new THREE.Group(),5,[1,2,5,7,8]);
    run(quiet,25,spawn,true);
    assert.equal(quiet.mapRevision,0);
    assert.ok(quiet.people.every(p=>!p.trip));
});

test('a hundred approaches down the busiest lane leave the gate reachable at full speed', () => {
    const v = Villagers.create(THREE,new THREE.Group(),5,[4,0]);
    const player = { ...spawn };
    let crossings = 0;
    for (let i=0; i<100; i++) {
        player.z = spawn.z;
        run(v,(i*17%97)*.05,player);
        while (player.z>6.4) {
            player.z -= .05*5.6;
            // Game movement checks the player's next step before the town update.
            for (const p of v.people) {
                const dx = p.x-player.x, dz = p.z-player.z;
                assert.ok(Math.hypot(dx,dz)>.6,'path blocked by '+p.id+' on approach '+i);
                if (Math.abs(dx)<.6 && Math.abs(dz)<3) crossings++;
            }
            v.update(.05,player,false);
        }
    }
    assert.ok(crossings>0,'a resident crossed while the player was approaching');
});

test('the mill employs two miners inside its footprint, clear of the rotating paddles',()=>{
    const world=new THREE.Group(),town=Town.build(Maze.town());
    const village=Villagers.create(THREE,world,5);
    const title='Mill · dawn shift';
    assert.equal(world.getObjectByName(title),undefined);
    const site=HeritageTown.build(THREE,world,town,[1]);
    village.setWorks([1]);
    const crew=world.getObjectByName(title);
    const [hatch,sieve,oiler]=crew.children;
    assert.equal(crew.children.length,3,'one static batch and two work gestures');
    assert.equal(new Set(crew.children.map(m=>m.material)).size,1);
    assert.ok(crew.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<2200);
    assert.ok(hatch.castShadow&&!sieve.castShadow&&!oiler.castShadow);
    assert.equal(village.people.length,4,'workers leave the F targets to the speaking residents');
    const plot=town.boxes.find(b=>b.kind==='heritage'&&b.index===0);
    const point=new THREE.Vector3();
    let wall=Infinity,wheel=Infinity,shake=0,lean=0;
    const keeper=village.people[2];
    const eye=site.landmarks[0].view;
    const faces=[new THREE.Vector3(-.865,1.994,.831),new THREE.Vector3(1.05,1.439,1.41)];
    crew.updateMatrixWorld(true);
    for(const point of faces)crew.localToWorld(point);
    let swap=false;
    for(let step=0;step<100;step++){
        const previous=keeper.item.name;
        run(village,.1);
        crew.updateMatrixWorld(true);
        shake=Math.max(shake,Math.abs(sieve.rotation.z));
        lean=Math.max(lean,Math.abs(oiler.rotation.z));
        if(previous==='Fresh loaves' && keeper.item.name==='Sack of flour'){
            assert.ok(sieve.rotation.x<-.22 && Math.abs(sieve.rotation.z)<.01);
            for(const visitor of [village.people[0],keeper])for(const face of faces){
                const dx=face.x-eye.x,dz=face.z-eye.z;
                const distance=Math.abs(dx*(visitor.z-eye.z)-dz*(visitor.x-eye.x))/Math.hypot(dx,dz);
                assert.ok(distance>.55,'the tour keeps both workers in sight during a visit');
            }
            swap=true;
        }
        for(const part of crew.children){
            const p=part.geometry.attributes.position;
            for(let i=0;i<p.count;i++){
                point.fromBufferAttribute(p,i).applyMatrix4(part.matrix);
                // Wheel radius includes every paddle and the rim.
                const outside=Math.hypot(point.x-.59,point.y-1.49)-1.135;
                wheel=Math.min(wheel,Math.max(outside,point.z-1.089));
                point.applyMatrix4(crew.matrixWorld);
                wall=Math.min(wall,plot.w/2-Math.abs(point.x-plot.x),plot.d/2-Math.abs(point.z-plot.z));
            }
        }
    }
    assert.ok(wall>.01&&wheel>.01);
    assert.ok(shake>.09&&lean>.16);
    assert.ok(swap,'the miller lifts the sieve just as Tansy exchanges the bread for flour');
    village.update(.1,spawn,true);
    assert.equal(Math.abs(sieve.rotation.x),0);
    assert.equal(sieve.rotation.z,0);
    assert.equal(oiler.rotation.z,0);
    village.update(.1,{x:50,z:46},false);
    assert.equal(oiler.rotation.z,0,'distant crews stop animating');
    site.dispose();
    HeritageTown.build(THREE,world,town,[1,0]);
    village.setWorks([1,2]);
    assert.deepEqual(world.children.filter(p=>p.name===title),[crew],'later works reuse the original crew');
    const publicSquare=new THREE.Group();
    HeritageTown.build(THREE,publicSquare,Town.build(Maze.town()),[0]);
    Villagers.create(THREE,publicSquare,1,[0]);
    assert.equal(publicSquare.getObjectByName(title),undefined);
});

test('a newly commissioned mill changes a real conversation, with services and save isolation intact', t => {
    const g = openGame({town:true, motion:true, query:'?homecoming=1#playtest'});
    t.after(()=>g.dom.window.close());
    const {api,window} = g, doc=window.document;
    api.start();
    doc.querySelectorAll('#findContent .findOptions button')[1].click();
    doc.getElementById('commission').click();
    press(g,'Escape');
    assert.ok(api.state.world.getObjectByName('Mill · dawn shift'));
    let time = window.performance.now();
    const keeper = api.state.world.getObjectByName('keeper');
    const basket = keeper.getObjectByName('Sack of flour');
    for (let i=0;i<300 && !basket.visible;i++) g.tick(time+=50);
    assert.ok(basket.visible);
    const {x,z} = keeper.position;
    Object.assign(api.position,{x,z:z+1.45});
    for (let i=0;i<12;i++) g.tick(time+=50);
    assert.equal(keeper.position.z,z);
    press(g,'KeyF');
    assert.equal(doc.getElementById('speaker').textContent,'Tansy');
    assert.match(doc.getElementById('speech').textContent,/flour in my basket/);
    doc.getElementById('talkAction').click();
    assert.equal(doc.getElementById('shopTitle').textContent,'Inn');
    assert.equal(window.localStorage.getItem('dungeon-progress-v1'),null);
    assert.deepEqual(g.errors,[]);
});
