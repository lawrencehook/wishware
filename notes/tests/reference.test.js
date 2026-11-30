const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
function pages(dir) { return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e => e.isDirectory() && !e.name.startsWith('.') ? pages(path.join(dir,e.name)) : e.name === 'index.html' ? [path.join(dir,e.name)] : []); }
function open(relative='index.html') {
    const dom = new JSDOM(fs.readFileSync(path.join(root,relative),'utf8'), {runScripts:'outside-only',url:'http://localhost/notes/'+relative});
    for (const script of ['search-index.js','app.js']) dom.window.eval(fs.readFileSync(path.join(root,script),'utf8'));
    return dom;
}
function loadLesson(dom, name) {
    for (const script of ['lesson-plot.js', name]) dom.window.eval(fs.readFileSync(path.join(root,script),'utf8'));
}
test('all generated pages have valid internal routes, assets, and fragment targets', () => {
    const all = pages(root); assert.equal(all.length,81);
    const fragments = new Map();
    const linkedFragments = [];
    const index = open();
    for (const file of all) {
        const dom = new JSDOM(fs.readFileSync(file,'utf8'));
        const doc = dom.window.document;
        const ids = [...doc.querySelectorAll('[id]')].map(element => element.id);
        assert.equal(new Set(ids).size, ids.length, file);
        fragments.set(file, new Set(ids));
        assert.equal(doc.querySelectorAll('h1').length,2); // page and initially hidden search heading
        for (const node of doc.querySelectorAll('a[href],script[src],link[href],img[src]')) {
            const href = node.getAttribute('href') || node.getAttribute('src');
            if (/^https?:/.test(href)) continue;
            const [pathname,fragment] = href.split('#');
            const target = pathname ? path.resolve(path.dirname(file),pathname.split('?')[0]) : file;
            assert.ok(fs.existsSync(target),`${file}: missing ${href}`);
            if (fragment && target === file) assert.ok(doc.getElementById(fragment),`${file}: missing #${fragment}`);
            if (fragment && target !== file) linkedFragments.push({ file, target, fragment });
        }
        if (file.split(path.sep).length === root.split(path.sep).length+3) {
            for (const id of ['definitions','theorems','applications','assumptions','exercises']) assert.ok(doc.getElementById(id));
            assert.ok(doc.querySelectorAll('.exercise').length>=2);
            assert.equal(doc.querySelectorAll('.solution[open]').length,0);
            assert.equal(doc.querySelectorAll('.tree a[aria-current="page"]').length,1);
        }
        dom.window.close();
    }
    for (const {file, target, fragment} of linkedFragments) {
        if (fragments.has(target)) assert.ok(fragments.get(target).has(fragment), `${file}: missing ${target}#${fragment}`);
    }
    for (const topic of index.window.MATH_INDEX) {
        for (const {fragment} of topic.passages) {
            assert.ok(fragments.get(path.join(root, topic.url)).has(fragment), `${topic.url}#${fragment}`);
        }
    }
    index.window.close();
});
test('search finds theorem text, safely handles markup, and recovers from no results', () => {
    const dom=open(), doc=dom.window.document, input=doc.getElementById('topic-search');
    const search=q=>{ input.value=q;input.dispatchEvent(new dom.window.Event('input')); };
    search('Maschke'); assert.match(doc.querySelector('.search-excerpt').textContent,/Maschke/); assert.ok(doc.querySelector('#result-list a').href.endsWith('/representations/basics/index.html#theorems-maschke-theorem'));
    assert.equal(doc.getElementById('page-content').hidden,true);
    search('<img src=x onerror=alert(1)>'); assert.equal(doc.querySelectorAll('#result-list img').length,0);
    assert.match(doc.getElementById('search-status').textContent,/0 sheets/);
    search(''); assert.equal(doc.getElementById('page-content').hidden,false); assert.equal(doc.getElementById('search-results').hidden,true);
    dom.window.close();
});
test('nested sheets resolve search results from the section root and keyboard controls work', () => {
    const dom=open('statistics/regression/index.html'), doc=dom.window.document, input=doc.getElementById('topic-search');
    doc.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'/',bubbles:true}));
    assert.equal(doc.activeElement,input);
    input.value='Bayes'; input.dispatchEvent(new dom.window.Event('input'));
    assert.ok([...doc.querySelectorAll('#result-list a')].some(a=>a.href==='http://localhost/notes/probability/conditioning/index.html'));
    doc.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    assert.equal(input.value,''); assert.equal(doc.getElementById('page-content').hidden,false);
    doc.getElementById('tree-toggle').click(); assert.equal(doc.getElementById('tree-toggle').getAttribute('aria-expanded'),'false');
    dom.window.close();
});

