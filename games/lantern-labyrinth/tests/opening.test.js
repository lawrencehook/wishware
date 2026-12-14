const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const {openGame,press}=require('./harness');
const Maze=require('../maze');
const {Run}=require('../combat');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');

test('opening storyboard uses actual generated rooms, routes and enemy counts',()=>{
    const {window:w}=new JSDOM(read('opening.html'),{url:'http://localhost/opening.html',runScripts:'outside-only'});
    try{
        const doc=w.document;
        for(const script of doc.scripts)w.eval(read(script.getAttribute('src')));
        assert.equal(doc.querySelectorAll('#beats svg').length,6);
        const cards=[...doc.querySelectorAll('#floors article')];
        assert.equal(cards.length,5);
        const shapes=new Set();
        for(const [i,card] of cards.entries()){
            const d=i+1,m=require("../campaign-floor").create(Maze.openingSeed(d),d),run=new Run(m,d);
            assert.equal(card.querySelector('.launch').getAttribute('href'),'./?opening='+d+'#playtest');
            assert.ok(card.textContent.includes(m.layout));
            assert.ok(card.textContent.includes(run.enemies.length+' foes'));
            const [direct,via]=Array.from(card.querySelectorAll('[data-route]'),el=>el.dataset.route.split(' '));
            assert.equal(card.querySelector('.boundary').getAttribute('d').split('Z').length-1,m.grid.contours.length);
            assert.deepEqual(direct,run.entryRoute.map(p=>p.join(',')));
            assert.equal(via[0],m.start.join(','));
            assert.equal(via.at(-1),m.exit.join(','));
            assert.ok(run.chests.filter(c=>via.includes(c.room.cx+','+c.room.cz)).length>=2);
            const [dx,dz]=m.approach;
            shapes.add(m.rooms[0].cells.map(([x,z])=>{
                x-=m.start[0];z-=m.start[1];
                return (x*dx+z*dz)+','+(x*dz-z*dx);
            }).sort().join(' '));
        }
        assert.equal(shapes.size,5);
        doc.getElementById('compare').click();
        assert.equal(doc.querySelectorAll('[data-layout]').length,5);
        assert.equal(doc.querySelectorAll('[data-layout]:not([hidden])').length,5);
        doc.getElementById('compare').click();
        assert.equal(doc.querySelectorAll('[data-layout][hidden]').length,5);
    }finally{w.close()}
});

test('all opening links launch the illustrated map without touching campaign or timing records',()=>{
    const saved={version:1,coins:42,highestDepth:15};
    for(let d=1;d<=5;d++){
        const game=openGame({opening:d,town:true,saved}),{window:w,api,errors}=game;
        try{
            assert.deepEqual(errors,[]);
            assert.equal(api.state.depth,d);
            assert.equal(api.state.maze.seed,Maze.openingSeed(d));
            assert.equal(api.state.combat.coins,0);
            assert.equal(api.state.combat.highestDepth,d);
            assert.equal(w.document.getElementById('play').textContent,'Enter floor '+d);
            api.start();
            assert.equal(api.state.phase,'playing');
            press(game,'KeyM');
            assert.equal(api.state.phase,'map');
            assert.match(w.document.getElementById('roomNote').textContent,[null,/bells/,/hooks/,/scarf/,/brass tags/,/tags glow/][d]);
            assert.equal(w.localStorage.getItem('bellwick-test-v1'),null);
            assert.deepEqual(JSON.parse(w.localStorage.getItem('dungeon-progress-v1')),saved);
            assert.deepEqual(errors,[]);
        }finally{w.close()}
    }
});

test('Twin Moons keeps two distinct enclosed islands and the Eye opens into a central arena',()=>{
    for(let i=0;i<100;i++){
        const m=Maze.dungeon(31,'moons-'+i,1),[dx,dz]=m.approach;
        const site=(x,z)=>[15+dx*x-dz*z*m.turn,15+dz*x+dx*z*m.turn];
        const rock=m.grid.map(row=>row.map(v=>1-v));
        const left=site(-6,-1),right=site(5,-1),[x,z]=site(0,-2);
        assert.equal(m.grid[z][x],0);
        for(const center of [left,right]){
            const mass=Maze.paths(rock,center);
            assert.ok(mass.queue.length>45);
            assert.ok(!mass.distance.has('0,0'));
            assert.ok(!mass.distance.has((center===left?right:left).join(',')));
        }
    }
    const eye=Maze.dungeon(31,'pupil',5);
    assert.ok(eye.rooms[1].cells.length>=60);
    assert.equal(Maze.roomAt(eye,15,15),eye.rooms[1]);
});
