const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const {openGame,press,THREE}=require('./harness');
const Deep=require('../deep-routes');
const Landmarks=require('../deep-landmarks');
const Floor=require('../campaign-floor');
const Maze=require('../maze');
const {Run}=require('../combat');
const plans=require('../design/layouts');
const Geometry=require('../plan-geometry');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');

test('the three surveys replace repeating layouts only after the first fifteen floors',()=>{
    const old=new Set(),fresh=new Set();
    for(let d=1;d<=31;d++){
        const deep=Deep.create('atlas',d);
        if(![18,24,27].includes(d))assert.equal(deep,null);
        if(d<=15||d>30)continue;
        const previous=Floor.create('atlas',d);
        old.add(previous.layoutId);
        fresh.add((deep||previous).layoutId);
        if(deep)assert.equal(deep.rooms[1].kind,previous.rooms[1].kind);
    }
    assert.equal(old.size,10);
    assert.equal(fresh.size,13);
});

for(const depth of Deep.depths)test('F'+depth+' matches its drawing and every room has a walkable route to every other room',()=>{
    const map=Deep.create(Deep.surveySeed(depth),depth);
    const {grid,rooms,start,exit}=map;
    const art=plans.find(p=>p.id===map.layoutId);
    assert.deepEqual(grid.contours,Geometry.trace(art).map(loop=>loop.map(([x,z])=>[2+x/6,12+z/6])));
    assert.deepEqual(new Set(rooms.map(r=>r.kind)),new Set(Object.keys(Maze.names)));
    assert.equal(Maze.paths(grid,start).queue.length,grid.flat().filter(v=>!v).length);
    assert.deepEqual([rooms[0].cx,rooms[0].cz],start);
    assert.deepEqual([rooms.at(-1).cx,rooms.at(-1).cz],exit);
    for(const from of rooms){
        assert.ok(Maze.canStand(grid,from.cx,from.cz,1,.9));
        for(const [x,z] of from.cells)assert.equal(map.roomGrid[z][x],from);
        for(const to of rooms)if(from!==to){
            const path=Maze.route(grid,[from.cx,from.cz],[to.cx,to.cz]);
            assert.ok(path.length>=2);
            const line=Maze.smoothRoute(grid,path);
            for(let k=1;k<line.length;k++){
                const [x,z]=line[k-1],dx=line[k][0]-x,dz=line[k][1]-z;
                const steps=Math.ceil(Math.hypot(dx,dz)*20);
                for(let n=0;n<=steps;n++)assert.ok(Maze.canStand(grid,x+dx*n/steps,z+dz*n/steps,1,.12),
                    from.name+' to '+to.name+' crosses stone');
            }
        }
    }
    const run=new Run(map,depth);
    assert.equal(run.chests.length,3);
    assert.equal(run.chests.filter(c=>c.guarded).length,1);
    for(const e of run.enemies)assert.ok(run.canStand(e.x,e.z,e.radius),e.name+' starts in a wall');
    for(const chest of run.chests)assert.ok(run.canStand(chest.x,chest.z,1.5));
    const guard=run.chests.find(c=>c.guarded);
    assert.ok(run.openChest(guard));
    assert.equal(guard.guards.length,2);
    const [left,right]=guard.guards.map(id=>run.enemies.find(e=>e.id===id));
    for(const foe of [left,right]){
        assert.ok(Math.hypot(foe.x-guard.x,foe.z-guard.z)>6);
        assert.ok(run.canStand(foe.x,foe.z,foe.radius));
        assert.ok(run.clearLine(foe,guard));
    }
    assert.ok((left.x-guard.x)*(right.x-guard.x)+(left.z-guard.z)*(right.z-guard.z)<0);
    const loot=Deep.guide(run,true);
    assert.notDeepEqual(loot.path,run.entryRoute);
    assert.ok(run.chests.filter(c=>loot.points.some(([x,z])=>x===c.room.cx&&z===c.room.cz)).length>=2);
    grid.blocked.add(start.join(','));
    grid[exit[1]][exit[0]]=1;
    rooms[0].pillars.push(start);
    const again=Deep.create(map.seed,depth);
    assert.equal(again.grid.blocked.size,0);
    assert.equal(again.grid[exit[1]][exit[0]],0);
    assert.deepEqual(again.rooms[0].pillars,[]);
});

