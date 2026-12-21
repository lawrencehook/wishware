(() => {
'use strict';
const $=id=>document.getElementById(id);
const preview=(url,title,body=title)=>'<a href="'+url+'" data-preview title="'+title+'" aria-label="'+title+'">'+body+'</a>';
const art=(id,index,title,url)=>{
    $(id).innerHTML='<a class="art" href="'+url+'">'+storyArt(index)+'<h3>'+title+' <span>↗</span></h3></a><div class="info"></div>';
};
art('village',0,'Bellwick village','kingdom.html');
art('dungeon',3,'Dungeon','opening.html#compare');
art('combat',2,'Combat','arena.html');
function campaign(){
    let saved={};
    try{saved=DungeonProgress.read(localStorage)}catch{}
    const depth=saved.highestDepth||0, record=DungeonProgress.heritage(saved.heritage,depth);
    const stage=Campaign.status(depth);
    const survey=DistrictBook.task(record,0,depth);
    const goal=VillageLedger.pending(record)>=0?'H · Put a discovery to work':survey?.goal||
        (depth<=1&&!record.found?'Find the brass pump on floor 1':stage.goal);
    const works=VillageLedger.count(record);
    const town=works ? VillageLedger.settle(record) : null;
    const progress=depth>=15&&town ? works+' / 8 built · '+town.population+' residents · '+town.gdp.toFixed(1)+' GDP/day':
        stage.projects+' / '+stage.total+' floor rewards · '+record.works.length+' / 5 works';
    const tour=record.found
        ? '<a href="./?tour=mine#playtest" title="Try changes in a temporary copy of your save">Try my plans</a>'
        : '<a href="./?homecoming=5&amp;built=01011#playtest">Example town</a>';
    const finale=record.council?.length===3?'?plan='+VillageLedger.sites(record).join(''):'';
    $('village').lastChild.innerHTML='<b>'+progress+'</b><span>'+goal+'</span>'+
        '<div class="links"><a href="./?opening=1&amp;moment=treasure#playtest">Claim pump</a>'+tour+'<a href="kingdom.html'+finale+'#crossing">Endings</a><a href="design/#test">Timings</a></div>';
    const next=depth+1;
    $('dungeon').lastChild.innerHTML='<b>'+(depth?'Deepest floor '+depth:'First expedition')+'</b><span>Floor '+next+' · '+MazeWorld.theme(next).name+'</span>'+
        '<div class="links"><a href="design/concepts.html#layouts">'+(MazeWorld.planCount+3)+' plans · '+MazeWorld.themeCount+' themes</a>'+
        '<a href="opening.html#deep-routes">F18 · 24 · 27 ↗</a></div>';
}
campaign();
$('combat').lastChild.innerHTML='<b>Ranger trials</b><span>Fixed build · 100 HP · 4 arts</span><div class="links">'+
    preview('arena.html?rangerElo','Ranger Elo','Standings')+preview('arena.html?limits','Ranger limits','Limit tests')+preview('arena.html?mobs','Mob trials')+'<a href="ranger-studio.html#field-check">First hit</a>'+'</div>';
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
    if(e.key===DungeonProgress.KEY||e.key===null)campaign();
});
})();

(()=>{
    const $=id=>document.getElementById(id);
    const pad=n=>String(n).padStart(2,'0');
    const duration=n=>Math.floor(Math.round(n)/60)+'m '+pad(Math.round(n)%60)+'s';
    const names={balanced:'Balanced',archery:'Archery',melee:'Melee',magic:'Magic'};
    const builds=Object.entries(window.campaignResults||{});
    const link=(build,seed)=>'campaign-trials.html?build='+build+'&seed='+seed;
    function row(cells,header=false){
        return '<div class="line'+(header?' headings':'')+'">'+cells.map(v=>'<span>'+v+'</span>').join('')+'</div>';
    }
    $('runs').innerHTML=row(['Build','Goal','Mean time','Trips','Deaths¹','Chests','Spent','Level'],true)+
        builds.map(([k,r])=>row(['<a href="'+link(k,r.seed)+'">▶ '+names[k]+'</a>',
            '<b>'+r.wins+'%</b>',duration(r.time),r.attempts.toFixed(1),
            r.recovered==null?r.deaths:'<a title="Watch a recovery" href="'+link(k,r.recovered)+'&speed=2&at='+Math.floor(r.firstDefeat-12)+'">'+r.deaths+' ↗</a>',
            r.chests.toFixed(1),Math.round(r.spent).toLocaleString('en-US'),r.level.toFixed(1)])).join('');
    const deep=window.deepSummary;
    $('benchmark').innerHTML='<span>¹ <a href="decisions.html?view=losses">Deaths by floor ↗</a> · Other counts averaged</span><a href="campaign-trials.html?build=population">Population ↗</a>'+
        (deep?'<a href="campaign-trials.html#deep" title="Cleared floor 30 out of 100 starts, with and without spending from floor 15">F30 · '+deep.wins+' vs '+deep.noBuyWins+' ↗</a>':'');
    const rate=(r,d,patrol)=>{
        const seed=r.loss??r.win??0;
        const url='./?opening='+d+'&pilot=ranger&trial='+seed+(patrol?'&boss=off':'')+'#playtest';
        return '<a class="gauge" style="--rate:'+r.clear+'%" href="'+url+'" title="Watch Ranger '+(r.loss!=null?'defeat':'clear')+' · Seed '+pad(seed)+'">'+r.clear+'%</a>';
    };
    $('floors').innerHTML=row(['Floor','Ranger','Patrols','Spam','Damage','Watch'],true)+
        (window.dungeonResults||[]).map(({depth:d,full:f,patrol:p})=>row([
            '<a href="./?opening='+d+'#playtest">'+pad(d)+' · '+MazeWorld.theme(d).name+'</a>',
            rate(f,d,false),rate(p,d,true),'<a href="./?opening='+d+'&pilot=spam&trial=0&boss=off#playtest">'+p.spam+'%</a>',
            f.damage.toFixed(1),['win','loss'].map(k=>f[k]!=null?'<a href="./?opening='+d+'&pilot=ranger&trial='+f[k]+'#playtest">'+(k==='win'?'Win':'Loss')+'</a>':'—').join(' / ')])).join('');
    for(const key of ['review','active','next']){
        const all=labRoadmap.filter(r=>r[1]===key);
        const review=key==='review';
        const top=review?labReviewRows('first'):all.slice(0,5);
        const url='roadmap.html?state='+key;
        const head=review?'<a href="'+url+'&amp;area=first">Playtest first ↗</a>':
            '<a href="'+url+'">'+labStates[key]+' · '+all.length+' ↗</a>';
        $(key).innerHTML='<div class="strip"><h2>'+head+'</h2>'+
            (review?'<a class="more" href="'+url+'">All '+all.length+' reviews ↗</a>':'')+'</div>'+
            top.map(([priority,,name,evidence,next,url])=>
                '<a class="task" href="'+url+'" title="'+evidence+' '+next+'"><b>'+name+'</b><span>'+(key==='active'?evidence:next)+'</span></a>').join('');
    }
})();