test('new branches are indexed by their definitions and named theorems', () => {
    const dom=open(), doc=dom.window.document, input=doc.getElementById('topic-search');
    for (const [query, target] of [['Dijkstra','algorithms/graphs'],['NAND','computer-science/logic-circuits'],['Cook–Levin','computation/complexity'],['dominated convergence','measure-theory/convergence'],['Yoneda','category-theory/functors'],['Reidemeister','knots-braids/knots'],['van Kampen','topology/coverings'],['Cauchy sequence','real-analysis/completeness'],['residue','complex-analysis/residues']]) {
        input.value=query; input.dispatchEvent(new dom.window.Event('input'));
        assert.ok([...doc.querySelectorAll('#result-list a')].some(a=>a.pathname.endsWith('/'+target+'/index.html')), query);
    }
    assert.equal(dom.window.MATH_INDEX.length,63);
    dom.window.close();
});

test('prerequisite backlinks connect analysis to prediction', () => {
    const dom=open('measure-theory/integration/index.html');
    const section=[...dom.window.document.querySelectorAll('.connections')].find(s=>s.querySelector('h2').textContent==='Build on this');
    assert.ok([...section.querySelectorAll('a')].some(a=>a.href.endsWith('/probability/conditional-expectation/index.html')));
    dom.window.close();
});

test('worked examples are deep-linkable and indexed, and optional on other sheets', () => {
    const dom = open('statistics/regression/index.html');
    const doc = dom.window.document;
    assert.ok(doc.querySelector('.section-nav a[href="#worked-example"]'));
    assert.match(doc.querySelector('#worked-example h3').textContent, /nonzero residuals/);
    assert.ok(doc.querySelectorAll('#worked-example ol li').length >= 2);
    const input = doc.getElementById('topic-search');
    input.value = 'centered cross-product sum';
    input.dispatchEvent(new dom.window.Event('input'));
    assert.match(doc.querySelector('.search-excerpt').textContent, /centered cross-product sum/);
    doc.querySelector('#result-list a').click();
    assert.equal(doc.getElementById('page-content').hidden, false);
    assert.equal(dom.window.location.hash, '#worked-example');
    assert.equal(doc.activeElement.id, 'worked-example');
    dom.window.close();

    const other = open('algebra/polynomials/index.html');
    assert.equal(other.window.document.querySelector('.section-nav a[href="#worked-example"]'), null);
    other.window.close();
});

test('Lean sheets present the exact downloadable source and lead into induction', () => {
    for (const slug of ['lean-proofs', 'lean-quantifiers', 'lean-induction', 'lean-sets']) {
        const dom = open(`foundations/${slug}/index.html`);
        const doc = dom.window.document;
        const source = fs.readFileSync(path.join(root, 'examples', slug + '.lean'), 'utf8').trimEnd();
        assert.equal(doc.querySelector('#worked-example code').textContent, source.replace(/\r\n/g, '\n'));
        assert.ok(doc.querySelector('#worked-example a[download]').href.endsWith('/examples/' + slug + '.lean'));
        assert.ok(doc.querySelector('.tree a[href$="lean-induction/index.html"]'));
        dom.window.close();
    }
});

test('comparison tables name the dimensions and reading paths link to practice', () => {
    const dom = open('measure-theory/convergence/index.html');
    const doc = dom.window.document;
    assert.ok(doc.querySelector('.section-nav a[href="#compare"]'));
    assert.deepEqual([...doc.querySelectorAll('#compare th[scope="col"]')].map(th => th.textContent),
        ['Result', 'What to check', 'What you get']);
    dom.window.close();

    const home = open();
    assert.equal(home.window.document.querySelectorAll('.path-practice').length, 21);
    home.window.close();
});

test('equations use native MathML and figures have captions and alt text', () => {
    const dom = open('statistics/regression/index.html');
    const doc = dom.window.document;
    assert.equal(doc.querySelectorAll('.topic-intro math[display="block"]').length, 2);
    assert.equal(doc.querySelectorAll('#worked-example math[display="block"]').length, 2);
    assert.ok(doc.querySelector('#worked-example math mfrac'));
    assert.ok(doc.querySelector('.section-nav a[href="#figure"]'));
    const figure = doc.querySelector('figure#figure');
    assert.match(figure.querySelector('figcaption').textContent, /vertical differences/);
    assert.equal(figure.querySelectorAll('img[alt]:not([alt=""])').length, 2);
    dom.window.close();
});

