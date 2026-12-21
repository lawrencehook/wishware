(() => {
    'use strict';
    const $=id=>document.getElementById(id);
    const {beats}=KingdomStory;
    const metrics={population:'Residents',gdp:'GDP / day',capita:'GDP / person',productivity:'GDP / shift',happy:'Happiness',
        trade:'Net trade',treasury:'Treasury',bread:'Bread price',cloth:'Cloth price',shortage:'Shortage days (total)',
        flask:'Flask cost',thread:'Thread cost'};
    const keys=Object.keys(metrics);
    const focus=['trade','bread','cloth','treasury','productivity'];
    const query=new URLSearchParams(location.search);
    let plan=/^[01]{5}$/.test(query.get('plan'))?query.get('plan'):'00000';
    if(['30','90','150','180','365'].includes(query.get('days')))$('horizon').value=query.get('days');
    let report,worker,active=0,metric=focus[0],ordered=[];
    const title=(code,n)=>beats[n].choices[+code[n]][0];
    const visit=code=>'./?homecoming=5&built='+code+'#playtest';
    const format=v=>(+v.toFixed(2)||0).toLocaleString('en-US',{maximumFractionDigits:2});
    const diff=v=>{
        const rounded=+v.toFixed(2);
        return '<td class="'+(rounded>0?'pos':rounded<0?'neg':'same')+'">'+(rounded>0?'+':'')+format(v)+'</td>';
    };
    const display=v=>(+v.toFixed(2)>0?'+':'')+format(v);
    for(const key of keys)$('metric').add(new Option(metrics[key],key));
    for(let i=0;i<100;i++)$('seed').add(new Option(i,i));
    const controls=beats.map((b,i)=>{
        const article=document.createElement('article');
        article.innerHTML='<h3><b>F'+(i+1)+'</b>'+b.label+'</h3>';
        const buttons=b.choices.map(([label],side)=>{
            const button=document.createElement('button');
            button.textContent=label;
            button.title=HeritageEconomy.incentive(i,side);
            button.onclick=()=>{
                if(+plan[i]===side){if(report)selectRow(i);return}
                plan=plan.slice(0,i)+side+plan.slice(i+1);
                active=i;metric=focus[i];
                refresh();
            };
            article.append(button);
            return button;
        });
        $('choices').append(article);
        return buttons;
    });
    $('columns').innerHTML='<tr><th>Switch to</th>'+Object.values(metrics).map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr>';
    function table(){
        const base=report.rows[0].stats;
        $('outcomes').innerHTML='<tr><th scope="row">Your plan · Mean</th>'+
            keys.map(k=>'<td>'+format(base[k].baseline)+'</td>').join('')+'</tr>'+
            report.rows.map(({index,plan,stats})=>
                '<tr><th scope="row"><button>F'+(index+1)+' · '+title(plan,index)+'</button></th>'+
                keys.map(k=>diff(stats[k].delta)).join('')+'</tr>').join('');
        report.rows.forEach((row,i)=>{
            $('outcomes').children[i+1].onclick=()=>selectRow(i);
        });
        selectRow(active);
    }
    function selectRow(i){
        active=i;
        report.rows.forEach((row,index)=>{
            const tr=$('outcomes').children[index+1];
            tr.toggleAttribute('data-selected',i===index);
            tr.querySelector('button').setAttribute('aria-pressed',String(i===index));
        });
        const alt=report.rows[i].plan;
        $('turn').textContent=beats[i].label+' · '+title(alt,i);
        $('alternate').href=visit(alt);
        $('reasons').innerHTML=[plan,alt].map((code,j)=>
            '<p><b>'+(j?'Switch':'Your plan')+'</b>'+HeritageEconomy.incentive(i,+code[i])+'</p>').join('');
        $('metric').value=metric=focus[i];
        distribution();
    }
    function campaign(row){
        $('campaign').hidden=!report.months.length;
        if(!report.months.length)return;
        $('change').textContent='Day '+(1+active*30)+' · '+title(plan,active)+' → '+title(row.plan,active);
        const fields=['shortageThisMonth','shortage','population','gdp','treasury'];
        const extra=fields.includes(metric)?'trade':metric;
        fields.push(extra);
        $('monthlyMetric').textContent=metrics[extra];
        $('months').innerHTML=report.months.map((before,i)=>{
            const after=row.months[i];
            const cells=fields.map(k=>{
                const a=format(before[k]),b=format(after[k]);
                if(a===b)return '<td>'+a+'</td>';
                return '<td title="Change '+display(after[k]-before[k])+'">'+a+' <span>→</span> <b>'+b+'</b></td>';
            }).join('');
            return '<tr'+(i===active?' data-switch':'')+'><th scope="row">F'+(i+1)+' · '+(i*30+1)+'–'+(i*30+30)+
                '</th><td class="project">'+title(row.plan,i)+'</td>'+cells+'</tr>';
        }).join('');
    }
    function distribution(){
        const row=report.rows[active],stats=row.stats[metric];
        campaign(row);
        ordered=row.values.map((values,i)=>({seed:i,delta:values[metric]-report.baseline[i][metric]}))
            .sort((a,b)=>a.delta-b.delta);
        $('range').textContent='Middle 80% · '+display(stats.low)+' to '+display(stats.high);
        $('means').textContent='Mean across 100 villages · '+format(stats.baseline)+' → '+
            format(stats.alternative)+' ('+display(stats.delta)+')';
        $('counts').innerHTML='<button id="low">Lowest '+display(ordered[0].delta)+'</button><span>'+
            stats.higher+' higher · '+(report.seeds-stats.higher-stats.lower)+' tied · '+stats.lower+
            ' lower</span><button id="high">Highest '+display(ordered.at(-1).delta)+'</button>';
        $('low').onclick=()=>inspect(ordered[0].seed);
        $('high').onclick=()=>inspect(ordered.at(-1).seed);
        $('typical').onclick=()=>inspect(ordered[49].seed);
        $('typical').click();
    }
    function inspect(seed){
        $('seed').value=String(seed);
        const a=report.baseline[seed],b=report.rows[active].values[seed];
        $('detail').innerHTML=keys.map(key=>
            '<tr><th scope="row">'+metrics[key]+'</th><td>'+format(a[key])+'</td><td>'+
            format(b[key])+'</td>'+diff(b[key]-a[key])+'</tr>').join('');
        const low=Math.min(0,ordered[0].delta),high=Math.max(0,ordered.at(-1).delta);
        const y=n=>high===low?49:8+(high-n)*82/(high-low);
        const zero=y(0);
        $('distribution').innerHTML='<path d="M0 '+zero+'h600" stroke="#6d8999"/>'+
            ordered.map(({seed:i,delta},rank)=>{
                const color=i===seed?'#fff5d2':delta>0?'#61bfae':delta<0?'#d79968':'#587684';
                const at=y(delta);
                return '<rect x="'+(rank*6+1)+'" y="'+Math.min(at,zero)+'" width="4" height="'+
                    Math.max(1,Math.abs(at-zero))+'" fill="'+color+'"><title>Seed '+i+
                    ' · '+display(delta)+'</title></rect>';
            }).join('')+
            '<circle cx="'+(ordered.findIndex(r=>r.seed===seed)*6+3)+'" cy="'+y(b[metric]-a[metric])+'" r="3.5" fill="#fff5d2"/>';
    }
    $('distribution').onclick=e=>{
        const bounds=$('distribution').getBoundingClientRect();
        const index=Math.min(99,Math.max(0,Math.floor(100*(e.clientX-bounds.left)/bounds.width)));
        inspect(ordered[index].seed);
    };
    $('seed').onchange=()=>inspect(+$('seed').value);
    $('previewseed').onclick=()=>inspect(1);
    $('metric').onchange=()=>{metric=$('metric').value;distribution()};
    $('download').onclick=()=>{
        if(!report)return;
        const lines=[['plan','alternative','floor','days','seed',...keys.flatMap(k=>[k+'_plan',k+'_alternative',k+'_delta'])]];
        for(const row of report.rows)row.values.forEach((b,seed)=>{
            const a=report.baseline[seed];
            lines.push([report.plan,row.plan,row.index+1,report.days,seed,...keys.flatMap(k=>[a[k],b[k],b[k]-a[k]])]);
        });
        const file=new Blob([lines.map(line=>line.join(',')).join('\n')],{type:'text/csv'});
        const a=document.createElement('a');
        a.download='bellwick-'+report.plan+'-'+report.days+'d.csv';
        a.href=URL.createObjectURL(file);
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
    function refresh(){
        worker?.terminate();worker=null;report=null;
        const days=+$('horizon').value;
        $('download').disabled=$('comparison').hidden=true;
        $('visit').href=visit(plan);
        $('previewseed').hidden=days!==150;
        $('timing').textContent=days===150?'One project every 30 days, in floor order.':'All five projects start on day zero.';
        $('status').textContent='Simulating 100 matched villages…';
        controls.forEach((buttons,i)=>buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===+plan[i]))));
        const pace=new URLSearchParams(location.search).get('pace')==='jog' ? '&pace=jog' : '';
        history.replaceState(null,'','?plan='+plan+'&days='+days+pace+location.hash);
        const fail=()=>{$('status').textContent='Could not start the trials. Open this page on the local server and reload.'};
        try{
            const next=new Worker('heritage-report.js');
            worker=next;
            next.onerror=()=>{if(next===worker){next.terminate();worker=null;fail()}};
            next.onmessage=({data})=>{
                if(next!==worker)return;
                if(data.progress){$('status').textContent=data.progress+' / 100 matched villages';return}
                next.terminate();worker=null;
                report=data.result;
                table();
                $('download').disabled=$('comparison').hidden=false;
                $('status').textContent='5 switches · 100 pairs each · Day '+days;
            };
            next.postMessage({plan,days});
        }catch{fail()}
    }
    $('horizon').onchange=refresh;
    refresh();
})();
