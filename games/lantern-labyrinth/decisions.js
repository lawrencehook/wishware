(()=>{
    const labels={stairsChime:'Allow Chime at the silent bell only',stairsSweep:'Allow Sweep at the thorn knot only',stairsBoth:'Locked gear, Chime at the bell only',normal:'Adaptive workshop choices',legacy:'Original build preferences',both:'Balanced, first relic, no Chime',locked:'Keep Balanced and the first relic',arrows:'Sweep and Chime only',melee:'No Sweep',magic:'No Chime',starter:'No shop, skills or equipped relics',shop:'Free services still available',weapon:'Keep Balanced',longbow:'Trade speed for interrupts',quickdraw:'Trade impact for speed',fan:'Keep single arrows',damage:'No paid damage ranks',health:'Other purchases disabled',vitality:'Skip max HP purchases',skills:'Leave skill points unspent',relic:'Collect loot, leave slot empty',rescue:'Shop only after the first death'};
    const trial=(rule,seed=0)=>'campaign-trials.html?build=population&rule='+rule+'&seed='+seed;
    const gear={balanced:'Balanced',quick:'Quickdraw',heavy:'Longbow',piercing:'Piercing',
        none:'no relic',ember:'Ember mantle',thorn:'Briar clasp',lens:'Keeper’s lens'};
    const pad=n=>String(n).padStart(2,'0');
    function match(rule,{seed,player,floor,normal,limited,timeout,blocked}){
        function watch(key,visit,outcome){
            const url=trial(key,seed)+'&player='+player+'&speed=2&at='+Math.max(0,(visit.trial??visit.at)-3);
            const note=visit.kind?' · '+visit.kind:rule==='magic'&&visit.chime!=null?' · Chime +'+(visit.chime-visit.at)+'s':'';
            return '<a href="'+url+'">▶ '+outcome+' · '+gear[visit.bow]+' / '+gear[visit.relic]+note+'</a>';
        }
        return '<div class="match"><small>Seed '+pad(seed)+' · Player '+pad(player)+' · <strong>Floor '+floor+'</strong></small>'+
            watch('normal',normal,'Reaches 15')+watch(rule,limited,blocked?'Gate blocked':timeout?'Run timed out':'Run fell short')+'</div>';
    }
    const counters={'Thorn knot':'Sweep','Silent bell':'Chime',Soulfire:'Chime',Briars:'Sweep',Fault:'Longbow'};
    document.getElementById('moments').innerHTML=Object.entries(window.decisionMoments).map(([floor,row])=>{
        const clip=row.used[0];
        const name='F'+floor+' · '+counters[row.kind]+' / '+row.kind;
        const count='<b>'+row.used.length+' of '+row.reached+' players</b>';
        return clip?'<a href="'+trial('normal',clip.seed)+'&speed=1&at='+clip.at+'">▶ '+name+count+'</a>':'<span>'+name+count+'</span>';
    }).join('');
    const paired=['locked','stairsChime','stairsSweep','stairsBoth'].filter(k=>window.decisionResults[k]?.contrast);
    document.getElementById('paired').hidden=!paired.length;
    document.getElementById('matches').innerHTML=paired.map(rule=>{
        const {outcomes,contrast:{examples,reverse}}=window.decisionResults[rule];
        const extraDeaths=[...outcomes].filter((v,i)=>v==='1'&&window.decisionResults.normal.outcomes[i]==='2').length;
        const more=examples.slice(1);
        return '<section><h3>'+CampaignPilot.rules[rule]+'</h3><b>'+examples.length+' reached 15 only with all choices</b>'+
            '<small>'+reverse+' cleared only with the restriction<br>'+extraDeaths+' lost a deathless clear but still finished</small>'+
            (examples.length?match(rule,examples[0]):'')+
            (more.length?'<details><summary>'+more.length+' more replay '+(more.length===1?'pair':'pairs')+'</summary>'+
                more.map(e=>match(rule,e)).join('')+'</details>':'')+'</section>';
    }).join('');
    const ignored=Object.keys(CampaignPilot.rules).filter(k=>
        (CampaignPilot.rules[k].startsWith('No ')||k==='fan'||k==='weapon')&&window.decisionResults[k]?.wins===100);
    document.getElementById('ceiling').textContent=ignored.length?'Still clearing 100/100 · '+ignored.map(k=>CampaignPilot.rules[k]).join(' · '):'Every “No” rule, starting bow and skipped Multishot cost at least one clear.';
    const pair=window.decisionPair;
    if(pair){
        const link=rule=>trial(rule,pair.seed)+'&speed=2&at='+pair.at;
        document.getElementById('pair').innerHTML='<p>Seed '+pair.seed+' · Same player, same first defeat. Watch from 12 seconds before the loss.</p><div class="row"><a href="'+link('shop')+'">▶ Hold coins · falls short</a><a href="'+link('rescue')+'">▶ Start shopping · reaches 15</a></div>';
    }
    const peak=counts=>Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
    document.getElementById('rows').innerHTML=Object.entries(CampaignPilot.rules).map(([rule,title])=>{
        const r=window.decisionResults[rule];
        if(!r)return '<tr><td>'+title+'</td><td colspan="9">Running trials…</td></tr>';
        const top=peak(r.first);
        return '<tr><td><a href="'+trial(rule)+'">'+title+' ↗</a><small>'+labels[rule]+(r.blocked?' · '+r.blocked+' blocked at stairs':'')+'</small></td>'+
            r.milestones.map(n=>'<td class="rate" style="--p:'+n+'%">'+n+'</td>').join('')+
            '<td>'+r.clean+'</td><td>'+r.deaths+'</td><td>'+r.spent.toLocaleString('en-US')+'</td><td>'+
            (top?'Floor '+top[0]+' · '+top[1]:'—')+'</td><td><a href="'+trial(rule,r.seed)+'&at='+r.at+'&speed=2">▶ '+String(r.seed).padStart(2,'0')+'</a></td></tr>';
    }).join('');
    document.getElementById('stalls').textContent=['starter','shop','vitality'].map(k=>{
        const r=window.decisionResults[k],top=peak(r.stops);
        return top?CampaignPilot.rules[k]+' left '+(100-r.wins)+' runs short of the goal, with '+top[1]+' reaching floor '+top[0]+' and going no further.':'';
    }).join(' ');
})();
