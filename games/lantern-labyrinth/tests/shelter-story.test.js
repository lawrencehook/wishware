'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,THREE,press}=require('./harness');
const {KEY}=require('../progress');
const Maze=require('../maze'),Town=require('../town'),Refuge=require('../refuge');
const Sites=require('../heritage-town'),Villagers=require('../villagers');
const Critters=require('../critters');
const Sight=require('../dungeon-sight');
const Story=require('../shelter-story');
const spawn={x:22.4,z:32};
const cases=[
    {id:'market',floor:10,gift:'An apple for a map',home:/apple for a map/,back:/sleeps under/},
    {id:'refuge',floor:15,gift:'The paper boat',home:/bed now/,back:/teach her to swim/}
];
const pieces=['The trader’s stall','The first height mark','River quilts',...cases.map(c=>c.gift)];
function scene(depth){
    const world=new THREE.Group(),maze=Maze.town(),town=Town.build(maze);
    Refuge.build(THREE,world,town,depth);
    const find=name=>world.getObjectByName(name);
    return {world,maze,town,find,parts:()=>pieces.map(find).filter(Boolean)};
}

test('the market keeps one color-instanced batch of 33 hand-set apples in contact with the stall',()=>{
    const {world,find}=scene(14);
    const fruit=world.children.find(p=>p.isInstancedMesh&&p.geometry.type==='SphereGeometry');
    const stall=find('Apple market'),{stems}=stall.userData;
    assert.equal(fruit.count,33);
    assert.equal(stems.length,5);
    assert.ok(fruit.geometry.index.count/3<=80);
    const tint=new THREE.Color(),skins=new Set(),point=new THREE.Vector3(),crowns=[];
    const matrix=new THREE.Matrix4(),p=fruit.geometry.attributes.position;
    for(let i=0;i<fruit.count;i++){
        fruit.getColorAt(i,tint);
        skins.add(tint.getHex());
        fruit.getMatrixAt(i,matrix);
        let base=Infinity;
        for(let j=0;j<p.count;j++){
            point.fromBufferAttribute(p,j).applyMatrix4(matrix).sub(stall.position);
            base=Math.min(base,point.y);
            assert.ok(Math.abs(point.x)<1.68&&point.z<.64);
        }
        if(i%3!==2)assert.ok(Math.abs(base-1.045)<.006,'the bottom row touches its shelf');
        else {
            assert.ok(base>1.25&&base<1.26);
            crowns.push(new THREE.Vector3(0,.088,0).applyMatrix4(matrix).sub(stall.position));
        }
    }
    assert.equal(skins.size,6);
    for(const stem of stems)assert.ok(crowns.some(v=>stem.distanceTo(v)<.00001),'stem starts inside its apple');
});

test('the market opens at ten, the girl moves to the refuge at fifteen, and later arrivals keep both sites',()=>{
    for(const depth of [9,10,14,15,30]){
        const {world,town,find,parts}=scene(depth),solids=town.boxes.length;
        const v=Villagers.create(THREE,world,depth,[0,3,4,7,9]);
        assert.equal(town.boxes.length,solids);
        assert.equal(v.people.length,4,'only speaking residents can draw an F prompt');
        assert.equal(world.children.filter(x=>x.name==='traveler').length,depth<10?0:1);
        assert.ok(v.people.every(p=>p.id));
        assert.equal(parts().length,depth<10?0:depth<15?2:4);
        if(depth<10)continue;
        assert.ok(find('The trader’s stall'));
        assert.equal(!!find('An apple for a map'),depth<15);
        assert.equal(!!find('The paper boat'),depth>=15);
        assert.equal(!!find('River quilts'),depth>=15);
        assert.ok(parts().every(p=>p.userData.noBatch && !p.castShadow));
        assert.equal(new Set(parts().map(p=>p.material)).size,1);
        const tris=parts().reduce((n,p)=>n+p.geometry.index.count/3,0);
        assert.ok(tris<(depth<15?3500:6600),'budget for the two sites together');
        for(const mesh of parts())for(const key of ['position','normal','color']){
            assert.ok(mesh.geometry.attributes[key].array.every(Number.isFinite));
        }
        if(depth>=15){
            const p=find('River quilts').geometry.attributes.position;
            for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getZ(i))>.78,'both quilts stop at the aisle');
            if(depth>15)assert.deepEqual(v.people[0].jobs,[7,0,'refuge'],'the existing rounds keep their order');
        }
    }
    assert.equal(Story.view('other'),null);
    assert.equal(Story.create(THREE,new THREE.Group(),15),null,'no imaginary stall on rig sheets');
});

