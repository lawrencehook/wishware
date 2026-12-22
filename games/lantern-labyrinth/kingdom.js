(() => {
    'use strict';
    const $=id=>document.getElementById(id);
    const {beats,books}=window.KingdomStory;
    const answers=[];
    let index=0;
    const proposal=$('crossing'),study=window.BellwickCrossing;
    const given=new window.URLSearchParams(window.location.search).get('plan');
    const sample=/^[01]{8}$/.test(given)?given:'01011001';
    const flip=plan=>plan.replace(/[01]/g,bit=>bit==='1'?'0':'1');
    let alternate=false,anchor=0,ending='',lastPlan='',districts=sample.slice(5),otherDistricts='';
    const votes=books.map((book,i)=>{
        const label=document.createElement('label'),select=document.createElement('select');
        label.append(book.label,select);
        book.choices.forEach(([name],side)=>select.add(new window.Option(name,side)));
        select.onchange=()=>{
            const sides=lastPlan.slice(5);
            const updated=sides.slice(0,i)+select.value+sides.slice(i+1);
            if(alternate)otherDistricts=updated;
            else districts=updated;
            drawStudy();
        };
        $('districtVotes').append(label);
        return select;
    });
    const keepsakes=[...beats,...books].map((beat,i)=>{
        const button=document.createElement('button');
        button.onclick=()=>{anchor=i;drawStudy()};
        $('keepsakes').append(button);
        return button;
    });
    function drawStudy(){
        if(!proposal.open||!proposal.isConnected)return;
        const own=beats.every((_,i)=>Number.isInteger(answers[i]));
        const first=own?answers.join(''):sample.slice(0,5);
        const plan=alternate?flip(first)+(otherDistricts||flip(districts)):first+districts;
        if(plan!==lastPlan){ending='';lastPlan=plan}
        const scene=study.scene(plan,anchor,ending);
        $('planSource').textContent=alternate?'Alternate village':own?'Your five choices + three district plans':
            districts!==sample.slice(5)?'Your district plans':
            given===sample?'Linked village':'Example village';
        $('otherVillage').textContent=alternate?'Back to first village':'Try another village';
        votes.forEach((vote,i)=>vote.value=plan[i+5]);
        $('census').textContent=scene.origin;
        $('promise').textContent=scene.promise;
        keepsakes.forEach((button,i)=>{
            button.setAttribute('aria-pressed',String(i===anchor));
            button.textContent=scene.titles[i];
        });
        $('moment').textContent=scene.memory;
        for(const b of proposal.querySelectorAll('[data-path]'))b.setAttribute('aria-pressed',String(ending===b.dataset.path));
        $('threshold').dataset.side=ending;
        $('destination').hidden=!ending;
        $('where').textContent=scene.title;
        $('tomorrow').textContent=scene.ending;
        $('lastLine').textContent=scene.last;
        const village='./?district=3&built='+plan.slice(0,5)+'&council='+plan.slice(5);
        $('visitVillage').href=village+'#playtest';
        $('visitWell').href=village+'&moment=well&memory='+(anchor+1)+'#playtest';
    }
    for(const b of proposal.querySelectorAll('[data-path]'))b.onclick=()=>{
        ending=b.dataset.path;drawStudy();
        $('destination').scrollIntoView?.({block:'nearest'});
    };
    $('otherVillage').onclick=()=>{alternate=!alternate;drawStudy()};
    $('readEnding').onclick=()=>{proposal.open=true;drawStudy()};
    proposal.ontoggle=drawStudy;
    function followLink(){
        if(window.location.hash==='#crossing'){
            proposal.open=true;drawStudy();
            proposal.scrollIntoView?.({block:'start'});
        }
    }
    window.addEventListener('hashchange',followLink);
    followLink();
    const route=beats.map((beat,i)=>{
        const button=document.createElement('button');
        button.innerHTML='<b>'+['I','II','III','IV','V'][i]+'</b>'+beat.label;
        button.onclick=()=>show(i);
        $('route').append(button);
        return button;
    });
    function render(){
        const beat=beats[index],selected=answers[index],count=answers.filter(Number.isInteger).length;
        route.forEach((button,i)=>{
            if(i===index)button.setAttribute('aria-current','step');
            else button.removeAttribute('aria-current');
            button.classList.toggle('chosen',answers[i]!=null);
        });
        $('glyph').setAttribute('d',beat?.glyph||beats[4].glyph);
        $('place').textContent=beat?.place||'Homecoming · Bellwick';
        $('title').textContent=beat?.title||'What you built';
        $('story').textContent=beat?.story||'Five things come to mind when you think of home. You picture '+new Intl.ListFormat('en').format(beats.map((b,i)=>b.choices[answers[i]][3]))+'.';
        $('decision').hidden=!beat;
        $('options').replaceChildren();
        if(beat){
            $('question').textContent=beat.question;
            beat.choices.forEach(([label,description],i)=>{
                const button=document.createElement('button');
                button.innerHTML='<b>'+label+'</b><span>'+description+'</span>';
                button.setAttribute('aria-pressed',String(i===selected));
                button.onclick=()=>{
                    answers[index]=i;alternate=false;
                    render();
                    $('options').children[i].focus({preventScroll:true});
                };
                $('options').append(button);
            });
        }
        $('impact').textContent=beat?beat.choices[selected]?.[2]||'':'On the next page of your map, a yard, a river basin and a market square await the council’s plans.';
        $('count').textContent=count+' / 5 decisions';
        $('readEnding').hidden=count!==5;
        drawStudy();
        $('next').disabled=!!beat&&selected==null;
        $('next').textContent=!beat?'Test these choices ↗':count===5?'Return home →':'Next discovery →';
    }
    function show(i){
        index=i;
        render();
        $('title').focus();
    }
    $('next').onclick=()=>{
        if(!beats[index]){location.href='heritage-trials.html?plan='+answers.join('');return}
        let next=index+1;
        while(next<beats.length&&answers[next]!=null)next++;
        if(next===beats.length){
            const gap=beats.findIndex((_,i)=>answers[i]==null);
            if(gap>=0)next=gap;
        }
        show(next);
    };
    $('reset').onclick=()=>{
        answers.length=0;alternate=false;anchor=0;ending='';districts=sample.slice(5);otherDistricts='';show(0);
    };
    render();
})();

