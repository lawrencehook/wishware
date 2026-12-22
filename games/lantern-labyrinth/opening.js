(() => {
    'use strict';
    const M=MazeWorld;
    const beats=[
        ['0–2','A dry well','Learn why Kit counts the roofs. Find the teal Waygate.',0],
        ['2–6','The lookout','Stop its signal or sidestep the Sentinel.',2],
        ['6–10','The brass pump','Open a chest or defeat the guardian. Go home or push on.',3],
        ['10–14','A choice at home','Fill the cistern or turn the mill. Look for what changed.',4],
        ['14–24','A familiar stitch','Light the square. Trace your family mark through the buried city.',1],
        ['24–30','The buried bell','Reach Rowan and the miners on floor 5. Recover the bell.',5]
    ];
    const tests=[
        'Can you find the pump and follow the trail home?',
        'Can you light the square and recover the sluice in one trip?',
        'What do you recognize in the loom’s unfinished street?',
        'Can you name a benefit of charging a toll at the arch?',
        'What connects the council seal to your family?'
    ];
    document.getElementById('beats').innerHTML=beats.map(([time,title,action,art])=>
        '<article><div class="scene">'+storyArt(art)+'<time>'+time+' min</time></div><h3>'+title+'</h3><p>'+action+'</p></article>').join('');
    function diagram(map,run,depth){
        const {start,exit,grid}=map;
        // Use the exact boundary sampled by the level renderer and collision.
        const floor=grid.contours.map(loop=>'M'+loop.map(([x,z])=>
            +x.toFixed(3)+','+(+z.toFixed(3))).join('L')+'Z').join('');
        const trail=({path,points},color,width)=>'<path data-route="'+path.join(' ')+'" d="M'+points.join('L')+
            '" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"/>';
        const markers=run.enemies.filter(e=>e.tier!=='guardian').map(e=>
            '<circle cx="'+e.x/3.2+'" cy="'+e.z/3.2+'" r=".5" fill="#fc8c75"><title>'+e.name+'</title></circle>').join('');
        const treasure=run.chests.map(({room:r,guarded})=>
            '<path transform="translate('+r.cx+' '+r.cz+')" d="M0 -1L1 0 0 1 -1 0Z" fill="#ffd580"><title>'+r.name+(guarded?' · Guarded':'')+'</title></path>').join('');
        const direct=DeepRoutes.guide(run),via=DeepRoutes.guide(run,true);
        const svg='<svg role="img" aria-label="Floor '+depth+' · '+map.layout+' · '+(via.path.length-1)+' steps via two chests" viewBox="2.5 12.5 60 40"><g>'+
            '<g transform="translate(.5 .5)" stroke="#051119" stroke-width=".14">'+
            '<path class="boundary" fill-rule="evenodd" d="'+floor+'" stroke-linejoin="round"/>'+
            trail(direct,'#62dcca',.68)+trail(via,'#ffd580',.36)+
            markers+treasure+'<circle cx="'+start[0]+'" cy="'+start[1]+'" r=".85" fill="#68ffe2"/>'+
            '<path transform="translate('+exit.join(' ')+')" d="M0 -1.2L1 1H-1Z" fill="white"/></g></g></svg>';
        return {svg,direct:direct.metres,via:via.metres};
    }
    const studies=new Map(window.layoutConcepts.map(c=>[c.id,c]));
    document.getElementById('floors').innerHTML=tests.map((question,i)=>{
        const d=i+1,m=CampaignFloor.create(M.openingSeed(d),d),run=new DungeonCombat.Run(m,d),theme=M.theme(d);
        const study=studies.get(m.layoutId);
        const sketch=study?'<figure hidden data-layout="'+study.id+'"><figcaption>Concept · '+study.tag+'</figcaption>'+
            '<canvas width="720" height="480" role="img" aria-label="'+study.name+' · '+study.tag+'"></canvas>'+
            '<p>'+study.description+'</p><small>Playable map</small></figure>':'';
        const bonus=Campaign.projects.find(p=>p.floor===d);
        const action=bonus?bonus.name+' · '+bonus.benefit:m.rooms[1].name+' ahead';
        return '<article style="--tint:#'+theme.stone.toString(16).padStart(6,'0')+';--accent:#'+theme.accent.toString(16).padStart(6,'0')+'">'+
            '<h3><small>0'+d+'</small> '+theme.name+'</h3><span>'+m.layout+'</span>'+sketch+
            '<a class="launch" href="./?opening='+d+'#playtest">'+diagram(m,run,d).svg+'<strong>▶ Play floor '+d+'</strong></a>'+
            '<div class="watch">Watch AI &nbsp; <a href="./?opening='+d+'&pilot=spam#playtest">Bow only</a> · <a href="./?opening='+d+'&pilot=ranger#playtest">Ranger</a></div>'+
            '<div class="data">'+run.enemies.length+' foes · '+m.doors.length+' door'+(m.doors.length===1?'':'s')+' · '+(run.entryRoute.length-1)+' steps direct</div>'+
            '<div class="live"><small>In game</small><p>'+action+'</p></div><div><small>Review</small><p>'+question+'</p></div></article>';
    }).join('');
    const compare=document.getElementById('compare');
    function toggle(show){
        compare.setAttribute('aria-pressed',String(show));
        compare.textContent=show?'Hide concepts':'Compare concepts';
        document.getElementById('concepts').hidden=!show;
        for(const figure of document.querySelectorAll('[data-layout]')){
            figure.hidden=!show;
            if(!show||figure.dataset.drawn)continue;
            const canvas=figure.querySelector('canvas');
            if(typeof Path2D!=='undefined'){
                const ctx=canvas.getContext('2d');
                if(ctx){
                    ctx.scale(2,2);
                    studies.get(figure.dataset.layout).draw(ctx);
                    figure.dataset.drawn='true';
                }
            }
            canvas.hidden=!figure.dataset.drawn;
        }
    }
    compare.onclick=()=>toggle(compare.getAttribute('aria-pressed')!=='true');
    if(location.hash==='#compare')toggle(true);

    // Defer tracing the three later drawings until their sheet is opened.
    const panel=document.getElementById('deep-routes'),surveys=document.getElementById('surveys');
    const notes={
        18:'Cut north at the first fork for treasure. The lower cells bypass the guarded center, but a patrol holds the bend.',
        24:'The stairs are straight ahead. Turn into either wing for a chest, or fight through the guard at the center.',
        27:'Take the two western crossings to skip the far bends. Look for a chest by the first western turn.'
    };
    function showSurveys(){
        if(!panel.open||surveys.childElementCount)return;
        for(const d of DeepRoutes.depths){
            const map=DeepRoutes.create(DeepRoutes.surveySeed(d),d),run=new DungeonCombat.Run(map,d);
            const theme=M.theme(d),study=studies.get(map.layoutId),view=diagram(map,run,d);
            const card=document.createElement('article');
            card.style.setProperty('--tint','#'+theme.stone.toString(16).padStart(6,'0'));
            card.style.setProperty('--accent','#'+theme.accent.toString(16).padStart(6,'0'));
            card.innerHTML='<a class="returning" href="./?survey='+d+'&amp;build=returning#playtest" aria-label="Survey floor '+d+' with the rested F15 Ranger">F15 Ranger ↗</a>'+
                '<h3><small>F'+d+'</small> '+study.name+'</h3><span>'+theme.name+' · '+study.tag+' · '+run.enemies.length+' foes</span>'+
                '<a class="launch" href="./?survey='+d+'#playtest"><span class="maps">'+
                '<canvas width="720" height="480" role="img" aria-label="'+study.name+' concept"></canvas>'+view.svg+'</span>'+
                '<strong>▶ Survey floor '+d+' as veteran</strong></a>'+
                '<div class="data"><b>'+view.direct+' m guardian route</b> · <b>'+view.via+' m via two chests</b></div><p>'+notes[d]+'</p>';
            const canvas=card.querySelector('canvas');
            const ctx=typeof Path2D!=='undefined'&&canvas.getContext('2d');
            if(ctx){ctx.scale(2,2);study.draw(ctx)}
            else canvas.remove();
            surveys.append(card);
        }
    }
    function followLink(){
        if(location.hash!=='#deep-routes')return;
        panel.open=true;showSurveys();panel.scrollIntoView?.();
    }
    panel.ontoggle=()=>{
        if(panel.open)showSurveys();
        else if(location.hash==='#deep-routes')history.replaceState(null,'',location.pathname+location.search);
    };
    window.addEventListener('hashchange',followLink);
    followLink();
})();
