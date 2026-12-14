(() => {
'use strict';
const $=id=>document.getElementById(id);
const models=DungeonPatterns.primaryModels();
const families=models.map(m=>DungeonPatterns.families[m-1]);
const builds=RangerBuilds.builds;
const ranks=['I','II','III','IV','V'];
const forms=families.flatMap(f=>f.names.map((name,i)=>({
    name,id:(f.model-1)*5+i,rank:ranks[i],model:f.model
})));
const count=forms.length;
const portrait=id=>'<i class="portrait" style="background-position:'+100*(id%16)/15+'% '+100*Math.floor(id/16)/11+'%"></i>';
const heading=b=>b.id==='baseline'?'Baseline':b.name;
$('summary').textContent=builds.length+' builds × '+count+' forms · 100 duels per score';
$('families').innerHTML='<tr><th rowspan="2">Build / rank</th>'+families.map(f=>
    '<th colspan="5" scope="colgroup"><a href="studio.html?model='+f.model+'&rank=3">'+portrait(f.model*5-3)+f.name+'</a></th>'
).join('')+'</tr><tr>'+families.map(()=>ranks.map(r=>'<th scope="col">'+r+'</th>').join('')).join('')+'</tr>';
$('results').innerHTML=builds.map(b=>'<tr><th scope="row">'+heading(b)+'</th>'+
    '<td><a tabindex="-1">·</a></td>'.repeat(count)+'</tr>').join('');
$('kits').innerHTML=builds.map(b=>'<tr><th scope="row">'+heading(b)+'</th><td>'+b.gear+
    '</td><td>'+b.skill+'</td><td>'+b.description+'</td><td>…</td><td>…</td><td>…</td></tr>').join('');
$('detail').textContent='Each column holds one evolution. Compare builds vertically to see what changes the fight.';
const cells=Array.from($('results').querySelectorAll('a'));
const results=[];
let active,worker;
function replay(cell,label){
    return '<a data-replay href="'+cell.getAttribute('href')+'" title="'+cell.title+'">'+label+'</a>';
}
function delta(points){
    return '<span class="'+(points>0?'up':points<0?'down':'')+'">'+(points>0?'+':'')+points+' pp</span>';
}
function inspect(i){
    if(active===i||!results[i])return;
    if(active!==undefined){
        cells[active].tabIndex=-1;
        for(const el of $('heatmap').querySelectorAll('.active'))el.classList.remove('active');
    }
    active=i;
    const col=i%count,row=Math.floor(i/count),form=forms[col],r=results[i];
    cells[i].tabIndex=0;
    cells[i].classList.add('active');
    $('results').rows[row].classList.add('active');
    $('families').rows[0].cells[Math.floor(col/5)+1].classList.add('active');
    $('families').rows[1].cells[col].classList.add('active');
    $('detail').innerHTML='<div>'+portrait(form.id)+'<div><b>'+heading(builds[row])+' vs '+form.name+
        '</b><small>Rank '+form.rank+' · '+builds[row].gear+' · '+builds[row].skill+'</small></div></div>'+
        '<div><span><strong>'+r.wins+'%</strong><small>Ranger wins</small></span><span><strong>'+
        (row?delta(r.wins-results[col].wins):'—')+'</strong><small>vs baseline</small></span></div>'+
        '<span>'+r.knockouts+' KOs · '+(r.wins-r.knockouts)+' decisions<small>Ranger victories</small></span>'+
        '<span>'+r.damage.toFixed(1)+' damage · '+r.seconds.toFixed(1)+'s<small>Ranger damage and fight length · avg</small></span>'+
        '<div class="watch">'+replay(cells[i],'▶ Watch '+(r.wins?'win':'loss')+' · '+r.seed)+'</div>';
}
$('results').addEventListener('focusin',select);
$('results').addEventListener('pointerover',select);
function select(event){
    const i=cells.indexOf(event.target);
    if(i>=0)inspect(i);
}
$('results').addEventListener('keydown',e=>{
    const i=cells.indexOf(e.target),col=i%count;
    if(i<0||e.metaKey||e.ctrlKey||e.altKey)return;
    const to={ArrowUp:i-count,ArrowDown:i+count,ArrowLeft:col?i-1:i,ArrowRight:col<count-1?i+1:i,
        Home:i-col,End:i-col+count-1}[e.key];
    if(to===undefined)return;
    e.preventDefault();
    if(results[to])cells[to].focus();
});
function updateForm(data){
    const col=forms.findIndex(f=>f.id===data.id);
    const form=forms[col];
    for(const [row,b] of builds.entries()){
        const i=row*count+col,cell=cells[i],r=data.results.find(r=>r.build===b.id);
        results[i]=r;
        cell.href='arena.html?matchup='+form.id+'&build='+encodeURIComponent(b.id)+'&seed='+r.seed;
        cell.dataset.replay='';
        cell.className='c'+Math.round(r.wins/25);
        cell.textContent=r.wins;
        cell.title=heading(b)+' vs '+form.name+' · '+r.wins+'% Ranger wins · Seed '+r.seed;
        cell.setAttribute('aria-label',cell.title);
    }
    if(active===undefined)inspect(col);
    $('progress').max=data.total;
    $('progress').value=data.done;
    $('status').textContent=data.done+' / '+data.total+' forms tested…';
}
function summarize(){
    for(const [row,b] of builds.entries()){
        const scores=results.slice(row*count,(row+1)*count);
        const tds=$('kits').rows[row].cells;
        tds[4].textContent=(scores.reduce((n,r)=>n+r.wins,0)/count).toFixed(1)+'%';
        const changes=scores.map((r,i)=>({points:r.wins-results[i].wins,i})).sort((a,b)=>b.points-a.points);
        for(const [idx,c] of [[5,changes[0]],[6,changes[count-1]]]){
            const name=families[Math.floor(c.i/5)].name+' '+forms[c.i].rank;
            const link=cells[row*count+c.i];
            tds[idx].innerHTML=(idx===5?c.points>0:c.points<0)?replay(link,name+' '+delta(c.points)):'—';
        }
    }
    const soft=[],hard=[];
    for(const [col,form] of forms.entries()){
        const best=Math.max(...builds.map((_,row)=>results[row*count+col].wins));
        if(best<=10)hard.push(form.name);
        if(results[col].wins<=10&&best>=60)soft.push(form.name);
    }
    $('gates').innerHTML='<span class="up" title="Baseline ≤10%, another build ≥60% · '+soft.join(', ')+'">'+
        soft.length+' soft gate'+(soft.length===1?'':'s')+' <small>≤10% → ≥60%</small></span><span class="down" title="Every build ≤10% · '+hard.join(', ')+'">'+
        hard.length+' hard matchup'+(hard.length===1?'':'s')+' <small>all ≤10%</small></span>';
    $('status').textContent=(results.length*100).toLocaleString()+' duels · Seeds 19–118 · Wins include decisions';
    $('progress').hidden=true;
}
function failed(){
    worker?.terminate();
    $('progress').hidden=true;
    $('status').textContent='Simulation stopped. Reload to run the full comparison.';
}
try{
    worker=new Worker('matchups-worker.js');
    worker.onerror=failed;
    worker.onmessage=({data})=>{
        if(data.type==='error')return failed();
        if(data.type!=='row')return;
        updateForm(data);
        if(data.done===data.total){
            worker.terminate();
            summarize();
        }
    };
    worker.postMessage({models});
}catch{failed()}
const viewer=$('viewer');
document.addEventListener('click',event=>{
    const link=event.target.closest('a[data-replay]');
    if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    const frame=document.createElement('iframe');
    $('external').href=frame.src=link.href;
    frame.title=$('caption').textContent=link.title;
    frame.addEventListener('load',()=>{
        const page=frame.contentDocument;
        if(!page)return;
        for(const back of page.querySelectorAll('a[href]')){
            if(back.pathname===location.pathname)back.onclick=e=>{e.preventDefault();viewer.close()};
        }
    });
    $('frame').replaceChildren(frame);
    viewer.showModal();
});
$('close').onclick=()=>viewer.close();
viewer.onclose=()=>$('frame').replaceChildren();
window.addEventListener('storage',e=>{if(e.key==='bellwick.primaries.v1')location.reload()});
})();
