// An optional read-only view over the same 100 campaign starts per rule.
(() => {
    const params=new URLSearchParams(location.search);
    if(params.get('view')!=='losses')return;
    const el=id=>document.getElementById(id);
    const node=(tag,text,cls)=>{
        const n=document.createElement(tag);
        if(text!=null)n.textContent=text;
        if(cls)n.className=cls;
        return n;
    };
    el('decisionSummary').hidden=true;
    el('lossLab').hidden=false;
    el('viewLosses').href='decisions.html';
    el('viewLosses').textContent='All decisions';
    document.title='Losses by floor · The Hollow Bell';
    const results=window.decisionResults||{};
    const rules=Object.keys(CampaignPilot.rules).filter(key=>Array.isArray(results[key]?.floorLosses));
    if(!rules.length){
        el('lossFocus').textContent='The next campaign report will include floor attempts and replay links.';
        el('lossLegend').hidden=true;
        return;
    }
    function witness(row,key){
        const clip=row.clip;
        const box=node('div',null,'lossWatch');
        if(!clip){
            box.append(node('strong',row.falls?'No playable clip':row.blocked?'Stair gate':'No defeats here'));
            if(row.blocked)box.append(node('span',row.blocked+' stopped at the stairs.'));
            return box;
        }
        const start=new URLSearchParams({seed:clip.seed,build:'population',player:clip.player,rule:key,at:clip.at,speed:1});
        const watch=node('a','▶ Watch');
        watch.href='campaign-trials.html?'+start;
        const play=node('a','Take over ↗','intervene');
        play.href=clip.link;
        play.title='Start '+clip.lead+' seconds before the fall in a temporary copy.';
        const links=node('div');
        links.append(watch,play);
        box.append(node('strong','Seed '+clip.seed+' · '+clip.cause),links);
        if(row.blocked)box.append(node('span',row.blocked+' stopped at the stairs.'));
        return box;
    }
    function describe(key,d){
        const row=results[key].floorLosses[d-1];
        const head=node('div');
        head.append(node('h2','Floor '+d+' · '+CampaignPilot.rules[key]),
            node('span',row.firstFalls+' of '+row.players+' fell on the first attempt · '+row.untouched+' cleared without a hit'));
        const body=node('div');
        const sorted=Object.entries(row.sources).sort((a,b)=>b[1]-a[1]);
        body.append(node('strong',row.falls+' death'+(row.falls===1?'':'s')+' in '+row.visits+' attempts'));
        const causes=sorted.length?sorted.map(([cause,n])=>cause+' × '+n):
            [row.blocked?'The required stair action was unavailable.':'No defeat recorded.'];
        const line=node('span',causes.slice(0,2).join(' · ')+(causes.length>2?' +'+(causes.length-2)+' more':''));
        line.title=causes.join(' · ');
        body.append(line);
        el('lossFocus').replaceChildren(head,body,witness(row,key));
    }
    const cells=[],width=14;
    let active;
    function select(button,move=false,remember=true){
        if(active){
            active.tabIndex=-1;
            active.removeAttribute('aria-current');
        }
        active=button;
        active.tabIndex=0;
        active.setAttribute('aria-current','true');
        const {rule,depth}=button.dataset;
        describe(rule,Number(depth));
        if(move)button.focus({preventScroll:true});
        if(remember){
            const url=new URL(location.href);
            url.searchParams.set('rule',rule);
            url.searchParams.set('floor',depth);
            history.replaceState(null,'',url);
        }
        // Center a scrolled-to cell without moving the page away from its
        // replay links or putting a floor behind the sticky rule column.
        const table=el('lossCells').closest('.lossTable');
        const r=button.getBoundingClientRect(),bounds=table.getBoundingClientRect();
        const inset=button.closest('tr').firstElementChild.offsetWidth;
        if(r.left<bounds.left+inset||r.right>bounds.right)
            table.scrollLeft+=r.left-bounds.left-(bounds.width+inset-r.width)/2;
        const top=el('lossHead').offsetHeight;
        if(r.top<bounds.top+top || r.bottom>bounds.bottom)
            table.scrollTop+=r.top-bounds.top-(bounds.height+top-r.height)/2;
    }
    const header=node('tr');
    for(const name of ['Campaign rule',...Array.from({length:width},(_,i)=>'F'+(i+1)),'Goal','Deaths']){
        const h=node('th',name);
        h.scope='col';
        if(name==='Goal')h.title='Players who reached floor 15';
        header.append(h);
    }
    el('lossHead').append(header);
    for(const [i,key] of rules.entries()){
        const result=results[key],tr=node('tr'),name=CampaignPilot.rules[key];
        const h=node('th',name);
        h.scope='row';
        tr.append(h);
        for(let j=0;j<width;j++){
            const row=result.floorLosses[j];
            const cell=node('td');
            tr.append(cell);
            if(!row?.players){cell.textContent='—';continue}
            const count=row.firstFalls;
            const at=i*width+j;
            const button=node('button',count||'0');
            button.type='button';
            button.tabIndex=-1;
            button.dataset.rule=key;
            button.dataset.depth=j+1;
            if(row.blocked){
                button.className='lossGate';
                button.textContent=count?count+' ◆':'Gate';
            }else if(count){
                button.className='heat'+(count>=50?4:count>=20?3:count>=10?2:1);
            }
            const label=name+' · Floor '+(j+1)+' · '+count+' of '+row.players+' fell on the first attempt'+
                (row.blocked?' · '+row.blocked+' blocked':'');
            button.setAttribute('aria-label',label);
            button.title=label;
            cells[at]=button;
            button.onclick=()=>select(button);
            button.onkeydown=event=>{
                let n=at;
                switch(event.key){
                    case 'ArrowLeft': if(j)n--;break;
                    case 'ArrowRight': if(j<width-1)n++;break;
                    case 'ArrowUp':do n-=width;while(n>=0&&!cells[n]);break;
                    case 'ArrowDown':do n+=width;while(n<cells.length&&!cells[n]);break;
                    default:return;
                }
                event.preventDefault();
                if(n!==at&&cells[n])select(cells[n],true);
            };
            cell.append(button);
        }
        tr.append(node('td',result.wins,'goalCount'),node('td',result.deaths,'deathCount'));
        el('lossCells').append(tr);
    }
    const key=rules.includes(params.get('rule'))?params.get('rule'):rules[0];
    const d=Number(params.get('floor'));
    const row=results[key].floorLosses;
    let start=Number.isInteger(d)&&d>0&&d<=width&&row[d-1]?.players?d-1:-1;
    if(start===-1)row.forEach((r,i)=>{
        if(r?.players&&(start===-1||r.firstFalls>row[start].firstFalls||!row[start].firstFalls&&r.blocked))start=i;
    });
    if(start>=0)select(cells[rules.indexOf(key)*width+start],false,false);
})();