test('opening examples and notation lead into the formal sheet', () => {
    const dom = open('probability/conditional-expectation/index.html');
    const doc = dom.window.document;
    const opening = doc.querySelector('.topic-intro #opening-example');
    const notation = doc.querySelector('details.notation');
    assert.match(opening.textContent, /Predict a roll/);
    assert.match(notation.textContent, /conditioning on σ\(Y\)/);
    assert.ok(opening.compareDocumentPosition(doc.querySelector('.topic-intro math')) & dom.window.Node.DOCUMENT_POSITION_FOLLOWING);
    assert.match(doc.querySelector('#exercise-3').textContent, /Cumulative/);
    dom.window.close();
});

test('working with Mathlib pairs the membership argument with its Lean proof', () => {
    const dom = open('foundations/lean-sets/index.html');
    const doc = dom.window.document;
    const sideBySide = doc.querySelector('#worked-example .parallel-proof');
    assert.match(sideBySide.querySelector('ol').textContent, /arbitrary input/);
    assert.match(sideBySide.querySelector('code').textContent, /import Mathlib\.Data\.Set\.Image/);
    dom.window.close();
});

test('changing predictor separation moves the coefficients and preserves the QR fitted values', () => {
    const dom = open('linear-algebra/fitting-a-line/index.html');
    const doc = dom.window.document;
    assert.equal(doc.querySelector('#fit-interactive').hidden, true);
    assert.equal(doc.querySelectorAll('[data-fit-data] tbody tr').length, 5);
    loadLesson(dom, 'fit-lesson.js');

    const values = () => [...doc.querySelectorAll('[data-fit-data] tbody tr')].map(row => Number(row.cells[3].textContent));
    const beta = id => Number(doc.getElementById(id).textContent);
    const adjust = (id, value) => {
        const slider = doc.getElementById(id);
        slider.value = value;
        slider.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    };
    assert.deepEqual(values(), [0.5, 1.25, 2, 2.75, 3.5]);
    assert.equal(doc.querySelector('#fit-separation').disabled, true);
    doc.querySelector('#fit-duplicate').click();
    assert.equal(doc.querySelector('#fit-separation').disabled, false);
    assert.equal(beta('fit-beta-x'), -0.05);
    assert.equal(beta('fit-beta-w'), 0.8);
    const twoPredictorValues = values();
    assert.deepEqual(twoPredictorValues, [0.58, 1.09, 2.16, 2.59, 3.58]);
    adjust('fit-separation', -2);
    assert.equal(beta('fit-beta-x'), -7.25);
    assert.equal(beta('fit-beta-w'), 8);
    assert.deepEqual(values(), twoPredictorValues);
    adjust('fit-steps', 0);
    const initialError = beta('fit-sse');
    adjust('fit-steps', 200);
    assert.ok(beta('fit-sse') < initialError);
    assert.ok(beta('fit-sse') > 0.05);
    dom.window.close();
});

test('prediction adds new-response noise and keeps widths fixed across redraws at the same settings', () => {
    const dom = open('statistics/from-fitting-to-prediction/index.html');
    const doc = dom.window.document;
    let seed = 6107;
    dom.window.Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    assert.equal(doc.querySelector('#prediction-interactive').hidden, true);
    loadLesson(dom, 'prediction-lesson.js');
    assert.equal(doc.querySelector('#prediction-interactive').hidden, false);

    const get = id => doc.getElementById('prediction-' + id);
    const width = type => Number(get(type + '-width').textContent);
    const adjust = (id, value) => {
        get(id).value = value;
        get(id).dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    };
    adjust('size', 5);
    assert.equal(width('mean'), 0.7);
    assert.equal(width('new'), 1.72);
    adjust('size', 20);
    assert.equal(width('mean'), 0.35);
    assert.equal(width('new'), 1.61);
    adjust('target', 2);
    assert.ok(width('mean') > 0.35);
    assert.ok(width('new') > 1.61);
    adjust('target', 0);
    const previous = get('mean-interval').textContent;
    get('resample').click();
    assert.notEqual(get('mean-interval').textContent, previous);
    assert.equal(width('mean'), 0.35);
    assert.equal(width('new'), 1.61);
    adjust('noise', 0.8);
    assert.equal(width('mean'), 0.7);
    assert.equal(width('new'), 3.21);
    assert.match(get('outcome').textContent, /true mean is 2/);
    dom.window.close();
});
