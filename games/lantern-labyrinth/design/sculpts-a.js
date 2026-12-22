// First eleven specimens. Positive Z faces the lens. The wings, plates,
// petals and parchment share a curved, closed surface with a raised spine.
(() => {
'use strict';
const {sin,cos,PI}=Math, tau=2*PI, sides=[-1,1];
const ink=0x19142b, honey=0xffbe57, pearl=0xffedbf, teal=0x2abfa5;
function blade(h,parent,x,y,z,len,width,depth,bend,color,roll=0,leaf=true) {
    const piece=h.ball(x,y,z,1,1,1,color,parent);
    const geo=new h.THREE.SphereGeometry(1,h.field?10:20,h.field?8:16);
    const v=geo.attributes.position;
    for(let i=0;i<v.count;i++) {
        const a=v.getX(i), b=v.getY(i), c=v.getZ(i), u=(1+b)/2;
        const w=leaf ? a*(1-.47*b) : a/Math.max(.2,Math.sqrt(1-b*b));
        v.setXYZ(i,width*w,len*u,depth*c+bend*u*u-depth*.75*Math.abs(w));
    }
    v.needsUpdate=true;
    geo.computeVertexNormals();
    piece.geometry=geo;
    piece.rotation.z=roll;
    return piece;
}
function hoop(h,parent,y,radius,tube,color) {
    const rim=h.ring(0,y,0,radius,tube,color,parent);
    rim.rotation.x=PI/2;
    return rim;
}
function flame(h,parent,x,y,z,k) {
    const fire=h.group(x,y,z,parent);
    blade(h,fire,0,0,0,.54,.145,.105,-.13,h.glow(0xff7028),-.19);
    blade(h,fire,0,.02,.07,.32,.09,.06,.01,h.glow(0xffed91),.08);
    h.animate(t=>{fire.scale.set(k,k*(1+.12*sin(9*t+y)+.06*sin(15*t+x)),k);fire.rotation.z=.18*sin(6*t+y);});
    fire.scale.setScalar(k);
}
window.monsterSculpts=window.monsterSculpts||{};
Object.assign(window.monsterSculpts,{
    // Vesper Crown
    1(h,r) {
        const {group,ball,tube,eye,glow,metal,animate}=h;
        const violet=0x7243b0,orchid=0xd79afd,plum=0x352356;
        for(const s of sides){
            const wing=group(.1*s,0,0);
            wing.scale.x=s;
            animate(t=>wing.rotation.y=s*(.16+.69*sin(t*3.5)));
            const count=r+1;
            for(let n=0;n<count;n++){
                const w=group(0,0,-n*.04,wing);
                w.rotation.z=-.91-n*(r===1?.5:1.37/(count-1));
                const len=2.05-.17*n, width=.56-.04*n;
                blade(h,w,0,0,0,len,width,.115,.32,plum);
                blade(h,w,0,.04,.055,len*.9,width*.84,.1,.29,n%2?violet:0x9264cc);
                tube([[0,0,.09],[0,len*.5,.24],[0,len*.9,.34]],.013,glow(orchid),w);
                if(!n || (n===2 && r>=3) || (r===5 && n===4)) {
                    const y=len*.65;
                    ball(0,y,.32,.235,.29,.066,metal(honey),w);
                    ball(0,y,.365,.2,.24,.066,ink,w);
                    eye(0,y,.43,.133,w);
                }
                for(const side of sides) ball(side*width*.38,len*.76,.29,.036,.074,.029,pearl,w);
            }
            tube([[s*.06,.32,0],[s*.21,.74,.04],[s*.48,.83,.1],[s*.58,.74,.09]],.025,pearl);
            ball(s*.58,.74,.09,.055,.07,.055,glow(honey));
        }
        for(let i=0;i<5;i++) ball(0,.16-i*.17,0,.21-.024*i,.24,.2-i*.017,i%2?plum:violet);
        ball(0,.21,.04,.24,.22,.23,plum);eye(0,.23,.24,.13);
        if(r>=3){
            h.ring(0,-.62,.08,.19,.025,metal(honey));
            ball(0,-.64,.08,.12,.16,.12,glow(pearl));
        }
    },
    // Kilnback
    2(h,r) {
        const {group,ball,tube,glow,metal,animate}=h;
        const brick=metal(0x983832),coal=metal(0x482433),brass=metal(0xeaa053);
        ball(0,0,0,.84,.76,1.04,coal);
        for(const s of sides) for(let i=-1;i<=1;i++){
            const leg=group(.55*s,-.02,i*.62);
            tube([[0,0,0],[s*.53,.18,.1],[s*.72,-.63,.05]],.122,coal,leg);
            ball(s*.55,.11,.07,.22,.27,.25,brick,leg);
            ball(s*.72,-.69,.13,.19,.13,.27,brass,leg);
            animate(t=>leg.rotation.x=.12*sin(t*3+i*2+s));
        }
        for(let j=1-r;j<r;j++){
            const plate=group(0,-.04,-.1);
            const angle=j*1.24/r;
            plate.rotation.z=angle;
            animate(t=>plate.rotation.z=angle*(1+.21*Math.max(0,sin(t*2-j*.48))));
            blade(h,plate,0,.43,0,.66+r*.077,.34,.49,-.38,brick);
            blade(h,plate,0,.53,.38,.55+r*.064,.076,.097,-.35,brass);
            ball(0,.82,.4,.045,.105,.052,glow(honey),plate);
        }
        ball(0,-.1,.93,.53,.49,.24,brass);
        ball(0,-.1,1,.47,.44,.25,ink);
        ball(0,-.1,1.1,.4,.37,.19,glow(0xff6123));
        for(let j=-2;j<=2;j++) tube([[.131*j,-.4,1.25],[.145*j,-.07,1.31],[.131*j,.2,1.23]],.032,coal);
        h.eye(0,.35,.98,.15);
        if(r>3) for(const s of sides){
            const stack=group(s*.49,.75,-.65);
            h.cone(0,0,0,.195,.135,1,coal,stack);hoop(h,stack,.46,.15,.035,brass);
            flame(h,stack,0,.48,0,r*.15);
        }
    },
    // Toll Diver
    3(h,r) {
        const {group,ball,metal,glow,animate,cone}=h;
        const brass=metal(0xe5a052),jade=metal(0x287a72);
        function bell(x,y,size) {
            const body=group(x,y,0);body.scale.setScalar(size);
            animate(t=>{body.position.y=y-.42*Math.max(0,sin(t*2+x))**6;body.rotation.z=.12*sin(t*2+x);});
            h.ring(0,.83,0,.19,.056,brass,body);
            ball(0,.31,0,.61,.48,.61,jade,body);
            cone(0,.01,0,.71,.604,.68,jade,body);
            cone(0,-.46,0,1,.7,.28,jade,body);
            hoop(h,body,-.58,.99,.062,brass);
            hoop(h,body,-.31,.713,.025,glow(teal));
            hoop(h,body,.42,.6,.042,brass);
            for(let i=0;i<r*3;i++){
                const trim=group(0,0,0,body); trim.rotation.y=tau*i/(r*3);
                ball(0,-.45,.866,.046,.069,.041,pearl,trim);
            }
            h.eye(0,.04,.65,.17,body);
            if(r>2) for(const s of sides) blade(h,body,s*.32,.23,.04,.88,.134,.16,-.22,brass,-s*.63);
            const tongue=group(0,-.54,0,body);
            cone(0,-.3,0,.042,.042,.72,brass,tongue);
            ball(0,-.68,0,.19,.23,.19,glow(honey),tongue);
            animate(t=>tongue.rotation.z=.54*cos(t*2+x));
        }
        bell(0,0,1);
        if(r>=4) for(const s of sides){
            h.tube([[0,1,0],[s*.87,1.46,0],[s*1.48,1.03,0]],.023,brass);
            bell(s*1.48,.6,.47);
            if(r===5) bell(s*1.8,-.46,.34);
        }
    },
    // Rushwick
    4(h,r) {
        const {group,ball,eye,tube,animate}=h;
        // A curled wax cub grows round lantern ears, springs up on longer
        // legs, then trades the candle on its back for a mantle of fire.
        const coat=[0xffb557,0x996275,0xba4922,0x39233a,0xefe0c6][r-1];
        const cream=[0xfff1c6,0xffd5bb,0xffd397,0xf8742c,0xffc461][r-1];
        const lift=[-.19,-.095,0,.15,.18][r-1],bulk=[1.12,.89,1,.96,1.24][r-1];
        const pup=group(0,0,0),legs=[],legLength=1+lift*1.65;
        const {surface}=h;
        const tuft=(...args)=>surface(blade(h,...args),'fur');
        const umber=[0x833521,0x49233a,0x471625,0x100d20,0x67446c][r-1];
        // Guard hairs follow the shoulders and turn outward under the cheeks.
        // Broad pigment bands survive the low resolution field bake.
        const streak=(across,along)=>.07*sin(24*across+2*sin(4*along))+.043*cos(37*across-3*along);
        const coatFur=(mesh,pattern,accent=cream,detail=false)=>
            surface(h.coat(mesh,umber,accent,pattern,detail),'fur');
        const saddle=(x,y,z)=>{
            const stripe=Math.abs(x)+.12*cos(6*z);
            const flecks=Math.max(0,cos(12*z+4*y))**4*Math.max(0,1-3*Math.abs(y-.25));
            return -.38*Math.exp(-6*stripe*stripe)*Math.max(0,y)+.57*Math.max(0,-y)+
                (r<3?.43:-.36)*flecks+streak(y+.14*z,z);
        };
        const bib=(x,y,z)=>-.51*Math.max(0,-y)-.12*cos(11*(y+.45*Math.abs(x)))+streak(x+.23*x*y,y);
        coatFur(ball(0,-.22,-.1,.52*bulk,.5,.89,coat,pup),saddle);
        coatFur(ball(0,-.22,.4,.41,.46,.47,cream,pup),bib,pearl,true);
        const head=group(0,.1+lift,.72,pup);
        head.scale.set([1.28,1,.96,.93,1.1][r-1],[1.18,1,1,.93,1.08][r-1],r<3?.81:r===4?1.27:1);
        if(r>=4){
            const mane=r===4?0xa92d1e:0x63416c;
            coatFur(ball(0,-.03,.38,.71,.62,.46,mane,pup),
                (x,y,z)=>-.21+.12*cos(12*Math.atan2(y,x)+3*z)+streak(x+.18*y,z),cream,true);
            for(const s of sides){
                tuft(pup,.26*s,-.28,.48,r===4?.97:1.15,.315,.16,-.55,mane,-s*.82);
                tuft(pup,.31*s,-.37,.57,.87,.241,.12,-.29,cream,-s*1.3);
                tuft(pup,.27*s,-.1,.64,.7,.213,.12,-.21,cream,-s*2.35);
            }
        }
        coatFur(ball(0,.02,0,.52,.45,.47,coat,head),(x,y,z)=>{
            const a=Math.abs(x),front=Math.max(0,z);
            const mask=Math.exp(-13*(a-.52)**2-21*(y-.14)**2);
            const blaze=Math.exp(-75*(a+.045*sin(10*y))**2);
            const cheek=Math.exp(-56*(y+.23-.18*a)**2)*Math.min(1,2*a);
            return front*(.74*blaze-.87*mask+.8*cheek)+streak(a-.34*y,y)-.14*(1-z);
        });
        coatFur(ball(0,-.13,.38,.335,.215,.31,cream,head),(x,y,z)=>{
            const roots=Math.max(0,sin(23*Math.abs(x)+3*y)*cos(21*y))**4;
            return -.64*roots*Math.max(0,z)-.47*Math.max(0,-y)+.16*y;
        },pearl,true);
        // A sniff comes in pairs. The nose leads, the vibrissae fan and
        // the muzzle follows. Pups sample scents faster than adults.
        const sniff=t=>{
            const u=(2.35-.16*r)*t+.21*r;
            return Math.max(0,sin(u))**30+.74*Math.max(0,sin(u-.49))**30;
        };
        const nose=surface(ball(0,-.05,.65,.107,.083,.08,ink,head),'hide');
        nose.name='Scent pad';
        const jaw=group(0,-.225,.36,head);
        jaw.name='Wax jaw';
        ball(0,-.036,.124,.188,.059,.171,0x441727,jaw);
        coatFur(ball(0,-.075,.121,.189,.068,.174,cream,jaw),bib,pearl,true);
        ball(0,-.012,.208,.096,.025,.061,0xde746a,jaw);
        for(const s of sides){
            const lens=eye(s*.253,.098,.412,[.125,.121,.113,.104,.111][r-1],head);
            lens.name='Wax eye';
            const brow=group(s*.13,.218,.411,head);
            brow.name='Wax brow';
            tuft(brow,0,0,0,.245,r>=4?.048:.032,.031,-.098,r>=4?ink:umber,-s*1.49);
            const pad=group(s*.145,-.144,.568,head);
            pad.name='Whisker pad';
            coatFur(ball(0,0,0,.137,.104,.093,cream,pad),
                (x,y,z)=>-.22+.23*y+.18*sin(12*x)*cos(19*y),pearl,true);
            for(let n=0;n<2;n++){
                const y=(n-.5)*.065;
                tube([[s*.045,y,.075],[s*.31,y+.012,.055],[s*.595,y*2.1+.022,-.017]],.008,pearl,pad);
                if(!h.field)ball(s*.045,y,.075,.019,.014,.014,umber,pad);
            }
            const ear=group(s*.28,.22,0,head);
            ear.name='Wax ear';
            if(r<=2){
                const size=r===1?.18:.38;
                coatFur(ball(s*size*.53,.12,0,size,size,.128,coat,ear),bib,cream,true);
                surface(ball(s*size*.53,.12,.062,size*.77,size*.77,.097,r===1?0xff7c54:0xecac9d,ear),'membrane');
            }else{
                const length=r===3?.79:r===4?.56:.93,angle=r===4?.84:.35;
                tuft(ear,0,0,0,length,.186,.134,-.22,coat,-s*angle);
                surface(blade(h,ear,0,.01,.055,length*.74,.12,.117,-.14,r===5?0x694289:0xff8758,-s*angle),'membrane');
            }
            animate((t,a,p,m)=>{
                const lock=a==='cast'?p:a==='release'?1-p:0,leap=a==='dive'||a==='evade'?sin(PI*p):0;
                const wince=a==='hit'?sin(PI*p):a==='knockout'?p:0;
                const sample=a==='idle'?sniff(t):0;
                const perk=Math.max(0,sin(2.1*t+.65*s+.11*r))**19*(1-lock);
                // Ear nearest a new sound pricks first. Both flatten for a leap.
                ear.rotation.x=.31*perk-.89*lock-.55*leap-.26*(m?.forward||0)-.7*wince;
                ear.rotation.y=-s*(.24*perk+.24*sample)+.35*(m?.turn||0);
                ear.rotation.z=s*(.22*perk-.073*sin(3*t)-.53*wince-.13*lock);
                lens.rotation.y=s*(.13-.19*lock)+.16*(m?.turn||0);
                lens.rotation.x=-.09*sample+.12*lock;
                brow.position.y=.227+.021*sample+.019*perk-.041*lock-.035*wince;
                brow.rotation.z=s*((r-3)*.115+.28*lock-.31*wince-.11*sample);
                pad.rotation.y=s*(-.28*sample+.19*wince+.55*leap-.15*lock);
                pad.rotation.z=s*(.037*sin(5*t+s)+.23*sample-.34*wince+.16*lock);
                pad.position.y=-.144+.014*sample+.026*lock;
            });
            for(let i=0;i<2;i++){
                const upper=group(),shin=group(),paw=group();
                upper.name=i?'Haunch':'Shoulder';
                shin.name=i?'Hock':'Wrist';
                paw.name=i?'Hind paw':'Forepaw';
                coatFur(ball(0,-.49,0,(i?.182:.143)*bulk,.74,.154*bulk,coat,upper),
                    (x,y,z)=>-.36+.24*y+.34*Math.cos(7*y+.45*x)+streak(x,y),cream,true);
                coatFur(ball(0,-.5,0,.111*bulk,.71,.112*bulk,coat,shin),bib,cream,true);
                coatFur(ball(0,0,.053*bulk,.15*bulk,.112*legLength,.2*bulk,cream,paw),
                    (x,y,z)=>-.43*Math.max(0,-y)-.42*Math.max(0,-cos(10*x))**4*Math.max(0,z),pearl,true);
                legs.push({s,i,upper,shin,paw});
            }
        }
        const tail=group(0,-.21,-.77,pup);
        if(r===1){
            coatFur(ball(0,.17,-.23,.28,.28,.26,cream,tail),bib,pearl,true);
        }else{
            surface(tube([[0,0,0],[.23,.23,-.53],[0,.94,-.86],[-.51,1.06,-.71]],r===2?.042:.09,r===2?cream:coat,tail),r===2?'hide':'fur');
            if(r===2)ball(-.51,1.05,-.71,.17,.19,.17,h.glow(honey),tail);
            else flame(h,tail,-.51,1.02,-.71,.75);
        }
        // Paw contacts live in ground space. Rotate the shoulders with the
        // torso, then bend each elbow or hock toward the opposing pair.
        const down=new h.THREE.Vector3(0,-1,0),axis=new h.THREE.Vector3();
        function span(part,start,end){
            part.position.copy(start);
            axis.subVectors(end,start);
            part.scale.y=axis.length();
            part.quaternion.setFromUnitVectors(down,axis.normalize());
        }
        const hip=new h.THREE.Vector3(),knee=new h.THREE.Vector3();
        const stride=[.61,.74,.94,1.14,.98][r-1];
        const heave=[.093,.047,.06,.095,.044][r-1];
        animate((t,a,p,m={})=>{
            const travel=a==='locomotion';
            const forward=travel?(m.forward||0):0,side=travel?(m.side||0):0,turn=travel?(m.turn||0):0;
            const run=Math.min(1,Math.hypot(forward,side,turn));
            const bound=(r===1||r===4)?Math.max(0,forward)*(1-Math.abs(side)):0;
            const q=tau*p;
            const release=a==='release'?sin(PI*p):0;
            const lock=a==='cast'?p:a==='release'?1-p:a==='dive'?Math.max(0,1-p*5):0, leap=a==='dive'||a==='evade'?sin(PI*p):0;
            const hit=a==='hit'?sin(PI*p):a==='knockout'?p:0;
            const sidestep=a==='evade'||m.word==='sidestep';
            const howl=m.word==='choir'?lock:0, spit=m.word==='ember'?lock:0;
            const stamp=m.word==='ring'?lock:0;
            const load=lock-howl-spit-stamp;
            const flare=m.word==='ember'?release:0;
            const call=m.word==='choir'?release:0;
            const slam=m.word==='ring'?release:0;
            const sway=.036*run*sin(q);
            pup.position.set(sway+.064*side-.08*(sidestep?load:0),
                heave*run*((1-bound)*cos(2*q)+bound*sin(q)+(r===1?.84:0))-.123*legLength*load+
                .063*howl-.096*stamp+.079*slam+.029*leap+.016*sin(3*t)*(1-run),
                -.094*load+.071*leap-.068*hit+.053*forward+.128*flare);
            pup.rotation.set(.097*forward+.101*bound*cos(q)+.055*load-.2*howl+.08*stamp-.17*leap-.2*hit,
                .13*turn+.08*side+.065*run*sin(q),
                -.124*side-.111*turn-1.4*sway+(sidestep?.18*load-.32*leap:0),'YXZ');
            tail.rotation.y=.49*sin(t*3)*(1-run)+.35*run*cos(q-.35)+.62*turn+.51*side-.52*spit;
            tail.rotation.x=.48*load-.52*leap-.37*howl+.94*slam-.49*stamp+.16*run*sin(2*q-.6);
            const sample=a==='idle'?sniff(t):0;
            const pant=travel?.12*(1+cos(2*q)):.03*(1+sin(3*t));
            nose.position.y=-.05+.02*sample+.014*lock;
            nose.position.z=.65+.023*sample;
            nose.scale.x=.107+.012*sample+.013*lock;
            jaw.rotation.x=pant+.23*lock+.49*leap+.29*hit+.48*howl+.33*spit+.46*flare+.34*call;
            head.rotation.z=.055*sin(t*3)+.24*hit+.12*sample+.08*side+.061*turn;
            head.rotation.y=.37*turn-.15*side+.13*sin(t*2)*(1-lock-run)-.33*spit;
            head.rotation.x=-.15*lock+.045*sin(t*5)+.12*sample-.22*hit-.47*howl-.24*call+.23*flare+.21*stamp-.051*forward;
            for(let k=0;k<legs.length;k++){
                const {s,i,upper,shin,paw}=legs[k];
                const x=s*.33,z=.47-1.07*i;
                hip.set(x,-.31,z).applyQuaternion(pup.quaternion).add(pup.position);
                // Diagonal trot, paired bounds for pup and sprinter, and
                // an offset four-beat gait for the heavy keeper. During a
                // pivot each paw follows its own arc around the body.
                const offset=i*(r===5?.68:.5)+(s>0?.5-.416*bound:0);
                const beat=(p+offset)%1,stance=.55-.16*bound;
                const liftPhase=Math.max(0,(beat-stance)/(1-stance));
                const swing=sin(PI*liftPhase)**2*run;
                const reach=stance*.5-beat+liftPhase-sin(tau*liftPhase)/tau;
                const arc=turn*reach*PI*.5;
                const spread=(i?-1:1)*leap;
                const height=legLength*(swing*.145+leap*(i?.175:.09));
                paw.position.set(x*cos(arc)+z*sin(arc)+side*reach*stride*.79+s*(.048*load+.09*stamp)+
                    (sidestep?spread*.26:0),-.31-.5*legLength+height,
                    z*cos(arc)-x*sin(arc)+forward*reach*stride+spread*(sidestep?.084:.331));
                paw.rotation.set(.32*swing*forward+.34*leap*(i?1:-1),arc+.21*side,.14*side*swing,'YXZ');
                knee.lerpVectors(hip,paw.position,.54);
                knee.z+=(i?1:-1)*(.093+.082*load+.106*swing+.064*stamp)*legLength;
                knee.x+=s*(.028+.05*swing);
                span(upper,hip,knee);
                span(shin,knee,paw.position);
            }
        });
        const wax=group(0,.25,-.37,pup);
        if(r===4){
            // A runner streams its fire back along the spine.
            for(const s of sides){
                blade(h,pup,s*.27,.12,.23,1.02,.27,.11,-1.19,h.glow(0xfd5a16),-.32*s);
                blade(h,pup,s*.27,.18,.26,.82,.13,.07,-.84,h.glow(honey),-.32*s);
            }
            return;
        }
        if(r===5){
            const crown=group(0,.22,-.055,pup);
            const nimbus=h.ring(0,.26,0,.92,.051,h.glow(honey),crown);
            nimbus.rotation.x=-.23;
            for(const s of sides){
                surface(blade(h,crown,.35*s,.19,0,1.1,.16,.09,-.41,h.metal(honey),-s*.65),'metal');
                blade(h,crown,.39*s,.13,0,.88,.15,.083,-.26,h.glow(honey),-s*1.01);
            }
            flame(h,head,0,.37,.14,1.09);
            animate(t=>{crown.rotation.y=.13*sin(t);crown.position.y=.22+.04*sin(2*t)});
            return;
        }
        const height=[.125,.49,.63][r-1];
        h.cone(0,height/2,0,.217,.185,height,pearl,wax);
        for(let i=0;i<6;i++)ball(.18*cos(i*1.047),height-.065, .18*sin(i*1.047),.05,.1+.06*sin(i*3.41),.05,cream,wax);
        flame(h,wax,0,height,0,.56+.15*r);
    },
    // Threadling to Weaver of Bridges. Twin principal eyes, banded legs
    // and silken edges carry through the five silhouettes.
    5(h,r) {
        const {THREE:T,field,group,animate,coat,surface}=h;
        const [shell,dark,accent,down,iris]=[
            [0x226b71,0x15192e,0x69f5ba,0xffefcf,0x6fffd6],
            [0xc54b20,0x311631,0xff9d36,0xffe2a1,0x97eaff],
            [0x683067,0x251937,0xef94fe,0xffe3d6,0xffd47d],
            [0x184e9b,0x150e37,0x5eeaff,0xceffff,0xffb859],
            [0x933333,0x221637,0xffcf45,0xfff5c6,0x95ffd9]
        ][r-1];
        const young=r===1,spinner=r===2,mother=r===3,matron=r===4,regal=r===5;
        const wet=color=>({kind:'wet',color});
        const small=new T.SphereGeometry(1,field?6:14,field?4:8);
        function bead(x,y,z,a,b,c,paint,parent){
            const mesh=h.ball(x,y,z,a,b,c,paint,parent);
            mesh.geometry=small;
            return mesh;
        }
        const band=(v,width)=>Math.exp(-v*v/(width*width));
        const fuzz=(x,y,z)=>.08*sin(29*y+9*z)*sin(37*x-11*z);
        const velvet=(mesh,pattern,detail=true)=>surface(coat(mesh,dark,down,pattern,detail),'fur');
        const body=group(),head=group(0,0,young?.107:spinner?.081:.17,body),back=group(0,.18,-.49,body);
        body.name='Carapace';head.name='Spider mask';back.name='Abdomen';
        const hips=[.77,.72,.84,.8,.82][r-1],bulk=[1,.8,1.16,.96,1.13][r-1];
        const mask=[1.04,.88,.98,.91,.97][r-1],eyeR=[.21,.18,.19,.184,.193][r-1];
        const chin=[.436,.472,.423,.515,.484][r-1];
        const saddle=[.154,.102,.17,.208,.187][r-1];
        head.scale.set(mask,1,1);
        velvet(h.ball(0,0,-.04,.57,.39,.56,shell,body),
            (x,y,z)=>-.39+.79*band(y+.08*sin(4*z),.14)+.21*band(y+.54-.14*z,.16)+fuzz(x,y,z),false);
        velvet(h.ball(0,0,0,.62,.43,.448,shell,head),(x,y,z)=>{
            const side=Math.abs(x);
            const forelock=band(y-.73+.43*side,.13),stripe=band(y+.35-.27*side,.2);
            const patch=band(side-.41,.4)*band(y-.21,.54);
            return z*(.86*forelock+.98*stripe-.92*patch)-.34*Math.max(0,-y)+fuzz(x,y,z);
        },false);

        // Broad chevrons, twin spots and an upright display fan carry the
        // pattern around the animal, including the view from above.
        const [w,b,l]=[[.548,.456,.612],[.44,.37,.776],[.747,.56,.604],
            [.83,.564,.474],[.95,.62,.494]][r-1];
        const abdomen=h.ball(0,0,0,w,b,l,shell,back);
        abdomen.name='Saddle';
        surface(coat(abdomen,dark,accent,(x,y,z)=>{
            const a=Math.abs(x),v=y-.48*z,u=z+.53*y;
            const spots=band(a-.49,.13)*band(Math.abs(u)-.33,.22);
            const chevron=cos(11*(u-.63*a)),rays=cos(10*Math.atan2(x,v));
            const paint=young?.9*band(a-.25-.13*cos(6*u),.145)-.4:
                spinner?chevron:mother?spots*1.7-.42*chevron:rays*.76+.3*chevron;
            return v<0?-.44+.61*band(v+.36,.14):paint+fuzz(x,y,z);
        }),'shell');
        for(const s of sides){
            // Sit markings on the curve of the shell. A dark crescent
            // separates the bright central scale from the pale outer edge.
            const mantle=group(0,0,0,back);
            mantle.scale.set(w,b,l);
            const at=(x,y,radius,paint,layer=0)=>{
                const z=Math.sqrt(1-x*x-y*y);
                const mark=bead(s*x,y,-z,radius,radius*(spinner?1.45:.86),.062,paint,mantle);
                mark.position.multiplyScalar(1+layer*.035);
                mark.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(s*x,y,-z));
            };
            if(matron||regal){
                at(.55,.42,.31,dark);at(.55,.42,.225,accent,1);at(.55,.42,.138,iris,2);
            }else{
                at(.38,.39,.145,down);at(.65,-.05,.102,accent);
            }
            if(matron||regal){
                // The flared tips of the abdominal shield display a pair
                // of peacock spots, rimmed in lace on the blue form.
                const fan=group(s*(matron?.713:.74),matron?.26:.238,.047,back);
                fan.rotation.z=s*(matron?-.47:.25);
                const width=matron?.413:.328;
                const spot=h.ball(0,0,0,width,.352,.139,shell,fan);
                surface(coat(spot,dark,accent,(x,y,z)=>
                    .28+.66*cos(12*Math.atan2(y,x))-.95*band(z-.78,.12),true),'shell');
                bead(0,.022,.124,.19,.212,.046,dark,fan);
                bead(0,.041,.15,.133,.153,.03,accent,fan);
                bead(0,.029,.179,.094,.103,.026,matron?iris:dark,fan);
                bead(-.031*s,.092,.195,.034,.041,.017,down,fan);
                const lace=[],edge=[];
                for(let i=0;i<=8;i++){
                    const a=i*PI/9,rim=.9+.05*cos(9*a);
                    lace.push([width*rim*cos(a),.352*rim*sin(a),.139*Math.sqrt(1-rim*rim)]);
                    edge.push([.97*s*sin(a),.97*cos(a),-.245]);
                }
                h.tube(lace,.017,matron?down:accent,fan);
                h.tube(edge,.025,down,mantle);
            }
        }

        if(mother){
            // The clutch sits against the underside, wound with silk.
            const egg=group(0,-.273,.106,body);
            egg.name='Silk clutch';
            velvet(h.ball(0,0,0,.466,.373,.491,down,egg),
                (x,y,z)=>-.13-.29*band(Math.abs(x)+.61*y-.56,.093)+fuzz(y,z,x),false);
            for(const s of sides){
                const silk=[];
                for(let i=-4;i<=4;i++){
                    const a=i*.32,t=-.46-.6*a;
                    silk.push([s*.466*sin(a),.373*cos(a)*sin(t),.491*cos(a)*cos(t)]);
                }
                h.tube(silk,.017,pearl,egg);
            }
        }
        const eyes=[],palps=[],legs=[];
        for(const s of sides){
            // A jumping spider scans behind a fixed glossy cornea. Keep
            // the reflected lamp still while the dark aperture moves.
            const socket=group(s*(eyeR+.023),.195,.376,head);
            socket.userData.preserveEye=true;
            socket.scale.setScalar(eyeR);
            h.ball(0,0,-.07,1.117,1.125,.87,dark,socket);
            const gaze=group(0,0,0,socket);
            gaze.name='Gaze';gaze.userData.faceJoint=true;
            coat(h.ball(0,0,0,1,1,1,wet(iris),gaze),0x090e23,0xffffdc,(x,y,z)=>{
                const rim=.64*band(z-.57,.171);
                return -.34-.72*y+rim+.16*cos(23*Math.atan2(y,x));
            });
            const pupil=h.ball(0,0,1.036,1,1,1,wet(0x08091c),gaze);
            pupil.name='Pupil';pupil.userData.faceJoint=true;
            const dome=pupil.geometry=new T.SphereGeometry(1.036,field?12:32,field?5:12,0,tau,0,.848);
            dome.rotateX(PI/2);dome.translate(0,0,-1.036);
            bead(-.33,.37,.964,.19,.18,.06,h.glow(0xfffee7),socket);
            bead(.31,-.45,.918,.074,.065,.037,h.glow(0xbbfbff),socket);
            bead(.267,-.621,.832,.159,.054,.032,h.glow(iris),socket).rotation.z=.383;
            eyes.push({s,gaze,pupil});
            for(const [x,y,z,a] of [[.5,.162,.23,.1],[.545,.198,.066,.066],[.453,.252,-.09,.057]]){
                bead(x*s,y,z,a*1.12,a*1.11,a*1.04,wet(0x0c0b21),head);
                bead(x*s-.021,y+.028,z+a*.92,a*.265,a*.25,a*.13,iris,head);
            }
            // A pale velvet brow and brush frame each pair of bright palps.
            const brow=h.tube([[s*.026,.348,.281],[s*.197,.408,.164],[s*.416,.302,.151],
                [s*.584,.175,.064]],young?.034:.047,accent,head);
            surface(brow,'fur');
            const tuft=h.tube([[s*.288,-.062,.38],[s*.457,-.034,.279],[s*.611,.021,.104]],
                .036,down,head);
            surface(tuft,'fur');
            const jaw=group(s*.113,-.12,.373,head);
            jaw.name='Fang';
            const cheek=h.ball(0,-.083,0,.107,.189,.128,h.metal(spinner?teal:matron?iris:accent),jaw);
            surface(coat(cheek,dark,down,(x,y,z)=>
                -.54*band(y+.61,.28)+.72*band(x+.24*y,.21)-.2*s*x,true),'shell');
            h.tube([[s*.016,-.135,.04],[s*.024,-.261,.072],[-s*.058,-.322,.053]],.026,pearl,jaw);
            const palp=group(s*.337,-.1,.255,head);
            palp.name='Palp';
            velvet(h.ball(0,-.114,.14,.123,.171,.144,down,palp),
                (x,y,z)=>-.21-.68*band(y+.53,.19)+fuzz(x,y,z));
            bead(0,-.171,.239,.089,.09,.079,accent,palp);
            palps.push({s,jaw,palp});
        }
        // Eight raised knees and eight toes. Bind one joint per segment so
        // the field can draw the whole animal in a single skinned mesh.
        const V=T.Vector3,up=new V(0,1,0);
        const widths=[1,1.12,1.03,1.09,1.06][r-1];
        const spread=[[.83,1.46,1.65,1.047],[1.21,1.64,1.5,.84],[.97,1.47,1.62,1.15],
            [1.356,1.56,1.297,.87],[.828,1.679,1.47,1.08]][r-1];
        const crest=[[1.19,1.27,1.04,.96],[.97,.89,1.27,1.44],[1.05,1.28,1.42,1.21],
            [1.55,1.13,.95,1.27],[1.39,1.54,1.29,1.14]][r-1];
        for(const s of sides)for(let i=0;i<4;i++){
            const front=i===0,thick=bulk*(front?(regal?1.49:1.25):1);
            const root=new V(s*[.31,.402,.42,.313][i],-.08,.342-i*.225);
            const toe=new V(s*widths*spread[i],0,[1.48,.525,-.292,-.953][i]);
            const ankle=new V(toe.x*.893,.303,toe.z*.86);
            const knee=new V(s*widths*[matron?1.295:.943,1.266,1.44,1.062][i],
                crest[i],[.781,.245,-.142,-.593][i]);
            // Save the resting lengths and knee direction once.
            const hip=root.clone();hip.y+=hips;
            const a=hip.distanceTo(knee),b=knee.distanceTo(ankle);
            const line=ankle.clone().sub(hip).normalize();
            const bend=knee.clone().sub(hip);
            bend.addScaledVector(line,-bend.dot(line)).normalize();
            const femur=group(),shin=group(),foot=group();
            femur.name='Femur';shin.name='Shin';foot.name='Toe';
            const hair=.105*thick;
            velvet(h.ball(0,.5,0,hair,.601,hair,shell,femur),
                (x,y,z)=>-.43+.86*band(y-.41-.08*x,.159)+.64*band(y+.21+.1*x,.11)+fuzz(x,y,z));
            const pad=front||matron;
            velvet(h.ball(0,.49,0,hair*.797,.595,hair*.821,pad?shell:dark,shin),
                (x,y,z)=>-.54+1.46*band(y+.215-.08*x,.182)+.93*band(y-.36,.135)+fuzz(x,y,z),!front);
            bead(0,0,0,hair*1.13,hair*1.12,hair*1.18,pad?accent:shell,shin);
            if(front&&(spinner||regal)){
                const cuff=h.ball(0,.186,0,hair*1.32,.339,hair*1.24,accent,shin);
                surface(coat(cuff,dark,down,(x,y,z)=>
                    -.98*band(y-.35+.19*x,.237)+.65*band(y+.27,.174)+fuzz(x,y,z)),'shell');
            }
            bead(0,0,0,hair*.715,hair*1.52,hair*.715,pad?down:shell,foot);
            surface(h.cone(0,.424,0,hair*.685,hair*.2,.848,dark,foot),'shell');
            bead(0,.885,0,hair*.31,.117,hair*.367,dark,foot);
            let guide;
            if(front){
                guide=group();guide.name='Silk guide';
                h.cone(0,.5,0,.019,.012,1,h.glow(0xaaffeb),guide);
            }
            legs.push({s,i,root,toe,bend,a,b,femur,shin,foot,guide});
        }

        const hip=new V(),knee=new V(),ankle=new V(),toe=new V(),axis=new V(),bend=new V();
        function span(part,start,end){
            part.position.copy(start);
            axis.subVectors(end,start);
            part.scale.y=axis.length();
            part.quaternion.setFromUnitVectors(up,axis.normalize());
        }
        const smooth=T.MathUtils.smoothstep;
        const gait=[.5,.39,.22,.31,.43][r-1],stride=[.68,.8,.54,.71,.62][r-1];
        const stance=[.59,.54,.71,.57,.68][r-1];
        const bounce=[.049,.058,.017,.036,.026][r-1];
        animate((t,action,p,m={})=>{
            const travel=action==='locomotion';
            const f=travel?m.forward||0:0,x=travel?m.side||0:0,turn=travel?m.turn||0:0;
            const run=Math.min(1,Math.hypot(f,x,turn)),cycle=tau*p;
            const hit=action==='hit'?sin(PI*p):action==='knockout'?p:0;
            const release=action==='release'||(action==='dive'&&m.word==='reel');
            const cast=action==='cast'?smooth(p,0,.8):release?1-smooth(p,0,.3):0;
            const draw=action==='cast'?sin(PI*cast):0;
            const snap=action==='release'?sin(PI*smooth(p,0,.7)):action==='dive'?sin(PI*p):0;
            const reel=m.word==='reel'?cast:0,nest=m.word==='brood'?cast:0;
            const mend=m.word==='mend'?cast:0,arch=m.word==='bridge'?cast:0;
            const focus=Math.max(m.focus||0,cast),scan=t*(young?2.74:regal?1.49:1.88);
            const glance=Math.tanh(5*sin(scan+.65*sin(2*scan)));
            const sway=run*sin(cycle),wave=run*sin(cycle*2),pulse=1+sin(t*3.8);
            body.position.set(.044*sway+.055*x,hips+.014*pulse+bounce*wave-.087*cast-.17*hit,
                -.115*cast+.20*snap-.11*hit);
            body.rotation.set(.048*f+.028*wave+.063*nest-.087*snap,.118*turn,.08*x+.17*hit+(regal?.069:.036)*sway,'YXZ');
            back.position.y=saddle+.025*pulse+.146*cast+.196*nest;
            back.rotation.set(-.18+.12*f-.31*cast+.28*reel,.19*turn+(matron?.24:.07)*sway,
                .07*sin(t*1.6)+(matron?.24:.085)*x+.21*mend*sin(p*tau));
            head.rotation.set(-.04+.038*sin(scan)-.083*cast+.148*snap,
                .144*glance*(1-focus)+.22*turn-.109*x+.14*focus*(m.lookX||0),.079*sin(scan)+.14*hit-.174*reel);
            head.position.y=chin+.018*sin(scan)+.061*cast;
            for(const {s,gaze,pupil} of eyes){
                gaze.rotation.set(-.1*cos(scan*1.23)*(1-focus)-.23*focus*(m.lookY||0)+.16*hit,
                    .195*glance*(1-focus)+.227*focus*(m.lookX||0)+.23*turn-.08*x-.063*s*focus,0);
                const k=1+.029*sin(scan*1.2)-.17*cast+.046*focus-.1*hit;
                pupil.scale.set(k,k,k*k);
            }
            for(const {s,palp,jaw} of palps){
                const groom=.115*sin(8*t+s)*(1-focus);
                palp.rotation.set(groom+.215*cast-.34*snap+.26*mend*sin(p*tau+s),
                    -.24*s*nest,s*(.17+.52*cast-.61*reel+.17*wave));
                jaw.rotation.set(-.09+.22*cast-.32*snap,0,s*(.06+.34*cast+.15*hit));
            }
            // Solve the two links above each ankle against its own foot
            // contact. Opposite tetrapods alternate, rippling into a slow
            // wave as the brooding forms settle into a longer stance.
            for(const leg of legs){
                const {i,s,root,femur,shin,foot,guide}=leg;
                const step=(p+i*gait+(s>0?.5:0))%1;
                const phase=Math.max(0,(step-stance)/(1-stance));
                const lift=run*sin(PI*phase)**2;
                const offset=stance*.5-step+phase-sin(tau*phase)/tau;
                const arc=turn*offset*1.16,c=cos(arc),d=sin(arc);
                toe.set(leg.toe.x*c+leg.toe.z*d+x*stride*offset,.148*lift,
                    leg.toe.z*c-leg.toe.x*d+f*stride*offset);
                if(guide){
                    // Gather the thread under the chin, then pull it taut.
                    toe.x+=s*(.225*cast-.217*draw+.25*arch-.44*nest-.52*reel+.235*mend*sin(p*tau+s));
                    toe.y+=.46*cast+.113*draw+.42*arch-.16*nest+.13*reel;
                    toe.z+=.246*snap-.146*cast+.19*reel;
                }
                ankle.set(toe.x*.893,toe.y+.303,toe.z*.86);
                hip.copy(root).applyQuaternion(body.quaternion).add(body.position);
                axis.subVectors(ankle,hip);
                const distance=axis.length();
                axis.divideScalar(distance);
                bend.copy(leg.bend).addScaledVector(axis,-axis.dot(leg.bend)).normalize();
                const along=(leg.a*leg.a-leg.b*leg.b+distance*distance)/(2*distance);
                knee.copy(hip).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(.001,leg.a*leg.a-along*along)));
                span(femur,hip,knee);span(shin,knee,ankle);span(foot,ankle,toe);
                if(guide){
                    // Both ends follow the actual wrist and moving fang tip.
                    const jaw=palps[s<0?0:1].jaw;
                    hip.set(-s*.058,-.322,.053).applyQuaternion(jaw.quaternion).add(jaw.position);
                    hip.multiply(head.scale).applyQuaternion(head.quaternion).add(head.position);
                    hip.applyQuaternion(body.quaternion).add(body.position);
                    span(guide,hip,ankle);
                    guide.scale.x=guide.scale.z=.001+cast-.36*mend;
                }
            }
        });
    },
    // Reed Choir. Rest, expression and action transforms are absolute so a
    // scrubbed pose is independent of the preceding animation.
    6(h,r) {
        const {THREE:T,group,tube,animate,field}=h;
        const skin=[0,0x7959b6,0x219d9a,0x89bf37,0xb75035,0x15675f][r];
        const shade=[0,0x3a307f,0x075469,0x236642,0x672037,0x112f49][r];
        const stripe=[0,0xe8a4ff,0x98fbd3,0xdcf779,0xffb046,0x60f1c1][r];
        const iris=[0,0x66fbe9,0x9afcf6,0xffbf4c,0x7be8be,0xfcdc83][r];
        const wet=color=>({kind:'wet',color});
        const larva=r<=2,horned=r===4,royal=r===5;
        const width=larva?.62:horned?1.04:.84, pad=larva?.98:1.38;
        const clamp=x=>Math.min(1,Math.max(0,x));
        const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
        // Reserve the dense grids for curved silhouettes. The catchlights,
        // freckles and toe pads can share much smaller meshes on the same rig.
        const spheres=new Map();
        function ball(x,y,z,a,b,c,paint,parent){
            const mesh=h.ball(x,y,z,a,b,c,paint,parent);
            if(paint.color===skin)mesh.userData.frogSkin=true;
            const size=Math.max(a,b,c);
            const n=field?(size<.11?7:size<.2?9:size<.32?12:size<.6?14:16):
                (size<.054?10:size<.12?16:size<.2?22:size<.32?30:40);
            if(!spheres.has(n))spheres.set(n,new T.SphereGeometry(1,n,Math.round(n*.65)));
            mesh.geometry=spheres.get(n);
            return mesh;
        }
        // Sphere UVs duplicate the meridian and poles. Match their normals
        // after sculpting so no lighting seam follows the frog as it turns.
        function smoothShell(geo){
            geo.computeVertexNormals();
            const {widthSegments:w,heightSegments:h}=geo.parameters;
            const n=geo.attributes.normal,v=new T.Vector3(),sum=new T.Vector3();
            for(let j=0;j<=h;j++){
                const start=j*(w+1),step=j===0||j===h?1:w;
                sum.set(0,0,0);
                for(let i=start;i<=start+w;i+=step)sum.add(v.fromBufferAttribute(n,i));
                sum.normalize();
                for(let i=start;i<=start+w;i+=step)n.setXYZ(i,sum.x,sum.y,sum.z);
            }
        }
        // A marbled dorsal stripe, speckled flanks and warm belly. Tint the
        // inspection mesh once in object space. No texture reads or per-frame noise.
        function coat(mesh,seed){
            mesh.userData.frogSkin=true;
            const head=seed===0,back=seed===1;
            const n=field?(head?20:14):(head?84:back?72:52);
            const geo=mesh.geometry=new T.SphereGeometry(1,n,Math.round(n*.64));
            const pos=geo.attributes.position, paint=new Float32Array(pos.count*3);
            const lo=new T.Color(shade).convertSRGBToLinear(),hi=new T.Color(stripe).convertSRGBToLinear();
            const base=mesh.material.color, c=new T.Color();
            for(let i=0;i<pos.count;i++){
                const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
                const side=Math.abs(x);
                if(head){
                    // Broad cheeks, a shallow saddle between the orbits and
                    // paired ridges running forward into the nostrils.
                    const crest=Math.exp(-70*(side-.51+.32*z)**2)*smooth(y*5)*clamp(z+.45);
                    pos.setXYZ(i,x*(1-.13*y+.026*z),y*(1-.095*z*z+.045*side)+.062*crest,
                        z*(1+.065*side*side)+.022*crest);
                }else if(back){
                    const fold=Math.exp(-140*(side-.58-.065*z)**2)*smooth(y*4);
                    pos.setXYZ(i,x*(1+.09*z),y+.068*fold,z);
                }else{
                    const muscle=1+.14*y-.06*z;
                    pos.setXYZ(i,x*muscle,y,z*muscle);
                }
                const grain=sin(16*x+3*y+seed)*sin(15*y+2*z)*cos(14*z+2*x);
                const cloud=sin(8*x-2*z+seed)*cos(6*y+5*z+sin(8*x));
                const ridge=Math.abs(x+.028*sin(z*13+seed))-.055;
                const path=smooth(-ridge*13+.45)*smooth(y*3);
                c.copy(base).lerp(lo,.18+.38*smooth((-cloud-.19)*2.4)+.2*clamp(-y));
                c.lerp(hi,.49*path+.35*smooth((grain-.47)*3.2)+.14*clamp(y));
                c.toArray(paint,3*i);
            }
            smoothShell(geo);
            geo.setAttribute('color',new T.BufferAttribute(paint,3));
            mesh.material=mesh.material.clone();
            mesh.material.color.setHex(0xffffff);
            mesh.material.vertexColors=true;
            delete mesh.material.userData.studioPaint;
            return mesh;
        }
        // A cupped leaf with a natural cleft and raised midribs.
        const lily=group(0,-.93,0);
        ball(0,-.054,0,pad*.97,.091,pad*.79,0x1d604d,lily);
        const disc=ball(0,0,0,1,1,1,0x709e42,lily);
        const shell=disc.geometry=new T.SphereGeometry(1,field?28:84,field?8:18);
        const pos=shell.attributes.position;
        for(let i=0;i<pos.count;i++){
            const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.atan2(z,x);
            const edge=1-y*y,cut=Math.exp(-190*(a-.82)**2);
            const k=pad*(1+edge*(.036*sin(a*7)+.018*cos(a*13)-cut*.25));
            pos.setXYZ(i,x*k,.089*y+edge*edge*(.076+.025*sin(5*a)),z*k*.82);
        }
        smoothShell(shell);
        if(!field){
            for(let i=0;i<14;i++){
                const a=tau*i/14+.15,x=pad*cos(a),z=pad*.81*sin(a);
                tube([[0,.094,0],[x*.66,.092,z*.71],[x*.91,.087+.02*sin(a*5),z*.92]],.009,0xb2ca68,lily);
            }
            for(const [x,z,size] of [[-.84,.31,.054],[-.78,.4,.028],[.86,-.26,.063],[.43,-.68,.043]]){
                ball(x*pad,.1,z*pad,size,size*.65,size,wet(0x66c2a8),lily);
                ball(x*pad-size*.26,.1+size*.53,z*pad+.24*size,size*.23,size*.12,size*.25,pearl,lily);
            }
        }
        const body=group();
        const faceY=larva?-.19:horned?-.04:royal?.72:.31;
        const face=group(0,faceY,.18,body);
        const throat=group(0,-.29,.33,face);
        const mouth=group(0,-.092,.624,face);
        const tongue=group(0,0,0,mouth), tip=group(0,0,0,mouth);
        Object.defineProperty(h.root.userData,'frog',{value:{body,throat,mouth,tip}});
        const legs=[],eyes=[],gills=[],petals=[];
        // Rotate two shells over the globe. The lower membrane rises farther
        // than the brow descends, so the iris stays round through a blink.
        const cap=new T.SphereGeometry(1,field?10:32,field?5:11,0,tau,0,PI/2);
        // A dark lash line follows the free edge of each lid.
        const edge=cap.attributes.position,shadeBand=new Float32Array(edge.count*3);
        for(let i=0;i<edge.count;i++){
            const y=edge.getY(i);
            const band=.21+.79*smooth(y*(field?4:10));
            shadeBand.fill(band,i*3,i*3+3);
        }
        cap.setAttribute('color',new T.BufferAttribute(shadeBand,3));
        const lensShell=field?null:new T.SphereGeometry(1,32,18);
        const reflection=field?null:new T.ShaderMaterial({
            transparent:true,depthWrite:false,
            vertexShader:`
                varying vec3 n;
                void main(){
                    n=normalMatrix*normal;
                    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
                }`,
            fragmentShader:`
                varying vec3 n;
                void main(){
                    vec3 N=normalize(n);
                    vec3 R=reflect(vec3(0.,0.,-1.),N);
                    // A soft band of sky, a warm key and a smaller cool bounce.
                    float sky=smoothstep(.03,.52,R.y)*(.12+.14*(1.-N.z));
                    float key=distance(R,normalize(vec3(-.62,.76,.55)));
                    float fill=distance(R,normalize(vec3(.65,.27,.8)));
                    float sun=1.-smoothstep(.167,.226,key);
                    float glint=1.-smoothstep(.072,.119,fill);
                    float edge=.26*pow(1.-max(N.z,0.),3.);
                    vec3 hue=mix(vec3(.58,.84,.98),vec3(1.,.99,.88),sun);
                    gl_FragColor=vec4(hue,clamp(sky+edge+.98*sun+.80*glint+.28*exp(-7.*key),0.,1.));
                }`
        });
        h.root.userData.frog.eyes=eyes;
        for(const s of sides){
            blade(h,lily,s*.31,.06,-.33,larva?.63:1.14,.21,.09,-.14,0x409553,-s*.89);
            blade(h,lily,s*.29,.03,.36,larva?.53:.84,.17,.08,.18,0x9aca56,-s*1.32);
        }
        let tail;
        if(larva){
            tail=group(0,-.07,-.35,face);
            blade(h,tail,0,0,0,1.69,.304,.092,-.32,stripe,-.54);
            tube([[0,0,.03],[.43,.56,.04],[.63,1,-.083],[.77,1.39,-.25]],.073,wet(skin),tail).userData.frogSkin=true;
            if(r===2)tail.scale.setScalar(.61);
            if(!field)for(let i=0;i<5;i++){
                const u=.22+i*.115;
                tube([[u,.11+u,-.05*u],[u*.81,.16+u,-.12*u],[u*.62,.22+u,-.16*u]],.009,pearl,tail);
            }
        }else{
            coat(ball(0,royal?-.06:-.28,-.21,.74,royal?.84:.54,.76,wet(skin),body),1);
            ball(0,royal?-.12:-.34,.19,.61,royal?.69:.44,.53,0xffdf9b,body).userData.frogSkin="soft";
        }
        coat(ball(0,0,0,width,larva?.6:.47,.63,wet(skin),face),0);
        const jaw=group(0,-.09,0,face);
        ball(0,-.08,.13,width*.89,.32,.53,larva?stripe:pearl,jaw).userData.frogSkin="soft";
        const smile=[[-width*.79,0,.39],[-width*.46,-.077,.58],[0,-.095,.66],[width*.46,-.077,.58],[width*.79,0,.39]];
        tube(smile,.026,ink,face);
        const gape=ball(0,-.09,.553,width*.62,.18,.131,0x50162c,face);
        // Collapse the tongue inside the closed mouth between strikes.
        tube([[0,0,0],[0,-.06,.42],[0,.03,.76],[0,0,1]],.068,wet(0xee526a),tongue);
        ball(0,0,0,.13,.098,.17,wet(0xff8191),tip);
        for(const s of sides){
            const x=width*.62*s;
            ball(x,.22,.25,.277,.279,.27,wet(skin),face);
            // Slightly hooded eyes. The arch stays on the skull when the
            // globe retracts during a blink.
            const arch=[-.32,.17,.72,1.29,1.82,2.3,2.84].map(a=>[
                x+s*.218*cos(a),.221+.218*sin(a),.445+.047*sin(a)
            ]);
            tube(arch,.039,wet(skin),face).userData.frogSkin=true;
            if(!field){
                tube(arch.map(([a,b,c])=>[a,b-.018,c+.031]),.011,stripe,face);
                ball(s*.114,.045,.607,.062,.039,.031,wet(skin),face).rotation.z=s*.22;
            }
            const socket=group(x,.225,.44,face);
            const globe=group(0,0,0,socket);
            ball(0,0,0,.215,.223,.165,wet(ink),socket);
            const eye=ball(0,0,.074,.191,.194,.13,wet(iris),globe);
            const pupil=ball(0,0,.147,larva?.127:.152,larva?.135:.079,.084,0x071227,globe);
            const upper=ball(0,0,0,.222,.232,.246,wet(skin),socket);
            const lower=ball(0,0,0,.22,.23,.243,wet(skin),socket);
            upper.geometry=lower.geometry=cap;
            const lidPaint=upper.material.clone();
            delete lidPaint.userData.studioPaint;
            lidPaint.vertexColors=true;
            upper.material=lower.material=lidPaint;
            socket.userData.preserveEye=true;
            eyes.push({socket,globe,pupil,upper,lower,s});
            if(field)ball(-.052,.067,.212,.032,.032,.015,h.glow(0xfffdf1),globe);
            else{
                pupil.geometry=new T.SphereGeometry(1,40,22);
                pupil.position.z=.152;
                const cornea=new T.Mesh(lensShell,reflection);
                cornea.scale.set(.195,.197,.167);
                cornea.position.z=.074;
                globe.add(cornea);
                // Build the iris radially around the viewing axis. Minute
                // ridges pick up light between the pupil and dark outer rim.
                const lens=eye.geometry=new T.SphereGeometry(1,88,20);
                const p=lens.attributes.position,tint=new Float32Array(p.count*3);
                const c=new T.Color(),gold=new T.Color(pearl).convertSRGBToLinear();
                for(let i=0;i<p.count;i++){
                    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);
                    const radius=Math.hypot(x,z),v=sin(31*a+y*2)*cos(7*a-y)+.6*cos(18*a);
                    const striae=smooth((radius-.42)*4)*smooth((1-radius)*9);
                    p.setY(i,y+.006*striae*v);
                    c.copy(eye.material.color).lerp(gold,.36*striae*clamp(v))
                        .multiplyScalar(1-.62*smooth((radius-.84)*6)+.41*striae*v);
                    c.toArray(tint,i*3);
                }
                smoothShell(lens);
                lens.rotateX(PI/2);
                lens.setAttribute('color',new T.BufferAttribute(tint,3));
                eye.material=eye.material.clone();
                delete eye.material.userData.studioPaint;
                eye.material.color.setHex(0xffffff);
                eye.material.vertexColors=true;
                eye.material.roughness=.49;
                // A lateral ear drum and a freckled jawline are visible in profile.
                const ear=group(s*width*.96,.061,-.083,face);
                ear.rotation.y=s*1.68;
                ball(0,0,0,.139,.14,.041,shade,ear);
                ball(0,0,.02,.111,.112,.037,wet(skin),ear);
                ball(0,0,.042,.072,.077,.025,wet(shade),ear);
                for(let i=0;i<4;i++){
                    const u=.55+.082*i;
                    ball(s*width*u,-.121+.037*i,.62*Math.sqrt(1-u*u),.041-i*.005,.027,.04,i%2?honey:stripe,face);
                }
            }
            ball(s*.114,.04,.632,.032,.018,.014,ink,face).rotation.z=s*.22;
            ball(s*width*.76,-.085,.39,.101,.048,.055,honey,face);
            if(r===2){
                const gill=group(s*.47,0,-.08,face);
                gills.push(gill);
                for(let i=0;i<3;i++){
                    const g=group(0,0,0,gill);g.rotation.z=-s*(.6+i*.54);
                    blade(h,g,0,0,0,.73-.06*i,.12,.07,-.14,i===1?0xffac7f:0xfa5671);
                    if(!field)tube([[0,0,.03],[0,.31,.044],[0,.55,-.047]],.016,0xffd59c,g);
                }
            }
            if(r>=2){
                const leg=group(s*(larva?.54:horned?.99:.82),larva?-.63:-.51,-.14,body);
                if(larva)leg.scale.setScalar(.56);
                coat(ball(0,.19,0,.365,.56,.47,wet(skin),leg),s*.7).rotation.z=-s*.52;
                const ankle=group(s*.09,-.16,-.14,leg);
                ball(0,0,.27,.335,.15,.46,wet(stripe),ankle);
                // The long rear toes unfold into a fan at takeoff.
                if(!field)for(let i=-1;i<=1;i++){
                    const toe=group(s*i*.121,0,.54,ankle);
                    toe.rotation.y=i*s*.38;
                    ball(0,0,.102,.054,.049,.161,wet(stripe),toe);
                    ball(0,0,.231,.069,.039,.071,wet(honey),toe);
                }
                const arm=group(x,.01,.18,body);
                const limb={leg,ankle,arm,hip:leg.position.clone()};
                legs.push(limb);
                if(!larva){
                    tube([[0,0,0],[s*.86-x,-.36,.31],[s*.57-x,-.67,.57]],.116,wet(skin),arm).userData.frogSkin=true;
                    const hand=limb.hand=group(s*.57-x,-.7,.59,arm);
                    limb.shoulder=arm.position.clone();
                    limb.reach=hand.position.length();
                    limb.axis=hand.position.clone().normalize();
                    ball(0,0,0,.176,.075,.187,stripe,hand);
                    for(let i=-1;i<=1;i++){
                        const u=s*i*.128;
                        ball(u,-.02,.101,.064,.052,.187,wet(stripe),hand).rotation.y=i*s*.46;
                        ball(u+i*s*.078,-.029,.268-.047*Math.abs(i),.082,.055,.102,wet(honey),hand);
                    }
                }
            }
            if(horned){
                blade(h,face,x,.26,.24,.86,.215,.16,-.47,stripe,-s*.39);
                ball(x,.423,.37,.3,.093,.15,wet(skin),face).rotation.z=s*.4;
                if(!field)tube([[x,.37,.39],[x+s*.147,.692,.221],[x+s*.292,.956,-.071]],.026,honey,face);
            }
        }
        if(royal){
            for(let i=-3;i<=3;i++){
                const petal=group(.17*i,.27,-.24,face);
                petals.push(petal);
                const length=1.08-.052*Math.abs(i);
                blade(h,petal,0,0,0,length,.232,.12,-.29,i%2?0xff7b67:0xffcf81);
                if(!field)tube([[0,.024,.084],[0,.48,.041],[0,length*.94,-.216]],.014,pearl,petal);
            }
            blade(h,face,0,.3,.28,.62,.139,.082,-.21,h.metal(honey));
            ball(0,.4,.374,.091,.127,.07,h.glow(teal),face);
        }
        if(!larva){
            const size=royal?.59:horned?.32:.39;
            for(const s of horned?sides:[0]){
                const sac=group(s*.78,-size*(horned?.25:.66),horned?.06:0,throat);
                const sacSkin=ball(0,0,0,size,size,size,wet(horned?0xff592d:0xffbc35),sac);
                sacSkin.userData.frogSkin="soft";
                if(!field){
                    // The fine ribs converge at the throat and expand with
                    // the same inflation transform as the vocal sac.
                    const sacGeo=sacSkin.geometry=new T.SphereGeometry(1,64,36);
                    const p=sacGeo.attributes.position;
                    for(let i=0;i<p.count;i++){
                        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
                        const f=1+.013*(1-y*y)*cos(12*Math.atan2(x,z)+.4*y);
                        p.setXYZ(i,x*f*(1-.055*y),y,z*f);
                    }
                    smoothShell(sacGeo);
                    sacSkin.material=sacSkin.material.clone();
                    delete sacSkin.material.userData.studioPaint;
                    sacSkin.material.emissive.copy(sacSkin.material.color);
                    sacSkin.material.emissiveIntensity=.14;
                }
                ball(-size*.37,size*.36,size*.86,size*.15,size*.211,size*.053,pearl,sac);
                if(!field){
                    ball(-size*.19,size*.59,size*.79,size*.071,size*.071,size*.047,pearl,sac);
                    for(let i=-2;i<=2;i++) {
                        const a=i*.68;
                        tube([.52,.94,1.41,1.91,2.48].map(b=>[size*sin(b)*sin(a),size*cos(b),size*sin(b)*cos(a)]),.006,0xffdf83,sac);
                    }
                }
            }
        }
        // Solve each contact in pad space. The torso can transfer its weight
        // without dragging a planted hand up with the advancing shoulder.
        const contact=new T.Vector3(),unroll=new T.Quaternion(),joint=new T.Quaternion();
        const sole=new T.Quaternion(),angles=new T.Euler();
        function step(limb,s,q,front,forward,side,turn,drive){
            const {arm,hand,leg,ankle,hip}=limb;
            const swing=clamp((q-.56)/.44),arch=sin(PI*swing)**2;
            // Match velocity at liftoff and touchdown. The diagonal pair stays
            // planted through the first and last few percent of each transfer.
            const advance=.28-q+smooth(swing);
            const width=front?.57:hip.x*s+.09*leg.scale.x;
            const depth=front?.77:hip.z;
            // A pivot covers a quarter turn per stride. Shorten the arc when
            // translating too, keeping a mixed step within the frog's reach.
            const arc=advance*turn*(PI/2-.78*Math.min(1,Math.hypot(side,forward)));
            const lift=arch*drive*(larva?.14:front?.176:.215);
            const dx=(cos(arc)-1)*s*width+sin(arc)*depth+advance*side*.69;
            const dz=(cos(arc)-1)*depth-sin(arc)*s*width+advance*forward*.81;
            contact.set(s*width+dx+s*.055*arch*drive,
                (front?-.69:hip.y-.16*leg.scale.x)+lift,depth+dz);
            contact.sub(body.position).applyQuaternion(unroll);
            // The fingertips peel away last and reach slightly up before landing.
            sole.setFromEuler(angles.set(.19*arch*cos(PI*swing)*forward,arc+.12*arch*side,-.09*arch*side));
            if(front){
                contact.sub(limb.shoulder);
                const length=contact.length();
                contact.normalize();
                // Let the shoulder glide inside the body before stretching the arm.
                const glide=Math.max(-.115,Math.min(.115,.61*(length-limb.reach)));
                arm.position.copy(limb.shoulder).addScaledVector(contact,glide);
                const stretch=(length-glide)/limb.reach;
                arm.quaternion.setFromUnitVectors(limb.axis,contact);
                arm.scale.setScalar(stretch);
                hand.quaternion.copy(arm.quaternion).invert().multiply(unroll).multiply(sole);
                hand.scale.setScalar(1/stretch);
            }else{
                // Lead with the knee. A folded haunch travels less than its foot.
                leg.position.set(hip.x+.34*dx,hip.y+.52*lift,hip.z+.42*dz);
                leg.rotation.set(-.86*dz,arc*.42,s*(.14*arch*drive)-.44*dx);
                joint.copy(leg.quaternion).invert();
                ankle.position.copy(contact).sub(leg.position).applyQuaternion(joint).divideScalar(leg.scale.x);
                ankle.quaternion.copy(joint).multiply(unroll).multiply(sole);
            }
        }
        animate((t,action,phase,distance)=>{
            const p=clamp(phase),pulse=sin(PI*p);
            const move=action==='locomotion'?distance:null;
            const forward=move?.forward||0,side=move?.side||0,turn=move?.turn||0;
            const drive=Math.min(1,Math.hypot(forward,side,turn));
            const cycle=tau*p,sway=drive*sin(cycle-.5),bounce=drive*sin(cycle+.25)**2;
            const breath=.5+.5*sin(t*(royal?2.2:horned?4.5:3));
            const hop=action==='hop',fallen=action==='knockout'?smooth(p*1.7):0;
            const hurt=action==='hit'?pulse:0;
            const windup=hop?sin(PI*clamp(p/.24)):0,landing=hop?sin(PI*clamp((p-.77)/.23)):0;
            const flight=hop?clamp((p-.2)/.61):0;
            const jump=4*flight*(1-flight), crouch=windup+.64*landing;
            const call=action==='croak'?pulse*(.88+.12*sin(p*PI*8)):0;
            // Show the draw even head-on, where the tongue foreshortens.
            // The low, wide brace is gone before the tongue reaches full length.
            const brace=action==='tongue'?smooth(p/.175)*(1-smooth((p-.265)/.15)):0;
            const shoot=action==='tongue'?smooth((p-.27)/.145)*(1-smooth((p-.56)/.39)):0;
            // The jaw stays open just long enough to see the tongue recoil.
            const recoil=action==='tongue'?smooth((p-.33)/.125)*(1-smooth((p-.77)/.21)):0;
            const reach=shoot?shoot*(distance??(larva?1.86:2.85)):0,open=Math.max(call*.69,shoot,recoil,brace*.14,hurt*.47);
            const inflation=(1-fallen)*(1-Math.max(shoot,recoil))*Math.max(brace*1.12,breath*(action==='breathe'?.74:.47)+call*.72+.31);
            const tilt=.04*sin(t*1.7)*(1-shoot);
            body.position.set(0,jump*(larva?.69:1.14)-.154*crouch-.292*fallen-.11*hurt-.155*brace, .34*jump-.09*windup+.085*shoot);
            body.rotation.set(jump*(flight-.5)*1.16+.083*landing-.09*shoot-.16*hurt,0,.12*hurt*sin(p*10)+fallen*.12);
            body.scale.set(1+.086*crouch+.1*brace,1-.19*crouch-.34*fallen-.225*brace,1+.048*crouch);
            face.position.y=faceY+.026*breath+.039*call-.075*hurt-.055*brace;
            face.rotation.set(-.12*inflation-.16*call+.21*fallen+.076*hurt,0,tilt);
            if(drive){
                const heave=larva?.134:royal?.059:.084;
                const push=.046*cos(cycle*2-.6);
                body.position.set(.074*sway+side*(.042+push),heave*bounce,forward*(.052+push));
                body.rotation.set(.105*forward+.068*drive*sin(cycle*2),.119*sway+.123*turn,-.095*sway-.105*side);
                face.rotation.x-=.071*forward+.046*drive*sin(cycle*2);
                face.rotation.z+=.067*sway+.062*side;
                unroll.copy(body.quaternion).invert();
            }
            jaw.rotation.x=.32*open;
            gape.scale.set(width*.62,.025+.163*open,.131);
            gape.position.y=-.077-.077*open;
            gape.position.z=.532+.006*open;
            mouth.rotation.x=.15*shoot;
            tongue.scale.set(.018+.982*shoot,shoot+.001,.001+reach);
            tip.position.z=reach;
            tip.scale.setScalar(.001+shoot);
            throat.scale.set(.78+.32*inflation+.215*brace,.41+.76*inflation,.67+.52*inflation);
            // Short fixations with small corrective saccades. A deterministic
            // timeline keeps scrubbing, retries and the field pose bake identical.
            const clock=t*(larva?1.16:royal?.83:1);
            const beat=clock%11.7;
            const glance=(a,b)=>smooth((beat-a)*11)-smooth((beat-b)*8);
            const left=glance(.36,1.39)+glance(7.17,8.98);
            const right=glance(2.28,3.03)+glance(5.34,6.13)+glance(10,10.45);
            const lock=action==='tongue'?(distance==null?smooth(p*7):1)*(1-smooth((p-.68)*4)):0;
            const aim=(1-lock)*(1-hurt)*(1-fallen)*(1-.83*drive);
            // Let the head follow a new fixation a fraction later.
            const follow=(a,b)=>smooth((beat-a-.09)*3.4)-smooth((beat-b-.09)*3);
            face.rotation.y=.065*sin(t*1.6)*aim+.14*aim*(follow(2.28,3.03)+follow(5.34,6.13)+follow(10,10.45)-follow(.36,1.39)-follow(7.17,8.98));
            face.rotation.y+=.14*turn+.096*side-.073*sway;
            const gazeX=aim*(.235*(right-left)+.05*glance(.77,1.12)-.036*glance(5.66,6.12)-.055*sin(1.6*t))+.14*turn+.088*side;
            const gazeY=aim*(.12*glance(2.31,3.5)-.145*glance(7.27,8.51)+.018*sin(t*2.8))+.17*jump-.06*call;
            const blink=(at)=>smooth((beat-at)/.072)-smooth((beat-at-.102)/.142);
            const blinkAmount=Math.max(blink(1.29),blink(4.81),blink(5.14)*.78,blink(9.47));
            const shut=Math.max(fallen,hurt,.58*landing,blinkAmount*(1-lock)*(1-jump));
            const dilation=1+.085*sin(clock*2.14)+.06*left+.24*lock-.13*call;
            for(const {socket,globe,pupil,upper,lower,s} of eyes){
                socket.position.z=.44-.051*shut;
                globe.position.z=-.036*shut;
                globe.rotation.set(-gazeY,gazeX-s*(.035+.10*lock),0);
                pupil.scale.y=(larva?.135:.079)*dilation;
                pupil.scale.x=(larva?.127:.152)*(.94+.06*dilation);
                upper.rotation.x=-1.11+.96*shut+(.065*lock-.035*breath)*(1-shut);
                lower.rotation.x=PI+1.23-1.399*shut+.022*breath*(1-shut);
            }
            if(tail){
                tail.rotation.set(-.43*forward+.22*sway,.54*drive*cos(cycle-.4)-.31*turn,
                    .24*sin(3.7*t)*(1-drive)+.56*jump+.48*sway+.36*side);
            }
            for(let i=0;i<legs.length;i++){
                const limb=legs[i],{leg,ankle,arm,hand}=limb,s=sides[i];
                if(drive){
                    step(limb,s,(p+i*.5)%1,false,forward,side,turn,drive);
                    if(hand)step(limb,s,(p+(1-i)*.5)%1,true,forward,side,turn,drive);
                }else{
                    leg.position.copy(limb.hip);
                    leg.rotation.set(jump*.86+.08*crouch,0,s*(.087*crouch-.19*jump));
                    ankle.position.set(s*.09,-.16,-.14);
                    ankle.rotation.set(jump*1.67,0,0);
                    arm.rotation.set(-.58*jump+.15*crouch,0,s*.21*brace);
                    arm.scale.setScalar(1);
                    if(hand){
                        arm.position.copy(limb.shoulder);
                        hand.quaternion.identity();hand.scale.setScalar(1);
                    }
                }
                if(gills[i])gills[i].rotation.z=s*.16*sin(t*4)+.24*sway;
            }
            for(let i=0;i<petals.length;i++){
                const a=i-3;
                petals[i].rotation.z=-a*(.39+.032*call+.013*sin(t*1.9+a*.24));
                petals[i].rotation.x=.082*sin(t*2.3+a*.31)+.38*jump-.082*drive*sin(cycle*2+a*.31);
            }
        });
    },
    // Icebound Orrery
    7(h,r) {
        const {group,ball,glow,metal,animate}=h;
        const ice=glow(0x95eaff),silver=metal(0x9ccded);
        ball(0,0,0,.59,.59,.59,r===5?silver:metal(0x29629d));
        h.ring(0,0,.54,.275,.045,metal(honey));
        h.eye(0,0,.57,.208);
        if(r>3) for(let i=0;i<12;i++) blade(h,h.root,0,0,-.2,.899,.095,.105,-.21,silver,i*tau/12);
        for(let i=0;i<Math.max(1,r-1);i++){
            const tilt=group(0,0,0);
            tilt.rotation.z=(i-(Math.max(2,r)-2)/2)*.79;
            tilt.rotation.x=1.28;
            const track=group(0,0,0,tilt);
            const radius=1.04+i*.166;
            if(r>=2){
                h.ring(0,0,0,radius,.028,silver,track);
                h.ring(0,0,0,radius-.056,.011,ice,track);
            }
            for(let k=0;k<(r===1?1:4);k++){
                const moon=group(0,0,0,track);moon.rotation.z=k*PI/2;
                ball(0,radius,0,.115,.147,.115,r===5?metal(honey):ice,moon);
                for(const s of sides)h.cone(s*.137,radius,0,.095,0,.32,silver,moon).rotation.z=-s*PI/2;
            }
            animate(t=>{track.rotation.z=t*(i%2?-1:1)*(1+i*.31);tilt.rotation.x=1.27+.2*sin(t+i);});
        }
    },
    // Ash Pilgrim and its wayward shadow
    8(h,r) {
        const {group,ball,metal,animate,tube}=h;
        function pilgrim(x,shade) {
            const robe=shade?0x27213f:0x566582,edge=shade?0x563567:metal(honey);
            const body=group(x,-.21,shade?-.4:0);
            body.scale.setScalar(shade?.74:1);
            h.cone(0,-.27,0,.73,.29,1.58,robe,body);
            for(let j=0;j<10;j++){
                const fold=group(0,.33,0,body);
                fold.rotation.y=j*tau/10;
                blade(h,fold,0,0,.2,1.53+.12*sin(j*5),.187,.09,.55,j%2?robe:ink,PI);
            }
            ball(0,.78,0,.476,.58,.46,robe,body);
            blade(h,body,0,.94,-.03,.7,.31,.39,-.47,robe,-.25);
            ball(0,.69,.28,.38,.39,.274,ink,body);
            h.eye(0,.68,.54,.12,body);
            for(let i=0;i<r;i++) hoop(h,body,.35-i*.066,.391+i*.036,.033,i%2?robe:edge);
            if(!shade){
                tube([[.19,.28,.17],[.61,.08,.37],[.88,.33,.36]],.145,robe,body);
                tube([[.81,-1.23,.39],[.9,.3,.37],[1.04,1.12,.36]],.052,edge,body);
                h.ring(1.04,1.27,.36,.195,.029,edge,body);
                ball(1.04,1.27,.36,.117,.137,.117,h.glow(0x99efff),body);
            }
            animate(t=>body.rotation.z=(shade?-.08:.08)*sin(2*t));
        }
        pilgrim(.27,false); if(r>=2) pilgrim(-.69,true);
    },
    // Ribbon Eel. A traveling bend runs down the lateral line. The tail
    // gathers to one side before striking, flashing its underside.
    9(h,r) {
        const {group,ball,tube,animate,coat}=h;
        // Thread, dart, ribbon, mirror ray and crowned serpent. The fin
        // placement and body wave change with the animal's swimming niche.
        const sea=[0x4fbcc3,0x0d4765,0x294995,0x7664a4,0x10293b][r-1];
        const jade=[0x89e7ca,0x168787,0x6650ae,0xd4dffc,0x087760][r-1];
        const salt=[0xe9ffdb,0xe9d780,0xf9bdea,0xdefaff,0xffda93][r-1];
        const fins=[0x9ceebc,0xff863c,0xe96194,0x7dd3ea,0xdd8c22][r-1];
        const signal=h.glow([0x99ffe5,0xffb84f,0xff85bd,0xa4fffb,0xffc54c][r-1]);
        const n=[9,13,16,16,20][r-1],spacing=.192,spine=[];
        const bulk=[.81,1,1,.9,1.13][r-1];
        const fin=(...args)=>h.surface(blade(h,...args),'membrane');
        const scales=(...args)=>h.surface(coat(...args),'scale');
        // Along increases from snout to tail. Offset each scale row by half
        // a shingle and let the lateral stripe flow across segment joints.
        const glint=(y,along)=>{
            const row=PI*y*6;
            return .091*cos(row*2)+.096*cos(8*along+.8*sin(row)+row);
        };
        for(let i=0;i<n;i++){
            const u=i/(n-1),k=bulk*(r===1?1-.76*Math.sqrt(u):1-.73*u*u);
            const scale=group();spine.push(scale);
            scale.name=i===0?'River head':i===n-1?'River tail':'Lateral line';
            scale.scale.set(k,k,1);
            scales(ball(0,0,0,.28,.221,.212,i%3?sea:jade,scale),0x0a2045,salt,(x,y,z)=>{
                const along=i-z*.212/spacing;
                const line=y+.06+.08*sin(.82*along);
                const saddle=.39*Math.max(0,y)*Math.max(0,cos(2.47*along+2*y))**2;
                return .87*Math.exp(-65*line*line)+Math.max(0,-y-.25)*1.16-
                    .23*Math.max(0,y)-saddle+glint(y,along);
            },true);
            if(i===n-1){
                for(const s of sides){
                    const fork=group(0,0,-.08,scale);
                    fork.rotation.x=-PI/2;
                    fin(fork,0,0,0,r===1?.38:.77,r===1?.14:.29,.09,.02,signal,s*(r===3?.28:.69));
                }
            }else if(i&&r>=2){
                if(r===3){
                    // A broad, rippling ribbon runs along both flanks.
                    for(const s of sides){
                        const rayon=fin(scale,.2*s,0,0,.33+.38*Math.sin(PI*u),.19,.048,-.18,fins,-s*1.51);
                        rayon.rotation.x=.61;
                        rayon.rotation.z+=s*.81*Math.sin(PI*u*2);
                    }
                }else{
                    const sail=fin(scale,0,.16,0,r===2?.64*(1-u):.24+.17*u,.102,.042,-.18,fins);
                    sail.rotation.y=PI/2;
                }
            }
        }
        const head=spine[0],jaw=group(0,-.074,.08,head);
        jaw.name='Pearl jaw';
        const headSize=[1.18,1,1.22,1.11,1.53][r-1];
        head.scale.set(headSize,headSize,r===1?.9:r===5?1.3:1);
        scales(ball(0,.016,.15,.312,.214,.34,jade,head),0x10193c,salt,(x,y,z)=>{
            const cheek=Math.abs(x);
            const eyeBand=Math.exp(-28*(y-.35+.22*z)**2)*cheek;
            const gill=Math.max(0,cos(17*z-4*y))**4*cheek*Math.max(0,1-2*Math.abs(z));
            const spots=Math.max(0,cos(13*x)*sin(15*z-2*y))**4;
            return .32*Math.abs(y)-.82*eyeBand+.62*gill+.33*spots+glint(y,-z);
        });
        ball(0,-.033,.184,.249,.082,.232,ink,jaw);
        scales(ball(0,-.081,.182,.255,.086,.232,salt,jaw),sea,pearl,
            (x,y,z)=>-.19+.28*y+.09*sin(19*z+3*y),true);
        for(const s of sides){
            const eye=h.eye(s*.197,.103,.348,r>=3?.104:.096,head);
            eye.name='Current eye';
            const rim=group(s*.11,.206,.321,head);
            rim.name='Tidal brow';
            tube([[0,0,0],[s*.095,.01,-.009],[s*.182,-.046,-.15]],.023,r>=4?honey:sea,rim);
            const gill=group(s*.251,-.014,.198,head);
            gill.name='Gill cover';
            scales(ball(s*.036,0,-.095,.057,.134,.141,jade,gill),sea,salt,
                (x,y,z)=>-.24+.21*cos(12*z)+.46*Math.max(0,-z),true);
            tube([[s*.033,.084,-.15],[s*.044,0,-.208],[s*.034,-.087,-.142]],.014,fins,gill);
            const barbel=r>=3?group(s*.103,-.023,.464,head):null;
            if(barbel){
                barbel.name='River barbel';
                tube([[0,0,0],[s*.21,-.041,.082],[s*.409,-.092,-.223],[s*.323,-.169,-.544]],.014,pearl,barbel);
            }
            const angle=[2.44,2.02,.54,1.38,2.24][r-1];
            const length=[.19,.59,1.04,1.26,.74][r-1];
            const wing=fin(head,s*.18,-.035,.06,length,r===4?.38:r===3?.24:.14,.065,-.25,fins,-s*angle);
            if(r===4){
                // Pearly lobes fold around the eyes when the ray dives.
                fin(head,.16*s,.035,.034,.99,.18,.062,-.32,0xf4fdff,-s*.79);
                fin(head,s*.16,-.053,.02,1.01,.24,.084,-.31,0xb3c3fa,-s*2.01);
            }
            if(r===5){
                h.surface(tube([[s*.11,.165,.215],[s*.24,.45,-.08],[s*.5,.71,-.21],[s*.46,.92,-.31]],.055,honey,head),'shell');
                h.surface(blade(h,head,s*.23,.48,-.06,.44,.095,.05,-.19,h.metal(honey),-.06*s),'metal');
                fin(head,s*.21,.13,.06,.77,.18,.095,-.36,fins,-1.16*s);
            }
            animate((t,a,p,m={})=>{
                const cast=a==='cast'?p:a==='release'?1-p:0;
                const dart=a==='dive'||a==='evade'?sin(PI*p):0;
                const swim=a==='locomotion',steer=swim?(m.turn||0)+.76*(m.side||0):0;
                const stroke=swim?sin(tau*p+.7*s*steer):0;
                const shock=a==='hit'?sin(PI*p):a==='knockout'?p:0;
                // The eyes converge on the strike. Gills pump just after the
                // chin, then the covers and trailing barbels tuck in for speed.
                const breath=(1+sin(t*(4.4-.24*r)-.71))*.5;
                eye.rotation.y=s*(.34-.31*cast-.22*dart)+.15*(m.turn||0);
                eye.rotation.x=-.045+.09*shock-.044*breath;
                rim.position.y=.206+.009*breath-.018*cast+.02*shock;
                rim.rotation.z=s*(.12*breath+.26*cast-.24*shock);
                gill.rotation.y=-s*(.34*breath+.57*cast+.23*shock)*(1-.88*dart);
                gill.rotation.z=-s*.12*breath;
                if(barbel){
                    barbel.rotation.y=s*(.12*sin(t*3.3+s*.3)+.51*dart-.39*cast);
                    barbel.rotation.x=.18*sin(t*2.7+s*.35)-.54*shock+.21*cast;
                }
                // Brake with the inside fin, row on the outside.
                wing.rotation.z=-s*(angle+(swim?(r===4?.58:.32)*stroke:.19*sin(t*5))-cast*.8+.23*shock)-.27*steer;
                wing.rotation.x=-.76*dart+.15*breath+.36*stroke*(m.forward||0)-.33*s*steer;
                wing.rotation.y=s*(.46*dart+.26*cast)+.26*steer;
            });
        }
        const lure=ball(0,.125,.438,.047,.045,.037,signal,head);
        // Bend from the head back at fixed spacing. Reversing the wave
        // sends thrust toward the nose. A pivot wraps the tail around the
        // inside of the turn, while a strafe uses an opposing S-bend.
        const waveSize=[1.25,.5,.75,.49,1.06][r-1];
        const neck=[.47,.85,.35,.05,.16][r-1];
        const incline=[.48,.23,.48,.41,.57][r-1];
        const wavelength=[6.4,7.8,8.5,5.2,6.7][r-1];
        let tailRest;
        animate((t,a,p,m={})=>{
            const swim=a==='locomotion',forward=swim?(m.forward||0):0;
            const side=swim?(m.side||0):0,turn=swim?(m.turn||0):0;
            const phase=swim?p*tau:t*2;
            const dart=a==='dive'||a==='evade'?sin(PI*p):0;
            const coil=a==='cast'?p:a==='release'?1-p:a==='dive'?Math.max(0,1-p*4):0;
            const release=a==='release'?sin(PI*p):0;
            const reel=m.word==='reel',flank=m.word==='flank'||a==='evade';
            const tail=m.word==='tail',loop=m.word==='loop',echo=m.word==='echo';
            const recoil=a==='hit'?sin(PI*p):0;
            const direction=flank||reel?-1:1;
            const whip=tail?release:0,mirror=echo?release:0;
            const gather=coil*direction;
            const stroke=forward<0?-phase:phase;
            const bank=side*.65+turn*.46+(flank?.89:reel?-1.05:.18)*dart;
            let x=.17*sin(phase)-.46*gather+.15*side*cos(phase)+.39*whip;
            let y=.09*cos(phase)-.1*recoil+.22*mirror-.17*whip+.14*dart;
            let z=.4*n*spacing+dart*.4-.22*coil+.24*release;
            for(let i=0;i<n;i++){
                const seg=spine[i],u=i/(n-1),v=u*wavelength-stroke;
                const flex=waveSize*Math.min(1,neck+u*3.7)*(1+.18*forward-.41*Math.abs(turn));
                const current=flex*sin(v)*(1-.46*Math.abs(side))+
                    side*(.71*cos(4.8*u)+.27*sin(v)) + turn*(.42-1.95*u);
                const curl=loop?6.18*u:reel?1.7*sin(5.2*u)+1.51*u:
                    echo?1.4*sin(tau*u):flank?1.45*sin(PI*u)-.5:
                    tail?4.8*u*u-.44:1.05*sin(6*u);
                // A delayed tip sweeps through the cross. The mirror rolls
                // over to flash its pale underside. The serpent closes a ring.
                const sweep=tail&&a==='release'?sin(PI*Math.min(1,p*(1.74-.74*u))):0;
                const yaw=(1-dart*.87)*(current*(1-coil)*(1-.86*release)+gather*curl)
                    +recoil*cos(5*u)+sweep*(.31-4.54*u)+mirror*sin(6*u+PI)
                    +dart*(flank?.78:reel?-.64:0)*cos(4*u);
                const pitch=(.23*cos(v+.4)-incline)*Math.min(1,.38+u*5)
                    +.33*coil*sin(PI*u)+.42*recoil+.17*side*sin(v)
                    +.21*forward*cos(v)*(r===4?1:.38)+.26*dart*sin(4*u)-.26*whip;
                seg.position.set(x,y,z);
                seg.scale.y=seg.scale.x*(i===0&&r===1?1.12:1)*(1+.14*coil-.12*dart);
                seg.rotation.set(pitch,yaw,.18*sin(v)+.54*coil-bank*cos(3*u)
                    +mirror*2.58-.81*sweep+.44*side*sin(v),'YXZ');
                x-=spacing*sin(yaw)*cos(pitch);
                z-=spacing*cos(yaw)*cos(pitch);
                y+=spacing*sin(pitch);
            }
            // Keep the fork clear of the floor as it rolls. Measure its
            // downward reach against the resting silhouette and let the
            // entire spine ride up together on a deep downstroke.
            const tip=spine[n-1],pitch=tip.rotation.x;
            const depth=tip.position.y+(r===1?.38:.69)*sin(pitch)-.17*Math.abs(sin(tip.rotation.z));
            if(tailRest===undefined)tailRest=depth;
            // The runner and ray also need room for a lowered rowing fin.
            const clearance=(r===2?.19:r===4?.16:0)*Math.min(1,Math.abs(side)+Math.abs(turn));
            const rise=clearance+Math.max(0,tailRest-depth);
            if(rise)for(let i=0;i<n;i++)spine[i].position.y+=rise;
            const breath=sin(t*(4.4-.24*r));
            jaw.rotation.x=.08+.071*breath+.39*coil+.51*dart+.26*recoil+.42*release;
            lure.scale.setScalar(.044+.004*breath+.061*coil+.026*dart+.12*release);
        });
    },
    // The Unwritten
    10(h,r) {
        const {group,tube,animate}=h;
        const n=1+5*(r-1);
        for(let i=0;i<n;i++){
            const sheet=group(0,0,0);
            const gold=i&&r>=4&&i%2;
            const parchment=gold?0xf8ac56:pearl;
            blade(h,sheet,0,-.5,0,1,.361,.022,.221,parchment,0,false);
            const rule=(y,a,b,w,color)=>{
                const z=.221*(y+.5)**2+.031;
                tube([[a,y,z-.013],[(a+b)*.5,y,z],[b,y,z-.01]],w,color,sheet);
            };
            for(let j=0;j<3;j++) rule(.33-.085*j,-.26,.24-.08*j,.012,0x784136);
            if(!i){
                h.ring(0,-.1,.09,.2,.023,h.metal(0xcc6042),sheet);
                h.ball(0,-.1,.071,.182,.215,.055,ink,sheet);
                h.eye(0,-.1,.125,.111,sheet);
                rule(-.397,-.26,.26,.013,0x9d3336);
                sheet.scale.setScalar(1.47);
            } else {
                sheet.scale.setScalar(.46+.14*sin(i*2.4));
                if(r===5) rule(-.34,-.243,.23,.024,0xa02d39);
            }
            const drift=t=>{
                const phase=i*2.4+t*(.5+.02*i), radius=.99+i*.037;
                if(i) sheet.position.set(radius*cos(phase),radius*.78*sin(phase),.64*cos(phase+i)-.3);
                sheet.rotation.set(.27*sin(t+i),i?.8*cos(phase):.1*cos(t),i?phase+.5:.095*sin(2*t));
            };
            drift(0);animate(drift);
        }
    },
    // Hearth Thief
    11(h,r) {
        const {group,ball,tube,animate,metal}=h;
        const boards=0x803932,tile=0xb94136,oak=0x442234;
        const shell=group(0,.1,0);
        const cube=new h.THREE.BoxGeometry(2,2,2);
        function beam(x,y,z,w,d,l,col) {
            const block=ball(x,y,z,1,1,1,col,shell);
            block.geometry=cube;
            block.scale.set(w,d,l);
            return block;
        }
        for(let j=0;j<6;j++) beam(0,j*.175-.53,0,.637,.083,.6,j%2?boards:0x934838);
        for(const s of sides){
            for(let j=0;j<3;j++) {
                const leg=group(s*.41,-.42,(j-1)*.48);
                tube([[0,0,0],[s*.59,-.1,0],[s*.72,-.59,0],[s*.85,-.63,.09]],.072,metal(honey),leg);
                ball(s*.57,-.1,0,.122,.124,.136,boards,leg);
                animate(t=>leg.rotation.x=.34*sin(t*5+j*PI+s));
            }
            beam(s*.555,-.094,.59,.062,.52,.065,oak);
            beam(s*.404,.651,0,.605,.09,.766,oak).rotation.z=-s*.58;
            for(let j=0;j<4;j++)for(let k=0;k<5;k++){
                ball(s*(.09+.224*j),.98-.143*j,(k-2)*.304,.208,.071,.174,(k+j)%2?tile:0xca5b41,shell).rotation.z=-s*.58;
            }
            beam(.36*s,-.04,.635,.037,.35,.043,honey);
            beam(0,.33*s-.04,.635,.39,.042,.043,honey);
            if(r>=3)h.eye(s*.32,-.64,.61,.108,shell);
        }
        beam(0,-.04,.622,.348,.309,.016,h.glow(0xffbe4f));
        beam(0,-.04,.665,.026,.29,.026,oak);
        beam(0,-.04,.665,.347,.026,.026,oak);
        ball(0,-.58,0,.77,.284,.763,oak,shell);
        if(r<3)h.eye(0,-.65,.689,.13,shell);
        if(r>=2) {
            beam(-.4,1,-.32,.139,.348,.125,boards);
            beam(-.4,1.34,-.32,.19,.065,.163,oak);
            if(r>=4)flame(h,shell,-.39,1.39,-.32,.89);
        }
        if(r===5) for(let i=-2;i<=2;i++)blade(h,shell,i*.105,-.61,.753,.238,.05,.044,.048,pearl,PI);
        animate(t=>shell.rotation.z=.055*sin(5*t));
    }
});
})();

