// One named SharedWorker per local table. The connection owns a seat.
// No client supplies a world, a clock, a reward or another seat's inputs.
'use strict';
importScripts('maze.js','town.js','duet-world.js','duet-guide.js');

(() => {
    const D=self.DuetWorld,G=self.DuetGuide;
    const seats=[null,null],assist=[false,false],idle={x:0,z:0,use:false};
    // Background timers can be batched by the browser. Cancel stale motion
    // quickly, but allow a long pause before treating a silent port as gone.
    const stale=10000,timeout=75000;
    let world=D.create(),s=world.snapshot(),frozen=false,timer=null,period=0;
    const playing=()=>!s.paused&&!frozen&&s.phase!=='won';
    function send(c,message){
        try{c.port.postMessage(message);return true}
        catch{return false}
    }
    function clear(c){
        c.move=null;c.tap=false;
        world.input(c.seat,idle);
    }
    function release(c){
        if(seats[c.seat]!==c)return false;
        world.leave(c.seat);
        seats[c.seat]=null;
        assist[c.seat]=false;
        c.seat=-1;
        for(const other of seats)if(other)clear(other);
        return true;
    }
    function expired(){
        let changed=false;
        const now=performance.now();
        for(const c of seats){
            if(!c||now-c.last<stale)continue;
            if(now-c.last<timeout){
                if(playing()){
                    frozen=true;
                    for(const seat of seats)if(seat)clear(seat);
                    changed=true;
                }
                continue;
            }
            send(c,{type:'error',message:'Seat released after inactivity.'});
            release(c);changed=true;
        }
        return changed;
    }
    function publish(){
        s=world.snapshot();
        const delay=playing()?1000/D.hz:seats.some(Boolean)?1000:0;
        if(delay!==period){
            if(timer!==null)clearInterval(timer);
            timer=delay?setInterval(tick,delay):null;
            period=delay;
        }
        const state={type:'state',s,assist:assist.slice(),frozen};
        for(const c of seats)if(c&&!send(c,state)){
            release(c);
            return publish();
        }
    }
    function tick(){
        if(expired())return publish();
        if(!playing())return;
        for(const c of seats){
            const i=c.seat;
            if(assist[i])world.input(i,G.step(s,i));
            else if(c.move){
                // Consume a press once, even when keyup reached the worker
                // before this tick. The model latches a press until step().
                if(c.tap)world.input(i,{...c.move,use:true});
                clearMove(c);
            }
        }
        world.step();
        publish();
    }
    function clearMove(c){
        world.input(c.seat,c.move);
        c.move=null;c.tap=false;
    }
    function receive(c,m){
        if(!m||typeof m!=='object')return;
        if(expired())publish();
        if(m.type==='join'){
            const i=m.seat;
            if(i!==0&&i!==1)return send(c,{type:'error',message:'Choose seat 0 or 1.'});
            if(c.seat!==-1||seats[i])return send(c,{type:'error',message:'Seat already occupied. Choose the other seat.'});
            c.last=performance.now();c.seat=i;c.held=false;
            seats[i]=c;
            world.join(i);clear(c);
            return publish();
        }
        if(seats[c.seat]!==c)return;
        c.last=performance.now();
        const i=c.seat;
        switch(m.type){
            case 'ping': return;
            case 'leave':
                release(c);
                break;
            case 'input':
                if(!Number.isFinite(m.x)||!Number.isFinite(m.z)||Math.abs(m.x)>1||
                    Math.abs(m.z)>1||typeof m.use!=='boolean')return clear(c);
                if(playing()&&!assist[i]){
                    c.move={x:m.x,z:m.z,use:false};
                    c.tap=c.tap||(m.use&&!c.held);
                }
                c.held=m.use;
                return;
            case 'assist':
                if(typeof m.on!=='boolean'||assist[i]===m.on)return;
                assist[i]=m.on;clear(c);
                break;
            case 'pause':
                if(typeof m.on!=='boolean'||frozen===m.on||s.phase==='won')return;
                frozen=m.on;
                for(const seat of seats)if(seat)clear(seat);
                break;
            case 'restart':
                if(s.phase!=='won')return;
                world=D.create();frozen=false;
                for(const seat of seats)if(seat){world.join(seat.seat);clear(seat)}
                break;
            default: return;
        }
        publish();
    }
    self.onconnect=e=>{
        const port=e.ports[0],c={port,seat:-1};
        port.onmessage=event=>receive(c,event.data);
        const lost=()=>{if(release(c))publish()};
        port.onmessageerror=lost;
        port.addEventListener?.('close',lost);
        port.start();
    };
})();
