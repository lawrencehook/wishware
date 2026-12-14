(() => {
    const rows=window.labRoadmap, states=window.labStates;
    const filter=new URLSearchParams(location.search).get('state');
    const active=Object.hasOwn(states,filter)?filter:null;
    document.getElementById('counts').innerHTML=Object.entries(states).map(([key,label])=>
        '<a class="'+key+'" href="?state='+key+'" '+(key===active?'aria-current="page"':'')+'><b>'+
        rows.filter(r=>r[1]===key).length+'</b> '+label+'</a>').join('');
    document.getElementById('heading').textContent=states[active]||'All milestones';
    document.getElementById('rows').innerHTML=rows.filter(r=>!active||r[1]===active).map(([priority,state,name,current,next,link])=>
        '<tr><td>P'+priority+'</td><td><span class="badge '+state+'">'+states[state]+'</span></td><th scope="row">'+
        (link?'<a href="'+link+'">'+name+' ↗</a>':name)+'</th><td>'+current+'</td><td>'+next+'</td></tr>').join('');
})();
