const test=require('node:test');
const assert=require('node:assert/strict');
const Pilot=require('../dungeon-pilot');
const Floor=require('../campaign-floor');
const {Run}=require('../combat');
const Arts=require('../arts');
const Patterns=require('../patterns');

function arrival(seed){
    const r=new Run(Floor.create(Pilot.seed(10,seed),10),10);
    const index=r.entryRoute.findIndex(c=>r.maze.grid.blocked.has(c.join(',')));
    const [x,z]=r.entryRoute[index],[a,b]=r.entryRoute[index+1];
    const dx=a-x,dz=b-z;
    const at=(forward,side=0)=>({x:x*3.2+dx*forward-dz*side,z:z*3.2+dz*forward+dx*side,y:0});
    const crew=r.enemies.filter(e=>e.loom);
    const open=()=>{
        r.maze.doors.find(d=>d.x===x&&d.z===z).open=true;
        r.maze.grid.blocked.delete(x+','+z);
    };
    return {r,crew,open,at};
}

test('Crown weavers stay behind the closed door and have room for both silhouettes',()=>{
    class Earlier extends Run {placeLoom(){}}
    const roster=r=>r.enemies.map(e=>[e.id,e.tier,e.health,e.damage,e.speed,e.coins,e.notice]);
    let twins=0;
    for(let seed=0;seed<100;seed++){
        const {r,crew,open,at}=arrival(seed);
        const old=new Earlier(Floor.create(Pilot.seed(10,seed),10),10);
        assert.deepEqual(roster(r),roster(old),seed);
        const stance=at(-2.8);
        assert.ok(r.enemies.filter(e=>e.pattern).length<=10);
        for(const e of crew){
            assert.equal(e.model,5);
            assert.equal(e.rank,1);
            assert.equal(e.tier,'hunter');
            assert.ok(r.canStand(e.x,e.z,1.28));
            assert.ok(!r.clearLine(stance,e));
            assert.ok(!r.enemies.some(a=>a!==e&&Math.hypot(e.x-a.x,e.z-a.z)<2.49));
        }
        open();
        for(const e of crew)assert.ok(r.clearLine(stance,e),seed);
        if(crew.length===2){
            twins++;
            assert.equal(crew[0].partner,crew[1].id);
            assert.equal(crew[1].partner,crew[0].id);
        }
    }
    assert.ok(twins>=70,'most approaches meet the pair');
});

function cross(method){
    const {r,crew,open,at}=arrival(0);
    assert.equal(crew.length,2);
    r.enemies=crew;
    r.spawnClock=Infinity;
    const dt=1/30;
    for(let i=0;i<36;i++)r.update(dt,at(-3));
    assert.ok(crew.every(e=>!e.alert&&!e.tell));
    open();
    const door=at(0),forward=at(1);
    const entry=Math.max(...crew.map(e=>(e.x-door.x)*(forward.x-door.x)+(e.z-door.z)*(forward.z-door.z)))-6.15;
    const player=at(entry);
    r.update(dt,player);
    const first=crew[0].tell,second=crew[1].tell;
    assert.ok(first&&second);
    assert.equal(first.duration,second.duration);
    for(const t of [first,second]){
        assert.ok(t.low&&t.lane&&Patterns.inside(t,player));
        assert.ok(!Patterns.inside(t,at(entry,.85)));
        assert.ok(!Patterns.inside(t,at(entry-1.2)));
    }
    const pinned=[first.x,first.z,second.x,second.z];
    const before=r.health;
    for(let i=0;i<30;i++){
        if(i===7){
            if(method==='break'){
                r.hurtEnemy(crew[0],1);
                assert.ok(!crew[0].tell&&crew[1].tell);
            }
            if(method==='chime'||method==='resonance'){
                const trained=method==='resonance';
                if(trained)assert.ok(Arts.learn(r,2));
                assert.equal(Arts.perform(r,'pulse',player,0),trained?6:4);
            }
            if(method==='split'||method==='single'){
                r.multishotLevel=1;
                r.singleShot=method==='single';
                const e=crew[0],other=crew[1];
                // Aim at the inside shoulder to hold the second body in the cone.
                const x=e.x+.17*(other.x-e.x)-player.x;
                const z=e.z+.17*(other.z-e.z)-player.z;
                const y=e.height*.47-1.4,length=Math.hypot(x,y,z);
                assert.ok(r.shoot({...player,y:1.4},{x:x/length,y:y/length,z:z/length}));
            }
        }
        if(i>=12&&method==='jump'){
            const elapsed=(i-12)*dt;
            player.y=Math.max(0,5*elapsed-8*elapsed*elapsed);
        }
        if(i>=10&&method==='step'){
            Object.assign(player,at(entry,Math.min(.85,(i-9)*4.4*dt)));
            assert.ok(r.canStand(player.x,player.z,.32));
        }
        r.update(dt,player);
    }
    assert.deepEqual([first.x,first.z,second.x,second.z],pinned);
    return {loss:before-r.health,damage:Math.round(.87*crew[0].damage)};
}

