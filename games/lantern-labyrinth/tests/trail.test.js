const { test } = require('node:test');
const assert = require('node:assert/strict');
const Maze = require('../maze.js');
const Trail = require('../trail.js');

function corridor() {
    const grid = [[0, 0, 0, 0, 0]];
    grid.blocked = new Set(['2,0']);
    return { grid, exit: [4, 0], visited: new Set(['0,0', '1,0', '2,0', '3,0', '4,0']) };
}

function trace(maze, x = 0, z = 0, home = false, chests = null) {
    const dots = [], doors = [];
    let stack = 0;
    const ctx = {
        save() { stack++; }, restore() { stack--; },
        beginPath() {}, closePath() {}, lineTo() {}, stroke() {}, fill() {},
        moveTo(u, v) { if(this.fillStyle === '#ff9b36')doors.push([u, v]); },
        arc(u, v) { dots.push([u, v]); }
    };
    Trail.draw(ctx, maze, { x: x * 3.2, z: z * 3.2 }, 16, home, chests);
    assert.equal(stack, 0);
    return { dots, doors };
}

test('trail stops at the first unseen cell and expands as the player turns', () => {
    const maze = corridor();
    maze.visited.delete('1,0');
    assert.deepEqual(trace(maze), { dots: [], doors: [] });
    maze.visited.add('1,0');
    maze.visited.delete('2,0');
    assert.deepEqual(trace(maze), { dots: [[16, 8], [24, 8]], doors: [] });
    maze.visited.clear();
    assert.deepEqual(trace(maze), { dots: [], doors: [] });
});

test('a closed door gets a diamond that disappears when opened without moving', () => {
    const maze = corridor();
    const closed = trace(maze);
    assert.equal(closed.doors.length, 1);
    assert.equal(closed.doors[0][0], 40);
    assert.ok(!closed.dots.some(([u]) => u === 40));
    maze.grid.blocked.clear();
    const open = trace(maze);
    assert.deepEqual(open.doors, []);
    assert.ok(open.dots.some(([u]) => u === 40));
    assert.deepEqual(trace(maze, 3), { dots: [[64, 8]], doors: [] });
    assert.deepEqual(trace(maze, 4), { dots: [], doors: [] });
});

test('generated dungeons follow the opening route without changing discovery, and town stays clear', () => {
    const maze = Maze.dungeon(31, 'trail');
    const route = Maze.route(maze.grid, maze.start, maze.exit);
    maze.visited = new Set(route.slice(0, 7).map(c => c.join(',')));
    const { dots, doors } = trace(maze, ...maze.start);
    assert.equal(dots.length + doors.length, 12);
    assert.equal(maze.visited.size, 7);
    const town = Maze.town();
    town.visited = new Set(Maze.route(town.grid, town.start, town.exit).map(c => c.join(',')));
    assert.deepEqual(trace(town, ...town.start), { dots: [], doors: [] });
});

test('home routing uses the known detour and switching goals invalidates the cached line', () => {
    const maze = corridor();
    maze.start = [0,0];
    maze.grid.push([0,0,0,0,0]);
    maze.visited.delete('1,0');
    for (let x = 0; x <= 4; x++) maze.visited.add(x + ',1');
    const home = trace(maze, 2, 0, true);
    assert.deepEqual(home.dots[0], [40,16]);
    assert.deepEqual(trace(maze, 2, 0).dots[0], [48,8]);
    maze.visited.add('1,0');
    assert.deepEqual(trace(maze, 2, 0, true).dots[0], [32,8]);
});

test('treasure trail retargets on claim and stops at fog', () => {
    const maze = corridor(), chests = [4, 1].map(x => ({ x: x * 3.2, z: 0, state: 'closed' }));
    const route = () => trace(maze, 0, 0, false, chests).dots.length;
    assert.equal(route(), 1);
    chests[1].state = 'open';
    assert.ok(route() > 1);
    maze.visited.delete('1,0');
    assert.equal(route(), 0);
});
test('the ground guide keeps a constant mesh, stops at fog and updates on the same cache entry as the map',()=>{
    const T=require('../../../libs/three-0.128.0/three.min.js');
    const world=new T.Group(),clock={value:4};
    const guide=Trail.createGuide(T,world,clock,true),mesh=world.children[0];
    const maze=corridor(),p={x:0,z:0};
    maze.visited.delete('1,0');
    guide.update(Trail.route(maze,p));
    assert.equal(mesh.visible,false);
    assert.match(guide.turn(p,0),/right/);
    maze.visited.add('1,0');
    const route=Trail.route(maze,p);
    guide.update(route);
    assert.equal(mesh.visible,true);
    assert.equal(world.children.length,1);
    assert.equal(mesh.material.uniforms.motion.value,0);
    assert.equal(mesh.material.uniforms.clockTime,clock);
    assert.ok(mesh.geometry.drawRange.count<=18*6);
    assert.equal(guide.turn(p,-Math.PI/2),'');
    assert.equal(guide.turn(p,-Math.PI/2+.5,.8),'');
    assert.match(guide.turn(p,-Math.PI/2+.5,.32),/right/);
    assert.equal(Trail.route(maze,p),route);
    const version=mesh.geometry.attributes.position.version;
    guide.update(route);
    assert.equal(mesh.geometry.attributes.position.version,version);
    guide.update(null);
    assert.equal(mesh.visible,false);
    assert.equal(guide.turn(p,0),'');
    mesh.material.dispose();mesh.geometry.dispose();
});
test('an unseen sideways cell at the entrance never sends the player away from a visible passage',()=>{
    const {openGame,press}=require('./harness');
    const g=openGame({town:true,query:'?opening=1&trial=0#playtest'});
    try{
        g.api.start();
        press(g,'KeyH');g.window.document.getElementById('findRoute').click();
        const {world,maze,combat}=g.api.state;
        const data=Trail.route(maze,g.api.position,false,combat.chests);
        assert.ok(data.cells.length>=3);
        for(const [x,z] of data.cells)assert.ok(maze.visited.has(Math.round(x)+','+Math.round(z)));
        const mesh=world.getObjectByName('Wayfinding · lantern trail');
        assert.equal(mesh.visible,true);
        assert.doesNotMatch(g.window.document.getElementById('step').textContent,/Turn (left|right)/);
        press(g,'KeyM');g.window.document.getElementById('chestTrail').click();press(g,'Escape');
        assert.equal(mesh.visible,false);
        assert.deepEqual(g.errors,[]);
    }finally{g.dom.window.close()}
});

