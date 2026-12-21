// A bought Yard has one upstairs room. The notebook owns the forecast
// cache. Only the game can confirm a purchase and save it.
(() => {
    'use strict';
    const E=BellwickEconomy,L=VillageLedger;
    const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
    const offer={
        oven:{
            title:'Brick oven',
            glyph:'M3 20v-7a9 9 0 0 1 18 0v7z M7 20v-6a5 5 0 0 1 10 0v6 M8 4V1 M16 4V1 M12 16v-2',
            appeal:'Tansy can bake 35% more per shift at your shop when there’s grain.',
            terms:'You keep a larger share of bakery profits. The other ovens stay as they are.',
            memory:'Tansy opens both ovens. The second chimney smells of crust just beginning to brown.'
        },
        kiln:{
            title:'Seasoning kiln',
            glyph:'M4 8 12 2l8 6z M5 8v13h14V8 M4 16h16 M9 11v2 M15 11v2',
            appeal:'Bram can build with four boards instead of five and sell dry timber to a joiner.',
            terms:'The joiner orders up to one spare board every other day. You keep half the 40% premium.',
            memory:'Bram taps a dry board from the new kiln. It rings clear as a bell.'
        },
        family:{
            title:'A family home',
            glyph:'M12 1l2 7 6-4-4 6 7 2-7 2 4 6-6-4-2 7-2-7-6 4 4-6-7-2 7-2-4-6 6 4z',
            appeal:'“Can I hang my star in the window?” Wren asks. Nia and Cor can work. All three need bread.',
            terms:'They move in today. Five boards make beds. Of your 18 gold, 15 go to the family, two buy bedding and one pays the town permit.',
            memory:'Nia and Cor carry the last quilt upstairs. Wren hangs a paper star in the window.'
        }
    };
    const memory=record=>offer[record.room].memory;
    function forecast(towns,labels,late){
        const row=(title,value)=>'<tr><th scope="row">'+title+'</th>'+
            towns.map(t=>'<td>'+(t?fmt(value(t)):'—')+'</td>').join('')+'</tr>';
        const ferry=late&&window.LateFerry?.hands;
        return '<table class="roomTable"><caption>Day '+towns[0].day+' · 30 days without a new vote</caption>'+
            '<thead><tr><th scope="col">Forecast</th>'+labels.map(x=>'<th scope="col">'+x+'</th>').join('')+
            '</tr></thead><tbody>'+row('Residents',t=>t.population)+row('At work',t=>t.employed)+row('GDP / day',t=>t.gdp)+
            row('You earn',t=>t.earned)+row('Private gold',t=>t.privateGold)+
            (ferry?row('Ferry bakers',t=>ferry(t.foodDays)-1):'')+'</tbody></table>';
    }
    function render(main,{index,record,town,settle,handlers,render:refresh}){
        const header=main.querySelector('.findHeader');
        if(index!==5){
            if(record.room||!handlers.room)return;
            const link=document.createElement('button');
            link.id='roomLink';
            link.textContent='Yard · Your spare room is ready';
            link.onclick=()=>{
                document.getElementById('findTab5').click();
                main.querySelector('#yardRoom button')?.focus();
            };
            header.after(link);
            return;
        }
        const room=document.createElement('section');
        room.id='yardRoom';
        room.tabIndex=-1;
        room.setAttribute('aria-label','The room above your shop');
        if(record.room){
            const day=(5+record.roomAt)*30,future=town.day===day;
            const period=future?settle(record,true):town;
            room.innerHTML='<b>'+offer[record.room].title+' · Day '+day+'</b> · '+E.roomCost+' private gold spent'+
                '<small>'+(future?'Next 30 days without another vote':'Last 30 days')+
                ' · Your earnings '+fmt(period.earned)+' · Private gold on day '+period.day+' · '+fmt(period.privateGold)+'</small>';
            main.querySelector('.homeMemory').after(room);
            return;
        }
        if(!handlers.room)return;
        const bakery=record.council[0]==='0',late=record.council.length===3;
        const choices=[bakery?'oven':'kiln','family'],wait=settle(record,true);
        // A late order includes the final trading month. Earlier orders
        // take effect today, with the next actual vote still up to you.
        const trials=choices.map(key=>{
            const order=L.furnish(record,key,town);
            return order===record?null:settle(order,!late);
        });
        room.innerHTML='<div class="councilBar"><b>One room above the '+(bakery?'bakery':'sawmill')+'</b>'+
            '<small>You hold '+fmt(town.privateGold)+' private gold</small></div>'+
            '<p>Spend '+E.roomCost+' private gold or come back later. You keep your travel coins.</p>'+
            '<div class="roomOptions" role="group" aria-label="Preview a use for the room"></div>'+
            forecast([wait,...trials],['Wait',bakery?'Oven':'Kiln','Home'],late)+
            '<div id="roomReview" aria-live="polite">Select a use to review it before spending.</div>';
        header.after(room);
        const options=room.querySelector('.roomOptions'),review=room.querySelector('#roomReview');
        for(const [i,key] of choices.entries()){
            const item=offer[key],b=document.createElement('button');
            b.type='button';
            b.dataset.room=key;
            b.setAttribute('aria-pressed','false');
            b.setAttribute('aria-controls','roomReview');
            const missing=town.privateGold<E.roomCost?'Needs '+E.roomCost+' private gold':'Needs '+E.roomBoards+' timber';
            b.disabled=!trials[i];
            b.innerHTML='<b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+item.glyph+'"/></svg>'+
                item.title+'</b><span>'+(b.disabled?missing:item.appeal)+'</span>';
            options.append(b);
            b.onclick=()=>{
                for(const option of options.children)option.setAttribute('aria-pressed',String(option===b));
                room.dataset.choice=String(i);
                review.innerHTML='<p>'+item.terms+'</p><div class="councilBar"><small>'+
                    (late?'Includes the month through day '+wait.day+'.':'Takes effect today. Your next vote may change the forecast.')+
                    '</small><button id="roomConfirm">'+(handlers.temporary?'Choose for this session':'Choose permanently')+'</button></div>';
                const confirm=review.querySelector('button');
                confirm.setAttribute('aria-label',confirm.textContent+' · '+item.title+' · '+E.roomCost+' private gold');
                confirm.onclick=()=>{
                    if(main.querySelector('#roomConfirm')!==confirm||!handlers.room(key))return;
                    refresh();
                    main.querySelector('#yardRoom').focus();
                    const change=key==='family'?'Nia, Cor and Wren have moved in.':item.title+' installed.';
                    document.getElementById('villageNotice').textContent=change+(handlers.saved()?' Saved.':' This session only.');
                };
                review.scrollIntoView?.({block:'nearest'});
            };
        }
        options.onkeydown=e=>{
            if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
            e.preventDefault();
            options.children[Number(e.key==='ArrowRight')].focus();
        };
    }
    // A temporary ferry starts with the same first Yard vote as the lab.
    // Buy at day 180, then vote twice. A late order would add a month.
    function ferryTrial(complete,key){
        const votes=complete.council,bakery=votes[0]==='0';
        const labels={wait:'Wait',[bakery?'oven':'kiln']:bakery?'Oven':'Kiln',family:'Home'};
        if(!Object.hasOwn(labels,key))return null;
        const plan=L.choices(complete).join('');
        let record=complete;
        if(key!=='wait'){
            const yard=DistrictBook.preview(3,plan,votes[0]);
            const order=L.furnish(yard,key);
            if(!order.room)return null;
            record=L.build(L.build(order,6,+votes[1]),7,+votes[2]);
        }
        const name=(bakery?'Bakery':'Sawmill')+' · '+(key==='wait'?'Empty room':offer[key].title);
        const study='economy.html?study=room&built='+plan+'&yard='+(bakery?'bakery':'mill')+'&votes='+votes.slice(1);
        const url='./?district=3&built='+plan+'&council='+votes+'&moment=ferry&room=';
        const links=Object.keys(labels).filter(k=>k!==key).map(k=>[labels[k],url+k+'#playtest']);
        links.push(['Study',study]);
        return {record,name,study,links};
    }
    window.Backroom={render,memory,ferryTrial};
})();
