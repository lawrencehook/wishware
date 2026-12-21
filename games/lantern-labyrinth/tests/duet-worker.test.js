'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const D=require('../duet-world');

// Run the actual worker, model, guide and maze scripts in a single isolated
// realm. Clone both directions and advance only the worker's scheduled ticks.
function table(){
    let now=0,serial=0,timer=null;
    const context=vm.createContext({
        performance:{now:()=>now},
        setInterval(fn,ms){
            assert.equal(timer,null,'only one loop belongs to a table');
            timer={id:++serial,fn,ms,next:now+ms};
            return timer.id;
        },
        clearInterval(id){assert.equal(id,timer?.id);timer=null},
        importScripts(...files){for(const file of files)load(file)}
    });
    context.self=context;
    function load(file){
        vm.runInContext(fs.readFileSync(require.resolve('../'+file),'utf8'),context,{filename:file});
    }
    load('duet-worker.js');
    function connect(seat){
        let state=null,started=false;
        const messages=[];
        const port={
            start(){started=true},
            postMessage(value){
                const copy=structuredClone(value);
                messages.push(copy);
                if(copy.type==='state')state=copy;
            }
        };
        context.onconnect({ports:[port]});
        assert.ok(started);
        const send=(type,fields={})=>port.onmessage({data:structuredClone({type,...fields})});
        const input=(x=0,z=0,use=false)=>send('input',{x,z,use});
        if(seat!==undefined)send('join',{seat});
        return {send,input,messages,port,get state(){return state},get s(){return state.s}};
    }
    function tick(){
        assert.ok(timer);
        now=timer.next;timer.next+=timer.ms;
        timer.fn();
    }
    function advance(ms){
        const end=now+ms;
        while(timer&&timer.next<=end)tick();
        now=end;
    }
    return {connect,tick,advance,get period(){return timer?.ms||0}};
}

test('a table permits only two distinct seats, with no world updates before both join',()=>{
    const t=table();
    assert.equal(t.period,0);
    const a=t.connect(),b=t.connect(),c=t.connect();
    a.input(1,0);a.send('pause',{on:true});a.send('toString');
    assert.equal(a.messages.length,0);
    for(const seat of ['0',1.5,-1,2,null])a.send('join',{seat});
    assert.ok(a.messages.every(m=>m.type==='error'));
    a.send('join',{seat:0});
    assert.ok(a.s.paused&&!a.state.frozen);
    assert.equal(t.period,1000);
    const n=a.messages.length;
    t.advance(3000);
    assert.equal(a.messages.length,n);
    a.send('join',{seat:1});b.send('join',{seat:0});
    assert.equal(a.messages.at(-1).type,'error');
    assert.equal(b.messages.at(-1).type,'error');
    assert.equal(b.state,null);
    b.send('join',{seat:1});
    assert.equal(t.period,1000/D.hz);
    assert.deepEqual(a.state,b.state);
    assert.ok(a.s.players.every(p=>p.online));
    c.send('join',{seat:1});c.send('pause',{on:true});c.send('leave');
    assert.equal(c.messages.at(-1).type,'error');
    assert.ok(!a.state.frozen&&!b.s.paused);
    a.send('leave');b.send('leave');
    assert.equal(t.period,0);
});

test('the worker validates seat inputs, coalesces movement, freezes on request and clears held motion',()=>{
    const t=table(),a=t.connect(0),b=t.connect(1);
    const before=a.s;
    a.input(-1);a.input(.5);a.input(1);
    assert.equal(a.s.tick,0);
    t.tick();
    assert.ok(Math.abs(a.s.players[0].x-before.players[0].x-D.speed/D.hz)<1e-9);
    a.input(NaN,0);b.input(0,3);
    const stopped=a.s.players;
    t.tick();
    assert.deepEqual(a.s.players,stopped);
    a.send('input',{seat:1,x:1,z:0,use:false});
    t.tick();
    assert.ok(a.s.players[0].x>stopped[0].x);
    assert.deepEqual(a.s.players[1],stopped[1]);
    b.input(0,-1);b.send('pause',{on:true});
    const frozen=a.state;
    assert.ok(frozen.frozen&&!frozen.s.paused);
    assert.equal(t.period,1000);
    a.input(1,0);a.send('pause',{on:0});a.send('restart');a.send('constructor');
    t.advance(1500);
    assert.deepEqual(b.state,frozen);
    a.send('pause',{on:false});t.tick();
    assert.deepEqual(a.s.players,frozen.s.players);
    assert.equal(a.s.tick,frozen.s.tick+1);
    a.send('assist',{on:true});
    a.input(-1,0);t.tick();
    assert.ok(a.s.players[0].z<frozen.s.players[0].z);
    assert.deepEqual(a.s.players[1],frozen.s.players[1]);
    const assisted=a.s.players;
    a.send('assist',{on:false});t.tick();
    assert.deepEqual(a.s.players,assisted);
});

