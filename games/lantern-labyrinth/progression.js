(() => {
    const icons=[
        'M6 6Q35 3 34 34L6 6M4 36L34 6M25 6H34V15M4 30V36H10',
        'M6 34L15 25M8 20L20 32M13 23L29 5L36 4L35 11L18 28',
        'M20 4L31 12V28L20 36L9 28V12ZM20 10L26 20L20 30L14 20ZM4 20H9M31 20H36'
    ];
    const kits=[[['ranger',6],['trapper',4]],[['duelist',31],['warden',6]],[['arcanist',12]]];
    document.getElementById('paths').innerHTML=Arts.paths.map(([name,key,...skills],i)=>
        '<article><h3><svg viewBox="0 0 40 40" aria-hidden="true"><path stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none" d="'+icons[i]+'"/></svg>'+
        name+'<small>'+key+'</small></h3><ol>'+skills.map(([title,description],j)=>
            '<li><b>'+['I','II','III'][j]+'</b>'+title+'<small>'+description+'</small></li>').join('')+
        '</ol><small>Related arena prototypes</small>'+kits[i].map(([id,model])=>{
            const build=RangerBuilds.resolve(id);
            return '<a href="ranger-studio.html?build='+id+'&model='+model+'">'+build.gear+' · '+build.skill+' ↗<small>'+build.description+'</small></a>';
        }).join('')+'</article>').join('');
})();
