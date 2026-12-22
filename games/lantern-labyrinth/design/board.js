'use strict';
const $ = id => document.getElementById(id);
const beats = [
    ['Village','0:00 · Arrival','A hundred rooftops','Bellwick has twelve roofs. The map under the dry well shows a hundred. The teal Waygate leads into the buried city.','Concern → curiosity','Can the player name what the village needs?',2],
    ['Kit','0:30 · First choice','A village yet to come','Kit recognizes her chimney on the map. She points the player toward the brass pump on floor 1 and the lanterns on floor 2.','Curiosity → purpose','Can the player name a first objective without help?',3],
    ['Encounter','1 min · First contact','Beyond the gate','The lookout can call a Sentinel. Interrupt the signal or dodge the charge and find a chest.','Anticipation → mastery','Does the player notice the first reward?',8],
    ['Pump','5 min · First expedition','A reason to turn back','One chest or the guardian earns the pump. Take the arrival stairs home to fill the cistern or restart the mill. Pressing on to floor 2 lights the square.','Tension → agency','Can the player explain who benefits from each choice?',4],
    ['Bell','30 min · Floor 5','The name under the bell','Rowan and six miners return and the forge reopens. Recover the buried bell to learn how your family is tied to the council.','Danger → recognition','Will the player seek out Rowan or look for clues in town?',9],
    ['Refuge','Long term · Floors 10–15','A place to stay','Reopen the trade road and recover timber. As families settle in, the old census reveals why your ancestors chose to stay.','Unease → belonging','What would the player miss most if they left?',2]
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
// Five explicitly launched first visits. Keep these separate from ordinary
// exploratory runs. Only compare milestones within 30 minutes of active play.
function firstVisits() {
    const slots = [], body = $('visitRows');
    body.replaceChildren();
    const observed = n => Number.isInteger(n) && n>=0 && n<=1800;
    const stamp = n => observed(n) ? Math.floor(n/60)+':'+String(n%60).padStart(2,'0') : '—';
    for (let i=1;i<=5;i++) {
        let data;
        try { data=JSON.parse(localStorage.getItem('bellwick-visit-v1-'+i)); } catch (_) {}
        const seen=observed(data?.start);
        if(seen)slots.push(data);
        const row=document.createElement('tr');
        const action=seen?'Replace':'Start';
        const cell=key=>'<td>'+stamp(data?.[key])+'</td>';
        const returnMode=observed(data?.homecoming) ? observed(data.walkHome)?'Stairs':'After defeat' : '—';
        row.innerHTML='<th scope="row"><a href="../?observe='+i+'#playtest" target="_blank" rel="noopener">'+action+' '+i+' ↗</a></th>'+
            ['gate','kill','defeat','discovery','homecoming'].map(cell).join('')+
            '<td>'+returnMode+'</td>'+cell('invest')+cell('provision')+cell('floor2');
        body.append(row);
    }
    const count=key=>slots.filter(d=>observed(d[key])).length;
    $('visitCounts').textContent=slots.length ? slots.length+' of 5 started · '+count('discovery')+' found an invention · '+
        count('walkHome')+' walked it home · '+count('invest')+' invested · '+count('provision')+' packed supplies'
        : 'No sessions recorded. Try one new player per row.';
}
function timings() {
    firstVisits();
    let data = {};
    try { data = JSON.parse(localStorage.getItem('bellwick-test-v1')) || {}; } catch (_) {}
    const intervals = [['gate','kill','From gate to first kill'],['favor','reward','From task to reward'],['reward','upgrade','From reward to purchase'],
        ['discovery','homecoming','From first find to home'],['homecoming','invest','From home to first project'],
        ['invest','provision','From project to provision']];
    $('intervals').replaceChildren();
    for (const [a,b,title] of intervals) {
        const block = document.createElement('div');
        const t = data[b]-data[a];
        block.innerHTML = '<b>'+title+'</b>' + (Number.isInteger(t) && t>=0 ? t+' sec' : '—');
        $('intervals').append(block);
    }
    $('timings').innerHTML='<div class="row"><span>Milestone</span><span>Target</span><span>Actual</span></div>';
    for (const [key,label,target] of [['talk','Meet a villager','Optional'],['gate','Enter dungeon','0:45'],['skill','Learn a skill','Optional'],['shoot','Fire an arrow','Try'],['sweep','Sweep','Try'],['pulse','Ring the chime','Try'],['kill','First kill','1:00'],['door','Open a door','Explore'],['hurt','First damage','Observe'],['favor','Finish Kit’s task','Optional'],['treasure','First chest','Explore'],
        ['discovery','Recover a discovery','Observe'],['homecoming','Bring a discovery home','Observe'],
        ['invest','Choose a village project','Observe'],['provision','Collect expedition supplies','Observe'],
        ['homeTrail','Use trail home','Optional'],['jog','Jog on the home trail','Optional'],['return','Return by stairs','Optional'],['reward','Collect Kit’s reward','Optional'],['defeat','First defeat','Observe'],['level','Mastery 2','3:00'],['upgrade','Workshop purchase','5:00'],['floor2','Light the square','5:00']]) {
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
