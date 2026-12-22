(() => {
    const query=new URLSearchParams(location.search);
    const ranked=query.get('view')==='priorities';
    document.querySelectorAll('#sections a')[ranked?0:1].setAttribute('aria-current','page');
    if(ranked){
        const data=window.BellwickPriorities;
        const ready=new Set(['loop','hook','choice','place','route','evidence','return','lesson','gates','builds','guardian',
            'flow','ecology','recovery','economy','work','agency','discover','frame','touch','motion','mix','access','art','arena','teams','late','ending','maps','coop']);
        const groups=[['all','All ideas'],['focus','First expedition'],['next','Combat & pacing'],['later','Village & beyond']];
        const group=groups.find(([id])=>id===query.get('group'))||groups[0];
        const subset=id=>data.map((row,i)=>({row,rank:i+1})).filter(({rank})=>
            id==='all'||(rank<=7?'focus':rank<=15?'next':'later')===id);
        document.title='Ranked improvements · The Hollow Bell';
        document.querySelector('h1').textContent='Ranked improvements';
        document.querySelector('h1 + span').textContent='The Hollow Bell  /  Expedition and village';
        document.querySelector('main').className='priorities';
        document.getElementById('counts').innerHTML=groups.map(([id,label],i)=>
            '<a class="'+['done','review','active','later'][i]+'" href="?view=priorities&group='+id+'" '+(group[0]===id?'aria-current="page"':'')+'><b>'+subset(id).length+'</b>'+label+'</a>').join('');
        document.getElementById('heading').textContent=group[1];
        document.querySelector('.line small a').href='?view=priorities';
        const basis=document.getElementById('basis');
        basis.hidden=false;
        basis.textContent='Rank reflects player impact, frequency, dependencies and effort. The first seven form one playable loop. S, M and L estimate effort. Choose a title to try it.';
        document.querySelector('thead tr').innerHTML='<th>Rank</th><th>State</th><th>Improvement</th><th>Evidence &amp; context</th><th>What to verify</th><th>Size</th>';
        document.getElementById('rows').innerHTML=subset(group[0]).map(({row:[key,area,title,why,check,size,url],rank})=>{
            const state=key==='human'?'next':ready.has(key)?'review':key==='lab'?'active':'later';
            return '<tr id="'+key+'"><td>'+String(rank).padStart(2,'0')+'</td><td><span class="badge '+state+'">'+labStates[state]+'</span></td><th scope="row"><small>'+area+'</small><a href="'+url+'">'+title+'&nbsp;↗</a></th><td>'+why+'</td><td>'+check+'</td><td>'+size+'</td></tr>';
        }).join('');
        document.querySelector('footer').innerHTML='Review in the linked game or lab. Send comments here in chat by rank. &nbsp; <a href="roadmap.html">All milestones ↗</a>';
        return;
    }
    const rows=window.labRoadmap, states=window.labStates;
    const filter=new URLSearchParams(location.search).get('state');
    const active=Object.hasOwn(states,filter)?filter:null;
    document.getElementById('counts').innerHTML=Object.entries(states).map(([key,label])=>
        '<a class="'+key+'" href="?state='+key+'" '+(key===active?'aria-current="page"':'')+'><b>'+
        rows.filter(r=>r[1]===key).length+'</b> '+label+'</a>').join('');
    let visible=rows.filter(r=>!active||r[1]===active);
    document.getElementById('heading').textContent=states[active]||'All milestones';
    if(active==='review'){
        const filters=document.getElementById('reviewGroups'),area=query.get('area');
        const selected=Object.hasOwn(labReviewSets,area)?area:'all';
        filters.hidden=false;
        filters.innerHTML=[['all',['All reviews']],...Object.entries(labReviewSets)].map(([key,[name]])=>{
            const href='?state=review'+(key==='all'?'':'&amp;area='+key);
            return '<a href="'+href+'" '+(key===selected?'aria-current="page"':'')+'>'+name+' · '+labReviewRows(key).length+'</a>';
        }).join('');
        visible=labReviewRows(selected);
    }
    document.getElementById('rows').innerHTML=visible.map(([priority,state,name,current,next,link])=>
        '<tr><td>P'+priority+'</td><td><span class="badge '+state+'">'+states[state]+'</span></td><th scope="row">'+
        (link?'<a href="'+link+'">'+name+' ↗</a>':name)+'</th><td>'+current+'</td><td>'+next+'</td></tr>').join('');
})();
