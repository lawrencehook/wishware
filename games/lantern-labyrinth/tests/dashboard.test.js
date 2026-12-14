const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fs=require('node:fs');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
function open(t){
    const {window:w}=new JSDOM(read('dashboard.html'),{url:'http://localhost/dashboard.html',runScripts:'outside-only'});
    t.after(()=>w.close());
    const $=id=>w.document.getElementById(id);
    const dialog=$('review');
    dialog.showModal=()=>dialog.open=true;
    dialog.close=()=>{dialog.open=false;dialog.onclose()};
    w.DungeonPatterns=require('../patterns.js');
    w.eval(read('review-board.js'));
    w.eval(read('dashboard.js'));
    return {$,w,click:key=>$(key).click()};
}
test('dashboard previews are read-only and preserve prior browser feedback',t=>{
    const {$,w,click}=open(t);
    const prior='hollow-bell.review.skin.1';
    w.localStorage.setItem(prior,'legacy note');
    const before=$('summary').textContent;
    assert.equal(w.document.querySelector('textarea,input,select,[contenteditable]'),null);
    for(const button of w.document.querySelectorAll("button"))assert.doesNotMatch(button.textContent,/Approve|Request changes|Export notes/);
    click('begin');
    const first=$('preview').firstChild.src;
    click('next');
    assert.notEqual($('preview').firstChild.src,first);
    click('prev');
    assert.equal($('preview').firstChild.src,first);
    click('back');
    assert.equal($('preview').childElementCount,0);
    $('summary').children[1].click();
    assert.doesNotMatch($('items').textContent,/Frog voice selection/);
    $('summary').children[4].click();
    assert.match($('items').textContent,/Frog voice selection/);
    assert.equal($('summary').textContent,before);
    assert.equal(w.localStorage.length,1);
    assert.equal(w.localStorage.getItem(prior),'legacy note');
});

test('every dashboard preview is local and its source exists',t=>{
    const {w}=open(t);
    const keys=new Set();
    for(const [key,,,,url] of w.reviewBoard){
        assert.ok(!keys.has(key));keys.add(key);
        const file=url.split('?')[0];
        assert.match(file,/^(?:[a-z-]+\.html|\.\/)$/);
        assert.ok(read(file==='./'?'index.html':file).length>200);
    }
});
