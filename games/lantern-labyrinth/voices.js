(() => {
'use strict';
const {clips,load}=window.MonsterRecordings;
const $=id=>document.getElementById(id);
const summary=clips.length+' cues · '+clips.length/3+' families';
const colors=['#f4b875','#75ead9','#a3d795','#9ecfff','#ceb0ff','#ffca70','#ff937a','#f5abbd','#93cfff'];
const roles=['Windup A','Windup B','Movement / impact'];
const cards=[],credits=new Map();
let context,buffer,pending,source,timer,serial=0,current=0,active=-1,loop=false;
$('now').textContent=summary;
function stop(){
    ++serial;
    clearTimeout(timer);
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
}
function waves(audio){
    const samples=audio.getChannelData(0);
    clips.forEach((clip,index)=>{
        const wave=cards[index].querySelector('.wave');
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
async function play(i,last=i,first=i){
    stop();
    const ticket=serial;
    current=active=i;
    const clip=clips[i],card=cards[i];
    card.classList.add('playing');
    card.setAttribute('aria-pressed','true');
    $('stop').disabled=false;
    $('now').textContent=clip.code+' · '+clip.family+' · '+clip.name;
    try{
        if(!context){
            context=new (window.AudioContext||window.webkitAudioContext)();
            const volume=context.createGain();
            volume.gain.value=.74;
            volume.connect(context.destination);
            output=volume;
        }
        await context.resume();
        buffer=await recording(context);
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
let output;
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
    const at=cards.indexOf(document.activeElement);
    const next=((at<0?current:at)+delta+cards.length)%clips.length;
    cards[next].focus();play(next);
});
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
// The offline decoder draws waveforms before a gesture without opening an output device.
if(window.OfflineAudioContext)recording(new OfflineAudioContext(1,1,44100)).catch(()=>{
    if(active<0)$('now').textContent='Choose a clip to load recordings.';
});
})();
