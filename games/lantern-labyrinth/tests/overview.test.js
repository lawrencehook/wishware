const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
function open(t,page='overview.html'){
    const {window:w}=new JSDOM(read(page),{url:'http://localhost/'+page,runScripts:'outside-only'});
    t.after(()=>w.close());
    const picks=[31,6,18,9,23,12,35,4,20,30];
    w.localStorage.setItem('bellwick.primaries.v1',JSON.stringify(picks));
    w.localStorage.setItem('dungeon-progress-v1',JSON.stringify({version:1,highestDepth:5}));
    const doc=w.document;
    const dialog=doc.querySelector('dialog');
    dialog.showModal=()=>dialog.open=true;
    dialog.close=()=>{dialog.open=false;dialog.onclose()};
    w.Worker=class {
        terminate(){}
        postMessage(data){
            const self={postMessage:data=>this.onmessage({data})};
            require('node:vm').runInNewContext(read('arena-worker.js'),{
                self,importScripts(){},performance,ArenaLeague:require('../arena-league'),ArenaSim:require('../arena-sim')
            });
            self.onmessage({data});
        }
    };
    for(const script of doc.scripts)w.eval(read(script.getAttribute('src')));
    return {doc,w,picks};
}
test('overview follows the saved lineup, campaign and seeded league without recording feedback',t=>{
    const {doc}=open(t);
    assert.match(doc.querySelector('#village').textContent,/2 \/ 4 floor rewards/);
    assert.match(doc.querySelector('#dungeon').textContent,/Deepest floor 5/);
    assert.equal(doc.querySelectorAll('#work .totals a').length,5);
    assert.equal(doc.querySelector('table, .portrait, script[src="arena-sim.js"]'),null);
    assert.ok(doc.querySelector('a[href="primary-roster.html"]'));
});
test('Primary roster follows saved picks and seeded league without recording feedback',t=>{
    const {doc,w,picks}=open(t,'primary-roster.html');
    assert.match(doc.querySelector('#source').textContent,/703 duels/);
    assert.equal(doc.querySelectorAll('#families tr').length,10);
    assert.equal(doc.querySelectorAll('.portrait').length,50);
    for(const size of ['48','26','auto']){
        doc.querySelector('[data-size="'+size+'"]').click();
        assert.equal(doc.querySelector('.matrix').dataset.size,size);
    }
    doc.getElementById('silhouette').click();
    assert.ok(doc.querySelector('.matrix.outlines'));
    doc.getElementById('silhouette').click();
    assert.equal(doc.querySelector('input,select,textarea,iframe'),null);
    for(const [i,el] of [...doc.querySelectorAll('.portrait')].entries()){
        const params=new URL(el.parentNode.href).searchParams;
        assert.equal(+params.get('model'),picks[Math.floor(i/5)]);
        assert.equal(+params.get('rank'),i%5+1);
    }
    doc.querySelector('[data-sort="elo"]').click();
    const elo=[...doc.querySelectorAll('td:nth-child(9)')].map(td=>Number(td.textContent));
    assert.ok(elo.every((v,i)=>v>0&&(!i||v<=elo[i-1])));
    doc.querySelector('#original').click();
    doc.querySelector('a[href*="rival="]').click();
    assert.match(doc.querySelector('iframe').src,/arena.html\?rival=152&sample=\d+$/);
    doc.querySelector('#close').click();
    assert.equal(doc.querySelector('iframe'),null);
    assert.equal(w.localStorage.length,2);
    assert.deepEqual(JSON.parse(w.localStorage.getItem('bellwick.primaries.v1')),picks);
    assert.ok(w.reviewBoard.some(t=>t[0]==='polish-30'));
    assert.ok(!w.reviewBoard.some(t=>t[0]==='polish-17'));
});

test('Overview reaches every game page and each links back to the top-level board',()=>{
    const path=require('node:path');
    const root=path.resolve(__dirname,'..');
    const base='http://localhost/game/';
    const home=new JSDOM(read('overview.html'),{url:base+'overview.html'});
    const destinations=Array.from(home.window.document.links,a=>a.pathname.replace(/\/$/,'/index.html'));
    for(const name of fs.readdirSync(root,{recursive:true})){
        if(!name.endsWith('.html')||name==='overview.html')continue;
        const file=name.split(path.sep).join('/');
        const page=new JSDOM(read(file),{url:base+file});
        assert.ok(destinations.includes('/game/'+file),'Missing outbound link to '+file);
        assert.ok(Array.from(page.window.document.links).some(a=>
            a.href===base+'overview.html'&&a.target==='_top'&&a.textContent.includes('Overview')
        ),'Missing return link from '+file);
        page.window.close();
    }
    home.window.close();
});

test('the Overview distinguishes a fresh example from the actual funded village across tab changes',t=>{
    const {doc,w}=open(t),get=()=>doc.querySelector('#village .info');
    const key=w.DungeonProgress.KEY;
    const update=()=>{
        const before=w.localStorage.getItem(key);
        w.dispatchEvent(new w.StorageEvent('storage',{key}));
        assert.equal(w.localStorage.getItem(key),before);
    };
    w.localStorage.removeItem(key);update();
    assert.match(get().textContent,/Example town/);
    assert.equal(get().querySelector('a[href*="tour=mine"]'),null);
    const state=w.DistrictBook.preview(3,'10001','001');
    const record={...state,works:[1,4,2,6,9],room:'family',roomAt:1};
    w.localStorage.setItem(key,JSON.stringify({version:1,highestDepth:30,heritage:record}));
    update();
    const town=w.VillageLedger.settle(record);
    assert.ok(get().querySelector('a[href="./?tour=mine#playtest"]'));
    assert.ok(get().textContent.includes('8 / 8 built · '+town.population+' residents · '+town.gdp.toFixed(1)+' GDP/day'));
    assert.doesNotMatch(get().textContent,/Example town/);
});
