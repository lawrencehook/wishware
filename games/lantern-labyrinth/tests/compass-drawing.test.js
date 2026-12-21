const test = require('node:test');
const assert = require('node:assert/strict');
const { openGame, press } = require('./harness.js');

// Record the fog mask before the heading cone and markers are drawn.
function record(window) {
    const drawings = [];
    const proto = window.HTMLCanvasElement.prototype;
    const original = proto.getContext;
    proto.getContext = function (...args) {
        const ctx = original.apply(this, args);
        const view = { id:this.id, rings:[], copies:[] };
        drawings.push(view);
        let mask = true;
        ctx.arc = (x,y,r) => { if (mask) view.rings.push([x,y,r]); };
        ctx.clip = () => { mask=false; };
        ctx.drawImage = image => view.copies.push(image);
        ctx.clearRect = () => {};
        return ctx;
    };
    return id => drawings.filter(d => d.id===id);
}

test('moving dungeon compass paints nearby explored tiles directly and the journal retains distant discoveries', t => {
    const g = openGame({town:true, opening:3});
    t.after(() => g.window.close());
    const {api,window} = g, {maze} = api.state;
    const views = record(window), unit = maze.concept ? 22 : 32;
    maze.visited ??= new Set();
    for (let z=0; z<maze.size; z++) for (let x=0; x<maze.size; x++) {
        if ((x+z)%3) maze.visited.add(x+','+z);
    }
    api.start();
    const current = views('minimap').at(-1);
    assert.equal(current.copies.length, 0);
    const mask = new Set(current.rings.map(([x,z]) => (x/unit-.5)+','+(z/unit-.5)));
    assert.ok(mask.size>0 && mask.size<maze.visited.size);
    for (const key of mask) assert.ok(maze.visited.has(key), 'hidden terrain remains hidden');
    for (const key of maze.visited) {
        const [x,z] = key.split(',').map(Number);
        const distance = Math.max(Math.abs(x-api.position.x/3.2), Math.abs(z-api.position.z/3.2));
        if (distance*unit<=176+unit*.72) assert.ok(mask.has(key), 'edge of the compass includes '+key);
    }
    press(g,'KeyM');
    assert.equal(views('exploredMap').at(-1).rings.length, maze.visited.size);
    assert.deepEqual(g.errors,[]);
});

test('the village keeps reusing its illustrated map as the view turns', t => {
    const g = openGame({town:true});
    t.after(() => g.window.close());
    const views = record(g.window);
    g.api.start();
    const first = views('minimap').at(-1).copies[0];
    assert.ok(first);
    g.api.setHeading(1.3);
    g.tick(g.window.performance.now()+30);
    assert.ok(views('minimap').length>1);
    assert.equal(views('minimap').at(-1).copies[0],first);
    assert.deepEqual(g.errors,[]);
});
