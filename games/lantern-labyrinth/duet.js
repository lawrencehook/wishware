// A single fixed-step session, or two views of one worker-owned table.
// Both hosts accept the same deliberate use press and normalized movement.
(function(D,G){
    'use strict';
    const $=id=>document.getElementById(id),buttons=[...document.querySelectorAll('[data-mode]')];
    const draw=DuetArt.bind($('field')),rows=[...document.querySelectorAll('.rangers section')];
    const seats=[0,1],names=['Jade','Amber'],held=new Set();
    const touch={x:0,z:0,use:false},keysets=[['KeyA','KeyD','KeyW','KeyS','KeyF'],
        ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter']];
    const params=new URLSearchParams(location.search);
    const available=location.protocol!=='file:'&&typeof SharedWorker!=='undefined';
    const seconds=1/D.hz;
    let session=null,mode='guide',world,s,assisted=[false,true],frozen=false;
    let pending=false,last=0,acc=0,frameId=0;
    function set(el,text){
        if(el.textContent!==text)el.textContent=text;
    }
    function hide(el,hidden){
        if(el.hidden!==hidden)el.hidden=hidden;
    }
    function notice(text='',rejoin){
        set($('notice').querySelector('span'),text);
        hide($('notice'),!text);hide($('rejoin'),!rejoin);
        if(rejoin)$('rejoin').href=rejoin;
        else $('rejoin').removeAttribute('href');
    }
    function address(id,seat){
        const url=new URL('duet.html',location.href);
        if(id){url.searchParams.set('table',id);url.searchParams.set('seat',seat+1)}
        return url;
    }
    function objective(){
        if(s.phase==='won')return 'Both Rangers made it home.';
        if(s.paused)return 'Open a partner window to fill the empty seat.';
        if(s.phase==='town')return s.bells.includes(-1)?
            'Ring one bell each, then meet at the passage.':'Stand in the passage and both vote to descend.';
        if(s.reset)return 'The Sentinel caught both Rangers. Regrouping…';
        if(s.players.some(p=>!p.hp))return 'Stand beside your fallen partner and revive them.';
        if(s.doorOpen)return 'The gate is up. Open the chest while both Rangers are alive.';
        if(s.enemy.lureBy<0)return 'Ring the west bell. Draw the Sentinel across the dotted line.';
        if(s.enemy.x>D.layout.room.line)return 'Keep the Sentinel moving west. Bring your partner to the winch.';
        return names[1-s.enemy.lureBy]+', raise the gate while the Sentinel is west of the line!';
    }
    function control(i){
        if(!s.players[i].online)return 'Seat open';
        if(assisted[i])return 'Guide';
        if(session&&session.seat!==i)return 'Partner';
        if((session||i===0)&&matchMedia('(pointer:coarse)').matches)return 'Move · Use';
        if(session||i===0)return 'WASD · F';
        return 'Arrows · Enter';
    }
    function action(i){
        if(assisted[i]||session&&session.seat!==i)return 'Use';
        if((session||i===0)&&matchMedia('(pointer:coarse)').matches)return 'Use';
        return i===0||session?'F':'Enter';
    }
    function render(){
        const won=s.phase==='won',waiting=s.paused,remote=!!session;
        const key=remote?session.seat:0;
        hide($('modes'),remote);hide($('partner'),!remote);
        hide($('openSeat'),!available||(remote&&!waiting));
        set($('openSeat'),remote?'Open partner ↗':'New table ↗');
        hide($('pause'),won||waiting);
        hide($('reset'),remote&&!won);
        set($('pause'),frozen?'Resume':'Pause');
        set($('chapter'),s.phase==='town'?'01 · Bellwick':won?'Homecoming':'02 · The winch');
        set($('task'),objective());
        if(remote)set($('assist'),assisted[key]?'Take '+names[key]:'Guide '+names[key]);
        for(const b of buttons){
            const selected=String(b.dataset.mode===mode);
            if(b.getAttribute('aria-pressed')!==selected)b.setAttribute('aria-pressed',selected);
        }
        for(const i of seats){
            const p=s.players[i],r=rows[i];
            set(r.querySelector('.health'),won?'+'+p.coins+' gold':'♥'.repeat(p.hp)+'♡'.repeat(2-p.hp));
            set(r.querySelector('.control'),control(i));
            set(r.querySelector('.hint'),p.hint.replace(/^Use · /,action(i)+' · '));
        }
        hide($('curtain'),!(waiting||won||frozen));
        set($('result'),waiting?'Waiting for '+names[1-key]:won?'One chest, two shares':'Expedition paused');
        set($('detail'),waiting?'Reopen your partner’s seat in this browser.':won?
            'Jade and Amber each took six gold. The passage is safe.':'Find the next move for each Ranger below.');
        set($('again'),waiting?'Open partner ↗':won?'Play again':'Resume');
        set($('tip'),remote?'You play '+names[key]+'. Both windows share one room. Guide can take your seat.':
            mode==='pair'?'Jade uses WASD and F. Amber uses the arrow keys and Enter.':
            mode==='watch'?'Both guides are playing. Use WASD to take over Jade.':
            'Use F to ring, descend, revive or collect. Take over during Watch with WASD.');
        draw(s);
    }
    function controls(i){
        const [left,right,up,down,key]=keysets[i];
        const pressed=k=>Number(held.has(k));
        const clamp=v=>Math.min(1,Math.max(-1,v));
        return {x:clamp(pressed(right)-pressed(left)+(i?0:touch.x)),
            z:clamp(pressed(down)-pressed(up)+(i?0:touch.z)),use:!!(pressed(key)||(!i&&touch.use))};
    }
    function inputs(take=false){
        if(!s||frozen||s.paused||s.phase==='won')return;
        if(session){
            const v=controls(0),v2=controls(1);
            if(assisted[session.seat]&&take)session.send({type:'assist',on:false});
            session.send({type:'input',x:v.x||v2.x,z:v.z||v2.z,use:v.use||v2.use});
        }else{
            if(take&&mode==='watch')choose('guide');
            for(const i of seats)if(!assisted[i])world.input(i,controls(i));
        }
    }
    function clear(){
        held.clear();Object.assign(touch,{x:0,z:0,use:false});
        $('pad').firstElementChild.style.transform='';
        inputs();
    }
    function queue(){
        if(!frameId&&!session&&!frozen&&!document.hidden&&s.phase!=='won')frameId=requestAnimationFrame(advance);
    }
    function advance(now){
        frameId=0;
        if(session||frozen||document.hidden)return;
        acc+=last?Math.min(.2,(now-last)/1000):0;last=now;
        let changed=false;
        while(acc>=seconds&&s.phase!=='won'){
            for(const i of seats)world.input(i,assisted[i]?G.step(s,i):controls(i));
            world.step();s=world.snapshot();acc-=seconds;changed=true;
        }
        if(changed)render();
        queue();
    }
    function selectLocal(){
        world=D.create();world.join(0);world.join(1);s=world.snapshot();
        frozen=false;acc=last=0;
        assisted=[mode==='watch',mode!=='pair'];clear();render();queue();
    }
    function choose(value){
        mode=value;assisted=[mode==='watch',mode!=='pair'];
        if(s.phase==='won')return selectLocal();
        for(const i of seats)world.input(i,{x:0,z:0,use:false});
        render();queue();
    }
    function pause(){
        if(s.phase==='won'||s.paused)return;
        clear();
        if(session)return session.send({type:'pause',on:!frozen});
        frozen=!frozen;last=0;render();queue();
    }
    function restart(){
        clear();
        if(session)session.send({type:'restart'});
        else selectLocal();
    }
    function disconnect(){
        if(!session)return;
        session.send({type:'leave'});clearInterval(session.timer);clearTimeout(session.deadline);
        session.port.close();session=null;pending=false;
    }
    function solo(error=''){
        const retry=error&&session&&address(session.id,session.seat);
        disconnect();
        if(location.protocol!=='file:')history.replaceState(null,'',address());
        mode='guide';notice(error,retry);selectLocal();
    }
    function join(id,seat){
        if(!available)return solo('Two windows need a browser with SharedWorker on a local server. You can still share one keyboard.');
        disconnect();clear();notice();
        let worker;
        try{worker=new SharedWorker('duet-worker.js','twin-bells-'+id)}
        catch{return solo('This browser could not open a shared table. You can still play here.')}
        const {port}=worker;
        const table={id,seat,port,send:m=>port.postMessage(m)};
        session=table;pending=true;
        history.replaceState(null,'',address(id,seat));
        const fail=()=>{if(session===table)solo('The table closed. Play here or open a new partner window.')};
        worker.onerror=port.onmessageerror=fail;
        table.deadline=setTimeout(fail,6500);
        port.onmessage=({data:m})=>{
            if(session!==table)return;
            if(m.type==='error')return solo(m.message);
            if(m.type!=='state')return;
            if(pending){pending=false;clearTimeout(table.deadline)}
            if(m.s.paused&&!s.paused||m.frozen&&!frozen)clear();
            s=m.s;assisted=m.assist;frozen=m.frozen;
            // The worker keeps an independent clock. A busy browser may
            // deliver many snapshots before the next paint. Show the latest.
            if(!document.hidden&&!table.painting){
                table.painting=true;
                requestAnimationFrame(()=>{
                    table.painting=false;
                    if(session===table&&!document.hidden)render();
                });
            }
        };
        table.send({type:'join',seat});
        table.timer=setInterval(()=>table.send({type:'ping'}),1500);
    }
    function openSeat(){
        if(pending)return;
        const id=session?.id||Array.from(crypto.getRandomValues(new Uint32Array(3)),v=>v.toString(36)).join('');
        const seat=session?1-session.seat:1;
        const other=window.open(address(id,seat),'_blank','popup,width=960,height=780');
        if(!other){
            $('field').focus({preventScroll:true});
            return notice('Your browser blocked the partner window. Allow popups for this page or use Two on keyboard.');
        }
        if(!session)join(id,0);
        else notice();
    }
    function route(){
        const p=new URLSearchParams(location.search),id=p.get('table'),seat=p.get('seat');
        if(id&&/^[a-z0-9]{3,24}$/.test(id)&&/^[12]$/.test(seat))join(id,Number(seat)-1);
    }
    for(const b of buttons)b.onclick=()=>{clear();choose(b.dataset.mode)};
    $('reset').onclick=restart;$('pause').onclick=pause;$('solo').onclick=()=>solo();
    $('again').onclick=()=>s.paused?openSeat():s.phase==='won'?restart():pause();
    $('openSeat').onclick=openSeat;
    $('assist').onclick=()=>{
        if(!session)return;
        clear();session.send({type:'assist',on:!assisted[session.seat]});
    };
    const keys=new Set(keysets.flat());
    addEventListener('keydown',e=>{
        if(e.ctrlKey||e.altKey||e.metaKey)return;
        if(e.code==='Escape'){e.preventDefault();if(!e.repeat)pause();return}
        if(!keys.has(e.code)||e.code==='Enter'&&e.target.closest?.('button,a'))return;
        if(!session&&mode!=='pair'&&keysets[1].includes(e.code))return;
        e.preventDefault();
        if(e.repeat||pending||s.paused||frozen)return;
        held.add(e.code);inputs(true);
    });
    addEventListener('keyup',e=>{if(held.delete(e.code))inputs()});
    // Give Enter back to Amber after any action, including keyboard-only
    // activation of Restart, Resume and mode buttons.
    document.addEventListener('click',e=>{
        if(e.target.tagName==='BUTTON'&&e.target.id!=='openSeat')$('field').focus({preventScroll:true});
    });
    addEventListener('blur',clear);
    document.addEventListener('visibilitychange',()=>{
        if(document.hidden){clear();last=0;return}
        render();queue();
    });
    addEventListener('pagehide',disconnect);
    addEventListener('pageshow',e=>{if(e.persisted){route();queue()}});
    function pointer(el,move,release){
        let id=null;
        el.onpointerdown=e=>{
            if(id!==null)return;
            el.setPointerCapture(e.pointerId);id=e.pointerId;
            move(e);inputs(true);
        };
        el.onpointermove=e=>{if(e.pointerId===id){move(e);inputs(true)}};
        el.onlostpointercapture=()=>{id=null;release();inputs()};
    }
    const pad=$('pad'),thumb=pad.firstElementChild;
    pointer(pad,e=>{
        const r=pad.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=e.clientY-r.y-r.height/2;
        const factor=Math.max(28,Math.hypot(x,z));
        touch.x=x/factor;touch.z=z/factor;
        thumb.style.transform='translate('+touch.x*28+'px,'+touch.z*28+'px)';
    },()=>{touch.x=touch.z=0;thumb.style.transform=''});
    pointer($('use'),()=>{touch.use=true},()=>{touch.use=false});
    if(['watch','pair'].includes(params.get('mode')))mode=params.get('mode');
    selectLocal();route();
})(window.DuetWorld,window.DuetGuide);
