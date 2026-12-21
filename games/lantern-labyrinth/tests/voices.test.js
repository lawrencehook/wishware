'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');

// Listen to the actual score and enemy events in an isolated sheet.
// Advance each source to its scheduled end without an audio device.
function sheet(t){
    const file=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
    const {window:w}=new JSDOM(file('voices.html'),{runScripts:'outside-only',pretendToBeVisual:true});
    t.after(()=>w.close());
    const get=id=>w.document.getElementById(id);
    const voices=[],focus=[],nodes=[],calls=[];
    const param=()=>({value:1,setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},
        exponentialRampToValueAtTime(){},cancelScheduledValues(){}});
    const node=()=>{
        const n={connect(){},disconnect(){},gain:param(),frequency:param(),Q:param(),pan:param(),
            delayTime:param(),playbackRate:param(),
            start(at,offset,length){if(this.buffer)this.endAt=ctx.currentTime+(length||this.buffer.duration)/this.playbackRate.value},
            stop(at){this.endAt=at??ctx.currentTime}};
        nodes.push(n);
        return n;
    };
    const ctx={currentTime:0,sampleRate:16000,resume:async()=>{},destination:{},
        createGain:node,createDelay:node,createBufferSource:node,createStereoPanner:node,
        createBiquadFilter:node,createOscillator:node,
        createBuffer(c,n,r){const data=new Float32Array(n);return {duration:n/r,getChannelData:()=>data}}};
    w.AudioContext=function(){return ctx};
    let callback,bank=0;
    w.setTimeout=fn=>callback=fn;
    w.clearTimeout=()=>{callback=null};
    for(const name of ['monster-recordings','soundscape','enemy-audio'])w.eval(file(name+'.js'));
    w.MonsterRecordings.load=async()=>{
        bank++;
        return {sampleRate:1,duration:20,getChannelData:()=>new Float32Array(20)};
    };
    w.EnemyAudio=class extends w.EnemyAudio{
        call(e,p,yaw,run,event,clip){
            const voice=super.call(e,p,yaw,run,event,clip);
            if(event==='warn')voices.push([e.model,Math.sign(e.x),e.tell?.chain,clip?.code]);
            return voice;
        }
    };
    w.Soundscape=class extends w.Soundscape{
        cue(kind,pan){
            super.cue(kind,pan);
            calls.push([kind,Math.sign(pan)]);
        }
        protectWarning(duration){
            super.protectWarning(duration);
            if(this.protectedUntil>ctx.currentTime)focus.push(duration);
        }
    };
    w.eval(file('voices.js'));
    function advance(seconds){
        for(let j=0;j<Math.round(seconds*40);j++){
            ctx.currentTime+=.025;
            for(const n of nodes)if(n.endAt<=ctx.currentTime&&n.onended){
                const end=n.onended;n.onended=null;end();
            }
            const next=callback;
            callback=null;
            next?.();
        }
    }
    const click=async id=>{get(id).click();await new Promise(resolve=>setImmediate(resolve))};
    return {w,get,click,advance,calls,voices,focus,banks:()=>bank};
}

test('opening mix plays the two hook beats, wingfold and live Ember reminders before restoring the foundry',async t=>{
    const {get,click,advance,calls,voices,focus,banks}=sheet(t);
    await click('openingMix');
    advance(2.5);
    assert.equal(get('now').textContent,'Hunter · Right · Return');
    assert.ok(get('replyEvent').classList.contains('playing'));
    advance(4.1);
    assert.deepEqual(voices,[
        [33,-1,undefined,undefined],[34,1,true,undefined],[34,1,false,undefined],[1,-1,undefined,undefined]
    ]);
    assert.deepEqual(calls,[['Embers',1],['emberTick',-1],['emberTick',-1]]);
    assert.equal(get('now').textContent,'Cinder Moth · Left · Sparks');
    assert.equal(focus.length,6,'the soft lookout yields to each of the six damaging warnings');
    assert.equal(banks(),0,'the synthetic alerts work without the recording bank');
    advance(.5);
    assert.equal(get('openingMix').getAttribute('aria-pressed'),'false');
    assert.equal(get('stepsEvent').textContent,'Footsteps');
    assert.match(get('callEvent').textContent,/I1/);
    assert.equal(get('stop').disabled,true);
});

test('swapping sides restarts cleanly, Escape cancels, and the chosen recording still plays',async t=>{
    const {w,get,click,advance,voices,calls,banks}=sheet(t);
    await click('openingMix');advance(.8);
    await click('mirror');advance(1.8);
    assert.deepEqual(voices.map(v=>v[1]),[-1,1,-1]);
    assert.equal(get('now').textContent,'Hunter · Left · Hook');
    w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));
    advance(8);
    assert.equal(voices.length,3);
    assert.deepEqual(calls,[]);
    assert.equal(get('openingMix').getAttribute('aria-pressed'),'false');
    await click('gameMix');advance(3);
    assert.equal(banks(),1);assert.equal(voices.at(-1)[3],'I1');
    assert.deepEqual(calls,[['Fault',-1]]);
});

test('provision previews use the in-game offsets and let a new take, Escape or another clip interrupt',async t=>{
    const {w,get,click,advance,banks}=sheet(t);
    let loads=0;
    w.Soundscape.loadProvisions=async()=>{
        loads++;
        return {sampleRate:1000,duration:2.88,getChannelData:()=>new Float32Array(2880)};
    };
    await click('flask1');
    assert.equal(get('flask1').getAttribute('aria-pressed'),'true');
    assert.equal(get('takes').querySelectorAll('.wave i').length,192);
    assert.equal(banks(),0);
    assert.equal(loads,1);
    await click('thread1');
    assert.equal(get('flask1').getAttribute('aria-pressed'),'false');
    assert.match(get('now').textContent,/T1.*thread/);
    get('thread1').focus();
    get('thread1').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(w.document.activeElement,get('thread2'));
    assert.match(get('now').textContent,/T2/);
    advance(.8);
    assert.equal(get('stop').disabled,true);
    await click('flask2');
    assert.match(get('now').textContent,/P2/);
    w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));
    assert.equal(get('flask2').getAttribute('aria-pressed'),'false');
    assert.equal(loads,1);
    await click('flask2');
    w.document.querySelector('#sheet .clip').click();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(get('flask2').getAttribute('aria-pressed'),'false');
    assert.equal(banks(),1);
});