test('nearest target paths match the full path search on 100 opening maps, including ties, cuts and explored corridors',()=>{
    const Floor=require('../campaign-floor'),Pilot=require('../dungeon-pilot'),Combat=require('../combat');
    for(let seed=0;seed<100;seed++){
        const d=seed%5+1,maze=Floor.create(Pilot.seed(d,seed),d),run=new Combat.Run(maze,d);
        const {start,exit,grid}=maze;
        const search=Maze.paths(grid,start);
        const goals=run.chests.map(c=>[Math.round(c.x/3.2),Math.round(c.z/3.2)]);
        const nearest=goals.map(c=>Maze.route(grid,start,c,search)).filter(r=>r.length).sort((a,b)=>a.length-b.length)[0];
        assert.deepEqual(Maze.closestRoute(grid,start,goals),nearest);
        const path=Maze.route(grid,start,exit,search);
        assert.deepEqual(Maze.closestRoute(grid,start,[exit]),path);
        const seen=new Set(path.map(c=>c.join(',')));
        assert.deepEqual(Maze.closestRoute(grid,exit,[start],seen),path.slice().reverse());
        seen.delete(start.join(','));
        assert.deepEqual(Maze.closestRoute(grid,exit,[start],seen),[]);
    }
    const grid=[[0,0,0],[0,0,0],[0,0,0]];
    assert.deepEqual(Maze.closestRoute(grid,[1,1],[[0,1],[2,1]]),[[1,1],[0,1]]);
    assert.deepEqual(Maze.closestRoute(grid,[1,1],[[2,1],[0,1]]),[[1,1],[2,1]]);
});
test('looking elsewhere retains the same guide and mesh across discoveries until the route itself is revealed',()=>{
    const maze=corridor(), p={x:0,z:0};
    maze.visited.delete('2,0');
    const first=Trail.route(maze,p);
    maze.visited.add('0,1');
    assert.equal(Trail.route(maze,p),first);
    maze.visited.add('2,0');
    const second=Trail.route(maze,p);
    assert.notEqual(second,first);
    const T=require('../../../libs/three-0.128.0/three.min.js');
    const world=new T.Group(),another=new T.Group();
    const guide=Trail.createGuide(T,world,{value:0},false);
    guide.update(second);
    const mesh=world.children[0];
    guide.detach();
    assert.equal(world.children.length,0);
    assert.equal(mesh.visible,false);
    guide.attach(another);guide.update(first);
    assert.equal(another.children[0],mesh);
    mesh.geometry.dispose();mesh.material.dispose();
});

test('the real edge of the pump bank joins a safe route even when the nearest tile center is rock',()=>{
    const Floor=require('../campaign-floor');
    const map=Floor.create('rowan-1',1);
    const {grid,start}=map;
    for(const here of [[58.72,25.07],[58.68,25.10],[58.52,24.21]]){
        const origin=here.map(Math.round);
        assert.equal(grid[origin[1]][origin[0]],1);
        assert.ok(Maze.canStand(grid,here[0],here[1],1,.1));
        assert.ok(!Maze.canStand(grid,origin[0],origin[1],1,.1));
        const path=Trail.fromPosition(grid,here,[start]);
        assert.ok(path.length>1);
        assert.deepEqual(path.at(-1),start);
        assert.deepEqual(path[0],[58,origin[1]]);
        // Restrict the map to the known return path. There is no license
        // to route across an unseen corner to reach a closer anchor.
        map.visited=new Set([origin,...path].map(p=>p.join(',')));
        assert.deepEqual(Trail.fromPosition(grid,here,[start],map.visited),path);
        const p={x:here[0]*3.2,z:here[1]*3.2};
        const trail=Trail.route(map,p,true);
        assert.ok(trail.cells.length>2);
        assert.ok(Math.hypot(trail.cells[0][0]-here[0],trail.cells[0][1]-here[1])<1e-8);
        for(const [x,z] of trail.cells.slice(0,3)){
            assert.ok(Maze.canStand(grid,x,z,1,.1));
            assert.ok(map.visited.has(Math.round(x)+','+Math.round(z)));
        }
        assert.deepEqual(Trail.fromPosition(grid,here,[start],new Set([origin.join(',')])),[]);
    }
});
