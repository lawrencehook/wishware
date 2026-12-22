// Review one real opening floor at a time. Only the four 2D copies survive.
(() => {
'use strict';
const $=id=>document.getElementById(id);
const study=new URLSearchParams(location.search).get('study');
const masonry=study==='stone',bows=study==='bows';
const repaired=masonry && new URLSearchParams(location.search).get('restored')==='1';
const station=v=>masonry && /^(?:mural|drum|(?:main-)?(?:mine|chapel|cistern))$/.test(v.id);
const studies=bows?VaultLighting.bows:masonry?VaultLighting.finishes:VaultLighting.studies;
if(bows){
    document.title='Ranger bows · The Hollow Bell';
    document.querySelector('.intro span').textContent='EQUIPMENT STUDY';
    document.querySelector('h1').textContent='Ranger bows';
    document.querySelector('.question').textContent='Can you identify the equipped bow from the tip alone? Check that the raised bow leaves a clear shot.';
    document.querySelector('.help').textContent='Play starts with your chosen bow in a temporary run. Share the B number and view in chat.';
    $('sheet').setAttribute('aria-label','Field bows contact sheet');
    $('nextSet').textContent='Ranger Studio ↗';
    $('nextSet').href='ranger-studio.html';
}
if(masonry){
    document.title='Stonework · The Hollow Bell';
    document.querySelector('.intro span').textContent='MATERIAL STUDY';
    document.querySelector('h1').textContent='Vault masonry';
    document.querySelector('.question').textContent='Which wall or arch tells you where you are? Check the guard against the stone.';
    document.querySelector('.help').textContent='Select a still for a closer look. Play opens a temporary run. Share the M number and scene in chat.';
    $('sheet').setAttribute('aria-label','Vault masonry contact sheet');
    $('swapSet').textContent='Compare lighting ↗';
    $('swapSet').href='lighting.html';
}
const views=bows?[
    {id:'ready',depth:1,moment:'bridge',name:'At rest'},
    {id:'aim',depth:1,moment:'bridge',name:'Full draw',draw:true},
    {id:'tide',depth:2,moment:'rib',name:'Tide gallery',draw:true},
    {id:'den',depth:3,moment:'rib',name:'Root gallery'},
    {id:'charge',depth:1,moment:'bridge',name:'Incoming charge',draw:true}
]:masonry?[
    {id:'pump',depth:1,moment:'rib',name:'Pump gallery'},
    {id:'drum',depth:1,moment:'drum',name:'Pressure drum'},
    {id:'mural',depth:1,moment:'mural',name:'Hundred roofs'},
    {id:'mine',depth:1,moment:'mine',name:'Deep Vein'},
    {id:'chapel',depth:1,moment:'chapel',name:'Bell Chapel'},
    {id:'cistern',depth:1,moment:'cistern',name:'Old Cistern'},
    {id:'main-mine',depth:1,moment:'main-mine',name:'Pit pipes'},
    {id:'main-chapel',depth:1,moment:'main-chapel',name:'Chapel pipes'},
    {id:'main-cistern',depth:1,moment:'main-cistern',name:'Sluice pipes'},
    {id:'charge',depth:1,moment:'bridge',name:'Incoming charge'},
    {id:'bridge',depth:1,moment:'bridge',name:'West bridge'},
    {id:'tide',depth:2,moment:'rib',name:'Tide gallery'},
    {id:'briar',depth:3,moment:'rib',name:'Root gallery'},
    {id:'veil',depth:4,moment:'rib',name:'Veilstone'},
    {id:'foundry',depth:5,moment:'rib',name:'Bell Deep'},
    {id:'door1',depth:1,moment:'door',name:'Bell tree'},
    {id:'door2',depth:2,moment:'door',name:'Water wheel'},
    {id:'door3',depth:3,moment:'door',name:'Autumn moth'}
]:[
    {id:'bridge',depth:1,moment:'bridge',name:'West bridge'},
    {id:'charge',depth:1,moment:'bridge',name:'Incoming charge'},
    {id:'vault',depth:1,name:'First landing'},
    {id:'return',depth:1,moment:'return',name:'Return stairs'},
    {id:'guardian',depth:1,moment:'guardian',name:'Exit guardian'},
    {id:'seal',depth:2,moment:'seal',name:'Thorn knot'},
    {id:'chime',depth:3,moment:'seal',name:'Silent bell'},
    {id:'treasure',depth:1,moment:'treasure',name:'First chest'},
    {id:'works',depth:2,name:'Drowned Works'},
    {id:'lift',depth:3,moment:'lift',name:'Freight lift'},
    {id:'bell',depth:5,moment:'bell',name:'Bronze Toll'}
];
function url(view,lighting){
    const params=new URLSearchParams({opening:view.depth});
    if(view.moment)params.set('moment',view.moment);
    if(repaired&&station(view))params.set('restored','1');
    if(view.moment==='seal')params.set('boss','off');
    if(lighting==='sheet'&&view.id==='charge')params.set('tell','charge');
    if(bows){
        if(lighting==='sheet'){
            params.set('lighting','sheet');params.set('lining','bows');
            if(view.draw)params.set('draw','aim');
        }else{params.set('kit','1');params.set('bow',lighting)}
    }else if(masonry){
        if(lighting==='sheet'){params.set('lighting','sheet');params.set('lining','sheet')}
        else if(lighting==='sunset')params.set('lighting','ember');
        else if(lighting!=='ribs')params.set('lining',lighting);
    }else if(lighting!=='control')params.set('lighting',lighting);
    return 'index.html?'+params+'#playtest';
}
let wanted,current,active,timer,focused;
const tiles=studies.map((p,i)=>{
    const card=$('tile').content.firstElementChild.cloneNode(true);
    const button=card.querySelector('button'),canvas=card.querySelector('canvas');
    card.querySelector('b').textContent=p.code;
    card.querySelector('h2').textContent=p.name;
    for(const color of p.swatches){
        const dot=document.createElement('i');
        dot.style.background='#'+color.toString(16).padStart(6,'0');
        card.querySelector('.swatches').append(dot);
    }
    button.setAttribute('aria-label','Enlarge '+p.name);
    button.onclick=()=>zoom(i);
    $('sheet').append(card);
    const pick=document.createElement('button');
    pick.textContent=p.code;
    pick.title=p.name;
    pick.onclick=()=>zoom(i);
    $('pick').append(pick);
    return {id:p.id,button,canvas,pick,link:card.querySelector('a'),hint:card.querySelector('span')};
});
for(const view of views){
    const a=document.createElement('a');
    a.href='#'+view.id;
    const id=document.createElement('b');
    id.textContent='F'+view.depth;
    a.append(id,view.name);
    $('views').append(a);
    $('scene').add(new Option('F'+view.depth+' · '+view.name,view.id));
}
$('scene').onchange=()=>{location.hash=$('scene').value};
for(const [id,step] of [['previous',-1],['next',1]]){
    $(id).onclick=()=>{location.hash=views[(views.indexOf(wanted)+step+views.length)%views.length].id};
}
// Preserve page scroll when the active item is deep in the scene list.
function reveal(){
    const nav=$('views'),a=nav.querySelector('[aria-current]');
    if(!a||!nav.clientHeight)return;
    const r=nav.getBoundingClientRect(),s=a.getBoundingClientRect();
    const padding=Math.min(38,r.height*.23);
    if(s.top<r.top+padding)nav.scrollTop+=s.top-r.top-padding;
    else if(s.bottom>r.bottom-padding)nav.scrollTop+=s.bottom-r.bottom+padding;
}
if(window.ResizeObserver)new ResizeObserver(reveal).observe($('views'));
else window.addEventListener('resize',reveal);
window.addEventListener('load',reveal);
function zoom(index){
    const original=index===-1,p=studies[index];
    if(!original&&tiles[index].button.disabled)return;
    focused=index;
    $('full').hidden=original;
    $('painting').hidden=!original;
    $('play').hidden=original;
    $('title').textContent=original?'Bellwick · Key art':p.code+' · '+p.name+' · '+current.name;
    $('detail').textContent=original?'Look for the amber windows, violet hills and green light on the water.':p.tag+' · '+p.note;
    if(!original){
        $('full').getContext('2d').drawImage(tiles[index].canvas,0,0);
        $('play').href=tiles[index].link.href;
    }
    for(const [i,t] of tiles.entries())t.pick.setAttribute('aria-pressed',index===i);
    if(!$('zoom').open)$('zoom').showModal();
}
$('art').onclick=()=>zoom(-1);
$('close').onclick=()=>$('zoom').close();
$('zoom').onkeydown=e=>{
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
    e.preventDefault();
    const step=e.key==='ArrowRight'?1:-1;
    zoom(focused===-1?(step>0?0:tiles.length-1):(focused+step+tiles.length)%tiles.length);
};
function timing(){
    clearTimeout(timer);
    if(active&&!document.hidden)timer=setTimeout(()=>finish('The stills took too long to load.'),45000);
}
function finish(error){
    if(!active)return;
    clearTimeout(timer);
    active.frame.remove();
    active=null;
    if(wanted!==current){begin();return}
    if(error){
        $('state').textContent=error+' The links below each still open the playable view.';
        $('retry').hidden=false;
        for(const tile of tiles)if(tile.button.disabled)tile.hint.textContent='View unavailable';
    }else $('state').textContent=current.id==='charge'?
        'Frozen 0.4 s into the charge warning. Play starts on the bridge just before the warning.':
        current.name+' · Four stills from the same camera and instant.';
    reveal();
}
function begin(){
    if(active||document.hidden)return;
    current=wanted;
    $('retry').hidden=true;
    $('state').textContent='Setting up '+current.name+'…';
    for(const [i,t] of tiles.entries()){
        t.button.disabled=t.pick.disabled=true;
        t.hint.textContent='Preparing scene…';
        t.canvas.getContext('2d').clearRect(0,0,t.canvas.width,t.canvas.height);
        t.link.href=url(current,t.id);
        t.link.setAttribute('aria-label','Play '+current.name+' in '+studies[i].name);
    }
    const frame=document.createElement('iframe');
    frame.title='Temporary floor lighting capture';
    frame.setAttribute('aria-hidden','true');
    frame.inert=true;
    frame.tabIndex=-1;
    active={frame,seen:new Set()};
    frame.onload=()=>{
        if(active?.frame!==frame)return;
        const error=frame.contentDocument?.getElementById('errorText')?.textContent;
        if(error)finish(error);
    };
    frame.onerror=()=>{if(active?.frame===frame)finish('The game could not load.')};
    frame.src=url(current,'sheet');
    document.body.append(frame);
    timing();
}
window.addEventListener('message',e=>{
    const data=e.data?.vaultStudy;
    if(!active||!data||e.origin!==location.origin||e.source!==active?.frame.contentWindow)return;
    if(data.done){
        finish(active.error||(active.seen.size!==tiles.length?'The capture ended early.':''));
        return;
    }
    if(data.error){active.error=data.error;return}
    const t=tiles.find(tile=>tile.id===data.id);
    try{
        if(!t||!data.bitmap?.width)return;
        const {canvas}=t;
        canvas.getContext('2d').drawImage(data.bitmap,0,0,canvas.width,canvas.height);
        t.canvas.dataset.draws=data.calls;
        t.canvas.dataset.triangles=data.triangles;
        t.button.disabled=t.pick.disabled=false;
        active.seen.add(t.id);
        if(current===wanted)$('state').textContent=current.name+' · '+active.seen.size+' of '+tiles.length+' stills';
    }catch{active.error='Unable to copy a still in this browser.'}
    finally{data.bitmap?.close?.()}
});
function choose(){
    wanted=views.find(v=>v.id===location.hash.slice(1))||views[0];
    const repair=$('restore');
    repair.hidden=!station(wanted);
    if(!repair.hidden){
        repair.href='?study=stone'+(repaired?'':'&restored=1')+'#'+wanted.id;
        repair.textContent=wanted.id==='mural'?(repaired?'23 lit · See the first twelve ↗':'12 lit · Restore the cistern ↗'):
            repaired?'Water restored · See before repairs ↗':'Dry works · See after repairs ↗';
    }
    for(const [i,a] of [...$('views').children].entries()){
        if(views[i]===wanted)a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
    }
    $('scene').value=wanted.id;
    reveal();
    if($('zoom').open)$('zoom').close();
    // Let the previous renderer dispose before starting another context.
    if(active&&wanted!==current)$('state').textContent='Next view · '+wanted.name;
    else if(wanted!==current)begin();
}
window.addEventListener('hashchange',choose);
document.addEventListener('visibilitychange',()=>{
    timing();
    if(!active&&wanted!==current)begin();
});
$('retry').onclick=begin;
choose();
})();
