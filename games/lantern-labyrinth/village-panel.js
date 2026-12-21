// Paused field notebook. Only the game owns the hero and commits a project.
(() => {
    'use strict';
    const $=id=>document.getElementById(id);
    const touch=!!window.matchMedia?.('(pointer: coarse)').matches;
    const L=VillageLedger,D=DistrictBook,beats=[...KingdomStory.beats,...D.books];
    const names=['Brass pump','Copper screw','Weaver’s loom','Keystone','Bell seal',...D.books.map(b=>b.name)];
    const round=x=>Number(x.toFixed(1));
    const fmt=x=>round(x).toLocaleString('en-US');
    // A balance just under two days must not read as two full shifts.
    const breadDays=x=>(Math.floor(round(x))>Math.floor(x)?'&lt;':'')+fmt(x);
    const stat=(label,n)=>'<div><b>'+fmt(n)+'</b><small>'+label+'</small></div>';
    // A resident's reason to choose each plan sits beside its known cost
    // and effect. The table below shows the outcomes of this actual month.
    const stakes=[
        [['Cistern','Kit','I could unpack my quilt.','Room for 9 more · Drought relief'],
         ['Mill','Tansy','Give two miners a dawn shift.','+25% bread per baker · +15% on bread exports']],
        [['Barley','Tansy','A child was a coin short today.','Bread prices −22% · Aid up to 5 town gold/day'],
         ['Orchard','Bram','I’ll build the pear crates.','Picking after 14 days · Pears ship first']],
        [['Workshop','Kit','Three weavers are waiting.','Town gets 25% of weaving’s added value'],
         ['Guild','Bram','My apprentice needs a loom.','Second shop · Cloth prices −20%']],
        [['Bridge','Kit','Let the children race across.','Free crossing · 1 town gold/day · +80% freight'],
         ['Toll','Tansy','I can share the milk cart.','0.18 gold per unit traded · +50% freight']],
        [['Hall','Rowan','Let me look for Mum’s name.','2 town gold/day · Yields rise up to 24%'],
         ['Ward','Kit','Six neighbors need beds.','6 new beds · Room for 24 more']],
        [['Bakery','Tansy','I’ll save you the heel.','30 private gold · 3 jobs · +15% bread per shift'],
         ['Sawmill','Bram','I’ll make us a kitchen table.','45 private gold · 3 jobs · +40% timber per worker']],
        [['Road','Kit','I could visit my brother.','95 town gold · Double freight capacity'],
         ['Well','Tansy','Let me retire my last barrel.','75 town gold · Room for 24 more']],
        [['Reserve','Rowan','Save a shelf for newcomers.','1 town gold/day · Keep 4 days of staples'],
         ['Fair','Tansy','A child asked for a tea stall.','2 town gold/day · Attract buyers and settlers']]
    ];
    // Only the ward's place in the ledger proves who needed the bed.
    // Later returns can show an established refuge without recording
    // exactly which floor the player reached before building the cistern.
    function memory(index,side,hero){
        if(index===5&&hero.heritage.room&&window.Backroom)return Backroom.memory(hero.heritage);
        if(index===0 && side===0){
            const order=hero.heritage.works,ward=order.indexOf(9);
            if(ward>=0 && ward<order.indexOf(0))
                return 'A cart turns back at the crossroads. Kit carries the new family’s bedding upstairs.';
            if(hero.highestDepth>=15)
                return 'A cart turns back at the crossroads. Kit carries a rolled quilt upstairs.';
        }
        return beats[index].choices[side][2];
    }
    const stockNote='One bread day means 0.65 loaves per person in stock. Families still have to afford them.';
    function comparison(index,wait,plans){
        const row=(label,read,lower=false,display=fmt)=>{
            const base=read(wait);
            const cells=plans.map(t=>{
                const n=read(t),d=round(round(n)-round(base));
                const good=lower?d<0:d>0;
                const change=d?' <span class="'+(good?'gain':'loss')+'">'+(d>0?'+':'−')+fmt(Math.abs(d))+'</span>':'';
                return '<td>'+display(n)+change+'</td>';
            });
            return '<tr><th scope="row">'+label+'</th><td>'+display(base)+'</td>'+cells.join('')+'</tr>';
        };
        let rows=row('GDP / day',t=>t.gdp)+row('Residents',t=>t.population)+
            row('At work',t=>t.employed)+row('Days short of bread',t=>t.shortDays,true);
        // A stocked shelf and a fed family are different measurements.
        // Use the real closing balance alongside the month's shortage days.
        const stock=index===5 || index===7;
        if(stock)rows+=row('Bread days',t=>t.foodDays,false,breadDays);
        if(index>=6)rows+=row('Happiness · pts',t=>t.happiness);
        if(plans.some(t=>t.capacity!==wait.capacity))rows+=row('Population limit',t=>t.capacity);
        if(index>=5)rows+=index===5?row('Private gold',t=>t.privateGold):row('Town gold',t=>t.treasury);
        let refills='';
        for(const [id,label] of [['flask','Flask'],['thread','Thread']]){
            const quote=t=>L.price({credit:0},t,id);
            if(plans.some(t=>quote(t)!==quote(wait)))refills+=row(label+' · coins',quote,true);
        }
        return '<table class="councilTable"><caption><b>30-day forecast · Days '+(wait.day-29)+'–'+wait.day+'</b> Changes vs waiting</caption>'+
            '<thead><tr><th scope="col">Bellwick</th><th scope="col">Wait</th>'+
            stakes[index].map(([name])=>'<th scope="col">'+name+'</th>').join('')+'</tr></thead><tbody>'+rows+refills+'</tbody></table>'+
            (stock?'<small class="closingStock"><b>Day '+wait.day+'</b> · '+stockNote+'</small>':'')+
            '<small class="provisionNote"><b>+1 free provision</b> · A flask heals up to 25. Thread returns you to the stairs.'+
            (refills?' Prices are for refills.':'')+'</small>';
    }
    // The village can grow on its own. Show what actually happened first,
    // then isolate this vote against the forecast for the same 30 days.
    function monthResult(before,town,wait){
        const measure=(key,label)=>{
            // No one has worked a measured shift on day zero.
            const prior=(before.day||key==='population')?fmt(before[key])+' → ':'';
            return '<div><small>'+label+'</small><b>'+prior+fmt(town[key])+'</b></div>';
        };
        const differences=[];
        function compare(key,one,many=one,lessIsBetter=false){
            const delta=round(round(town[key])-round(wait[key]));
            if(!delta)return;
            const good=lessIsBetter?delta<0:delta>0;
            const count=fmt(Math.abs(delta)),label=Math.abs(delta)===1?one:many;
            const change=key==='gdp'?(delta>0?'+':'−')+count:count+(delta>0?' more':' fewer');
            differences.push('<span class="'+(good?'gain':'loss')+'">'+change+' '+label+'</span>');
        }
        compare('population','resident','residents');
        if(!differences.length)differences.push('Same population');
        compare('capacity','place','places');
        compare('employed','at work');
        compare('gdp','GDP/day');
        compare('shortDays','day short of bread','days short of bread',true);
        return '<section id="monthResult" aria-label="Bellwick on day '+town.day+'"><div>'+
            measure('population','Residents')+measure('employed','At work')+measure('gdp','GDP / day')+'</div>'+
            '<small>Compared with waiting (forecast) · '+differences.join(' · ')+'</small></section>';
    }
    // H and M quote the same real run and purse whenever a page is opened.
    // A saved checkpoint has no live chests or remembered enemy positions.
    function departure(hero,run,deepest,pin,mark){
        const checkpoint=Math.floor(deepest/5)*5;
        if(!run&&!pin&&!checkpoint&&!hero.heritage.works.length&&!hero.coins&&!hero.relics)return null;
        const board=document.createElement('section');
        board.className='townStops';
        board.setAttribute('aria-label','Plan your departure');
        const title=document.createElement('strong');
        const progress=run&&(run.sealed?run.seals+'/2 chests':run.exitLocked?run.gate.name+' still sealed':'Stairs open');
        title.textContent=run?'Resume floor '+run.depth+' · '+progress:
            checkpoint?'Waygate · Latest checkpoint '+checkpoint:'Start a fresh floor 1';
        const help=document.createElement('span');
        help.textContent='Pin a stop and walk there · '+(hero.coins?fmt(hero.coins)+' coins to spend or save':'No travel coins yet');
        const stops=document.createElement('div');
        board.append(title,help,stops);
        function stop(id,name,detail){
            const b=document.createElement('button'),sub=document.createElement('span');
            const marked=pin===id;
            b.type='button';b.dataset.stop=id;
            b.setAttribute('aria-pressed',String(marked));
            b.title=marked?'Clear this pin':'Mark '+name+' on the compass';
            sub.textContent=detail;
            b.append((marked?'Clear · ':'')+name,sub);
            b.onclick=()=>mark(marked?null:id);
            stops.append(b);
        }
        stop('waygate','Waygate',run?'This expedition only':checkpoint?'Choose floor':'Enter floor 1');
        const task=Requests.status(hero);
        if(task?.ready)stop(task.npc,task.name,'+'+task.coins+' coins');
        const missing=hero.maxHealth-hero.health;
        stop('inn','Inn',missing?'+'+missing+' HP free':'Full health');
        const gain=hero.damageAtRank(hero.bowLevel+1)-hero.damage,cost=hero.cost('bow');
        // Only present an either/or when both can be bought individually
        // but not together. Owned bows can already be equipped for free.
        const rival=cost<=hero.coins&&Object.entries(DungeonCombat.BOWS).find(([id,bow])=>
            !hero.bowUnlocks.includes(id)&&bow.price<=hero.coins&&bow.price+cost>hero.coins)?.[1];
        stop('bowyer','Workshop','+'+gain+' damage · '+fmt(cost)+' coins'+
            (rival?' or '+rival.name+' · '+rival.price:''));
        return board;
    }
    function create(handlers){
        const panel=$('villagePanel'),main=$('findContent'),tabs=$('findTabs'),desk=$('villageDesk');
        const notebook=panel.firstElementChild;
        let storySheet=null;
        let index,selected=-1,hero,depth;
        // One council visit can flip between projects and plans repeatedly.
        // Ordered works and the Yard's back room affect the replay.
        // Packing a provision does not.
        const ledger=new Map();
        function settle(record,wait=false){
            const key=[record.works.join(','),record.council,record.room,record.roomAt].join('/')+(wait?'?':'');
            if(!ledger.has(key))ledger.set(key,L.settle(record,wait));
            return ledger.get(key);
        }
        const buttons=beats.map((beat,i)=>{
            const b=document.createElement('button');
            b.id='findTab'+i;
            b.innerHTML='<span>'+(i+1)+' · '+beat.label+'</span><small></small>';
            b.onclick=()=>{index=i;selected=-1;render();b.focus()};
            if(i<5)tabs.append(b);
            return b;
        });
        function showRoute(home){
            const b=$('findRoute');
            b.textContent=home?'Trace a trail home':'Trace a trail to treasure';
            b.onclick=()=>handlers.route(home);
            if (home && L.pending(hero.heritage)>=0 && window.ReturnJog) {
                b.insertAdjacentHTML('afterend','<button id="findJog">Jog home</button><p class="ledgerNote">Jog by holding forward along the teal trail. You slow down near enemies, doors and stairs.</p>');
                $('findJog').onclick=()=>handlers.route(true,true);
            }
        }
        function render(result,keepsake){
            const record=hero.heritage,beat=beats[index],district=index>=5,expanded=hero.highestDepth>=15;
            const known=district?L.pages(record,index)===2:L.found(record,index);
            const side=L.sites(record)[index]??-1,pending=side===-1;
            const foundHere=district?L.districtFor(depth)===index&&D.canSurvey(record,depth):depth===index+1;
            tabs.classList.toggle('districts',expanded);
            const town=settle(record);
            buttons.forEach((b,i)=>{
                if(i>=5){
                    if(!expanded){b.remove();return}
                    if(!b.parentNode)tabs.append(b);
                }
                b.setAttribute('aria-pressed',String(i===index));
                b.lastChild.textContent=L.ready(record,i)?(depth?'In pack':'Choose'):
                    i>=5?(i<L.count(record)?'Built':L.pages(record,i)+'/2 pages'):
                    L.found(record,i)?'Built':depth===i+1?'Here':'Missing';
                b.classList.toggle('new',L.ready(record,i));
            });
            $('villageKicker').textContent='Bellwick · '+town.role+' · '+L.count(record)+' / '+(expanded?8:5)+' built';
            $('villageNotice').textContent='';
            main.innerHTML='<div class="findHeader"><svg viewBox="-55 -55 110 110" aria-hidden="true"><circle r="51"/><path d="'+beat.glyph+'"/></svg><div>'+
                '<small>'+(district?'Floors '+beat.from+'–'+(beat.from+4):'Floor '+(index+1))+' · '+
                (known?names[index]:district?'District survey':'Lost invention')+'</small><h1 id="findTitle">'+
                (known?beat.title:'Find the '+names[index].toLowerCase())+'</h1><p>'+
                (known?beat.story:district?'Find pages on two different floors. Open a chest or defeat the guardian on each. Pages survive defeat.':
                    'Claim a chest or defeat the guardian on floor '+(index+1)+'. The discovery survives defeat. Return by the arrival stairs when you’re ready to build.')+'</p></div></div>';
            if(district&&!known){
                const strip=D.sheet(record,index).map(row=>'<li'+(row.done?' class="collected"':'')+
                    (depth===row.floor?' aria-current="location"':'')+'>'+row.floor+'<small>'+
                    (row.done?'✓ Found':depth===row.floor?'Here':'Missing')+'</small></li>').join('');
                main.insertAdjacentHTML('beforeend','<ol class="surveyStrip" aria-label="Surveyed floors">'+strip+'</ol>');
            }
            if(!known){
                if(foundHere){
                    main.insertAdjacentHTML('beforeend','<button id="findRoute"></button>');
                    showRoute(false);
                }else if(depth&&district){
                    const task=D.task(record,depth,hero.highestDepth);
                    const text=task?.hint.startsWith('H for a trail home')?'Use the arrival stairs to return to Bellwick.':
                        'You are on floor '+depth+'. '+(touch?'Tap Map':'Open the map with M')+' to trace a route to the next floor.';
                    main.insertAdjacentHTML('beforeend','<p class="ledgerNote">'+text+'</p><button id="findRoute"></button>');
                    showRoute(true);
                }else if(depth){
                    main.insertAdjacentHTML('beforeend','<p class="ledgerNote">You are on floor '+depth+'. '+(touch?'Tap Map':'Open the map with M')+' to plan your route.</p>');
                }else if(district){
                    const start=Math.min(beat.from-1,Math.floor(hero.highestDepth/5)*5);
                    const goal=beat.from;
                    main.insertAdjacentHTML('beforeend','<p class="ledgerNote">Take checkpoint '+start+' at the Waygate and descend to floor '+goal+'.</p>');
                }else main.insertAdjacentHTML('beforeend','<p class="ledgerNote">Enter the teal Waygate. '+(touch?'Tap Finds':'Press H')+' on that floor to trace a treasure trail.</p>');
            }else if(district&&pending&&!L.ready(record,index)){
                const last=record.works.length<5?'Finish the five founding projects':'Build the '+beats[L.count(record)].label.toLowerCase()+' project';
                main.insertAdjacentHTML('beforeend','<p class="ledgerNote">Both pages are safe. '+last+' before calling the council here.</p>');
                if(depth){main.insertAdjacentHTML('beforeend','<button id="findRoute"></button>');showRoute(true)}
            }else if(pending&&depth){
                main.insertAdjacentHTML('beforeend','<p class="councilQuestion">'+beat.question+'</p><p>Decide in Bellwick. Your find is safe if you keep exploring.</p><button id="findRoute"></button>');
                showRoute(true);
            }else if(pending){
                const wait=settle(record,true),plans=[0,1].map(i=>settle(L.build(record,index,i)));
                const source=!district?'Your find pays for construction':index===5?
                    'Your business fund · '+fmt(town.privateGold)+' private gold':'Bellwick’s treasury · '+fmt(town.treasury)+' town gold';
                main.insertAdjacentHTML('beforeend','<p class="councilQuestion">'+beat.question+'</p>'+
                    '<div class="funding">'+source+' · You keep your travel coins</div><div class="findOptions councilPlans" role="group" aria-label="Project previews"></div>'+
                    '<div id="previewChoice">'+comparison(index,wait,plans)+
                    '<div id="reviewPlan" aria-live="polite">Choose a plan above to review it before building.</div></div>');
                const options=main.querySelector('.findOptions');
                for(let i=0;i<2;i++){
                    const b=document.createElement('button');
                    const [,speaker,appeal,effect]=stakes[index][i];
                    const housed=index===0 && i===0 && (hero.highestDepth>=15||record.works.includes(9));
                    const line=housed?'Let the next family stay.':appeal;
                    b.innerHTML='<b>'+beat.choices[i][0]+'</b> <span class="planVoice"><strong>'+speaker+
                        '</strong> “'+line+'”</span> <span class="planEffect">'+effect+'</span>';
                    // The displayed bread days are rounded. Only whole
                    // days from this exact forecast free a baking shift.
                    const hands=index===7&&window.LateFerry?.hands?.(plans[i].foodDays);
                    if(hands){
                        const crew=hands===1?'You':'You + '+(hands-1)+(hands===2?' baker':' bakers');
                        b.insertAdjacentHTML('beforeend','<span class="ferryForecast">Ferry · '+crew+
                            '<br>'+(i?'Tea sellers light Kit’s path.':'One per full bread day, up to 3.')+'</span>');
                    }
                    b.setAttribute('aria-pressed','false');
                    b.setAttribute('aria-controls','previewChoice');
                    b.onclick=()=>preview(options,i,plans[i],wait,town);
                    options.append(b);
                }
                // Reading the other side never commits it. Both plans remain
                // in the ordinary Tab order and Enter selects a preview.
                options.onkeydown=e=>{
                    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
                    e.preventDefault();
                    options.children[Number(e.key==='ArrowRight')].focus();
                };
            }else{
                main.insertAdjacentHTML('beforeend','<div class="homeMemory"><small>Built · '+beat.choices[side][0]+'</small><p>'+memory(index,side,hero)+'</p></div>');
                if(result){
                    const scene=main.querySelector('.homeMemory');
                    scene.firstChild.append(' · Day '+town.day);
                    scene.insertAdjacentHTML('beforeend',monthResult(result.before,town,result.wait));
                }
                if(!depth){
                    const visit=document.createElement('button');
                    visit.id='visitProject';
                    visit.textContent='Visit this project';
                    visit.onclick=()=>handlers.visit(index);
                    main.append(visit);
                    if(index===7 && window.LateFerry?.ready(record)){
                        const ferry=document.createElement('button');
                        ferry.id='ferryVisit';
                        ferry.textContent='Help Rowan · The late ferry';
                        ferry.onclick=()=>open(hero,depth,'ferry');
                        main.append(' ',ferry);
                    }
                    if(handlers.well&&window.LastTicket?.ready(record)){
                        const well=document.createElement('button');
                        well.id='ticketVisit';
                        well.textContent='Visit the well · The last ticket';
                        well.onclick=handlers.well;
                        main.append(' ',well);
                    }
                    const next=L.pending(record);
                    if(next>=0){
                        const button=document.createElement('button');
                        button.textContent='Next find →';
                        button.onclick=()=>{index=next;selected=-1;render();main.focus()};
                        main.append(' ',button);
                    }
                }else{
                    if(depth===1 && index===0){
                        // The pump can leave the other chest seal intact.
                        // Follow the nearest unopened chest, then the gold exit.
                        const forward=document.createElement('button');
                        forward.id='findForward';
                        forward.textContent=hero.sealed?(hero.seals?'Trace to the next chest':'Trace a trail to treasure'):'Trace to the far stairs';
                        forward.onclick=()=>handlers.route(false);
                        main.append(forward,' ');
                    }
                    main.insertAdjacentHTML('beforeend','<button id="findRoute"></button>');
                    showRoute(true);
                }
            }
            if(!depth&&district&&record.council)window.Backroom?.render(main,{index,record,town,settle,handlers,render});
            drawDesk(town);
            return window.Keepsakes?.render(tabs,hero,depth,handlers,keepsake);
        }
        function metrics(t,district=!!hero.heritage.council){
            const costs='Refills after free provisions · Flask '+L.price({credit:0},t,'flask')+' coins · Thread '+L.price({credit:0},t,'thread')+' coins';
            const closing=district?'<details class="householdScore"><summary>Day '+t.day+' · '+breadDays(t.foodDays)+
                ' bread days · '+fmt(t.happiness)+' happiness pts</summary><small>'+stockNote+
                ' Happiness averages household scores on the last day.</small></details>':'';
            return '<div class="findStats">'+stat('Residents',t.population)+stat('GDP / day',t.gdp)+stat('Businesses',t.businesses)+
                stat('Shortage days',t.shortDays)+stat('Town gold',t.treasury)+stat('Private gold',t.privateGold)+'</div>'+closing+'<small class="refills">'+costs+'</small>';
        }
        function preview(options,pick,forecast,wait,before){
            const review=$('reviewPlan');
            if(selected===pick){review.scrollIntoView?.({block:'nearest'});return}
            selected=pick;
            [...options.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===pick)));
            $('previewChoice').dataset.pick=pick;
            const choice=beats[index].choices[pick];
            const effect=index<5?HeritageEconomy.incentive(index,pick):
                index===6 && pick===0 && L.choices(hero.heritage)[3]===0 ?
                'Spend 95 town gold to double freight capacity. The public bridge already gets you the best trade prices.' : choice[1];
            const diff=(key,unit)=>{
                const amount=round(round(forecast[key])-round(wait[key]));
                return (amount>0?'+':'')+fmt(amount)+' '+unit;
            };
            const delta=[diff('gdp','GDP/day'),diff('population','residents'),diff('treasury','town gold'),
                diff('privateGold','private gold'),diff('shortDays','shortage days')].join(' · ');
            review.innerHTML='<div class="councilBar"><b>'+choice[0]+'</b><button id="commission">'+
                (handlers.temporary?'Build for this session':'Build permanently')+'</button></div>'+
                '<details><summary>Project details and full ledger</summary><p>'+effect+'</p>'+metrics(forecast,index>=5)+
                '<p class="forecastDelta">Compared with waiting 30 days · '+delta+'</p>'+
                '<small>GDP is the daily average. People, jobs and balances are shown on day '+wait.day+'.</small></details>';
            const confirm=$('commission');
            review.scrollIntoView?.({block:'nearest'});
            confirm.onclick=()=>{
                if(confirm!==$('commission')||!handlers.build(index,pick))return;
                selected=-1;render({before,wait});main.focus();
                $('monthResult')?.scrollIntoView?.({block:'nearest'});
                $('villageNotice').textContent='One month later · '+(handlers.saved()?'Project saved.':'This project lasts for this session.');
            };
        }
        function drawDesk(town){
            const s=hero.heritage;
            desk.hidden=!s.works.length;
            if(desk.hidden)return;
            const month=town.day/30;
            desk.innerHTML=$('previewChoice')||$('monthResult')?'<details><summary>Current ledger · Month '+month+'</summary>'+metrics(town)+'</details>':
                '<div class="councilBar"><small>Bellwick · Month '+month+'</small><small>Last 30 days</small></div>'+metrics(town);
            if(s.pack){
                const heal=s.pack==='flask';
                const key=touch?'Tap “'+(heal?'Heal':'To stairs')+'”':'Press C';
                const effect=heal?' to restore up to 25 HP.':touch?'. Your progress on this floor is safe.':
                    ' to return to the arrival stairs. The floor stays as you left it.';
                desk.insertAdjacentHTML('beforeend','<p><b>Packed · '+L.items[s.pack].name+'</b> · '+key+
                    (depth?'':' in the dungeon')+effect+'</p>');
                if(!depth&&!$('previewChoice'))showDeparture();
                return;
            }
            if(depth){
                desk.insertAdjacentHTML('beforeend','<p>Return to Bellwick to pack a provision.</p>');
                return;
            }
            desk.insertAdjacentHTML('beforeend','<div class="councilBar"><b>Pack one provision · Optional</b><small>'+hero.coins+' coins · '+s.credit+' free</small></div><div class="findOptions"></div>');
            for(const [id,item] of Object.entries(L.items)){
                const price=L.price(s,town,id),b=document.createElement('button');
                b.innerHTML='<b>'+item.name+' · '+(price?price+' coins':'Free')+'</b><span>'+item.hint+'</span>';
                b.disabled=hero.coins<price;
                b.onclick=()=>{
                    if(!handlers.pack(id))return;
                    drawDesk(town);
                    $('villageNotice').textContent=item.name+' packed '+(price?'for '+price+' coins.':'for free.');
                    const options=desk.querySelector('.townStops');
                    (options?.querySelector('button')||$('closeVillage')).focus({preventScroll:true});
                    options?.scrollIntoView?.({block:'nearest'});
                };
                desk.lastChild.append(b);
            }
            if(!$('previewChoice'))showDeparture();
        }
        function showDeparture(){
            const stops=handlers.departure?.();
            if(stops)desk.append(stops);
        }
        $('closeVillage').onclick=handlers.close;
        panel.onkeydown=e=>{
            if(e.key!=='Tab')return;
            const targets=[...panel.querySelectorAll('button:enabled,summary')].filter(b=>!b.closest('[hidden]'));
            const first=targets[0],last=targets.at(-1);
            if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
            if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
        };
        function open(current,floor,site){
            // Switching between the Square and its ferry story uses
            // the already priced month. A new run always starts fresh.
            if(current!==hero || (!storySheet && site!=='ferry'))ledger.clear();
            hero=current;depth=floor;
            $('closeVillage').textContent=(depth?'Back to floor '+depth:'Back to town')+(touch?'':' · Esc');
            const s=hero.heritage,waiting=L.pending(s);
            storySheet?.remove();storySheet=null;
            const reading=!depth&&site==='ticket'&&window.LastTicket?.ready(s);
            const ferry=!depth&&site==='ferry'&&window.LateFerry?.ready(s);
            notebook.hidden=!!(reading||ferry);
            panel.setAttribute('aria-labelledby',reading?'ticketTitle':ferry?'ferryTitle':'findTitle');
            if(ferry){
                panel.classList.remove('hidden');
                storySheet=LateFerry.open(panel,s,settle(s),handlers.close,()=>{
                    open(hero,depth,7);
                    $('ferryVisit').focus();
                },handlers);
                return;
            }
            if(reading){
                panel.classList.remove('hidden');
                const labels=L.sites(s).map((side,i)=>stakes[i][side][0]);
                storySheet=LastTicket.open(panel,s,labels,handlers.close);
                return;
            }
            const find=typeof site==='string'?site:null;
            if(find)site=undefined;
            index=site ?? (depth&&depth<=5?depth-1:hero.highestDepth>=15?D.tab(s,depth):waiting>=0?waiting:s.works.length?s.works.at(-1)>>1:0);
            selected=-1;
            const visit=render(null,find);
            panel.classList.remove('hidden');
            panel.scrollTop=0;
            (visit||buttons[index]).focus({preventScroll:true});
        }
        return open;
    }
    window.VillagePanel={create,names,beats,memory,departure};
})();