test('late or skipped choices change the right craftwork once and release the old buffers',()=>{
    const {world,parts,find}=scene(15),story=Story.create(THREE,world,15);
    const absent=story.setWorks([]);
    assert.doesNotMatch(absent.out,/ward|records hall/);
    const material=parts()[0].material;
    let disposed=0;
    for(const part of parts())part.geometry.addEventListener('dispose',()=>disposed++);
    const first=story.setWorks([8,6,2,4,0]);
    assert.equal(disposed,4);
    assert.match(first.out,/records hall/);
    const base=parts();
    assert.equal(story.setWorks([0,2,4,6,8]),first);
    assert.ok(base.every((m,i)=>m===parts()[i]),'chronology alone cannot change the physical works');
    const [stall,beds,quilts]=pieces;
    for(const [index,targets] of [[stall],[stall],[stall,beds,quilts],[beds],[beds]].entries()){
        const order=[0,2,4,6,8];
        order[index]++;
        const job=story.setWorks(order);
        if(index===4)assert.match(job.out,/ward/);
        for(const prior of base){
            const current=find(prior.name);
            const changed=['position','color'].some(attr=>!Buffer.from(current.geometry.attributes[attr].array.buffer)
                .equals(Buffer.from(prior.geometry.attributes[attr].array.buffer)));
            assert.equal(changed,targets.includes(prior.name),prior.name+' for work '+index);
            assert.equal(current.material,material);
            assert.equal(current.parent.children.filter(m=>m.name===prior.name).length,1);
        }
    }
});

test('the height mark follows the diary from stall to bedside, visible from both approaches',()=>{
    for(const [depth,line] of [[11,/Crumb/],[12,/timber/],[13,/swimming lesson/],[14,/grown/],[15,/bed now/]]){
        const {world,find}=scene(depth),story=Story.create(THREE,world,depth);
        assert.match(story.setWorks([]).home,line);
        if(depth<13)continue;
        world.updateMatrixWorld(true);
        const eye=Story.view(story.id),from=new THREE.Vector3(eye.x,1.6,eye.z);
        const spot=depth===15?new THREE.Vector3(27.174,1.406,22.733):new THREE.Vector3(29.203,1.406,17.941);
        const ray=new THREE.Raycaster(from,spot.clone().sub(from).normalize());
        const [hit]=ray.intersectObject(world,true);
        assert.equal(hit.object.name,find(depth===15?'The first height mark':'The trader’s stall').name);
        assert.ok(hit.point.distanceTo(spot)<.07,'the brass fish clears the canopy and lanterns');
        const lens=new THREE.PerspectiveCamera(Sight.vertical(320/768),320/768,.06,80);
        lens.position.copy(from);
        lens.rotation.set(eye.pitch,eye.angle,0,'YXZ');
        lens.updateMatrixWorld();
        assert.ok(Math.abs(spot.project(lens).x)<.83,'the mark fits a narrow portrait display');
    }
});

