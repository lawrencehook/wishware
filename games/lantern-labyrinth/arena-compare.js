// Fixed schedules across revisions. Run workers sequentially to leave the scene responsive.
(() => {
'use strict';
const keys=['1v1','2v2','3v3','5v5','1v3','Hero'],labels=[...keys.slice(0,4),'Elite','Mob','vs hero'];
const seed=19;
let boards=[],times=[],running=false,progress='',host,watch,selection=null,sort=2,metric='elo',primary=true,search='',stage='';
const $=id=>host.querySelector('#'+id);
const n=id=>ArenaUI.name(id);
const pic=id=>ArenaUI.portrait(id);
const count=r=>r.wins+r.losses;
const pct=r=>(100*r.wins/count(r)).toFixed(1)+'%';
const format=r=>metric==='elo'?r.elo:metric==='rate'?pct(r):r.position;
const indexes=[];
function index(rows){
    return new Map(rows.map((r,i)=>[r.id,{...r,position:i+1}]));
}
function benchmark(){
    if(running)return;
    running=true;
    boards=[];times=[];indexes.length=0;
    const start=performance.now();
    function next(i){
        if(i===keys.length){
            running=false;
            progress='Total '+((performance.now()-start)/1000).toFixed(2)+'s · '+boards.reduce((sum,b)=>sum+b.total,0).toLocaleString()+' battles';
            render();
            return;
        }
        const key=keys[i],before=performance.now();
        progress='Running '+key+'…';
        status();
        let worker;
        function failed(){
            worker?.terminate();running=false;
            progress='Could not run '+key+'. Retry with Run again.';
            render();
        }
        try{
            worker=new Worker(i===0?'arena-worker.js':i===5?'arena-hero-worker.js':'arena-team-worker.js');
            worker.onerror=failed;
            worker.onmessage=({data})=>{
                if(data.done<data.total){
                    progress=key+' · '+data.done.toLocaleString()+' / '+data.total.toLocaleString();
                    status();return;
                }
                worker.terminate();
                times.push(key+' '+((performance.now()-before)/1000).toFixed(2)+'s');
                boards.push(data);
                if(i!==5)indexes.push(index(data.rows));
                if(i===4||i===5)indexes.push(index(data.mobs));
                next(i+1);
            };
            worker.postMessage({seed,format:key,games:100});
        }catch{failed()}
    }
    next(0);
}
function status(){
    const el=$('timings');
    if(el)el.textContent=[progress,...times].join('  ·  ');
}
function render(){
    host.innerHTML='<div id="compareBody"><div id="timings"></div><div id="tools"></div><div id="comparison"></div></div>';
    status();
    if(running)return;
    $('tools').innerHTML='<div class="row"><span>100 trials per form</span><button id="again">Run again</button><small>Seed 19</small></div>';
    $('again').onclick=()=>{benchmark();render()};
    if(indexes.length!==labels.length)return;
    if(selection!==null)return detail(selection);
    $('comparison').innerHTML='<div class="row"><label><input id="only" type="checkbox"> Primaries</label>'+
        '<input type="search" id="search" placeholder="Find a monster" aria-label="Find a monster">'+
        '<select id="evolution" aria-label="Evolution"><option value="">All ranks</option>'+[1,2,3,4,5].map(i=>'<option value="'+i+'">Rank '+i+'</option>').join('')+'</select>'+
        '<select id="measure" aria-label="Measure"><option value="elo">Elo</option><option value="rate">Win rate</option><option value="position">League position</option></select></div>'+
        '<p>Choose a column to sort or a monster for team stats and replays. Each format ranks all 185 forms separately. Teal highlights a climb of 20+ places from duels.</p>'+
        '<div id="matrix"></div><p>All 17,020 duels. Sampled teams give each form '+indexes.slice(1).map((m,i)=>count(m.get(0))+' in '+labels[i+1]).join(', ')+
        '. Elite and Mob score opposite sides of 1v3 with 3× health and 2.25× damage for the elite. The last column rates trios against the AI adventurer. Small samples are exploratory.</p>';
    $('only').checked=primary;$('measure').value=metric;$('search').value=search;$('evolution').value=stage;
    $('only').onchange=e=>{primary=e.target.checked;matrix()};
    $('measure').onchange=e=>{metric=e.target.value;matrix()};
    $('search').oninput=e=>{search=e.target.value;matrix()};
    $('evolution').onchange=e=>{stage=e.target.value;matrix()};
    matrix();
}
function matrix(){
    const picks=ArenaUI.primaries();
    const ids=[...indexes[sort].keys()].filter(id=>(!primary||picks.includes(Math.floor(id/5)+1))&&
        (!stage||id%5+1===+stage)&&n(id).toLowerCase().includes(search.toLowerCase()));
    if(metric==='elo')ids.sort((a,b)=>indexes[sort].get(b).elo-indexes[sort].get(a).elo);
    if(metric==='rate'){
        const board=indexes[sort];
        ids.sort((a,b)=>board.get(b).wins/count(board.get(b))-board.get(a).wins/count(board.get(a)));
    }
    const body=ids.map(id=>'<tr><td><button data-form="'+id+'">'+pic(id)+' '+n(id)+'</button></td>'+indexes.map((board,i)=>{
        const row=board.get(id),diff=indexes[0].get(id).position-row.position;
        return '<td class="'+(diff>=20?'jump':diff<=-20?'drop':'')+'" title="#'+row.position+' · '+row.wins+' wins · '+row.losses+' losses">'+format(row)+'</td>';
    }).join('')+'</tr>').join('');
    $('matrix').innerHTML='<table><thead><tr><th>Monster</th>'+labels.map((label,i)=>'<th><button class="'+(sort===i?'order':'')+'" data-order="'+i+'">'+label+'</button></th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>'+(ids.length?'':'No matching forms.');
    $('matrix').onclick=e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.dataset.order!==undefined){sort=+b.dataset.order;matrix()}
        else{selection=+b.dataset.form;render()}
    };
}
function detail(id){
    const target=$('comparison'),replays=[];
    function replay(m,label='Watch'){
        replays.push(m);
        return '<button data-view="'+(replays.length-1)+'">'+label+'</button>';
    }
    const num=v=>v==null?'–':v.toFixed(1);
    target.innerHTML='<button id="back">← All forms</button><h3>'+pic(id)+' '+n(id)+'</h3>'+
        '<p>Per fight averages. Control, time targeted and survival are measured in seconds.</p>'+
        '<table><tr><th>Format</th><th>W–L</th><th>Elo</th><th>Damage</th><th>Heal</th><th>Block</th><th>Control</th><th>Interrupt</th><th>Target</th><th>Alive</th><th></th></tr>'+
        indexes.map((board,i)=>{
            const r=board.get(id);
            return '<tr><td>'+labels[i]+'</td><td>'+r.wins+'–'+r.losses+'</td><td>'+r.elo+'</td>'+
                ['damage','healing','prevented','control','interrupts','attention','survival'].map(k=>'<td>'+num(r[k])+'</td>').join('')+
                '<td>'+(r.match?replay(r.match):'')+'</td></tr>';
        }).join('')+'</table>'+
        '<h3>Team combinations</h3><select id="which" aria-label="Partner format">'+[1,2,3,5,6].map(i=>'<option value="'+i+'">'+labels[i]+'</option>').join('')+'</select><div id="partners"></div>'+
        '<h3>Swap one teammate</h3><p>Keep the other fighters and seed fixed in each of 100 pairs of battles.</p>'+
        '<div class="row">'+n(id)+' vs <select id="other" aria-label="Substitute">'+[...indexes[0].keys()].filter(j=>j!==id).sort((a,b)=>n(a).localeCompare(n(b))).map(j=>'<option value="'+j+'">'+n(j)+'</option>').join('')+
        '</select><select id="size" aria-label="Swap format"><option value="2">2v2</option><option selected value="3">3v3</option><option value="5">5v5</option></select><button id="swap">Run swap</button></div><p id="effect"></p>';
    $('back').onclick=()=>{selection=null;render()};
    $('which').value=[1,2,3,5,6].includes(sort)?sort:2;
    function partners(){
        const i=+$('which').value,rows=indexes[i].get(id).partners;
        const groups=boards[i>4?i-1:i].compositions;
        $('partners').innerHTML='<p>Pair lift compares shared wins to the two individual win rates in this format. Look for repeat wins before drawing conclusions.</p>'+
            '<table><tr><th>Partner</th><th>W–L</th><th>Lift</th><th></th></tr>'+rows.slice().sort((a,b)=>count(b)-count(a)||b.lift-a.lift).slice(0,5).map(r=>'<tr><td>'+pic(r.id)+' '+n(r.id)+'</td><td>'+r.wins+'–'+r.losses+'</td><td>'+r.lift.toFixed(1)+' pp</td><td>'+replay(r.match)+'</td></tr>').join('')+
            '</table><h3>Most tested lineups across the league</h3><table>'+groups.slice(0,5).map(g=>'<tr><td>'+g.roles.join(' + ')+'</td><td>'+g.wins+'–'+g.losses+'</td><td>'+replay(g.match)+'</td></tr>').join('')+'</table>';
    }
    $('which').onchange=partners;partners();
    target.onclick=e=>{const v=e.target.closest('[data-view]');if(v)watch(replays[+v.dataset.view])};
    $('swap').onclick=()=>{
        const b=+$('other').value,size=+$('size').value,btn=$('swap'),out=$('effect');
        const w=new Worker('arena-swap-worker.js');
        btn.disabled=true;out.textContent='Simulating…';
        w.onmessage=({data:d})=>{
            w.terminate();btn.disabled=false;
            out.innerHTML=size+'v'+size+' · '+n(id)+' won '+d.wins[0]+'%, '+n(b)+' won '+d.wins[1]+'%. Outcomes flipped '+d.flips[0]+' times in favor of '+n(id)+' and '+d.flips[1]+' times in favor of '+n(b)+'. '+
                (d.example?replay(d.example[0],'Watch '+n(id))+' '+replay(d.example[1],'Watch '+n(b)):'');
        };
        w.onerror=()=>{btn.disabled=false;out.textContent='Swap failed. Try again.';w.terminate()};
        w.postMessage({a:id,b,size,seed});
    };
}
window.ArenaCompare={show(content,callback){
    host=document.createElement('section');content.append(host);watch=callback;
    if(!boards.length&&!running)benchmark();
    render();
}};
})();
