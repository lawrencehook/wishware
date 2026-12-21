// An opt-in timing pass on two temporary heroes. No storage or network writes.
(function(root,factory){
    if(typeof module==='object')module.exports=factory();
    else root.BellwickFrames=factory();
})(globalThis,function(){
    'use strict';
    const scenes={
        market:{title:'Inn & market',path:'?homecoming=5&built=01011&bench=market#playtest'},
        patrol:{title:'Den patrol',path:'?opening=3&pilot=ranger&trial=0&bench=patrol#playtest'}
    };
    const count=100,warmup=12;
    function summarize(rows){
        if(rows.length!==count)throw Error('A timing pass requires 100 consecutive frames.');
        function series(key){
            const values=rows.map(row=>row[key]).sort((a,b)=>a-b);
            return {mean:values.reduce((a,b)=>a+b,0)/count,median:(values[49]+values[50])/2,p95:values[94],max:values[99]};
        }
        const interval=series('interval');
        return {fps:1000/interval.mean,interval,update:series('update'),draw:series('draw'),
            calls:series('calls'),triangles:series('triangles'),
            long:rows.filter(r=>r.interval>50).length,shadow:rows.filter(r=>r.shadow).length,
            created:rows.reduce((total,r)=>total+r.created,0)};
    }
    // Only launch these exact, temporary routes. Appending a parameter to a
    // normal game, saved character or interactive spectator must do nothing.
    function sceneFor(path){
        return Object.keys(scenes).find(key=>scenes[key].path===path);
    }
    function create(key,emit){
        if(!scenes[key])return null;
        let pending=null,number=0,stopped=false,dimensions='',beginAt,drawAt,shadow,created;
        const rows=[];
        function stop(error){
            if(stopped)return;
            stopped=true;
            emit({key,error,dimensions,at:rows.length});
        }
        function begin(time,width,height,keys){
            if(stopped)return false;
            const size=width+' × '+height;
            if(dimensions&&size!==dimensions){stop('Viewport changed. Repeat at one size.');return false}
            dimensions=size;
            if(pending){
                const interval=time-pending.time;
                if(interval<0){stop('The frame clock changed. Repeat in the foreground.');return false}
                if(number>warmup&&interval===0){stop('The clock resolution is too low to time this frame.');return false}
                if(number>warmup)rows.push({...pending,interval});
                if(rows.length===count){
                    stopped=true;
                    emit({key,at:count,dimensions,rows,stats:summarize(rows)});
                    return false;
                }
            }
            if(number===0||number===warmup||rows.length&&rows.length%10===0)
                emit({key,at:rows.length,dimensions,warming:number<warmup});
            keys.clear();
            if(key==='market'&&number>=warmup)keys.add(number-warmup<50?'KeyW':'KeyS');
            beginAt=time;number++;created=0;
            pending={time};
            return true;
        }
        function drawing(time,needsShadow){drawAt=time;shadow=!!needsShadow}
        function enemy(){created++}
        function end(stamp,info){
            Object.assign(pending,{update:drawAt-beginAt,draw:stamp-drawAt,calls:info?.calls||0,
                triangles:info?.triangles||0,shadow,created});
        }
        return {key,begin,drawing,end,enemy,stop};
    }
    return {create,summarize,sceneFor,scenes,count,warmup};
});
