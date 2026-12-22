const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');

function open(t,page){
    const {window:w}=new JSDOM(read(page+'.html'),{
        url:'http://localhost/'+page+'.html',runScripts:'outside-only',pretendToBeVisual:true
    });
    t.after(()=>w.close());
    const doc=w.document;
    let observed,notify,frame,now=0;
    w.IntersectionObserver=class{
        constructor(callback){notify=callback}
        observe(target){observed=target}
    };
    w.requestAnimationFrame=callback=>{frame=callback};
    return {
        w,$:id=>doc.getElementById(id),
        load(...files){
            for(const script of doc.scripts){
                const file=script.getAttribute('src').split('?')[0];
                if(files.includes(file))w.eval(read(file));
            }
            assert.ok(observed,'page observes its view');
        },
        visible(...states){notify(states.map(isIntersecting=>({target:observed,isIntersecting})))},
        tab(hidden){
            Object.defineProperty(doc,'hidden',{value:hidden,configurable:true});
            doc.dispatchEvent(new w.Event('visibilitychange'));
        },
        advance(){for(let n=0;n<100;n++)frame(now+=1000/60)}
    };
}

test('returning to a paused economy repaints today once, even after zoom and a tab change',t=>{
    const {w,$,load,visible,tab,advance}=open(t,'economy');
    const days=[];
    w.EconomyVillage={create:()=>({draw:state=>days.push(state.day)})};
    load('economy.js','economy-study.js','lab-view.js','economy-lab.js');
    visible(true,false);
    advance();
    assert.equal($('day').textContent,'Day 1');
    $('play').click();
    $('advance').click();
    tab(true);
    visible(false,true);
    advance();
    assert.deepEqual(days,[]);
    tab(false);
    visible(true);
    assert.deepEqual(days,[2]);
    visible(false);
    tab(true);tab(false);
    assert.deepEqual(days,[2]);
    visible(true);
    assert.deepEqual(days,[2,2]);
});

test('Monster Studio plays the hidden clip, then returns directly to the selected ability',t=>{
    const {w,$,load,visible,advance}=open(t,'studio');
    const clips=[],battles=[];
    w.DungeonPatterns=require('../patterns');
    w.ArenaSim=require('../arena-sim');
    w.Pond={create:()=>({select(){},draw(t,action,phase,spin,dt,gait,word,visible){if(visible)clips.push(phase)}})};
    w.ArenaStage={create:()=>({draw:s=>battles.push(s.tick)})};
    load('lab-view.js','monster-studio.js');
    visible(false);
    advance();
    assert.deepEqual(clips,[]);
    visible(true);
    assert.ok(clips.length===1&&clips[0]>0);
    visible(false);
    $('abilities').firstElementChild.click();
    advance();
    assert.deepEqual(battles,[]);
    visible(true);
    assert.ok(battles.length===1&&battles[0]>0);
});

test('campaign simulation advances below the map and shows the current trip on return',t=>{
    const {w,$,load,visible,advance}=open(t,'campaign-trials');
    const draws=[];
    w.campaignWatch=()=>sim=>draws.push(sim.totals.seconds);
    load(...Array.from(w.document.scripts,s=>s.getAttribute('src').split('?')[0]).filter(f=>f!=='campaign-watch.js'));
    assert.ok(draws.length);
    visible(false);
    draws.length=0;
    advance();
    $('pause').click();
    assert.equal($('pause').textContent,'Resume');
    assert.deepEqual(draws,[]);
    visible(true);
    assert.ok(draws.length===1&&draws[0]>0);
});
