(() => {
'use strict';
let last;
// Captured before the fixed Ranger's lane-return experiment. Runs use
// playerProfile(0..99), then playerProfile(100..199) for independent checks.
// Reproduce with node design/support-study.js and repeat with --check-set.
function placementStudy(){
    const entries=[
        // floor, deployment, with a note, took damage, clean retreats at first note
        [2,'Resident patrol',[0,0],[53,59],[0,0]],
        [2,'Open posts',[22,31],[8,10],[18,30]],
        [2,'Sheltered flank',[88,78],[23,23],[70,59]],
        [4,'Resident patrol',[0,0],[48,53],[0,0]],
        [4,'Open posts',[63,75],[47,55],[39,44]],
        [4,'Sheltered flank',[42,52],[40,46],[31,40]]
    ];
    const rows=entries.map(([depth,name,notes,hurt,clean])=>{
        const retreats=notes.map((n,i)=>n?clean[i]+'/'+n:'–').join(' · ');
        return '<tr><th scope="row">F'+depth+' · '+name+'</th><td>'+notes.join(' · ')+'</td><td>'+
            hurt.join(' · ')+'</td><td>'+retreats+'</td></tr>';
    }).join('');
    return '<details id="support"'+(location.hash==='#support'?' open':'')+'>'+
        '<summary>How cover changes a support pair · F2 and F4</summary>'+
        '<p>Pond Pip, Tin Pilgrim and Sentinel won 0 of 100 Rank I fights against the Ranger. What happens when the frog can call from cover? We tried the frog and Sentinel in two actual passages, with starter gear.</p>'+
        '<p>The first number covers 100 players. The second covers 100 more. Notes show how often the frog called. Hit shows how many Rangers took damage. Clean retreats cover three metres without taking a hit for 1.8 seconds after the first note.</p>'+
        '<div><table><thead><tr><th>Formation</th><th>Notes</th><th>Hit</th><th>Clean retreats</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
        '<p>Cover helped the caller in the Drowned Harp and hindered it in Antler Wood. Keep the resident patrols here. Pond Pip still debuts on floor 6.</p>'+
        '<small>Isolated passages · Initial December 21 study · <a href="design/support-study.js">Reproduction script ↗</a></small></details>';
}
function show(content,watch){
    const view=document.createElement('section');
    content.append(view);
    const {name,portrait,primaries}=ArenaUI;
    const families=primaries().slice().sort((a,b)=>a-b);
    view.innerHTML='<div class="row"><select aria-label="Mob rank">'+[1,2,3,4,5].map(i=>'<option value="'+i+'">Rank '+i+'</option>').join('')+
        '</select><label><input type="checkbox"> Show close fights first</label></div>'+
        '<p>Your ten primary families make 120 distinct trios. Each fights the Bellwick Ranger 100 times on matching seeds, rotating all six starting orders. Wins belong to the mob. For ties, lower Ranger health and more time spent evading rank higher. The Ranger replay shows its hardest win.</p><div id="results"></div>';
    view.insertAdjacentHTML('afterbegin',placementStudy());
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
