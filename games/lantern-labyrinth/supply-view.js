// Village stops in the live campaign and the paired route table. These
// readers never advance the pilot, settle a market or open a save.
(function(root){
    'use strict';
    const $=id=>document.getElementById(id);
    const routes={normal:'Direct return',checkpoint:'Checkpoint',council:'Empty pack',
        spring:'Cistern + flask',mill:'Mill + flask',thread:'Cistern + thread'};
    const fmt=x=>x.toLocaleString('en-US',{maximumFractionDigits:1});
    const clock=n=>Math.floor(Math.round(n)/60)+'m '+String(Math.round(n)%60).padStart(2,'0')+'s';
    function watch(rule,clip,pair){
        const q=new URLSearchParams({goal:15,build:'population',rule,seed:clip.seed,speed:1,at:clip.at});
        if(pair)q.set('pair',pair);
        return 'campaign-trials.html?'+q;
    }
    const fewer=r=>r.after<r.before;
    function pairPanel(request,key,seek){
        const bar=$('routePair');
        bar.hidden=true;
        bar.replaceChildren();
        if(!root.supplyResults||!Object.hasOwn(routes,key)||request.build!=='population'||
            request.goal!==15||request.player!==undefined)return;
        const c=root.supplyResults.results[key]?.contrast;
        if(!c||![key,c.rule].includes(request.rule))return;
        const r=c.cases?.find(e=>e.seed===request.seed);
        const changed=key===request.rule;
        if(!r||seek!==(changed?r.at:r.baseAt))return;
        const group=c.cases.filter(e=>fewer(e)===fewer(r));
        const i=group.indexOf(r);
        const open=(row,rule)=>watch(rule,{seed:row.seed,at:key===rule?row.at:row.baseAt},key);
        function play(rule,n){
            const current=request.rule===rule?' aria-current="true"':'';
            return '<a href="'+open(r,rule)+'"'+current+'>▶ '+routes[rule]+' <span>'+n+
                (n===1?' death':' deaths')+'</span></a>';
        }
        const next=group[(i+1)%group.length];
        const moment=r.floor?'F'+r.floor+' · First '+(key==='thread'?'thread':'flask')+
            ' at '+r.health+' HP':'Second departure';
        const step=group.length>1?'<a href="'+open(next,request.rule)+'" aria-label="Next pair, seed '+
            next.seed+'">Next pair →</a>':'';
        bar.innerHTML='<span><b>Seed '+r.seed+'</b> · '+moment+'</span>'+
            play(c.rule,r.before)+play(key,r.after)+'<span>'+(i+1)+' / '+group.length+
            (fewer(r)?' with fewer deaths':' with more deaths')+'</span>'+step;
        bar.hidden=false;
        return key;
    }
    function renderStudy(report){
        const {results,n}=report;
        const {normal,checkpoint,spring,mill,thread,council}=results;
        const difference=checkpoint.seconds-normal.seconds;
        $('routeFinding').textContent=n+' per route · Direct return '+clock(Math.abs(difference))+
            (difference<0?' longer':' shorter')+' on average';
        function count(key,side){
            const contrast=results[key].contrast;
            if(!contrast)return '—';
            const sample=contrast.cases?.find(r=>fewer(r)===(side==='fewer'));
            if(!sample)return contrast[side];
            const detail='Seed '+sample.seed+' · '+routes[contrast.rule]+' '+sample.before+' deaths → '+
                routes[key]+' '+sample.after;
            return '<a title="'+detail+'" aria-label="'+contrast[side]+' with '+side+' deaths. Watch '+detail+
                '" href="'+watch(key,sample,key)+'">'+contrast[side]+' ↗</a>';
        }
        $('supplyRows').innerHTML=Object.entries(routes).map(([key,name])=>{
            const r=results[key],c=r.contrast;
            const link='<a href="'+watch(key,r.sample)+'" title="Watch seed '+r.sample.seed+'">▶ '+name+'</a>';
            const civic=r.complete==null?['—','—','—','—','—','—','—']:[
                fmt(r.uses),fmt(r.spent),r.complete,fmt(r.population),fmt(r.employed),fmt(r.gdp),fmt(r.short)];
            const cells=[r.wins,r.clean,r.deaths,clock(r.seconds),c?routes[c.rule]:'—',
                count(key,'fewer'),count(key,'more'),...civic];
            return '<tr data-route="'+key+'"><th scope="row">'+link+'</th>'+
                cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
        }).join('');
        const clip=thread.contrast?.cases.find(fewer);
        const first=$('firstPair');
        if(clip){
            first.href=watch('thread',clip,'thread');
            first.textContent='Compare with and without thread ↗';
            first.hidden=false;
        }
        const pump=spring.population===mill.population?'the same average population':
            fmt(spring.population)+' residents with the cistern and '+fmt(mill.population)+' with the mill';
        $('supplyFinding').textContent='Deathless runs rose from '+council.clean+' with an empty pack to '+spring.clean+
            ' with a flask and '+thread.clean+' with thread. '+thread.users+' Rangers used thread '+thread.uses+
            ' times to recall to the stairs. Flask routes ended with '+pump+'. The cistern averaged '+fmt(spring.gdp)+
            ' GDP/day, the mill '+fmt(mill.gdp)+'.';
    }
    function setup(){
        const group=document.createElement('optgroup');
        group.label='Village choices';
        for(const [key,label] of Object.entries(CampaignPilot.routes))group.append(new Option(label,key));
        $('rule').append(group);
        if(root.supplyResults)renderStudy(root.supplyResults);
        else $('supplies').hidden=true;
        if(location.hash==='#supplies')$('supplies').open=true;
        let lastState,lastMonth,source;
        function render(sim,start){
            const v=sim.village,record=sim.run.heritage;
            if(!v){
                $('settlement').hidden=true;
                return;
            }
            const month=v.months.at(-1);
            if(source===v&&lastState===record&&lastMonth===month)return;
            source=v;lastState=record;lastMonth=month;
            const label=VillageLedger.items[record.pack]?.name||'Empty pack';
            const carry=label+' · '+record.credit+(record.credit===1?' credit':' credits');
            const help=VillageLedger.pending(record)>=0?'Vote on return':'Find an invention in a chest or from a guardian';
            const next=month?'Day '+month.day+' · '+month.population+' residents · '+month.employed+
                ' at work · '+fmt(month.gdp)+' GDP/day · '+month.shortDays+' days short of food':help;
            const uses=v.healed?' · +'+fmt(v.healed)+' HP':v.recalls?' · '+v.recalls+' recalls':'';
            $('townReadout').innerHTML='<b>Bellwick</b><span>'+next+'</span><span>'+carry+uses+'</span>';
            const nav=$('workLog');
            nav.replaceChildren();
            for(const [i,m] of v.months.entries()){
                const b=document.createElement('button');
                b.type='button';
                b.textContent=(i+1)+' · '+m.name;
                b.title='Replay day '+m.day+' · '+m.population+' residents · '+fmt(m.gdp)+' GDP/day';
                b.setAttribute('aria-label',m.name+'. '+b.title);
                b.style.setProperty('--production',Math.min(100,100*m.gdp/Math.max(...v.months.map(e=>e.gdp),1))+'%');
                b.onclick=()=>start(Math.max(0,m.time-1));
                nav.append(b);
            }
            if(month&&VillageLedger.pending(record)>=0)nav.append('Next vote ready');
            $('settlement').hidden=false;
        }
        return {render,pairPanel};
    }
    root.CampaignSupplies={setup};
})(globalThis);