test('a tap entirely between ticks counts once and a canceled press cannot leak across a pause',()=>{
    const t=table(),a=t.connect(0),b=t.connect(1);
    a.send('assist',{on:true});
    const bell=D.layout.town.bells[0];
    while(a.s.tick<160&&Math.hypot(a.s.players[0].x-bell.x,a.s.players[0].z-bell.z)>1.09)t.tick();
    a.send('assist',{on:false});
    a.input(0,0,true);a.input();
    b.send('pause',{on:true});a.send('pause',{on:false});t.tick();
    assert.equal(a.s.bells[0],-1);
    a.input(0,0,true);a.input();
    t.tick();
    assert.deepEqual(a.s.bells,[0,-1]);
    assert.deepEqual(a.s,b.s);
});

test('a delayed heartbeat pauses motion and only a long absence releases the seat',()=>{
    const t=table(),a=t.connect(0),b=t.connect(1);
    for(let i=0;i<6;i++){
        t.advance(1500);a.send('ping');
        assert.ok(!a.s.paused);
    }
    a.input(0,-1);
    t.advance(1500);a.send('ping');
    assert.ok(a.state.frozen&&a.s.players[1].online);
    const stopped=a.s;
    for(let i=0;i<34;i++){t.advance(1500);a.send('ping')}
    assert.deepEqual(a.s,stopped,'one minute of background throttling retains both seats');
    b.send('ping');a.send('pause',{on:false});t.tick();
    assert.equal(a.s.tick,stopped.tick+1);
    assert.equal(a.s.players[0].z,stopped.players[0].z);
    for(let i=0;i<52;i++){t.advance(1500);a.send('ping')}
    const held=a.s;
    assert.ok(held.paused&&!held.players[1].online);
    assert.equal(b.messages.at(-1).type,'error');
    assert.equal(t.period,1000);
    t.advance(1500);
    assert.deepEqual(a.s,held);
    const replacement=t.connect(1);
    assert.equal(replacement.s.tick,held.tick);
    replacement.send('pause',{on:false});
    b.input(1);b.send('pause',{on:true});b.send('leave');
    t.tick();
    assert.ok(!replacement.s.paused&&!replacement.state.frozen);
    assert.equal(a.s.players[0].z,held.players[0].z);
    assert.equal(a.s.players[1].x,held.players[1].x);
    replacement.send('pause',{on:true});
    t.advance(77000);
    assert.equal(t.period,0);
});

test('broken ports release their seat even before the next heartbeat',()=>{
    const t=table(),a=t.connect(0),b=t.connect(1);
    b.port.onmessageerror();
    assert.ok(a.s.paused);
    const replacement=t.connect(1);
    replacement.port.postMessage=()=>{throw Error('Disconnected')};
    t.tick();
    assert.ok(a.s.paused&&!a.s.players[1].online);
    a.send('leave');
    assert.equal(t.period,0);
});

test('guide handoff during a strike, a single reward, reconnect and explicit restart',()=>{
    const t=table(),a=t.connect(0),b=t.connect(1);
    a.send('assist',{on:true});b.send('assist',{on:true});
    for(let n=0;n<390&&!a.s.enemy?.tell;n++){
        if(n%45===0){a.send('ping');b.send('ping')}
        t.tick();
    }
    const marked=a.s;
    assert.ok(marked.enemy?.tell&&marked.doorOpen);
    b.send('leave');
    assert.deepEqual(a.state.assist,[true,false]);
    t.advance(1100);a.send('ping');
    assert.deepEqual(a.s.enemy,marked.enemy);
    const c=t.connect(1);
    assert.equal(c.s.tick,marked.tick);
    c.send('assist',{on:true});
    for(let n=0;n<100&&a.s.phase!=='won';n++)t.tick();
    assert.ok(a.s.chestOpen&&a.s.phase==='won');
    assert.equal(t.period,1000);
    const final=a.s;
    assert.deepEqual(final.players.map(p=>p.coins),[6,6]);
    for(let i=0;i<10;i++){a.input(0,0,true);c.input(0,0,true);t.advance(100)}
    assert.deepEqual(c.s,final);
    a.send('leave');
    const fresh=t.connect(0);
    assert.deepEqual(fresh.s,final);
    b.send('restart');
    assert.equal(c.s.phase,'won');
    fresh.send('restart');
    assert.equal(c.s.phase,'town');
    assert.equal(fresh.s.tick,0);
    assert.deepEqual(fresh.s.players.map(p=>p.coins),[0,0]);
    assert.deepEqual(fresh.state.assist,[false,true]);
    assert.equal(t.period,1000/D.hz);
});