test('Kit brings her map through all plans with legal footing and a clear line of sight',()=>{
    for(const {floor,id,gift,home,back} of cases){
        const {world,find,maze,town}=scene(floor),eye=Story.view(id);
        // Both alternatives of each footprint at once, including later districts.
        const cameras=[eye,spawn];
        for(const side of [0,1]){
            const sites=Sites.build(THREE,world,town,Array(8).fill(side));
            if(!side)cameras.push(...sites.landmarks.map(p=>p.view));
        }
        const v=Villagers.create(THREE,world,floor,[0,3,4,7,9]);
        Critters.create(THREE,world);
        const cat=find('Crumb').position;
        const [kit]=v.people,greeting=kit.errand;
        const hand=find(gift),seller=find('traveler').position;
        assert.match(greeting,home);
        assert.ok(Town.canStand(maze,town,eye.x,eye.z,0,.55));
        assert.ok(Town.canStand(maze,town,seller.x,seller.z,0,.55));
        let exchange=0,turned=false,done=false;
        for(let i=0;i<620;i++){
            v.update(.05,eye,false);
            const {x,z}=kit;
            assert.ok(Town.canStand(maze,town,x,z,0,.55),[x,z].join(','));
            assert.ok(Math.hypot(x-cat.x,z-cat.z)>1,'leave room for Crumb’s tail');
            for(const p of cameras)assert.ok(Math.hypot(x-p.x,z-p.z)>3.4,'no tour interrupts Kit');
            for(const p of v.people.slice(1))assert.ok(Math.hypot(x-p.x,z-p.z)>1.3);
            if(!kit.trip){
                if(turned){done=true;break;}
                continue;
            }
            assert.equal(kit.trip.code,id);
            assert.ok(Villagers.onPath(x,z));
            if(kit.trip.working && hand.rotation.x<-.22 && kit.item.rotation.x>.32){
                exchange++;
                const [a,b]=id==='market'?[26.53,16.665]:[29.156,23.507];
                const gap=Math.abs((a-eye.x)*(z-eye.z)-(b-eye.z)*(x-eye.x))/Math.hypot(a-eye.x,b-eye.z);
                assert.ok(gap>.51,'Kit leaves the girl visible');
                assert.ok(Math.cos(Math.atan2(a-x,b-z)-kit.group.rotation.y)>.96,'Kit faces her');
                if(exchange===5){
                    // A raised apple or paper sail used to cover one eye.
                    world.updateMatrixWorld(true);
                    const from=new THREE.Vector3(eye.x,1.6,eye.z);
                    const angle=id==='market'?.43:-1.05;
                    const lens=new THREE.PerspectiveCamera(Sight.vertical(320/768),320/768,.06,80);
                    lens.position.copy(from);
                    lens.rotation.set(eye.pitch,eye.angle,0,'YXZ');
                    lens.updateMatrixWorld();
                    assert.ok(Math.abs(kit.head.getWorldPosition(new THREE.Vector3()).project(lens).x)<.85,
                        'Kit stays in the portrait frame');
                    const paper=kit.item.getWorldPosition(new THREE.Vector3());
                    const normal=new THREE.Vector3(0,1,0).transformDirection(kit.item.matrixWorld);
                    assert.ok(kit.item.scale.x>1.3,'Kit unrolls her map');
                    assert.ok(normal.dot(from.clone().sub(paper).normalize())>.025,'the drawn face points towards the lane');
                    for(const d of [-1,1]){
                        const cheek=new THREE.Vector3(a,id==='market'?1.741:1.355,b);
                        cheek.x+=Math.cos(angle)*d*.08+Math.sin(angle)*.253;
                        cheek.z+=Math.cos(angle)*.253-Math.sin(angle)*d*.08;
                        assert.ok(normal.dot(cheek.clone().sub(paper).normalize())>.18,'Ada can read the route');
                        const ray=new THREE.Raycaster(from,cheek.clone().sub(from).normalize(),.01,8);
                        const hit=ray.intersectObject(world,true).find(h=>h.object.visible&&!h.object.material.transparent);
                        assert.ok(hit.point.distanceTo(cheek)<.013,'both eyes are visible over the gift');
                    }
                }
            }
            if(kit.trip.returning){
                assert.match(kit.errand,back);
                turned=true;
            }
        }
        assert.ok(exchange>10 && done);
        assert.equal(kit.errand,'','ordinary dialogue comes back');
        assert.deepEqual([kit.x,kit.z],kit.home);
    }
});

test('pump choices, favor hand-ins, conversations and reduced motion keep priority over a bedtime visit',()=>{
    const {world,find}=scene(15);
    const v=Villagers.create(THREE,world,15,[],true),[kit]=v.people;
    assert.match(kit.errand,/cistern/);
    assert.equal(kit.jobs.length,0);
    v.setWorks([1]);
    assert.equal(kit.homeLine,'');
    kit.awaitingPickup=true;
    for(let i=0;i<300;i++)v.update(.05,spawn,false);
    assert.equal(kit.trip,null);
    kit.awaitingPickup=false;
    for(let i=0;i<300 && !kit.trip?.working;i++)v.update(.05,spawn,false);
    assert.equal(kit.trip.code,'refuge');
    const rest=kit.trip.working;
    assert.ok(rest>0);
    const near={x:kit.x-.87,z:kit.z};
    for(let i=0;i<40;i++)v.update(.05,near,false);
    assert.ok(kit.near && kit.focus>.97);
    assert.equal(kit.trip.working,rest);
    v.setWorks([1,8]);
    assert.match(kit.errand,/records hall/);
    v.update(.05,spawn,true);
    const hand=find('The paper boat'),quilts=find('River quilts'),angle=hand.rotation.x;
    for(let i=0;i<80;i++){
        v.update(.05,spawn,true);
        assert.equal(kit.trip.working,rest);
        assert.equal(hand.rotation.x,angle);
        assert.equal(quilts.scale.y,1);
    }
    for(let i=0;i<100;i++)v.update(.05,spawn,false);
    assert.ok(kit.trip.working<rest);
});

