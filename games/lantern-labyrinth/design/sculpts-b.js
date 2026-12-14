// The Hollow Bell · turning studies 12–22. Coordinates use the creature's local frame.
(() => {
'use strict';
const {PI,sin,cos}=Math, tau=2*PI, sides=[-1,1];
const bone=0xffedc5, ink=0x19142b, gold=0xf1ac50, leaf=0x74a73f, moss=0x264f3e;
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
window.monsterSculpts=window.monsterSculpts||{};
Object.assign(window.monsterSculpts,{
    // Thornhart. A living branch grows a new fork at each molt.
    12(h,r){
        const {group,ball,cone,tube,eye,animate}=h;
        const fur=0x5a4338, lime=h.glow(0xdcff79), brass=h.metal(gold);
        ball(0,-.24,-.36,.39,.43,.86,fur);
        ball(0,-.14,.14,.42,.52,.5,moss);
        ball(0,.04,-1.1,.14,.29,.16,bone).rotation.x=-.52;
        const head=group(0,.43,.56);
        ball(0,-.32,-.2,.315,.65,.34,fur,head).rotation.x=.57;
        ball(0,.13,.06,.37,.48,.34,bone,head);
        ball(0,-.08,.31,.235,.365,.28,0xe9c997,head).rotation.x=-.57;
        ball(0,-.29,.52,.16,.102,.112,ink,head);
        ball(0,.31,.38,.056,.122,.045,lime,head);
        for(const s of sides){
            for(const z of [.19,-.82]){
                const leg=group(s*.22,-.38,z);
                ball(0,0,0,.15,.32,.205,fur,leg);
                tube([[0,0,0],[s*.06,-.44,z>0?.05:-.15],[0,-.89,.05]],.069,fur,leg);
                cone(0,-.875,.055,.115,.078,.17,ink,leg);
                halo(h,-.78,.077,.02,brass,leg).position.z=.02;
                if(s===1&&z>0) animate(t=>leg.rotation.x=-.42*Math.pow(Math.max(0,sin(t*2.2)),6));
            }
            ball(.44*s,.29,.02,.109,.285,.1,moss,head).rotation.z=-s*1.12;
            eye(.219*s,.112,.307,.089,head);
            for(let i=0;i<4;i++) {
                ball(.28*s,-.39-i*.115,.01,.104,.24,.114,i%2?leaf:moss,head).rotation.z=s*(.71-.11*i);
                ball(.353*s,-.134,-.11-i*.171,.045,.055,.052,bone);
            }
            const crown=group(.19*s,.388,-.06,head);
            crown.scale.setScalar(.36+r*.17);
            tube([[0,0,0],[.47*s,.23,-.14],[.85*s,.54,-.31],[s,1,-.2]],.062,0xab7039,crown);
            cone(s,1.09,-.2,.064,0,.25,bone,crown);
            for(let i=0;i<r;i++){
                const f=i/r,x=s*(.22+f*.78),y=.11+.51*f,z=-.072-.23*f;
                const dx=s*(i%2?.36:-.18),dz=i%2?.18:-.05;
                tube([[x,y,z],[x+dx*.7,y+.29,z+dz],[x+dx,y+.51,z+dz]],.038,0xc58e49,crown);
                ball(x+dx,y+.48,z+dz,.077,.17,.067,i%2?leaf:lime,crown).rotation.z=-s*(i%2?1.12:-.48);
                if(r>=4)ball(x+dx*.7,y+.3,z+dz+.048,.07,.08,.07,0xd6403d,crown);
            }
        }
        animate(t=>{head.rotation.y=.245*sin(1.3*t);head.rotation.x=.08*sin(2*t)});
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
        const head=group(0,.69,0), amber=h.glow(0xf7cc56);
        ball(0,0,0,.476,.446,.56,moss,head);
        cone(0,-.083,.907,.18,0,1.212,0xd58d31,head).rotation.x=PI/2+.106;
        for(const s of sides){
            eye(.275*s,.078,.396,.127,head);
            ball(s*.253,.219,.367,.168,.067,.094,leaf,head).rotation.z=s*.39;
        }
        for(let i=1-r;i<r;i++){
            const tuft=ball(.093*i,.336,-.29,.094,.214+.058*r,.139,i%2?leaf:moss,head);
            tuft.rotation.x=-.804;tuft.rotation.z=-.117*i;
        }
        repeat(3,a=>{
            const leg=group(0,.574,0);
            leg.rotation.y=a+PI;
            const foot=group(0,.047,.869,leg);
            tube([[0,0,0],[0,.163,.507],[0,.047,.869]],.069,moss,leg);
            ball(0,0,0,.136,.121,.143,amber,foot);
            tube([[0,0,0],[.049,-.702,.02],[0,-1.762,.206]],.05,moss,foot);
            for(const s of sides)ball(s*.089,-1.757,.28,.049,.041,.234,leaf,foot).rotation.y=s*.52;
            animate(t=>foot.rotation.x=.13*sin(t*2+a));
        });
        animate(t=>head.rotation.y=.447*sin(t*1.34));
    },
    // Mourning Fan. A heart-shaped facial disk survives each molt.
    18(h,r){
        const {ball,group,cone,tube,eye,animate}=h;
        const chick=r===1, veil=r===4, eclipse=r===5;
        const mantle=[0,0xb4aac7,0x65455d,0x424173,0x302544,0x201c43][r];
        const tips=[0,bone,0xe09862,0x9c9dda,0x8ce6e6,0xffbb65][r];
        const light=h.glow(tips),trim=h.metal(eclipse?gold:0xa1adc8);
        const height=[0,.69,1.13,.91,1.27,1.08][r];
        const bird=group(0,-.7,0);
        cone(0,-1.04,0,.4,.265,.45,0x46354a);
        halo(h,-1.22,.39,.042,trim);
        tube([[-.65,-.77,-.12],[0,-.81,0],[.51,-.76,0],[.74,-.62,-.11]],.113,0x61434e);
        ball(0,height*.48,0,chick?.5:.41,height*.6,.4,mantle,bird);
        ball(0,height*.46,.17,.336,height*.465,.303,chick?bone:0xd4b4a5,bird);
        const face=group(0,height,.17,bird);
        face.scale.setScalar(chick?1.12:1);
        ball(0,.035,-.044,.578,.51,.463,mantle,face);
        cone(0,-.138,.58,.009,.09,.286,0x573449,face).rotation.x=-.36;
        if(eclipse)h.ring(0,height,-.48,.83,.038,light,bird);
        for(const s of sides){
            for(const d of sides)ball(.172*s+d*.049,-.013,.12,.048,.085,.167,0xe59d5b,bird).rotation.x=.29;
            // Overlapping lobes slope inwards at the beak.
            ball(s*.188,.02,.297,.318,.459,.145,tips,face).rotation.z=-s*.51;
            ball(s*.18,.01,.325,.291,.421,.16,bone,face).rotation.z=-s*.51;
            ball(s*.199,.046,.463,.166,.19,.064,ink,face).rotation.z=-s*.27;
            eye(s*.19,.038,.504,chick?.126:.093,face);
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
                    ball(0,-.56,0,.138,.74,.073,0x675080,silk);
                    tube([[0,0,.04],[0,-.56,.08],[0,-1.22,0]],.015,trim,silk);
                    ball(0,-1.23,0,.049,.117,.048,light,silk);
                    animate(t=>silk.rotation.z=s*(.155+.09*sin(t*2+s)));
                }
            }
            const wing=group(s*.333,height*.72,-.062,bird);
            const spread=[0,.54,.24,1.47,.58,2.04][r], fan=[0,.36,.28,.98,.57,1.19][r];
            const length=[0,.49,.97,1.39,1.63,1.58][r];
            for(let i=0;i<6;i++){
                const u=i/5, feather=group(0,0,0,wing);
                feather.rotation.z=s*fan*(u-.5);
                const span=length*(.71+.29*sin(u*1.99));
                ball(0,-span*.53,u*.114,.129,span*.53,.072,i%2?mantle:0x574b78,feather);
                ball(0,-span*.888,u*.114+.041,.068,span*.113,.042,eclipse||veil?light:tips,feather);
            }
            ball(0,-length*.27,.13,chick?.2:.269,length*.36,.199,mantle,wing);
            animate(t=>wing.rotation.z=s*(spread+(r===3||eclipse?.139:.04)*sin(2*t)));
        }
        animate(t=>{
            face.rotation.y=.47*Math.tanh(3*sin(1.21*t));
            face.rotation.z=(chick?.39:.16)*sin(2.42*t);
            face.position.y=height+.033*cos(3*t);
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
    20(h,r){
        const {ball,cone,group,eye,tube,animate}=h;
        const steel=h.metal(0x71a1bc),brass=h.metal(gold),navy=0x182541;
        const cols=r===4?2:1, n=r===4?2:Math.min(r,4);
        for(let k=0;k<cols;k++)for(let i=0;i<n;i++){
            const leader=i===n-1;
            const x=cols===2?(k-.5)*1.154:0;
            const troop=group(x,i*.96-(n-1)*.48,0);
            ball(0,0,0,.415,.425,.391,navy,troop);
            cone(0,.239,0,.521,.319,.299,leader?brass:steel,troop);
            halo(h,.094,.506,.038,brass,troop);
            eye(0,-.048,.387,.121,troop);
            cone(0,-.197,0,.424,.364,.214,steel,troop);
            for(const s of sides){
                ball(s*.197,-.404,.066,.132,.107,.181,ink,troop);
                ball(s*.428,-.074,0,.122,.161,.123,brass,troop);
                ball(s*.474,-.196,.103,.094,.123,.116,steel,troop);
            }
            if(leader){
                tube([[0,.377,0],[0,.686,-.073],[0,.525,-.49]],.098,0xc83e4e,troop);
                if(r===5)for(const s of sides)ball(.144*s,.526,0,.098,.277,.123,0xf36636,troop).rotation.z=-s*.614;
            }
            if(i===0){
                cone(0,-.215,.521,.312,.312,.319,0xad3138,troop);
                for(const y of [-.077,-.365])halo(h,y,.318,.029,brass,troop).position.z=.521;
            }
            animate(t=>{troop.position.x=x+.054*i*sin(t*3+k);troop.rotation.z=.057*sin(t*3+i*.37+k)});
        }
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

