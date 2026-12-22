// The fixed reference comparison stays independent of the live batch above.
// Each replay opens the actual policy, seed and second that produced the row.
(function(){
    'use strict';
    const $=id=>document.getElementById(id);
    const study=$('deep'),body=$('deepBody'),summary=window.deepSummary,rows=window.deepResults;
    if(!study||!summary||!rows?.length)return;
    const s=summary,pad=n=>String(n).padStart(2,'0');
    const fmt=n=>n==null?'—':n.toLocaleString('en-US');
    const win=(n,tries)=>tries?fmt(n)+'<small> / '+tries+'</small>':'—';
    const href=(ex,freeze,loss)=>'?'+new URLSearchParams({
        goal:s.goal,build:s.build,seed:ex.seed,rule:'normal',at:ex.at,speed:loss?1:4,
        ...(freeze?{freeze:1}:{})
    });
    const safe=text=>String(text).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
    function fieldLink(example,floor,policy){
        const snapshot=CampaignEntry.parse(new URL(example.field,location.href).searchParams);
        if(!snapshot||snapshot.depth!==floor||example.seed!==snapshot.seed)return '';
        const detail=policy+' · Seed '+pad(example.seed)+' · '+DungeonCombat.BOWS[snapshot.bowStyle].name+
            ' +'+snapshot.bowLevel+' · '+snapshot.health+' HP at the stairs';
        return '<a class="play" target="_blank" rel="noopener" href="'+CampaignEntry.url(snapshot)+
            '" title="'+safe(detail)+'" aria-label="Play floor '+floor+' · '+safe(detail)+'">Play</a>';
    }
    const replay=(row,frozen,loss=false)=>{
        const ex=loss?(frozen?row.noBuyLoss:row.loss):(frozen?row.noBuyExample:row.example);
        const count=frozen?row.noBuyClears:row.clears;
        const label=loss?(ex?ex.cause:'—'):fmt(count);
        if(!ex)return label;
        const what=frozen?'No buys':'Regular',title=what+' · Floor '+row.floor+' · Seed '+pad(ex.seed)+
            ' · '+(loss?'Defeat by '+label:row.floor===15?'First return':'First attempt');
        const size=100*count/s.n;
        const launch=!loss&&ex.field&&fieldLink(ex,row.floor,what);
        const watch='<a class="'+(loss?'clip':'clear')+'" href="'+href(ex,frozen,loss)+'" title="'+safe(title)+'" aria-label="'+
            safe(title+(loss?'':' · '+count+' clears'))+'"'+(loss?'':' style="--clear:'+size+'%"')+'>'+
            safe(label)+(loss?'':'<span aria-hidden="true"> ▶</span>')+'</a>';
        return launch?'<div class="pair">'+watch+launch+'</div>':watch;
    };
    const gap=r=>r.noBuyReached-r.noBuyClears;
    const drop=rows.reduce((a,b)=>gap(b)>gap(a)?b:a);
    const floorNames={18:'Apiary',24:'Brass Lung',27:'Switchbacks'};
    $('deepHeadline').textContent='Floors 15–30 · '+s.wins+' cleared with upgrades · '+s.noBuyWins+' without new purchases';
    function fill(){
        if(!study.open||body.childElementCount)return;
        $('deepIntro').textContent=s.n+' paired Balanced campaigns · '+s.maxAttempts+' trips allowed. Match each hero at floor 15. Keep buying normally or stop spending from that shop onward. Both keep free rests, earned skills, Mastery and equipment.';
        $('deepFinding').innerHTML='<strong>Floor '+drop.floor+'</strong> · With spending stopped, '+drop.noBuyReached+' arrived, '+
            drop.noBuyAttempted+' fought and '+drop.noBuyClears+' cleared. From floor 15, regular runs took <b>'+s.deaths+
            '</b> deaths against <b>'+s.noBuyDeaths+'</b> without purchases.'+
            (s.timeouts+s.noBuyTimeouts?' Timeouts · '+s.timeouts+' regular, '+s.noBuyTimeouts+' without purchases.':'');
        body.innerHTML=rows.map(r=>{
            const name=floorNames[r.floor],tag=r.checkpoint?'Shop':name||'';
            const label=name?'<a href="opening.html#deep-routes">'+name+'</a>':tag;
            const difference=r.clears-r.noBuyClears;
            const kit=r.kit?('+'+fmt(r.kit.bow)+' / '+fmt(r.kit.maxHealth)):'—';
            const hint=r.before?'Before shopping · Bow +'+r.before.bow+' · '+r.before.maxHealth+' max HP':r.kit?'Mastery '+r.kit.mastery+' · '+r.kit.hp+' HP on entry':'';
            return '<tr'+(r===drop?' class="drop"':r.checkpoint?' class="checkpoint"':'')+'>'+
                '<th scope="row">'+r.floor+' <small>'+label+'</small></th>'+
                '<td>'+replay(r,false)+'</td><td>'+replay(r,true)+'</td><td>'+(difference>0?'+':'')+difference+'</td>'+
                '<td>'+r.deaths+' / '+r.noBuyDeaths+'</td>'+
                '<td>'+win(r.firstWins,r.attempted)+'</td><td>'+win(r.noBuyFirstWins,r.noBuyAttempted)+'</td>'+
                '<td>'+r.untouched+'</td><td title="'+hint+'">'+kit+'</td><td>'+fmt(r.damage)+'</td><td>'+(r.seconds==null?'—':Math.round(r.seconds)+'s')+'</td>'+
                '<td>'+(r.purchases?'+'+fmt(r.purchases):'—')+'</td><td>'+(r.spent?fmt(r.spent):'—')+'</td>'+
                '<td>'+replay(r,false,true)+'</td><td>'+replay(r,true,true)+'</td></tr>';
        }).join('');
    }
    function focus(){
        if(location.hash!=='#deep')return;
        study.open=true;
        fill();
        study.scrollIntoView?.({block:'start'});
    }
    study.addEventListener('toggle',fill);
    window.addEventListener('hashchange',focus);
    focus();
})();
