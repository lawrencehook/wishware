(() => {
'use strict';
const $=id=>document.getElementById(id);
const families=DungeonPatterns.families;
const primary=DungeonPatterns.primaryModels();
const stages=['I','II','III','IV','V'];
const clips={
    forward:['Walk forward',.93,{forward:1,side:0,turn:0}],
    backward:['Walk backward',.93,{forward:-1,side:0,turn:0}],
    'strafe-left':['Strafe left',.93,{forward:0,side:-1,turn:0}],
    'strafe-right':['Strafe right',.93,{forward:0,side:1,turn:0}],
    'turn-left':['Turn left',4.4,{forward:0,side:0,turn:-1}],
    'turn-right':['Turn right',4.4,{forward:0,side:0,turn:1}],
    evade:['Dodge',1.35],idle:['At rest',4],breathe:['Breathing',2.4],hop:['Spring',1.35],croak:['Throat call',1.75],
    tongue:['Tongue lash',1.18],hit:['Recoil',.74],knockout:['Knockout',2.1]
};
const stories=[
    'The tail curls before a bubble breaks the surface. Watch the marked pool underfoot.',
    'Coral gills flutter as the hind legs take over. A quick bound carries the froglet out of danger.',
    'A patient ambusher. Its throat swells, the tongue snaps forward, then the reeds sweep both flanks.',
    'The horned singer guards the bank. It shields an ally, flicks a low barb and pulls a rival into reach.',
    'A royal bloom rises above the water. The outer wave closes escape routes before the lotus bursts.'
];
const ids=families.map(f=>f.model);
$('family').innerHTML=[...primary,...ids.filter(id=>!primary.includes(id))].map(id=>'<option value="'+id+'">'+families[id-1].name+(primary.includes(id)?' ★':'')+'</option>').join('');
const query=new URLSearchParams(location.search);
let model=ids.includes(+query.get('model'))?+query.get('model'):6;
let rank=[1,2,3,4,5].includes(+query.get('rank'))?+query.get('rank'):3;
let tab='motion',action='idle',time=0,elapsed=0,paused=false,spin=false,last=0,previous=-1;
let muted=true,audio,pond,stage,stats,match,ai='cooperative',debt=0,logIndex=0,enemy=152,team=false,worker;
const family=()=>families[model-1],id=()=>(model-1)*5+rank-1;
try{pond=Pond.create($('portrait'))}catch(error){console.error(error);$('tip').textContent='WebGL unavailable. Using the portrait sheet.'}
function sound(cue){
    if(!muted&&model===6)audio?.play(cue,rank,.74);
}
function soundInfo(){
    $('sound').textContent=muted?'Sound off':'Sound on';
    $('sound').setAttribute('aria-pressed',!muted);
    $('soundInfo').textContent=audio?.status==='unavailable'?'Recording unavailable. Choose another cue to retry.':muted?'Choose a cue to enable sound.':'Field recordings on · Cue pitch varies by life stage.';
}
async function unlock(){
    if(!window.FrogAudio){$('soundInfo').textContent='The sound library is unavailable.';return}
    audio??=FrogAudio.create();
    muted=false;soundInfo();
    await audio.unlock();soundInfo();
}
$('sound').onclick=async()=>{
    if(muted){await unlock();sound('croak')}
    else{muted=true;audio?.stop();soundInfo()}
};
$('sounds').innerHTML=['croak','short A','phrase B','choir','hop','splash','tongue','hit','knockout','ambient'].map(k=>'<button data-cue="'+k+'">▶ '+k+'</button>').join('')+'<button id="quiet">Stop</button>';
$('sounds').onclick=async e=>{
    if(e.target.id==='quiet')return audio?.stop();
    if(e.target.dataset.cue){await unlock();audio?.stop();sound(e.target.dataset.cue)}
};
function pause(flag){paused=flag;$('pause').textContent=paused?'Play':'Pause'}
let demo=null,abilityList=[],tour=false;
function tourMode(on){
    tour=on;
    $('tour').setAttribute('aria-pressed',on);
    $('tour').textContent=on?'Stop tour':'▶ Play all';
}
function nextClip(first=false){
    const buttons=[...$('motion').querySelectorAll('[data-ability],[data-clip]')];
    let i=first?0:1+buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    if(i===buttons.length){
        if(!$('loop').checked){tourMode(false);pause(true);return}
        i=0;
    }
    const {clip:key,ability}=buttons[i].dataset;
    if(key)clip(key);else chooseAbility(+ability);
}
$('tour').onclick=()=>{
    tourMode(!tour);
    if(tour)nextClip(true);else pause(true);
};
function clipDuration(){return demo?demo.castSeconds+.95:clips[action][1]}
function viewBattle(flag){
    $('viewport').classList.toggle('fighting',flag);
    $('portrait').hidden=$('views').hidden=flag;
    $('battle').hidden=!flag;
    if(flag)stage??=ArenaStage.create($('battle'));
}
function chooseAbility(index){
    audio?.stop();
    demo=ArenaSim.demonstration(id(),index);
    demo.index=index;
    elapsed=0;previous=-1;pause(false);
    viewBattle(true);
    const move=abilityList[index];
    $('clip').textContent=move.name;
    $('badge').textContent=family().names[rank-1]+' · '+move.name;
    $('tip').textContent=move.shape+' · '+demo.castSeconds.toFixed(2)+'s windup';
    for(const b of $('motion').querySelectorAll('[data-clip],[data-ability]'))
        b.setAttribute('aria-pressed',Number(b.dataset.ability)===index);
}
function showAbility(dt){
    const tick=Math.floor(elapsed/ArenaSim.dt+1e-6);
    if(tick<demo.tick)Object.assign(demo,ArenaSim.demonstration(id(),demo.index));
    while(demo.tick<tick)ArenaSim.step(demo);
    const move=abilityList[demo.index],f=demo.fighters[0];
    if(previous<0&&!paused)sound(move.word==='choir'?'choir':move.word==='tongue'?'tongue':move.low?'splash':'croak');
    $('tip').textContent=f.tell?move.shape+' · '+(move.low?'Low · ':'')+f.tell.remaining.toFixed(2)+'s to impact':
        demo.events.filter(e=>e.kind!=='cast').map(e=>e.text).join(' · ')||'Recovery';
    stage.draw(demo,dt);
}
function clipName(k){
    if(model!==6&&family().movement==='Aerial')return clips[k][0].replace('Walk','Fly');
    return model===6&&rank===1?clips[k][0].replace('Walk','Swim'):clips[k][0];
}
function clip(k){
    if(demo)audio?.stop();
    demo=null;
    viewBattle(false);
    $('tip').textContent=pond?'Drag to turn · Scroll to zoom':'WebGL unavailable · static portrait';
    $('badge').textContent=model===6?'Bellwick • Reedwater Fen':family().name+' • Model study';
    for(const b of $('abilities').children)b.setAttribute('aria-pressed',false);
    action=k;elapsed=0;previous=-1;pause(false);
    for(const b of $('motion').querySelectorAll('[data-clip]'))b.setAttribute('aria-pressed',b.dataset.clip===action);
    $('clip').textContent=clipName(k);
    const pivot=!!clips[k][2]?.turn;
    $('spin').hidden=pivot;
    if(pivot)$('spin').setAttribute('aria-pressed',spin=false);
}
$('pause').onclick=()=>{if(paused&&elapsed>=clipDuration())elapsed=0;pause(!paused)};
$('step').onclick=()=>{pause(true);elapsed=(elapsed+1/30)%clipDuration();previous=elapsed;time=elapsed};
$('scrub').oninput=()=>{pause(true);elapsed=+$('scrub').value*clipDuration()/1000;previous=elapsed;time=elapsed};
$('detail').onclick=()=>pond?.closeUp();
$('reset').onclick=()=>pond?.reset();
$('spin').onclick=()=>{$('spin').setAttribute('aria-pressed',spin=!spin)};
function pick(){
    audio?.stop();worker?.terminate();
    $('family').value=model;
    const f=family();
    $('title').innerHTML='<small>Stage '+stages[rank-1]+' &nbsp; / &nbsp; '+f.type+'</small><h2>'+f.names[rank-1]+'</h2><p>'+(model===6?stories[rank-1]:DungeonPatterns.describe(model,rank))+'</p>';
    $('evolutions').innerHTML=f.names.map((name,i)=>{
        const n=(model-1)*5+i;
        return '<button aria-pressed="'+(rank===i+1)+'"><small>'+stages[i]+'</small><i class="portrait" style="background-position:'+(n%16)*100/15+'% '+Math.floor(n/16)*100/11+'%"></i>'+name+'</button>';
    }).join('');
    Array.from($('evolutions').children).forEach((btn,i)=>btn.onclick=()=>{rank=i+1;pick()});
    const prior=demo&&abilityList[demo.index];
    abilityList=ArenaSim.abilities(id());
    $('abilityHeading').textContent=family().technique+' · Abilities';
    $('abilities').innerHTML=abilityList.map(m=>'<button data-ability="'+m.index+'">'+(m.index+1)+' · '+m.name+'</button>').join('');
    $('abilities').onclick=e=>{if(e.target.dataset.ability!==undefined){tourMode(false);chooseAbility(+e.target.dataset.ability)}};
    const canMove=model===6||f.style!=='root';
    const available=k=>model===6?k!=='evade':['idle','hit','knockout','turn-left','turn-right'].includes(k)||canMove&&(k==='evade'||clips[k][2]);
    $('gaits').hidden=false;
    for(const group of ['gaits','actions']){
        $(group).innerHTML=Object.keys(clips).filter(k=>available(k)&&!!clips[k][2]===(group==='gaits'))
            .map(k=>'<button data-clip="'+k+'">'+clipName(k)+'</button>').join('');
        $(group).onclick=e=>{if(e.target.dataset.clip){tourMode(false);clip(e.target.dataset.clip)}};
    }
    $('sound').hidden=$('acoustics').hidden=model!==6;
    $('badge').textContent=model===6?'Bellwick • Reedwater Fen':f.name+' • Model study';
    pond?.select(model,rank);
    if(query.has("detail"))pond?.closeUp();
    if(!pond){
        const canvas=$('portrait'),c=canvas.getContext('2d'),sheet=new Image(),n=id();
        canvas.width=canvas.height=400;canvas.style.objectFit='contain';
        sheet.onload=()=>c.drawImage(sheet,n%16*128,Math.floor(n/16)*128,128,128,0,0,400,400);sheet.src='assets/warehouse.png';
    }
    clip(model===6?action:'idle');
    switchTab(tab);
    if(prior&&tab==='motion')chooseAbility(Math.max(0,abilityList.findIndex(m=>m.word===prior.word)));
}
$('family').onchange=()=>{model=+$('family').value;rank=3;pick()};
function switchTab(next){
    tab=next;
    if(tab!=='motion')tourMode(false);
    for(const b of $('tabs').children){
        b.setAttribute('aria-pressed',b.dataset.tab===tab);
        $(b.dataset.tab).hidden=b.dataset.tab!==tab;
    }
    const fighting=tab==='combat';
    if(tab!=='motion'&&demo)clip('idle');
    viewBattle(fighting||!!demo);
    if(fighting)setupBattle();
    else if(demo)return;
    else{
        $('tip').textContent=pond?'Drag to turn · Scroll to zoom':'WebGL unavailable · static portrait';
        $('badge').textContent=model===6?'Bellwick • Reedwater Fen':family().name+' • Model study';
        if(tab==='study')notes();
    }
}
for(const b of $('tabs').children)b.onclick=()=>switchTab(b.dataset.tab);
function notes(){
    const selected=ArenaSim.create([id(),enemy],19).fighters[0];
    $('study').innerHTML='<h3>'+selected.archetype+' · '+family().technique+'</h3><p>'+selected.maxHp+' HP · '+family().movement+' · Family debut on floor '+family().floor+'</p>'+
        (model===6?'<h3>The singing bank</h3><p>At dusk the frogs take turns calling from floating leaves. Small ripples warn the colony of intruders. Adults keep close to the lily bed and shelter nearby allies.</p>'+
        '<h3>How to respond</h3>'+ArenaSim.frogMoves(rank).map(m=>'<p><b>'+m.name+'</b> · '+m.counter+'</p>').join(''):'')+
        '<h3>Render cost</h3><p id="cost"></p><a href="arena.html?trial='+model+'" target="_blank">Watch the five stages compete ↗</a>';
}
function loop(now){
    const dt=Math.min(.1,(now-last)/1000);last=now;
    if(!document.hidden){
        if(tab==='combat')battleFrame(dt);
        else{
            const duration=clipDuration();
            if(!paused){
                elapsed+=dt*Number($('speed').value);
                if(elapsed>=duration){
                    if(tour){nextClip();requestAnimationFrame(loop);return}
                    if($('loop').checked){elapsed%=duration;previous=-1}
                    else{elapsed=duration;pause(true)}
                }
            }
            const phase=elapsed/duration;
            if(!demo&&!paused){
                const trigger=duration*({croak:.2,tongue:.24,hop:.17,hit:.03,knockout:.05}[action]??2);
                if(previous<trigger&&elapsed>=trigger)sound(action);
                if(action==='hop'&&previous<duration*.77&&phase>=.77)sound('splash');
            }
            if(!paused)time+=dt*Number($('speed').value);
            if(demo)showAbility(dt);
            else stats=pond?.draw(time,action,phase,spin,dt,clips[action][2]);
            previous=elapsed;
            $('scrub').value=phase*1000;
            $('time').textContent=elapsed.toFixed(2)+' / '+duration.toFixed(2)+' s';
            if(tab==='study'&&stats)$('cost').textContent=stats.triangles.toLocaleString()+' triangles · '+stats.calls+' draws in the full study scene';
        }
    }
    requestAnimationFrame(loop);
}

let battlePause=false,cycle=0;
function restart(){
    const line=team?[id(),52,87,enemy,152,57]:[id(),enemy];
    match=ArenaSim.create(line,19,true,team?3:0);
    if(model===6)ArenaSim.setFrogAI(match,0,ai);
    debt=logIndex=cycle=0;battlePause=false;
    $('freeze').textContent='Pause';
}
function setupBattle(){
    stage??=ArenaStage.create($('battle'));
    $('combat').innerHTML='<div class="row"><button id="again">Restart</button><button id="freeze">Pause</button><button id="nextFrame">+1 frame</button></div>'+
        '<label>Opponent <select id="enemy">'+ids.flatMap(n=>families[n-1].names.map((v,i)=>'<option value="'+((n-1)*5+i)+'">'+v+'</option>')).join('')+'</select></label>'+
        '<label><input type="checkbox" id="team"> 3v3 support trial</label>'+
        (model===6?'<label>Decision-making <select id="ai">'+['basic','tactical','predictive','cooperative','manual'].map(s=>'<option>'+s+'</option>').join('')+'</select></label>':'')+
        '<p id="live"></p><div id="moves"></div><p id="counter"></p>'+
        (model===6?'<button id="benchAI">Compare four AI styles</button><div id="results"></div>':'');
    $('enemy').value=enemy;$('team').checked=team;
    $('enemy').onchange=()=>{enemy=+$('enemy').value;restart()};
    $('team').onchange=()=>{team=$('team').checked;restart()};
    $('again').onclick=restart;
    function freeze(flag){battlePause=flag;$('freeze').textContent=flag?'Resume':'Pause'}
    $('freeze').onclick=()=>freeze(!battlePause);
    $('nextFrame').onclick=()=>{freeze(true);ArenaSim.step(match)};
    if(model===6){
        $('ai').value=ai;
        $('ai').onchange=()=>{ai=$('ai').value;restart()};
        $('moves').innerHTML=ArenaSim.frogMoves(rank).map(m=>'<button data-move="'+m.word+'">'+m.name+'<small>'+m.description+'</small></button>').join('');
        $('counter').textContent='Choose a move to cast it manually. The other fighters keep their own AI.';
        for(const b of $('moves').children)b.onclick=()=>{
            const word=b.dataset.move;
            if(ai!=='manual'||match.winner!==null||!match.fighters[0].hp){ai=$('ai').value='manual';restart()}
            const ok=ArenaSim.frogCast(match,0,word);
            $('counter').textContent=ok?'Counter · '+ArenaSim.frogMoves(rank).find(m=>m.word===word).counter:'Finish the current action first.';
            freeze(false);
        };
        $('benchAI').onclick=()=>{
            worker?.terminate();
            worker=new Worker('studio-trials.js');
            const target=$('results');
            target.textContent='Running matched fights…';
            worker.onmessage=({data})=>{
                target.innerHTML='<table><tr><th>Style</th><th>Duels</th><th>3v3</th></tr>'+data.map(r=>'<tr><td>'+r.mode+'</td><td>'+r.duels+'/100</td><td>'+r.groups+'/100</td></tr>').join('')+'</table><p>Same opponents, starting positions and seeds. Only the selected frog’s decisions change.</p>';
                worker.terminate();
            };
            worker.onerror=()=>target.textContent='Could not run the trials.';
            worker.postMessage(id());
        };
    }
    restart();
}
function battleFrame(dt){
    if(!battlePause){
        debt+=dt;
        while(debt>=ArenaSim.dt&&match.winner===null){ArenaSim.step(match);debt-=ArenaSim.dt}
        if(match.winner!==null&&(cycle+=dt)>3)restart();
    }
    const f=match.fighters[0];
    while(logIndex<match.events.length){
        const e=match.events[logIndex++];
        if(e.kind==='cast'&&e.source===0)sound(e.word==='choir'?'choir':e.word==='tongue'?'tongue':['ripple','outer','left','right'].includes(e.word)?'splash':'croak');
        else if(e.target===0&&e.kind==='hit')sound('hit');
        else if(e.target===0&&e.kind==='ko')sound('knockout');
        else if(e.source===0&&e.kind==='dodge')sound('hop');
    }
    const target=match.fighters[f.target];
    $('badge').textContent=f.name+' · '+f.hp+' HP   /   '+(target?.name||match.fighters[team?3:1].name);
    $('tip').textContent=match.events.at(-1)?.text||'Seed 19 · Repeatable matchup';
    $('live').textContent=(f.hp?(f.intent||f.action):'Knocked out')+' · '+f.damage+' damage · '+f.prevented+' blocked · '+f.interrupts+' interrupts';
    stage.draw(match,dt);
}
team=query.has('team');
pick();
if(query.get('tab')==='combat'||query.get('tab')==='study')switchTab(query.get('tab'));
if(tab==='motion'&&Array.from($('motion').querySelectorAll('[data-clip]')).some(b=>b.dataset.clip===query.get('clip')))clip(query.get('clip'));
if(tab==='motion'&&query.has('ability')){
    const choice=abilityList.find(m=>m.word===query.get('ability')||String(m.index+1)===query.get('ability'));
    if(choice)chooseAbility(choice.index);
}
if(tab==='motion'&&query.has('tour'))$('tour').click();
if(query.has('audio'))$('acoustics').scrollIntoView({block:'nearest'});
requestAnimationFrame(loop);
})();
