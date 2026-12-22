'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const D=require('../duet-world'),guide=require('../duet-guide');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html=read('duet.html'),controller=read('duet.js');

function page(t,query='?mode=pair'){
    const {window:w}=new JSDOM(html,{url:'http://localhost/duet.html'+query,
        runScripts:'outside-only',pretendToBeVisual:true});
    const d=w.document,errors=[],ports=[];
    let now=0,frames=[],state;
    w.addEventListener('error',e=>errors.push(e.message));
    t.after(()=>{w.close();assert.deepEqual(errors,[])});
    w.DuetWorld=D;w.DuetGuide=guide;
    w.matchMedia=()=>({matches:false});
    w.DuetArt={bind:()=>s=>{state=s}};
    w.requestAnimationFrame=fn=>frames.push(fn);
    w.SharedWorker=class {
        constructor(url,name){
            const sent=[];
            this.port={name,sent,postMessage:m=>sent.push(structuredClone(m)),
                receive:m=>this.port.onmessage({data:structuredClone(m)}),close(){},start(){}};
            ports.push(this.port);
        }
    };
    w.eval(controller);
    function advance(count=1){
        while(count--){
            now+=1000/D.hz+.0001;
            const queue=frames;frames=[];
            for(const fn of queue)fn(now);
        }
    }
    function key(code,down=true){
        const target=d.activeElement;
        const event=new w.KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true});
        target.dispatchEvent(event);
        // jsdom dispatches key events but doesn't synthesize native activation.
        if(down&&code==='Enter'&&target.tagName==='BUTTON'&&!event.defaultPrevented)target.click();
    }
    function press(code,count=0){key(code);advance(count);key(code,false)}
    function activate(selector){d.querySelector(selector).focus();press('Enter')}
    return {w,d,advance,key,press,activate,ports,get s(){return state}};
}

test('Amber can ring with Enter after keyboard mode selection, restart and resume',t=>{
    for(const action of ['mode','restart','resume']){
        const p=page(t,action==='mode'?'':'?mode=pair');
        if(action==='mode')p.activate('[data-mode=pair]');
        if(action==='restart')p.activate('#reset');
        if(action==='resume'){p.activate('#pause');p.activate('#pause')}
        p.advance(2);
        const goal=D.layout.town.bells[1];
        p.press('ArrowRight',Math.round((goal.x-p.s.players[1].x)*D.hz/D.speed));
        p.press('ArrowUp',Math.round((p.s.players[1].z-goal.z)*D.hz/D.speed));
        p.press('Enter');p.advance(2);
        assert.equal(p.s.bells[1],1,action);
    }
});

test('taking over Watch transfers only Jade and releasing the key stops movement',t=>{
    const p=page(t,'?mode=watch');
    p.advance(20);
    const before=p.s;
    p.press('KeyA',6);
    const manual=p.s;
    assert.ok(manual.tick>before.tick&&manual.players[0].x<before.players[0].x-.5);
    p.advance(6);
    assert.equal(p.s.players[0].x,manual.players[0].x);
    assert.ok(p.s.players[1].z<manual.players[1].z);
});

test('a quick takeover and blur both transmit stop even before the assist reply',t=>{
    const p=page(t,'?table=amber42&seat=2'),port=p.ports[0];
    const world=D.create();world.join(0);world.join(1);
    port.receive({type:'state',s:world.snapshot(),assist:[false,true],frozen:false});
    const input=()=>port.sent.filter(m=>m.type==='input').at(-1);
    p.key('KeyA');
    assert.ok(port.sent.some(m=>m.type==='assist'&&m.on===false));
    assert.ok(input().x<0);
    p.key('KeyA',false);
    assert.deepEqual(input(),{type:'input',x:0,z:0,use:false});
    p.key('KeyW');assert.ok(input().z<0);
    p.w.dispatchEvent(new p.w.Event('blur'));
    assert.deepEqual(input(),{type:'input',x:0,z:0,use:false});
});

test('partner links, page restoration and timeout recovery retain the original table and seat',t=>{
    const p=page(t);
    let popup;
    p.w.open=url=>{popup=new URL(url);return {}};
    p.d.getElementById('openSeat').click();
    const first=p.ports[0],id=popup.searchParams.get('table');
    assert.ok(id&&id===new URL(p.w.location.href).searchParams.get('table'));
    assert.equal(popup.searchParams.get('seat'),'2');
    assert.deepEqual(first.sent[0],{type:'join',seat:0});
    p.w.dispatchEvent(new p.w.PageTransitionEvent('pagehide',{persisted:true}));
    assert.equal(first.sent.at(-1).type,'leave');
    p.w.dispatchEvent(new p.w.PageTransitionEvent('pageshow',{persisted:true}));
    const second=p.ports[1];
    assert.equal(second.name,first.name);
    assert.deepEqual(second.sent[0],first.sent[0]);
    second.receive({type:'error',message:'Seat released after inactivity. Rejoin the table.'});
    const link=p.d.querySelector('#notice #rejoin');
    assert.ok(link&&!p.d.getElementById('notice').hidden,'retry link after a lost seat');
    const retry=new URL(link.href);
    assert.equal(retry.searchParams.get('table'),id);
    assert.equal(retry.searchParams.get('seat'),'1');
});

test('a burst of remote messages paints only its most recent state',t=>{
    const p=page(t,'?table=amber42&seat=2'),port=p.ports[0];
    const world=D.create();world.join(0);world.join(1);
    for(let i=0;i<30;i++){
        world.step();
        port.receive({type:'state',s:world.snapshot(),assist:[false,false],frozen:false});
    }
    assert.equal(p.s.tick,0);
    p.advance();
    assert.equal(p.s.tick,30);
});

test('idle keyboard play does not rewrite unchanged controls on each frame',t=>{
    const p=page(t);
    p.advance(3);
    const changes=new p.w.MutationObserver(()=>{});
    changes.observe(p.d.body,{attributes:true,childList:true,characterData:true,subtree:true});
    p.advance(D.hz);
    const count=changes.takeRecords().length;
    changes.disconnect();
    assert.ok(count<5,count+' idle DOM changes in one second');
});
