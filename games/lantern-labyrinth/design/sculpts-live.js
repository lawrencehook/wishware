// Rank I uses the dungeon rigs. The sentinel shares its articulated shell across ranks.
(() => {
const models = window.monsterSculpts ||= {};
const sides=[-1,1], gold=0xf7b453, ink=0x16142e;
function native(h,index){
    const mesh=(geo,mat,parent,x,y,z)=>{
        const o=new h.THREE.Mesh(geo,mat); o.position.set(x,y,z);parent.add(o);return o;
    };
    const rig=window.makeDungeonEnemy(h.THREE, mesh, {tier:['wanderer','hunter','sentinel','hunter','guardian'][index],
        height:1, caster:index===3,x:0,z:0});
    rig.rotation.y=Math.PI;
    h.root.add(rig);
    h.animate(t=>{
        rig.position.y=.025*Math.sin(2*t);
        for(const {side,arm} of rig.userData.limbs)
            arm.rotation.y=side*Math.sin(t*(index===1||index===3?5:2))*(index===1||index===3?.54:.14);
    });
}
function next(h,r,index) {
    const {ball,cone,ring,tube,group,metal,glow,animate,eye}=h;
    const brass=metal(gold), lit=glow([0x77fff1,0xffad43,0x85ebfc,0xff8dfa,0xff6837][index]);
    const shell=[0x167c79,0xc24520,0x4e4794,0x7531ac,0x8b1e3a][index];
    const hoop=(y,size,g=undefined)=>{ring(0,y,0,size,.028,brass,g).rotation.x=Math.PI/2};
    if(index===1||index===3){
        const silk=index===1?0xff9a34:0xc969ee;
        for(let i=0;i<6;i++) ball(0,.15-i*.18,0,.245-i*.026,.21,.22-i*.024,i%2?shell:ink);
        ball(0,.46,.05,.326,.33,.29,ink);
        for(const s of sides){
            eye(.157*s,.495,.28,.106);
            tube([[s*.08,.64,0],[s*.19,.99,.04],[s*.4,1.12,.08]],.026,brass);
            ball(s*.4,1.12,.08,.06,.08,.06,lit);
            const wing=group(.16*s,.19,0);
            for(let i=0;i<r;i++){
                const joint=group(0,0,-.04*i,wing);
                joint.rotation.z=s*(.85+i*1.93/r);
                const length=1.65-.15*i;
                ball(0,length*.5,0,.4,length*.58,.1,ink,joint);
                ball(0,length*.5,.03,.36,length*.54,.09,i%2?shell:silk,joint);
                for(let j=-1;j<=1;j++)tube([[0,0,.07],[j*.19,length*.53,.124],[0,length,.07]],.012,brass,joint);
                ball(0,length*.79,.095,.119,.16,.035,ink,joint);
                ball(0,length*.8,.125,.066,.09,.025,lit,joint);
            }
            animate(t=>wing.rotation.y=s*(.34+.51*Math.sin(t*3.1)));
            if(index===3) for(let i=0;i<r;i++){
                const w=group(s*(1+i*.17),-.65,0);
                ring(0,0,0,.092,.014,lit,w);
                animate(t=>w.position.y=-.71+.2*Math.sin(t*2+s*i));
            }
        }
    } else if(index===2){
        // The face occupies the upper headshot band. Tuck the plated body
        // under the brow in the field to respect the sentinel's narrow hitbox.
        // Rank colours span the face, legs and carapace. The front view
        // reads as a small mask, round shield, wedge, ram and vaulted crown.
        const [shell,shade,highlight,height,width,dome,jaw,reach]=[
            [0x5969b8,0x141935,0x9cd2ff,.92,.78,.41,.76,.95],
            [0x27927c,0x092e44,0x94ffb6,.79,1.07,.88,.85,1.25],
            [0xf0d098,0x603842,0xfff4d0,1.03,1.18,.57,1.04,1.08],
            [0xc9402b,0x3c101b,0xffab49,.75,.96,.46,1.51,1.31],
            [0x702ca0,0x210e49,0xf29fff,1.29,1.2,1.01,1.09,1.07]
        ][r-1];
        if(h.field)h.root.scale.set(.56,1,.54);
        const shellRig=group();
        shellRig.name='Scarab chassis';
        const load=(a,p)=>a==='cast'?p*p*(3-2*p):a==='release'||a==='dive'?(1-p)**3:0;
        const brow=group(0,height,.57,shellRig);
        brow.scale.set(r===3?1.34:r===1?.89:1,r===2?.82:r===5?1.13:1,1);
        brow.name='Gate brow';
        // Pale chitin along each growth ridge, then a darker line where
        // the plates overlap. Paired marks frame the scarab's eyes.
        const chitin=(x,y,z)=>{
            const vein=Math.sin(21*x+3*Math.cos(6*z)+2*y)*Math.cos(9*y+3*z);
            return .25*y+.13*vein-.16*Math.abs(x);
        };
        const band=(v,w)=>Math.exp(-((v/w)**2));
        h.surface(h.coat(ball(0,-.095,0,.528,.433,.52,metal(shell),brow),shade,highlight,
            (x,y,z)=>{
                const arch=y+.39*Math.abs(x);
                return chitin(x,y,z)+Math.max(0,z)*(.65*band(arch-.76,.1)-.73*band(arch-.48,.18)
                    +.61*band(x,.13)-.25*band(Math.abs(x)-.23,.07));
            }),'shell');
        const flame=glow(r===1?0xff7857:0x78ebfc);
        const vent=ball(0,-.24,.453,.099,.248,.094,flame,brow);
        vent.name='Gate throat';
        h.surface(cone(0,r===1?.51:.185,.29,r===1?.223:.142,.015,r===1?.94:.441,r===1?0xffe0a2:brass,brow),'shell').rotation.x=.44;
        // The antenna moves first. The mask follows and the brow locks
        // forward just before the scarab commits to a straight charge.
        const sweep=t=>Math.tanh(2.9*Math.sin((1.6-.097*r)*t+.17*r));
        h.surface(h.coat(ball(0,0,0,width*.94,.69,1.03,shade,shellRig),ink,shell,
            (x,y,z)=>.12*y+.17*Math.sin(15*z+3*x*x)+.22*Math.abs(x),true),'shell');
        const plates=[],legs=[];
        for(let i=0;i<4;i++){
            const z=.7-i*1.51/3;
            const hinge=group(0,.29,z,shellRig);
            hinge.name='Scarab plate';
            hinge.scale.set(width,dome/.59,1);
            plates.push(hinge);
            h.surface(h.coat(ball(0,0,0,.94-.23*Math.abs(z),.59,.39,metal(shell),hinge),shade,highlight,
                (x,y,v)=>{
                    const arc=v+.45*Math.abs(x);
                    const flecks=band(Math.abs(x)-.65,.09)*band(v-.18,.19);
                    return chitin(x,y,v)+.62*band(arc-.5,.09)-.58*band(arc-.32,.12)+.72*flecks
                        +.39*band(x,.1)-.31*band(Math.abs(x)-.21,.09);
                }),'shell');
            h.surface(tube([[-.7,-.06,.15],[0,.59,.16],[.7,-.06,.15]],.03,brass,hinge),'metal');
            ball(0,.32,.24,.139,.212,.036,lit,hinge);
        }
        for(const s of sides){
            for(let i=-1;i<=1;i++){
                // Two rigid links per leg. The brass pivot hides the seam.
                const leg=group(),shin=group();
                leg.name='Scarab leg';shin.name='Scarab tibia';
                const upper=Math.hypot(.67*reach,.19,.19*i);
                const lower=Math.hypot(.27*reach,.91,.15*i);
                legs.push({leg,shin,s,i,upper,lower,x:s*(.52*width+.94*reach),z:i*.91});
                h.surface(cone(0,upper/2,0,.105,.079,upper,metal(shell),leg),'shell');
                h.surface(ball(0,upper,0,.14,.14,.14,brass,leg),'metal');
                h.surface(cone(0,-lower/2,0,.063,.098,lower,metal(shell),shin),'shell');
                cone(0,-lower+.03,0,.062,.117,.16,ink,shin);
            }
            const tusk=group(s*.4,-.25,.7,shellRig);
            tusk.name='Locking pincer';
            tusk.scale.set(jaw,jaw,r===4?1.23:1);
            h.surface(tube([[0,0,0],[s*.36,-.04,.66],[-s*.08,.47,.85]],.112,brass,tusk),'metal');
            h.surface(h.coat(ball(s*.34,.01,.56,.155,.146,.154,metal(shell),tusk),shade,highlight,
                (x,y,z)=>chitin(x,y,z)+.56*band(y-.24,.09),true),'shell');
            ball(s*.414,.066,.651,.066,.052,.06,lit,tusk);
            const visor=eye(.251*s,.004,.439,.12,brow);
            visor.name='Gate visor';
            const ridge=h.surface(ball(.28*s,.14,.421,.235,.054,.067,brass,brow),'metal');
            ridge.name='Gate brow shield';
            const cheek=h.surface(ball(.34*s,-.123,.336,.176,.149,.112,metal(0x372a62),brow),'shell');
            cheek.name='Gate cheek';
            const feeler=group(s*.44,.45,.84,shellRig);
            tube([[0,0,0],[s*.18,.34,.18],[s*.38,.49,.14]],.032,brass,feeler);
            ball(s*.38,.49,.14,.073,.085,.068,lit,feeler);
            animate((t,a,p,m)=>{
                const cast=load(a,p), rush=a==='dive'?Math.sin(Math.PI*p):0;
                const strike=a==='release'?Math.sin(Math.PI*p)*(1-p):0;
                const shield=m?.word==='guard',stamp=m?.word==='stamp';
                const brace=cast+rush;
                const recoil=a==='hit'?Math.sin(Math.PI*p):0;
                const focus=a==='idle'?sweep(t):a==='locomotion'?(m?.turn||0):0;
                const attention=Math.max(0,s*focus);
                tusk.rotation.y=s*(.12+.068*Math.sin(2*t)-(shield?.59:.39)*cast+.32*rush+.43*strike+.23*recoil);
                tusk.rotation.x=.08*Math.cos(t*2)-(stamp?.91:shield?.78:.49)*cast+.08*rush+.21*strike-.34*recoil;
                feeler.rotation.x=.21*Math.sin(t*3+s)-1.21*brace+.24*attention-.59*recoil;
                feeler.rotation.z=-.24*focus+.052*s*Math.cos(t*3.4);
                ridge.position.y=.14+.033*attention-.033*brace+.066*recoil;
                ridge.position.z=.421+.058*brace;
                ridge.rotation.z=s*(.24+.31*brace-.21*attention-.38*recoil);
                cheek.position.y=-.123+.04*brace-.037*recoil;
                cheek.rotation.z=s*(.16*Math.sin(t*2.1)-.38*brace+.41*recoil);
                visor.rotation.y=s*(.17-.14*brace)+.11*focus;
                visor.position.z=.439+.025*attention-.02*brace;
            });
            if(r===3)h.surface(cone(1.03*s,.63,.07,.38,.038,1.42,metal(shell),shellRig),'shell').rotation.z=-.96*s;
            if(r===4)h.surface(cone(.29*s,.36,.75,.18,.012,.86,0xffe5a6,tusk),'shell').rotation.z=-.38*s;
            if(r===5){
                h.surface(cone(.72*s,1.12,.03,.24,.14,1.31,metal(shell),shellRig),'shell').rotation.z=-.19*s;
                h.surface(cone(.85*s,1.83,.03,.2,.014,.48,brass,shellRig),'metal').rotation.z=-.19*s;
            }
        }
        const up=new h.THREE.Vector3(0,1,0),down=new h.THREE.Vector3(0,-1,0);
        const bone=new h.THREE.Vector3();
        const stride=(height+(r===5?1.64:1.22))*(h.field?.64:.47);
        animate((t,a,p,m={})=>{
            const cast=load(a,p),hit=a==='hit'?Math.sin(Math.PI*p):0;
            const rush=a==='dive'?Math.sin(Math.PI*p):0,gait=a==='locomotion';
            const dodge=a==='evade'?Math.sin(Math.PI*p):0;
            const strike=a==='release'?Math.sin(Math.PI*p)*(1-p):0;
            const forward=gait?(m.forward||0):rush;
            const side=gait?(m.side||0):dodge,turn=gait?(m.turn||0):0;
            const weight=Math.min(1,Math.abs(forward)+Math.abs(side)+Math.abs(turn));
            const phase=(rush||dodge?3:1)*p;
            const sway=weight*Math.sin(Math.PI*2*phase);
            const stamp=m.word==='stamp'||m.word==='rubble';
            const call=m.word==='choir';
            shellRig.position.set(.068*sway+.079*side,
                .054*sway*sway+(stamp||call?.15:-.126)*cast-.1*strike-.064*rush,-.125*cast+.16*strike);
            shellRig.rotation.set(.084*forward+(stamp||call?-.18:.12)*cast+.14*strike,
                .11*turn+.047*sway*forward,.057*sway-.09*side+(m.word==='bank'?.16*cast:0));
            brow.rotation.x=.052*Math.cos(t*2.5)+cast*.37+hit*.45-rush*.25;
            brow.rotation.y=(a==='idle'?.16*sweep(t-.22):gait?.19*(m.turn||0):0)+.21*hit;
            brow.rotation.z=.15*hit+(gait?.08*(m.side||0):0);
            vent.scale.x=.099*(1+.12*Math.sin(t*2.6)+.71*cast+.32*rush-.5*hit);
            vent.scale.y=.248*(1+.13*cast-.27*hit);
            for(let j=0;j<plates.length;j++){
                const plate=plates[j];
                const lift=Math.max(0,cast*1.3-j*.07);
                plate.position.y=.29+.022*Math.sin(t*2.6-j*.44)+lift*.12;
                plate.rotation.x=-.56*lift+.25*rush;
                plate.rotation.z=hit*.33*Math.cos(j*.64)+.075*sway*(1-j*.51);
                plate.rotation.x+=call?.29*cast*Math.sin(16*t-j):0;
            }
            for(const {leg,shin,s,i,upper,lower,x,z} of legs){
                // Alternating tripods, 42% swing and 58% stance. A planted
                // foot sweeps opposite travel and counter-rotates on pivots.
                const cycle=(phase+(s*(i===0?-1:1)>0?.5:0))%1;
                const swing=Math.min(1,cycle/.42);
                const step=cycle<.42?.58*swing*swing*(3-2*swing)-.29:.71-cycle;
                const lift=Math.sin(Math.PI*swing);
                const yaw=step*turn*Math.PI*.5;
                const tx=x*Math.cos(yaw)+z*Math.sin(yaw)+stride*step*side+s*cast*.1;
                const tz=z*Math.cos(yaw)-x*Math.sin(yaw)+stride*step*forward;
                const ty=-.72+weight*(.29-.018*r)*lift*lift+(stamp&&i===1?.43*cast:0);
                // Solve the knee in the vertical plane through hip and claw.
                const hip=leg.position.set(.52*s*width,0,i*.57);
                hip.applyQuaternion(shellRig.quaternion).add(shellRig.position);
                const dx=tx-hip.x,dy=ty-hip.y,dz=tz-hip.z;
                const flat=Math.max(.001,Math.hypot(dx,dz));
                const distance=Math.hypot(flat,dy);
                const along=(upper*upper+distance*distance-lower*lower)/(2*distance);
                const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
                const out=(along*flat-bend*dy)/(distance*flat);
                bone.set(out*dx,(along*dy+bend*flat)/distance,out*dz).normalize();
                leg.quaternion.setFromUnitVectors(up,bone);
                const knee=shin.position.copy(hip).addScaledVector(bone,upper);
                bone.set(tx-knee.x,ty-knee.y,tz-knee.z);
                shin.scale.y=bone.length()/lower;
                shin.quaternion.setFromUnitVectors(down,bone.normalize());
            }
        });
    } else {
        const bell=index===4;
        cone(0,-.36,0,.79,.36,1.42,metal(shell));
        hoop(-1.04,.8);hoop(.21,.42);
        ball(0,.65,0,.49,.53,.46,ink);
        cone(0,1.06,0,.625,.25,.43,bell?brass:shell);
        hoop(.86,.625);
        for(const s of sides){
            ball(.16*s,.64,.422,.06,.104,.055,lit);
            const arm=group(.39*s,.21,0);
            ball(.14*s,-.29,0,.226,.49,.263,shell,arm).rotation.z=.35*s;
            ball(.27*s,-.65,.03,.15,.18,.192,brass,arm);
            animate(t=>arm.rotation.x=-.3+.25*Math.sin(t*2+s));
        }
        for(let i=0;i<r*3;i++){
            const a=i*Math.PI*2/(r*3), g=group(0,0,0);
            g.rotation.y=a;
            tube([[0,.13,.4],[0,-.52,.635],[0,-1,.796]],.022,brass,g);
            ball(0,-.76,.737,.057,.115,.056,lit,g);
            if(!bell)cone(0,-1.1,.64,.018,.18,.54,shell,g);
        }
        if(bell){
            const clapper=group(0,-.75,0);
            ball(0,-.5,0,.203,.25,.2,brass,clapper);
            animate(t=>clapper.rotation.z=.47*Math.sin(3*t));
            ring(0,1.36,0,.19,.065,brass);
        }else{
            tube([[.81,-1.34,.37],[.81,.5,.39],[1.1,.63,.36],[1.35,.48,.4]],.043,brass);
            const lamp=group(1.32,.49,.4);
            ball(0,-.35,0,.145,.228,.145,lit,lamp);
            for (const y of [-.15,-.55]) cone(0,y,0,.21,.116,.124,brass,lamp);
            animate(t=>lamp.rotation.z=.3*Math.sin(t*2.7));
        }
    }
    // Each family grows a different organ or relic as its behavior changes.
    if(index===0 && r>=3){
        for(const s of sides){
            const cloak=group(s*.36,.21,-.18);
            for(let i=0;i<r-1;i++){
                const fold=group(0,0,-.09*i,cloak);
                fold.rotation.z=s*(.24+i*.17);
                ball(0,-.61,0,.21,.76,.13,i%2?0x17586a:0x226f75,fold);
                cone(0,-1.31,0,0,.122,.43,metal(0x42ae97),fold);
            }
            animate(t=>cloak.rotation.x=.19*Math.sin(t*2+s));
        }
        if(r>=4){
            const staff=group(-.84,-.11,.48);
            cone(0,0,0,.046,.046,2.37,brass,staff);
            ring(0,1.07,0,.219,.046,brass,staff);
            ball(0,1.07,0,.13,.2,.13,lit,staff);
            if(r===5)for(const s of sides)tube([[0,1,0],[s*.28,1.17,0],[s*.23,1.48,0]],.04,brass,staff);
        }
    }
    if(index===1 && r>=3){
        for(const s of sides){
            const tail=group(s*.14,-.21,-.18);
            for(let k=0;k<r-2;k++){
                const x=s*(.59+.21*k);
                tube([[0,0,0],[x,-.71,.16],[x*.85,-1.36,.16]],.033,brass,tail);
                ball(.85*x,-1.39,.16,.113,.24,.063,k%2?lit:shell,tail);
            }
            animate(t=>tail.rotation.z=.17*Math.sin(2*t+s));
        }
    }
    if(index===2 && r>=3){
        for(const s of sides){
            ball(.71*s,.32,.22,.36,.44,.79,metal(0x21214c));
            for(let k=0;k<r-2;k++){
                const z=.53-k*.4;
                cone(.89*s,.67,z,.14,.026,.54,brass).rotation.z=-s*.46;
                ball(s*1.05,.35,z,.046,.095,.083,lit);
            }
        }
        if(r===5){
            cone(0,1,0,.53,.48,.56,metal(0x535187));
            for(let i=0;i<8;i++){
                const a=i*Math.PI/4;
                cone(.46*Math.cos(a),1.3,.46*Math.sin(a),.114,.114,.32,brass);
            }
            ball(0,1.35,0,.21,.35,.21,lit);
        }
    }
    if(index===4 && r>=3){
        for(const s of sides){
            ball(.54*s,.28,0,.355,.26,.322,metal(0xb46a30));
            cone(.64*s,.52,0,.147,0,.41,brass).rotation.z=-s*.45;
            const gauntlet=group(.77*s,-.29,.35);
            ball(0,0,0,.29,.47,.17,metal(0x53213e),gauntlet);
            ring(0,0,.16,.257,.035,brass,gauntlet).scale.y=1.61;
            ball(0,0,.18,.081,.19,.062,lit,gauntlet);
            if(r>=4){
                const chime=group(s*1.12,.46,-.16);
                ring(0,0,0,.14,.035,brass,chime);
                cone(0,-.31,0,.237,.102,.388,brass,chime);
                ball(0,-.56,0,.076,.104,.076,lit,chime);
                animate(t=>chime.rotation.z=s*.31*Math.sin(t*4));
            }
        }
        if(r===5)for(let i=-2;i<=2;i++) {
            const h=.75-.16*Math.abs(i);
            cone(i*.21,1.2+h*.5,0,.141,.012,h,brass).rotation.z=-i*.23;
        }
    }
    if(index===3 && r>=3){
        for(const s of sides){
            const stream=group(.16*s,-.25,.1);
            for(let i=0;i<r-1;i++){
                const x=s*(.46+i*.22);
                tube([[0,0,0],[x,-.6,.12],[x*.8,-1.04,.19],[x*1.25,-1.31,.14]],.021,lit,stream);
                ball(x*1.25,-1.31,.14,.074,.146,.081,lit,stream);
            }
            animate(t=>stream.rotation.z=.21*Math.sin(2*t+s));
        }
    }
    if(index===3 && r>=4){
        const halo=group(0,.44,-.51);
        ring(0,0,0,1.09,.029,brass,halo);
        for(let i=0;i<r*2;i++){
            const a=i*Math.PI/r;
            cone(1.16*Math.sin(a),1.16*Math.cos(a),0,.067,0,r===5?.42:.21,r===5?lit:brass,halo).rotation.z=-a;
        }
        animate(t=>halo.rotation.z=t*.18);
    }
}
for(let i=0;i<5;i++)models[33+i]=(h,r)=>r===1&&i!==2?native(h,i):next(h,r,i);
})();
