(() => {
    'use strict';
    const $=id=>document.getElementById(id);
    const noBoss=new URLSearchParams(location.search).get('boss')==='off';
    if(noBoss){
        $('variant').href='dungeon-trials.html';
        $('variant').textContent='With guardian ↗';
        document.querySelector('h2').textContent='Can arrows alone reach the exit without a guardian?';
        $('comparison').textContent='Same placements and starting stats. Only the exit guardian is removed.';
        for(const th of document.querySelectorAll('th'))th.textContent=th.textContent.split(' · Δ')[0];
    }
    const groups=Array.from({length:5},()=>[]);
    let active=1,worker=null,all=false,selection=0;
    const modes=['spam','ranger'];
    const title={spam:'Arrow spam',ranger:'Active Ranger'};
    const outcome=r=>r.clear?'clear':r.timeout?'timeout':'dead';
    const symbols={clear:'✓',dead:'×',timeout:'◷'};
    const href=(r,mode)=>'./?opening='+r.depth+'&pilot='+mode+'&trial='+r.i+(noBoss?'&boss=off':'')+'#playtest';
    const fixed=n=>n.toFixed(1);
    function story(r,mode){
        const s=r[mode];
        return title[mode]+' · '+(s.clear?'Clear':s.timeout?'Timeout':'Defeat')+' · '+fixed(s.seconds)+'s · '+s.kills+' kills · '+s.damage+' damage taken'+
            (mode==='ranger'?' · '+s.sweeps+' sweeps · '+s.pulses+' pulses':'');
    }
    $('rows').innerHTML=groups.map((_,i)=>'<tr><th><button data-depth="'+(i+1)+'">0'+(i+1)+' &nbsp; '+MazeWorld.theme(i+1).name+'</button></th>'+
        '<td><progress max="100" value="0"></progress><span>0/100</span></td>'+'<td>—</td>'.repeat(10)+'</tr>').join('');
    function update(depth){
        const data=groups[depth-1],n=data.length;
        const cells=$('rows').rows[depth-1].cells;
        cells[1].firstChild.value=n;
        cells[1].lastChild.textContent=n+'/100';
        if(!n)return;
        function total(mode,key){return data.reduce((s,r)=>s+Number(r[mode][key]),0)}
        function pair(fn){return modes.map(m=>'<b class="'+m+'">'+fn(m)+'</b>').join('<i>/</i>')}
        cells[2].innerHTML=pair(m=>total(m,'clear')+(n===100?'%':''));
        const gain=total('ranger','clear')-total('spam','clear');
        cells[3].innerHTML=n<100?'…':'<b class="'+(gain>=0?'ranger':'spam')+'">'+(gain>0?'+':'')+gain+' pp</b>';
        cells[4].innerHTML=pair(m=>n-total(m,'clear')-total(m,'timeout'));
        cells[5].innerHTML=pair(m=>total(m,'timeout'));
        cells[6].innerHTML=pair(m=>data.filter(r=>r[m].clear&&r[m].untouched).length);
        for(const [j,key] of ['beforeKill','damage','kills','shots','seconds'].entries())
            cells[7+j].innerHTML=pair(m=>fixed(total(m,key)/n)+(key==='seconds'?'s':''));
        if(n===100&&!noBoss){
            const results=modes.map(m=>DungeonCheckpoint.compare(data,m));
            for(const [column,key] of [[2,'clear'],[6,'flawless'],[8,'damage']]){
                cells[column].insertAdjacentHTML('beforeend','<small class="delta">Δ '+results.map(r=>{
                    const v=r[key+'Change'];
                    return (v>0?'+':'')+(key==='damage'?fixed(v):v);
                }).join(' / ')+'</small>');
            }
        }
    }
    const longGap=g=>g.seconds>=5-1e-7;
    let outline='';
    function summarizePace(){
        const clears=groups[active-1].filter(r=>r.ranger.clear&&r.ranger.pacing);
        const n=clears.length;
        $('cohort').textContent='Active Ranger · '+n+' clears';
        const mean=key=>fixed(clears.reduce((sum,r)=>sum+r.ranger.pacing[key],0)/n);
        const long=clears.filter(r=>r.ranger.pacing.longest>=8-1e-7).length;
        $('means').textContent=n?'Mean longest gap '+mean('longest')+'s · Total quiet time '+mean('quiet')+'s per clear · '+long+'/'+n+' with an 8s gap':'Waiting for a clear…';
    }
    function inspectPace(r){
        const {seconds,pacing}=r.ranger;
        if(!pacing)return;
        $('pace').hidden=false;
        const {quiet,gaps}=pacing;
        const worst=gaps.reduce((a,g)=>!a||g.seconds>a.seconds?g:a,null);
        $('sample').textContent='Seed '+String(r.i).padStart(2,'0')+' · '+fixed(quiet)+'s quiet in '+fixed(seconds)+'s';
        $('peak').textContent=worst?'Longest walk '+fixed(worst.seconds)+'s at '+fixed(worst.at)+'s':'No quiet travel';
        $('timeline').setAttribute('aria-label',$('sample').textContent+' · '+$('peak').textContent);
        $('timeline').innerHTML=gaps.map(g=>'<i class="'+(longGap(g)?'long':'')+'" title="'+fixed(g.at)+'s to '+fixed(g.at+g.seconds)+'s · '+fixed(g.seconds)+'s quiet" style="left:'+100*g.at/seconds+'%;width:'+100*g.seconds/seconds+'%"></i>').join('');
        if(!outline){
            const m=CampaignFloor.create(r.seed,r.depth);
            const path=m.grid.contours.map(loop=>'M'+loop.join('L')+'Z').join('');
            outline='<path fill="#284451" stroke="#53707e" stroke-width=".22" fill-rule="evenodd" d="'+path+'"/>'+
                [m.start,m.exit].map(([x,z],j)=>'<circle cx="'+x+'" cy="'+z+'" r="1" fill="'+(j?'white':'#8ee3c9')+'"/>').join('');
        }
        const strokes=gaps.map(g=>'<polyline points="'+g.points.map(([x,z])=>x/3.2+','+z/3.2).join(' ')+'" stroke="'+(longGap(g)?'#f6d499':'#82b9df')+'"><title>'+fixed(g.seconds)+'s at '+fixed(g.at)+'s</title></polyline>').join('');
        $('routeMap').innerHTML='<svg role="img" aria-label="Quiet stretches on the route from green entrance to white exit" viewBox="1 10 62 44">'+outline+'<g fill="none" stroke-linecap="round" stroke-width=".76">'+strokes+'</g></svg>';
    }
    function inspect(r){
        inspectPace(r);
        selection=r.i;
        $('inspect').innerHTML='<b>Seed '+String(r.i).padStart(2,'0')+'</b>'+modes.map(m=>
            '<a class="'+m+'" target="_blank" rel="noopener" href="'+href(r,m)+'">▶ '+story(r,m)+' ↗</a>').join('');
    }
    function result(r){
        const card=$('trials').children[r.i];
        card.innerHTML='<small>'+String(r.i).padStart(2,'0')+'</small>'+modes.map(m=>{
            const kind=outcome(r[m]);
            return '<a aria-label="Trial '+r.i+' · '+story(r,m)+'" class="'+kind+'" target="_blank" rel="noopener" href="'+href(r,m)+'">'+symbols[kind]+'</a>';
        }).join('');
        card.onmouseenter=()=>inspect(r);
        for(const link of card.querySelectorAll('a'))link.onfocus=()=>inspect(r);
        if(r.i===selection)inspect(r);
    }
    function status(text){
        $('status').textContent=text;
        $('pause').textContent=worker?'Pause':'Resume';
        $('pause').disabled=!worker&&groups[active-1].length===100;
        $('runAll').disabled=all||groups.every(g=>g.length===100);
    }
    function stop(){worker?.terminate();worker=null}
    function show(depth){
        stop();
        active=depth;selection=0;outline='';
        $('pace').hidden=true;
        summarizePace();
        const data=groups[depth-1];
        for(const b of $('rows').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.depth===depth));
        $('name').textContent='0'+depth+' · '+MazeWorld.theme(depth).name;
        $('trials').innerHTML=Array.from({length:100},(_,i)=>'<div><small>'+String(i).padStart(2,'0')+'</small> · · </div>').join('');
        $('inspect').textContent='Waiting for the next pair…';
        data.forEach(result);
        if(data.length===100){status('100 pairs · 200 attempts');return}
        const failed=()=>{stop();all=false;status('Trial stopped. Resume to retry.')};
        try{
            const task=worker=new Worker('dungeon-trials-worker.js');
            task.onerror=failed;
            task.onmessage=({data:r})=>{
                if(worker!==task||r.depth!==depth||r.i!==data.length)return;
                data.push(r);
                result(r);
                update(depth);
                summarizePace();
                status(data.length+' / 100 pairs · Running');
                if(data.length===100){
                    stop();
                    const next=groups.findIndex(g=>g.length<100);
                    if(all&&next!==-1)return show(next+1);
                    all=false;status('100 pairs · 200 attempts');
                }
            };
            task.postMessage({depth,start:data.length,...(noBoss?{noBoss:true}:{})});
            status('Running paired trials…');
        }catch{failed()}
    }
    $('rows').onclick=e=>{
        const b=e.target.closest('button');
        if(!b)return;
        all=false;
        if(+b.dataset.depth!==active||!worker)show(+b.dataset.depth);
        else status('Running this floor only…');
    };
    $('pause').onclick=()=>{
        if(!worker)return show(active);
        stop();all=false;status('Paused after '+groups[active-1].length+' pairs');
    };
    $('runAll').onclick=()=>{
        all=true;
        if(!worker)show(groups.findIndex(g=>g.length<100)+1);
        else status('Running all floors…');
    };
    show(1);
})();
