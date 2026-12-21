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
// The guardian is a cast bell suspended under a yoke. Six bronze tags
// echo the lights over the stairs. As it grows, it trades its travelling
// hood for cheek guards, tuning forks, then a rose window from the belfry.
function keeper(h,r){
    const {THREE:T,ball,eye,group,ring,tube,metal,glow,surface,animate}=h;
    const {sin,cos,PI}=Math;
    const smooth=T.MathUtils.smoothstep;
    const bronze=metal(0xe89547),brass=metal(0xffd776),shadow=metal(0x542643);
    const jewel=[,,0xff9034,0xf990fb,0x6ff5fb,0xffeb67][r],light=glow(jewel);
    const enamel=[,,0x9d3041,0x593389,0x195b70,0x733563][r];
    const yoke=group(),helm=group(0,.944,0,yoke),pendulum=group(0,-.55,0,yoke);
    yoke.name='Belfry';
    helm.name='Mask';
    pendulum.name='Clapper';
    // Turn a profile in alternating bands of hammered metal and enamel.
    // Bake the fluting and rubbed shoulders directly into the same surface.
    function lathe(profile,parent,flutes=8){
        const n=h.field?24:72;
        const geometry=new T.LatheGeometry(profile.map(([y,radius])=>new T.Vector2(radius,y)),n);
        const {position}=geometry.attributes;
        const color=new Float32Array(position.count*3);
        const swatches=profile.map(row=>new T.Color(row[2]).convertSRGBToLinear());
        for(let k=0;k<=n;k++){
            const a=k*2*PI/n;
            for(let i=0;i<profile.length;i++){
                const j=k*profile.length+i;
                const d=cos(flutes*a);
                const rib=1+(profile[i][3]||0)*d;
                position.setX(j,position.getX(j)*rib);
                position.setZ(j,position.getZ(j)*rib);
                const value=.97+.15*d+.06*cos(a*17+i*2)+.07*sin(a*7-2*i);
                const c=swatches[i];
                color[3*j]=c.r*value;
                color[3*j+1]=c.g*value;
                color[3*j+2]=c.b*(.38+.66*value);
            }
        }
        geometry.computeVertexNormals();
        geometry.setAttribute('color',new T.BufferAttribute(color,3));
        const part=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,metalness:.36,roughness:.38}));
        parent.add(part);
        return surface(part,'metal');
    }
    function drop(g,x,y,z,w,l,tint){
        const cut=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({
            color:new T.Color(tint).convertSRGBToLinear(),roughness:.35,metalness:.23
        }));
        cut.position.set(x,y,z);
        cut.scale.set(w,l,w*.65);
        g.add(cut);
        return cut;
    }
    // The warm inner lip is visible from underneath when the clapper swings.
    lathe([[-1.05,.09,0x2f122d],[-1.105,.756,0x7d313b],[-1.08,.831,0xf99c45],
        [-1.015,.851,0xffdd79],[-.968,.842,0xd97632],[-.941,.777,0x502236],
        [-.878,.729,0x3e203d],[-.854,.715,0xffc464],[-.786,.694,0xb45638],
        [-.749,.661,0x361831],[-.704,.657,enamel,.038],[-.23,.536,enamel,.05],
        [.061,.494,0x34203a,.03],[.118,.49,0xf99842],[.155,.522,0xffdf78],
        [.205,.508,0x843943],[.369,.391,0x402041],[.381,0,0x2e1a35]],yoke,6);
    for(let k=0;k<6;k++){
        const tag=group(0,0,0,yoke);
        tag.rotation.y=k*PI/3;
        drop(tag,0,-.331,.598,.115,.32,0xc76b38);
        drop(tag,0,-.307,.648,.073,.161,jewel);
        drop(tag,0,-.81,.715,.065,.058,0xffcb71);
    }
    surface(ball(0,-.555,0,.085,.53,.089,bronze,pendulum),'metal');
    surface(ball(0,-.746,0,.212,.245,.212,brass,pendulum),'metal');
    ball(0,-.769,.163,.079,.099,.056,light,pendulum);
    // A deeply recessed mask keeps the optics legible in torchlight.
    surface(ball(0,-.123,0,.49,.472,.453,metal(ink),helm),'shell');
    lathe([[-.36,.15,0x331534],[-.17,.43,0x76353d],[-.125,.423,0xffcd6d],
        [-.083,.39,0xcd773d],[-.05,.31,0x51233a]],group(0,.457,0,yoke));
    const crown=lathe([[.106,.38,0x421e39],[.124,.658,0x46203b],[.162,.677,0xffd15d],
        [.22,.566,0xd77830],[.296,.452,0x844339,.037],[.339,.401,0xcf673b],
        [.408,.24,0xffd677],[.428,.225,0x8c3f33],[.439,.09,0xd89844],[.43,0,0x67263a]],helm);
    crown.name='Cowl';
    drop(helm,0,.153,.643,.086,.149,0xffcb6d);
    drop(helm,0,.158,.685,.056,.085,jewel);
    for(const s of sides){
        const mask=group(s*.22,-.034,.403,helm);
        mask.rotation.y=s*.23;
        const rim=ring(0,0,.039,.171,.026,bronze,mask);
        rim.scale.y=1.055;
        eye(.001*s,0,.045,.146,mask);
        const fin=drop(helm,s*.451,-.105,.192,.128,.298,0xf5ac50);
        fin.rotation.z=-s*.23;
        fin.rotation.y=s*.3;
    }
    if(r<4)ring(0,.439,0,.102,.033,brass,helm);
    if(r===3){
        for(const s of sides){
            const plate=drop(helm,s*.554,.085,.067,.184,.541,0x773a87);
            plate.rotation.z=-s*.45;
            drop(helm,s*.59,.159,.197,.047,.313,jewel).rotation.z=-s*.45;
        }
    }
    const forks=[];
    let halo;
    if(r===4)for(const s of sides){
        const fork=group(.98*s,.25,-.23,yoke);
        fork.name='Tuning fork';
        forks.push({fork,s});
        fork.rotation.z=-s*.36;
        tube([[-.185,1.11,0],[-.176,.24,0],[0,.04,0],[.176,.24,0],[.185,1.11,0]],.054,brass,fork);
        drop(fork,0,.811,0,.092,.276,jewel);
        drop(fork,0,-.073,0,.118,.341,0x24758d);
    }
    if(r===5){
        halo=group(0,.38,-.65,yoke);
        halo.name='Rose window';
        ring(0,0,0,1.155,.059,brass,halo);
        ring(0,0,0,.89,.036,bronze,halo);
        for(let i=0;i<12;i++){
            const spoke=group(0,0,0,halo);
            spoke.rotation.z=i*PI/6;
            const pane=ring(0,.747,0,.185,.019,brass,spoke);
            pane.scale.y=2.13;
            drop(spoke,0,.91,0,.11,.214,i%2?0xcb4151:jewel);
        }
    }
    const arms=[];
    for(const s of sides){
        const arm=group(.507*s,.203,0,yoke);
        arm.name=s<0?'West striker':'East striker';
        const cuff=group(.118*s,-.538,0,arm);
        surface(ball(.075*s,-.208,0,.176,.343,.192,shadow,arm),'shell');
        surface(ball(.035*s,.032,0,.235,.19,.287,bronze,arm),'metal');
        drop(arm,.076*s,.044,.28,.067,.122,jewel);
        lathe([[-.14,.04,0x5e2542],[-.132,.206,0xd3753a],[-.066,.226,0xffc861],
            [-.012,.217,0x6d3040],[.16,.169,enamel],[.2,.195,0xffc967],[.23,.146,0xac5637]],cuff);
        surface(ball(0,-.195,.034,.189,.173,.197,brass,cuff),'metal');
        if(r>=3){
            const guard=drop(cuff,0,-.024,.226,.254,r===3?.522:.347,0xaa513b);
            guard.rotation.z=s*.12;
            drop(cuff,0,-.028,.333,.145,r===3?.333:.25,enamel);
            drop(cuff,0,.001,.421,.056,.143,jewel);
        }
        arms.push({s,arm,cuff});
    }
    animate((t,action,phase,m)=>{
        const walking=action==='locomotion',wind=action==='cast',release=action==='release';
        const turn=walking?m?.turn||0:0,side=walking?m?.side||0:0;
        const forward=walking?m?.forward||0:0;
        const step=walking?sin((m?.phase||0)*2*PI):0;
        const knock=action==='hit'?sin(PI*phase):0;
        const settle=action==='knockout'?smooth(phase,0,.94):0;
        const wake=wind?smooth(phase,0,.68):release?1-smooth(phase,0,.64):0;
        const shot=wind?smooth(phase,.79,1):release?1-smooth(phase,.25,.9):0;
        const word=m?.word;
        // Wide raised hands send an echo to the marked spot. The pair
        // fold inward to guard and spread low to send a wave along a lane.
        const echo=word==='echo',guard=word==='guard',low=word==='wave';
        const cross=word==='cross',outer=word==='outer',refrain=word==='Refrain';
        // A pair of raised strikers for fire, hooked arms to pull a tide,
        // a furnace held close to the chest, thorns spreading at the hem
        // and a downward blow for a fault. Each ends on the first pulse.
        const flame=word==='Soulfire',vine=word==='Briars',kiln=word==='Kiln';
        const tremor=word==='Fault',tide=word==='Undertow';
        const flare=wind?.16+.84*wake:release?wake:0;
        const lift=refrain?1.48:flame?2.69:vine?.88:kiln?.15:tremor?1.94:tide?1.31:
            echo?2.19:guard?.39:low?.58:outer?1.22:1.69;
        const strike=Math.max(0,lift*flare-(low||guard||vine||tide?.28:tremor?1.94:1.18)*shot);
        const tilt=refrain?.84:kiln?1.23:tremor?.64:vine?.15:tide?1.38:guard?1.62:low?.91:echo?.08:.24;
        for(const {fork,s} of forks){
            fork.rotation.z=-s*(.36+(low?.51:.17)*flare-.15*shot);
            fork.rotation.x=-.086*cos(t*1.8+s)+.24*flare;
        }
        if(halo){
            halo.rotation.z=.06*sin(t*.74)+flare*(outer?.64:.19);
            halo.scale.setScalar(1+(outer?.21:.046)*flare-.05*shot);
        }
        const weight=.027*sin(t*2.1)+.038*Math.abs(step);
        const lean=.024*sin(t*1.9)+step*.085;
        yoke.position.y=weight+(flame?.12:vine?-.217:-.107)*wake+(tremor?-.164:.144)*shot-.83*settle;
        yoke.rotation.set(.17*forward-.16*knock-.11*shot,.142*turn,lean+.19*side-.76*settle);
        helm.rotation.set(.037*cos(1.34*t)+.153*wake-.161*shot-.22*knock,
            .142*sin(t*.77)*(1-wake)+.29*turn,-lean*.84-.17*side);
        pendulum.rotation.set(.45*forward+.19*sin(t*2.9),0,.19*sin(t*2.36)-.35*side+1.11*wake-1.87*shot);
        for(const {s,arm,cuff} of arms){
            const swing=refrain?.6*shot:cross?(s===1?.47:-1.13)*flare:vine?s*.21*flare:tide?-.76*shot:0;
            arm.rotation.set(-.19-.073*sin(2*t+s)-.46*forward*step*s-.42*knock-.38*shot-tilt*flare,
                s*(.131+(kiln?-.72:tide?.63:guard?-.55:.23)*flare),s*(.195+.18*step+.12*cos(t*2.6+s)+strike+swing));
            cuff.rotation.set(-.038+.14*cos(2.6*t+s)+(kiln?1.18:tide?-.98:guard?1.55:-.32)*flare,.07*s,-s*.14*flare);
        }
    });
}
function next(h,r,index) {
    if(index===4)return keeper(h,r);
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
        cone(0,-.36,0,.79,.36,1.42,metal(shell));
        hoop(-1.04,.8);hoop(.21,.42);
        ball(0,.65,0,.49,.53,.46,ink);
        cone(0,1.06,0,.625,.25,.43,shell);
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
            cone(0,-1.1,.64,.018,.18,.54,shell,g);
        }
        tube([[.81,-1.34,.37],[.81,.5,.39],[1.1,.63,.36],[1.35,.48,.4]],.043,brass);
        const lamp=group(1.32,.49,.4);
        ball(0,-.35,0,.145,.228,.145,lit,lamp);
        for (const y of [-.15,-.55]) cone(0,y,0,.21,.116,.124,brass,lamp);
        animate(t=>lamp.rotation.z=.3*Math.sin(t*2.7));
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
