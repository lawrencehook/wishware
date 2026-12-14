const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

test('concept sheets draw at rest, keep decisions across sheets, and allow undo', () => {
    const read = file => fs.readFileSync(path.join(__dirname, '../design', file), 'utf8');
    const { window } = new JSDOM(read('concepts.html'), {url:'https://example.test/', runScripts:'outside-only'});
    const doc = window.document;
    const noOp = () => {};
    let depth = 0;
    const ctx = new Proxy({
        save(){ depth++; }, restore(){ depth--; },
        createLinearGradient: () => ({addColorStop:noOp}),
        createRadialGradient: () => ({addColorStop:noOp})
    }, {get:(obj,key) => obj[key] ?? noOp});
    window.HTMLCanvasElement.prototype.getContext = () => ctx;
    window.Path2D = class {
        constructor(d) { assert.doesNotMatch(String(d),/NaN|Infinity/); }
        ellipse() {} arc() {} moveTo() {}
    };
    const frames=new Map();
    let serial=0;
    window.requestAnimationFrame=fn=>{frames.set(++serial,fn);return serial};
    window.cancelAnimationFrame=id=>frames.delete(id);
    function flush(){while(frames.size){const [id,fn]=frames.entries().next().value;frames.delete(id);fn(100)}}
    window.matchMedia = () => ({matches:true});
    window.IntersectionObserver = class {
        constructor(cb) { this.cb = cb; }
        observe(target) { this.cb([{target,isIntersecting:true}]); }
        disconnect(){}
    };
    try {
        window.HTMLDialogElement.prototype.showModal = function() { this.open = true; };
        window.HTMLDialogElement.prototype.close = function() { this.open = false; };
        for (const script of doc.querySelectorAll('script[src]')) window.eval(read(script.getAttribute('src').split('?')[0]));
        flush();
        const concepts = ['monster','layout','architecture','interior','vegetation','wall','effect']
            .flatMap(kind => window[kind+'Concepts']);
        assert.ok(concepts.length >= 150);
        assert.equal(doc.querySelectorAll('nav button').length,8);
        assert.ok(doc.querySelector('#status').textContent.includes('/ '+concepts.length+' reviewed'));
        assert.equal(new Set(concepts.map(m => m.id)).size,concepts.length);
        for (const item of concepts) {
            assert.ok(item.name && item.description && item.tag);
            for (const t of [0,2.5,27]) item.draw(ctx,t);
            assert.equal(depth,0,item.name);
        }
        const click = selector => doc.querySelector(selector).click();
        click('[data-vote=yes]');
        window.location.hash = 'layouts';
        window.onhashchange();
        assert.equal(doc.querySelectorAll('article').length,window.layoutConcepts.length);
        click('[data-vote=no]');
        assert.match(doc.querySelector('#status').textContent,/^2 /);
        window.location.hash = 'monsters';
        window.onhashchange();
        assert.equal(doc.querySelector('[data-vote=yes]').getAttribute('aria-pressed'),'true');
        click('[data-vote=yes]');
        assert.match(doc.querySelector('#status').textContent,/^1 /);
        window.location.hash='architecture';
        window.onhashchange();
        assert.ok(doc.querySelector('#motion').hidden);
        click('.preview');
        click('#match');
        assert.equal(doc.querySelector('#name').textContent,window.interiorConcepts[0].name);
        click('#yes');
        click('#close');
        window.location.hash='interiors';
        window.onhashchange();
        assert.equal(doc.querySelector('[data-vote=yes]').getAttribute('aria-pressed'),'true');
        assert.match(doc.querySelector('#status').textContent,/^2 /);
        window.location.hash='effects';
        window.onhashchange();
        assert.equal(doc.querySelector('#motion').hidden,false);
        assert.equal(doc.querySelectorAll('article').length,window.effectConcepts.length);

        window.location.hash='evolution';
        window.onhashchange();
        flush();
        const status = doc.querySelector('#status');
        assert.match(status.textContent,/^0 \/ 185 reviewed/);
        assert.equal(doc.querySelectorAll('.lineage').length,37);
        const stages = [...doc.querySelectorAll('.lineage canvas')].map(canvas=>canvas.concept);
        assert.equal(stages.length,185);
        assert.equal(new Set(stages.map(i=>i.id)).size,185);
        for(const [index,stage] of stages.entries()) {
            assert.equal(stage.rank,index % 5 + 1);
            assert.ok(stage.name && stage.description && stage.movement && stage.types.length);
            if(stage.rank===(stage.live?1:3)) assert.equal(stage.name,stage.family);
            for(const t of [0,2.5,27]) stage.draw(ctx,t);
            assert.equal(depth,0,stage.name);
        }
        const filter = (id,value) => {
            const ctl = doc.getElementById(id);
            ctl.value = value;
            ctl.onchange();
        };
        assert.deepEqual(stages.filter(s=>s.live&&s.rank===1).map(s=>s.name),
            ['Wanderer','Hunter','Sentinel','Cinder Moth','Exit guardian']);
        filter('source','live');
        assert.equal(doc.querySelectorAll('article').length,25);
        filter('source','');
        filter('kind','Magic');
        filter('movement','Aerial');
        const airborne = stages.filter(i=>i.types.includes('Magic') && i.movement==='Aerial');
        assert.equal(doc.querySelectorAll('article').length,airborne.length);
        assert.ok(airborne.some(i=>i.family==='Vesper Crown'));
        click('.preview');
        assert.equal(doc.querySelector('#name').textContent,airborne[0].name);
        click('#next');
        assert.equal(doc.querySelector('#name').textContent,airborne[1].name);
        const note = doc.querySelector('#note');
        note.value = 'Keep this silhouette';
        note.oninput();
        click('#yes');
        click('#close');
        assert.match(status.textContent,/^1 \/ 185/);
        filter('filter','yes');
        assert.equal(doc.querySelectorAll('article').length,1);
        click('.preview');
        assert.equal(note.value,'Keep this silhouette');
        let exported,filename;
        window.Blob = class { constructor(parts) { exported = parts.join(''); } };
        window.URL.createObjectURL = () => 'blob:review';
        window.HTMLAnchorElement.prototype.click = function() { filename = this.download; };
        click('#save');
        assert.equal(filename,'hollow-bell-evolution.md');
        assert.ok(exported.includes(airborne[1].id));
        assert.ok(exported.includes('Keep this silhouette'));
        assert.ok(!exported.includes('layout-'));
        click('#close');
        window.location.hash='monsters';
        window.onhashchange();
        assert.match(status.textContent,/^2 \/ 161/);
        window.location.hash='evolution';
        window.onhashchange();
        assert.match(status.textContent,/^1 \/ 185/);
    } finally { window.close(); }
});
