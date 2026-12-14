(() => {
'use strict';
const $=id=>document.getElementById(id);
const preview=(url,title,body=title)=>'<a href="'+url+'" data-preview title="'+title+'" aria-label="'+title+'">'+body+'</a>';
const art=(id,index,title,url)=>{
    $(id).innerHTML='<a class="art" href="'+url+'">'+storyArt(index)+'<h3>'+title+' <span>↗</span></h3></a><div class="info"></div>';
};
art('village',0,'Bellwick village','design/index.html#village');
art('dungeon',3,'Dungeon','opening.html#compare');
art('combat',2,'Combat','arena.html');
function campaign(){
    let depth=0;
    try{depth=DungeonProgress.read(localStorage).highestDepth||0}catch{}
    const stage=Campaign.status(depth);
    $('village').lastChild.innerHTML='<b>'+stage.projects+' / '+stage.total+' projects</b><span>'+stage.goal+'</span>'+
        '<div class="track">'+Campaign.projects.map((p,i)=>'<i class="'+(i<stage.projects?'lit':'')+'" title="Floor '+p.floor+' · '+p.name+'"></i>').join('')+'</div>';
    const next=depth+1;
    $('dungeon').lastChild.innerHTML='<b>'+(depth?'Deepest floor '+depth:'First expedition')+'</b><span>Floor '+next+' · '+MazeWorld.theme(next).name+'</span>'+
        '<a href="design/concepts.html#layouts">'+MazeWorld.planCount+' layouts · '+MazeWorld.themeCount+' districts ↗</a>';
}
campaign();
$('combat').lastChild.innerHTML='<b>Ranger trials</b><span>Fixed build · 100 HP · 4 arts</span><div class="links">'+
    preview('arena.html?rangerElo','Ranger Elo','Standings')+preview('arena.html?limits','Ranger limits','Limit tests')+preview('arena.html?mobs','Mob trials')+'</div>';
const counts=Object.keys(labStates).map(key=>labRoadmap.filter(row=>row[1]===key).length);
$('work').innerHTML='<a class="workTitle" href="roadmap.html">Development <span>↗</span></a>'+
    '<div class="meter">'+counts.map((n,i)=>'<i style="flex:'+n+';background:var(--c'+i+')"></i>').join('')+'</div>'+
    '<div class="totals">'+['Review','Active','Up next','Done','Deferred'].map((label,i)=>'<a href="roadmap.html?state='+Object.keys(labStates)[i]+'"><b style="color:var(--c'+i+')">'+counts[i]+'</b>'+label+'</a>').join('')+'</div>';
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
window.addEventListener('pageshow',campaign);
window.addEventListener('storage',e=>{
    if(e.key===DungeonProgress.KEY)campaign();
});
})();
