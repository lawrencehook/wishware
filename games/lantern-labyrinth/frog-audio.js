// Approved calls share the listening sheet's offsets. See assets/fen.md.
(() => {
'use strict';
const base=document.currentScript?.src||document.baseURI;
const groups={A:[],B:[],D:[]};
for(const clip of window.frogRecordings)groups[clip.code[0]].push(clip);
function create(context,output){
    const external=!!context, voices=new Set();
    const singing=new Set(),last={};
    let status='idle',buffer,calls,loading,generation=0,nextCall=0,nextPhrase=0,nextChoir=0;
    async function unlock(){
        if(status==='disposed')return false;
        try{
            if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
            if(context.state==='suspended')await context.resume();
            if(status==='disposed'||context.state!=='running')return false;
            if(buffer)return true;
            if(!loading){
                status='loading';
                loading=Promise.all(['fen','frog-calls'].map(name=>
                    fetch(new URL('assets/'+name+'.wav',base).href).then(response=>{
                    if(!response.ok)throw Error('Missing frog recordings');
                    return response.arrayBuffer();
                }).then(data=>context.decodeAudioData(data))));
            }
            const decoded=await loading;
            if(status==='disposed')return false;
            [buffer,calls]=decoded;status='ready';return true;
        }catch{
            loading=null;
            if(status!=='disposed')status='unavailable';
            return false;
        }
    }
    function stop(){
        generation++;
        for(const source of voices)source.stop();
        voices.clear();singing.clear();nextCall=nextPhrase=nextChoir=0;
    }
    function dispose(){
        stop();
        status='disposed';buffer=calls=loading=null;
        if(!external&&context&&context.state!=='closed')context.close().catch(()=>{});
    }
    function play(cue='croak',rank=3,volume=1,pan=0){
        if(volume<=0||status==='disposed'||status==='unavailable')return;
        if(!buffer){
            const token=generation;
            unlock().then(ok=>{if(ok&&token===generation)play(cue,rank,volume,pan)});
            return;
        }
        if(context.state!=='running')return;
        const r=Math.min(5,Math.max(1,Math.round(rank)));
        const now=context.currentTime+.002;
        const vary=()=>.955+Math.random()*.09;
        function layer(offset,length,rate,level,delay=0,attack=.008,release=.055,sample=buffer){
            if(voices.size>=12)return;
            const source=context.createBufferSource(),amp=context.createGain();
            const pos=context.createStereoPanner?.();
            source.buffer=sample;
            source.playbackRate.value=rate;
            const t=now+delay,d=length/rate,peak=Math.min(1,volume)*level;
            amp.gain.setValueAtTime(0,t);
            amp.gain.linearRampToValueAtTime(peak,t+Math.min(attack,d*.25));
            amp.gain.linearRampToValueAtTime(peak,t+d-Math.min(d*.66,release));
            amp.gain.linearRampToValueAtTime(0,t+d);
            source.connect(amp);
            if(pos){pos.pan.value=Math.max(-1,Math.min(1,pan));amp.connect(pos);pos.connect(output||context.destination)}
            else amp.connect(output||context.destination);
            source.onended=()=>{voices.delete(source);singing.delete(source);source.disconnect();amp.disconnect();pos?.disconnect()};
            voices.add(source);
            if(sample===calls)singing.add(source);
            source.start(t,offset,length);
        }
        function water(length,rate,level,delay=0){
            layer(3.96+Math.random()*(4-length),length,rate*vary(),level,delay,.004,length*.8/rate);
        }
        function call(group,level){
            if(now<nextCall||singing.size>=2||voices.size>=12)return;
            const pool=groups[group];
            // Draw from every clip except the previous one in this group.
            const previous=last[group];
            const index=previous==null||pool.length===1?Math.floor(Math.random()*pool.length):
                (previous+1+Math.floor(Math.random()*(pool.length-1)))%pool.length;
            last[group]=index;
            const clip=pool[index];
            const rate=[0,1.1,1.05,1,.95,.89][r]*(.98+Math.random()*.04);
            layer(clip.offset,clip.length,rate,level*(singing.size ? .65 : 1),0,.006,.035,calls);
            nextCall=now+.15;
            if(group!=='A')nextPhrase=now+4;
            if(group==='D')nextChoir=now+4;
        }
        switch(cue){
        case 'short A':call('A',.72);break;
        case 'phrase B':call('B',.63);break;
        case 'choir':call(now>=nextChoir?'D':'A',.58);break;
        case 'splash':water(.6,.82,.62);water(.32,1.36,.31,.05);break;
        case 'hop':water(.17,1.32,.42);water(.19,.88,.35,.07);break;
        case 'tongue':water(.16,1.65,.5);water(.16,.91,.36,.19);break;
        case 'hit':water(.24,1,.43);break;
        case 'knockout':water(.72,.71,.5);break;
        case 'ambient':
            layer(3.96,3.99,.84,.19,0,.45,.9);
            call('D',.19);break;
        default:
            if(now>=nextPhrase&&Math.random()<.28)call('B',.63);
            else call('A',.72);
        }
    }
    return {unlock,play,stop,dispose,get status(){return status}};
}
window.FrogAudio={create};
})();
