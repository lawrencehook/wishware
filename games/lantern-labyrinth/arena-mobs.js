(() => {
'use strict';
let last;
function show(content,watch){
    const view=document.createElement('section');
    content.append(view);
    const {name,portrait,primaries}=ArenaUI;
    const families=primaries().slice().sort((a,b)=>a-b);
    view.innerHTML='<div class="row"><select aria-label="Mob rank">'+[1,2,3,4,5].map(i=>'<option value="'+i+'">Rank '+i+'</option>').join('')+
        '</select><label><input type="checkbox"> Show close fights first</label></div>'+
        '<p>Your ten primary families make 120 distinct trios. Each fights the Bellwick Ranger 100 times on matching seeds, rotating all six starting orders. Wins belong to the mob. For ties, lower Ranger health and more time spent evading rank higher. The Ranger replay shows its hardest win.</p><div id="results"></div>';
    const out=view.querySelector('#results'),rank=view.querySelector('select'),close=view.querySelector('input');
    rank.value=last?.tier||3;
    let worker;
    function render(){
        const rows=last.rows.slice();
        if(close.checked)rows.sort((a,b)=>Math.abs(a.wins-last.games/2)-Math.abs(b.wins-last.games/2));
        out.innerHTML='<table><thead><tr><th>Mob</th><th>Wins</th><th>Avg time</th><th>Avg Ranger HP left</th><th>Avg evasion</th><th>Replay winner</th></tr></thead><tbody>'+
            rows.map((r,i)=>'<tr><td>'+r.trio.map(id=>portrait(id)+' '+name(id)).join(' ')+'</td><td>'+r.wins+'/'+last.games+'</td><td>'+r.time.toFixed(1)+'s</td><td>'+r.hp.toFixed(1)+'</td><td>'+r.pressure.toFixed(2)+'s</td><td>'+
            [1,0].map(t=>r.examples[t]?'<button data-row="'+i+'" data-side="'+t+'">'+(t?'Mob':'Ranger')+'</button>':'').join('')+'</td></tr>').join('')+'</tbody></table>';
        out.scrollTop=0;
        out.onclick=e=>{
            const b=e.target.closest('button');
            if(b)watch(rows[b.dataset.row].examples[b.dataset.side]);
        };
    }
    function run(){
        worker?.terminate();
        const tier=+rank.value,ids=families.map(n=>(n-1)*5+tier-1);
        if(last?.key===ids.join(',')){close.disabled=false;return render()}
        out.textContent='Testing 12,000 encounters…';close.disabled=true;
        worker=new Worker('arena-mobs-worker.js');
        worker.onmessage=({data})=>{
            worker.terminate();
            if(!view.isConnected)return;
            last={...data,tier,key:ids.join(',')};close.disabled=false;render();
        };
        worker.onerror=()=>{out.textContent='Could not complete the trial. Please reopen the mob study.';worker.terminate()};
        worker.postMessage({ids,seed:19});
    }
    rank.onchange=run;
    close.onchange=render;
    run();
}
window.ArenaMobs={show};
})();
