// The Hollow Bell · turning studies 12–22. Coordinates use the creature's local frame.
(() => {
'use strict';
const {PI,sin,cos}=Math, tau=2*PI, sides=[-1,1];
const bone=0xffedc5, ink=0x19142b, gold=0xf1ac50, leaf=0x74a73f, moss=0x264f3e;
// Cast clocks end at contact. Split anticipation from the quick release
// so the same warning survives at dungeon, arena and scrubber speeds.
function ease(p,start,end){
    const x=Math.min(1,Math.max(0,(p-start)/(end-start)));
    return x*x*(3-2*x);
}
function effort(a,p){
    return a==='cast'?p:a==='release'?1-ease(p,.02,.86):a==='dive'?1-ease(p,.06,.94):0;
}
function contact(a,p){
    return a==='cast'?ease(p,.71,.98):a==='release'?1-ease(p,.09,.89):a==='dive'?1-ease(p,.09,.84):0;
}
function repeat(n,fn) { for(let i=0;i<n;i++) fn(i*tau/n,i); }
function radial(h,n,parent,fn) {
    repeat(n,(a,i)=>{
        const blade=h.group(0,0,0,parent);
        blade.rotation.z=a;
        fn(blade,i,a);
    });
}
function halo(h,y,radius,width,color,parent) {
    const band=h.ring(0,y,0,radius,width,color,parent);
    band.rotation.x=PI/2;
    return band;
}
// Project markings in the rest pose so they travel with jaws, limbs and
// individual flight feathers. Repeated parts reuse the low field resolution.
function paint(h,mesh,kind,shade,highlight,pattern,repeat=true){
    return h.surface(h.coat(mesh,shade,highlight,pattern,repeat),kind);
}
const ridge=(d,width)=>Math.max(0,1-Math.abs(d)/width);
function flight(h,mesh,root,tip,index,flip){
    return paint(h,mesh,'feather',root,tip,(x,y,z)=>{
        const v=y*flip, shaft=x+.048*sin(3*v+index);
        const bar=cos(12*v-3.4*Math.abs(x)+index*.42);
        const vane=.055*sin(35*v-8*Math.abs(x)+index);
        return .21*v-.11*Math.abs(x)+.42*ridge(shaft,.14)+vane+
            .24*ridge(v-.53+.19*x*x,.19)-.34*Math.max(0,bar)**3;
    });
}
window.monsterSculpts=window.monsterSculpts||{};
Object.assign(window.monsterSculpts,{
    // Thornhart grows from a dappled fawn into a broad palm-antlered warden,
    // then molts its heavy mantle for the moonlit boughs of the Old Wood.
    12(h,r){
        const {group,ball,cone,tube,eye,animate}=h;
        const fawn=r===1,buck=r===2,warden=r===4,elder=r===5;
        const fur=[0,0xc9753e,0x6a322c,0x5a4338,0x244547,0xb1d5d7][r];
        const bib=[0,0xffe1a4,0xb73920,moss,0x117975,0x41376d][r];
        const tip=[0,0x9abb38,0xff9632,leaf,0x3aceb0,0xff568e][r];
        const lime=h.glow(elder?0xff9dbb:warden?0x58ffe2:0xdcff79), brass=h.metal(gold);
        const legLength=[0,.71,1.18,1,.88,1.29][r];
        // Cream flank spots concentrate on the rump. The darker saddle
        // follows the spine, even where the haunch turns into the belly.
        const hide=(mesh,pattern,repeat=false)=>paint(h,mesh,'fur',elder?0x31415a:0x2c1c28,
            elder?0xefffff:0xffe6af,pattern,repeat);
        const hair=(x,y,z)=>.077*sin(24*x+7*sin(z*3)-8*y)+.059*cos(34*z+5*x-9*y);
        hide(ball(0,-.24,-.36,warden?.52:.39,fawn?.37:.43,fawn?.72:.86,fur),(x,y,z)=>{
            const spots=Math.max(0,sin(19*z+1.3*cos(9*y))+cos(16*y+2*z)-1.15);
            const belly=Math.max(0,-y-.32)*.72;
            return hair(x,y,z)-.48*ridge(x,.34)*Math.max(y,0)+belly+
                spots*(fawn?1.3:.48)*Math.abs(x)-.09;
        });
        const chest=paint(h,ball(0,-.14,.14,warden?.61:buck?.35:.42,warden?.65:.52,.5,bib),
            'fur',ink,tip,(x,y,z)=>.32*cos(16*y-8*Math.abs(x)+.6*sin(7*x))+
                hair(x,y,z)+.24*y-.11,false);
        const tail=hide(ball(0,.04,-1.1,.14,.29,.16,bone),(x,y,z)=>-.46*Math.max(z,0)+.21*y+hair(x,y,z),true);
        const head=group(0,.43,.56);
        head.name='Thornhart brow';
        head.scale.setScalar(fawn?1.21:buck?.9:warden?1.12:1);
        hide(ball(0,-.32,-.2,warden?.46:.315,.65,.34,fur,head),
            (x,y,z)=>hair(x,y,z)+.18*z-.14,true).rotation.x=.57;
        // A light blaze separates the dark orbital stripes and narrows
        // below the eyes. The bridge of the nose picks up the same stripe.
        hide(ball(0,.13,.06,.37,.48,.34,buck?0xb6653e:warden?0x54a597:bone,head),(x,y,z)=>{
            const a=Math.abs(x), mask=ridge(a-.56-.16*y,.32)*ridge(y,.61);
            return hair(x,y,z)+.5*ridge(x,.22+.08*y)-.92*mask-.22*a;
        });
        hide(ball(0,-.08,.31,.235,.365,.28,0xe9c997,head),
            (x,y,z)=>.48*ridge(x,.22)-.27*Math.abs(x)+.21*y+hair(x,y,z));
        paint(h,ball(0,-.29,.52,.16,.102,.112,ink,head),'hide',0x0d0713,0x95675c,
            (x,y,z)=>.36*y+.21*ridge(x,.2)+.06*sin(24*z+8*x));
        const gem=ball(0,.31,.38,.056,.122,.045,lime,head);
        const legs=[];
        for(const s of sides){
            for(const z of [.19,-.82]){
                const leg=group(s*(warden?.32:.22),-.38,z);
                leg.scale.set(warden?1.4:1,legLength,warden?1.3:1);
                hide(ball(0,0,0,.15,.32,.205,fur,leg),(x,y,z)=>hair(x,y,z)+.27*y-.13,true);
                const bend=z>0?.05:-.15;
                const knee=group(s*.06,-.44,bend,leg);
                knee.name=z>0?'Fore knee':'Hock';
                h.surface(tube([[0,0,0],[s*.06,-.455,bend]],.069,fur,leg),'fur');
                h.surface(tube([[0,.02,0],[-s*.06,-.45,.05-bend]],.069,fur,knee),'fur');
                cone(-s*.06,-.435,.055-bend,.115,.078,.17,ink,knee);
                halo(h,-.34,.077,.02,brass,knee).position.set(-s*.047,-.34,.02-bend*.74);
                leg.name=z>0?'Forehoof':'Hind hoof';
                legs.push({leg,knee,s,z});
            }
            const ear=group(.29*s,.255,.02,head);
            hide(ball(0,.17,0,fawn?.15:.109,fawn?.35:.285,.1,fur,ear),
                (x,y,z)=>hair(x,y,z)-.44*ridge(y-.76,.23)+.12*y,true);
            paint(h,ball(0,.21,.062,.072,.201,.048,0xc68c5b,ear),'hide',0x542734,bone,
                (x,y,z)=>.49*Math.abs(x)+.2*y-.44+.055*cos(23*x-y));
            const gaze=eye(.219*s,.112,.307,.089,head);
            gaze.name='Watchful eye';
            const brow=group(.21*s,.21,.371,head);
            brow.name='Velvet brow';
            tube([[-.118*s,-.02,.028],[0,0,0],[.113*s,-.009,-.123]],.027,fur,brow);
            tube([[s*.135,.061,.349],[s*.157,-.076,.433],[s*.084,-.194,.519]],.021,0x9c623b,head);
            const nostril=ball(s*.068,-.261,.612,.024,.017,.02,0x70504c,head);
            nostril.name='Scent flare';
            ear.name='Listening ear';
            animate((t,a,p,m={})=>{
                const brace=Math.max(effort(a,p),a==='dive'?sin(PI*p):0);
                const flinch=a==='hit'?sin(PI*p):a==='knockout'?p:0;
                const look=m.word==='left'?-brace:m.word==='right'?brace:(m.turn||0);
                // A double sniff lifts one ear before the antler sweep.
                const phase=t*(fawn?2.54:elder?1.49:1.92);
                const sniff=(Math.max(0,cos(phase))**34+.75*Math.max(0,cos(phase-.72))**34)
                    *(1-brace)*(1-flinch);
                const hear=Math.max(0,cos(phase+s*.63))**8;
                ear.rotation.z=-s*(1.12+.53*brace-.52*hear*(1-brace)+.42*flinch)-.26*look;
                ear.rotation.x=.15*sin(3*t+s)-.73*brace-.37*flinch+.14*sniff;
                ear.rotation.y=s*(.13-.39*hear)+.35*look;
                brow.rotation.z=s*(.08+.32*brace-.36*flinch)-.13*look;
                brow.position.y=.213+.021*sniff-.026*brace+.029*flinch+.013*hear;
                nostril.scale.x=.024+.011*sniff+.017*brace;
                nostril.scale.y=.017+.014*sniff+.009*brace;
                gaze.rotation.y=s*(.31-.31*brace)+.19*look;
                gaze.rotation.x=-.16*brace+.11*flinch;
            });
            if(fawn){
                for(let i=0;i<4;i++)ball(.344*s,-.11,-.18-.14*i,.045,.055,.052,bone);
            }else{
                for(let i=0;i<3;i++){
                    const tuft=ball((warden?.43:.28)*s,-.43-i*.126,.015,warden?.18:.118,
                        elder?.39:warden?.32:.24,.131,i===0?tip:bib,head);
                    paint(h,tuft,'fur',ink,tip,(x,y,z)=>hair(x,y,z)-.4*y+.34*ridge(x,.15)-.17);
                    tuft.rotation.z=s*(.71-.11*i);
                }
            }
            const crown=group(.19*s,.388,-.06,head);
            const tine=(path,width,col)=>h.surface(tube(path.map(([x,y,z])=>[s*x,y,z]),width,col,crown),
                col===brass?'metal':'wood');
            if(fawn){
                ball(.063*s,.075,0,.073,.107,.074,tip,crown).rotation.z=-s*.4;
            }else if(buck){
                tine([[0,0,0],[.18,.32,-.14],[.21,.59,-.23],[.119,.84,-.16]],.07,0xa65733);
                cone(.119*s,.91,-.16,.072,0,.27,tip,crown).rotation.z=s*.31;
                cone(.32*s,.47,-.14,.065,0,.48,bone,crown).rotation.z=-s*.67;
            }else if(warden){
                tine([[0,0,0],[.21,.21,0],[.81,.13,-.07],[1.26,.27,-.11]],.091,fur);
                const palm=ball(.938*s,.457,-.104,.561,.309,.112,0x156962,crown);
                paint(h,palm,'wood',0x15304c,0x80ffe2,
                    (x,y,z)=>.27*y+.16*cos(16*x-5*y)+.09*sin(28*x-6*y)-.12);
                palm.rotation.z=s*.32;
                for(const [x,y,l] of [[.63,.72,.42],[1,.81,.56],[1.36,.78,.66]]){
                    cone(x*s,y,-.12,.177,0,l,0x42cbc2,crown).rotation.z=-s*.47;
                }
                tine([[.39,.18,.022],[.81,.31,.034],[1.26,.58,.022]],.035,brass);
            }else{
                const bark=elder?bone:0xab7039;
                const path=elder?[[0,0,0],[.74,.1,-.12],[1.02,.67,-.22],[.83,1.29,-.25],[.38,1.52,-.22]]:
                    [[0,0,0],[.47,.23,-.14],[.85,.54,-.31],[1,1,-.2]];
                tine(path,.066,bark);
                if(elder){
                    tine([[.78,.14,-.12],[1.34,.39,-.22],[1.49,.88,-.27]],.045,bark);
                    tine([[.88,.34,-.16],[.57,.62,-.13],[.55,.99,-.11]],.047,bark);
                    for(const [x,y] of [[.38,1.52],[1.49,.88],[.55,.99]])
                        ball(x*s,y,-.2,.112,.151,.112,tip,crown);
                    const silk=group(1.31*s,.37,-.19,crown);
                    cone(0,-.34,0,.015,.041,.69,tip,silk);
                    ball(0,-.68,0,.054,.123,.057,lime,silk);
                    animate(t=>silk.rotation.z=.14*sin(2*t+s));
                }else{
                    cone(s,1.09,-.2,.064,0,.25,bone,crown);
                    for(const [x,y,z,dx] of [[.26,.12,-.06,-.06],[.61,.33,-.22,.03],[.83,.54,-.31,.37]]){
                        tine([[x,y,z],[x+dx*.7,y+.29,z],[x+dx,y+.51,z]],.041,0xc58e49);
                        ball(s*(x+dx),y+.48,z,.089,.19,.071,x<.3?lime:tip,crown).rotation.z=-s*(dx+.44);
                    }
                }
            }
        }
        if(elder){
            const bloom=group(0,1.36,-.21,head);
            ball(0,0,0,.176,.27,.156,lime,bloom);
            h.ring(0,0,0,.319,.03,brass,bloom);
            animate(t=>bloom.position.y=1.36+.044*sin(t*3));
        }
        animate((t,a,p,m={})=>{
            const gait=a==='locomotion',turn=gait?(m.turn||0):0;
            const forward=gait?(m.forward||0):0,side=gait?(m.side||0):0;
            const pace=Math.min(1,Math.abs(forward)+Math.abs(side)+Math.abs(turn));
            const cast=effort(a,p), rush=a==='dive'||a==='evade'?sin(p*PI):0;
            const hurt=a==='hit'?sin(p*PI):a==='knockout'?p:0;
            const left=m.word==='left'?-1:m.word==='right'?1:0;
            const stamp=m.word==='stamp'||m.word==='thorns',guard=m.word==='guard';
            const strike=contact(a,p),coil=a==='cast'?ease(p,.04,.62)*(1-strike):0;
            const nod=(stamp?-.43*coil+.52*strike:m.word==='branches'?-.66*coil+.38*strike:
                guard?.61*ease(cast,0,.69):.52*coil+.96*strike)+.78*rush*(1-strike)-.54*hurt;
            const weight=sin(tau*p)*pace, bounce=weight*weight*(fawn?.1:warden?.034:.062);
            const sweep=left*(-.49*coil+.87*strike);
            head.rotation.y=.245*sin(1.3*t)*(1-cast)*(1-pace)+sweep+.49*turn+.19*side;
            head.rotation.x=.08*sin(2*t)+nod+.11*bounce-.13*forward+.06*weight;
            head.rotation.z=.31*sweep+.13*hurt+.061*sin(1.92*t)*(1-cast)-.11*turn;
            if(a==='knockout')head.rotation.x+=1.16*p;
            head.position.y=.43-.22*nod+.047*pace*cos(2*tau*p-.72);
            head.position.z=.56+.083*forward+.138*strike+.091*rush;
            chest.scale.z=.5+.013*sin(t*2.4)+cast*.06;
            tail.rotation.x=-.52+.19*sin(t*3)-.55*cast-.51*pace;
            tail.rotation.z=.31*sin(t*3.7)+.33*weight+.53*turn+.27*side;
            gem.scale.y=.122+.094*cast+.04*rush;
            h.root.position.y=bounce-.078*coil+.068*rush;
            h.root.rotation.z=-.074*side-.044*weight-.11*sweep;
            // Opposing diagonal pairs trot. Each hock folds in the swing
            // half of the cycle, then reaches through to meet the ground.
            for(const {leg,knee,s,z} of legs){
                const fore=z>0, wave=tau*p+(s>0?PI:0)+(fore?0:PI-.22);
                const swing=sin(wave),lift=Math.max(0,swing)*pace;
                const stride=-cos(wave)*(warden?.31:buck?.47:.39);
                const reach=stride*(forward-s*turn*.53);
                const paw=fore&&s===1?coil*(stamp?.93:guard?.18:.49):0;
                const fold=(fore?.79:-.62)*lift+.72*paw;
                knee.rotation.x=fold;
                leg.rotation.x=-reach-.49*fold-paw+(fore?-.47:.46)*rush;
                leg.rotation.z=stride*(.74*side+(z+.32)*turn)+s*(guard?.28:.12)*cast;
                leg.rotation.y=turn*.16*lift;
                leg.position.y=-.38+.107*lift+paw*.19+.07*hurt-bounce+.055*coil;
            }
        });
    },
    // Drowned Parasol. Water beads travel down independent fronds.
    13(h,r){
        const {ball,group,eye,tube,animate}=h;
        const aqua=h.glow(0x74f9ff), blue=0x3664bb, cap=group(0,.2,0);
        ball(0,.22,0,.96,.74,.96,blue,cap);
        ball(0,-.01,0,.92,.24,.92,0x5938a1,cap);
        halo(h,.03,.94,.045,aqua,cap);
        const face=group(0,.43,.89,cap);
        eye(0,0,0,.204,face);
        repeat(6+2*r,(a,i)=>{
            const lobe=group(0,0,0,cap);
            lobe.rotation.y=a;
            ball(0,.045,.86,.215,.165,.165,0x6099db,lobe);
            tube([[0,.96,0],[0,.842,.54],[0,.56,.87],[0,.182,.973]],.022,0x9eeafb,lobe);
            if(i%2 && r>1)ball(0,.317,.96,.046,.079,.05,aqua,lobe);
            const frond=group(0,0,.742,lobe), len=.59+.18*r+.19*cos(3*a);
            tube([[0,0,0],[.083,-len*.28,.04],[-.17,-len*.7,.14],[0,-len,.26]],i%2?.019:.045,i%2?0xc39eff:0x63d6ee,frond);
            const drop=ball(0,-len,.26,.04,.082,.04,aqua,frond);
            animate(t=>{
                frond.rotation.z=.19*sin(t*2.7+2*a);
                frond.rotation.x=.19*cos(t*2+a);
                drop.position.y=-len-(t*.5+i*.17)%1*.4;
            });
        });
        if(r>=4)repeat(r+1,a=>{
            const prong=group(0,.882,0,cap);
            prong.rotation.y=a;
            h.cone(0,.14,.276,.093,.015,r===5?.483:.337,h.metal(gold),prong).rotation.x=.36;
            ball(0,.14+(r===5?.224:.155),.35,.052,.052,.052,aqua,prong);
        });
        animate(t=>{cap.position.y=.2+.13*sin(2*t);cap.scale.y=1+.062*cos(2*t)});
    },
    14(h,r){
        const {group,ball,cone,ring,eye,animate}=h;
        const wheel=group(0,0,0), iron=h.metal(0x71333b), hot=h.glow(0xff5516),brass=h.metal(gold);
        ring(0,0,0,.84,.244,iron,wheel);
        radial(h,9+3*r,wheel,(p,i)=>{
            cone(0,1.115,0,.184,.018,.55,i%2?0xbc3825:brass,p).rotation.z=.58;
            ball(0,.881,.204,.071,.071,.054,hot,p);
        });
        for(const side of sides){
            ring(0,0,.147*side,.693,.049,hot,wheel);
            ring(0,0,.23*side,.997,.032,brass,wheel);
            const face=group(0,0,.26*side);
            face.rotation.y=side===1?0:PI;
            eye(0,0,0,.252,face);
        }
        ball(0,0,0,.377,.377,.35,0x7a212b);
        radial(h,7,wheel,p=>h.tube([[0,.244,0],[.1,.513,0],[0,.734,0]],.062,brass,p));
        animate(t=>{wheel.rotation.z=-t*1.94;wheel.rotation.y=.18*sin(2*t)});
    },
    15(h,r){
        const {group,ball,cone,eye,animate}=h;
        const violet=h.glow(0xe983ff);
        ball(0,0,0,.435,.467,.41,0x762598);
        eye(0,0,.352,.235);
        for(const s of sides){
            const jaw=group(s*.5,0,0);
            ball(.34*s,0,0,.27,.97,.39,0x403171,jaw);
            const teeth=r+1;
            for(let i=1-teeth;i<teeth;i++){
                const y=i*.93/(teeth-1), x=s*(.18-.18*y*y);
                const crystal=group(x,y,0,jaw);
                crystal.rotation.z=-s*(PI/2-y*.613);
                cone(0,.29,0,.241,0,.67+.23*cos(i*2),0x6e499d,crystal);
                ball(0,0,.24,.114,.158,.071,violet,crystal);
                cone(-.073,-.16,.22,.009,.116,.43,bone,crystal);
                cone(.092,-.141,-.2,.008,.09,.32,0xdbbdfe,crystal);
            }
            animate(t=>{jaw.position.x=s*(.22+.484*(.5+.5*cos(2*t)));jaw.rotation.z=s*.062*sin(t*2)});
        }
    },
    16(h,r){
        const {group,ball,cone,tube,eye,animate}=h;
        const bloom=group(0,.28,.08), pollen=h.glow(0xffac5d);
        tube([[0,-1.26,0],[-.17,-.64,-.3],[0,.288,-.16]],.11,moss);
        repeat(7,a=>{
            const root=group(0,-1.19,0);
            root.rotation.y=a;
            tube([[0,0,0],[0,.14,.48],[0,-.06,.82]],.069,moss,root);
            ball(0,.28,.35,.161,.078,.397,leaf,root).rotation.x=-.58;
            if(r>=4 && a<r) {
                tube([[0,-.067,.82],[0,.02,1.12],[0,.3,1.19]],.023,0xff6498,root);
                ball(0,.324,1.19,.108,.195,.108,0xea3264,root);
            }
        });
        bloom.rotation.x=-.28;
        radial(h,5+r,bloom,(p,i,a)=>{
            const petal=group(0,.186,0,p);
            ball(0,.49,0,.328,.557,.126,0xae254a,petal);
            ball(0,.407,.051,.264,.469,.106,0xed4276,petal);
            tube([[0,0,.101],[0,.41,.155],[0,.864,.115]],.015,0xffad91,petal);
            cone(0,.993,0,.066,0,.24,bone,petal);
            animate(t=>petal.rotation.x=.96-.22*r+.16*sin(t*2+a));
        });
        if(r>=2)radial(h,7,bloom,(p,i)=>{
            p.rotation.z+=.22;
            ball(0,.468,.189,.206,.343,.1,0xff83a4,p).rotation.x=.31;
            ball(0,.371,.38,.047,.086,.044,pollen,p);
        });
        ball(0,0,.227,.351,.351,.216,0x4c1337,bloom);
        eye(0,0,.416,.216,bloom);
        animate(t=>bloom.rotation.z=.11*sin(t*1.8));
    },
    17(h,r){
        const {ball,group,eye,tube,cone,animate}=h;
        const chick=r===1,swift=r===2,dancer=r===4,ghost=r===5;
        const plumage=[0,0xbe6f3e,0x126287,moss,0xb42951,0xb6e4f3][r];
        const trim=[0,0xffcc68,0x40d9db,leaf,0xff9257,0x4b53ae][r];
        const legs=[0,.41,.72,1,.87,1.22][r],reach=[0,.61,.94,1,1.33,.75][r];
        const head=group(0,.69,0),amber=h.glow(ghost?0x56e2ff:0xf7cc56);
        head.scale.set(chick?1.17:ghost?.74:1,swift?.79:1,swift?1.27:1);
        // A kingfisher eye band curves under the eyebrow, with a pale
        // cheek stripe and flecks across the crown.
        paint(h,ball(0,0,0,.476,.446,.56,plumage,head),'feather',0x122037,trim,(x,y,z)=>{
            const stripe=y-.14-.09*z+.05*cos(5*x);
            const mask=ridge(stripe,.2)*Math.abs(x);
            const fleck=Math.max(0,cos(16*x+4*y)+sin(14*z-3*y)-1.19);
            return .22*y-.86*mask+.57*ridge(stripe+.24,.12)+fleck*Math.max(y,0)
                +.09*sin(18*y-3*cos(11*z));
        },false);
        head.name='Reed crown';
        const throat=paint(h,ball(0,-.274,.172,.252,.246,.282,0xe1c687,head),
            'feather',0x613441,bone,(x,y,z)=>.24*z-.27*Math.abs(x)
                -.32*Math.max(0,cos(14*y-6*Math.abs(x)))**3);
        const bill=chick?.54:dancer?.85:ghost?1.46:1.212;
        // The wader gulps before takeoff. Pivot the two mandibles from
        // their hinge, so even the Long Reflection's long bill stays rooted.
        const upper=group(0,-.04,.32,head),lower=group(0,-.095,.32,head);
        upper.name='Reed bill';
        lower.name='Reed jaw';
        const top=h.surface(cone(0,0,bill*.5,chick?.206:.156,0,bill,
            ghost?ink:0xf0a22e,upper),'shell');
        top.rotation.x=PI/2;
        top.scale.z=.72;
        const chin=h.surface(cone(0,0,bill*.465,chick?.171:.127,0,bill*.93,
            ghost?0x485084:0xb95f26,lower),'shell');
        chin.rotation.x=PI/2;
        chin.scale.z=.55;
        if(ghost){
            const corona=h.ring(0,.26,-.46,.674,.036,amber,head);
            corona.rotation.x=.48;
            cone(0,.518,-.192,.164,0,.8,bone,head).rotation.x=-.38;
        }
        for(const s of sides){
            const lens=eye(.275*s,.078,.396,.127,head);
            lens.name='Marsh gaze';
            const brow=h.surface(ball(s*.253,.219,.367,.168,.067,.094,trim,head),'feather');
            brow.name='Reed eyebrow';
            animate((t,a,p,m={})=>{
                const lock=effort(a,p);
                const hurt=a==='hit'?sin(PI*p):a==='knockout'?p:0;
                const tip=.14*Math.tanh(5*sin(1.93*t+s*.21))*(1-lock);
                brow.rotation.z=s*(.39+.27*lock-.61*hurt)+tip;
                brow.position.y=.219-.035*lock+.024*hurt+.014*tip*s;
                lens.rotation.y=s*(.22-.38*lock)+.17*(m.turn||0);
                lens.rotation.x=.12*lock-.18*hurt;
            });
            for(let j=0;j<3;j++){
                const feather=ball(s*(.37-.045*j),-.055-.067*j,-.2,.058,.07,.39-.051*j,
                    j===2?bone:j?trim:plumage,head);
                paint(h,feather,'feather',ink,trim,(x,y,z)=>-.36*z+.17*cos(19*z-5*x+j));
                feather.rotation.y=-.48*s;
                feather.rotation.x=.3-.24*j;
            }
            const wing=group(s*.364,.028,-.026,head);
            if(dancer||ghost){
                for(let j=0;j<5;j++){
                    const feather=group(0,0,0,wing),length=(ghost?1.21:1.06)-j*.117;
                    feather.rotation.z=-s*j*.241;
                    flight(h,ball(0,length*.49,-.026*j,.14,length*.57,.066,
                        j%2?trim:plumage,feather),ink,ghost?0x80ebff:bone,j,1);
                    ball(0,length,-.026*j,.072,.16,.045,ghost?amber:bone,feather);
                }
                animate((t,a,p,m)=>{
                    const move=a==='locomotion',turn=move?(m?.turn||0):0;
                    const strike=Math.max(effort(a,p),a==='dive'?sin(p*PI):0);
                    const flutter=move?.21*sin(tau*p*3+s*.74):.17*cos(t*2);
                    wing.rotation.z=-s*((ghost?2.04:.48)+flutter+(ghost?-.94:.68)*strike)
                        +.42*turn+.23*(move?(m?.side||0):0);
                    wing.rotation.y=s*(.37+.59*strike)-.32*turn;
                });
            }else if(swift){
                const pinion=ball(s*.053,.125,-.372,.122,.152,.634,trim,wing);
                paint(h,pinion,'feather',ink,0x6dffee,(x,y,z)=>.44*y+.24*cos(13*z+6*y));
                pinion.rotation.y=-s*.46;
                pinion.rotation.x=.468;
            }
        }
        if(chick){
            h.surface(ball(0,.394,0,.18,.154,.158,trim,head),'feather');
        }else if(!ghost){
            for(let i=-1;i<=1;i++){
                const tuft=ball(.113*i,.336,-.29,.094,dancer?.604:swift?.35:.42,.139,i?trim:plumage,head);
                flight(h,tuft,ink,bone,i,1);
                tuft.rotation.x=swift?-1.12:dancer?-.24:-.8;
                tuft.rotation.z=-.36*i;
            }
        }
        repeat(3,a=>{
            const leg=group(0,.574,0);
            leg.rotation.y=a+PI;
            leg.scale.setScalar(reach);
            const foot=group(0,.047,.869,leg);
            h.surface(tube([[0,0,0],[0,.163,.507],[0,.047,.869]],.069,plumage,leg),'scale');
            ball(0,0,0,.136,.121,.143,amber,foot);
            const shin=group(0,0,0,foot);
            shin.scale.set(1,legs/reach,1);
            h.surface(tube([[0,0,0],[.049,-.702,.02],[0,-1.762,.206]],chick?.103:.055,
                ghost?0x4d619b:plumage,shin),'scale');
            for(const s of sides)h.surface(ball(s*.089,-1.757,.28,chick?.111:.061,.047,.252,trim,shin),
                'scale').rotation.y=s*.52;
            foot.name='Reed stilts';
            const theta=a+PI,dx=sin(theta),dz=cos(theta);
            // Each foot skips forward for one third of a cycle, then stays
            // planted while its two neighbours catch up. Work in knee space.
            animate((t,action,p,m={})=>{
                const walk=action==='locomotion',phase=(p+a/tau)%1;
                const stride=walk?(phase<1/3?2*ease(phase,0,1/3)-1:2-3*phase):0;
                const turn=walk?(m.turn||0):0;
                const forward=walk?(m.forward||0):0,side=walk?(m.side||0):0;
                const lift=walk&&phase<1/3?sin(PI*3*phase)**2*Math.min(1,
                    Math.abs(forward)+Math.abs(side)+Math.abs(turn)):0;
                const leap=action==='dive'||action==='evade'?sin(p*PI):0;
                const lock=effort(action,p),strike=contact(action,p);
                const prep=action==='cast'?ease(p,0,.56)*(1-strike):0;
                const kick=m.word==='kick'&&dx<-.5,triangle=m.word==='triangle';
                const step=m.word==='step'&&dx>.5;
                const swing=(swift?.33:ghost?.17:.23)*stride;
                leg.position.y=.574+legs*(.24*lift+(step||kick?.34:0)*prep+.089*leap);
                leg.rotation.y=theta+stride*turn*.37+(kick?-.57:step?.42:0)*lock;
                leg.rotation.x=.18*lift+(triangle?.28:-.21)*prep-.31*leap;
                foot.rotation.x=.039*sin(t*2+a)-swing*(forward*dz+side*dx)
                    +(kick?.68*prep-1.03*strike:step?-.48*prep:triangle?-.33*strike:0)
                    -.34*leap+.21*lift;
                foot.rotation.z=swing*(side*dz-forward*dx)+.43*leap
                    +(kick?.28*strike:triangle?.21*prep:0);
            });
        });
        animate((t,a,p,m={})=>{
            const lock=effort(a,p),hit=a==='hit'?sin(PI*p):a==='knockout'?p:0;
            const strike=contact(a,p),prep=a==='cast'?ease(p,.02,.66)*(1-strike):0;
            const leap=a==='dive'||a==='evade'?sin(p*PI):0;
            const move=a==='locomotion',side=move?(m.side||0):0,turn=move?(m.turn||0):0;
            const forward=move?(m.forward||0):0,step=move?sin(tau*3*p):0;
            const reflect=m.word==='reflection',kick=m.word==='kick',jump=m.word==='leap';
            const gulp=Math.max(0,cos((swift?2.7:1.62)*t))**15*(1-lock)*(1-hit);
            const call=sin(PI*lock),angle=dancer?.38:.106;
            upper.rotation.x=angle-.057*gulp-.14*call+.13*hit;
            lower.rotation.x=angle+.14*gulp+.33*call+.31*hit+.09*leap;
            throat.scale.y=.246+.09*call+.051*gulp;
            throat.scale.x=.252+.067*call+.038*gulp;
            head.rotation.y=.447*Math.tanh(2.3*sin(t*1.34))*(1-lock)*(move?.2:1)+.56*turn+.18*side
                +(reflect?-.69*prep+.75*strike:kick?-.35*lock:0);
            head.rotation.x=-.24*hit+(reflect?.54*lock:jump?.25*prep-.32*strike:.36*strike-.19*prep)
                +.08*sin(2.7*t)-.17*gulp-.19*leap+.16*forward;
            head.rotation.z=-.25*side+.14*hit-.18*turn+(kick?.32*prep:0);
            head.position.x=.085*side-.09*turn+(kick?.17*prep:0);
            head.position.y=.69+.04*sin(t*3)-.13*lock+.089*leap+.042*step;
            // A heron's head holds still between short forward darts.
            head.position.z=.092*Math.tanh(4*step)*forward+(reflect?.19:jump?.064:.12)*strike;
        });
    },
    // Mourning Fan. A heart-shaped facial disk survives each molt.
    18(h,r){
        const {ball,group,cone,tube,eye,animate}=h;
        const chick=r===1, dusk=r===2, veil=r===4, eclipse=r===5;
        const mantle=[0,0xe6d9cc,0x923630,0x424173,0x184652,0x271943][r];
        const tips=[0,bone,0xff9d39,0x9986ec,0x8ce6e6,0xffbb65][r];
        const light=h.glow(tips),trim=h.metal(eclipse?gold:0xa1adc8);
        const height=[0,.58,1.12,.91,1.27,1.08][r];
        const bird=group(0,-.7,0);
        const focus=(a,p)=>{const q=effort(a,p);return q*q*(3-2*q)};
        const recoil=(a,p)=>a==='hit'?sin(PI*p):a==='knockout'?p:0;
        bird.name='Mourner mantle';
        cone(0,-1.04,0,.4,.265,.45,0x46354a);
        halo(h,-1.22,.39,.042,trim);
        h.surface(tube([[-.65,-.77,-.12],[0,-.81,0],[.51,-.76,0],[.74,-.62,-.11]],.113,0x61434e),'wood');
        // Scalloped covert rows break at the midline. The facial disk
        // carries shorter, radial feathers around the mask.
        const down=(x,y,z)=>{
            const row=15*y+2.6*z-1.13*cos(14*x+3*z);
            return .17*y+.09*sin(25*x+4*z)+.28*cos(row)-.21*Math.max(0,-cos(row-.9))**4;
        };
        paint(h,ball(0,height*.48,0,chick?.559:dusk?.362:.41,height*.6,.4,mantle,bird),
            'feather',ink,tips,down,false);
        paint(h,ball(0,height*.46,.17,.336,height*.465,.303,
            chick?bone:dusk?0xe47b37:veil?0x53b7c0:eclipse?0xedb351:0xd4b4a5,bird),
            'feather',mantle,bone,(x,y,z)=>.55*down(x,y,z)+.17*z-.44*Math.abs(x)-
                .34*Math.max(0,cos(13*y-9*Math.abs(x)))**6);
        const face=group(0,height,.17,bird);
        face.scale.setScalar(chick?1.18:dusk?.89:1);
        paint(h,ball(0,.035,-.044,.578,.51,.463,mantle,face),'feather',ink,tips,down,false);
        const beak=h.surface(cone(0,-.138,.58,.009,.09,.286,0x573449,face),'shell');
        face.name='Triangulating mask';
        beak.name='Hooked beak';
        if(chick){
            // A loose, milk-white ball of down with an off-centre cowlick.
            ball(-.099,.477,.04,.062,.226,.088,bone,face).rotation.z=.71;
            ball(.005,.459,-.01,.074,.183,.074,bone,face).rotation.z=-.1;
        }
        if(veil){
            h.ring(0,.613,.09,.188,.021,light,face);
            ball(0,.613,.09,.065,.113,.08,light,face);
        }
        if(eclipse){
            h.ring(0,height,-.48,.83,.038,light,bird);
            h.ring(0,height,-.48,1.006,.018,trim,bird);
            ball(0,height+1.006,-.48,.089,.144,.074,light,bird);
        }
        for(const s of sides){
            // The perch stays rooted. One foot grips while the other
            // takes a short side step around it, even during a full turn.
            const toes=group(.172*s,-.013,.12,bird);
            toes.name='Branch grip';
            for(const d of sides)ball(d*.049,0,0,.048,.085,.167,0xe59d5b,toes).rotation.x=.29;
            animate((t,a,p,m)=>{
                const gait=a==='locomotion',step=gait?s*sin(tau*p):0;
                const lift=gait?Math.max(0,s*cos(tau*p)):0;
                toes.position.x=.172*s+.071*step*(m?.side||0);
                toes.position.y=-.013+.116*lift;
                toes.position.z=.12+.091*step*((m?.forward||0)-s*(m?.turn||0));
                toes.rotation.x=-.47*lift+.21*contact(a,p);
            });
            // Overlapping lobes slope inwards at the beak.
            ball(s*.188,.02,.297,.318,.459,.145,tips,face).rotation.z=-s*.51;
            paint(h,ball(s*.18,.01,.325,.291,.421,.16,dusk?0xffcc84:bone,face),
                'feather',mantle,0xfff4d5,(x,y,z)=>{
                    const radius=Math.hypot(x,y),rays=sin(19*Math.atan2(y,x)+2*radius);
                    return .11*rays-.35*radius-.35*ridge(radius-.89,.12)+.19*z;
                }).rotation.z=-s*.51;
            ball(s*.199,.046,.463,.166,.19,.064,ink,face).rotation.z=-s*.27;
            const lens=eye(s*.19,.038,.504,chick?.126:.093,face);
            lens.name='Mask gaze';
            const brow=group(s*.175,.157,.514,face);
            ball(s*.039,.008,0,.162,.036,.051,mantle,brow);
            const sweep=group(s*.33,.19,-.08,face);
            if(dusk){
                // The fledgling develops long, flame-coloured horn feathers.
                const horn=ball(s*.178,.266,-.065,.133,.437,.109,0x843024,sweep);
                flight(h,horn,ink,tips,0,1);
                horn.rotation.z=-s*.52;
                ball(s*.237,.41,.019,.094,.258,.063,tips,sweep).rotation.z=-s*.52;
                ball(s*.328,.188,.031,.076,.249,.092,0xca5323,sweep).rotation.z=-s*.95;
                ball(s*.189,height*.617,.397,.152,.071,.087,bone,bird).rotation.z=s*.558;
            }
            // The little fan of ear coverts rises as the face turns forward.
            for(let j=0;j<3;j++){
                const feather=ball(s*(.04+j*.043),.13-j*.046,.033*j,
                    .065,chick?.116:.178-.013*j,.043,j===2?tips:mantle,sweep);
                feather.rotation.z=-s*(.41+.31*j);
            }
            animate((t,a,p,m)=>{
                const lock=focus(a,p), flinch=recoil(a,p);
                // The owl turns its entire mask to look. Ear tufts and
                // brows follow the sound independently before it swivels.
                const listen=Math.tanh(5*sin(1.21*t+.51))*(1-lock)*(1-flinch);
                const perk=Math.max(0,s*listen);
                lens.rotation.y=-s*(.06+.05*lock);
                lens.rotation.x=.044*cos(t*3.7)-.13*lock;
                brow.rotation.z=s*(.19+.37*lock-.33*flinch+.11*perk);
                brow.position.y=.157+.024*lock-.03*flinch+.051*perk;
                sweep.rotation.z=s*(.43*lock-.43*flinch+.29*perk+.049*sin(1.8*t+s));
                sweep.rotation.x=.18*(m?.turn||0)*s-.35*lock+.28*perk;
            });
            if(!chick){
                ball(s*.234,.222,.47,.226,.061,.048,mantle,face).rotation.z=s*.35;
                cone(s*.212,-.167,.47,0,.052,.254,mantle,face);
                for(let j=0;j<3;j++)
                    ball(s*(.076+.059*j),height*.41+.074*j,.467-.027*j,.026,.059,.026,mantle,bird).rotation.z=-s*.59;
            }
            if(veil||eclipse){
                ball(.415*s,.222,.03,.149,veil?.551:.424,.14,mantle,face).rotation.z=-s*(veil?.32:.83);
                if(veil){
                    const silk=group(s*.46,.138,.292,face);
                    paint(h,ball(0,-.56,0,.138,.74,.073,0x2c8795,silk),'membrane',
                        ink,tips,(x,y,z)=>.24*cos(14*x-2*y)+.13*sin(18*y)-.2*y);
                    tube([[0,0,.04],[0,-.56,.08],[0,-1.22,0]],.015,trim,silk);
                    ball(0,-1.23,0,.049,.117,.048,light,silk);
                    animate(t=>silk.rotation.z=s*(.155+.09*sin(t*2+s)));
                }
            }
            const wing=group(s*.333,height*.72,-.062,bird);
            const spread=[0,.44,.78,1.47,.58,2.04][r], fan=[0,.36,.588,.98,.57,1.19][r];
            const length=[0,.42,.91,1.39,1.63,1.58][r];
            for(let i=0;i<6;i++){
                const u=i/5, feather=group(0,0,0,wing);
                const rest=s*fan*(u-.5);
                // Outermost primaries flex last as the fan opens.
                animate((t,a,p,m)=>{
                    const flare=m?.word==='guard'?-.45:m?.word==='flock'?.68:.4;
                    const gait=a==='locomotion'?.13*sin(tau*p*2-.91*u):0;
                    const fold=a==='cast'?ease(p,.03+.22*u,.57+.28*u):effort(a,p);
                    feather.rotation.z=rest+s*(u-.5)*(flare*fold+gait);
                    feather.rotation.x=.21*u*contact(a,p);
                });
                const span=length*(.71+.29*sin(u*1.99));
                flight(h,ball(0,-span*.53,u*.114,.129,span*.53,.072,
                    i%2?mantle:chick?bone:dusk?0xd86629:veil?0x27848b:0x574b78,feather),
                    ink,tips,i,-1);
                ball(0,-span*.888,u*.114+.041,.068,span*.113,.042,eclipse||veil?light:dusk?0xffb94b:tips,feather);
            }
            paint(h,ball(0,-length*.27,.13,chick?.2:.269,length*.36,.199,mantle,wing),
                'feather',ink,tips,down);
            wing.name='Mourning fan';
            animate((t,a,p,m)=>{
                const lock=focus(a,p),step=a==='locomotion';
                const turn=step?(m?.turn||0):0,side=step?(m?.side||0):0;
                const forward=step?(m?.forward||0):0;
                const launch=contact(a,p),word=m?.word;
                const flourish=word==='flock'&&a==='cast'?sin(tau*p*2)*lock:0;
                const flare=word==='mirror'?1.85:word==='guard'?.24:word==='reverse'?.65:
                    word==='tail'?.97:word==='shard'?2.23:1.41;
                const balance=step?.31+.25*sin(2*tau*p-s*.31):0;
                const sweep=word==='reverse'?-1:word==='mirror'?1:0;
                wing.rotation.z=s*(spread+(r===3||eclipse?.139:.04)*sin(2*t)+
                    (flare-spread)*lock-.34*recoil(a,p)+.45*flourish+
                    (eclipse?-.69:1)*balance+.16*launch)+.31*turn+.23*side+.38*sweep*lock;
                wing.rotation.y=-s*(.12+.55*lock+.08*cos(t*2+.24)+.39*forward)-.28*turn
                    +.64*sweep*launch;
                wing.rotation.x=.37*forward-.39*launch+.18*balance;
            });
        }
        animate((t,a,p,m)=>{
            const lock=focus(a,p),flinch=recoil(a,p),launch=contact(a,p);
            const step=a==='locomotion',turn=step?(m?.turn||0):0;
            const side=step?(m?.side||0):0,forward=step?(m?.forward||0):0;
            // The mask leads the pivot while the body counterbalances.
            // Snap the gaze forward just before the projectile leaves.
            const listen=Math.tanh(5*sin(1.21*t));
            const glance=(1-lock)*(1-flinch)*(step?.17:1);
            const lean=m?.word==='mirror'?-.31:m?.word==='guard'?.19:m?.word==='reverse'?.48:0;
            const lunge=m?.word==='gaze'||m?.word==='shard'?.23:.084;
            face.rotation.y=glance*(chick?.48:.68)*listen+.64*turn+.35*side-lean*(lock-launch);
            face.rotation.x=.14*lock-.34*flinch+.11*glance*sin(2.42*t)-.13*forward;
            face.rotation.z=glance*(chick?.39:.16)*sin(2.42*t)+.27*flinch+lean*lock+.19*side;
            face.position.x=glance*.074*listen+.077*side;
            face.position.y=height+.033*cos(3*t)+.086*lock-.12*flinch-.064*launch;
            face.position.z=.17+.098*lock-.068*flinch+lunge*launch+.091*forward;
            beak.rotation.x=-.36-.22*sin(PI*lock)+.19*flinch-.16*launch;
            beak.position.y=-.138-.029*sin(PI*lock)-.016*glance*cos(3*t);
            bird.rotation.x=-.11*lock+.27*launch-.22*flinch+.25*forward;
            bird.rotation.y=.13*turn-.12*side;
            bird.rotation.z=-.185*side+(step?.068*cos(tau*p):0);
        });
    },
    19(h,r){
        const {ball,cone,group,ring,animate}=h;
        const solar=h.glow(0xffbc46), star=h.glow(0xfff6b5), brass=h.metal(0xffb848);
        const sun=group(0,0,0);
        ball(0,0,0,.761,.761,.761,0x16112b);
        ring(0,0,0,.789,.056,solar,sun);
        for(const side of sides){
            const arc=[];
            for(let j=0;j<=10;j++){
                const x=-.47+j*.094,y=.137*cos(x*3.2);
                arc.push([x,y,side*Math.sqrt(.77*.77-x*x-y*y)]);
            }
            h.tube(arc,.021,brass,sun);
            ball(0,0,.766*side,.037,.124,.031,star,sun);
        }
        if(r>=2){
            ring(-.126,0,0,.727,.077,star,sun);
            radial(h,7+4*r,sun,(ray,i)=>{
                cone(0,.914,0,.061,0,i%2?.28:.493,i%2?solar:brass,ray);
            });
        }
        if(r>=4){
            const dial=ring(0,0,0,1.18,.018,brass);
            dial.rotation.x=.88;
            dial.rotation.y=.443;
            halo(h,0,.779,.012,solar).rotation.z=.37;
        }
        if(r>=3) repeat(r===5?3:r-1,(a,i)=>{
            const orbit=group(0,0,0);
            orbit.rotation.z=(i-1)*.73;
            const moon=group(0,0,0,orbit);
            ball(0,0,0,.123,.123,.123,star,moon);
            if(r===5)ring(0,0,0,.19,.021,brass,moon);
            animate(t=>{
                const phase=t*1.63+a;
                const d=r===4?1.19+.218*cos(phase*1.56):1.338;
                moon.position.set(d*cos(phase),.334*sin(phase),d*sin(phase));
            });
        });
        animate(t=>sun.rotation.z=t*.239);
    },
    // One pilgrim learns to lead a parade. A single amber visor and
    // marching cadence tie together five different professions.
    20(h,r){
        const {ball,group,eye,tube,animate}=h;
        const pilgrim=r===1,guard=r===2,drummer=r===3,chapter=r===4,marshal=r===5;
        const enamel=[0,0xb85936,0x237678,0x9e273e,0x244d89,0x713663][r];
        const plate=h.metal([0,0xda9563,0x7ebdba,0x33456b,0xc8e9f3,0xffe2aa][r]);
        const brass=h.metal(gold),light=h.glow(marshal?0xff7770:0xffbc4a);
        const broad=guard||chapter,width=guard?.56:chapter?.514:pilgrim?.33:.396;
        const height=[0,.31,.4,.529,.73,.695][r],leg=[0,.176,.287,.325,.42,.586][r];
        const troop=group(),helm=group(0,height*.8,0,troop);
        const scan=phase=>.5*(Math.tanh(8*(sin(phase)+.45))+Math.tanh(8*(sin(phase)-.45)));
        // The turned bands of the hat and greaves follow the lathe axis.
        // Keep the field topology unchanged; use finer bands in the study.
        function cone(x,y,z,base,top,length,color,parent){
            const mesh=h.cone(x,y,z,base,top,length,color,parent);
            const T=h.THREE;
            if(!h.field){
                mesh.geometry.dispose();
                mesh.geometry=new T.CylinderGeometry(top,base,length,32,10);
            }
            const {position}=mesh.geometry.attributes;
            const data=new Float32Array(position.count*3);
            const tint=new T.Color(),shade=new T.Color(0x243447).convertSRGBToLinear();
            const worn=new T.Color(0xffdda1).convertSRGBToLinear();
            for(let i=0;i<position.count;i++){
                const v=position.getY(i)/length;
                const angle=Math.atan2(position.getX(i),position.getZ(i));
                const wear=.38*ridge(Math.abs(v)-.5,.1);
                const groove=.35*ridge(Math.abs(v)-.39,.11);
                const scratches=.082*sin(13*angle+v)+.058*sin(26*angle-24*v);
                const amount=wear-groove+scratches+.23*v-.13;
                tint.copy(mesh.material.color).lerp(amount<0?shade:worn,Math.abs(amount)).toArray(data,3*i);
            }
            mesh.material=mesh.material.clone();
            delete mesh.material.userData.studioPaint;
            mesh.material.vertexColors=true;
            mesh.material.color.setHex(0xffffff);
            mesh.geometry.setAttribute('color',new T.BufferAttribute(data,3));
            return h.surface(mesh,'metal');
        }
        const hammered=(x,y,z)=>.25*y-.26*Math.abs(x)+.096*sin(18*x+3*sin(9*z))
            +.065*cos(24*y-6*x)+.33*ridge(y-.58,.12);
        const armor=mesh=>paint(h,mesh,'metal',ink,0xffedba,hammered);
        troop.name='Procession captain';
        paint(h,ball(0,0,0,width,height,.35,enamel,troop),'metal',ink,0xffd87d,
            (x,y,z)=>hammered(x,y,z)+.62*ridge(y-.45*Math.abs(x),.095)-
                .54*ridge(y+.16-.45*Math.abs(x),.11),false);
        cone(0,-height*.568,0,width*1.07,width*.89,height*.38,plate,troop);
        paint(h,ball(0,0,0,pilgrim?.377:.347,.321,.322,ink,helm),'metal',0x040817,0x4b6473,
            (x,y,z)=>hammered(x,y,z)+.55*ridge(y+.32,.09)-.22*z);
        const visor=eye(0,-.002,.301,pilgrim?.143:.11,helm);
        visor.name='Lantern optic';
        helm.name='Clockwork helm';
        const brim=marshal?.659:pilgrim?.559:.404;
        cone(0,.173,0,brim,pilgrim?.074:.313,pilgrim?.336:.189,plate,helm);
        halo(h,pilgrim?.008:.097,brim,.028,brass,helm);
        if(guard||chapter){
            cone(0,.412,0,.306,chapter?.061:.253,chapter?.508:.30,plate,helm);
            ball(0,.345,.21,.074,.148,.066,light,helm);
        }else if(drummer){
            cone(0,.401,0,.291,.356,.477,enamel,helm);
            halo(h,.64,.349,.038,brass,helm);
            armor(ball(0,.423,.347,.108,.156,.026,brass,helm));
            tube([[0,.59,0],[0,.86,-.057],[.33,.932,-.23]],.085,bone,helm);
            cone(0,-.163,.564,.386,.386,.444,enamel,troop);
            for(const y of [.06,-.385])halo(h,y,.393,.039,brass,troop).position.z=.564;
            for(let j=-2;j<=2;j++){
                const x=j*.153;
                tube([[x,.029,.564+Math.sqrt(.15-x*x)],[x+.047,-.166,.564+Math.sqrt(.15-x*x)],[x,-.353,.564+Math.sqrt(.15-x*x)]],.014,bone,troop);
            }
        }else if(marshal){
            armor(ball(0,.287,0,.554,.284,.39,enamel,helm));
            h.surface(tube([[0,.457,-.07],[.144,.773,-.132],[.747,.946,-.27],
                [1.07,.673,-.261]],.127,0xe14b5b,helm),'feather');
            ball(0,.352,.394,.159,.188,.074,light,helm);
        }else{
            ball(0,.335,0,.065,.101,.065,brass,helm);
        }
        if(chapter){
            const arch=h.ring(0,.521,-.44,.827,.063,brass,troop);
            arch.scale.y=1.194;
        }
        for(const s of sides){
            const boot=group(s*width*.53,-height*.72,0,troop);
            cone(0,-leg*.47,0,.102,.132,leg,plate,boot);
            paint(h,ball(0,-leg,.068,.158,.113,.214,ink,boot),'hide',0x0b0913,0x805836,
                (x,y,z)=>.18*hammered(x,y,z)+.29*ridge(y+.25,.21)+.21*z);
            const shoulder=group(s*width,height*.27,0,troop);
            armor(ball(0,0,0,.166,.183,.175,brass,shoulder));
            h.surface(tube([[0,0,0],[.065*s,-.248,.084],[.018*s,-.303,.306]],.084,plate,shoulder),'metal');
            armor(ball(.018*s,-.303,.306,.115,.118,.125,plate,shoulder));
            if(pilgrim&&s<0){
                tube([[0,-.548,.39],[0,.13,.39],[0,.443,.39]],.036,brass,shoulder);
                ball(0,.474,.39,.116,.162,.116,light,shoulder);
            }else if(guard&&s<0){
                armor(ball(.099*s,-.137,.353,.426,.514,.093,plate,shoulder));
                paint(h,ball(.099*s,-.137,.437,.341,.426,.067,enamel,shoulder),'metal',ink,gold,
                    (x,y,z)=>hammered(x,y,z)+.9*ridge(Math.hypot(x,y)-.78,.121)+
                        .61*ridge(Math.min(Math.abs(x+y),Math.abs(x-y)),.08),false);
                armor(ball(.099*s,-.137,.504,.152,.152,.112,brass,shoulder));
            }else if(drummer){
                tube([[s*.03,-.318,.281],[-s*.059,.021,.507],[-s*.124,.085,.643]],.027,brass,shoulder);
                ball(-s*.124,.085,.643,.071,.065,.066,bone,shoulder);
            }else if(chapter){
                const tower=group(.19*s,-.102,.194,shoulder);
                tower.scale.z=.49;
                cone(0,0,0,.281,.334,1.053,plate,tower);
                cone(0,.812,0,.344,.026,.624,enamel,tower);
                cone(0,-.073,.301,.133,.133,.721,enamel,tower);
                ball(0,.057,.408,.061,.224,.038,light,tower);
                tower.rotation.z=-s*.136;
            }else if(marshal){
                armor(ball(s*.069,.047,0,.324,.162,.281,brass,shoulder));
                for(let j=0;j<4;j++){
                    const quill=ball(s*(.199+.091*j),.15+.083*j,-.107,.112,.44-.037*j,.104,j%2?plate:bone,shoulder);
                    flight(h,quill,0x9a5c40,bone,j,1);
                    quill.rotation.z=-s*(.44+.249*j);
                }
                const cape=group(.04*s,.336,-.221,troop);
                paint(h,ball(.159*s,-.594,-.126,.304,.846,.114,enamel,cape),'hide',ink,gold,
                    (x,y,z)=>.15*cos(15*x-2*y)+.59*ridge(y+.71,.083)-.23);
                animate((t,a,p,m)=>{
                    cape.rotation.z=s*(.35+.079*sin(t*2)+.33*effort(a,p))-.25*(m?.turn||0);
                    cape.rotation.x=.21*(a==='locomotion'?(m?.forward||0):0)+.29*contact(a,p);
                });
            }
            boot.name='Brass greave';
            shoulder.name=drummer?'Drum arm':'Marching arm';
            animate((t,a,p,m={})=>{
                const march=a==='locomotion',rush=a==='dive'||a==='evade'?sin(PI*p):0;
                const q=tau*p+(s+1)*PI/2;
                const beat=march?Math.tanh(2.5*sin(q)):sin(4*t+s*PI/2);
                const raise=effort(a,p),strike=contact(a,p),word=m.word;
                const wind=a==='cast'?ease(p,.01,.59)*(1-strike):0;
                const stamp=word==='stamp',split=word==='split',salute=word==='choir';
                const turn=march?(m.turn||0):0,side=march?(m.side||0):0;
                const reach=march?(m.forward||0)-s*.72*turn:0;
                const high=march?Math.max(0,cos(q))**2:0;
                const sweep=split?.94:salute?1.16:broad?.24:.61;
                const fist=word==='guard'?.95:salute?1.07:split?.42:.67;
                // A stiff parade step alternates with a sharp heel strike.
                // The short pilgrim shuffles, while the marshal goose-steps.
                const plant=stamp&&s===1?wind:s===-1&&word==='march'?wind*.61:0;
                boot.position.x=s*width*.53+.105*beat*side+.049*s*strike;
                boot.position.y=-height*.72+leg*(.41*high+.54*plant)+.051*raise;
                boot.position.z=leg*(.38*beat*reach+.27*plant+.42*s*rush);
                boot.rotation.x=-.34*beat*reach-.65*plant-.22*s*rush;
                boot.rotation.y=.43*turn*high+.29*side*high;
                boot.rotation.z=.23*side*beat;
                shoulder.position.z=.13*strike-.093*wind;
                shoulder.rotation.y=(split?s*.26*strike:0)-.21*side-.17*turn;
                shoulder.rotation.x=.24*beat*(march?reach:.68)-fist*raise+.18*s*rush;
                shoulder.rotation.z=s*(sweep*raise+.06*beat)-.23*side;
                if(drummer){
                    // Alternating drum roll with a simultaneous downbeat.
                    const roll=(stamp||word==='march')&&raise>0;
                    const rhythm=march?2*q:roll&&a==='cast'?tau*3*p:5*t;
                    const tap=.5+.5*sin(rhythm+s*PI*.5);
                    const reach=roll||march?-.09+.29*tap:-.09+.27*tap-.37*raise;
                    shoulder.rotation.x=roll?reach+(.252-reach)*strike:reach;
                    shoulder.rotation.z=s*(.082*raise+.039*beat);
                    shoulder.position.z=.017*strike;
                }
            });
        }
        animate((t,a,p,m={})=>{
            const raise=effort(a,p),drive=a==='dive'||a==='evade'?sin(PI*p):0;
            const hit=a==='hit'?sin(PI*p):a==='knockout'?p:0;
            const step=a==='locomotion'?sin(tau*p):0;
            const strike=contact(a,p),side=a==='locomotion'?(m.side||0):0;
            const forward=a==='locomotion'?(m.forward||0):0;
            // A three-position detent drives the lantern, then the helm
            // catches up. Stamping on the beat settles the mechanism.
            const phase=drummer?2*t:(marshal?.95:1.31)*t;
            const ready=(1-raise)*(1-hit)*(1-drive);
            const gaze=ready*scan(phase+.36),swivel=ready*scan(phase);
            const brace=m.word==='guard'?raise:0;
            visor.rotation.y=.31*(gaze-swivel);
            visor.position.x=.063*(gaze-swivel);
            visor.position.y=-.026-.032*brace+.021*raise;
            visor.rotation.x=-.19*raise+.12*hit;
            helm.rotation.y=.32*swivel+.17*(m.turn||0)+.18*hit;
            helm.rotation.z=.24*hit+.081*step;
            helm.rotation.x=.17*raise+.17*brace-.35*hit+.041*step*step;
            helm.position.y=height*.8+.033*step*step-.04*brace;
            helm.position.z=.048*raise+.026*drive-.024*hit;
            troop.position.x=-.064*step*side;
            troop.position.y=-.064*raise+.04*step*step-.044*strike;
            troop.rotation.z=.048*sin(t*3)+.19*hit-.14*side+.066*step;
            troop.rotation.x=.19*drive-.16*raise-.22*hit+.24*strike+.13*forward;
            troop.rotation.y=.22*(m.turn||0)-.13*side+.103*step*forward;
        });
    },
    21(h,r){
        const {ball,group,tube,cone,eye,animate}=h, brass=h.metal(gold);
        const wood=0x743034;
        function box(x,y,z,w,d,l,c,p){
            const mesh=ball(x,y,z,1,1,1,c,p);
            mesh.geometry=new h.THREE.BoxGeometry(w,d,l);
        }
        box(0,-.487,0,1.84,.692,1.286,wood);
        box(0,-.106,0,1.967,.131,1.353,brass);
        const lid=group(0,.081,-.636);
        box(0,.068,.636,1.954,.144,1.342,brass,lid);
        ball(0,.116,.636,.967,.591,.672,wood,lid);
        eye(0,.293,1.281,.204,lid);
        for(const s of sides){
            box(.694*s,-.492,0,.127,.703,1.333,brass);
            for(const y of [-.234,-.717])ball(.694*s,y,.682,.038,.038,.032,bone);
            ball(.702*s,-.854,0,.237,.135,.51,ink);
        }
        for(let i=-r-1;i<=r+1;i++){
            const x=.748*i/(r+1),w=.356/(r+1);
            cone(x,.041,.54,w,.004,.19+.012*r,bone);
            cone(x,-.121,1.177,.004,w,.214+.012*r,bone,lid);
        }
        const tongue=group(0,.114,.148);
        tube([[0,0,0],[.218,.127,.541],[.725,.218,.881],[1.051,-.137,1.122],[1.443,.025,1.123]],.077,0xff4176,tongue);
        const coin=cone(1.49,.045,1.121,.163,.163,.064,brass,tongue);
        coin.rotation.x=1.25;
        animate(t=>{lid.rotation.x=-.45-.268*sin(t*2);tongue.rotation.y=.097*cos(2*t);coin.rotation.z=t});
    },
    22(h,r){
        const {group,ball,cone,tube,eye,animate}=h;
        const teal=h.glow(0x69ffd7),timber=0x4c2939,brass=h.metal(gold);
        const boat=group(0,-.26,0);
        ball(0,-.371,0,1.261,.321,.456,timber,boat);
        for(const s of sides){
            tube([[-1.396,.141,0],[-.96,-.19,s*.292],[0,-.169,s*.44],[.96,-.19,s*.292],[1.396,.141,0]],.049,brass,boat);
            ball(s*1.055,-.188,0,.524,.172,.29,timber,boat).rotation.z=s*.53;
        }
        cone(0,.11,0,.363,.166,.624,0x2f756d,boat);
        ball(0,.58,0,.38,.443,.346,0x143244,boat);
        ball(0,.568,.212,.296,.314,.169,ink,boat);
        eye(0,.574,.36,.129,boat);
        const oar=group(.298,.196,.381,boat);
        cone(0,0,0,.034,.034,1.897,bone,oar);
        ball(0,-.979,0,.154,.356,.061,0x55baad,oar);
        if(r>1){
            tube([[-.894,-.312,0],[-.894,.756,0],[-.624,.79,0],[-.624,.59,0]],.027,brass,boat);
            ball(-.624,.413,0,.111,.162,.111,r===4?h.glow(0xff4337):teal,boat);
            for(const y of [.262,.566])cone(-.624,y,0,.14,.081,.068,brass,boat);
        }
        if(r>=3)for(let i=-3;i<=3;i++){
            const step=ball(i*.443,-1.206,.114,.181,.049,.225,teal);
            animate(t=>step.scale.y=.042+.024*sin(3*t+i));
        }
        if(r===5){
            const echo=group(.654,-.433,-.884);
            ball(0,0,0,.802,.184,.226,timber,echo);
            ball(0,.246,0,.191,.274,.196,teal,echo);
            eye(0,.283,.144,.086,echo);
            animate(t=>echo.position.x=.749*cos(.952*t));
            cone(0,.929,0,.593,.119,.227,brass,boat);
            for(const s of sides)tube([[.32*s,.886,0],[.393*s,.581,-.272],[.633*s,.231,-.334]],.044,teal,boat);
        }
        animate(t=>{boat.position.y=-.214+.082*sin(t*1.8);boat.rotation.z=.057*sin(t*1.8);oar.rotation.z=.526+.413*cos(t*1.8);oar.rotation.x=-.311+.303*sin(t*1.8)});
    }
});
})();