test('one window covers both low strands, with ordinary sidestep and jump exits',()=>{
    for(const method of ['wait','break','single','chime']){
        const {loss,damage}=cross(method);
        assert.equal(loss,damage,method);
    }
    for(const method of ['step','jump','resonance','split'])assert.equal(cross(method).loss,0,method);
});

test('the first distant hit draws both weavers off their posts, never a passing arrow',()=>{
    const {r,crew,open,at}=arrival(0);
    r.enemies=crew;
    r.spawnClock=Infinity;
    const player=at(-2.8),dt=1/60;
    const start=crew.map(e=>[e.x,e.z]);
    open();
    for(let i=0;i<60;i++)r.update(dt,player);
    const target=crew[0];
    const x=target.x-player.x,z=target.z-player.z,y=target.height*.47-1.4,d=Math.hypot(x,y,z);
    assert.ok(r.shoot({...player,y:1.4},{x:x/d,y:y/d,z:z/d}));
    const health=target.health;
    for(let i=0;i<150&&target.health===health;i++){
        assert.deepEqual(crew.map(e=>[e.x,e.z]),start);
        assert.ok(crew.every(e=>e.loom&&!e.tell));
        r.update(dt,player);
    }
    assert.ok(target.health<health&&target.health>0&&target.provoked);
    for(let i=0;i<120;i++){
        r.update(dt,player);
        assert.ok(Math.hypot(crew[0].x-crew[1].x,crew[0].z-crew[1].z)>=2.49);
    }
    crew.forEach((e,i)=>{
        assert.ok(!e.loom&&r.canStand(e.x,e.z,e.radius));
        assert.notDeepEqual([e.x,e.z],start[i]);
    });
});

test('a broken sightline drops both strands and a lone Threadling moves freely',()=>{
    const {r,crew,open,at}=arrival(0);
    r.enemies=crew;
    const door=r.maze.doors.find(d=>d.x*3.2===at(0).x&&d.z*3.2===at(0).z);
    for(const e of crew)e.attack=0;
    open();
    r.update(1/30,at(0));
    assert.ok(crew.every(e=>e.tell));
    door.open=false;
    r.maze.grid.blocked.add(door.x+','+door.z);
    r.update(1/30,at(-3));
    assert.ok(crew.every(e=>!e.tell));
    const [first,other]=crew;
    r.hurtEnemy(first,first.health,true);
    const start=[other.x,other.z];
    open();
    other.attack=1;
    for(let i=0;i<10;i++)r.update(1/30,at(0));
    assert.ok(!other.loom);
    assert.notDeepEqual([other.x,other.z],start);
});

test('a weaver still searches after the shooter breaks sight or its partner falls',()=>{
    for(const solo of [true,false]){
        const {r,crew,open,at}=arrival(0);
        r.enemies=crew;
        r.spawnClock=Infinity;
        const [first,mate]=crew,player=at(-2.8);
        if(solo){r.enemies=[first];delete first.partner}
        const origin=[first.x,first.z],dt=1/30;
        for(let i=0;i<30;i++)r.update(dt,player);
        assert.ok(first.loom);
        assert.deepEqual([first.x,first.z],origin);
        open();
        r.hurtEnemy(first,1,false,player);
        if(!solo)r.hurtEnemy(mate,mate.health,true,player);
        const door=r.maze.doors.find(d=>d.x*3.2===at(0).x&&d.z*3.2===at(0).z);
        door.open=false;
        r.maze.grid.blocked.add(door.x+','+door.z);
        assert.ok(!r.clearLine(player,first));
        for(let i=0;i<15;i++)r.update(dt,player);
        assert.ok(!first.loom&&!first.tell&&first.provoked);
        assert.notDeepEqual([first.x,first.z],origin);
    }
});