test('each survey has one distinct arch relief clear of the entire doorway and surrounding wall',()=>{
    const names=new Set();
    for(let d=1;d<=31;d++){
        const rail=new THREE.Group(),map=Deep.create('art',d);
        if(!map){
            assert.equal(Landmarks.build(THREE,rail,d,8),null);
            assert.equal(rail.children.length,0);
            continue;
        }
        const room=map.rooms[0],mouth=(room.x2-room.x1+1)*1.6;
        rail.position.set(room.cx*3.2,0,room.cz*3.2);
        rail.rotation.y=Math.atan2(...map.approach);
        const relief=Landmarks.build(THREE,rail,d,mouth);
        rail.updateMatrixWorld(true);
        names.add(relief.name);
        assert.equal(rail.children.length,1);
        assert.equal(relief.castShadow,false);
        assert.equal(relief.material.transparent,false);
        assert.ok(relief.geometry.index.count<1500*3);
        const a=relief.geometry.attributes.position;
        for(let i=0;i<a.count;i++){
            const p=new THREE.Vector3().fromBufferAttribute(a,i);
            assert.ok(Number.isFinite(p.x+p.y+p.z)&&p.y>0&&p.y<6);
            assert.ok(Math.abs(p.x)>1.5||p.y>3.1,'Blocked arch on F'+d);
            p.applyMatrix4(relief.matrixWorld);
            assert.ok(Maze.canStand(map.grid,p.x,p.z,3.2,0),'Wall clipping on F'+d);
        }
        relief.geometry.dispose();
        relief.material.dispose();
    }
    assert.equal(names.size,3);
});

test('the contact sheet opens the exact illustrated survey with an isolated, fully funded veteran',t=>{
    const {window:w}=new JSDOM(read('opening.html'),{url:'http://localhost/opening.html#deep-routes',runScripts:'outside-only'});
    t.after(()=>w.close());
    for(const script of w.document.scripts)w.eval(read(script.getAttribute('src')));
    const cards=w.document.querySelectorAll('#surveys article');
    assert.equal(cards.length,3);
    const saved={version:1,highestDepth:3,coins:61};
    for(const [i,card] of cards.entries()){
        const depth=Deep.depths[i];
        const url=new URL(card.querySelector('.launch').href);
        const returning=new URL(card.querySelector('.returning').href);
        assert.equal(returning.hash,'#playtest');
        assert.equal(returning.searchParams.get('build'),'returning');
        assert.equal(+returning.searchParams.get('survey'),depth);
        assert.equal(url.hash,'#playtest');
        assert.equal(+url.searchParams.get('survey'),depth);
        const game=openGame({town:true,saved,query:url.search+url.hash});
        try{
            const {api,window}=game;
            const {maze,combat}=api.state;
            assert.equal(api.state.depth,depth);
            assert.equal(maze.seed,Deep.surveySeed(depth));
            assert.equal(maze.layoutId,Deep.create(maze.seed,depth).layoutId);
            assert.equal(window.Arts.points(combat),0);
            assert.equal(combat.talents,42);
            assert.equal(combat.archeryLevel,20);
            assert.equal(combat.maxHealth,250);
            assert.equal(combat.damage,181);
            assert.ok(api.state.world.getObjectByName(({18:'Wax lanterns',24:'Breathing pipes',27:'Tide scrolls'})[depth]));
            assert.ok(card.textContent.includes(maze.layout));
            assert.ok(card.textContent.includes(combat.enemies.length+' foes'));
            const [direct,loot]=Array.from(card.querySelectorAll('[data-route]'),p=>p.dataset.route.split(' '));
            assert.deepEqual(direct,Array.from(combat.entryRoute,p=>p.join(',')));
            assert.deepEqual(loot,Deep.guide(combat,true).path.map(p=>p.join(',')));
            assert.equal(loot[0],maze.start.join(','));
            assert.equal(loot.at(-1),maze.exit.join(','));
            assert.ok(combat.chests.filter(c=>loot.includes(c.room.cx+','+c.room.cz)).length>=2);
            api.start();
            press(game,'KeyM');
            assert.equal(api.state.phase,'map');
            assert.deepEqual(JSON.parse(window.localStorage.getItem('dungeon-progress-v1')),saved);
            assert.equal(window.localStorage.getItem('bellwick-test-v1'),null);
            assert.deepEqual(game.errors,[]);
        }finally{game.dom.window.close()}
    }
});