for(const {id,floor,home,gift} of cases)test(id+' shortcut keeps its own hero and leaves conversation and the real return route available',t=>{
    // This is a fresh in-memory DOM. A different selection stands in
    // for the normal player, which a lab jump must never load or write.
    const saved={version:1,highestDepth:7,coins:38};
    const g=openGame({town:true,query:'?moment='+id+'&built=10100#playtest',saved});
    const {api,window:w}=g;
    t.after(()=>w.close());
    const el=name=>w.document.getElementById(name);
    api.start();
    const {world,combat,depth,maze,townWorld,camera}=api.state;
    assert.equal(depth,0);
    assert.equal(combat.highestDepth,floor);
    assert.equal(combat.health,combat.maxHealth);
    assert.deepEqual([...combat.heritage.works],[1,2,5,6,8]);
    assert.equal(combat.coins,0);
    assert.ok(el('travel').classList.contains('hidden'));
    assert.ok(Town.canStand(maze,townWorld,api.position.x,api.position.z,0,.55));
    assert.equal(api.position.x,Story.view(id).x);
    assert.equal(api.position.z,Story.view(id).z);
    const item=world.getObjectByName(gift);
    world.updateMatrixWorld(true);
    const center=item.localToWorld(new THREE.Vector3(0,.124,.357));
    const aim=center.clone().sub(camera.position).normalize();
    const hit=new THREE.Raycaster(camera.position,aim,0,7).intersectObject(world,true)
        .find(h=>h.object.isMesh && h.object.visible && h.object.material.visible);
    assert.equal(hit?.object.name,item.name,'the actual offering is visible from the landing');
    const kit=world.getObjectByName('guide').position;
    Object.assign(api.position,{x:kit.x,z:kit.z+1.53});
    press(g,'KeyF');
    assert.equal(el('speaker').textContent,'Kit');
    assert.match(el('speech').textContent,home);
    assert.equal(el('talkAction').textContent,'View projects');
    press(g,'Escape');
    if(floor===15){
        const priorMax=combat.maxHealth;
        api.openShop('waygate');
        assert.ok(api.fastTravel(5));
        assert.equal(api.state.depth,5);
        assert.ok(!api.state.world.getObjectByName(gift));
        press(g,'KeyF');
        const back=api.state;
        assert.equal(back.depth,0);
        assert.equal(back.combat.highestDepth,15);
        assert.equal(back.combat.maxHealth,priorMax,'no second refuge bonus');
        assert.deepEqual([...back.combat.heritage.works],[1,2,5,6,8]);
        assert.notEqual(api.position.x,Story.view(id).x,'the preview camera runs only once');
        checkVillage(back.world);
        assert.equal(el('nameplates').children.length,4);
    }
    assert.deepEqual(g.errors,[]);
    assert.equal(w.localStorage.getItem(KEY),JSON.stringify(saved));
    assert.equal(w.localStorage.getItem('bellwick-test-v1'),null);
});

function checkVillage(root){
    const count=new Map();
    root.traverse(p=>count.set(p.name,(count.get(p.name)||0)+1));
    for(const name of ['guide','smith','rowan','keeper','traveler','The refuge','The trader’s stall','The paper boat']){
        assert.equal(count.get(name),1,name);
    }
}

test('a regular F15 return through an earlier checkpoint uses the same works and save selection',t=>{
    const works=[8,6,5,3,1],saved={version:1,highestDepth:15,coins:47,heritage:{found:31,works,credit:0,pack:''}};
    const g=openGame({town:true,saved}),{api,window:w}=g;
    t.after(()=>w.close());
    api.start();
    checkVillage(api.state.world);
    api.openShop('waygate');
    assert.ok(api.fastTravel(10));
    assert.equal(api.state.depth,10);
    press(g,'KeyF');
    assert.equal(api.state.depth,0);
    assert.equal(api.state.combat.highestDepth,15);
    assert.equal(api.state.combat.coins,47);
    checkVillage(api.state.world);
    assert.deepEqual([...api.state.combat.heritage.works],works);
    const stored=JSON.parse(w.localStorage.getItem(KEY));
    assert.equal(stored.highestDepth,15);
    assert.deepEqual(stored.heritage.works,works);
    assert.equal(w.localStorage.getItem('bellwick-test-v1'),null);
    assert.deepEqual(g.errors,[]);
});

