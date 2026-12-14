'use strict';
const $ = id => document.getElementById(id);
const beats = [
    ['Village','0:00 · Arrival','The bell rings twice','Rowan is alive. Frame the teal gate from the first step, with an open path to it and a neighbor in view.','Concern → curiosity','Can the player name what the village needs?',2],
    ['Kit','0:30 · First choice','A light in the window','Kit explains why the missing lanterns matter. The player can talk, check the project list or head straight to the gate.','Curiosity → purpose','Can the player name floor 2 without help?',3],
    ['Encounter','1 min · First contact','Beyond the gate','Face the first passage. The nearest Wanderer teaches aiming and gives immediate feedback through coins and XP.','Anticipation → mastery','Does the player notice the first reward?',8],
    ['Lanterns','5 min · First expedition','The square lights up','Find the far stairs. Reaching floor 2 lights the way home and adds 10 maximum health. Return now or keep going.','Tension → agency','What would make the player turn back?',4],
    ['Rescue','1 hour · Rescue target','Seven come home','Follow Rowan’s trail to floor 5. The forge reopens, and people in the village tell a different story when you return.','Danger → relief','Will the player look for Rowan in town?',9],
    ['Refuge','Long term · Floors 10–15','A place to stay','Reopen the trade road and recover timber. Bedrolls give way to beds. The next design question is what players choose to build after the refuge.','Relief → belonging','What would the player choose to build next?',2]
];
function button(label, click, active) {
    const el = document.createElement('button');
    el.textContent = label;
    el.onclick = click;
    el.setAttribute('aria-pressed',String(active));
    return el;
}
function scene(index) {
    const [,time,beat,action,feeling,check] = beats[index];
    for (const [key,value] of Object.entries({time,beat,action,feeling,check})) $(key).textContent = value;
    $('scene').innerHTML = storyArt(index);
    $('counter').textContent = (index+1) + ' / ' + beats.length;
    $('previous').disabled = !index;
    $('next').disabled = index === beats.length-1;
    $('previous').onclick = () => scene(index-1);
    $('next').onclick = () => scene(index+1);
    const points = beats.map((b,i) => [50+i*100,100-b[6]*10]);
    const path = points.map(([x,y],i) => i ? 'C '+(x-50)+' '+points[i-1][1]+' '+(x-50)+' '+y+' '+x+' '+y : 'M '+x+' '+y).join(' ');
    $('curve').innerHTML = '<path fill="#8fe8ce11" d="'+path+' V100 H50Z"/><path d="'+path+'" fill="none" stroke="#77cdb9" stroke-width="2"/>' +
        points.map(([x,y],i) => '<circle cx="'+x+'" cy="'+y+'" r="'+(i===index?6:3)+'" fill="'+(i===index?'#efc780':'#8fe8ce')+'"/>').join('');
    $('timeline').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed', String(i===index)));
}
$('timeline').innerHTML='<svg id="curve" aria-hidden="true" viewBox="0 0 600 100" preserveAspectRatio="none"></svg>';
beats.forEach(([name],i)=>$('timeline').append(button(name,()=>scene(i),!i)));
scene(0);
const floors = [1,...Campaign.projects.map(p=>p.floor)];
function stage(floor) {
    const state = Campaign.status(floor);
    $('stageArt').innerHTML = storyArt([0,3,4,5,5][state.projects]);
    $('task').textContent = state.projects + '/4 complete · ' + state.goal;
    $('entry').textContent = Campaign.journal(floor);
    $('stages').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed', String(floors[i]===floor)));
    $('cast').replaceChildren();
    for (const id of ['guide','smith','keeper','rowan']) {
        const line = Campaign.dialogue(id,floor);
        if (!line) continue;
        const p = document.createElement('p'), name = document.createElement('b');
        name.textContent = line.name+' · '+line.role;
        p.append(name,'“'+line.text+'”');
        $('cast').append(p);
    }
}
floors.forEach(d=>$('stages').append(button('Floor '+d,()=>stage(d),d===1)));
stage(1);

