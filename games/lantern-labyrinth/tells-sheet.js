(() => {
    'use strict';
    const $=id=>document.getElementById(id);
    const params=new URLSearchParams(location.search);
    const families=DungeonPatterns.primaryModels().map(id=>DungeonPatterns.families[id-1]);
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
    const roman=['I','II','III','IV','V'];
    const viewer=$('viewer');
    const familiesById=new Map(families.map(f=>[f.model,f]));
    for(const id of [33,36,37])familiesById.set(id,DungeonPatterns.families[id-1]);
    for(const [id,f] of familiesById){
        const title=id===37?'Bell guardians':f.name;
        $('family').add(new Option(title+' · I–V',String(id)));
    }
    let series=familiesById.get(Number(params.get('family')));
    let rank=/^[1-5]$/.test(params.get('rank'))?Number(params.get('rank')):3;
    let quiet=params.has('quiet')?params.get('quiet')==='1':reduced;
    let ink=params.get('ink')==='1',watch=Number(params.get('watch'));
    let compare=params.get('compare')==='6',aim=params.get('aim')==='1';
    let stage,rows=[],queue=[],bake=0,waiting=0,active=null,loop=0,tick=0,slow=false,track=false;
    const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
    const fmt=t=>t.toFixed(2)+' s';
    const offset=n=>(n<0?'−':'+')+fmt(TellCapture.seconds(Math.abs(n)));
    const percent=v=>Math.round(100*v)+'%';
    function url(){
        const view=new URLSearchParams({rank:String(active?.rank??rank)});
        if(series)view.set('family',series.model);
        if(quiet!==reduced||quiet)view.set('quiet',quiet?'1':'0');
        if(ink)view.set('ink','1');
        if(compare&&(rank===3||series?.model===6)&&!quiet)view.set('compare','6');
        if(active)view.set('watch',active.f.model);
        if(aim)view.set('aim','1');
        try{history.replaceState(null,'','?'+view+location.hash)}catch{}
    }
    // A single same-camera capture from before the tongue pose change.
    // Keep it out of normal sheet loads, and out of the live comparison data.
    function reference(row){
        const toggle=document.createElement('button'),earlier=document.createElement('div');
        toggle.className='compare';
        toggle.setAttribute('aria-controls','earlier');
        earlier.id='earlier';
        earlier.className='comparison';
        earlier.innerHTML='<div class="identity"><div class="kicker">Earlier pose · 8 m</div>'+
            '<h2>Reed Choir III</h2></div>'+
            '<div class="archive"><img width="896" height="196" alt="Earlier tongue sequence with an upright wind-up and a closed jaw after release"></div>'+
            '<div class="evidence"><strong>Earlier outline shift · 4%</strong>'+
            '<p>Look for the wider stance, swelling throat and open jaw in the current poses above.</p></div>';
        const image=earlier.querySelector('img');
        function refresh(){
            toggle.textContent=compare?'Hide earlier pose':'Compare earlier pose';
            toggle.setAttribute('aria-expanded',String(compare));
            earlier.hidden=!compare;
            if(compare&&!image.hasAttribute('src'))image.src='assets/reed-tell-before.webp';
        }
        toggle.onclick=()=>{compare=!compare;refresh();url()};
        row.node.querySelector('.evidence').append(toggle);
        row.node.append(earlier);
        refresh();
    }
    function entry(f,rank){
        const clip=TellCapture.capture(FieldModels,f.model,rank);
        const name=f.names[rank-1];
        const native=clip?.actor.native;
        const query='model='+f.model+'&rank='+rank;
        const lookout=native&&f.model===33;
        const duel=lookout?'./?opening=1&moment=lookout#playtest':'./?warehouse&duel=1&'+query;
        const launch=lookout?'West bridge ↗':'Duel ↗';
        const first=clip?.beats[0],sequence=clip?.beats.map(b=>b.word).join(' → ');
        const studioLink='studio.html?'+query+(first?.word==='charge'?'&clip=strike':first?'&ability='+first.word:'');
        const node=document.createElement('article');
        node.id=series?'form-'+rank:'model-'+f.model;
        node.style.setProperty('--dye',studio.stages[rank-1]);
        node.className='comparison';
        node.innerHTML='<div class="identity">'+
            '<div class="kicker">'+f.type+' · '+f.movement+'</div>'+
            '<h2><a href="#'+node.id+'">'+(series||native?name:f.name)+'</a></h2>'+
            '<span class="form">'+roman[rank-1]+' · '+(native?(f.model===33?'Floor 1 lookout':f.technique):(series||name===f.name?f.technique:name))+'</span>'+
            '<div class="familyLinks"><button class="playback" disabled>▶ Replay</button>'+
            (native?'':'<a href="'+studioLink+'">Studio ↗</a>')+'<a href="'+duel+'">'+launch+'</a></div></div>'+
            '<button class="film" disabled><canvas width="896" height="196"></canvas>'+
            '<span class="wait">Preparing poses…</span><span class="times"></span></button>'+
            '<div class="evidence"></div>';
        const film=node.querySelector('.film'),play=node.querySelector('.playback');
        film.setAttribute('aria-label','Inspect '+name+' at approach, wind-up, release and recovery');
        play.setAttribute('aria-label','Replay '+name+' from the Ranger’s view');
        const row={f,name,clip,node,rank,film,play,duel,launch,wait:node.querySelector('.wait'),shift:null};
        if(!clip){
            row.wait.textContent='Try the native attack in a duel.';
            return row;
        }
        node.querySelector('.times').innerHTML=clip.marks.map(t=>'<span>'+offset(t-first.release)+'</span>').join('');
        node.querySelector('.evidence').innerHTML='<div class="values">'+
            '<b>'+fmt(first.duration)+'</b><span class="delta">Outline —</span></div>'+
            '<div class="timing" aria-hidden="true">'+clip.beats.map(beat=>
                '<i style="flex:'+beat.duration+'"></i>').join('')+'</div>'+
            '<div class="sequence">'+sequence+'</div><p>'+first.response+'</p>';
        play.onclick=()=>open(row,0,!quiet&&!reduced);
        film.onclick=event=>{
            const rect=film.getBoundingClientRect();
            const i=event.detail?Math.floor(4*(event.clientX-rect.left)/rect.width):1;
            open(row,clip.marks[Math.min(3,Math.max(0,i))],false);
        };
        return row;
    }
    const link=r=>'<a href="#'+r.node.id+'">'+(series||r.clip.actor.native?r.name:r.f.name)+'</a>';
    function readings(){
        if(!stage){
            $('status').textContent='WebGL unavailable · Timings and duels still available';
            return;
        }
        const ready=rows.filter(r=>r.wait.hidden).length;
        $('status').textContent=queue.length?'Drawing '+ready+' / '+rows.length:
            ready+' / '+rows.length+' forms · 8 m'+(quiet?' · Rigid poses':'');
        const samples=rows.filter(r=>r.shift!=null);
        const least=samples.sort((a,b)=>a.shift-b.shift)[0];
        $('smallest').innerHTML=queue.length||!least||quiet?'':'Smallest shift &nbsp; '+link(least)+' · '+percent(least.shift);
    }
    function noGraphics(){
        if(viewer.open)viewer.close();
        stop();cancelAnimationFrame(bake);bake=0;
        stage?.dispose();stage=null;
        for(const item of rows){
            item.play.disabled=item.film.disabled=true;
            if(!item.wait.hidden||!item.clip)continue;
            item.wait.textContent='Poses need WebGL';
        }
        queue=[];
        $('quiet').disabled=$('ink').disabled=true;
        readings();
    }
    function drawNext(){
        bake=0;
        if(active||!queue.length||!stage||document.hidden)return;
        const row=queue[0];
        try{
            if(!stage.prepare(row.clip,quiet)){
                if(!waiting)waiting=performance.now();
                if(performance.now()-waiting>5000)throw Error('Creature surface failed to load');
                schedule();
                return;
            }
            row.shift=stage.strip(row.node.querySelector('canvas'));
            row.wait.hidden=true;
            row.play.disabled=row.film.disabled=false;
            const delta=row.node.querySelector('.delta');
            delta.textContent=row.shift==null?'Outline clipped':'Outline Δ '+percent(row.shift);
            delta.title='Outline shift from approach to wind-up, excluding color and ground effects';
            if(row.f.model===6&&row.rank===3&&row.clip.beats[0].word==='tongue'&&!quiet)reference(row);
        }catch(error){
            stage.discard();
            row.wait.textContent='Pose unavailable · Try a duel';
            console.warn('Could not draw '+row.name,error);
        }
        waiting=0;
        queue.shift();readings();
        if(row.f.model===watch&&row.rank===rank&&row.wait.hidden){
            watch=0;open(row,row.clip.marks[1],false);
        }else schedule();
    }
    function schedule(){
        if(queue.length&&!active&&!bake&&!document.hidden)bake=requestAnimationFrame(drawNext);
    }
    function silhouettes(){
        $('sheet').classList.toggle('ink',ink);
        pressed($('ink'),ink);
    }
    function build(){
        cancelAnimationFrame(bake);bake=waiting=0;
        stage?.discard();
        for(const el of $('ranks').querySelectorAll('button')){
            pressed(el,!series&&Number(el.dataset.rank)===rank);
            el.style.setProperty('--dye',studio.stages[el.dataset.rank-1]);
        }
        $('sheet').style.setProperty('--dye',studio.stages[rank-1]);
        pressed($('quiet'),quiet);silhouettes();
        $('family').value=series?String(series.model):'';
        const opening=rank===1?[33,36,37].filter(id=>!families.some(f=>f.model===id)).map(id=>familiesById.get(id)):[];
        rows=series?roman.map((_,i)=>entry(series,i+1)):opening.concat(families).map(f=>entry(f,rank));
        $('sheet').replaceChildren(...rows.map(r=>r.node));
        queue=rows.filter(r=>r.clip);
        const fastest=queue.slice().sort((a,b)=>a.clip.beats[0].duration-b.clip.beats[0].duration)[0];
        $('fastest').innerHTML=fastest?'Shortest warning &nbsp; '+link(fastest)+' · '+fmt(fastest.clip.beats[0].duration):'';
        if(!stage){noGraphics();return}
        const priority=queue.findIndex(r=>r.f.model===watch&&r.rank===rank||!watch&&'#'+r.node.id===location.hash);
        if(priority>0)queue.unshift(...queue.splice(priority,1));
        readings();schedule();
    }

    // No animation loop while the sheet is still. The viewer seeks through
    // one sample, including the full sequence between columns three and four.
    function stop(){
        cancelAnimationFrame(loop);loop=0;
        $('play').textContent='Play';
    }
    function show(frame){
        const {clip}=active;
        tick=Math.max(0,Math.min(clip.frames.length-1,frame));
        const s=clip.frames[tick];
        stage.frame(tick,track,aim);
        $('scrub').value=tick;
        $('action').textContent=TellCapture.phase(clip,tick);
        $('range').textContent=track?'Tracking · 8 m':Math.hypot(s.x-s.eyeX,s.z-s.eyeZ).toFixed(1)+' m';
        $('clock').textContent=fmt(tick/TellCapture.hz)+' / '+fmt((clip.frames.length-1)/TellCapture.hz);
        for(const [i,button] of Array.from($('segments').children).entries()){
            pressed(button,tick>=clip.beats[i].at&&tick<(clip.beats[i+1]?.at??clip.end));
        }
        $('back').disabled=tick===0;
        $('next').disabled=tick===clip.frames.length-1;
    }
    function play(){
        if(loop){stop();return}
        const last=active.clip.frames.length-1;
        if(tick>=last)show(0);
        const from=tick,start=performance.now();
        $('play').textContent='Pause';
        function advance(now){
            const frame=from+Math.floor(Math.max(0,now-start)*TellCapture.hz*(slow?.25:1)/1000);
            if(tick!==frame)show(frame);
            if(tick>=last)stop();
            else loop=requestAnimationFrame(advance);
        }
        loop=requestAnimationFrame(advance);
    }
    function open(row,frame,animate){
        if(!stage||row.play.disabled)return;
        cancelAnimationFrame(bake);bake=waiting=0;
        active=row;
        stage.prepare(row.clip,quiet);
        const clip=row.clip;
        $('caption').textContent=row.name+' · '+roman[row.rank-1];
        $('duel').href=row.duel;
        $('duel').textContent=row.launch;
        $('scrub').max=clip.frames.length-1;
        $('segments').replaceChildren(...clip.beats.map(beat=>{
            const b=document.createElement('button');
            b.textContent=beat.word+' · '+fmt(beat.duration);
            b.onclick=()=>{stop();show(beat.at)};
            return b;
        }));
        $('context').textContent=clip.beats[0].response+' The first warning starts at '+
            clip.beats[0].range.toFixed(1)+' m. '+(quiet?'Reduced motion is active. ':'')+
            'The camera stays with the Ranger unless tracking is on.';
        pressed($('aim'),aim);$('hitKey').hidden=!aim;
        viewer.showModal();show(frame);url();
        if(animate)play();
    }
    $('close').onclick=()=>viewer.close();
    viewer.onclose=()=>{
        stop();active=null;stage?.discard();
        url();schedule();
    };
    $('play').onclick=play;
    $('scrub').oninput=()=>{stop();show(Number($('scrub').value))};
    $('next').onclick=()=>{stop();show(tick+1)};
    $('back').onclick=()=>{stop();show(tick-1)};
    $('slow').onclick=()=>{
        slow=!slow;pressed($('slow'),slow);
        if(loop){stop();play()}
    };
    $('aim').onclick=()=>{
        aim=!aim;
        pressed($('aim'),aim);$('hitKey').hidden=!aim;
        show(tick);url();
    };
    $('track').onclick=()=>{
        track=!track;pressed($('track'),track);show(tick);
    };
    $('ranks').onclick=event=>{
        const next=Number(event.target.dataset.rank);
        if(!next||next===rank&&!series)return;
        series=null;rank=next;watch=0;url();build();
    };
    $('family').onchange=()=>{
        series=familiesById.get(Number($('family').value));
        watch=0;url();build();
    };
    $('quiet').onclick=()=>{quiet=!quiet;url();build()};
    $('ink').onclick=()=>{ink=!ink;url();silhouettes()};
    document.addEventListener('visibilitychange',()=>{
        if(document.hidden)stop();
        else schedule();
    });
    window.addEventListener('pagehide',event=>{
        stop();cancelAnimationFrame(bake);bake=0;
        if(!event.persisted)stage?.dispose();
    });
    window.addEventListener('pageshow',schedule);
    try{
        if(window.WebGLRenderingContext||window.WebGL2RenderingContext){
            stage=TellStage.create($('movie'));
            if(!stage.canMove){quiet=true;$('quiet').disabled=true}
            $('movie').addEventListener('webglcontextlost',noGraphics);
        }
    }catch{stage=null}
    build();
    const selected=rows.find(r=>'#'+r.node.id===location.hash);
    selected?.node.scrollIntoView?.();
})();
