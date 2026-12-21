(()=>{
'use strict';
const $=id=>document.getElementById(id);
const map=document.querySelector('canvas'),paintMap=campaignWatch(map);
const params=new URLSearchParams(location.search);
const pad=n=>String(n).padStart(2,'0');
const clock=n=>Math.floor(n/60)+'m '+pad(Math.floor(n%60))+'s';
for(const [k,label] of Object.entries(CampaignPilot.rules))$('rule').add(new Option(label,k));
const modes=document.createElement('optgroup');
modes.label='Arrow trial · Free Multishot on floor 2';
for(const [k,label] of Object.entries(CampaignPilot.arrowModes))modes.append(new Option(label,k));
$('rule').append(modes);
const town=CampaignSupplies.setup();
for(let i=0;i<100;i++)$('seed').add(new Option(pad(i),String(i)));
for(let i=0;i<100;i++)$('player').add(new Option(pad(i)+' · '+CampaignPilot.playerProfile(i).build,String(i)));
for(const k of ['player','goal','build','seed','speed','rule']){
    if([...$(k).options].some(o=>o.value===params.get(k)))$(k).value=params.get(k);
}
$('freeze').checked=params.get('freeze')==='1' && $('goal').value==='31';
let pair,entry=null,seek=0,sim,paused=false,elapsed=0,last=0,painted=0,logCount=0,worker,results=[];
const inView=LabView.watch(map,()=>paintMap(sim));
function draw(){if(inView())paintMap(sim)}
function focusMap(focus){
    document.body.classList.toggle('focused',focus);
    $('setup').textContent=focus?'Setup +':'Focus map';
    $('setup').setAttribute('aria-expanded',String(!focus));
    draw();
}
$('setup').onclick=()=>focusMap(!document.body.classList.contains('focused'));
function options(){
    const request={seed:+$('seed').value,goal:+$('goal').value,build:$('build').value,rule:$('rule').value};
    if(request.goal===31 && $('freeze').checked)request.freeze=true;
    if(request.build==='population' && $('player').value!=='')request.player=+$('player').value;
    return request;
}
function link(){
    const query=new URLSearchParams({...options(),speed:$('speed').value});
    if(query.has('freeze'))query.set('freeze','1');
    if(seek)query.set('at',String(seek));
    if(pair)query.set('pair',pair);
    history.replaceState(null,'','?'+query+(studyOpen()?location.hash:''));
}
function start(at=0,hold=false){
    seek=Number.isFinite(at)?Math.min(3600,Math.max(0,Math.floor(at))):0;
    const request=options();
    $('purchases').hidden=request.goal!==31;
    entry=null;
    sim=CampaignPilot.create(request);
    pair=town.pairPanel(request,params.get('pair'),seek);
    const p=sim.profile;
    const label=id=>$(id).selectedOptions[0].textContent;
    const context=['Seed '+pad(request.seed),p?'Player '+pad(p.id)+' · '+p.build:label('build'),label('rule')];
    if(request.freeze)context.push('No purchases from F15');
    $('runContext').textContent=pair?'':context.join('  ·  ');
    $('profiles').style.display=p?'':'none';
    $('persona').textContent=p?'Player '+pad(p.id)+' · '+p.build+' · holds '+p.range.toFixed(1)+' m · reacts in '+Math.round(1000*p.reaction)+' ms · '+Math.round(p.precision*100)+'% head aim · '+Math.round(p.explore*100)+'% loot detours':'Fixed Ranger · '+sim.build;
    elapsed=last=logCount=0;paused=hold;
    $('pause').textContent=paused?'Resume':'Pause';
    $('events').replaceChildren();
    $('rewind').hidden=!seek;
    link();render();
}
// Read only the hero at the stairs, even if the watch view is now
// mid-fight. A human gets a fresh floor with that hero's entry health.
function tick(){
    const previous=sim.run;
    sim.step();
    if(previous===sim.run || !sim.map || sim.done || !window.CampaignEntry)return;
    const snapshot=CampaignEntry.capture(sim);
    entry=snapshot && {floor:snapshot.depth,health:snapshot.health,url:CampaignEntry.url(snapshot)};
}
function render(){
    draw();
    const h=sim.summary(),r=sim.run;
    town.render(sim,start);
    const take=$('takeHere'),play=$('tryFloor');
    const live=seek>sim.totals.seconds?null:CampaignReplay.url(sim,options());
    take.hidden=!live;
    if(live)take.href=live;
    else take.removeAttribute('href');
    play.hidden=!entry?.url || (!sim.done&&seek>sim.totals.seconds);
    if(!play.hidden && play.getAttribute('href')!==entry.url){
        play.href=entry.url;
        play.textContent='Play floor '+entry.floor+' ↗';
        play.title='Start at the stairs with this kit and '+entry.health+' HP. Fresh enemies and chests. Your save is untouched.';
    }
    $('time').textContent=clock(h.seconds);
    $('location').textContent=sim.map?'Floor '+h.depth+' · '+(sim.map.layout||MazeWorld.theme(h.depth).name):'Bellwick · '+sim.stop;
    $('state').textContent=sim.done&&h.success?'Goal reached':
        sim.action===$('location').textContent?'At the stairs':sim.action;
    $('action').textContent=r.fire?.hint?r.fire.kind+' · '+r.fire.hint:'Highest floor '+h.highestDepth+' / '+h.goal;
    $('attempt').textContent='Trip '+h.attempt+' / '+sim.maxAttempts;
    $('health').textContent=h.health+' / '+h.maxHealth+' HP';
    $('hpNow').textContent=h.health+' HP';
    $('hpNow').classList.toggle('low',h.health<h.maxHealth*.35);
    $('hp').style.width=(100*h.health/h.maxHealth)+'%';
    $('hp').style.background=h.health<h.maxHealth*.35?'#fb8d77':'';
    const steps=h.goal===31
        ? [{floor:15,name:'Refuge'},{floor:18,name:'Apiary'},{floor:20,name:'Checkpoint'},
           {floor:24,name:'Brass Lung'},{floor:25,name:'Checkpoint'},{floor:27,name:'Switchbacks'},
           {floor:30,name:'Checkpoint'},{floor:31,name:'Clear'}]
        : Campaign.projects.filter(p=>p.floor<=h.goal);
    $('milestones').innerHTML=steps.map(p=>'<span class="'+(p.floor<=h.highestDepth?'on':'')+'">'+(p.floor<=h.highestDepth?'✓ ':'')+pad(p.floor)+' · '+p.name+'</span>').join('');
    $('stats').innerHTML=Object.entries({Level:h.archeryLevel,Coins:h.coins,Kills:h.kills,Deaths:h.deaths,Chests:h.chests,Spent:h.spent,Damage:h.damage,Shots:h.shots,Sweeps:h.sweeps,Chimes:h.pulses,Dispels:h.dispels,Interrupts:h.breaks}).map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('');
    const equipment=DungeonCombat.RELICS[h.relic];
    const mode=h.multishotLevel?(r.singleShot?'Single':'Spread ×'+(2*h.multishotLevel+1))+
        ' · '+h.singleShots+' single / '+h.spreadShots+' spread volleys':
        Object.hasOwn(CampaignPilot.arrowModes,$('rule').value)?'Arrow test · Free Multishot on floor 2':'';
    $('kit').innerHTML='<b>'+DungeonCombat.BOWS[h.bowStyle].name+' +'+h.bowLevel+'</b> · Boots '+h.speedLevel+' · Vitality '+h.vitalityLevel+
        (mode?'<br>'+mode:'')+
        '<br>'+Arts.paths.map(([name],i)=>name+' '+Arts.rank(r,i)).join(' · ')+'<br><b>'+(equipment?.name||'No relic')+'</b> · '+(equipment?.text||'Search treasure chests');
    while(logCount<sim.log.length){
        const event=sim.log[logCount++],line=document.createElement('div'),time=document.createElement('time');
        time.textContent=clock(event.time);
        const jump=document.createElement('button');
        jump.title='Replay from this event';
        jump.append(time);
        jump.onclick=()=>start(event.time);
        line.append(jump,event.text);$('events').prepend(line);
    }
    if(sim.done)$('pause').textContent='Replay';
}
// Unseen simulation ticks can run between paints. Queue at most one short
// slice. It reads the current controls on delivery, so pause, a new seed
// and a hidden tab all take effect before any more work is done.
const channel=window.MessageChannel?new MessageChannel():null;
let queued=false;
if(channel)channel.port1.onmessage=()=>{
    queued=false;
    if(!paused&&!document.hidden&&!sim.done&&seek>sim.totals.seconds)approach();
};
function approach(){
    const budget=performance.now()+7;
    do{tick()}while(!sim.done&&sim.totals.seconds<seek&&performance.now()<budget);
    if(sim.done||sim.totals.seconds>=seek){
        last=0;
        render();
    }else if(channel){
        queued=true;
        channel.port2.postMessage(0);
    }
}
function frame(now){
    if(!paused&&!sim.done&&!document.hidden){
        if(seek>sim.totals.seconds){
            if(!queued)approach();
            if(!sim.done&&seek>sim.totals.seconds){
                $('state').textContent='Seeking to '+clock(seek)+'…';
                $('time').textContent=clock(sim.totals.seconds);
            }
            requestAnimationFrame(frame);
            return;
        }
        elapsed+=Math.min((now-(last||now))/1000,.1)*Number($('speed').value)*30;
        const limit=performance.now()+8;
        while(elapsed>=1&&!sim.done&&performance.now()<limit){tick();elapsed--}
        elapsed=Math.min(elapsed,30);
        if(now-painted>33||sim.done){
            // Draw movement at 30 Hz and update the text at 5 Hz.
            if(now-lastHud>200||sim.done){render();lastHud=now}else draw();
            painted=now;
        }
    }
    last=now;
    requestAnimationFrame(frame);
}
let lastHud=0;
$('pause').onclick=()=>{
    if(sim.done)return start();
    paused=!paused;render();$('pause').textContent=paused?'Resume':'Pause';
};
// Freeze on the exact click, even when the HUD is between repaints.
$('takeHere').onclick=event=>{
    if(!paused&&!sim.done)$('pause').click();
    if(!$('takeHere').hasAttribute('href'))event.preventDefault();
};
$('restart').onclick=()=>start();
$('rewind').onclick=()=>start(seek);
$('seed').onchange=start;
$('speed').onchange=link;
window.addEventListener('resize',draw);
function studyOpen(){return location.hash==='#deep'||location.hash==='#supplies'}
window.addEventListener('hashchange',()=>{
    if(location.hash==='#supplies')$('supplies').open=true;
    if(studyOpen() && !paused && !sim.done)$('pause').click();
});
function stop(){
    worker?.terminate();worker=null;
    $('batch').textContent=results.length===100?'Run again':results.length?'Resume batch':'Run 100';
}
function clear(){
    results=[];stop();$('outcomes').replaceChildren();
    $('sample').textContent='100 maps per batch';
    $('report').textContent='Run a batch to compare outcomes. Select a completed seed to watch it.';
}
$('freeze').onchange=$('player').onchange=$('rule').onchange=$('goal').onchange=$('build').onchange=()=>{clear();start()};
$('batch').onclick=()=>{
    if(worker)return stop();
    if(results.length===100)clear();
    const civic=Object.hasOwn(CampaignSupply.routes,$('rule').value);
    const task=worker=new Worker(civic?'campaign-supply-worker.js':'campaign-worker.js');
    $('batch').textContent='Stop batch';
    task.onerror=()=>{if(worker===task){stop();$('sample').textContent='Batch stopped · Retry'}};
    task.onmessage=({data:r})=>{
        if(worker!==task||r.seed!==results.length)return;
        results.push(r);
        const b=document.createElement('button');
        b.className=r.success?'won':'lost';b.textContent=pad(r.seed);
        b.title='Seed '+b.textContent+' · '+(r.success?'Reached goal':'Stopped on floor '+r.highestDepth)+' · '+clock(r.seconds)+' · '+r.deaths+' deaths';
        b.onclick=()=>{$('seed').value=String(r.seed);start()};
        $('outcomes').append(b);
        const n=results.length,mean=k=>results.reduce((a,v)=>a+v[k],0)/n;
        $('sample').textContent=n+' / 100';
        $('report').textContent=results.filter(v=>v.success).length+' reached goal · Mean time '+clock(mean('seconds'))+' · '+results.reduce((s,r)=>s+r.deaths,0)+' total deaths · '+mean('chests').toFixed(1)+' chests per run · '+Math.round(mean('spent'))+' coins spent per run';
        if(civic&&r.village){
            const used=results.reduce((s,r)=>s+r.village.uses,0),affected=results.filter(r=>r.village.uses>0).length;
            const homes=results.reduce((s,r)=>s+r.village.population,0);
            $('report').textContent+=' · '+(homes/n).toFixed(1)+' residents · '+used+' supplies used by '+affected+' Rangers';
        }
        if(n===100)stop();
    };
    const request=options();
    task.postMessage({...request,start:results.length});
};
start(Number(params.get('at')),studyOpen());
if((pair||seek)&&!studyOpen())focusMap(true);
requestAnimationFrame(frame);
})();
