(() => {
'use strict';
const $=id=>document.getElementById(id);
const families=DungeonPatterns.families;
const roster=DungeonPatterns.primaryModels().map(model=>families[model-1]);
const preview=(url,title,body=title)=>'<a href="'+url+'" data-preview title="'+title+'" aria-label="'+title+'">'+body+'</a>';
const tasks=window.reviewBoard;
let results,order,leader,hardest;
const monsters=()=>results.rows.filter(r=>r.id!==ArenaSim.heroId);
const nameOf=r=>families[Math.floor(r.id/5)].names[2];
function goals(){
    const primary=roster.map(f=>5*f.model-3);
    const rivals=monsters().filter(r=>!primary.includes(r.id));
    const picks=monsters().filter(r=>primary.includes(r.id));
    leader=rivals[0];
    hardest=rivals.reduce((a,b)=>b.damageToHero>a.damageToHero?b:a);
    const ahead=key=>picks.filter(r=>r[key]>(key==='elo'?leader:hardest)[key]).length;
    const total=picks.reduce((sum,r)=>sum+r.heroWins,0);
    const kos=picks.reduce((sum,r)=>sum+r.knockouts,0);
    $('goals').innerHTML='<span><b>'+ahead('elo')+'/10</b> above '+nameOf(leader)+' · '+leader.elo+' Elo</span>'+
        '<span><b>'+ahead('damageToHero')+'/10</b> above '+nameOf(hardest)+' · '+hardest.damageToHero.toFixed(1)+' avg damage</span>'+
        '<span><b>'+total+'/'+(results.samples*picks.length)+'</b> wins vs Ranger · '+kos+' KOs</span>';
}
function margin(value,digits=0){
    return '<span class="'+(value>0?'won':value<0?'behind':'')+'">'+(value>0?'+':'')+value.toFixed(digits)+'</span>';
}
const portrait=(f,i)=>{
    const n=(f.model-1)*5+i,title=f.names[i]+' · Stage '+(i+1);
    return '<td>'+preview('studio.html?model='+f.model+'&rank='+(i+1),title,
        '<i class="portrait" style="background-position:'+100*(n%16)/15+'% '+100*Math.floor(n/16)/11+'%"></i>')+'</td>';
};
function render(){
    const rows=roster.map(f=>{
        const id=f.model*5-3;
        const row=results?.rows.find(r=>r.id===id);
        const bout=row?.best;
        return {f,row,bout,id};
    });
    if(order&&results)rows.sort((a,b)=>b.row[order]-a.row[order]);
    $('families').innerHTML=rows.map(({f,row,bout,id})=>{
        const url='studio.html?model='+f.model;
        const count=new Set(f.names.flatMap((_,i)=>ArenaSim.abilities(id-2+i).map(m=>m.word))).size;
        const reviews=tasks.filter(t=>t[1]===f.name&&['review','change'].includes(t[3]));
        const queued=tasks.some(t=>t[0]==='polish-'+f.model);
        const status=reviews.length?'<em>'+reviews.length+' to review</em>':queued?'Queued':'Base';
        const win=row?Math.round(row.wins*100/(row.wins+row.losses)):0;
        return '<tr><td>'+preview(url+'&detail',f.name+' · View in Studio','<b>'+f.name+'</b><small>'+(row?.archetype||f.type)+' · Floor '+(f.model===4?3:f.floor)+'</small>')+
            '</td>'+f.names.map((_,i)=>portrait(f,i)).join('')+
            '<td>'+preview(reviews.length?'dashboard.html?family='+f.model:url+'&tab=study',reviews.length?'Review '+f.name:'Base models playable · Full development pass queued',status)+'</td>'+
            '<td>'+preview(url+'&tour',f.name+' · '+count+' distinct moves across all stages',count+' ▷')+'</td>'+
            '<td>'+preview('arena.html?rangerElo','View rank III standings',row?String(row.elo):'—')+'</td>'+
            '<td>'+(row?'<div class="rate" title="'+row.wins+' wins · '+row.losses+' losses"><i><span style="width:'+win+'%"></span></i>'+win+'%</div>':'—')+'</td>'+
            (bout?'<td>#'+(monsters().indexOf(row)+1)+'</td><td>'+margin(row.elo-leader.elo)+'</td>'+
                '<td>'+Math.round(row.hits*100/Math.max(1,row.uses))+'%</td><td title="'+row.knockouts+' KOs · '+(row.heroWins-row.knockouts)+' decisions">'+row.heroWins+'</td>'+
                '<td>'+row.damageToHero.toFixed(1)+'</td><td>'+margin(row.damageToHero-hardest.damageToHero,1)+'</td>'+
                '<td>'+row.lasted.toFixed(1)+'s</td><td>'+preview('arena.html?rival='+id+'&sample='+bout.seed,
                'Replay '+f.names[2]+' vs Ranger · Seed '+bout.seed+' · '+bout.damage+' damage',(bout.damage===100?bout.seconds.toFixed(1)+'s':bout.damage)+' ▷')+'</td>':
                '<td colspan="8">…</td>')+'</tr>';
    }).join('');
}
$('count').textContent=roster.length+' families · '+roster.length*5+' forms';
render();
function sort(key){
    order=key;
    for(const b of document.querySelectorAll('[data-sort]'))b.parentNode.setAttribute('aria-sort',b.dataset.sort===key?'descending':'none');
    render();
}
for(const b of document.querySelectorAll('[data-sort]'))b.onclick=()=>sort(b.dataset.sort);
$('original').onclick=()=>sort(null);
function unavailable(){
    $('source').textContent='Rankings unavailable. Open Arena to retry.';
    $('duels').textContent='Results unavailable';
    $('goals').textContent='Comparison unavailable';
}
try{
    const worker=new Worker('arena-worker.js');
    worker.onerror=()=>{worker.terminate();unavailable()};
    worker.onmessage=({data})=>{
        if(data.done<data.total)return;
        worker.terminate();results=data;
        const hero=data.rows.find(r=>r.id===ArenaSim.heroId);
        $('ranger').textContent='Ranger · '+hero.elo+' Elo';
        $('duels').textContent=hero.wins+'W '+hero.losses+'L · Fixed build · 100 HP · 4 arts';
        $('duels').title='Rank III Ranger · Speed 5 · No dungeon upgrades or saved skills';
        goals();
        $('source').textContent=data.total+' duels · Seed 19 · Δ vs best non-primary · Ranger seeds 19–118 · DMG and life are averages · Best replays fastest KO or peak damage';
        render();
    };
    worker.postMessage({ranger:true,compare:true,seed:19});
}catch{unavailable()}
const matrix=document.querySelector('.matrix');
for(const button of $('distance').querySelectorAll('[data-size]')){
    button.onclick=()=>{
        matrix.dataset.size=button.dataset.size;
        for(const peer of $('distance').querySelectorAll('[data-size]'))
            peer.setAttribute('aria-pressed',String(peer===button));
    };
}
$('silhouette').onclick=()=>{
    $('silhouette').setAttribute('aria-pressed',String(matrix.classList.toggle('outlines')));
};
const options=new URLSearchParams(location.search);
const size=options.get('size');
if(size==='48'||size==='26')$('distance').querySelector('[data-size="'+size+'"]').click();
if(options.has('silhouette'))$('silhouette').click();
const viewer=$('viewer');
document.addEventListener('click',event=>{
    const link=event.target.closest('a[data-preview]');
    if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    const frame=document.createElement('iframe');
    $('external').href=frame.src=link.href;
    frame.title=$('caption').textContent=link.title;
    frame.addEventListener('load',()=>{
        const page=frame.contentDocument;
        if(!page)return;
        for(const home of page.querySelectorAll('a[target="_top"]')){
            if(home.pathname!==location.pathname)continue;
            home.addEventListener('click',e=>{e.preventDefault();viewer.close()});
        }
    });
    $('frame').replaceChildren(frame);
    viewer.showModal();
});
$('close').onclick=()=>viewer.close();
viewer.onclose=()=>$('frame').replaceChildren();
window.addEventListener('storage',e=>{
    if(e.key==='bellwick.primaries.v1')location.reload();
});
})();