async function balance() {
    const {opening, floors, assumptions, crowds} = await (await fetch('balance.json')).json();
    const peak = Math.max(...floors.map(f=>f.guardianShots));
    $('model').innerHTML = '<div class="legend"><span style="color:var(--gold)">XP alone</span><span style="color:var(--green)">Damage upgrades</span><span style="color:#d5affd">Mixed build · partial clears</span></div><div class="bars" id="bars"></div><div id="detail"></div><div class="notes" id="summary"></div>';
    function select(f) {
        $('bars').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===f.depth-1)));
        $('detail').innerHTML = '<h3>Floor '+f.depth+' · Guardian encounter</h3>' +
            '<div class="notes"><div><b>XP alone</b>'+f.guardianShots+' hits</div><div><b>Damage upgrades</b>'+f.upgradedShots+' hits</div><div><b>Mixed build</b>'+f.mixedShots+' hits · Survive '+(f.mixedHitsToDefeatPlayer-1)+' strikes</div></div>' +
            '<p>The guardian deals '+ f.guardianDamage +' against '+ f.maxHealth +' health. '+(f.guardianHitsToDefeatPlayer===1?'A single hit can end this run without Vitality.':'It takes '+f.guardianHitsToDefeatPlayer+' hits to end a run without healing or Vitality.')+'</p>'+
            '<p>Mean shortest route · '+f.routeSteps+' cells through '+f.doors+' doors. Initial roster · '+f.enemies+' enemies worth '+f.coins+' coins and '+f.xp+' XP.</p>';
    }
    for (const f of floors) {
        const el = button('',()=>select(f),false);
        el.setAttribute('aria-label','Floor '+f.depth+', '+f.guardianShots+' versus '+f.upgradedShots+' versus '+f.mixedShots+' hits');
        el.innerHTML='<i style="height:'+100*f.guardianShots/peak+'%"></i><i style="height:'+100*f.upgradedShots/peak+'%"></i><i style="height:'+100*f.mixedShots/peak+'%"></i><span>'+f.depth+'</span>';
        $('bars').append(el);
    }
    select(floors[14]);
    const crowd = $('crowd');
    for (const f of crowds) {
        const old = {10:30,15:39}[f.depth];
        const row = document.createElement('div');
        row.className = 'stress';
        row.innerHTML='<span>'+f.depth+'</span><span>'+(old===undefined?'—':old+'%')+'</span><span>'+f.defeatsPct+'%</span><span>'+f.defeatsAfter2sPct+'%</span>';
        crowd.append(row);
    }
    $('summary').innerHTML = '<div><b>First room</b>'+opening.starterVisiblePct+'% have sight of a Wanderer.</div><div><b>First level</b>'+opening.killsToLevel2+' Wanderers earn Mastery 2.</div><div><b>First purchase</b>'+opening.killsToUpgrade+' Wanderers, or two and Kit’s reward, pay for damage rank 1.</div>';
    assumptions.forEach(a=>{const li=document.createElement('li');li.textContent=a;$('assumptions').append(li);});
}
balance().catch(()=>{$('model').textContent='Open this board through the local game server to load the balance sample.';});
function timings() {
    let data = {};
    try { data = JSON.parse(localStorage.getItem('bellwick-test-v1')) || {}; } catch (_) {}
    const intervals = [['gate','kill','From gate to first kill'],['favor','reward','From task to reward'],['reward','upgrade','From reward to purchase']];
    $('intervals').replaceChildren();
    for (const [a,b,title] of intervals) {
        const block = document.createElement('div');
        const t = data[b]-data[a];
        block.innerHTML = '<b>'+title+'</b>' + (Number.isInteger(t) && t>=0 ? t+' sec' : '—');
        $('intervals').append(block);
    }
    $('timings').innerHTML='<div class="row"><span>Milestone</span><span>Target</span><span>Actual</span></div>';
    for (const [key,label,target] of [['talk','Meet a villager','Optional'],['gate','Enter dungeon','0:45'],['skill','Learn a skill','Optional'],['shoot','Fire an arrow','Try'],['sweep','Sweep','Try'],['pulse','Ring the chime','Try'],['kill','First kill','1:00'],['door','Open a door','Explore'],['hurt','First damage','Observe'],['favor','Finish Kit’s task','Optional'],['treasure','First chest','Explore'],['homeTrail','Use trail home','Optional'],['return','Return by stairs','Optional'],['reward','Collect Kit’s reward','Optional'],['defeat','First defeat','Observe'],['level','Mastery 2','3:00'],['upgrade','Workshop purchase','5:00'],['floor2','Light the square','5:00']]) {
        const t = data[key];
        const value = Number.isInteger(t) ? Math.floor(t/60)+':'+String(t%60).padStart(2,'0') : '—';
        $('timings').insertAdjacentHTML('beforeend','<div class="row"><span>'+label+'</span><span>'+target+'</span><span>'+value+'</span></div>');
    }
}
function show() {
    const id = ['village','test','balance','issues'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'journey';
    document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==id);
    document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
    timings();
}
window.addEventListener('storage',timings);
window.addEventListener('hashchange',show);
window.addEventListener('pageshow',show);
show();
