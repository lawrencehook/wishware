(() => {
'use strict';
const $=id=>document.getElementById(id),clips=window.frogRecordings;
const groups=[['A','Classic ribbits','#7ae4c5'],['B','Longer phrases','#9ecfff'],['D','Pond chorus','#d1adff']];
const code=i=>clips[i].code;
const summary=clips.length+' approved clips · '+new Set(clips.map(c=>c.id)).size+' recordings';
$('now').textContent=summary;
const cards=[];
let context,loading,current=0,active=-1,token=0,source,timer,repeating=false;
function stop(){
    ++token;
    clearTimeout(timer);
    if(source){source.onended=null;source.stop();source.disconnect();source=null}
    if(active>=0){
        const card=cards[active];
        card.classList.remove('playing');card.setAttribute('aria-pressed','false');
        card.querySelectorAll('.past').forEach(el=>el.className='');
    }
    active=-1;
    $('now').textContent=summary;
    $('stop').disabled=true;
}
async function play(i,last=i){
    stop();
    const ticket=token;
    current=active=i;
    const clip=clips[i],card=cards[i];
    card.classList.add('playing');
    card.setAttribute('aria-pressed','true');
    $('stop').disabled=false;
    $('now').textContent=code(i)+' · '+clip.name;
    try{
        context??=new (window.AudioContext||window.webkitAudioContext)();
        await context.resume();
        loading??=fetch('assets/frog-calls.wav').then(r=>{
            if(!r.ok)throw Error('Audio unavailable');
            return r.arrayBuffer();
        }).then(data=>context.decodeAudioData(data));
        const buffer=await loading;
        if(ticket!==token)return;
        source=context.createBufferSource();
        source.buffer=buffer;
        const gain=context.createGain();
        gain.gain.value=.72;
        source.connect(gain);gain.connect(context.destination);
        source.onended=()=>{
            if(ticket!==token)return;
            source.disconnect();gain.disconnect();source=null;
            if(!repeating&&i===last){stop();return}
            timer=setTimeout(()=>play(repeating?i:Math.min(i+1,last),last),480);
        };
        const start=context.currentTime;
        source.start(start,clip.offset,clip.length);
        const bars=card.querySelector('.wave').children;
        let p=0;
        function update(){
            if(ticket!==token||!source)return;
            const played=(context.currentTime-start)/clip.length;
            while(p<bars.length&&p<bars.length*played)bars[p++].className='past';
            if(played<1)requestAnimationFrame(update);
        }
        update();
    }catch{
        if(ticket!==token)return;
        stop();loading=null;$('now').textContent='Audio unavailable. Click a clip to retry.';
    }
}
function repeat(flag){
    repeating=flag;$('loop').setAttribute('aria-pressed',flag);
}
$('loop').onclick=()=>repeat(!repeating);
$('stop').onclick=stop;
$('play').onclick=()=>{repeat(false);play(0,clips.length-1)};
const credits=new Map();
for(const [row,title,color] of groups){
    const first=clips.findIndex(c=>c.code.startsWith(row));
    const last=clips.findLastIndex(c=>c.code.startsWith(row));
    if(first<0)continue;
    const section=document.createElement('section');
    section.style.setProperty('--tint',color);
    section.innerHTML='<div class="heading"><h3>'+title+'</h3><button>▶ Play row '+row+'</button></div><div class="grid"></div>';
    section.querySelector('button').onclick=()=>{repeat(false);play(first,last)};
    $('sheet').append(section);
    for(let i=first;i<=last;i++){
        const clip=clips[i],card=document.createElement('button');
        card.className='clip';card.setAttribute('aria-pressed','false');
        card.setAttribute('aria-label',code(i)+' '+clip.name);
        card.innerHTML='<span class="line"><span class="code">▶ '+code(i)+'</span><strong>'+clip.name+'</strong><time>'+clip.length.toFixed(2)+'s</time></span>'+
            '<span aria-hidden="true" class="wave">'+clip.levels.map(n=>'<i style="height:'+Math.max(6,n)+'%"></i>').join('')+'</span>'+
            '<span class="caption">'+clip.note+'</span>';
        card.onclick=()=>play(i);
        cards.push(card);section.lastChild.append(card);
        if(!credits.has(clip.id))credits.set(clip.id,{clip,labels:[]});
        credits.get(clip.id).labels.push(code(i)+' at '+clip.start+'s');
    }
}
for(const {clip,labels} of credits.values()){
    const item=document.createElement('div'),by=clip.license==='by';
    const license=by?'licenses/by/4.0':'publicdomain/zero/1.0';
    item.innerHTML='<a target="_blank" rel="noopener" href="https://freesound.org/people/'+clip.author+'/sounds/'+clip.id+'/">'+clip.author+' · #'+clip.id+'</a>'+
        ' · <a target="_blank" rel="noopener" href="https://creativecommons.org/'+license+'/">'+(by?'CC BY 4.0':'CC0')+'</a> · '+labels.join(', ');
    $('sources').append(item);
}
document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return;
    if(e.key==='Escape')return stop();
    if(e.code==='Space'&&!e.target.closest('a,button:not(.clip)')){e.preventDefault();play(current)}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();
        const i=(current+(e.key==='ArrowRight'?1:-1)+clips.length)%clips.length;
        cards[i].focus();play(i);
    }
});
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
