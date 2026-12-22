(() => {
'use strict';
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const {builds,accessories,focuses,compose,resolve}=RangerBuilds;
const families=DungeonPatterns.families,primaries=DungeonPatterns.primaryModels();
// A shortcut can inspect a specific reserve family without changing the shortlist.
const requested=Number(query.get('model'));
if(Number.isInteger(requested)&&requested>=1&&requested<=families.length&&!primaries.includes(requested))
    primaries.push(requested);
const ranks=['I','II','III','IV','V'];
const name=b=>b.id==='baseline'?'Baseline':b.name;
let model=primaries.includes(+query.get('model'))?+query.get('model'):primaries[0];
let rank=ranks[+query.get('rank')-1]?+query.get('rank'):3;
let kit=builds.find(b=>b.id===query.get('build'))||builds[1];
let previous=kit.id==='baseline'?builds[1]:kit;
let seed=Number(query.get('seed'));
if(!Number.isInteger(seed)||seed<19||seed>118)seed=19;
const form=()=>5*(model-1)+rank-1;
const family=()=>families[model-1];
const loadout=()=>compose(kit.id,$('accessory').value,$('focus').value);
const stage=ArenaStage.create($('stage'));
const cache=new Map();
let worker,rows=[],state,elapsed=0,last=0,hold=0,paused=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
$('pause').textContent=paused?'Play':'Pause';
$('camera').hidden=stage.flat;
$('camera').onchange=()=>stage.setCamera($('camera').value);
$('family').innerHTML=primaries.map(m=>'<option value="'+m+'">'+families[m-1].name+'</option>').join('');
$('family').value=model;
$('family').onchange=()=>{model=+$('family').value;benchmark();select(kit,rank)};
for(const [key,choices] of [['accessory',accessories],['focus',focuses]]){
    const select=$(key);
    select.innerHTML=choices.map(c=>'<option value="'+c.id+'">'+c.name+'</option>').join('');
    select.value=(choices.find(c=>c.id===query.get(key))||choices[0]).id;
    select.onchange=()=>{benchmark();selectKit()};
}
$('forms').innerHTML=ranks.map((r,i)=>'<button data-rank="'+(i+1)+'"><i class="portrait"></i>'+r+'</button>').join('');
$('kits').innerHTML=builds.map(b=>'<button data-kit="'+b.id+'"><img alt="" src="'+
    ArenaStage.heroIcon(b.id).toDataURL()+'"><span><b>'+name(b)+'</b><small>'+b.gear+' · '+b.skill+'</small></span></button>').join('');
$('columns').innerHTML='<tr><th>Loadout</th>'+ranks.map(r=>'<th>'+r+'</th>').join('')+'</tr>';
$('matrix').innerHTML=builds.map(b=>'<tr><th>'+name(b)+'</th>'+ranks.map((r,i)=>
    '<td><button data-kit="'+b.id+'" data-rank="'+(i+1)+'" disabled>…</button></td>').join('')+'</tr>').join('');
for(const b of document.querySelectorAll('[data-kit],[data-rank]')){
    b.onclick=()=>{
        const next=builds.find(k=>k.id===b.dataset.kit)||kit;
        const tier=Number(b.dataset.rank)||rank;
        select(next,tier,b.closest('#matrix')?rows[tier-1]?.find(r=>r.build===next.id)?.seed:seed);
    };
}
$('swap').onclick=()=>select(kit.id==='baseline'?previous:builds[0],rank);
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Play':'Pause'};
$('restart').onclick=()=>start(seed);
$('next').onclick=()=>start(seed===118?19:seed+1);
function select(next,tier,replay=seed){
    if(next.id!=='baseline')previous=next;
    kit=next;rank=tier;
    selectKit(replay);
}
function selectKit(replay=seed){
    const f=family();
    $('opponent').textContent=f.names[rank-1]+' · '+ranks[rank-1];
    $('studio').href='studio.html?model='+model+'&rank='+rank;
    $('kit').textContent=name(kit);
    $('gear').textContent=kit.gear+' · '+kit.skill;
    $('description').textContent=kit.description;
    const base=kit.id==='baseline';
    $('swap').textContent=base?'Return to '+previous.name:'Compare baseline · same seed';
    $('accessory').disabled=$('focus').disabled=base;
    const a=accessories[$('accessory').selectedIndex],focus=focuses[$('focus').selectedIndex];
    $('mods').textContent=base?'Baseline stays fixed. Choose another kit to edit its modifiers.':
        a.description+' '+focus.description;
    $('accessory').title=a.description;$('focus').title=focus.description;
    for(const b of $('forms').children){
        const i=Number(b.dataset.rank)-1,id=5*(model-1)+i;
        b.title=f.names[i];b.setAttribute('aria-label',f.names[i]+' · '+ranks[i]);
        b.setAttribute('aria-pressed',String(rank===i+1));
        b.firstChild.style.backgroundPosition=100*(id%16)/15+'% '+100*Math.floor(id/16)/11+'%';
    }
    for(const b of $('kits').children)b.setAttribute('aria-pressed',String(b.dataset.kit===kit.id));
    render();start(replay);
}
function render(){
    for(const [idx,b] of builds.entries()){
        const tr=$('matrix').rows[idx];
        tr.cells[0].classList.toggle('selected',b===kit);
        for(let i=0;i<5;i++){
            const button=tr.cells[i+1].firstChild;
            const result=rows[i]?.find(r=>r.build===b.id);
            button.disabled=!result;
            button.textContent=result?result.wins+'%':'…';
            button.className=result?'c'+Math.round(result.wins/25):'';
            button.title=name(b)+' vs '+family().names[i]+(result?' · '+result.wins+' wins · Watch seed '+result.seed:'');
            button.setAttribute('aria-label',button.title);
            button.setAttribute('aria-pressed',String(b===kit&&rank===i+1));
        }
    }
    for(const [i,col] of Array.from($('columns').rows[0].cells).entries())col.classList.toggle('selected',i===rank);
    const data=rows[rank-1];
    const cur=data?.find(r=>r.build===kit.id),base=data?.find(r=>r.build==='baseline');
    const delta=cur?cur.wins-base.wins:0;
    const build=resolve(loadout());
    $('score').innerHTML='<div><b>'+(cur?cur.wins+'%':'…')+'</b><small>Ranger wins</small></div>'+
        '<div><b class="'+(delta<0?'bad':'')+'">'+(cur?(delta>0?'+':'')+delta+' pp':'…')+'</b><small>vs baseline</small></div>';
    const lines=[['Health',build.hp??100,100],['Speed',build.speed??5,5],
        ['Knockouts',cur?.knockouts,base?.knockouts],['Decisions won',cur&&cur.wins-cur.knockouts,base&&base.wins-base.knockouts],
        ['Avg damage',cur?.damage.toFixed(1),base?.damage.toFixed(1)],['Avg duration',cur&&cur.seconds.toFixed(1)+'s',base&&base.seconds.toFixed(1)+'s']];
    $('comparison').innerHTML='<table><thead><tr><th>Per 100 trials</th><th>'+name(kit)+'</th><th>Baseline</th></tr></thead><tbody>'+
        lines.map(([key,a,b])=>'<tr><th>'+key+'</th><td>'+(a??'…')+'</td><td>'+(b??'…')+'</td></tr>').join('')+'</tbody></table>';
}
function benchmark(){
    worker?.terminate();worker=null;
    const accessory=$('accessory').value,focus=$('focus').value;
    const key=[model,accessory,focus].join('/');
    rows=cache.get(key)||[];
    const complete=()=>{$('status').textContent='3,000 duels · 100 per score'};
    if(cache.has(key)){complete();return}
    $('status').textContent='Preparing trials…';
    function fail(){worker?.terminate();worker=null;$('status').textContent='Trials unavailable · Reload to retry'}
    try{
        const task=worker=new Worker('matchups-worker.js');
        task.onerror=()=>{if(task===worker)fail()};
        task.onmessage=({data})=>{
            if(task!==worker)return;
            if(data.type!=='row')return fail();
            rows[data.id%5]=data.results;
            $('status').textContent=data.done+' / '+data.total+' ranks tested';
            if(data.done===data.total){task.terminate();cache.set(key,rows);complete()}
            render();
        };
        task.postMessage({models:[model],accessory,focus});
    }catch{fail()}
}
function start(s){
    seed=s;elapsed=hold=0;
    state=ArenaSim.create([ArenaSim.heroId,form()],seed,true,1,loadout());
    $('hero').textContent=name(kit);
    $('monster').textContent=family().names[rank-1];
    $('next').textContent='Seed '+seed+' →';
    $('next').title='Next seed';$('seed').textContent='Seed '+seed;
    $('jump').href='jumps.html?'+new URLSearchParams({model,rank,build:kit.id,accessory:$('accessory').value,focus:$('focus').value,seed});
    $('arena').href='arena.html?'+new URLSearchParams({matchup:form(),build:loadout(),seed});
    const url=new URLSearchParams({build:kit.id,model,rank,accessory:$('accessory').value,focus:$('focus').value,seed});
    if(location.hash==='#anatomy'&&$('aimRank').value)url.set('aimRank',$('aimRank').value);
    history.replaceState(null,'','?'+url+location.hash);
    eventCount=-1;hud();
    if(inView())stage.draw(state,0);
}
const inView=LabView.watch($('stage'),dt=>stage.draw(state,dt));
let eventCount=-1;
function hud(){
    $('clock').textContent=state.time.toFixed(1)+'s';
    state.fighters.forEach((f,i)=>{
        $('hp'+i).textContent=f.hp;
        const meter=$('life'+i);meter.max=f.maxHp;meter.value=f.hp;
    });
    if(eventCount===state.events.length)return;
    eventCount=state.events.length;
    const entries=state.events.slice(-9);
    $('caption').textContent=entries.at(-1)?.text||'Ready';
    $('log').replaceChildren(...entries.reverse().map(e=>{
        const el=document.createElement('div'),t=document.createElement('time');
        t.textContent=e.time.toFixed(1)+'s';el.className=e.source===0?'hero':'rival';
        el.append(t,e.text);el.title=e.text;return el;
    }));
}
function frame(now){
    const dt=Math.min(.1,(now-last)/1000);last=now;
    if(!paused&&!document.hidden){
        if(state.winner!==null){
            hold+=dt;
            if(hold>=2.5)start(seed);
        }else{
            elapsed+=dt*Number($('speed').value);
            while(elapsed>=ArenaSim.dt&&state.winner===null){
                ArenaSim.step(state);elapsed-=ArenaSim.dt;
            }
            hud();
        }
    }
    if(inView())stage.draw(state,dt);
    requestAnimationFrame(frame);
}
// This independent baseline check runs once on demand, never on a replay or
// specialist change. Keep the 3,000-duel matrix and the stage untouched.
function fieldCheck(){
    const panel=$('field-check'),status=$('fieldStatus'),results=$('fieldResults');
    const prompt=status.textContent;
    const selector=$('aimRank'),samples=new Map();
    selector.innerHTML=ranks.map((r,i)=>'<option value="'+(i+1)+'">'+r+'</option>').join('');
    const requested=query.get('aimRank')||query.get('rank');
    selector.value=/^[1-5]$/.test(requested)?requested:'1';
    let task,aim=false;
    function timeline(side){
        let hp=side.hp;
        const labels={arrow:'draw arrow',volley:'draw volley',release:'loose arrow',slash:'sweep',nova:'pulse'};
        return '<ol>'+side.log.map(e=>{
            if(e.amount&&!e.other)hp=Math.max(0,hp-e.amount);
            const what=labels[e.action]||e.action;
            const suffix=e.other?' · '+e.other:e.amount?' · '+hp+' HP':'';
            return '<li class="'+(e.other?'other':e.amount?'impact':'')+'"><time>'+e.time.toFixed(2)+'s</time> '+what+suffix+'</li>';
        }).join('')+'</ol>';
    }
    const watchLink=arena=>'arena.html?'+new URLSearchParams({matchup:arena.matchup,seed:arena.seed,build:'baseline'});
    const portrait=id=>'<i aria-hidden="true" class="portrait" style="background-position:'+
        100*(id%16)/15+'% '+100*Math.floor(id/16)/11+'%"></i>';
    function targetTable(target){
        const {model,rank,count,arenaHP,floorHP,matchup}=target;
        const title=families[model-1].name+' '+ranks[rank-1];
        function row(key,label,href,sample){
            const r=target[key];
            const damage=!r.hits?'—':r.min===r.max?r.min:r.min+'–'+r.max;
            const time=r.hits?r.median.toFixed(2)+'s':'—';
            const missed=r.hits===count?'':'<small>'+r.hits+(r.hits===1?' hit':' hits')+'</small>';
            const cell=(n,original)=>'<td'+(original?' class="observed"':'')+'>'+n+'/'+count+'</td>';
            return '<tr><th scope="row"><a href="'+href+'" aria-label="Watch '+title+' · '+sample+'">'+label+' ↗</a></th>'+
                '<td>'+damage+missed+'</td><td>'+time+'</td>'+cell(r.atArena,key==='arena')+cell(r.atFloor,key==='floor')+'</tr>';
        }
        return '<table><caption>'+portrait(matchup)+
            title+' <small>'+count+(count===1?' pair':' pairs')+'</small></caption>'+
            '<thead><tr><th scope="col">Hit from</th><th scope="col">Damage</th><th scope="col">Median</th>'+
            '<th scope="col">Arena <b>'+arenaHP+' HP</b></th><th scope="col">F1 <b>'+floorHP+' HP</b></th></tr></thead><tbody>'+
            row('arena','Arena',watchLink(target),'Arena seed '+target.seed)+
            row('floor','F1','./?'+target.params+'&pilot=ranger#playtest','F1 trial '+target.trial)+'</tbody></table>';
    }
    function example({arena,floor}){
        const foe=floor.name+' '+ranks[floor.rank-1];
        const watch=watchLink(arena);
        const room='./?'+floor.params;
        const trial=String(floor.trial).padStart(2,'0');
        return '<article><h3>'+foe+(floor.switched?' · Target switch':' · Opening pair')+'</h3>'+
            '<div><b>Arena seed '+arena.seed+' · '+arena.hp+' HP</b><a href="'+watch+'" aria-label="Watch '+foe+' duel">Watch duel ↗</a>'+
            timeline(arena)+'</div><div><b>F1 trial '+trial+' · '+floor.hp+' HP</b>'+
            '<a href="'+room+'&pilot=ranger#playtest" aria-label="Watch F1 trial '+trial+'">Watch pilot ↗</a>'+
            '<a href="'+room+'#playtest" aria-label="Play F1 trial '+trial+'">Play ↗</a>'+timeline(floor)+'</div></article>';
    }
    function poseRow({row,params,trials}){
        const {model,rank,name,face,chest,arena}=row,id=(model-1)*5+rank-1;
        const family=families[model-1].name,title=family+' '+ranks[rank-1];
        const inspect='tells.html?family='+model+'&rank='+rank+'&watch='+model+'&aim=1';
        const play='./?warehouse&model='+model+'&rank='+rank+'&'+params;
        const seed=arena.contrast??19,watch=watchLink({matchup:id,seed});
        const mean=(damage,n)=>n?Number((damage/n).toFixed(1)):'—';
        const count=(n,label)=>'<td data-label="'+label+'">'+n+'</td>';
        const aimCells=(s,hit,label)=>{
            const misses=trials-s.hits;
            return '<td class="aimZone" data-label="'+label+'" title="'+(s.hits-hit)+' hit the other zone · '+misses+
                ' missed"><span>'+s.aligned+' → </span><b class="'+(hit<trials?'drift':'')+'">'+hit+'</b></td>'+
                count(mean(s.damage,s.hits),'Dmg')+count(s.fatal,'KO');
        };
        return '<tr><th scope="row"><a href="'+inspect+'" title="See '+title+' hitboxes">'+portrait(id)+'<span>'+name+
            ' ↗'+(family!==name?'<small>'+family+'</small>':'')+
            '</span></a></th><td><a href="'+play+'" aria-label="Practise against '+title+' · '+face.hp+' HP">'+face.hp+' HP ↗</a></td>'+
            aimCells(face,face.critical,'Eyes')+aimCells(chest,chest.hits-chest.critical,'Chest')+
            '<td class="aimZone arenaHealth" data-label="Arena · Moving">'+arena.hp+' HP</td>'+
            '<td data-label="Open"><a href="'+watch+'" title="Open · Seed '+seed+'" aria-label="Watch '+title+
            ' in the open · Seed '+seed+' · '+arena.hits+' opening casts hit, '+arena.landed+' landed by 20 seconds">'+
            arena.hits+' → '+arena.landed+' ↗</a></td>'+
            '<td data-label="Rim"><a href="'+watch+'&start=rim" title="Rim · Seed '+seed+'" aria-label="Watch '+title+
            ' at the rim · Seed '+seed+' · '+arena.rim+' opening casts hit">'+arena.rim+' ↗</a></td>'+
            count(mean(arena.damage,arena.landed),'Dmg')+'</tr>';
    }
    function stop(){task?.terminate();task=null}
    function fail(){stop();status.textContent='Check unavailable · Close and reopen to retry'}
    function reveal(){
        // The collapsed panel may have started at the very foot of the
        // viewport. Leave it alone if the reader has already moved on.
        const top=panel.getBoundingClientRect().top;
        if(top>0&&top<innerHeight)panel.scrollIntoView({block:'nearest'});
    }
    function compute(options,receive){
        try{
            const current=task=new Worker('ranger-field-worker.js');
            current.onerror=current.onmessageerror=()=>{if(current===task)fail()};
            current.onmessage=({data})=>{
                if(current!==task)return;
                if(data.error)return fail();
                receive(data);
            };
            current.postMessage(options);
        }catch{fail()}
    }
    function anatomy(){
        const rank=+selector.value,rows=[],table=$('aimTable'),body=$('aimRows'),note=$('aimFindings');
        body.replaceChildren();
        table.hidden=true;
        note.textContent='';
        status.textContent='Posing the first creature…';
        function receive(data){
            const {done,forms,trials,row}=data;
            if(row?.rank!==rank||done!==rows.length+1)return fail();
            rows.push(data);
            body.insertAdjacentHTML('beforeend',poseRow(data));
            table.hidden=false;
            status.textContent=done+' / '+forms+' forms · '+trials+' trials per condition';
            if(done<forms)return;
            stop();
            samples.set(rank,rows);
            const total=trials*forms;
            const sum=(side,key)=>rows.reduce((n,{row:r})=>n+r[side][key],0);
            const steps=sum('arena','steps');
            note.innerHTML='<b>'+sum('face','critical')+'/'+total+'</b> eye shots went critical · <b>'+
                sum('chest','critical')+'</b> chest shots struck a face · <b>'+
                (2*total-sum('face','hits')-sum('chest','hits'))+'</b> missed entirely · <b>'+
                sum('arena','hits')+'/'+total+'</b> first casts landed in the open, <b>'+
                sum('arena','rim')+'/'+total+'</b> at the rim'+
                (steps?' · <b>'+steps+'</b> opening sidesteps in the open':'');
            reveal();
        }
        if(samples.has(rank))samples.get(rank).forEach(receive);
        else compute({type:'anatomy',rank},receive);
    }
    function run(){
        if(task)return;
        if(aim)return anatomy();
        if(results.childElementCount){status.textContent=results.dataset.summary;return}
        status.textContent='Matching first encounters…';
        compute({},data=>{
                const {done,pairs,arenaKills,floorKills,switches,examples,targets,arenaAtFloor,floorAtArena,shots}=data;
                if(done<pairs){status.textContent=done+' / '+pairs+' openings matched';return}
                if(!targets?.length||!examples?.length)return fail();
                stop();
                const {arena,floor}=examples[0];
                status.textContent=results.dataset.summary=pairs+' pairs · Arena seeds 19–118 · Floor trials 00–99';
                results.innerHTML='<div class="findings"><strong>Initial target fell on first hit</strong>'+
                    '<b>Arena '+arenaKills+'/'+pairs+'</b><b>F1 '+floorKills+'/'+pairs+'</b>'+
                    '<span>Pilot changed targets in '+switches+'/'+pairs+'</span></div>'+
                    '<p class="openShot"><strong>First attempt</strong> · Arena '+shots.landed+'/'+shots.casts+
                    ' casts landed · F1 '+shots.hits+'/'+shots.releases+' arrows hit the initial target ('+shots.heads+
                    ' critical) · Spectator sight on target at release '+shots.seen+'/'+shots.releases+'</p>'+
                    '<p class="swapHP"><strong>Swap only enemy HP.</strong> Arena hits would defeat <b>'+arenaAtFloor+'/'+pairs+
                    '</b> at F1 health. F1 hits would defeat <b>'+floorAtArena+'/'+pairs+'</b> at arena health.</p>'+
                    '<div class="targetHP">'+targets.map(targetTable).join('')+'</div>'+
                    '<p>Highlighted counts use the original HP. Times are medians from spawn to the first hit on that enemy. '+
                    'Row links replay the first sample in each group.</p>'+
                    '<p>Arena Ranger · '+arena.health+' HP, '+arena.speed+' speed. Lane strikes roll for damage. '+
                    'F1 Ranger · '+floor.health+' HP, '+floor.speed+' speed. Arrows start at '+floor.power+' damage and headshots double it.</p>'+
                    examples.map(example).join('')+
                    '<small>Each clock starts at spawn. HP tracks the initial enemy. Gold marks attacks on another target. Each log ends at defeat or 20 seconds.</small>';
                reveal();
        });
    }
    function view(next){
        stop();
        aim=next;
        $('fieldOpenings').setAttribute('aria-pressed',String(!aim));
        $('fieldAim').setAttribute('aria-pressed',String(aim));
        $('openings').hidden=aim;
        $('anatomy').hidden=$('aimSelector').hidden=!aim;
        const url=new URL(location.href);
        url.hash=aim?'anatomy':'field-check';
        if(aim)url.searchParams.set('aimRank',selector.value);
        else url.searchParams.delete('aimRank');
        history.replaceState(null,'',url);
        if(panel.open)run();
    }
    $('fieldOpenings').onclick=()=>{if(aim)view(false)};
    $('fieldAim').onclick=()=>{if(!aim)view(true)};
    selector.onchange=()=>view(true);
    panel.ontoggle=()=>{
        if(panel.open)return run();
        stop();
        status.textContent=prompt;
        if(['#field-check','#anatomy'].includes(location.hash)){
            const url=new URL(location.href);
            url.hash='';
            url.searchParams.delete('aimRank');
            history.replaceState(null,'',url);
        }
    };
    function followLink(){
        if(['#field-check','#anatomy'].includes(location.hash)){
            view(location.hash==='#anatomy');
            panel.open=true;panel.scrollIntoView();
        }
    }
    window.addEventListener('hashchange',followLink);
    followLink();
}
benchmark();selectKit();fieldCheck();requestAnimationFrame(frame);
})();

