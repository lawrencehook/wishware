// Two journal finds, recalled in town. Both choices fit an existing prop
// and live in its draw group. No new lights, colliders or animation ticks.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./heritage-town'));
    else root.Keepsakes=factory(root.HeritageTown);
})(globalThis,function(Town){
    'use strict';
    const finds=[
        {
            id:'dawn',floor:6,title:'Dawn ticket',
            question:'You found a crossing ticket beside a baker’s cold oven. Who gets a copy?',
            choices:[
                ['Kit’s lantern','Mark the route for families travelling before sunrise.',
                    'Kit · “The little ones follow the stars. The tall ones think they’re reading the map.”'],
                ['Tansy’s bread','Leave a warm breakfast for the first crossing.',
                    'Tansy · “I used to count the loaves. Now I count the crumbs on the road.”']
            ]
        },{
            id:'marks',floor:13,title:'Height marks',
            question:'The last notch on a beam below said “Learned to swim.” How will Ada mark her turn?',
            choices:[
                ['Red fish','Give her a chalkboard for her first swimming lesson.',
                    'Ada · “I drew the bubbles. Will you teach me how to make them?”'],
                ['Little fleet','Carve a boat for every new mark she reaches.',
                    'Ada · “That little one was me last winter. Look how big my sail is now.”']
            ]
        }
    ];
    const forge={anchor:'Bram’s forge',place:'Forge',mount:[0,0,.715],height:1.13,view:{x:17.04,z:13.68}};
    const stall={anchor:'Apple market',place:'Apple stall',mount:[-1.019,.568,.836],height:.91,view:{x:26.83,z:19.68}};
    // Ada is sitting up on the north cot. The south cot is occupied by a
    // sleeping traveller. Keep the carving clear of Ada’s face and the window.
    const bed={anchor:'The refuge',place:'Ada’s bed',mount:[-.425,1.411,-2.145],height:1.204,view:{x:28.37,z:25.28}};
    const where=(i,hero)=>!i?forge:hero.highestDepth>=15?bed:stall;
    const slot=(hero,i)=>hero.heritage.keepsakes?.[i]??'-';
    function choose(hero,id,pick){
        const i=finds.findIndex(find=>find.id===id);
        if(i<0 || hero.depth!==0 || !(hero.highestDepth>=finds[i].floor) ||
            slot(hero,i)!=='-' || (pick!==0 && pick!==1))return null;
        const marks=[slot(hero,0),slot(hero,1)];
        marks[i]=pick;
        return {...hero.heritage,keepsakes:marks.join('')};
    }

    const ink=0x24314b,navy=0x12384a,wood=0x754237,honey=0xd7823e,gold=0xffbd55,
        paper=0xffe8be,glass=0xffdf79,foam=0xa8fff3,sea=0x238980,leaf=0x8ac251,
        red=0xe3403c,coral=0xff8060,plum=0x963151;
    function ticket({box,dab},x,y,z){
        box(paper,x,y,z,.385,.173,.024);
        for(const side of [-1,1])box(red,x+side*.139,y,z+.014,.018,.168,.009);
        dab('leaf',honey,x,y,z+.016,.119,.119,.024);
        dab('bud',gold,x,y,z+.021,.067,.063,.019);
    }
    function dawn(art,pick){
        const {box,round,ring,dab,strut}=art;
        for(const side of [-1,1])box(wood,side*.76,.469,-.015,.073,.744,.102);
        box(ink,0,.804,.015,1.855,.09,.104);
        if(!pick){
            // A painted river and three punched stars point to the landing.
            box(wood,0,.481,.043,1.57,.61,.063);
            box(navy,0,.483,.078,1.47,.526,.026);
            const road=[[-.724,.317],[-.346,.479],[-.13,.438],[.156,.581],[.44,.52],[.721,.7]];
            for(let i=0;i+1<road.length;i++)
                strut(sea,...road[i],.099,...road[i+1],.099,.069);
            for(const [x,y] of [road[1],road[3],road[4]]){
                dab('leaf',glass,x,y,.149,.093,.161,.035);
                dab('leaf',paper,x,y,.149,.167,.086,.032);
            }
            ticket(art,.366,.314,.113);
            for(const side of [-1,1]){
                const x=side*.899;
                round(wood,x,1.266,.015,.039,.935);
                for(const h of [.932,1.217])round(gold,x,h,.015,.059,.05);
                round(ink,x,1.48,.036,.139,.315);
                dab('orb',glass,x,1.48,.166,.29,.328,.169);
                dab('leaf',paper,x,1.49,.252,.129,.204,.036);
                for(const d of [-1,1])strut(honey,x+d*.093,1.32,.176,x+d*.093,1.638,.176,.02);
                for(const h of [1.32,1.638])round(honey,x,h,.036,.184,.064);
                dab('peak',sea,x,1.754,.036,.445,.186,.439);
                ring(gold,x,1.888,.036,.082);
            }
        }else{
            // A serving shelf on the cold brick apron, below the iron lip.
            box(wood,0,.62,.082,1.861,.073,.268);
            box(paper,0,.495,.168,1.586,.295,.041);
            for(let i=-4;i<=4;i++)box(i%2?plum:red,i*.166,.495,.193,.078,.295,.009);
            for(const side of [-1,1]){
                const x=side*.473;
                for(let i=-1;i<=1;i++){
                    const u=x+.227*i,h=.877-.027*Math.abs(i);
                    dab('orb',honey,u,h,.114,.246,.474,.212,0,0,-i*.29);
                    for(let j=0;j<3;j++)dab('leaf',gold,u+(j-1)*.019*i,h+.076*j-.035,.214,.145,.051,.026,0,0,.32);
                }
                for(let j=0;j<3;j++)box(j===1?wood:honey,x,.686+.059*j,.216,.737,.062,.069);
                for(const d of [-1,1])box(gold,x+.264*d,.734,.257,.054,.191,.022);
            }
            ticket(art,0,.479,.21);
            for(let j=0;j<3;j++)dab('leaf',leaf,-.056+j*.052,.788,.215,.078,.209,.046,0,0,.76-j*.75);
        }
    }
    function marks(art,pick){
        const {dab,box,panel,strut}=art;
        box(wood,0,0,0,.961,.648,.062);
        box(navy,0,0,.032,.914,.584,.016);
        for(const side of [-1,1]){
            box(honey,0,side*.301,.038,.984,.054,.062);
            for(const x of [-.45,.45])dab('bud',gold,x,side*.286,.071,.042,.042,.026);
        }
        for(let i=0;i<8;i++)box(paper,-.384,-.205+i*.06,.043,i%2?.051:.104,.017,.013);
        if(!pick){
            // The little brass height marker next door stays exactly where it was.
            dab('leaf',plum,.061,.092,.073,.245,.23,.074,0,0,-.26);
            panel(coral,[-.086,0,.077],[-.29,.161,.071],[-.251,-.156,.076]);
            dab('orb',red,.086,.002,.079,.487,.302,.106);
            dab('leaf',coral,.051,-.05,.13,.185,.088,.059,0,0,.31);
            dab('orb',paper,.22,.029,.123,.084,.092,.037);
            dab('orb',ink,.233,.027,.139,.041,.059,.021);
            for(const [x,y,r] of [[.348,.068,.048],[.301,.156,.031],[.387,.219,.061]])
                dab('smallRing',foam,x,y,.071,r,r,r);
        }else{
            for(let i=0;i<3;i++){
                const x=-.205+.251*i,y=-.16+.072*i,s=.084+.019*i;
                panel(i===1?red:gold,[x-s,y,.082],[x+s,y,.082],[x+s*.65,y-.067,.082],[x-s*.73,y-.067,.082]);
                strut(honey,x,y,.068,x,y+2*s,.068,.018);
                panel(paper,[x-.01,y+1.92*s,.089],[x-s,y+.021,.089],[x-.01,y+.021,.089]);
                panel(i===1?gold:coral,[x+.012,y+1.67*s,.089],[x+s,y+.021,.089],[x+.012,y+.021,.089]);
                box(sea,x,y-.079,.071,2*s,.022,.032);
            }
        }
    }
    function paint(T,world,hero){
        if(!hero.heritage.keepsakes)return;
        finds.forEach((find,i)=>{
            const pick=slot(hero,i);
            if(pick==='-'||hero.highestDepth<find.floor)return;
            const location=where(i,hero),anchor=world.getObjectByName(location.anchor);
            if(!anchor||anchor.getObjectByName(find.id))return;
            const art=Town.brush(T,new T.MeshLambertMaterial({vertexColors:true}));
            (i?marks:dawn)(art,+pick);
            art.cast(anchor,find.id,...location.mount,true);
            art.finish();
        });
    }
    function site(world,hero,id){
        const i=finds.findIndex(find=>find.id===id);
        if(i<0||hero.highestDepth<finds[i].floor)return null;
        const location=where(i,hero),anchor=world.getObjectByName(location.anchor);
        const choice=finds[i].choices[slot(hero,i)];
        if(!choice||!anchor)return null;
        return {index:id,name:choice[0],line:choice[2],height:location.height,view:location.view,
            x:anchor.position.x+(location===bed?0:location.mount[0]),z:anchor.position.z+location.mount[2]};
    }
    // A slim row in Finds. The previews are free to compare and only the
    // confirmation commits a keepsake. Switching floor tabs leaves it folded.
    function render(tabs,hero,depth,handlers,selected){
        const doc=tabs.ownerDocument;
        doc.getElementById('keepsakes')?.remove();
        if(!(hero.highestDepth>=6)||!handlers.keep)return;
        const row=doc.createElement('section'),choices=doc.createElement('div');
        row.id='keepsakes';
        row.setAttribute('aria-label','Keepsakes');
        if(depth){
            const i=finds.findIndex(find=>find.floor===depth);
            if(i<0||slot(hero,i)!=='-')return;
            row.textContent=finds[i].title+' · Choose a keepsake back in Bellwick';
            tabs.after(row);
            return;
        }
        const info=doc.createElement('div');
        info.id='keepsakeDetails';
        function button(text,click){
            const b=doc.createElement('button');
            b.type='button';b.textContent=text;b.onclick=click;
            return b;
        }
        function show(i){
            const find=finds[i],place=where(i,hero).place;
            for(const [n,b] of [...choices.children].entries())b.setAttribute('aria-expanded',String(i===n));
            info.replaceChildren();
            if(!find)return;
            const kept=find.choices[slot(hero,i)],text=doc.createElement('p');
            info.append(text);
            if(kept){
                text.textContent=kept[2];
                const visit=button('Visit '+kept[0]+' · '+place,()=>handlers.visit(find.id));
                visit.id='visitKeepsake';
                info.append(visit);
                return visit;
            }
            text.textContent=find.question;
            const plans=doc.createElement('div'),confirm=doc.createElement('div');
            plans.className='findOptions';
            find.choices.forEach(([label,why],pick)=>{
                const option=button(label,()=>{
                    for(const b of plans.children)b.setAttribute('aria-pressed',String(b===option));
                    const keep=button('Keep '+label,()=>{
                        if(!keep.isConnected||!handlers.keep(find.id,pick))return;
                        choices.children[i].textContent='F'+find.floor+' · '+label;
                        const visit=show(i);
                        doc.getElementById('villageNotice').textContent=label+
                            (handlers.temporary?' kept for this session.':' saved.');
                        visit.focus();
                    });
                    keep.id='keepChoice';
                    const note=doc.createElement('small');
                    note.textContent=place+' · Free · '+(handlers.temporary?'This session only':'Permanent choice');
                    confirm.replaceChildren(note,keep);
                    keep.scrollIntoView?.({block:'nearest'});
                });
                option.setAttribute('aria-pressed','false');
                const effect=doc.createElement('span');
                effect.textContent=why;
                option.append(effect);
                plans.append(option);
            });
            info.append(plans,confirm);
            return plans.firstElementChild;
        }
        finds.forEach((find,i)=>{
            if(hero.highestDepth<find.floor)return;
            const label=find.choices[slot(hero,i)]?.[0]||find.title;
            const open=button('F'+find.floor+' · '+label,()=>{
                show(open.getAttribute('aria-expanded')==='true'?-1:i);
            });
            open.setAttribute('aria-controls',info.id);
            choices.append(open);
        });
        row.append(choices,info);
        tabs.after(row);
        const i=finds.findIndex(find=>find.id===selected);
        return show(i<choices.children.length?i:-1);
    }
    return {choose,paint,site,render};
});
