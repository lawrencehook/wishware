const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const THREE=require('../../../libs/three-0.128.0/three.min.js');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
const Capture=require('../tells-capture');

function open(t,query='',graphics=false){
    const {window:w}=new JSDOM(read('tells.html'),{url:'http://localhost/tells.html'+query,
        runScripts:'outside-only',pretendToBeVisual:true});
    t.after(()=>w.close());
    const doc=w.document,dialog=doc.querySelector('dialog');
    dialog.showModal=()=>dialog.open=true;
    dialog.close=()=>{dialog.open=false;dialog.onclose()};
    const jobs=new Map(),renders=[];
    let frame=0;
    w.requestAnimationFrame=cb=>{jobs.set(++frame,cb);return frame};
    w.cancelAnimationFrame=id=>jobs.delete(id);
    function settle(){
        while(jobs.size){
            assert.ok(frame<100,'the sheet must stop drawing after the last row');
            const [id,cb]=jobs.entries().next().value;
            jobs.delete(id);cb(0);
        }
    }
    w.THREE=THREE;
    if(graphics)w.WebGLRenderingContext=class {};
    for(const script of doc.scripts){
        const name=script.getAttribute('src');
        if(name.includes('three.min.js'))continue;
        w.eval(read(name));
        if(name==='tells-stage.js'&&graphics)w.TellStage.create=()=>({
            canMove:true,prepare:()=>true,discard(){},strip:()=>.25,frame:t=>renders.push(t)
        });
    }
    return {w,doc,settle,renders};
}

test('all 50 opening sequences follow the Warehouse score and wind-up timer',t=>{
    const {w}=open(t);
    for(const model of w.DungeonPatterns.primaryModels())for(let rank=1;rank<=5;rank++){
        const sample=Capture.capture(w.FieldModels,model,rank);
        const {beats,frames,marks,end}=sample;
        const score=w.DungeonPatterns.families[model-1].scores[rank-1];
        const names=model===35&&rank===1?['charge']:Array.from(score);
        assert.deepEqual(beats.map(b=>b.word),names);
        assert.deepEqual(marks.map(i=>Capture.phase(sample,i)),[
            'Approach','Wind-up · '+names[0],'Release · '+names[0],'Recovery']);
        assert.ok(end>beats.at(-1).release&&end<marks[3]&&marks[3]<frames.length);
        for(const b of beats){
            assert.ok(b.at<b.release);
            assert.ok(Math.abs((b.release-b.at)-b.duration*Capture.hz)<=1);
            assert.equal(frames[b.at].tell?.word??frames[b.at].charge,b.word==='charge'?'windup':b.word);
            assert.ok(!frames[b.release].tell);
        }
        for(const f of frames){
            assert.ok([f.x,f.z,f.heading,f.eyeX,f.eyeZ,f.pose[0]].every(Number.isFinite));
        }
    }
    assert.equal(Capture.capture(w.FieldModels,34,1),null);
});

test('opening floor warnings show native rigs only on rank I and point to playable encounters',t=>{
    const {w,doc,settle,renders}=open(t,'?rank=1',true);
    settle();
    assert.equal(doc.querySelectorAll('article').length,13);
    for(const [model,word] of [[33,'signal'],[36,'brand'],[37,'bell']]){
        const clip=Capture.capture(w.FieldModels,model,1);
        assert.equal(clip.actor.native,true);
        const [beat]=clip.beats;
        assert.equal(beat.word,word);
        assert.ok(Math.abs(beat.release-beat.at-beat.duration*Capture.hz)<=1);
        const warning=clip.frames[clip.marks[1]];
        assert.ok(model===33?warning.signal>warning.time:warning.winding>.65&&warning.winding<.83);
        assert.equal(Capture.phase(clip,clip.marks[3]),'Recovery');
        doc.querySelector('#model-'+model+' .film').click();
        assert.equal(renders.at(-1),clip.marks[1]);
        assert.equal(doc.querySelector('#duel').getAttribute('href'),model===33?
            './?opening=1&moment=lookout#playtest':'./?warehouse&duel=1&model='+model+'&rank=1');
        doc.querySelector('#close').click();
    }
    doc.querySelector('[data-rank="2"]').click();
    settle();
    assert.equal(doc.querySelectorAll('article').length,10);
    assert.equal(doc.querySelector('#model-33'),null);
});

test('the frog braces before halfway, springs to the marked distance and settles',t=>{
    const {w}=open(t),study=w.studio.sculpt(6,3,true);
    t.after(()=>study.dispose());
    const {body,throat,tip}=study.pivot.userData.frog;
    const clip=Capture.capture(w.FieldModels,6,3),first=clip.beats[0];
    const pose=i=>study.pose(...clip.frames[i].pose);
    pose(first.at);
    const rest=throat.scale.x;
    assert.equal(body.scale.y,1);
    pose(first.at+Math.floor((first.release-first.at)*.4));
    assert.ok(body.scale.y<.9&&throat.scale.x>rest);
    pose(clip.marks[1]);
    assert.ok(body.scale.x>1&&body.scale.y<.8&&body.position.y<-.1);
    assert.equal(tip.position.z,0);
    pose(first.release);
    assert.equal(body.scale.y,1);
    assert.equal(tip.position.z,clip.frames[first.release].pose[3]);
    assert.ok(clip.frames[first.release+5].eyeZ<clip.frames[first.release].eyeZ);
    study.pose(.64,'tongue',1,6);
    assert.equal(tip.position.z,0);
    assert.equal(body.scale.x,1);
    assert.equal(body.position.y,0);
});

