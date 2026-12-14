(() => {
'use strict';
const $=id=>document.getElementById(id);
const tasks=window.reviewBoard.map(([id,area,title,state,url,prompt,cells,rev=1])=>({id,area,title,state,url,prompt,cells,rev}));
const groups={
    review:['Needs review','#f7cf81'],change:['Changes requested','#ffa68a'],
    partial:['In progress','#99c7fa'],todo:['Up next','#c0b3f2'],done:['Done','#84e1c2']
};
let filter='all',queue=[],position=0;
function text(tag,value,cls){
    const el=document.createElement(tag);el.textContent=value;
    if(cls)el.className=cls;
    return el;
}
function card(t,color){
    const row=text('div','','work'),images=text('div','','thumbs'),details=text('div','','detail'),actions=text('div','','actions');
    row.style.setProperty('--accent',color);
    for(const n of t.cells){
        const p=text('i','','portrait');
        p.style.backgroundPosition=(n%16)*100/15+'% '+Math.floor(n/16)*100/11+'%';
        images.append(p);
    }
    details.append(text('small',t.area),text('strong',t.title),text('p',t.prompt));
    if(isReview(t)){
        const button=text('button','Preview →');
        button.onclick=()=>start(t);
        actions.append(button);
    }else{
        const link=text('a',t.state==='done'?'Open ↗':'Preview ↗');
        link.href=t.url;link.target='_blank';link.rel='noopener';actions.append(link);
    }
    row.append(images,details,actions);return row;
}
const isReview=t=>t.state==='review'||t.state==='change';
const previews=()=>tasks.filter(t=>isReview(t)&&(filter==='all'||filter===t.state));
function render(){
    const showing=tasks;
    $('summary').replaceChildren();$('items').replaceChildren();
    for(const [state,[label,color]] of Object.entries(groups)){
        const list=showing.filter(t=>t.state===state);
        const button=text('button',label);button.prepend(text('b',list.length));
        button.style.setProperty('--accent',color);
        button.setAttribute('aria-pressed',state===filter);
        button.onclick=()=>{filter=filter===state?'all':state;render()};
        $('summary').append(button);
        if(!list.length||filter!=='all'&&filter!==state)continue;
        $('items').append(text('h3',label+' · '+list.length),...list.map(t=>card(t,color)));
    }
    if(!$('items').children.length)$('items').append(text('p','No matching items. Choose All work to clear the filters.'));
    const remaining=previews().length;
    $('begin').textContent='Browse previews · '+remaining+' →';
    $('begin').hidden=!remaining;
}
function start(t){
    queue=previews();
    position=queue.indexOf(t);
    $('review').showModal();
    show();
}
function show(){
    const current=queue[position];
    $('task').textContent=current.title;
    $('prompt').textContent=current.prompt;
    $('notice').textContent=(position+1)+' / '+queue.length+' · Send feedback in chat';
    $('prev').disabled=position===0;
    $('next').textContent=position===queue.length-1?'Back to dashboard':'Next preview →';
    $('newtab').href=current.url;
    const frame=document.createElement('iframe');
    frame.title=current.title;frame.src=current.url;
    $('preview').replaceChildren(frame);
}
$('review').onclose=()=>$('preview').replaceChildren();
$('back').onclick=()=>$('review').close();
$('prev').onclick=()=>{if(position>0){position--;show()}};
$('next').onclick=()=>{if(++position>=queue.length)$('review').close();else show()};
$('begin').onclick=()=>start(previews()[0]);
$('all').onclick=()=>{filter='all';render()};
const query=new URLSearchParams(location.search);
const initial=query.get('status');
if(Object.hasOwn(groups,initial))filter=initial;
const focus=DungeonPatterns.families[Number(query.get('family'))-1];
render();
if(focus){
    queue=previews().filter(t=>t.area===focus.name);
    if(queue.length){position=0;$('review').showModal();show()}
}
})();
