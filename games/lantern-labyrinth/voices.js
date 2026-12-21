(() => {
'use strict';
const {clips,load}=window.MonsterRecordings;
const $=id=>document.getElementById(id);
const summary=clips.length+' cues · '+clips.length/3+' families';
const colors=['#f4b875','#75ead9','#a3d795','#9ecfff','#ceb0ff','#ffca70','#ff937a','#f5abbd','#93cfff'];
const roles=['Windup A','Windup B','Movement / impact'];
const cards=[],credits=new Map();
let context,buffer,pending,source,timer,serial=0,current=0,active=-1,loop=false;
let mixer,mode,take,flipped=false,selected=clips.find(c=>c.code==='I1');
const events=[$('stepsEvent'),$('callEvent'),$('replyEvent')];
const mixHelp=$('mixHelp').textContent;
$('now').textContent=summary;
function stop(idle=true){
    ++serial;
    clearTimeout(timer);
    if(take){take.setAttribute('aria-pressed','false');take=null}
    if(mode){
        const wasOpening=mode===$('openingMix');
        mode.setAttribute('aria-pressed','false');
        mode=null;
        events.forEach(e=>e.classList.remove('playing'));
        if(wasOpening)mixLabels();
        if(mixer){
            mixer.enemy.silence();
            mixer.score.pause();
            mixer.score.mix(false,0,0,0);
        }
    }
    if(source){source.onended=null;source.stop();source.disconnect();source=null}
    if(active>=0){
        const card=cards[active];
        card.classList.remove('playing');
        card.setAttribute('aria-pressed','false');
        card.querySelectorAll('.past').forEach(bar=>bar.className='');
    }
    active=-1;
    $('stop').disabled=true;
    $('now').textContent=summary;
    // Suspend after the release tails, including the looping room bed.
    if(idle && context?.suspend)timer=setTimeout(()=>{
        if(context.state==='running')context.suspend().catch(()=>{});
    },160);
}
function waves(audio,items=clips,tiles=cards){
    const samples=audio.getChannelData(0);
    items.forEach((clip,index)=>{
        const wave=tiles[index].querySelector('.wave');
        const levels=[];
        for(let i=0;i<48;i++){
            const begin=Math.floor(audio.sampleRate*(clip.offset+clip.duration*i/48));
            const end=Math.min(samples.length,Math.floor(audio.sampleRate*(clip.offset+clip.duration*(i+1)/48)));
            let peak=0;
            for(let j=begin;j<end;j++)peak=Math.max(peak,Math.abs(samples[j]));
            levels.push(peak);
        }
        const scale=100/Math.max(.01,...levels);
        wave.innerHTML=levels.map(n=>'<i style="height:'+Math.max(7,n*scale)+'%"></i>').join('');
    });
    return audio;
}
function recording(decoder){
    if(!pending)pending=load(decoder).then(waves).catch(error=>{pending=null;throw error});
    return pending;
}
let output;
async function unlock(needsBank=true){
    if(!context){
        context=new (window.AudioContext||window.webkitAudioContext)();
        output=context.createGain();
        output.gain.value=.74;
        output.connect(context.destination);
    }
    await context.resume();
    if(needsBank)buffer=await recording(context);
}
function mixLabels(){
    $('mixHelp').textContent=mixHelp;
    $('duration').textContent='Foundry · 4 seconds';
    $('stepsEvent').parentElement.classList.remove('opening');
    $('stepsEvent').textContent='Footsteps';
    $('mixLink').textContent='Mix '+selected.code+' ↑';
    $('callEvent').textContent=(flipped?'Right':'Left')+' · '+selected.code+' '+selected.name;
    $('replyEvent').textContent=(flipped?'Left':'Right')+' · Fault';
}
mixLabels();
async function play(i,last=i,first=i){
    stop(false);
    const ticket=serial;
    current=active=i;
    const clip=clips[i],card=cards[i];
    if(i%3<2){selected=clip;mixLabels()}
    card.classList.add('playing');
    card.setAttribute('aria-pressed','true');
    $('stop').disabled=false;
    $('now').textContent=clip.code+' · '+clip.family+' · '+clip.name;
    try{
        await unlock();
        if(ticket!==serial)return;
        source=context.createBufferSource();
        source.buffer=buffer;
        source.connect(output);
        source.onended=()=>{
            if(ticket!==serial)return;
            source.disconnect();source=null;
            if(i===last&&!loop){stop();return}
            timer=setTimeout(()=>play(i===last?first:i+1,last,first),400);
        };
        const start=context.currentTime;
        source.start(start,clip.offset,clip.duration);
        const bars=card.querySelector('.wave').children;
        let n=0;
        function update(){
            if(ticket!==serial||!source)return;
            const progress=(context.currentTime-start)/clip.duration;
            while(n<bars.length&&n<bars.length*progress)bars[n++].className='past';
            if(progress<1)requestAnimationFrame(update);
        }
        update();
    }catch{
        if(ticket!==serial)return;
        stop();
        $('now').textContent='Audio unavailable. Choose a clip to retry.';
    }
}
// Rehearse the opening casts through the same threat selection, spatial
// voices, ducking and pulse clocks as the game. No field recordings needed.
function openingMix(score,enemy,side){
    const player={x:0,z:0};
    const lookout={id:1,health:1,model:33,tier:'wanderer',x:15*side,z:-8};
    const hunter={id:2,health:1,model:34,tier:'hunter',x:-12*side,z:-6};
    const moth={id:3,health:1,model:1,tier:'hunter',x:6*side,z:-3};
    const room={depth:2,enemies:[lookout,hunter,moth],clearLine:()=>true};
    const left=side<0?'Left':'Right',right=side<0?'Right':'Left';
    const labels=[left+' · Lookout',right+' · Hook',right+' · Return',
        left+' · Wingfold',right+' · Embers',left+' · Sparks'];
    const names=['Wanderer','Hunter','Hunter','Dusk Moth','Cinder Moth','Cinder Moth'];
    const hook=chain=>({word:'dart',counter:true,lane:true,chain});
    const cues=[
        [.45,()=>{lookout.signal=.95}],
        [1.44,()=>{lookout.signal=0;hunter.tell=hook(true)}],
        [2.14,()=>{hunter.tell=hook(false)}],
        [2.97,()=>{hunter.tell=null;moth.tell={word:'dive'}}],
        [3.85,()=>{
            moth.tell=null;
            room.fire={kind:'Embers',initial:true,pulses:3,next:5,
                x:0,z:0,radius:1.65,fromX:-8*side,fromZ:-4};
        }]
    ];
    $('duration').textContent='F1–3 · 7 seconds';
    $('mixLink').textContent='F1–3 ↑';
    $('mixHelp').textContent='Listen for the second hook. When the moth casts, the sparks come from the circle at your feet.';
    events[0].parentElement.classList.add('opening');
    let active=-2,next=0,last=0,steps=0;
    score.start(room.depth);
    return time=>{
        room.time=time;
        while(next<cues.length&&time>=cues[next][0])cues[next++][1]();
        if(time>.04+steps*.37)score.footstep('stone',++steps%2?.15:-.15);
        if(room.fire){
            // A partial sidestep separates the floor from the caster.
            player.x=-side*Math.max(0,Math.min(1.5,(time-4.3)*4));
            if(time>=room.fire.next){
                room.fire.initial=false;
                room.fire.next+=.85;
                if(!--room.fire.pulses)room.fire=null;
            }
        }
        score.update(room,player,0);
        enemy.update(time-last,room,player,0);
        last=time;
        const index=score.pulseDue!==null?5:next-1;
        if(index===active)return;
        active=index;
        events.forEach((e,i)=>{
            const j=i+(index>=3?3:0);
            e.textContent=labels[j];
            e.classList.toggle('playing',j===index);
        });
        $('now').textContent=index<0?'F1–3 · Footsteps':names[index]+' · '+labels[index];
    };
}
// The two foundry auditions differ only in warning focus.
function foundryMix(score,enemy,side){
    const room={depth:1,enemies:[],maze:{roomGrid:[[{kind:'foundry'}]]}};
    const player={x:0,z:0};
    score.start(room.depth);
    const cues=[
        [.04,()=>score.footstep('foundry',.15)],
        [.39,()=>score.footstep('foundry',-.15)],
        [.73,()=>enemy.preview(selected.model,3,'move',false,-side)],
        [.96,()=>enemy.preview(selected.model,3,'warn',false,side,selected)],
        [1.05,()=>score.footstep('foundry',.15)],
        [1.48,()=>score.footstep('foundry',-.15)],
        [1.88,()=>score.footstep('foundry',.15)],
        [2.21,()=>enemy.preview(selected.model,3,'move',false,side)],
        [2.45,()=>score.cue('Fault',-side)],
        [2.53,()=>score.footstep('foundry',-.15)],
        [2.91,()=>score.footstep('foundry',.15)]
    ];
    let activeEvent=-1,next=0;
    return time=>{
        score.update(room,player,0);
        while(next<cues.length&&time>=cues[next][0])cues[next++][1]();
        const phase=time<.96?0:time<2.45?1:2;
        if(phase!==activeEvent){
            activeEvent=phase;
            events.forEach((e,i)=>e.classList.toggle('playing',i===phase));
        }
    };
}
async function audition(button){
    stop(false);
    const ticket=serial;
    mode=button;
    button.setAttribute('aria-pressed','true');
    $('stop').disabled=false;
    const opening=button===$('openingMix');
    $('now').textContent=opening?'F1–3 · Game mix':selected.code+' · '+selected.family+' · '+(button===$('gameMix')?'Game mix':'Full background');
    try{
        await unlock(!opening);
        if(ticket!==serial)return;
        if(!mixer){
            const score=new Soundscape(context,output);
            mixer={score,enemy:new EnemyAudio(context,score.effects,true,score)};
        }
        const {score,enemy}=mixer;
        if(!opening&&!await enemy.loadRecordings(buffer))throw Error('No recording bank');
        if(ticket!==serial)return;
        const side=flipped?.85:-.85;
        score.focusWarnings=button!==$('fullMix');
        score.beat=0;
        score.mix(true,.65,.85,.8);
        const tick=(opening?openingMix:foundryMix)(score,enemy,side);
        const start=context.currentTime;
        function update(){
            if(ticket!==serial)return;
            const time=context.currentTime-start;
            if(time>=(opening?7:4)){if(loop)audition(button);else stop();return}
            tick(time);
            timer=setTimeout(update,25);
        }
        update();
    }catch{
        if(ticket!==serial)return;
        stop();
        $('now').textContent='Mix unavailable. Try a single recording.';
    }
}
const supplyButtons=[...$('takes').querySelectorAll('button')];
const supplyClips=supplyButtons.map((b,i)=>({
    offset:Soundscape.provisionOffset(b.dataset.pack,i),duration:.72
}));
let supplyBank;
function supplies(decoder){
    if(!supplyBank)supplyBank=Soundscape.loadProvisions(decoder)
        .then(audio=>waves(audio,supplyClips,supplyButtons))
        .catch(error=>{supplyBank=null;throw error});
    return supplyBank;
}
async function listenToSupply(i){
    stop(false);
    const ticket=serial,clip=supplyClips[i];
    take=supplyButtons[i];
    take.setAttribute('aria-pressed','true');
    $('stop').disabled=false;
    $('now').textContent=take.querySelector('b').textContent;
    try{
        await unlock(false);
        const audio=await supplies(context);
        if(ticket!==serial)return;
        source=context.createBufferSource();
        source.buffer=audio;
        source.connect(output);
        source.onended=()=>{
            if(ticket!==serial)return;
            source.disconnect();source=null;
            if(loop)timer=setTimeout(()=>listenToSupply(i),400);
            else stop();
        };
        source.start(context.currentTime,clip.offset,clip.duration);
    }catch{
        if(ticket!==serial)return;
        stop();
        $('now').textContent='Supply audio unavailable. Choose a take to retry.';
    }
}
supplyButtons.forEach((b,i)=>b.onclick=()=>listenToSupply(i));
for(const id of ['gameMix','fullMix','openingMix'])$(id).onclick=()=>audition($(id));
$('mirror').onclick=()=>{
    $('mirror').setAttribute('aria-pressed',flipped=!flipped);
    mixLabels();
    if(mode)audition(mode);
};
$('play').onclick=()=>play(0,clips.length-1);
$('stop').onclick=stop;
$('loop').onclick=()=>$('loop').setAttribute('aria-pressed',loop=!loop);
for(let i=0;i<clips.length;i+=3){
    const {family,model}=clips[i],tile=model*5-3;
    const row=document.createElement('section');
    row.className='family';
    row.style.setProperty('--tint',colors[i/3]);
    row.innerHTML='<div class="identity"><i class="portrait" aria-hidden="true"></i><div>'+
        '<a href="studio.html?model='+model+'&rank=3&clip=strike"><h3>'+family+' ↗</h3></a>'+
        '<button aria-label="Play '+family+' family">▶ Play '+clips[i].code[0]+'</button></div></div>';
    row.querySelector('.portrait').style.backgroundPosition=100*(tile%16)/15+'% '+100*Math.floor(tile/16)/11+'%';
    row.querySelector('button').onclick=()=>play(i,i+2);
    $('sheet').append(row);
    for(let j=i;j<i+3;j++){
        const c=clips[j],card=document.createElement('button');
        const name=c.source.replaceAll('-',' ');
        card.className='clip';
        card.setAttribute('aria-pressed','false');
        card.setAttribute('aria-label',c.code+' '+c.name+' · '+roles[j-i]+' · '+name);
        card.innerHTML='<span class="line"><span class="code">▶ '+c.code+'</span><strong>'+c.name+'</strong><time>'+c.duration.toFixed(2)+'s</time></span>'+
            '<span class="wave" aria-hidden="true"></span><span class="caption"><span>'+roles[j-i]+'</span><span>'+name+'</span></span>';
        card.onclick=()=>play(j);
        cards.push(card);
        row.append(card);
        if(!credits.has(c.source))credits.set(c.source,{name,url:c.url,labels:[]});
        credits.get(c.source).labels.push(c.code+' at '+c.start+'s · '+c.rate+'×');
    }
}
for(const {name,url,labels} of credits.values()){
    const item=document.createElement('div');
    const credit=/otter/i.test(name)?'NPS/Canyonlands National Park':'NPS Sound Gallery';
    item.innerHTML='<a href="'+url+'" target="_blank" rel="noopener">'+name+' ↗</a><span>'+credit+'</span><span>'+labels.join(' / ')+'</span>';
    $('sources').append(item);
}
document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
    if(e.key==='Escape')return stop();
    if(e.code==='Space'&&!e.target.closest('a,button:not(.clip)')){e.preventDefault();play(current);return}
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key];
    if(!delta)return;
    e.preventDefault();
    const held=supplyButtons.indexOf(document.activeElement);
    if(held!==-1){
        const across=delta>0?1:-1;
        const next=(held+across+supplyButtons.length)%supplyButtons.length;
        supplyButtons[next].focus();listenToSupply(next);return;
    }
    const at=cards.indexOf(document.activeElement);
    const next=((at<0?current:at)+delta+cards.length)%clips.length;
    cards[next].focus();play(next);
});
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
// The offline decoder draws waveforms before a gesture without opening an output device.
if(window.OfflineAudioContext){
    const decoder=new OfflineAudioContext(1,1,44100);
    recording(decoder).catch(()=>{
        if(active<0&&!mode&&!take)$('now').textContent='Choose a clip to load recordings.';
    });
    supplies(decoder).catch(()=>{ /* An individual tap can retry. */ });
}
})();
