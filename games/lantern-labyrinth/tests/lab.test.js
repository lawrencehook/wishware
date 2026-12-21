const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fs=require('node:fs');
const lab=require('../ranger-builds');
const Sim=require('../arena-sim');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
function open(t,file,query=''){
    const {window:w}=new JSDOM(read(file),{url:'http://localhost/'+file+query,runScripts:'outside-only'});
    t.after(()=>w.close());
    for(const s of w.document.scripts)w.eval(read(s.getAttribute('src')));
    return w;
}
test('the read-only milestones link to their evidence and support every status filter',t=>{
    const all=open(t,'roadmap.html');
    assert.equal(all.document.querySelector('input,textarea,select,[contenteditable]'),null);
    const entries=all.labRoadmap;
    assert.equal(all.document.querySelectorAll('tbody tr').length,entries.length);
    for(const [i,status] of Object.keys(all.labStates).entries()){
        const w=open(t,'roadmap.html','?state='+status);
        const count=w.document.querySelectorAll('tbody tr').length;
        assert.ok(count>0);
        assert.equal(count,entries.filter(r=>r[1]===status).length);
        assert.equal(+all.document.querySelectorAll('#counts b')[i].textContent,count);
        assert.equal(w.localStorage.length,0);
    }
    for(const row of entries)if(row[5])assert.ok(read(row[5].split(/[?#]/)[0].replace('./','index.html')));
});
test('progression uses the live nine arts and only registered arena prototypes',t=>{
    const {document:d}=open(t,'progression.html');
    assert.equal(d.querySelectorAll('#paths li').length,9);
    for(const link of d.querySelectorAll('main a')){
        const params=new URL(link.href).searchParams;
        assert.ok(lab.resolve(lab.compose(params.get('build'),params.get('accessory')||undefined,params.get('focus')||undefined)));
    }
});
test('arena modifiers come from the catalog, preserve the control and replay identically',()=>{
    const ids=new Set();
    for(const kit of lab.builds)for(const a of lab.accessories)for(const f of lab.focuses){
        const id=lab.compose(kit.id,a.id,f.id);
        ids.add(id);
        if(kit.id==='baseline')assert.equal(id,'baseline');
        const run=record=>{
            const s=Sim.create([185,27],106,record,1,id);
            const hero=s.fighters[0];
            assert.equal(hero.maxHp,lab.resolve(id).hp??100);
            assert.equal(hero.speed,lab.resolve(id).speed??5);
            while(s.winner===null)Sim.step(s);
            return s.fighters;
        };
        assert.deepEqual(run(true),run(false));
    }
    assert.equal(ids.size,46);
    assert.throws(()=>Sim.create([185,27],19,true,1,'ranger~bad~agility'),RangeError);
});
test('the ranked catalogue stays read-only and every link leads to game or lab evidence',t=>{
    const page=q=>open(t,'roadmap.html','?view=priorities'+q);
    const all=page(''),doc=all.document,entries=all.BellwickPriorities;
    assert.equal(entries.length,32);
    assert.equal(new Set(entries.map(row=>row[0])).size,entries.length);
    assert.equal(doc.querySelectorAll('#rows tr').length,entries.length);
    assert.equal(doc.querySelector('input,textarea,select,[contenteditable]'),null);
    const groups=[];
    for(const group of ['focus','next','later']){
        const section=page('&group='+group);
        assert.equal(section.localStorage.length,0);
        for(const row of section.document.querySelectorAll('#rows tr'))groups.push(row.id);
    }
    for(const [i,row] of [...doc.querySelectorAll('#rows tr')].entries()){
        assert.equal(+row.cells[0].textContent,i+1);
        assert.equal(row.id,groups[i]);
        const link=row.querySelector('a');
        const file=link.pathname.slice(1).replace(/\/$/,'/index.html')||'index.html';
        assert.ok(read(file));
        if(link.search.includes('homecoming=')||link.search.includes('opening='))assert.equal(link.hash,'#playtest');
        assert.match(row.cells[5].textContent,/^[SML]$/);
    }
    assert.equal(groups.length,entries.length);
});

test('the five playtests on Overview lead into a read-only review list grouped by topic',t=>{
    const w=open(t,'roadmap.html','?state=review&area=first'),doc=w.document;
    const priority=w.labReviewRows('first');
    assert.equal(priority.length,5);
    assert.equal(doc.querySelectorAll('#rows tr').length,5);
    assert.equal(doc.querySelector('#reviewGroups [aria-current]').textContent,'Playtest first · 5');
    const all=w.labReviewRows('all');
    const names=Object.keys(w.labReviewSets).filter(k=>k!=='first').flatMap(k=>[...w.labReviewRows(k)]);
    assert.equal(new Set(names).size,names.length);
    assert.equal(all.length,names.length);
    assert.ok(all.every(row=>names.includes(row)));
    const board=open(t,'overview.html');
    assert.deepEqual([...board.document.querySelectorAll('#review a.task')].map(a=>a.href),
        [...doc.querySelectorAll('#rows th a')].map(a=>a.href));
    assert.equal(w.localStorage.length,0);
    assert.equal(w.document.querySelector('input,textarea,form'),null);
});
