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
    history.replaceState(null,'','?'+new URLSearchParams({build:kit.id,model,rank,accessory:$('accessory').value,focus:$('focus').value,seed}));
    eventCount=-1;hud();
    stage.draw(state,0);
}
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
    stage.draw(state,dt);
    requestAnimationFrame(frame);
}
benchmark();selectKit();requestAnimationFrame(frame);
})();

