// Read-only snapshot. Each replay URL uses the same map seed and route
// selection as the report generator. The spectator keeps normal saves isolated.
(() => {
    'use strict';
    const data=window.homecomingResults;
    if(!data)return;
    const $=id=>document.getElementById(id);
    const pad=n=>String(n).padStart(2,'0');
    const pace=$('returnPace');
    const routes=[['nearest','Nearest chest'],['guarded','Ambush chest'],['guardian','Guardian']];
    const group=(set,id)=>id==='nearest'?set:set[id];
    const replay=(mode,target,seed,speed=pace.value)=>'./?opening=1&mission=home&pilot='+mode+'&target='+target+'&trial='+seed+(speed==='jog'?'&pace=jog':'')+'#playtest';
    const panel=$('return-trip'),select=$('returnSeed');
    for(let i=0;i<data.seeds;i++)select.append(new Option(pad(i),String(i)));
    const title={safe:'alive',retained:'fell after discovery',noFind:'fell before discovery',timeout:'timed out'};
    function render(){
        const rows=[];
        const set=pace.value==='jog'?data.jog:data;
        for(const [id,label] of routes){
            const results=group(set,id);
            for(const [key,who] of [['ranger','Active Ranger'],['spam','Arrow spam']]){
                const r=results[key];
                const cell=k=>{
                    const example=r.samples[k];
                    if(example==null||!r[k])return '<td>'+r[k]+'</td>';
                    const note=label+' · '+who+' · '+title[k]+' · Seed '+pad(example);
                    return '<td><a href="'+replay(key,id,example)+'" title="'+note+'" aria-label="'+r[k]+' '+note+'">'+r[k]+' ↗</a></td>';
                };
                rows.push('<tr><th scope="row">'+label+' · '+who+'</th>'+
                    '<td><a aria-label="Watch '+label+' · '+who+' · Seed '+pad(select.value)+'" href="'+replay(key,id,select.value)+'">▶ '+pad(select.value)+'</a></td>'+
                    cell('safe')+cell('retained')+cell('noFind')+cell('timeout')+
                    '<td>'+r.seconds.toFixed(1)+'s</td><td>'+r.damage.toFixed(1)+'</td><td>'+(r.returnDamage?.toFixed(1)??'—')+'</td></tr>');
            }
        }
        $('returnRows').innerHTML=rows.join('');
    }
    $('returnScore').textContent=data.ranger.safe+' / '+data.seeds+' returned alive · Nearest chest';
    const [cistern,mill]=data.projects;
    $('returnValue').textContent='In the playable village, the first month ends with '+cistern.businesses+' businesses and '+cistern.gdp.toFixed(2)+' GDP per day for the cistern, or '+mill.businesses+' businesses and '+mill.gdp.toFixed(2)+' for the mill. Both cover your first provision.';
    if(data.jog){
        $('paceLabel').hidden=false;
        const stamp=n=>Number.isFinite(n)?n.toFixed(1)+'s':'—';
        $('returnTiming').hidden=false;
        $('returnTiming').innerHTML='<h3>Active Ranger · Walk or jog back from the find?</h3>'+routes.map(([id,label])=>{
            const a=group(data,id).ranger,b=group(data.jog,id).ranger;
            return '<div><b>'+label+'</b><span>'+stamp(a.safeReturnSeconds)+' → '+stamp(b.safeReturnSeconds)+'</span>'+
                '<small>'+stamp(b.pairedSavedSeconds)+' saved · '+b.pairedSafe+' safe in both</small></div>';
        }).join('');
        // Equal totals can hide a different outcome on a particular map.
        const changes=[];
        for(const [id,label] of routes)for(const [key,who] of [['ranger','Active Ranger'],['spam','Arrow spam']]){
            const changed=group(data.jog,id)[key].changed;
            if(!changed.length)continue;
            const example=changed[0],n=example.seed;
            changes.push(label+' · '+who+' changed outcomes on '+changed.length+' seeds. Compare seed '+pad(n)+
                ' <a href="'+replay(key,id,n,'walk')+'">walking ('+title[example.walk]+')</a> and '+
                '<a href="'+replay(key,id,n,'jog')+'">jogging ('+title[example.jog]+')</a>.');
        }
        $('paceChanges').hidden=!changes.length;
        $('paceChanges').innerHTML=changes.join('<br>');
        if(new URLSearchParams(location.search).get('pace')==='jog')pace.value='jog';
        pace.onchange=()=>{
            const url=new URL(location.href);
            if(pace.value==='jog')url.searchParams.set('pace','jog');
            else url.searchParams.delete('pace');
            url.hash='return-trip';
            history.replaceState(null,'',url);
            render();
        };
    }
    select.onchange=render;
    render();
    function openHash(){
        if(location.hash==='#return-trip')panel.open=true;
    }
    window.addEventListener('hashchange',openHash);
    openHash();
})();
