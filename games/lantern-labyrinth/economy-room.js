// A read-only comparison. Changing the filters never touches a game save or
// the sandbox timeline. Only one 100-seed worker runs at a time.
window.EconomyRoom=(()=>{
    'use strict';
    const $=id=>document.getElementById(id);
    const labels={population:'Residents',gdp:'GDP / day',privateGold:'Private gold',earned:'Owner earnings',
        foodDays:'Bread days',bakers:'Ferry bakers',shortDays:'Days short',flask:'Flask · coins'};
    const works=[['Cistern','Mill wheel'],['Barley','Orchard'],['Workshop','Guild'],['Bridge','Toll'],['Hall','Ward']];
    const title=votes=>(votes[0]==='0'?'Road':'Well')+' + '+(votes[1]==='0'?'reserve':'fair');
    const numbers=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
    const fmt=n=>numbers.format(Number(n.toFixed(2))||0);
    const delta=m=>m.mean[2]-m.mean[1];
    const signed=n=>(n.toFixed(2)>0?'+':'')+fmt(n);
    // Only the 32 founding plans and two shops can be selected. Keep
    // completed comparisons in this page while the player flips between them.
    const results=new Map();
    let worker,selectedVotes;
    function show({plan,firm,upgrade,seeds,rows}){
        const machine=upgrade==='oven'?'Oven':'Kiln';
        const body=$('roomVotes'),detail=$('roomDetail');
        function choose(index){
            const {votes,metrics,game,repaid}=rows[index];
            selectedVotes=votes;
            if(location.protocol!=='file:')history.replaceState(null,'','?study=room&built='+plan+'&yard='+firm+'&votes='+votes);
            [...body.querySelectorAll('button')].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
            const cash=metrics.privateGold.mean;
            $('roomPolicy').textContent=title(votes);
            $('roomPayback').textContent='The '+upgrade+' left more private gold than waiting in '+repaid+
                ' of '+seeds+' villages. Average after the 18-gold cost · '+signed(cash[1]-cash[0])+'.';
            detail.innerHTML='<thead><tr><th>100 seeds</th><th>Wait</th><th>'+machine+'</th><th>Home</th>'+
                '<th>Home Δ</th><th>Higher / lower</th></tr></thead><tbody>'+
                Object.entries(labels).map(([key,label])=>{
                    const m=metrics[key];
                    return '<tr><th scope="row">'+label+'</th>'+m.mean.map(n=>'<td>'+fmt(n)+'</td>').join('')+
                        '<td>'+signed(delta(m))+'</td><td>'+m.higher+' / '+m.lower+'</td></tr>';
                }).join('')+'</tbody>';
            const ferry='./?district=3&amp;built='+plan+'&amp;council='+(firm==='mill'?'1':'0')+votes+'&amp;moment=ferry&amp;room=';
            const extra=game[2].bakers-game[1].bakers;
            const {higher,lower}=metrics.bakers;
            const count=extra>0?higher:extra<0?lower:seeds-higher-lower;
            const effect=extra?'A home leaves '+(extra>0?'more':'fewer')+' bakers free than the '+upgrade:
                'A home and the '+upgrade+' free the same number of bakers';
            $('roomReplay').textContent=effect+' here. That happened in '+count+' of '+seeds+' villages.';
            $('roomGame').innerHTML='<thead><tr><th>Ferry · Seed 1</th><th>People</th><th>GDP / day</th>'+
                '<th>Private gold</th><th>Bakers</th></tr></thead><tbody>'+
                game.map((t,i)=>'<tr><th scope="row"><a href="'+ferry+['wait',upgrade,'family'][i]+'#playtest">'+
                    ['Wait',machine,'Home'][i]+' ↗</a></th>'+
                    [t.population,t.gdp,t.privateGold,t.bakers].map(n=>'<td>'+fmt(n)+'</td>').join('')+'</tr>').join('')+'</tbody>';
        }
        body.innerHTML=rows.map(({votes,metrics:m})=>'<tr><td><button aria-controls="roomFocus">'+title(votes)+'</button></td>'+
            ['population','gdp','privateGold'].map(key=>'<td>'+signed(delta(m[key]))+'</td>').join('')+
            '<td>'+m.bakers.higher+' / '+m.bakers.lower+'</td></tr>').join('');
        [...body.querySelectorAll('button')].forEach((b,i)=>b.onclick=()=>choose(i));
        $('roomStatus').textContent='Day 240 · Home minus '+upgrade+' · 100 paired seeds per row';
        const selected=rows.findIndex(r=>r.votes===selectedVotes);
        choose(selected>=0?selected:firm==='mill'?3:1);
        $('roomResults').hidden=false;
    }
    function run(){
        worker?.terminate();
        worker=null;
        const plan=$('roomPlan').value,firm=$('roomFirm').value;
        const link='?study=room&built='+plan+'&yard='+firm;
        if(location.protocol!=='file:')history.replaceState(null,'',link+(/^[01]{2}$/.test(selectedVotes)?'&votes='+selectedVotes:''));
        $('roomJump').href='./?district=2&built='+plan+'&council='+(firm==='bakery'?'0':'1')+'&moment=room#playtest';
        if(results.has(link)){show(results.get(link));return}
        $('roomStatus').textContent='Replaying 100 matched villages…';
        $('roomResults').hidden=true;
        function fail(){
            worker?.terminate();
            $('roomStatus').textContent='No comparison available. Open this lab on the local server and try again.';
        }
        try{
            const current=worker=new Worker('room-study.js?v=2');
            current.onmessage=({data})=>{
                if(current!==worker)return;
                if(data.progress)$('roomStatus').textContent=data.progress+' / 100 seeds · four policy pairs';
                if(data.result){
                    current.terminate();
                    worker=null;
                    results.set(link,data.result);
                    show(data.result);
                }
            };
            current.onerror=()=>{if(current===worker)fail()};
            current.postMessage({plan,firm});
        }catch{fail()}
    }
    function open(params){
        selectedVotes=params.get('votes');
        const main=document.querySelector('main'),nav=main.querySelector('.studies');
        main.replaceChildren(nav);
        for(const a of nav.querySelectorAll('a[href^="#"]'))a.remove();
        nav.querySelector('[href="?study=room"]').setAttribute('aria-current','page');
        document.title='The spare room · Bellwick economy';
        main.id='roomLab';
        main.insertAdjacentHTML('afterbegin','<h1>The spare room <em>Economy lab</em></h1>');
        main.insertAdjacentHTML('beforeend','<section class="panel"><div class="bar">'+
            '<label>Founding plan <select id="roomPlan"></select></label>'+
            '<label>Yard <select id="roomFirm"><option value="bakery">Bakery</option><option value="mill">Sawmill</option></select></label>'+
            '<a id="roomJump">Try in Bellwick · Temporary ↗</a></div>'+
            '<p>On day 180, spend 18 private gold to house Nia’s family or expand the shop. Compare both with leaving the room empty. These filters never change a save.</p>'+
            '<div id="roomStatus" role="status"></div></section>'+
            '<div id="roomResults" hidden><div class="grid"><section class="panel">'+
            '<h2>How later votes change the choice</h2><div class="scroll"><table aria-label="Home versus equipment by policy"><thead><tr>'+
            '<th>Next votes</th><th>People Δ</th><th>GDP / day Δ</th><th>Your gold Δ</th><th>More / fewer bakers</th>'+
            '</tr></thead><tbody id="roomVotes"></tbody></table></div>'+
            '<p>Select the next two votes to see the numbers. Δ is the average with a home minus the equipment. Counts compare the same seed in both cases. Ties are omitted.</p>'+
            '<p id="roomReplay"></p><div class="scroll"><table id="roomGame" aria-label="Play a temporary ferry with seed one"></table></div>'+
            '<p id="roomExamples">Temporary visits · Try a home with <a href="?study=room&amp;built=10001&amp;yard=bakery&amp;votes=01">one fewer baker ↗</a> or '+
            '<a href="?study=room&amp;built=01011&amp;yard=mill&amp;votes=11">two more ↗</a> on the ferry.</p></section>'+
            '<section id="roomFocus" class="panel"><h2 id="roomPolicy" aria-live="polite"></h2><p id="roomPayback"></p>'+
            '<div class="scroll"><table id="roomDetail" aria-labelledby="roomPolicy"></table></div></section></div></div>'+
            '<details><summary>What the comparison measures</summary>'+
            '<p>Seeds 0–99 share weather and export demand. Bellwick builds in floor order through the Yard. Every room choice gets the same road or well on day 180, then a reserve or fair on day 210. The game uses seed 1. Different build orders can change the result.</p>'+
            '<p>The home uses five timber and welcomes three residents. Two can work. The oven raises one bakery’s output when grain is available. The kiln saves a board per build and earns a share of the joiner’s premium.</p>'+
            '<p>GDP is the daily average over days 211–240. Earnings and bread shortages cover those 30 days. Other measures use day 240, including the cash left after spending. Each full day of bread frees a baker for the ferry, up to three. The ranger and tea sellers are separate. Flask prices apply after free provisions.</p></details>');
        for(let i=0;i<32;i++){
            const bits=i.toString(2).padStart(5,'0');
            const name=works.map((pair,j)=>pair[+bits[j]]).join(' · ');
            $('roomPlan').add(new Option(bits+' · '+name,bits));
        }
        $('roomPlan').value=/^[01]{5}$/.test(params.get('built'))?params.get('built'):'01011';
        $('roomFirm').value=params.get('yard')==='mill'?'mill':'bakery';
        $('roomPlan').onchange=$('roomFirm').onchange=run;
        run();
    }
    return {open};
})();