test('outline change uses alpha masks, divides by the union and rejects cropped bodies',()=>{
    const w=6,h=6,pixels=new Uint8ClampedArray(w*4*h*4);
    const dot=(frame,x,y)=>{pixels[(4*y*w+frame*w+x)*4+3]=255};
    dot(0,1,2);dot(0,2,2);dot(1,2,2);dot(1,3,2);
    pixels[(8*w+w+2)*4]=255;
    assert.equal(Capture.outline(pixels,w,h),2/3);
    dot(1,0,1);
    assert.equal(Capture.outline(pixels,w,h),null);
});

test('sheet, reference, replay and reduced motion share links without writing saves',t=>{
    const {doc,w,settle,renders}=open(t,'?rank=3&compare=6',true);
    const $=id=>doc.getElementById(id);
    settle();
    assert.equal(doc.querySelectorAll('article').length,10);
    assert.equal(doc.querySelectorAll('.times span').length,40);
    assert.equal($('earlier').hidden,false);
    assert.ok(fs.existsSync(require.resolve('../'+$('earlier').querySelector('img').getAttribute('src'))));
    assert.ok(doc.querySelector('a[href="overview.html"][target="_top"]'));
    assert.ok(doc.querySelector('a[href="studio.html?model=6&rank=3&ability=tongue"]'));
    $('model-6').querySelector('.compare').click();
    assert.equal($('earlier').hidden,true);
    assert.doesNotMatch(w.location.search,/compare/);
    $('model-6').querySelector('.film').click();
    assert.equal($('viewer').open,true);
    assert.match(w.location.search,/watch=6/);
    assert.equal($('action').textContent,'Wind-up · tongue');
    $('next').click();
    assert.equal(renders[1],renders[0]+1);
    $('close').click();
    $('quiet').click();settle();
    assert.equal($('earlier'),null);
    $('model-6').querySelector('.playback').click();
    assert.equal($('play').textContent,'Play');
    $('close').click();
    doc.querySelector('[data-rank="1"]').click();settle();
    assert.equal($('model-35').querySelector('.sequence').textContent,'charge');
    assert.equal(w.localStorage.length,0);
});

test('timing and duel links remain available without WebGL',t=>{
    const {doc}=open(t);
    assert.match(doc.querySelector('#status').textContent,/WebGL unavailable/);
    assert.equal(doc.querySelectorAll('article a[href*="duel=1"]').length,10);
    assert.equal(doc.querySelectorAll('.film:disabled').length,10);
    assert.equal(doc.querySelector('#model-6 .sequence').textContent,'tongue → left → right');
});

test('a single family shows five unique forms, keeps the chosen replay and gets back to the roster',t=>{
    const {w,doc,settle}=open(t,'?family=37&rank=2&watch=37',true);
    const $=id=>doc.getElementById(id);
    settle();
    assert.equal($('family').value,'37');
    assert.equal($('sheet').querySelectorAll('article').length,5);
    assert.equal($('caption').textContent,'Bronze Toll · II');
    assert.ok($('hitKey').hidden);
    $('aim').click();
    assert.equal($('aim').getAttribute('aria-pressed'),'true');
    assert.ok(!$('hitKey').hidden);
    assert.match(w.location.search,/aim=1/);
    assert.equal($('duel').getAttribute('href'),'./?warehouse&duel=1&model=37&rank=2');
    $('close').click();settle();
    for(let rank=1;rank<=5;rank++){
        const row=$('form-'+rank);
        assert.ok(row);
        const family=w.DungeonPatterns.families[36];
        const opening=rank===1?'bell':Array.from(family.scores[rank-1]).join(' → ');
        assert.equal(row.querySelector('.sequence').textContent,opening);
        assert.ok(row.querySelector('a[href$="model=37&rank='+rank+'"]'));
        if(rank>1){
            const clip=Capture.capture(w.FieldModels,37,rank);
            for(const beat of clip.beats){
                assert.equal(clip.frames[beat.at].pose[1],'cast');
                assert.equal(clip.frames[beat.at].pose[3].word,beat.word);
            }
        }
    }
    $('form-5').querySelector('.film').click();
    assert.equal($('caption').textContent,'Cathedral Heart · V');
    assert.equal($('hitKey').hidden,false);
    assert.match(w.location.search,/rank=5&family=37&watch=37/);
    $('close').click();settle();
    $('family').value='6';
    $('family').onchange();settle();
    assert.equal(doc.querySelectorAll('article').length,5);
    assert.equal(doc.querySelectorAll('.times span').length,20);
    assert.ok($('earlier').hidden);
    assert.equal($('form-3').querySelector('.sequence').textContent,'tongue → left → right');
    doc.querySelector('[data-rank="2"]').click();settle();
    assert.equal($('family').value,'');
    assert.doesNotMatch(w.location.search,/family=/);
    assert.equal(doc.querySelectorAll('article').length,10);
    assert.equal(w.localStorage.length,0);
});
