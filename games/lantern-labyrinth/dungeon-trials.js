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
    function show(depth,hold=false){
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
        if(hold){status('Saved comparison · Resume for live trials');return}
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
    // Read-only snapshots of the two alternative floor 1 routes. The
    // ordinary floor worker above remains an independent direct-route test.
    function detours() {
        const check=new URLSearchParams(location.search).get('bank')==='check';
        const rows=window.detourResults?.filter(r=>r.noBoss===noBoss).map(r=>check?r.check:r);
        if(!rows?.length){ $('detours').hidden=true;return; }
        const pick=$('detourSeed'),panel=$('detours'),pad=n=>String(n).padStart(2,'0');
        const base=check?100:0;
        for(let n=base;n<base+rows[0].seeds;n++)pick.append(new Option(pad(n),String(n)));
        const variant=(off,second)=>{
            const q=new URLSearchParams();
            if(off)q.set('boss','off');
            if(second)q.set('bank','check');
            return 'dungeon-trials.html'+(q.toString()?'?'+q:'')+'#detours';
        };
        $('toggleDetour').href=variant(!noBoss,check);
        if(noBoss)$('toggleDetour').textContent='Restore guardian ↗';
        $('detourBank').href=variant(noBoss,!check);
        $('detourBank').textContent=check?'Standard seeds 00–99 ↗':'Check seeds 100–199 ↗';
        const url=(r,n)=>'./?opening=1&mission=detour&pilot='+r.policy+'&target='+r.target+'&trial='+n+(noBoss?'&boss=off':'')+'#playtest';
        const spamCount=id=>rows.find(r=>r.target===id && r.policy==='spam').clear;
        $('detourScore').textContent=(check?'Check set · ':'')+'Bow only · '+spamCount('nearest')+'% clear via unguarded · '+spamCount('guarded')+'% via ambush'+(noBoss?' · Guardian off':'');
        const draw=()=>{
            $('detourRows').innerHTML=rows.map(r=>{
                const route=(r.target==='guarded'?'Ambush':'Unguarded')+' · '+title[r.policy];
                const deaths=r.seeds-r.clear-r.timeout;
                const link=(n,note,text,style='')=>n==null?String(text):
                    '<a href="'+url(r,n)+'" class="'+style+'" aria-label="'+note+' '+route+' · Seed '+pad(n)+'">'+text+'</a>';
                return '<tr><th scope="row" class="'+r.policy+'">'+route+'</th>'+
                    '<td>'+link(pick.value,'Watch','▶ '+pad(pick.value))+'</td>'+
                    '<td>'+r.first+'</td><td>'+r.both+'</td>'+
                    '<td>'+(r.clear?link(r.win,r.clear+' clears ·',r.clear+' ↗'):0)+'</td>'+
                    '<td>'+(deaths?link(r.loss,deaths+' deaths ·',deaths+' ↗','miss'):0)+'</td>'+
                    '<td>'+r.timeout+'</td><td>'+r.seconds.toFixed(1)+'s</td></tr>';
            }).join('');
        };
        pick.onchange=draw;
        draw();
        function reveal(){if(location.hash==='#detours')panel.open=true}
        window.addEventListener('hashchange',reveal);
        reveal();
    }
    function sightStudy(){
        const rows=window.sightResults,view=window.DungeonSight;
        if(!rows?.length||!view)return false;
        const panel=$('sight'),pick=$('viewSeed'),pad=n=>String(n).padStart(2,'0');
        panel.hidden=false;
        const first=rows[0].cases;
        $('viewScore').textContent='F1 · '+first.reference.wideMiss+' / 100 targeted outside a wide view · '+
            first.wide.clean+' wide vs '+first.narrow.clean+' portrait untouched';
        for(let i=0;i<100;i++)pick.append(new Option('Seed '+pad(i),String(i)));
        const titles={...view.names};
        for(const key of ['wide','narrow'])titles[key]+=' · '+Math.round(view.half(view.aspects[key])*360/Math.PI)+'°';
        const watch=(d,seed,key)=>'./?opening='+d+'&pilot=ranger&trial='+seed+'&sight='+key+'#playtest';
        function draw(){
            $('viewRows').innerHTML=rows.map(({depth,seed,cases})=>{
                const n=pick.value===''?seed:Number(pick.value);
                return Object.entries(cases).map(([key,r])=>{
                    const title='F'+depth+' · '+titles[key];
                    return '<tr class="'+key+'"><th scope="row">'+title+'</th><td><a href="'+watch(depth,n,key)+
                        '" aria-label="Watch '+title+', seed '+pad(n)+'">▶ '+pad(n)+'</a></td>'+
                        '<td>'+r.clears+'</td><td>'+r.clean+'</td><td>'+r.damage.toFixed(1)+'</td><td>'+r.seconds.toFixed(1)+'s</td>'+
                        '<td>'+r.timeouts+'</td><td>'+(key==='reference'?'—':r.turning.toFixed(1)+'s')+'</td>'+
                        '<td>'+(key==='reference'?'—':r.holding.toFixed(1)+'s')+'</td><td>'+r.peak+'°/s</td>'+
                        '<td>'+r.wideMiss+'</td><td>'+(r.shots/100).toFixed(1)+'</td></tr>';
                }).join('');
            }).join('');
        }
        function reveal(){if(location.hash==='#sight')panel.open=true}
        pick.onchange=draw;draw();reveal();
        window.addEventListener('hashchange',reveal);
        return panel.open;
    }
    detours();
    show(1,sightStudy());
})();
