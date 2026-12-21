/* Kit's river map. The stall and the beds belong to Refuge.build.
   These additions stay in those footprints and out of the center aisle. */
(function(root){
    'use strict';
    const ink=0x253047, wine=0x862e43, rose=0xd84136, coral=0xff7952,
        gold=0xffbf45, brass=0xd48631, light=0xffdf79, parchment=0xffe6ae, ivory=0xfff2d3,
        night=0x233351, sea=0x196575, teal=0x138987, jade=0x66cba7,
        wood=0x713d2c, dark=0x39263b, cider=0xd9944d, skin=0xd98b59;
    const pi=Math.PI, sides=[-1,1];
    const frames={
        market:[29.62,22.61,27.32,17,-.085],
        refuge:[23.18,22.69,28.8,24.3,-.08]
    };
    function view(id){
        if(id!=='market' && id!=='refuge')return null;
        const [x,z,u,v,pitch]=frames[id];
        return {x,z,angle:Math.atan2(x-u,z-v),pitch};
    }

    // Use the work codes themselves. A player who skipped or postponed
    // a choice never sees its produce in a basket or hears a false memory.
    function lines(id,chosen,depth){
        if(id==='market')return {
            id, home:depth===14?'Ada wants to keep the board from the apple stall. ‘How else will I know I’ve grown?’':
                depth===13?'See that fish on the apple stall? Ada wants a swimming lesson when she’s that tall.':
                depth===12?'Bram promised his first bed to Ada at the apple stall. Now he needs that timber.':
                depth===11?'Ada sleeps under the apple stall. This morning she tucked her quilt around Crumb.':
                'That’s Ada in the red cap at the stall. She offered me an apple for a map.',
            out:chosen[3]===0?'Ada wants to see how far the river goes. I’ll start at your bridge.':
                chosen[3]===1?'Ada wants a map. She’s circled a way around the toll already.':
                'A river map for an apple. She wants to see where the water goes after Bellwick.',
            back:depth>=13?'Bram promised to bring the brass fish with him when he builds her bed.':
                'She sleeps under that stall. I’d give her all my maps if I could get her a bed.'
        };
        return {
            id, home:'Ada from the apple stall has a bed now. Come see what she did with my map.',
            out:chosen[4]===0?'A reader showed Ada the old river at the records hall. Tonight I’m drawing where it runs now.':
                chosen[4]===1?'We’re drawing the river ward. Ada puts a lamp in every window so the boats can find us.':
                'Ada asked for the river story again. Last night we only got as far as the bend.',
            back:'Ada folded my map into a boat. When she’s as tall as that brass fish I’ll teach her to swim.'
        };
    }

    // Bake one likeness twice along the journey, facing out from the
    // counter first and then toward the square. Both versions share the
    // apple-red cap, the leaf, the fringe and the trader’s green coat.
    function guest(art,x,y,z,angle,sleeping=false){
        const c=Math.cos(angle),s=Math.sin(angle);
        function dab(form,color,u,v,w,a,b,d,rz=0){
            art.dab(form,color,x+c*u+s*w,y+v,z-s*u+c*w,a,b,d,0,angle,rz);
        }
        const hair=sleeping?0xe3a04b:dark, face=sleeping?0xffc992:skin;
        dab('orb',hair,0,.028,-.04,.516,.507,.465);
        dab('orb',face,0,0,.037,.46,.47,.419);
        dab('orb',hair,-.093,.148,.159,.277,.15,.15,.4);
        dab('orb',hair,.12,.161,.146,.208,.132,.145,-.35);
        for(const side of sides){
            dab('bud',face,side*.211,-.02,.046,.105,.118,.109);
            dab('orb',hair,side*.188,.053,.108,.09,.178,.116,-side*.21);
            dab('bud',sleeping?0xef8967:0xe96c48,side*.139,-.065,.184,.074,.036,.033);
            if(sleeping){
                dab('box',wood,side*.089,.005,.226,.079,.011,.012,side*.16);
                dab('box',wood,side*.058,.005,.231,.029,.011,.01,-side*.4);
            }else{
                dab('orb',ivory,side*.084,.003,.221,.088,.11,.044);
                dab('orb',ink,side*.08,.001,.236,.066,.087,.038);
                dab('bud',ivory,side*.08-.012,.02,.257,.021,.023,.017);
                dab('box',dark,side*.087,.085,.215,.069,.015,.019,-side*.14);
                dab('bud',gold,side*.215,-.079,.096,.049,.055,.053);
            }
        }
        dab('bud',face,0,-.035,.245,.05,.058,.054);
        dab('bud',wine,0,-.103,.217,.07,sleeping?.013:.029,.024);
        if(sleeping){
            dab('orb',hair,.091,.075,-.203,.32,.236,.266);
            return;
        }
        dab('orb',0x486039,0,-.315,-.036,.476,.422,.362);
        dab('orb',jade,0,-.206,-.003,.471,.126,.398);
        dab('box',teal,-.109,-.295,.148,.087,.22,.045,-.24);
        dab('orb',rose,-.034,.227,-.065,.559,.287,.479,.16);
        dab('orb',wine,0,.168,-.013,.556,.118,.493,.104);
        dab('bud',brass,.004,.367,-.079,.061,.081,.056,-.28);
        dab('leaf',0x83c749,.072,.38,-.042,.188,.094,.143,.42);
        dab('bud',gold,.172,.205,.169,.079,.075,.046);
    }

    // The girl's hands, sleeves and offering share one pivot. She lifts
    // an apple at the counter and a boat folded from Kit’s map in bed.
    function offering(art,parent,bed){
        const {dab,strut,panel}=art;
        for(const side of sides){
            strut(0x466239,side*.178,0,0,side*.164,.013,.184,.128,'pole');
            strut(jade,side*.164,.013,.18,side*.155,.028,.236,.125,'pole');
            dab('orb',skin,side*.127,.04,.268,.121,.119,.152);
            dab('bud',skin,side*.092,.061,.318,.066,.075,.085);
        }
        if(bed){
            // Folded upturned gunwales, keel and the triangular center.
            const bow=[-.335,.222,.295],stern=[.335,.222,.295],top=[0,.339,.295];
            for(const side of sides){
                const l=[-.186,.045,.295+side*.046],r=[.186,.045,.295+side*.046];
                const mid=[0,.153,.295+side*.141];
                panel(side<0?parchment:ivory,l,r,mid);
                panel(parchment,l,mid,bow);panel(ivory,r,stern,mid);
                panel(side<0?teal:jade,bow,[0,.123,.295+side*.123],mid);
                panel(side<0?jade:teal,mid,[0,.123,.295+side*.123],stern);
                panel(side<0?gold:light,[-.155,.086,.295],top,[0,.149,.295+side*.065]);
                panel(parchment,[0,.149,.295+side*.065],top,[.155,.086,.295]);
            }
        }else{
            dab('orb',rose,0,.143,.295,.268,.257,.261);
            dab('bud',coral,-.055,.193,.39,.075,.069,.042);
            strut(wood,0,.229,.29,-.024,.316,.3,.022);
            dab('leaf',0x8cca4b,.057,.287,.312,.184,.084,.115,0,.12,.34);
        }
        const hand=bed?art.cast(parent,'The paper boat',.356,1.012,-1.393,true):
            art.cast(parent,'An apple for a map',-1.07,1.466,-.335,true);
        hand.rotation.y=bed?-1.29:.97;
        hand.translateZ(.08);
        if(!bed)hand.translateX(.072);
        return hand;
    }

    // On F13 the ranger finds the old “Learned to swim” inscription.
    // Bram moves this entire measuring board from the cart to the bed.
    function marker(art,bed){
        function dab(form,tint,u,y,v,w,h,d,rz=0){
            art.dab(form,tint,bed?-1.53-v:1.57+u,y,bed?-2.2+u:.845+v,w,h,d,0,bed?-pi/2:0,rz);
        }
        dab('box',wood,0,1.248,0,.227,.778,.089);
        dab('box',sea,0,1.248,.044,.198,.707,.012);
        for(const h of [.899,1.596])dab('box',brass,0,h,.022,.245,.067,.073);
        for(let i=0;i<9;i++)dab('box',parchment,-.042,.97+.07*i,.058,i%2?.048:.095,.015,.013);
        for(let i=0;i<4;i++)dab('box',jade,-.069+.046*i,1.245,.063,.072,.028,.021,i%2?-.69:.69);
        dab('leaf',brass,-.141,1.406,.102,.168,.223,.066);
        dab('bud',gold,.033,1.406,.096,.329,.177,.108);
        dab('bud',light,.03,1.44,.121,.143,.071,.046);
        dab('bud',ink,.115,1.425,.138,.043,.043,.018);
    }

    function stall(art,chosen,bed,stems=[]){
        const {box,dab,panel,strut,round}=art;
        for(const [i,{x,y,z}] of stems.entries()){
            const d=i%2?1:-1;
            strut(wood,x,y,z,x+.027*d,y+.089,z,.016);
            dab('leaf',i%3?0x86bd44:0x56933f,x+.059*d,y+.075,z+.012,
                .132,.048,.086,.34,.47*d,.29*d);
        }
        // A stitched apple and a striped hem make the cart recognizable
        // from the lane, above and below the pile of actual fruit.
        for(let i=-4;i<=4;i++){
            const x=i*.45;
            panel(i%2?parchment:teal,[x-.223,2.075,1.211],[x,1.954,1.226],[x+.223,2.075,1.211]);
            dab('bud',gold,x,1.955,1.23,.044,.052,.044);
        }
        for(const side of sides){
            const x=side*1.57;
            box(wood,x,.55,.788,.105,.935,.055);
            box(gold,x,.93,.819,.128,.071,.026);
            strut(ink,x,2.408,.621,x,1.944,.621,.018);
            dab('bud',light,x,1.82,.621,.234,.299,.234);
            for(const h of [1.957,1.688])round(brass,x,h,.621,.069,.045);
        }
        box(ink,0,1.017,.814,3.608,.071,.052);
        const flag=chosen[2]===1?wine:sea;
        box(flag,0,.674,.849,1.045,.688,.042);
        panel(flag,[-.522,.345,.869],[0,.14,.866],[.522,.345,.869]);
        for(const side of sides){
            box(gold,side*.429,.678,.876,.023,.652,.014);
            strut(gold,.431*side,.358,.876,0,.189,.876,.023);
        }
        dab('orb',rose,0,.595,.873,.402,.378,.102);
        dab('bud',parchment,-.086,.654,.918,.052,.068,.021);
        strut(wood,.009,.723,.895,-.024,.883,.912,.039);
        dab('leaf',jade,.076,.83,.91,.266,.097,.05,0,0,.462);

        // The two founding decisions reach the stall separately. The
        // little crest on the water jug echoes the brass tap in town.
        if(chosen[0]===0){
            dab('orb',teal,.658,1.324,-.392,.382,.52,.382);
            round(jade,.658,1.541,-.392,.111,.127);
            round(gold,.658,1.623,-.392,.139,.055);
            round(sea,.658,1.648,-.392,.094,.016);
            dab('ring',gold,.497,1.393,-.382,.234,.257,.242);
        }else if(chosen[0]===1){
            dab('orb',parchment,.646,1.349,-.38,.428,.624,.467);
            dab('bud',cider,.648,1.632,-.372,.268,.104,.256);
            round(gold,.648,1.565,-.372,.162,.045);
            dab('bud',wood,.632,1.686,-.322,.159,.051,.139);
        }
        if(chosen[1]!==-1){
            box(wood,1.117,1.269,-.336,.64,.45,.523);
            for(let i=0;i<3;i++)
                box(i===2?cider:brass,1.117,1.106+i*.16,-.336,.684,.123,.54);
            if(chosen[1]===0){
                for(let i=-2;i<=2;i++){
                    const x=1.117+i*.115;
                    strut(gold,1.11,1.41,-.318,x,1.751,-.274,.036);
                    dab('bud',i%2?gold:parchment,x,1.762-Math.abs(i)*.045,-.288,
                        .099,.288,.104,0,0,-i*.28);
                }
            }else{
                for(let i=0;i<5;i++){
                    const x=1.11+.183*Math.sin(i*2.51),z=-.347+.123*Math.cos(i*2.51);
                    const y=1.537+(i===4?.123:0);
                    dab('orb',i%2?0x86bd44:0xbdd349,x,y,z,.206,.232,.217);
                    dab('bud',0xbcda60,x,y+.085,z,.15,.186,.151);
                    dab('leaf',0x39744a,x+.058,y+.171,z,.163,.061,.082,0,0,.53);
                }
            }
        }
        if(!bed){
            box(wood,-1.07,1.123,-.425,.514,.155,.429);
            guest(art,-1.07,1.731,-.335,.43);
        }
    }

    // Continuous quilt panels sit above the linen, over the knees, down
    // the sides and over the foot. Only their relief breathes; both edges
    // stay registered with the bed. No cloth physics or moving shadow map.
    function quiltColors(choice){
        return choice===0?[sea,teal,jade,parchment]:choice===1?
            [wine,rose,coral,gold]:[night,wine,rose,parchment];
    }
    function quilts(art,choice){
        const cloth=quiltColors(choice);
        const xs=[-1.17,-1.103,-.961,-.803,-.62,-.434,-.209,-.015,.14,.238,.367];
        const rise=[.009,.024,.073,.087,.126,.198,.167,.21,.229,.206,.186];
        const zz=[-.555,-.482,-.341,-.16,0,.16,.341,.482,.555];
        for(const side of sides){
            const v=1.34*side;
            const point=(i,j)=>{
                const w=zz[j],curve=Math.cos(w*2.79);
                const fold=1+.064*Math.sin(j*2.3+i*2);
                return [xs[i],.011+rise[i]*curve*fold*(side<0?.89:1),v+w,.72+.48*curve];
            };
            for(let i=0;i<xs.length-1;i++){
                for(let j=0;j<zz.length-1;j++){
                    const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j);
                    const edge=(j===0||j===7||i===0||i===9), stripe=(i===1||i===8);
                    const bright=(j+1)%4<2;
                    const color=edge?cloth[0]:stripe?cloth[3]:cloth[1+((i+j)%2)];
                    if(!edge&&!stripe&&bright){
                        art.panel(color,a,b,c);
                        art.panel(cloth[0],a,c,d);
                    }else art.panel(color,a,b,c,d);
                    if(i===0){
                        const depth=.184+.017*Math.sin(j*1.73);
                        art.panel(cloth[0],a,[-1.185,-depth,a[2]],[-1.185,-depth,b[2]],b);
                        art.panel(j%2?cloth[3]:cloth[2],[-1.191,-depth,a[2]],
                            [-1.19,-depth-.059,(a[2]+b[2])/2],[-1.191,-depth,b[2]]);
                    }
                }
            }
        }
    }

    function beds(art,chosen){
        const {dab,box,strut,panel}=art;
        const flowers=chosen[2]===1?coral:jade;
        for(const side of sides){
            // The six brass feet Bram promised. Sleeves wrap the timbers
            // just above the floor without extending into the aisle.
            const z=side*1.34;
            for(const edge of sides)for(const x of [-1.094,0,1.094]){
                const w=z+edge*.533;
                box(brass,x,.167,w,.168,.324,.078);
                box(gold,x,.056,w,.18,.083,.088);
                box(cider,x,.297,w,.17,.068,.089);
            }
            box(wood,-1.479,1.019,side*2.2,.059,2.03,.235);
            for(const h of [.13,2.053])box(gold,-1.443,h,side*2.2,.199,.072,.269);
            // Two strings of warm lights lead from the posts to the
            // existing oil lantern. The entire opening stays clear.
            for(let i=0;i<4;i++){
                const y=j=>2.183+.208*Math.cos(j*.78+1.651)+j*.047;
                const u=(4-i)*.54;
                strut(wood,-1.591,y(i),side*u,-1.591,y(i+1),side*(u-.54),.021);
                dab('bud',i%2?gold:light,-1.591,y(i)-.067,side*u,.092,.154,.098);
            }
        }
        marker(art,true);

        // A bedtime tapestry translates the chosen crossing and riverside
        // into a picture. Omitted works leave just the moon and the stream.
        box(night,1.36,1.405,0,.044,1.48,1.404);
        for(const side of sides)box(flowers,1.328,1.409,side*.641,.017,1.451,.052);
        dab('orb',light,1.327,1.835,-.344,.051,.355,.35);
        dab('orb',night,1.316,1.903,-.276,.053,.297,.295);
        for(let i=0;i<9;i++){
            const h=1.762+.237*Math.sin(i*2.613+.841);
            dab('leaf',parchment,1.32,h,-.061+.07*i,.015,.059,.039);
        }
        for(let i=0;i<6;i++){
            const z=-.587+i*.196;
            strut(i%2?jade:teal,1.315,.833+(i%2)*.079,z,1.315,.912-(i%2)*.079,z+.197,.066);
        }
        if(chosen[3]!==-1){
            box(cider,1.297,1.086,0,.019,.082,1.208);
            for(const side of sides){
                box(cider,1.302,1,side*.388,.024,.194,.089);
                if(chosen[3]===1){
                    box(rose,1.286,1.194,side*.472,.024,.223,.067);
                    box(parchment,1.266,1.185,side*.472,.019,.061,.069);
                }else strut(gold,1.299,.967,side*.338,1.299,1.061,side*.081,.039);
            }
        }
        if(chosen[4]===0){
            for(const side of sides){
                const z=.365*side;
                panel(parchment,[1.314,1.206,0],[1.314,1.319,z],[1.314,1.662,z],[1.314,1.549,0]);
                for(const h of [1.324,1.407])strut(wood,1.293,h,.06*side,1.293,h+.063,.296*side,.022);
            }
        }else if(chosen[4]===1){
            for(const side of sides){
                const z=side*.201,h=1.416+.056*side;
                box(wood,1.311,h,z,.021,.26,.325);
                panel(rose,[1.287,h+.125,z-.204],[1.287,h+.125,z+.204],[1.287,h+.309,z]);
                box(light,1.291,h-.015,z,.031,.144,.114);
            }
        }
        // Tucked into a spare travel pillow and propped up to see Kit.
        dab('orb',parchment,.718,.968,-1.397,.4,.674,.743,0,0,-.168);
        guest(art,.356,1.345,-1.393,-1.05);
        // The berry coat and wheaten hair belong to the second traveler.
        dab('orb',0x833f61,.443,.847,1.32,.421,.309,.652);
        guest(art,.717,1.041,1.308,-1.94,true);
        dab('orb',0xf9954f,.43,.907,1.23,.278,.221,.284);
        dab('orb',0xffc896,.458,1.039,1.157,.179,.112,.137);
    }

    function create(T,world,depth){
        const market=depth>=10 && world.getObjectByName('Apple market');
        if(!market)return null;
        const bed=depth>=15 && world.getObjectByName('The refuge');
        const sites=typeof module==='object'&&module.exports?require('./heritage-town'):root.HeritageTown;
        if(!sites?.brush)return null;
        const id=bed?'refuge':'market';
        const material=new T.MeshLambertMaterial({vertexColors:true});
        const parts=[];
        let hand,cloth,job,key;
        function setWorks(order){
            const chosen=Array(5).fill(-1);
            for(const code of order)if(Number.isInteger(code)&&code>=0&&code<10)chosen[code>>1]=code&1;
            const next=chosen.join();
            if(next===key)return job;
            for(const part of parts){
                part.parent.remove(part);
                part.geometry.dispose();
            }
            parts.length=0;
            const art=sites.brush(T,material);
            stall(art,chosen,bed,market.userData.stems);
            if(!bed && depth>=13)marker(art,false);
            parts.push(art.cast(market,'The trader’s stall',0,0,0,true));
            if(bed){
                beds(art,chosen);
                parts.push(art.cast(bed,'The first height mark',0,0,0,true));
                quilts(art,chosen[2]);
                cloth=art.cast(bed,'River quilts',0,.702,0,true);
                parts.push(cloth);
            }
            hand=offering(art,bed||market,bed);
            parts.push(hand);
            art.finish();
            key=next;
            job=lines(id,chosen,depth);
            return job;
        }
        function update(time,reduced,show){
            hand.rotation.x=reduced?-.1:-.036-.259*show-.032*Math.sin(time*1.77);
            if(cloth)cloth.scale.y=reduced?1:1+.037*Math.sin(time*2.041);
        }
        return {id,setWorks,update};
    }
    const api={create,view,quiltColors};
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.ShelterStory=api;
})(typeof globalThis!=='undefined'?globalThis:this);
