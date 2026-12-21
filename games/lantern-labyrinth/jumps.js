(() => {
    'use strict';
    const $=id=>document.getElementById(id);
    const params=new URLSearchParams(location.search);
    const {families,primaryModels}=DungeonPatterns;
    const {builds,accessories,focuses,compose}=RangerBuilds;
    const ranks=['I','II','III','IV','V'];
    const chosen=primaryModels();
    const initial=JumpKit.read(params);
    const skillNames=['archery','melee','magic'];
    const presets={
        fresh:{},
        archer:{mastery:6,archery:3,melee:1,power:2,bow:'quick',multi:1,speed:1},
        brawler:{mastery:6,melee:3,magic:1,vitality:3,bow:'heavy',speed:2},
        mage:{mastery:6,magic:3,archery:1,power:1,bow:'piercing',speed:1},
        full:{mastery:10,archery:3,melee:3,magic:3,power:3,multi:2,speed:3,vitality:3}
    };
    function field(parent,id,title,options,value){
        const label=document.createElement('label'),control=document.createElement('select');
        control.id=id;
        label.textContent=title;
        for(const [v,text] of options)control.add(new Option(text,v));
        if([...control.options].some(o=>o.value===String(value)))control.value=value;
        label.append(control);
        $(parent).append(label);
        control.onchange=()=>{
            if(parent==='gear'||parent==='skills')$('preset').value='custom';
            refresh();
        };
        return label;
    }
    function levels(key,title,format=i=>i){
        const [min,max]=JumpKit.ranges[key];
        const options=Array.from({length:max-min+1},(_,i)=>[i+min,format(i+min)]);
        return field(skillNames.includes(key)?'skills':'gear',key,title,options,initial[key]);
    }
    let rank=ranks[Number(params.get('rank'))-1]?Number(params.get('rank')):3;
    const groups=[['Primaries',chosen],['Other families',families.map(f=>f.model).filter(i=>!chosen.includes(i))]];
    for(const [title,models] of groups){
        const group=document.createElement('optgroup');
        group.label=title;
        for(const model of models)group.append(new Option(families[model-1].name,model));
        $('model').append(group);
    }
    const target=Number(params.get('model'));
    $('model').value=Number.isInteger(target)&&families[target-1]?target:chosen[0];
    $('model').onchange=refresh;
    $('pilot').value=['ranger','spam'].includes(params.get('pilot'))?params.get('pilot'):'';
    $('pilot').onchange=refresh;
    for(let i=0;i<5;i++){
        const b=document.createElement('button');
        b.onclick=()=>{rank=i+1;refresh()};
        $('ranks').append(b);
    }
    field('gear','bow','Bow',Object.entries(DungeonCombat.BOWS).map(([id,b])=>[id,b.name]),initial.bow);
    levels('power','Bow level');levels('multi','Arrows per shot',i=>1+i*2);
    levels('speed','Speed level');levels('vitality','Vitality level');levels('mastery','Mastery level');
    for(const [i,key] of skillNames.entries()){
        const names=Arts.paths[i];
        const label=levels(key,names[0],n=>n?ranks[n-1]+' · '+names[n+1][0]:'Untrained');
        const span=document.createElement('span');
        span.append(label.firstChild,$(key));label.append(span,document.createElement('small'));
    }
    for(const id of ['heal','refill']){
        $(id).checked=params.get(id)==='1';$(id).onchange=refresh;
    }
    for(const [id,title,options] of [['build','Specialist',builds],['accessory','Accessory',accessories],['focus','Focus',focuses]])
        field('arenaFields',id,title,options.map(b=>[b.id,b.id==='baseline'?'Baseline':b.name]),params.get(id)||'ranger');
    field('arenaFields','seed','Seed',Array.from({length:100},(_,i)=>[19+i,19+i]),params.get('seed'));
    $('preset').value=params.get('kit')==='1'?'custom':'fresh';
    $('preset').onchange=()=>{
        const next={...JumpKit.read(new URLSearchParams()),...presets[$('preset').value]};
        for(const [key,value] of Object.entries(next))$(key).value=value;
        refresh();
    };
    for(let d=1;d<=5;d++){
        const map=MazeWorld.dungeon(31,MazeWorld.openingSeed(d),d);
        const a=document.createElement('a');
        a.innerHTML='<b>0'+d+'</b>'+map.layout+'<small>Play ↗</small>';
        $('floors').append(a);
    }
    function refresh(){
        const model=Number($('model').value),family=families[model-1],name=family.names[rank-1];
        for(const [i,button] of Array.from($('ranks').children).entries()){
            const n=(model-1)*5+i;
            button.innerHTML='<i class="portrait" style="background-position:'+100*(n%16)/15+'% '+100*Math.floor(n/16)/11+'%"></i>'+ranks[i]+' · '+family.names[i];
            button.setAttribute('aria-pressed',String(rank===i+1));
        }
        const kit={kit:1};
        for(const key of Object.keys(initial))kit[key]=$(key).value;
        const hero=Object.create(DungeonCombat.Run.prototype);
        hero.highestDepth=1;
        JumpKit.apply(hero,new URLSearchParams(kit));
        $('stats').innerHTML='<b>'+hero.maxHealth+'</b> HP　<b>'+hero.speed.toFixed(1)+'</b> speed　<b>'+
            Math.max(1,Math.round(hero.damage*[1,.65,.5][hero.multishotLevel]))+'</b> per arrow · Base floor';
        for(const [i,key] of skillNames.entries()){
            const n=+$(key).value,info=Arts.paths[i];
            $(key).closest('label').lastChild.textContent=n?info[n+1][1]:info[1];
        }
        const budget=Arts.points(hero);
        $('points').textContent=Arts.spent(hero)+' / '+Arts.earned(hero)+' skill points'+
            (budget<0?' · Over budget by '+(-budget)+' for this playtest':' · Within campaign budget');
        $('points').classList.toggle('excess',budget<0);
        const bench={model,rank,...kit,heal:+$('heal').checked,refill:+$('refill').checked};
        $('duel').textContent='▶ Duel '+name;
        $('duel').href='./?warehouse&duel=1&'+new URLSearchParams(bench);
        $('visit').href='./?warehouse&'+new URLSearchParams(bench);
        $('monster').href='studio.html?'+new URLSearchParams({model,rank});
        const pilot=$('pilot').value;
        for(const [i,a] of Array.from($('floors').children).entries()){
            const fixture=pilot?{pilot,trial:0}:{};
            a.href='./?'+new URLSearchParams({opening:i+1,...kit,...fixture})+'#playtest';
            a.lastElementChild.textContent=pilot?'Watch ↗':'Play ↗';
        }
        const build=$('build').value,accessory=$('accessory').value,focus=$('focus').value,seed=$('seed').value;
        $('accessory').disabled=$('focus').disabled=build==='baseline';
        const id=compose(build,accessory,focus),kitAI=RangerBuilds.resolve(id);
        $('summary').innerHTML='<b>'+kitAI.gear+' · '+kitAI.skill+'</b><p>'+kitAI.description+'</p>'+
            (kitAI.hp??100)+' HP · '+(kitAI.speed??5)+' speed';
        $('watch').href='arena.html?'+new URLSearchParams({matchup:(model-1)*5+rank-1,build:id,seed});
        $('studio').href='ranger-studio.html?'+new URLSearchParams({model,rank,build,accessory,focus,seed});
        const url='?'+new URLSearchParams({...bench,build,accessory,focus,seed,pilot});
        $('link').href=url;
        history.replaceState(null,'',url+location.hash);
    }
    refresh();
})();

