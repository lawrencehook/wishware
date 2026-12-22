(() => {
    'use strict';
    const {scenes,count}=BellwickFrames,$=id=>document.getElementById(id),runs=[];
    const browser=navigator.userAgent.match(/(Firefox|Edg|Chrome|Version)\/[\d.]+/)?.[0]||'This browser';
    $('browser').textContent=browser.replace('Version/','Safari/').replace('/',' ')+' · Local measurements · No uploads';
    let current=null,queue=[],live=null,timeout;
    const fmt=n=>n.toFixed(1);
    function busy(on){
        $('cancel').hidden=!on;
        for(const button of document.querySelectorAll('[data-run]'))button.disabled=on;
    }
    function finish(message){
        clearTimeout(timeout);
        busy(false);current=null;queue=[];
        if(message){
            live?.remove();live=null;
            $('intro').hidden=false;
            $('status').textContent=message;
        }
    }
    function launch(){
        current=queue.shift();
        if(!current)return finish();
        busy(true);
        const scene=scenes[current];
        $('intro').hidden=true;
        $('trace').replaceChildren();$('details').replaceChildren();
        $('scene').textContent=scene.title;$('status').textContent='Loading the 3D view…';
        $('count').textContent='0 / '+count;$('progress').value=0;
        const frame=document.createElement('iframe');
        frame.src='./'+scene.path;frame.title=scene.title+' timing pass';frame.tabIndex=-1;
        live?.remove();live=frame;
        $('screen').append(frame);
        timeout=setTimeout(()=>finish('No active frames received. Check WebGL and try again.'),90000);
    }
    function inspect(result){
        const {stats,rows,dimensions,key}=result;
        $('scene').textContent=scenes[key].title;
        $('progress').value=count;$('count').textContent='100 / 100';
        $('status').textContent=dimensions+' · '+stats.long+' frames over 50 ms';
        const peak=stats.interval.max;
        const trace=$('trace');
        trace.replaceChildren();
        rows.forEach((r,i)=>{
            const bar=document.createElement('i');
            bar.style.height=Math.max(2,r.interval/peak*100)+'%';
            if(r.interval>50)bar.className='long';
            bar.title='Frame '+(i+1)+' · '+fmt(r.interval)+' ms'+(r.shadow?' · shadow pass':'')+(r.created?' · '+r.created+' new models':'');
            trace.append(bar);
        });
        const details=$('details');
        details.replaceChildren();
        const worst=rows.indexOf(rows.find(r=>r.interval===peak));
        for(const [label,value] of [['Median interval',fmt(stats.interval.median)+' ms'],['95th percentile',fmt(stats.interval.p95)+' ms'],
            ['Worst · frame '+(worst+1),fmt(peak)+' ms'],['Shadow passes',stats.shadow],['New enemy models',stats.created]]){
            const dt=document.createElement('dt'),dd=document.createElement('dd');
            dt.textContent=label;dd.textContent=value;details.append(dt,dd);
        }
        for(const tr of $('runs').children){
            if(runs[Number(tr.dataset.index)]===result)tr.setAttribute('aria-current','true');
            else tr.removeAttribute('aria-current');
        }
    }
    function append(result){
        if(!runs.length)$('runs').replaceChildren();
        const {stats:s,key,dimensions,graphics}=result;
        const tr=document.createElement('tr');
        tr.dataset.index=runs.length;runs.push(result);
        const open=document.createElement('button');
        open.textContent=runs.length+' · '+scenes[key].title;
        open.onclick=()=>{if(!current)inspect(result)};
        tr.insertCell().append(open);
        for(const value of [dimensions,graphics,fmt(s.fps),fmt(s.interval.median),fmt(s.interval.p95),fmt(s.interval.max),s.long,fmt(s.update.p95),
            fmt(s.draw.p95),Math.round(s.calls.mean),Math.round(s.triangles.mean).toLocaleString('en-US')])tr.insertCell().textContent=value;
        $('runs').prepend(tr);
        $('download').disabled=false;
        inspect(result);
    }
    window.addEventListener('message',event=>{
        if(!current||event.source!==live?.contentWindow||event.origin!==location.origin)return;
        const result=event.data?.bellwickFrames;
        if(result?.key!==current)return;
        if(result.error)return finish(result.error);
        $('progress').value=result.at;
        $('count').textContent=result.at+' / '+count;
        $('status').textContent=result.warming?'Warming up…':result.dimensions+' · Keep this tab visible';
        clearTimeout(timeout);
        if(result.stats){append(result);launch()}
        else timeout=setTimeout(()=>finish('Playback stalled. Keep the game visible and try again.'),90000);
    });
    for(const button of document.querySelectorAll('[data-run]'))button.onclick=()=>{
        queue=button.dataset.run==='both'?Object.keys(scenes):[button.dataset.run];
        launch();
    };
    $('cancel').onclick=()=>finish('Run stopped. Partial samples were discarded.');
    $('download').onclick=()=>{
        const rows=['run,route,browser,buffer,graphics,frame,interval_ms,update_ms,draw_ms,draw_calls,triangles,shadow_refresh,new_models'];
        runs.forEach(({key,dimensions,graphics,rows:samples},i)=>samples.forEach((r,n)=>rows.push(
            [i+1,key,browser,dimensions,graphics,n+1,r.interval,r.update,r.draw,r.calls,r.triangles,Number(r.shadow),r.created].join(','))));
        const url=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));
        const a=document.createElement('a');a.href=url;a.download='bellwick-frame-times.csv';a.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
})();
