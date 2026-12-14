(() => {
    'use strict';
    const M=MazeWorld;
    const beats=[
        ['0–2','Bellwick','Hear two rings. Find Kit and the teal gate.',0],
        ['2–6','First kill','Find the Wanderer in the lantern light.',2],
        ['6–10','First reward','Open two chests or take on the guardian.',3],
        ['10–14','Return home','See the square lit. Buy a bow upgrade.',4],
        ['14–24','Follow the scarf','Reach the foundry. Evade the charge and push deeper.',1],
        ['24–30','Reunion','Reach floor five. Bring seven people home.',5]
    ];
    const tests=[
        'Can you spot the first enemy before leaving the stairs?',
        'Can you find the healing spring and bring the lanterns home?',
        'Does the scarf catch your eye before the Sentinel charges?',
        'Can you keep both hunters in sight at the fork?',
        'Do the glowing tags make sense once Rowan is safe?'
    ];
    document.getElementById('beats').innerHTML=beats.map(([time,title,action,art])=>
        '<article><div class="scene">'+storyArt(art)+'<time>'+time+' min</time></div><h3>'+title+'</h3><p>'+action+'</p></article>').join('');
    function diagram(map,run,depth){
        const {start,exit,grid}=map;
        let route;
        // Score every ordered pair of different chests on the real walk grid.
        for(const a of run.chests)for(const b of run.chests)if(a!==b){
            const first=[a.room.cx,a.room.cz],second=[b.room.cx,b.room.cz];
            const path=[...M.route(grid,start,first),...M.route(grid,first,second).slice(1),...M.route(grid,second,exit).slice(1)];
            if(!route||path.length<route.length)route=path;
        }
        // Use the exact boundary sampled by the level renderer and collision.
        const floor=grid.contours.map(loop=>'M'+loop.map(([x,z])=>
            +x.toFixed(3)+','+(+z.toFixed(3))).join('L')+'Z').join('');
        const trail=(path,color,width)=>{
            // Keep chest stops while pulling each leg across open floor.
            const stops=new Set(run.chests.map(c=>c.room.cx+','+c.room.cz));
            const points=[path[0]];
            for(let i=1,start=0;i<path.length;i++){
                if(i!==path.length-1&&!stops.has(path[i].join(',')))continue;
                points.push(...M.smoothRoute(grid,path.slice(start,i+1)).slice(1));
                start=i;
            }
            const line='M'+points.slice(0,-1).join('L');
            return '<path data-route="'+path.join(' ')+'" d="'+line+'L'+path.at(-1)+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"/>';
        };
        const markers=run.enemies.filter(e=>e.tier!=='guardian').map(e=>
            '<circle cx="'+e.x/3.2+'" cy="'+e.z/3.2+'" r=".5" fill="#fc8c75"><title>'+e.name+'</title></circle>').join('');
        const treasure=run.chests.map(({room:r,guarded})=>
            '<path transform="translate('+r.cx+' '+r.cz+')" d="M0 -1L1 0 0 1 -1 0Z" fill="#ffd580"><title>'+r.name+(guarded?' · Guarded':'')+'</title></path>').join('');
        return '<svg role="img" aria-label="Floor '+depth+' · '+map.layout+' · '+(route.length-1)+' steps via two chests" viewBox="2.5 12.5 60 40"><g>'+
            '<g transform="translate(.5 .5)" stroke="#051119" stroke-width=".14">'+
            '<path class="boundary" fill-rule="evenodd" d="'+floor+'" stroke-linejoin="round"/>'+
            trail(run.entryRoute,'#62dcca',.68)+trail(route,'#ffd580',.36)+
            markers+treasure+'<circle cx="'+start[0]+'" cy="'+start[1]+'" r=".85" fill="#68ffe2"/>'+
            '<path transform="translate('+exit.join(' ')+')" d="M0 -1.2L1 1H-1Z" fill="white"/></g></g></svg>';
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
            '<a class="launch" href="./?opening='+d+'#playtest">'+diagram(m,run,d)+'<strong>▶ Play floor '+d+'</strong></a>'+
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
})();