// Compact tactical diagrams. They show the mechanic, never hidden enemies
// or a suggested path through an unvisited corridor.
(()=>{
    'use strict';
    const sketches={
        fissure:'<path class="wash" d="M27 2H57V62H27Z"/><path d="M29 46 42 39 55 46M29 31 42 24 55 31M29 16 42 9 55 16"/><path class="good" d="M40 53H10l6-6M10 53l6 6"/>',
        burst:'<ellipse class="wash" cx="42" cy="35" rx="25" ry="17"/><path d="M42 35 35 24 37 14M40 32 48 27 56 29 65 21M45 38 54 46 49 56M39 39 35 44 26 46M20 19Q42 1 64 19"/><path class="good" d="M33 35H3l6-6M3 35l6 6M51 35H81l-6-6M81 35l-6 6"/>',
        knot:'<path d="M13 48 32 38 48 18 64 10M24 52 40 43 51 24 71 18M22 13 30 26 47 39 64 47M16 20 23 33 44 47 52 55"/><path class="good" d="M12 34Q41 65 72 23 56 58 27 52"/>',
        chime:'<path class="wash" d="M26 40Q32 36 32 24a10 10 0 0 1 20 0Q52 36 58 40Z"/><circle cx="42" cy="46" r="3"/><path class="good" d="M22 16Q12 27 21 41M15 10Q1 26 13 47M62 16Q72 27 63 41M69 10Q83 26 71 47"/>',
        hook:'<path class="wash" d="M32 19h20v42H32Z"/><path d="M42 5v20q0 12 12 12t11-11l-4 3m4-3 4 3M42 42v16m-6-6 6 6 6-6"/><path class="good" d="M36 43H9l7-7M9 43l7 7"/>',
        echo:'<ellipse cx="42" cy="43" rx="29" ry="12"/><ellipse class="wash" cx="42" cy="43" rx="20" ry="8"/><path d="M35 13Q37 4 42 4T49 13Z"/><path class="good" d="M42 42V18l-6 7M42 18l6 7M24 27Q42 37 60 27"/>',
        refrain:'<path class="wash" fill-rule="evenodd" d="M10 31a32 21 0 1 0 64 0 32 21 0 1 0-64 0M28 31a14 9 0 1 0 28 0 14 9 0 1 0-28 0"/><path class="good" d="M42 60V29l-7 9m7-9 7 9"/>',
        wick:'<path class="wash" d="M28 33Q16 34 11 24C2 8 22 4 29 19Q42 13 55 19C62 4 82 8 73 24Q68 34 56 33Q51 43 42 43T28 33Z"/><path d="M30 26v3m24-3v3M38 33h8l-4 3Z"/><path class="good" d="M42 60V43l-6 7m6-7 6 7M36 58l6-5 6 5M9 35l6 5m60-5-6 5"/>',
        fault:'<path class="wash" d="M9 24Q14 20 14 13a9 9 0 0 1 18 0Q32 20 37 24Z"/><path d="M19 28h8M62 11 58 6M62 11l4-5M62 23Q43 26 47 9L62 16 77 9Q81 26 62 23Z"/><path class="good" d="M43 59 25 34l10 3m-10-3 1 10M43 59 61 30l-10 4m10-4-1 10"/>',
        silk:'<circle cx="20" cy="11" r="6"/><circle cx="64" cy="13" r="6"/><path d="M18 20 46 55M24 20 51 53M59 22 33 55M65 22 38 56M15 6 11 1M24 6 27 2M60 8 56 4M69 8 73 4"/><path class="good" d="M39 48H7l9-8m-9 8 9 8"/>',
        note:'<path d="M21 41a19 13 0 1 0 38 0 19 13 0 1 0-38 0ZM44 32V8l17-3v19M44 29l-6 1a3 3 0 1 0 6 2M61 21l-6 1a3 3 0 1 0 6 2"/><path class="good" d="M40 41 15 59l2-9m-2 9 10 1"/>',
        soulfire:'<path class="wash" d="M42 54Q13 45 35 19L34 33Q47 24 44 5 60 16 52 34L63 23Q69 46 42 54Z"/><path class="good" d="M24 33C5 37 7 47 43 47S83 34 63 33M27 25Q-4 30 15 48M42 54q-11-7 0-18 11 11 0 18Z"/>',
        den:'<circle cx="15" cy="12" r="6"/><circle cx="42" cy="9" r="6"/><circle cx="69" cy="12" r="6"/><path class="good" d="M19 22 42 56 65 22M42 56V19M41 56h2M9 21H5V8M75 21h4V8"/>',
        briars:'<path d="M13 49Q40 25 71 45M9 34Q43 57 68 27M23 40l-3-9 12 6m9-1 7-10 2 11m10-1 10 8-16-1M23 46l2 10 11-12"/><path class="good" d="M13 26 66 9Q50 28 13 26Z"/>'
    };
    for(const d of FieldDrills.all){
        const a=document.createElement('a');
        a.href=FieldDrills.link(d);
        a.id='drill-'+d.id;
        a.dataset.drill=d.id;
        a.innerHTML='<svg viewBox="0 0 84 64" aria-hidden="true">'+sketches[d.id]+'</svg>'+
            '<div><b>F'+d.floor+' · '+d.title+'</b><span>'+d.goal+'</span></div><i aria-hidden="true">↗</i>';
        document.getElementById('drillGrid').append(a);
    }
})();
