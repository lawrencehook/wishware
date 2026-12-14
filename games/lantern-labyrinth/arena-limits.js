(() => {
'use strict';
const rows=[];
let worker;
function show(content,watch){
    const panel=document.createElement('section');
    content.replaceChildren(panel);
    panel.className='limitGrid';
    const paint=()=>{
        panel.innerHTML='<p>Ranger losses per 100 fights. Each row uses the same families and seeds. Larger mobs add opponents to the same lineup. The Ranger always uses its regular stats and AI.</p>'+
            '<div style="overflow:auto"><table><thead><tr><th>Monsters</th>'+[3,4,5,6,7,8,9].map(n=>'<th>1 vs '+n+'</th>').join('')+'</tr></thead><tbody>'+
            rows.map(({rank,factor,windup,cells,total},i)=>'<tr><th>Rank '+(rank===3?'III':'V')+'<br>'+
                (factor>1?'+50% HP and speed':windup===1?'Standard':Math.round(100*(1-windup))+'% shorter windup')+'</th>'+
                cells.map(({losses,examples,points},j)=>'<td><strong style="color:'+(losses>=total/2?'#ff9c84':losses?'#f5d68b':'#93e3ce')+'">'+losses+' / '+total+'</strong>'+
                    (points?' · '+points+' on points':'')+'<br>'+[1,0].map(k=>examples[k]?'<button data-example="'+[i,j,k].join(',')+'" title="Seed '+examples[k].seed+'">▶ '+(k?'Loss':'Win')+'</button>':'').join('')+'</td>').join('')+'</tr>').join('')+
            '</tbody></table></div><p>'+(rows.at(-1)?.done?rows.at(-1).fights.toLocaleString()+' fights complete.':'Testing more lineups…')+' Win and loss refer to the Ranger. Select either to replay a fight. Shorter windups give less time to dodge. Modified stats apply only to these trials.</p>';
    };
    panel.onclick=e=>{
        const choice=e.target.closest('button')?.dataset.example;
        if(!choice)return;
        const [i,j,k]=choice.split(',');
        watch(rows[i].cells[j].examples[k]);
    };
    paint();
    if(rows.at(-1)?.done)return;
    worker?.terminate();
    rows.length=0;
    worker=new Worker('arena-limits-worker.js');
    worker.onmessage=({data})=>{
        rows.push(data);
        if(panel.isConnected)paint();
        if(data.done)worker.terminate();
    };
    worker.onerror=()=>{panel.textContent='Trial interrupted. Reopen Ranger limits to retry.';worker.terminate()};
    worker.postMessage({});
}
window.ArenaLimits={show};
})();
