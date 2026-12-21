(() => {
'use strict';
const $=id=>document.getElementById(id), panel=$('panel'), content=$('content');
const all=Array.from({length:ArenaLeague.size},(_,i)=>i);
const rank=id=>['I','II','III','IV','V'][id%5];
const name=id=>id===185?'Bellwick Ranger':DungeonPatterns.families[Math.floor(id/5)].names[id%5];
const icons=new Map();
function heroImage(build){
    if(!icons.has(build))icons.set(build,ArenaStage.heroIcon(build).toDataURL());
    return icons.get(build);
}
const portrait=(id,build)=>id===185?'<img class="portrait" alt="" src="'+heroImage(build)+'">':'<i class="portrait" style="background-position:'+100*(id%16)/15+'% '+100*Math.floor(id/16)/11+'%"></i>';
const primaries=DungeonPatterns.primaryModels;
window.ArenaUI={name,portrait,primaries};
function drawEight(ids){return Array.from({length:8},()=>ids.splice(Math.floor(Math.random()*ids.length),1)[0])}
const randomSeed=()=>Math.floor(Math.random()*4294967296);
const stage=ArenaStage.create($('stage'));
$('camera').hidden=stage.flat;
$('camera').onchange=()=>stage.setCamera($('camera').value);
let rotating=false;
let bracket,match,state,mode,roster,paused=false,debt=0,hold=0,last=0;
let lastCaption,clock,bars,queued;
let calls,listen=false,heard=0;
$('fenSound').onclick=async()=>{
    calls??=FrogAudio.create();
    listen=!listen;
    if(listen)listen=await calls.unlock();
    else calls.stop();
    $('fenSound').setAttribute('aria-pressed',listen);
    $('fenSound').textContent=listen?'Frog calls on':'Frog calls off';
};
function cues(){
    if(!listen||+$('speed').value>2){heard=state.events.length;return}
    while(heard<state.events.length){
        const e=state.events[heard++],victim=e.kind==='hit'||e.kind==='ko';
        const f=state.fighters[victim?e.target:e.source];
        if(f?.model!==6)continue;
        const cue=e.kind==='cast'?(e.word==='choir'?'choir':e.word==='tongue'?'tongue':['ripple','outer','left','right'].includes(e.word)?'splash':'croak'):
            e.kind==='ko'?'knockout':e.kind==='hit'?'hit':e.kind==='dodge'?'hop':null;
        if(cue)calls.play(cue,f.rank,.55,f.x/10);
    }
}
const roundTitle=n=>({1:'Final',2:'Semifinals',4:'Quarterfinals'})[n]||'Round of '+2*n;
function start(ids,seed,kind='Tournament',rotate=false,split=0,trial=null,build=null){
    rotating=rotate;
    panel.close();
    if(!kind.endsWith('replay'))queued=null;
    $('return').hidden=!queued;
    roster=ids;mode=kind;
    bracket=kind==='Tournament'?ArenaLeague.create(ids,seed):null;
    play(bracket?bracket.current:{ids,seed,split,trial,build});
}
function play(next){
    heard=0;match=next;
    state=match.trial?.rim?ArenaSim.rimTrial(match.ids[1],match.seed):
        match.trial?ArenaSim.trial(match.ids,match.seed,true,match.trial.factor,match.trial.windup):
        ArenaSim.create(match.ids,match.seed,true,match.split||0,match.build?.id);
    debt=hold=0;
    paused=false;
    $('pause').textContent='Pause';
    $('decision').hidden=true;
    $('skip').textContent='Skip fight ⏭';
    $('bracket').hidden=!bracket;
    renderHud();
}
function renderHud(){
    teamNames=state.fighters[0].hero?['Ranger','Mob']:state.fighters[0].elite?['Jade elite','Ember']:['Jade','Ember'];
    const build=match.build;
    if(build)teamNames=[build.name,name(match.ids[1])];
    const round=bracket?.rounds[match.round];
    const title=round?(round.some(m=>m.bye)?'Qualifiers':roundTitle(round.length)):mode;
    const bouts=round?.filter(m=>!m.bye);
    const fixture=match.trial;
    const sub=build?'Seed '+match.seed:fixture?'1 vs '+(match.ids.length-1)+' · '+(fixture.factor>1?'+50% HP & speed':fixture.windup===1?'Standard':Math.round(100*(1-fixture.windup))+'% shorter windup'):round?'Bout '+(bouts.indexOf(match)+1)+' / '+bouts.length:state.fighters.length+' fighters';
    const timer='<div class="clock"><strong>'+title+'</strong><b id="timer"></b><small>'+sub+'</small></div>';
    function card(f,i){
        const title=f.hero?build.name:name(f.id)+' '+rank(f.id);
        const kit=f.hero?'<div>'+build.skill+' · '+build.gear+'</div>':'';
        return '<div class="fighter" style="--tone:'+ArenaStage.colors[i]+'">'+portrait(f.id,build?.base||build?.id)+
            '<div class="vitals"><div class="name">'+title+'</div>'+kit+
            '<div class="meter"><em></em></div><small></small></div></div>';
    }
    const fs=state.fighters;
    function side(team){
        const fighters=team?fs.slice(state.split):fs.slice(0,state.split);
        return '<section class="squad" style="--tone:'+ArenaStage.colors[team]+'"><strong>'+teamNames[team]+'</strong><div>'+
            fighters.map((f,i)=>'<div class="seat" title="'+f.name+' · '+f.archetype+'">'+portrait(f.id)+
            '<div class="vitals"><em></em><small>'+ (i+1)+' · '+f.name+'</small></div></div>').join('')+'</div></section>';
    }
    $('hud').innerHTML=state.split&&!build?side(0)+timer+side(1):fs.length===2?card(fs[0],0)+timer+card(fs[1],1):timer;
    clock=$('timer');
    bars=Array.from(document.querySelectorAll('.vitals'),el=>[el.querySelector('em'),el.querySelector('small')]);
    refresh();
}
function refresh(){
    const sec=Math.ceil(ArenaSim.limit-state.time);
    clock.textContent='0:'+String(sec).padStart(2,'0');
    bars.forEach(([bar,label],i)=>{
        const f=state.fighters[i];
        bar.style.width=100*f.hp/f.maxHp+'%';
        if(state.split&&!match.build){
            const seat=bar.parentNode.parentNode;
            seat.classList.toggle('out',!f.hp);
            seat.title=f.name+' · '+f.hp+' HP · '+f.action;
            return;
        }
        label.textContent=Math.ceil(f.hp)+' HP · '+f.archetype+' · '+f.action;
    });
    const caption=state.events.at(-1)?.text||'';
    if(lastCaption!==caption)$('caption').textContent=lastCaption=caption;
}
function finish(){
    const win=state.fighters[state.winner];
    const final=bracket&&match.round===bracket.rounds.length-1;
    const winner=state.split?teamNames[state.winningTeam]:name(win.id);
    const damage=state.split?state.fighters.reduce((sum,f)=>sum+(f.team===state.winningTeam?f.damage:0),0):win.damage;
    $('decision').innerHTML='<small>'+(final?'Cup champion':state.timeout?'Wins on points':'Victory')+
        '</small><div>'+winner+'</div>'+Math.round(damage)+' damage · '+state.time.toFixed(1)+'s';
    $('decision').hidden=false;
    $('skip').textContent=bracket&&!final?'Next fight →':bracket?'Next cup →':queued?'Replay':state.split&&rotating?'Next teams →':'Rematch';
    hold=final?5:2.6;
    refresh();
}
function advance(){
    if(queued)return play(match);
    if(bracket){
        ArenaLeague.advance(bracket,state.fighters[state.winner].id);
        if(bracket.current)return play(bracket.current);
        // Cycle through the families at the same rank in the eight-entry showcase.
        if(rotating){
            const pool=all.filter(id=>id%5===roster[0]%5);
            roster=drawEight(pool);
        }
    }
    if(state.split&&rotating){
        if(state.fighters[0].hero)roster=[185,...randomSides(roster.length-1)];
        else if(mode==='Primary 5v5')roster=primarySides();
        else roster=randomSides(roster.length);
    }
    start(roster,randomSeed(),mode,rotating,state.split,match.trial?.rim?match.trial:null,match.build);
}
function tick(now){
    const elapsed=Math.min(.15,(now-last)/1000);
    last=now;
    if(!paused&&!panel.open&&!document.hidden){
        if(state.winner===null){
            debt+=elapsed*Number($('speed').value);
            const before=state.tick;
            while(debt>=ArenaSim.dt&&state.winner===null){
                ArenaSim.step(state);
                debt-=ArenaSim.dt;
            }
            cues();
            if(state.winner!==null)finish();
            else if(before!==state.tick)refresh();
        }else if($('loop').checked&&(hold-=elapsed*Math.max(1,Math.sqrt(+$('speed').value)))<=0)advance();
    }
    if(!panel.open&&!document.hidden)stage.draw(state,elapsed);
    requestAnimationFrame(tick);
}
$('pause').onclick=()=>{
    paused=!paused;
    $('pause').textContent=paused?'Resume':'Pause';
};
$('replay').onclick=()=>play(match);
$('skip').onclick=()=>{
    if(state.winner!==null)return advance();
    while(state.winner===null)ArenaSim.step(state);
    finish();
};
document.addEventListener('keydown',e=>{
    if(!panel.open&&e.code==='Space'&&!e.repeat&&!e.target.closest('input,select,button')){
        e.preventDefault();$('pause').click();
    }
});
function open(title,html){
    $('heading').textContent=title;
    content.innerHTML=html;
    panel.showModal();
    panel.scrollTop=0;
}
$('close').onclick=()=>panel.close();
$('bracket').onclick=()=>{
    const winner=state.winner===null?null:state.fighters[state.winner].id;
    open('Tournament bracket','<div class="rounds">'+bracket.rounds.map(round=>
        '<section><h3>'+(round.some(m=>m.bye)?'Qualifiers':roundTitle(round.length))+'</h3>'+round.map(m=>
        '<div class="match '+(m===match?'active':'')+'">'+m.ids.map(id=>{
            if(id===null)return '<div>'+(m.bye?'Bye':'To be decided')+'</div>';
            const won=id===(m===match?winner:m.winner);
            return '<div class="'+(won?'won':'')+'">'+portrait(id)+' '+name(id)+(won?' ✓':'')+'</div>';
        }).join('')+(m.winner!==null&&!m.bye?'<button data-round="'+m.round+'" data-bout="'+m.index+'">↺ Replay</button>':'')+'</div>').join('')+'</section>').join('')+'</div>');
    content.querySelectorAll('[data-bout]').forEach(button=>button.onclick=()=>{
        const m=bracket.rounds[button.dataset.round][button.dataset.bout];
        watch(m.ids,m.seed,'Cup replay');
    });
    content.querySelector('.active').scrollIntoView({block:'nearest',inline:'center'});
};
$('stats').onclick=()=>{
    open('Fight stats','<p>'+mode+' · Seed '+match.seed+' · '+state.time.toFixed(1)+'s elapsed</p>'+
        (match.build?'<h3>'+match.build.name+'</h3><p>'+match.build.skill+' · '+match.build.gear+'<br>'+match.build.description+'</p>':'')+
        state.fighters.map(f=>'<h3>'+portrait(f.id,match.build?.base||match.build?.id)+' '+name(f.id)+' · '+f.archetype+'</h3>'+
        '<p>'+f.damage+' dealt · '+f.taken+' taken · '+f.kills+' knockouts</p>'+
        (state.split?'<p>'+teamNames[f.team]+' · '+f.healing+' healed · '+f.prevented+' blocked · '+f.control.toFixed(1)+'s control · '+f.interrupts+' interrupts · '+f.attention.toFixed(1)+'s targeted · '+f.survival.toFixed(1)+'s alive</p>':'')+
        '<table><tr><th>Move</th><th>Uses</th><th>Hits</th><th>Damage</th></tr>'+
        Object.entries(f.abilities).map(([word,a])=>'<tr><td>'+word+'</td><td>'+a.uses+'</td><td>'+a.hits+'</td><td>'+a.damage+'</td></tr>').join('')+'</table>').join('')+
        '<h3>Fight log</h3>'+state.events.slice().reverse().map(e=>'<div>'+e.time.toFixed(1)+'s · '+e.text+'</div>').join(''));
};
$('limits').onclick=()=>{
    open('Ranger limits','');
    ArenaLimits.show(content,m=>watch(m.ids,m.seed,'Limit trial replay',1,m));
};
$('rangerElo').onclick=()=>{
    open('Ranger Elo','');
    ArenaRankings.ranger(content,watch);
};
$('ratings').onclick=()=>{
    open('Rankings','');
    ArenaRankings.show(content,watch);
};
$('mobs').onclick=()=>{
    open('Primary mobs vs Ranger','');
    ArenaMobs.show(content,m=>watch(m.ids,m.seed,'Mob replay',m.split));
};
$('compare').onclick=()=>{
    open('Compare formats','');
    ArenaCompare.show(content,m=>watch(m.ids,m.seed,'Team replay',m.split));
};
function watch(ids,seed,kind='League replay',split=0,trial=null){
    if(!queued)queued={bracket,match,state,mode,roster,paused,debt,hold,rotating,auto:$('loop').checked};
    $('loop').checked=false;
    start(ids,seed,kind,false,split,trial);
}
$('return').onclick=()=>{
    ({bracket,match,state,mode,roster,paused,debt,hold,rotating}=queued);
    $('loop').checked=queued.auto;
    $('return').hidden=true;
    queued=null;heard=state.events.length;
    $('pause').textContent=paused?'Resume':'Pause';
    $('bracket').hidden=!bracket;
    $('decision').hidden=true;
    $('skip').textContent='Skip fight ⏭';
    renderHud();
    if(state.winner!==null)finish();
};
let teamNames;
const formats=['2v2','3v3','5v5','1v3'];
function randomSides(count){
    const pool=all.slice();
    return Array.from({length:count},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
}
function primarySides(){
    const pool=primaries().map(n=>(n-1)*5+2);
    return Array.from({length:10},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
}
function primaryGame(){
    $('loop').checked=true;
    start(primarySides(),randomSeed(),'Primary 5v5',true,5);
}
function rangerGame(mob){
    $('loop').checked=true;
    start([185,...(mob||randomSides(3))],randomSeed(),'AI adventurer',!mob,1);
}
function teamGame(format,ids){
    const [left,right]=format.split('v').map(Number);
    $('loop').checked=true;
    start(ids||randomSides(left+right),randomSeed(),format+' battle',!ids,left);
}
$('setup').onclick=()=>{
    const options=ids=>ids.map(id=>'<option value="'+id+'">'+name(id)+' · '+rank(id)+'</option>').join('');
    open('New event','<h3>Team battles</h3><div class="row">'+formats.map(f=>'<button data-format="'+f+'">'+f+'</button>').join('')+
        '<button id="primaryBattle">Primary 5v5</button><button id="hero">AI adventurer</button><button id="build">Choose teams</button></div><div id="lineup"></div><h3>Tournament</h3><div class="row"><button id="cup" class="gold">8 contenders</button>'+
        '<select aria-label="Tournament rank" id="tier">'+[0,1,2,3,4].map(i=>'<option value="'+i+'">Rank '+rank(i)+'</option>').join('')+'</select>'+
        '<button id="tierCup">All 37 families</button><button id="allCup">All 185 forms</button></div>'+
        '<h3>Exhibition</h3><div class="row"><select aria-label="First fighter" id="one">'+options(all)+'</select> vs '+
        '<select aria-label="Second fighter" id="two">'+options(all)+'</select><button id="duel">Fight</button></div>'+
        '<h3>Evolution trial</h3><div class="row"><select id="family" aria-label="Family">'+options(all.filter(i=>i%5===2))+'</select>'+
        '<button id="trial">Fight all five ranks</button></div><h3>Battle royale</h3><button id="royale">8 random monsters</button>');
    for(const button of content.querySelectorAll('[data-format]'))button.onclick=()=>teamGame(button.dataset.format);
    $('primaryBattle').onclick=primaryGame;
    $('hero').onclick=()=>rangerGame();
    $('build').onclick=()=>{
        $('lineup').innerHTML='<div class="row"><select id="format" aria-label="Team size">'+[...formats,'Ranger vs mob'].map(f=>'<option>'+f+'</option>').join('')+
            '</select><button id="shuffle">Shuffle</button><button class="gold" id="begin">Start battle</button></div><div id="sides"></div>';
        function fill(){
            const hero=$('format').value==='Ranger vs mob';
            const counts=hero?[0,3]:$('format').value.split('v').map(Number);
            const ids=randomSides(counts[0]+counts[1]);
            const choices=options(all);
            $('sides').innerHTML=counts.map((n,j)=>!n?'<h3>Bellwick Ranger</h3>':'<div class="row"><strong>'+(hero?'Mob':['Jade','Ember'][j])+'</strong>'+
                Array.from({length:n},(_,i)=>'<select aria-label="'+teamNames[j]+' '+(i+1)+'">'+choices+'</select>').join('')+'</div>').join('');
            $('sides').querySelectorAll('select').forEach((el,i)=>el.value=ids[i]);
        }
        $('format').value='3v3';
        $('shuffle').onclick=$('format').onchange=fill;
        fill();
        $('begin').onclick=()=>{
            const ids=Array.from($('sides').querySelectorAll('select'),el=>+el.value);
            if($('format').value==='Ranger vs mob')rangerGame(ids);
            else teamGame($('format').value,ids);
        };
    };
    $('one').value=state.fighters[0].hero?27:state.fighters[0].id;$('two').value=state.fighters[1].id;
    $('tier').value=2;$('family').value=27;
    const pool=()=>all.filter(id=>id%5===+$('tier').value);
    function launch(ids,kind){$('loop').checked=true;start(ids,randomSeed(),kind)}
    $('cup').onclick=()=>{$('loop').checked=true;start(drawEight(pool()),randomSeed(),'Tournament',true)};
    $('tierCup').onclick=()=>launch(pool());
    $('allCup').onclick=()=>launch(all);
    $('duel').onclick=()=>launch([+$('one').value,+$('two').value],'Exhibition');
    $('trial').onclick=()=>launch(all.filter(id=>Math.abs(id-Number($('family').value))<=2),'Evolution trial');
    $('royale').onclick=()=>launch(drawEight(all.slice()),'Battle royale');
};
const query=new URLSearchParams(location.search);
const trial=Number(query.get('trial')),tier=Number(query.get('rank'));
const validFamily=n=>Number.isInteger(n)&&n>=1&&n<=DungeonPatterns.families.length;
const chosen=[...new Set((query.get('primaries')||'').split(',').map(Number))];
const rival=Number(query.get('rival'));
const duel=query.has('rival')&&Array.from(ArenaLeague.rangerPairs(19)).find(m=>m.split&&m.ids[1]===rival);
const form=Number(query.get('matchup')),sampleSeed=Number(query.get('seed'));
const isSample=seed=>Number.isInteger(seed)&&seed>=19&&seed<119;
const kit=query.get('matchup')&&RangerBuilds.resolve(query.get('build'));
if(kit&&all.includes(form)&&isSample(sampleSeed)){
    $('loop').checked=false;
    const rim=kit.id==='baseline'&&query.get('start')==='rim';
    start([ArenaSim.heroId,form],sampleSeed,rim?'Rim duel':'Matchup',false,1,rim?{rim:true}:null,kit);
}
else if(duel){
    $('loop').checked=false;
    const sample=Number(query.get('sample'));
    const seed=isSample(sample)?sample:duel.seed;
    start(duel.ids,seed,'Ranger duel',false,1);
}
else if(query.has('hero'))rangerGame();
else if(query.has('primaryBattle'))primaryGame();
else if(formats.includes(query.get('teams')))teamGame(query.get('teams'));
else if(validFamily(trial))start(all.filter(id=>Math.floor(id/5)+1===trial),19,'Evolution trial');
else if(chosen.length>=2&&chosen.length<=10&&chosen.every(validFamily)&&[1,2,3,4,5].includes(tier))
    start(chosen.map(n=>(n-1)*5+tier-1),19);
else start([27,87,152,57,17,42,127,52],9,'Tournament',true);
if(query.has('limits'))$('limits').click();
if(query.has('rangerElo'))$('rangerElo').click();
if(query.has('compare'))$('compare').click();
if(query.has('mobs'))$('mobs').click();
requestAnimationFrame(tick);
})();
