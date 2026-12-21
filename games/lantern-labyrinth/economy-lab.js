(() => {
'use strict';
const $=id=>document.getElementById(id),E=BellwickEconomy,S=EconomyStudy;
const formats=[0,1,2].map(d=>new Intl.NumberFormat('en-US',{maximumFractionDigits:d}));
const fmt=(v,d=1)=>formats[d].format(Number(v.toFixed(d))||0);
const signed=(v,d=1)=>(Number(v.toFixed(d))>0?'+':'')+fmt(v,d);
const params=new URLSearchParams(location.search),preset=S.example(params.get('study')),stress=!!preset?.stress;
if(params.get('study')==='room'){EconomyRoom.open(params);return}
const labels={gdp:'Real GDP / day',perCapita:'GDP / person',population:'Residents',employment:'Employment',happiness:'Happiness',foodDays:'Bread supply',treasury:'Public gold',shortage:'Unmet bread',shortDays:'Shortage days',skipped:'Skipped actions',
    hardship:'Homes short',stockedShort:'Short with bread left',morningPrice:'Bread price',realWage:'Loaves / shift',wage:'Gold / shift',
    profit:'Owner dividend / day',privateGold:'Private gold',earnings:'Total dividends'};
const series=['gdp','perCapita','population','employment',...(stress?['wage','realWage','foodDays','hardship']:
    params.get('study')==='owner'?['wage','profit','treasury','privateGold']:['happiness','foodDays','shortage','treasury'])];
const units={employment:'%',foodDays:' d',hardship:'%',stockedShort:'%'};
const projects=E.actions.filter(a=>a.kind!=='Reinvest');
const actions=new Map(E.actions.map(a=>[a.key,a]));
const describe=p=>p.slice().sort((a,b)=>a.day-b.day).map(e=>'D'+e.day+' '+(e.key==='tax'?Math.round(e.value*100)+'% tax':actions.get(e.key).name+(e.value===false?' off':''))).join(' · ')||'No intervention';
const view=EconomyVillage.create($('town'));
let plan=[],reference=[],state,control,history,base,skipped,selected='gdp',running=true,worker,credit=0;
let limit=365,stopAt=0,weather='dry',period=1,study;
for(const link of document.querySelectorAll('.studies a')){
    if(link.hash==='#method')link.onclick=()=>{$('method').open=true};
    if(!link.getAttribute('href').startsWith('#')&&link.search===(preset?'?study='+params.get('study'):''))link.setAttribute('aria-current','page');
}
const forced=()=>stress&&weather==='dry';
for(const [key,name] of Object.entries(labels)){
    if(!['shortDays','skipped'].includes(key))$('series').add(new Option(name,key));
}
$('series').onchange=()=>{selected=$('series').value;paint()};
for(let n=0;n<100;n++)$('seed').add(new Option(String(n),n));
$('seed').value=/^(0|[1-9]\d?)$/.test(params.get('seed'))?params.get('seed'):'1';
for(const key of series){
    const b=document.createElement('button');
    b.innerHTML=labels[key]+'<b></b><small></small>';
    b.onclick=()=>{selected=key;paint()};
    $('metrics').append(b);
}
for(const a of projects){
    const b=document.createElement('button');
    b.innerHTML='<i></i><b>'+a.name+'</b><span>'+a.description+'</span>';
    b.onclick=()=>project(a.key);
    $('actions').append(b);
}
function project(key){add({key,value:!state.done[key]})}
function play(on){
    if(state.day>=stopAt)stopAt=0;
    running=on&&state.day<limit;
    $('play').textContent=running?'Pause':'Play';
    credit=0;
}
function schedule(s,entries){
    for(const entry of entries)if(entry.day===s.day&&!S.apply(s,entry))skipped++;
}
function sample(){
    history[state.day]=S.observe(state);
    base[state.day]=S.observe(control);
}
function advance(n){
    const end=stopAt||limit;
    for(let i=0;i<n&&state.day<end;i++){
        S.advance(state,forced());S.advance(control,forced());
        schedule(state,plan);schedule(control,reference);sample();
    }
    if(state.day===end)play(false);
}
function invalidate(){
    worker?.terminate();worker=null;
    study=null;
    $('test').textContent='Run 100 pairs';
    $('results').hidden=true;
    $('status').textContent='Compare your decisions with the reference on 100 matched village seeds.';
    if(stress)showStudy();
}
function rebuild(day,keepResults=false){
    if(!keepResults)invalidate();
    skipped=stopAt=0;
    limit=Math.max(365,day);
    state=E.create(+$('seed').value);control=E.create(state.seed);
    history=[];base=[];
    schedule(state,plan);schedule(control,reference);
    sample();advance(day);paint();
}
function add(entry){
    if(state.day>365)return;
    if(!S.apply(state,entry))return;
    plan.push({...entry,day:state.day});
    sample();invalidate();paint();
}
$('play').onclick=()=>play(!running);
$('reset').onclick=()=>{plan=[];rebuild(0);play(false)};
$('seed').onchange=()=>rebuild(state.day,true);
$('advance').onclick=()=>{play(false);advance(1);paint()};
$('month').onclick=()=>{play(false);advance(30);paint()};
$('undo').onclick=()=>{plan.pop();rebuild(state.day)};
$('pin').onclick=()=>{reference=plan.slice();rebuild(state.day)};
$('clear').onclick=()=>{reference=[];rebuild(state.day)};
const tax=$('tax'),taxLabel=document.querySelector('output[for=tax]');
tax.oninput=()=>{taxLabel.value=tax.value+'%'};
tax.onchange=()=>add({key:'tax',value:tax.value/100});
function chart(){
    const seriesValues=history.concat(base).map(x=>x[selected]);
    const lo=Math.floor(Math.min(...seriesValues)),hi=Math.max(lo+1,Math.ceil(Math.max(...seriesValues)));
    const x=day=>54+625*day/Math.max(state.day,14),y=value=>119-104*(value-lo)/(hi-lo);
    const path=rows=>rows.map(row=>x(row.day).toFixed(1)+','+y(row[selected]).toFixed(1)).join(' ');
    let svg='';
    const dry=S.periods[1];
    if(forced()&&state.day>=dry.first){
        const width=x(Math.min(state.day,dry.last))-x(dry.first-1);
        svg+='<rect x="'+x(dry.first-1)+'" y="14" width="'+width+'" height="105" fill="#cf8e4330"><title>Dry weeks · Days '+dry.first+'–'+dry.last+'</title></rect>';
    }
    for(const value of [hi,(hi+lo)/2,lo]){
        svg+='<text x="46" text-anchor="end" y="'+(y(value)+4)+'" fill="#a3bbc2">'+fmt(value)+'</text><path d="M54 '+y(value)+'H679" stroke="#324855"/>';
    }
    for(const day of new Set([...plan,...reference].map(e=>e.day))){
        if(day<=state.day)svg+='<path d="M'+x(day)+' 14v105" stroke="#bd9ce5" stroke-dasharray="2 3"><title>Decision on day '+day+'</title></path>';
    }
    for(const [rows,color,dash] of [[history,'#8ce1c4',''],[base,'#f6cf8a','5 4']]){
        svg+='<polyline fill="none" stroke="'+color+'" stroke-width="2" stroke-dasharray="'+dash+'" points="'+path(rows)+'"/>';
    }
    for(const day of [0,Math.round(Math.max(14,state.day)/2),Math.max(14,state.day)]){
        svg+='<text x="'+x(day)+'" y="140" fill="#a3bbc2" text-anchor="'+(day===0?'start':'end')+'">Day '+day+'</text>';
    }
    $('chart').innerHTML=svg;
    $('series').value=selected;
    $('chart').setAttribute('aria-label',labels[selected]+' to day '+state.day+', plan '+fmt(history[state.day][selected],2)+' and reference '+fmt(base[state.day][selected],2));
    $('refLabel').textContent=reference.length?'Reference':'No projects';
}
function paint(){
    const s=state,v=history[s.day],c=base[s.day];
    $('day').textContent=(stress?'Seed '+s.seed+' · ':'')+'Day '+s.day;
    $('role').textContent=s.role;
    $('funds').textContent=fmt(v.treasury,0)+' public gold';
    $('weather').textContent=stress?'· '+(s.weather===.43?'Dry week':'Weather '+fmt(s.weather*100,0)+'%')+(skipped?' · Missed decision':''):'';
    window.EconomyBooks?.render(s,project,s.day<=365);
    $('capacity').textContent=s.housing+' beds · '+v.businesses+' businesses';
    $('trade').textContent='Net trade '+signed(s.trade)+' gold';
    $('caption').textContent=stress&&v.day?v.hungryHomes?
        v.hungryHomes+' of '+v.householdsToday+' homes went short.'+(v.stockedShort?' Bread remained on the shelves.':' The shelves were bare.'):
        'All '+v.householdsToday+' households could buy their bread.':s.role==='Leader'?'The council seal bears your family mark.':s.done.loom?'The loom weaves a street Bellwick has yet to build.':s.done.irrigation?'Water runs uphill. The barley fields turn green overnight.':'The well floor gives way. A dry stair curls under Bellwick.';
    series.forEach((key,i)=>{
        const b=$('metrics').children[i],d=['perCapita','realWage','wage','profit'].includes(key)?2:1;
        b.setAttribute('aria-pressed',selected===key);
        b.children[0].textContent=fmt(v[key],d)+(units[key]||'');
        b.children[1].textContent=signed(v[key]-c[key],d)+' vs ref';
    });
    projects.forEach((a,i)=>{
        const b=$('actions').children[i],reason=E.canAct(s,a.key);
        b.disabled=!!reason||s.day>365;
        b.title=reason||a.description;
        b.classList.toggle('built',!!s.done[a.key]);
        if(a.kind==='Policy')b.setAttribute('aria-pressed',!!s.done[a.key]);
        b.firstChild.textContent=s.done[a.key]?(a.kind==='Policy'?'On':'✓'):(a.cost?a.cost+(a.kind==='Enterprise'?' private':' public'):a.kind==='Policy'?'Off':'Explore');
    });
    tax.disabled=s.day>365;
    if(document.activeElement!==tax){tax.value=Math.round(s.tax*100);taxLabel.value=tax.value+'%'}
    $('advice').textContent=s.role==='Adventurer'?'Invest in a bakery or sawmill to become an entrepreneur.':s.role==='Entrepreneur'?'Reach 24 residents to unlock public works and policies.':'Council unlocked · Gold funds public works and daily policy costs.';
    $('diagnosis').textContent=v.stockedShort?'Bread remained at '+fmt(v.morningPrice,2)+' gold per loaf. Check household cash and jobs.':v.shortage>.001?'Shortfall of '+fmt(v.shortage)+' loaves today. Check grain and baking jobs.':
        v.population>=v.capacity?'Settlement limit reached. New infrastructure can raise capacity.':
        v.population>=v.housing?'Housing full. Cottage construction needs timber and investment.':
        v.day>0&&v.employed<v.workers?(v.workers-v.employed)+' workers idle. Check stock and demand.':'Room for '+(v.housing-v.population)+' more residents.';
    $('goods').innerHTML=s.goods.map(g=>'<tr><td>'+g.name+'</td>'+[g.shops,g.workers,g.produced,g.demand,g.used,g.imports,g.exports,g.stock,g.price].map(n=>'<td>'+fmt(n,2)+'</td>').join('')+'</tr>').join('');
    $('events').innerHTML=s.events.slice(0,12).map(e=>'<div><b>Day '+e.day+'</b>'+e.text+'</div>').join('');
    $('undo').disabled=$('pin').disabled=!plan.length;
    $('clear').disabled=!reference.length;
    $('advance').disabled=$('month').disabled=$('play').disabled=s.day>=limit;
    $('plan').textContent='Plan · '+describe(plan);
    $('reference').textContent='Reference · '+describe(reference)+(skipped?' · '+skipped+' skipped on this seed':'');
    chart();
}

function csv(name,rows){
    const url=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\n')],{type:'text/csv'}));
    const a=document.createElement('a');
    a.href=url;a.download=name+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('csv').onclick=()=>{
    const fields=Object.keys(history[0]);
    csv('bellwick-'+state.seed,[['seed','arm',...fields,'decisions'],...[history,base].flatMap((rows,i)=>rows.map(x=>[
        state.seed,i?'reference':'plan',...fields.map(k=>x[k]),describe((i?reference:plan).filter(e=>e.day===x.day))
    ]))]);
};
function results({metrics,pairs},days){
    $('pairs').innerHTML=Object.entries(metrics).map(([k,m])=>'<tr><td>'+labels[k]+'</td>'+
        [fmt(m.plan,2),fmt(m.control,2),signed(m.delta,2),signed(m.low,2)+' to '+signed(m.high,2),m.higher+' / '+m.lower].map(n=>'<td>'+n+'</td>').join('')+'</tr>').join('');
    $('summary').textContent='Day '+days+' · GDP per person rose in '+metrics.perCapita.higher+' villages and fell in '+metrics.perCapita.lower+'. Bread shortages increased in '+metrics.shortDays.higher+'.';
    const inspect=$('inspect');
    inspect.replaceChildren('Inspect day '+days);
    const cases=[['Largest gain per person','perCapita',1],['Smallest gain per person','perCapita',-1],['Most extra shortage days','shortDays',1]];
    if([...plan,...reference].some(p=>actions.get(p.key)?.kind==='Reinvest')){
        $('summary').textContent+=' Owners finished with more cash in '+metrics.privateGold.higher+' villages and less in '+metrics.privateGold.lower+'.';
        cases.splice(0,2,['Best private return','privateGold',1],['Worst private return','privateGold',-1]);
    }
    for(const [label,key,sign] of cases){
        const score=p=>sign*(p.a[key]-p.b[key]);
        const example=pairs.reduce((best,p)=>score(p)>score(best)?p:best);
        const button=document.createElement('button');
        button.textContent=label+' · Seed '+example.seed;
        button.onclick=()=>{
            play(false);$('seed').value=example.seed;
            selected=key==='shortDays'?'shortage':key;
            rebuild(days,true);
            window.scrollTo(0,0);
        };
        inspect.append(button);
    }
    $('results-title').textContent=(stress?(forced()?'Four dry weeks':'Usual weather')+' · ':'')+'Day '+days+' results';
    $('results').hidden=false;
    $('status').textContent='100 pairs complete · Results below ↓';
    $('download').onclick=()=>csv('bellwick-pairs',[['seed','arm','days','weather',...Object.keys(metrics),'schedule'],...pairs.flatMap(({seed,a,b})=>[[seed,'plan',days,forced()?'dry':'usual',...Object.values(a),describe(plan)],[seed,'reference',days,forced()?'dry':'usual',...Object.values(b),describe(reference)]])]);
}
$('test').onclick=()=>{
    if(worker){invalidate();return}
    if(!plan.length&&!reference.length){
        $('status').textContent='Choose a project or adjust the tax rate to test a change.';
        if(stress)showStudy();
        return;
    }
    play(false);invalidate();
    const days=Math.max(180,...[...plan,...reference].map(e=>e.day+30));
    $('status').textContent='Running 100 pairs…';
    $('test').textContent='Cancel';
    const finish=message=>{
        worker?.terminate();worker=null;$('test').textContent='Run 100 pairs';
        if(message)$('status').textContent=message;
        if(stress)showStudy();
    };
    function receive(data){
        if(data.result){
            if(stress)study={...data.result,days};
            else results(data.result,days);
            finish();
        }else{
            $('status').textContent=data.progress+' / 100 pairs';
            if(stress)$('stress-status').textContent=$('status').textContent;
        }
    }
    if(stress)showStudy();
    const job={plan,reference,days,stress};
    if(location.protocol!=='file:'&&typeof Worker==='function'){
        try{
            const active=worker=new Worker('economy-worker.js?v=2');
            active.onmessage=({data})=>{if(worker===active)receive(data)};
            active.onerror=()=>{if(worker===active)finish('Trials unavailable. Reload and retry on the local server.')};
            active.postMessage(job);
            return;
        }catch{worker?.terminate()}
    }
    // Browsers can prohibit local file workers. Keep playback and Cancel
    // responsive by scheduling five complete matched seeds at a time.
    const it=S.batches(job);
    let timer;
    const local=worker={terminate(){clearTimeout(timer)}};
    function tick(){
        if(worker!==local)return;
        const row=it.next();
        if(row.done)receive({result:row.value});
        else{receive({progress:row.value});timer=setTimeout(tick,0)}
    }
    timer=setTimeout(tick,0);
};
function setupStudy(){
    $('stress').hidden=false;
    selected='hardship';
    $('speed').value='4';
    for(const [i,p] of S.periods.entries()){
        const b=document.createElement('button');
        b.textContent=p.name+' · '+p.first+'–'+p.last;
        b.onclick=()=>{
            period=i;play(false);
            rebuild(p.last,true);showStudy();
        };
        $('periods').append(b);
    }
    for(const [i,key] of ['dry','usual'].entries()){
        $('climate').children[i].onclick=()=>{
            weather=key;play(false);
            rebuild(state.day,true);showStudy();
        };
    }
    $('stress-test').onclick=()=>$('test').click();
    $('stress-csv').onclick=()=>{
        const fields=Object.keys(study.windows[0].dry.metrics);
        const rows=[['seed','arm','weather','firstDay','lastDay',...fields,'schedule']];
        study.windows.forEach((group,i)=>{
            const {first,last}=S.periods[i];
            for(const key of ['dry','usual'])for(const {seed,a,b} of group[key].pairs){
                rows.push([seed,'plan',key,first,last,...fields.map(k=>a[k]),describe(plan)]);
                rows.push([seed,'reference',key,first,last,...fields.map(k=>b[k]),describe(reference)]);
            }
        });
        csv('bellwick-dry-season',rows);
    };
}
function showStudy(){
    const shared=reference.length===1&&reference[0].key==='bakery'&&reference[0].day===0&&plan.length===2&&
        plan[0]===reference[0]&&plan[1].day===42&&['road','reserve'].includes(plan[1].key);
    $('question').textContent=shared?'Both villages open a bakery. On day 42 the plan tries to fund '+
        (plan[1].key==='reserve'?'a food reserve.':'a trade road.'):'Plan · '+describe(plan)+' vs '+describe(reference);
    for(const [i,b] of [...$('periods').children].entries())b.setAttribute('aria-pressed',i===period);
    for(const [i,b] of [...$('climate').children].entries())b.setAttribute('aria-pressed',(i===0)===forced());
    $('comparison').hidden=$('stress-csv').hidden=$('long-run').hidden=!study;
    $('stress-test').textContent=$('test').textContent;
    $('watch').replaceChildren();
    $('finding').textContent='';
    if(!study){$('stress-status').textContent=$('status').textContent;return}

    const group=study.windows[period],{metrics,pairs}=group[weather];
    const skippedPairs=pairs.filter(p=>p.a.skipped||p.b.skipped).length;
    const h=metrics.hardship;
    $('stress-status').textContent='Hardship rose in '+h.higher+' villages, fell in '+h.lower+' and held steady in '+(100-h.higher-h.lower)+'. '+
        (skippedPairs?'Includes '+skippedPairs+' pairs with missed decisions.':'Every decision went through.');
    $('finding').textContent=h.plan<.005?'The plan met nearly all bread demand.':
        'Under the plan, '+fmt(metrics.stockedShort.plan)+'% of household-days ran short with bread still on the shelf. A shift bought '+
        fmt(metrics.realWage.plan,2)+' loaves vs '+fmt(metrics.realWage.control,2)+' in the reference.';
    const columns=$('comparison').querySelectorAll('th'),climate=forced()?'dry':'usual';
    columns[1].textContent='Plan · '+climate;
    columns[2].textContent='Ref · '+climate;
    $('effects').innerHTML=['hardship','foodDays','morningPrice','wage','realWage','employment','gdp','perCapita'].map(key=>{
        const v=metrics[key],dry=group.dry.metrics[key].delta,usual=group.usual.metrics[key].delta;
        const unit=units[key]||'';
        const values=[fmt(v.plan,2)+unit,fmt(v.control,2)+unit,signed(dry,2),signed(usual,2),signed(dry-usual,2)];
        return '<tr><td>'+labels[key]+'</td>'+values.map(n=>'<td>'+n+'</td>').join('')+'</tr>';
    }).join('');
    // The replay uses the original action log and weather. Stop exactly on
    // the last observation so the displayed data can be checked against CSV.
    const span=S.periods[period];
    function replay(label,seed){
        const b=document.createElement('button');
        b.textContent=label;
        b.onclick=()=>{
            if(seed!==undefined)$('seed').value=seed;
            selected='hardship';
            rebuild(span.first-1,true);stopAt=span.last;play(true);
            $('metrics').scrollIntoView({block:'start'});
        };
        $('watch').append(b);
    }
    replay('Watch days '+span.first+'–'+span.last);
    const gap=p=>p.a.hardship-p.b.hardship;
    if(h.higher)replayExtreme('Biggest rise',1);
    if(h.lower)replayExtreme('Biggest fall',-1);
    function replayExtreme(label,sign){
        const {seed}=pairs.reduce((best,p)=>sign*gap(p)>sign*gap(best)?p:best);
        replay(label+' · Seed '+seed,seed);
    }
    results(study[weather],study.days);
}
let last=0,drawn=0,updated=0,clock=0,dirty=false;
function drawVillage(){
    view.draw({...history[state.day],done:state.done},clock);
}
const inView=LabView.watch($('town'),drawVillage);
function frame(now){
    const dt=Math.min(.1,(now-last)/1000);last=now;
    if(!document.hidden){
        if(running){
            clock+=dt;
            credit+=dt*Number($('speed').value);
            if(credit>=1){
                const days=Math.floor(credit);credit-=days;
                advance(days);dirty=true;
            }
        }
        if(dirty&&(now-updated>200||!running)){paint();updated=now;dirty=false}
        if(inView()&&now-drawn>=1000/24&&(running||dirty||now-drawn>=300)){
            drawVillage();
            drawn=now;
        }
    }
    requestAnimationFrame(frame);
}
if(preset){
    ({plan,reference}=preset);
    if(stress)setupStudy();
    if(params.get('study')==='owner')selected='privateGold';
    rebuild(stress?S.periods[period].last:preset.day);
    $('test').click();
}else rebuild(0);
requestAnimationFrame(frame);
})();
