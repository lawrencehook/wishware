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
        history.replaceState(null,'',url);
    }
    refresh();
})();
