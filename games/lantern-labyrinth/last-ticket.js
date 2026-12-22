// The well shows two possible tomorrows. Only the eight built sites are
// read from the expedition. Memory and destination live in this sheet alone.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)
        module.exports=factory(require('./village-ledger'),require('./kingdom-story'),require('./crossing'));
    else root.LastTicket=factory(root.VillageLedger,root.KingdomStory,root.BellwickCrossing);
})(globalThis,function(L,Story,Crossing){
    'use strict';
    const chapters=[...Story.beats,...Story.books];
    const votes=/^[01]{3}$/;
    const mark=Object.freeze({x:.05,z:1.038});
    function ready(record){
        if(!Array.isArray(record?.works)||record.works.length!==5||
            typeof record.council!=='string'||!votes.test(record.council))return false;
        let built=0;
        for(const code of record.works){
            if(!Number.isInteger(code)||code<0||code>9)return false;
            built|=1<<(code>>1);
        }
        return built===31;
    }
    // The ticket and Pip share the rim. Looking directly at Pip should
    // still let the player whistle when both are in reach.
    function near(record,position,yaw){
        if(record?.council?.length!==3)return false;
        const dx=position.x-18.56,dz=position.z-20.48,r2=dx*dx+dz*dz;
        if(r2>=3.65**2)return false;
        const x=dx-mark.x,z=dz-mark.z,s=Math.sin(yaw),c=Math.cos(yaw);
        if(x*s+z*c<=.74*Math.sqrt(x*x+z*z))return false;
        const bx=dx-.77,bz=dz-.72;
        if(bx*bx+bz*bz<2.25**2 && bx*s+bz*c>0 && Math.abs(bx*c-bz*s)<.21 && Math.abs(x*c-z*s)>.28)return false;
        return ready(record);
    }
    // The story study can point at a particular stamp in its own temporary
    // village. An ordinary campaign always begins with its final district.
    function firstStamp(location,plan){
        if(location?.hash!=='#playtest')return 7;
        const q=new URLSearchParams(location.search),id=q.get('memory');
        return q.get('moment')==='well' && q.get('district')==='3' && /^[1-8]$/.test(id) &&
            q.get('built')===plan.slice(0,5) && q.get('council')===plan.slice(5) ? Number(id)-1 : 7;
    }
    function open(panel,record,labels,close){
        const doc=panel.ownerDocument;
        // The works array is chronological. The echoes are indexed by site.
        const plan=L.sites(record).join('');
        let memory=firstStamp(doc.defaultView?.location,plan),path='';
        const start=Crossing.scene(plan,memory,path);
        const sheet=doc.createElement('section');
        sheet.id='ticketSheet';
        sheet.className='panel';
        sheet.innerHTML=`
            <header>
                <button type="button" id="ticketClose">Return</button>
                <small>Bellwick · At the well</small>
                <h1 id="ticketTitle">The last ticket</h1>
                <p id="ticketOrigin"></p>
            </header>
            <div class="ticketPage">
                <p>Bellwick has voted to open the crossing for one night. Beyond it, two people can share a lifetime of memories in a heartbeat. No one has ever come back.</p>
                <h2 id="ticketAsk">Which moment do you put in the bell?</h2>
                <div id="ticketStamps" role="radiogroup" aria-labelledby="ticketAsk"></div>
                <blockquote id="ticketEcho" aria-live="polite"></blockquote>
                <p id="ticketPromise"></p>
                <small id="ticketGuide">Both futures are visions. You can try either path and keep playing.</small>
                <div id="ticketPaths" role="group" aria-label="See a future" aria-describedby="ticketGuide">
                    <button type="button" data-path="cross">Ascend</button>
                    <button type="button" data-path="stay">Stay in Bellwick</button>
                </div>
                <div aria-live="polite" aria-atomic="true">
                    <div id="ticketFuture" hidden>
                        <h2 id="ticketWhere"></h2>
                        <p id="ticketEnding"></p>
                        <p id="ticketLast"></p>
                    </div>
                </div>
                <button type="button" id="ticketContinue" hidden>Return to Bellwick</button>
            </div>`;
        const $=id=>sheet.querySelector('#ticket'+id);
        const stamps=$('Stamps'),paths=$('Paths'),future=$('Future'),resume=$('Continue'),back=$('Close');
        $('Origin').textContent=start.origin;
        $('Promise').textContent=start.promise;
        back.onclick=resume.onclick=close;
        function show(scene){
            sheet.dataset.path=path;
            for(let i=0;i<stamps.children.length;i++){
                const b=stamps.children[i];
                b.setAttribute('aria-checked',String(i===memory));
                b.tabIndex=i===memory?0:-1;
            }
            for(const b of paths.children)b.setAttribute('aria-pressed',String(path===b.dataset.path));
            $('Echo').textContent=scene.memory;
            if(!path)return;
            $('Where').textContent=scene.title;
            $('Ending').textContent=scene.ending;
            $('Last').textContent=scene.last;
            future.hidden=resume.hidden=false;
        }
        function recall(index){
            memory=index;
            show(Crossing.scene(plan,memory,path));
            stamps.children[memory].focus();
            $('Echo').scrollIntoView?.({block:'nearest'});
        }
        chapters.forEach((chapter,i)=>{
            const b=doc.createElement('button');
            b.type='button';
            b.title=start.titles[i];
            b.setAttribute('role','radio');
            b.innerHTML='<svg viewBox="-50 -50 100 100" aria-hidden="true"><path d="'+chapter.glyph+'"/></svg>';
            b.append(labels[i]);
            b.onclick=()=>recall(i);
            stamps.append(b);
        });
        stamps.onkeydown=e=>{
            let index=memory;
            if(e.key==='Home')index=0;
            else if(e.key==='End')index=7;
            else if(e.key==='ArrowLeft'||e.key==='ArrowUp')index=(memory+7)%8;
            else if(e.key==='ArrowRight'||e.key==='ArrowDown')index=(memory+1)%8;
            else return;
            e.preventDefault();
            recall(index);
        };
        for(const b of paths.children)b.onclick=()=>{
            path=b.dataset.path;
            show(Crossing.scene(plan,memory,path));
            resume.scrollIntoView?.({block:'nearest'});
        };
        show(start);
        panel.append(sheet);
        panel.scrollTop=0;
        back.focus({preventScroll:true});
        return sheet;
    }
    return {ready,near,open,mark};
});
