(()=>{
'use strict';
const $=id=>document.getElementById(id);
const draw=campaignWatch(document.querySelector('canvas'));
const params=new URLSearchParams(location.search);
const pad=n=>String(n).padStart(2,'0');
const clock=n=>Math.floor(n/60)+'m '+pad(Math.floor(n%60))+'s';
for(const [k,label] of Object.entries(CampaignPilot.rules))$('rule').add(new Option(label,k));
for(let i=0;i<100;i++)$('seed').add(new Option(pad(i),String(i)));
for(let i=0;i<100;i++)$('player').add(new Option(pad(i)+' · '+CampaignPilot.playerProfile(i).build,String(i)));
for(const k of ['player','goal','build','seed','speed','rule']){
    if([...$(k).options].some(o=>o.value===params.get(k)))$(k).value=params.get(k);
}
let seek=0,sim,paused=false,elapsed=0,last=0,painted=0,logCount=0,worker,results=[];
const options=()=>({...($('build').value==='population'&&$('player').value!==''?{player:+$('player').value}:{}),seed:+$('seed').value,goal:+$('goal').value,build:$('build').value,rule:$('rule').value});
function link(){
    const query=new URLSearchParams({...options(),speed:$('speed').value});
    if(seek)query.set('at',String(seek));
    history.replaceState(null,'','?'+query);
}
function start(at=0){
    seek=Number.isFinite(at)?Math.min(3600,Math.max(0,Math.floor(at))):0;
    sim=CampaignPilot.create(options());
    const p=sim.profile;
    $('profiles').style.display=p?'':'none';
    $('persona').textContent=p?'Player '+pad(p.id)+' · '+p.build+' · holds '+p.range.toFixed(1)+' m · reacts in '+Math.round(1000*p.reaction)+' ms · '+Math.round(p.precision*100)+'% head aim · '+Math.round(p.explore*100)+'% loot detours':'Fixed Ranger · '+sim.build;
    elapsed=last=logCount=0;paused=false;
    $('pause').textContent='Pause';
    $('events').replaceChildren();
    link();render();
}
function render(){
    draw(sim);
    const h=sim.summary(),r=sim.run;
    $('time').textContent=clock(h.seconds);
    $('location').textContent=sim.map?'Floor '+h.depth+' · '+(sim.map.layout||MazeWorld.theme(h.depth).name):'Bellwick · '+sim.stop;
    $('state').textContent=sim.done?(h.success?'Goal reached':sim.action):sim.action;
    $('action').textContent=r.fire?.hint?r.fire.kind+' · '+r.fire.hint:'Highest floor '+h.highestDepth+' / '+h.goal;
    $('attempt').textContent='Trip '+h.attempt+' / '+sim.maxAttempts;
    $('health').textContent=h.health+' / '+h.maxHealth+' HP';
    $('hp').style.width=(100*h.health/h.maxHealth)+'%';
    $('hp').style.background=h.health<h.maxHealth*.35?'#fb8d77':'';
    $('milestones').innerHTML=Campaign.projects.filter(p=>p.floor<=h.goal).map(p=>'<span class="'+(p.floor<=h.highestDepth?'on':'')+'">'+(p.floor<=h.highestDepth?'✓ ':'')+pad(p.floor)+' · '+p.name+'</span>').join('');
    $('stats').innerHTML=Object.entries({Level:h.archeryLevel,Coins:h.coins,Kills:h.kills,Deaths:h.deaths,Chests:h.chests,Spent:h.spent,Damage:h.damage,Shots:h.shots,Sweeps:h.sweeps,Chimes:h.pulses,Dispels:h.dispels,Interrupts:h.breaks}).map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('');
    const equipment=DungeonCombat.RELICS[h.relic];
    $('kit').innerHTML='<b>'+DungeonCombat.BOWS[h.bowStyle].name+' +'+h.bowLevel+'</b> · Boots '+h.speedLevel+' · Vitality '+h.vitalityLevel+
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
function frame(now){
    if(!paused&&!sim.done&&!document.hidden){
        if(seek>sim.totals.seconds){
            const budget=performance.now()+9;
            while(!sim.done&&sim.totals.seconds<seek&&performance.now()<budget)sim.step();
            if(sim.done||sim.totals.seconds>=seek)render();
            else $('state').textContent='Seeking to '+clock(seek)+'…';
            last=now;
            requestAnimationFrame(frame);
            return;
        }
        elapsed+=Math.min((now-(last||now))/1000,.1)*Number($('speed').value)*30;
        const limit=performance.now()+8;
        while(elapsed>=1&&!sim.done&&performance.now()<limit){sim.step();elapsed--}
        elapsed=Math.min(elapsed,30);
        if(now-painted>33||sim.done){
            // Draw movement at 30 Hz and update the text at 5 Hz.
            if(now-lastHud>200||sim.done){render();lastHud=now}else draw(sim);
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
$('restart').onclick=start;
$('seed').onchange=start;
$('speed').onchange=link;
window.addEventListener('resize',()=>draw(sim));
function stop(){
    worker?.terminate();worker=null;
    $('batch').textContent=results.length===100?'Run again':results.length?'Resume batch':'Run 100';
}
function clear(){
    results=[];stop();$('outcomes').replaceChildren();
    $('sample').textContent='100 maps per batch';
    $('report').textContent='Run a batch to compare outcomes. Select a completed seed to watch it.';
}
$('player').onchange=$('rule').onchange=$('goal').onchange=$('build').onchange=()=>{clear();start()};
$('batch').onclick=()=>{
    if(worker)return stop();
    if(results.length===100)clear();
    const task=worker=new Worker('campaign-worker.js');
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
        if(n===100)stop();
    };
    task.postMessage({...options(),start:results.length});
};
start(Number(params.get('at')));requestAnimationFrame(frame);
})();
