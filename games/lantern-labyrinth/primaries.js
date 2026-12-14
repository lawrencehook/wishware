(() => {
'use strict';
// Freeze the original league results for this review so balance edits cannot move the cards.
const studies=[
    [6,323,'Controller','Frog','A pulsing throat telegraphs the song that pulls prey closer.'],
    [18,356,'Controller','Owl','A masked sentry slows its target with a gaze before sweeping the ground.'],
    [31,460,'Artillery','Bat','A folded pup grows into a flying fox that heals on a dive.'],
    [1,722,'Predator','Moth','Banks through the air and dives across the ring.'],
    [23,712,'Flanker','Kite','A copper glider cuts across its target and doubles back.'],
    [34,700,'Predator','Hunter','An amber flier trades short swoops for sweeping loops.'],
    [9,689,'Trickster','Eel','A winding approach hides the angle of a tail sweep.'],
    [14,597,'Bruiser','Wheel','Rolls past its target and skids sideways across the escape route.'],
    [30,577,'Predator','Spring','A coiled body compresses before a bounding leap.'],
    [12,569,'Guardian','Stag','Lowers its antlers to charge and raises a trail of thorns.'],
    [35,569,'Guardian','Scarab','An armored gatekeeper alternates shielding and charges.'],
    [3,557,'Skirmisher','Bell','Swings like a pendulum and drops into a spreading shockwave.'],
    [5,540,'Flanker','Spider','Catches fleeing rivals in low threads of silk.'],
    [4,536,'Predator','Mouse','A wick-tailed runner lands quick hops in succession.'],
    [20,527,'Bruiser','Soldier','Advances behind a guard and stamps the ground.'],
    [17,525,'Skirmisher','Wader','A long-legged marsh bird sidesteps into a sideways kick.'],
    [10,521,'Artillery','Book','Loose pages scatter before a narrow ink dart.'],
    [21,508,'Ambusher','Mimic','A treasure chest lures opponents into snapping range.'],
    [28,476,'Trickster','Dancers','Candle spirits waltz out of reach and swap positions.'],
    [29,476,'Controller','Maw','A rooted predator turns the floor into a trap.']
];
const $=id=>document.getElementById(id),key='bellwick.primaries.v1';
const family=id=>DungeonPatterns.families[id-1];
let filtered=false, saved=true;
const picks=new Set();
try{
    const stored=JSON.parse(localStorage.getItem(key)||'[]');
    for(const id of stored)if(studies.some(row=>row[0]===id)&&picks.size<10)picks.add(id);
}catch{saved=false}
function refresh(){
    $('count').textContent=picks.size+' / 10 primary families';
    $('save').textContent=!saved?'Storage unavailable · copy your list':picks.size?'Saved in this browser':'';
    $('filter').textContent=filtered?'Show all 20':'Show picks';
    $('filter').disabled=$('copy').disabled=!picks.size;
    $('cup').disabled=picks.size<2;
    $('export').hidden=true;
    $('copy').textContent='Copy list';
    for(const button of document.querySelectorAll('[data-family]')){
        const selected=picks.has(Number(button.dataset.family));
        button.setAttribute('aria-pressed',selected);
        button.parentElement.hidden=filtered&&!selected;
        button.querySelector('strong span').textContent=selected?'✓ Picked':picks.size===10?'Full':'+ Pick';
        button.disabled=!selected&&picks.size===10;
    }
}
for(const [index,[id,wins,role,animal,note]] of studies.entries()){
    const f=family(id),card=document.createElement('section');
    card.className='family';
    const forms=f.names.map((name,i)=>{
        const n=(id-1)*5+i;
        return '<span><i class="portrait" style="background-position:'+100*(n%16)/15+'% '+100*Math.floor(n/16)/11+'%"></i>'+name+'</span>';
    });
    card.innerHTML='<button data-family="'+id+'"><small>'+(index<3?'Animal study':'League '+(index-2))+' · '+animal+'</small>'+
        '<strong>'+f.name+'<span></span></strong><span class="forms">'+forms.join('')+'</span><span>'+note+'</span>'+
        '<small>'+role+' · '+(wins/9.2).toFixed(1)+'% wins</small></button>'+
        '<a style="right:74px" href="studio.html?model='+id+'" target="_blank" rel="noopener" aria-label="Studio for '+f.name+'">Studio ↗</a>'+
        '<a target="_blank" rel="noopener" href="arena.html?trial='+id+'" aria-label="Trial for '+f.name+'">Trial ↗</a>';
    card.firstChild.onclick=()=>{
        if(!picks.delete(id)&&picks.size<10)picks.add(id);
        if(!picks.size)filtered=false;
        try{localStorage.setItem(key,JSON.stringify([...picks]));saved=true}catch{saved=false}
        refresh();
    };
    $('sheet').append(card);
}
$('filter').onclick=()=>{filtered=!filtered;refresh()};
$('copy').onclick=async()=>{
    const text='Bellwick primaries\n'+[...picks].map(id=>family(id).name).join('\n');
    try{await navigator.clipboard.writeText(text);$('copy').textContent='Copied ✓'}
    catch{const box=$('export');box.value=text;box.hidden=false;box.select();box.onblur=()=>box.hidden=true}
};
$('cup').onclick=()=>window.open('arena.html?primaries='+[...picks].join(',')+'&rank='+$('rank').value,'_blank','noopener');
refresh();
})();
