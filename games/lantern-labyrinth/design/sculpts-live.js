// Rank I is the actual dungeon rig, including its original topology and colors.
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
        ball(0,0,0,.92,.71,1.03,ink);
        for(let i=0;i<r+1;i++){
            const z=.7-i*1.51/r;
            ball(0,.29,z,.94-.23*Math.abs(z),.59,.39,shell);
            tube([[-.7,.23,z+.15],[0,.88,z+.16],[.7,.23,z+.15]],.03,brass);
        }
        for(const s of sides){
            for(let i=-1;i<=1;i++){
                const leg=group(.52*s,0,i*.57);
                tube([[0,0,0],[s*.67,.19,.19*i],[s*.94,-.72,i*.34]],.085,metal(shell),leg);
                ball(.68*s,.18,.19*i,.14,.14,.14,brass,leg);
                animate(t=>leg.rotation.x=.12*Math.sin(3*t+i*2+s));
            }
            tube([[s*.4,-.25,.7],[s*.76,-.29,1.36],[s*.32,.22,1.55]],.112,brass);
            eye(.29*s,.15,1,.12);
            if(r>=4) cone(.45*s,.9,.03,.17,.01,.78,brass).rotation.z=-.33*s;
        }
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
for(let i=0;i<5;i++)models[33+i]=(h,r)=>r===1?native(h,i):next(h,r,i);
})();
