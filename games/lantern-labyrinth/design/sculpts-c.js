/* Turntable studies 23–32. +Z is the face and +Y is up. */
(() => {
'use strict';
const {sin,cos,PI} = Math, tau = 2*PI;
const sides = [-1,1], onCircle = (n,fn) => {
    for(let i=0;i<n;i++) fn(i*tau/n,i);
};
const gold=0xf4ae50, ivory=0xffefca, ink=0x160f27, copper=0xa74936;
const orb=(h,x,y,z,s,tint,parent)=>h.ball(x,y,z,s,s,s,tint,parent);
function collar(h,y,r,thickness,tint,parent) {
    const o = h.ring(0,y,0,r,thickness,tint,parent);
    o.rotation.x=PI/2;
    return o;
}
// Bend a tapered lens along its midrib. Each feather has a convex back
// and a swept tip so the wing is legible from both sides.
function blade(h,parent,x,y,z,length,width,sweep,bow,tint) {
    const o=h.ball(x,y,z,1,1,1,tint,parent);
    const g=o.geometry=o.geometry.clone(), p=g.attributes.position;
    for(let i=0; i<p.count; i++) {
        const u=(p.getY(i)+1)*.5;
        p.setXYZ(i, p.getX(i)*width*(1.4-1.1*u)+sweep*u*u, length*u,
            p.getZ(i)*width*.34 + bow*u*u);
    }
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return o;
}
function flame(h,parent,x,y,z,s) {
    const f=h.group(x,y,z,parent);
    blade(h,f,0,0,0,.72,.18,.11,-.09,h.glow(0xff6928));
    blade(h,f,0,.01,.09,.52,.123,-.02,.04,h.glow(0xffcf46));
    blade(h,f,0,.01,.162,.29,.074,.025,.018,h.glow(ivory));
    h.animate(t=>{
        f.rotation.z=.14*sin(6*t+x*12)+.07*sin(13*t);
        f.scale.set(s,s*(1+.09*sin(t*9+y)),s);
    });
    f.scale.setScalar(s);
}
window.monsterSculpts=window.monsterSculpts||{};
Object.assign(window.monsterSculpts,{
    // Rust Kite. The leading edges are old copper, with deeply overlapping
    // primary feathers, a barbed keel and weighted streaming tail plumes.
    23(h,r) {
        const body=h.group(0,0,0), trim=h.metal(gold);
        const plum=0x542336;
        h.ball(0,0,0,.43,.53,.47,plum,body);
        h.ball(0,0,.23,.37,.43,.33,copper,body);
        h.ring(0,0,.522,.245,.043,trim,body);
        h.eye(0,0,.57,.205,body);
        h.cone(0,-.36,.36,.01,.145,.38,trim,body).rotation.x=-.35;
        for(const d of sides){
            const wing=h.group(.21*d,.03,0,body);
            const n=3+r;
            for(let i=0;i<n;i++) {
                const u=i/(n-1), len=1.93-.88*u;
                const vane=blade(h,wing,d*i*.055,-.13*u,-i*.05,len,.23-.03*u,d*.16,-.28,
                    i===0?trim:[0xd54831,0xff8549,0x8d2636,plum][i%4]);
                vane.rotation.z=-d*(.87+1.11*u);
                if(i%2===1) {
                    const socket=h.group(0,0,0,wing);
                    socket.position.copy(vane.position);
                    socket.rotation.z=vane.rotation.z;
                    h.ball(0,len*.52,.008,.088,.16,.06,trim,socket);
                    h.ball(.01*d,len*.52,.042,.052,.113,.045,plum,socket);
                }
            }
            blade(h,body,d*.1,.2,.21,.53,.125,.11*d,-.32,trim).rotation.z=-d*.36;
            const tail=h.group(.17*d,-.31,-.1,body);
            h.tube([[0,0,0],[.43*d,-.26,-.48],[.31*d,-.62,-.82],[.5*d,-1,-1.14]],.035,trim,tail);
            blade(h,tail,.5*d,-1,-1.14,.54,.14,d*.14,-.2,copper).rotation.z=PI;
            h.animate(t=>{wing.rotation.z=d*.32*sin(t*3);tail.rotation.x=.32*cos(3*t+d);});
        }
        h.animate(t=>{ body.rotation.z=.23*sin(t*1.3); body.rotation.y=.24*cos(t*1.3); });
    },

    // Gutter Pearls. The satellite shells move in depth, with a rolling
    // inward tide and a different centre of mass for each half of the swarm.
    24(h,r) {
        const deep=h.metal(0x165b98), light=h.glow(0x82eaff), gleam=h.glow(ivory);
        function pearl(s,eye,blue) {
            const body=h.group(0,0,0);
            orb(h,0,0,0,s,blue,body);
            h.ball(-s*.38,s*.56,s*.69,s*.19,s*.09,s*.1,gleam,body).rotation.z=.55;
            if(eye) {
                h.ring(0,0,.91*s,.48*s,.046*s,light,body);
                h.eye(0,0,.97*s,.4*s,body);
            }
            return body;
        }
        const n=[0,1,2,15,22,29][r];
        for(let i=0;i<n;i++){
            const core=i===0||r===2;
            const s=core ? .58 : .285-.12*i/n;
            const body=pearl(s,core||r===5&&i%5===0,core?deep:i%4===0?h.metal(gold):i%2?0x2fa8da:0x92e5ed);
            function drift(t) {
                if(r===2) {
                    body.position.set((i?1:-1)*(.74+.22*cos(t*3)),.14*sin(t*3+i*PI),.16*cos(t*2+i*PI));
                } else if(!core){
                    const a=i*2.39996+t*.49;
                    const radius=(.65+.68*i/n)*(1+.21*sin(2.4*t-.2*i));
                    const surge=r===4?Math.max(0,sin(t*1.6))*.4:0;
                    body.position.set(radius*cos(a)+(i%2?surge:-surge),radius*sin(a)*.86+.08*cos(5*t+i),.42*sin(3*a+i));
                }
            }
            drift(0); h.animate(drift);
        }
        if(r===5) {
            for(let i=0;i<2;i++) {
                const orbit=h.ring(0,0,-.23,1.66-i*.12,.025,i?light:h.metal(gold));
                orbit.rotation.x=.42;
                h.animate(t=>orbit.rotation.z=t*.25+i);
            }
        }
    },

    25(h,r) {
        const brass=h.metal(gold), grape=h.metal(0x7761aa), light=h.glow(0xe1afff);
        const n=[0,1,2,7,9,11][r], width=.33*n+.34;
        h.ball(0,-1,0,width*.56,.28,.58,0x382848);
        h.ball(0,-1.1,0,width*.55,.095,.6,brass);
        if(r>=4) for(const d of sides){
            h.tube([[d*width*.49,-1,-.2],[d*width*.49,.66,-.2],[d*width*.35,1.21,-.18],[0,1.68,-.14]],.06,brass);
            if(r===5) blade(h,h.root,d*width*.48,.25,-.17,.94,.15,d*.26,.12,brass);
        }
        for(let i=0;i<n;i++) {
            const step=i-(n-1)*.5;
            const pipe=h.group(step*.33,-.93,-.025*step*step);
            const height=2.07-Math.abs(step)*.214;
            h.cone(0,height*.5,0,.128,.149,height,grape,pipe);
            h.cone(0,height+.03,0,.15,.163,.09,brass,pipe);
            h.cone(0,height+.08,0,.13,.132,.01,ink,pipe);
            for(const y of [.13,height-.46,height-.38]) collar(h,y,.143,.022,brass,pipe);
            h.ball(0,height-.19,.141,.082,.133,.03,ink,pipe);
            const note=h.ball(0,height-.2,.156,.043,.09,.026,light,pipe);
            if(i%2===0||r===2) h.eye(0,height-.63,.148,.099,pipe);
            if(r===5) blade(h,pipe,0,height+.09,-.1,.3,.087,0,-.09,brass);
            h.animate(t=>{
                const sound=.5+.5*sin(3*t-step);
                pipe.scale.y=.97+.12*sound;
                note.scale.y=.015+.1*sound;
            });
        }
        if(r>=4) { h.ring(0,1.55,0,.21,.04,brass); h.eye(0,1.55,0,.127); }
    },

    26(h,r) {
        const moss=0x739c40, bark=0x4c3022, fur=0x364c2a, bone=0xffdda1;
        const head=h.group(0,.16,.46);
        h.ball(0,-.15,-.24,.73,.73,1.05,fur);
        for(const d of sides) {
            for(const z of [-.78,.16]){
                h.cone(d*.43,-.85,z,.132,.222,.86,bark);
                h.ball(d*.43,-1.23,z+.05,.2,.16,.23,ink);
            }
            h.eye(.24*d,.02,.58,.115,head);
            blade(h,head,.43*d,.03,.05,.61,.16,.02,-.1,moss).rotation.z=-d*1.96;
            const curl=[[.38,.31,0],[.85,.61,-.16],[1.25,.28,-.04],[1.19,-.15,.22],[.94,-.17,.37],[.81,.14,.4]];
            h.tube(curl.map(([x,y,z])=>[d*x,y,z]),.174,bone,head);
            h.cone(.81*d,.34,.4,.171,.005,.45,bone,head);
            for(let i=0;i<r+2;i++) {
                const a=PI*i/(r+1);
                blade(h,head,d*(.83+.43*cos(a)),.22+.37*sin(a),0,.26+.23*sin(i*5)**2,.128,.09*d,-.14,i%2?moss:0xadc34e).rotation.z=d*(a-PI/2);
            }
            for(let i=0;i<4;i++) {
                const root=h.group(.19*d,.38,-.21*i);
                blade(h,root,0,0,0,.55,.235,d*.13,-.42,i%2?moss:fur).rotation.z=-d*(.44+i*.14);
            }
            h.ball(d*.108,-.34,.854,.047,.055,.036,ink,head);
        }
        h.ball(0,0,0,.59,.63,.6,bark,head);
        h.ball(0,-.28,.51,.35,.29,.34,0xc38652,head);
        h.ball(0,-.34,.792,.194,.102,.08,0x41302c,head);
        blade(h,head,0,.16,.55,.59,.162,0,-.25,0xbdce68);
        h.animate(t=>head.rotation.x=.09+.41*Math.max(0,sin(t*2))**4);
    },

    27(h,r) {
        const silver=h.metal(0xc4dfed), goldEdge=h.metal(gold);
        const spiral=h.group(0,0,0);
        orb(h,0,0,0,.35,0x433b68);
        h.eye(0,0,.332,.225);
        h.ring(0,0,.29,.29,.044,silver);
        const line=[];
        for(let i=0;i<=48;i++){
            const a=i*.252, d=.42+i*.02;
            const p=[cos(a)*d,sin(a)*d,.15*sin(a*2)];
            line.push(p);
            if(i%2===0) {
                const crystal=h.cone(...p,.059,.003,.115+i*.002,i%8?silver:h.glow(ivory),spiral);
                crystal.rotation.z=a-PI/2;
            }
        }
        h.tube(line,.02,goldEdge,spiral);
        const quill=h.group(...line.at(-1),spiral);
        quill.rotation.z=-.43;
        blade(h,quill,0,.12,0,1.18,.238,.11,-.15,ivory);
        h.tube([[0,0,0],[0,.63,.085],[.1,1.28,-.13]],.025,goldEdge,quill);
        for(const d of sides) for(let i=0;i<5;i++){
            const y=.29+i*.144;
            h.tube([[0,y,.08],[d*.135,y+.14,.038]],.013,silver,quill);
        }
        h.animate(t=>spiral.rotation.z=t*.57);
    },

    28(h,r) {
        const wax=0xffd58e, brass=h.metal(gold), robe=0xb65b29;
        for(const d of r===1?[0]:sides) {
            const doll=h.group(d*.72,0,0);
            h.ball(0,-.93,0,.56,.101,.53,wax,doll);
            h.cone(0,-.45,0,.46,.255,1.04,robe,doll);
            collar(h,-.81,.437,.045,brass,doll);
            h.cone(0,.286,0,.35,.354,.63,wax,doll);
            collar(h,.62,.286,.085,ivory,doll);
            h.cone(0,.7,0,.036,.027,.23,ink,doll);
            flame(h,doll,0,.753,0,1);
            h.eye(0,.28,.358,.157,doll);
            onCircle(9,(a,i)=>{
                const depth=.08+.13*sin(i*4)**2;
                h.ball(.305*sin(a),.59-depth*.44,.305*cos(a),.074,depth,.069,ivory,doll);
            });
            for(const side of sides){
                blade(h,doll,.26*side,0,0,.62,.134,.123*side,.17,wax).rotation.z=-side*2.57;
                if(r>2) blade(h,doll,.28*side,.02,0,.57,.112,0,.05,brass).rotation.z=-side*1.18;
                if(r===5) flame(h,doll,.36*side,.65,0,.55);
            }
            if(r>=4) h.ring(0,.58,-.156,.54,.029,brass,doll);
            h.animate(t=>{
                const a=t*1.46;
                doll.position.set(d*.72*cos(a),.041*sin(5*t+d),d*.72*sin(a));
                doll.rotation.z=.085*cos(a*2+d);
            });
        }
        if(r>=4){
            const ribbon=h.tube([[-.72,.1,0],[0,-.5,0],[.72,.1,0]],.034,h.glow(0xff7534));
            h.animate(t=>ribbon.rotation.y=-1.46*t);
        }
    },

    29(h,r) {
        const brass=h.metal(0xaf6f57), rose=0xd33378, gum=0x6a1746;
        const flower=h.group(0,0,0);
        flower.rotation.x=-.44;
        h.ball(0,0,-.29,1.15,1.15,.2,h.metal(0x392840),flower);
        h.ring(0,0,-.24,1.094,.081,brass,flower);
        h.ring(0,0,-.03,.84,.215,gum,flower);
        h.ball(0,0,-.01,.71,.71,.11,ink,flower);
        h.eye(0,0,.15,.124+r*.031,flower);
        onCircle(6+2*r,(a,i)=>{
            const base=h.group(0,0,0,flower);
            base.rotation.z=a;
            const lip=h.group(0,.843,.12,base);
            h.ball(0,0,0,.193,.231,.218,i%2?rose:0xa42d62,lip);
            const tooth=h.cone(0,-.225,.133,.005,.122,.41+r*.063,r===5?gold:ivory,lip);
            tooth.rotation.x=-.38;
            if(i%2===0) {
                blade(h,lip,0,0,-.108,.54,.154,.13,.24,rose);
                orb(h,0,.112,.178,.055,h.glow(0xff8eae),lip);
            }
            if(r>=4) h.cone(0,.693,.39,.061,.007,.32,ivory,base).rotation.x=2.26;
            h.animate(t=>lip.rotation.x=-.41-.65*sin(t*3+2.7*cos(a)));
        });
    },

    30(h,r) {
        const bronze=h.metal(gold), mint=h.metal(0x6df4c0), enamel=0x1a6867;
        const turns=2+r;
        const spring=h.group(0,-1,0), head=h.group(0,.64,0);
        h.cone(0,-1,0,.57,.49,.19,enamel);
        collar(h,-1.08,.56,.049,bronze);
        const helix=[];
        for(let i=0;i<=turns*12;i++){
            const a=i*tau/12;
            helix.push([.39*cos(a),1.61*i/(turns*12),.39*sin(a)]);
        }
        h.tube(helix,.059,mint,spring);
        if(r>=4) orb(h,0,.85,0,.21,h.glow(0xffbb41),spring);
        orb(h,0,.22,0,.487,enamel,head);
        collar(h,0,.435,.073,bronze,head);
        h.ring(0,.21,.417,.243,.057,bronze,head);
        h.eye(0,.21,.48,.182,head);
        for(const d of sides){
            orb(h,d*.458,.19,0,.139,bronze,head);
            for(let i=0;i<r-1;i++){
                blade(h,head,.437*d,.2,-i*.048,.57+i*.054,.113,.084*d,-.22,i%2?bronze:mint).rotation.z=-d*(1.36-i*.28);
            }
        }
        if(r===5) for(const d of sides) {
            const link=h.ring(.148*d,.877,0,.149,.041,bronze,head);
            link.rotation.y=.35;
        }
        h.animate(t=>{
            const factor=.56+.68*((1+sin(3.5*t))*.5)**2;
            spring.scale.y=factor;
            head.position.y=-1+1.61*factor;
            head.rotation.y=.31*cos(t*3.5);
        });
    },


    // Hearth bats. A wrapped pup opens its wings, then trades broad membranes
    // for swept diving wings and finally a streaming solar mantle.
    31(h,r) {
        const {group,ball,eye,cone,animate,glow}=h;
        const fur=[0,0x534365,0x50355d,0x35214c,0x211a40,0x371947][r];
        const silk=[0,0x965472,0xcc5660,0xe46d32,0x982f51,0xff9b29][r];
        const fire=glow(r===5?0xffef92:0xff792a);
        const body=group(),face=group(0,.28,.16,body);
        const size=[0,1.32,1.06,1,.91,1.04][r];
        face.scale.setScalar(size);
        ball(0,-.16,0,.39,.58,.37,fur,body);
        ball(0,-.17,.22,.29,.44,.21,silk,body);
        ball(0,0,0,.47,.41,.39,fur,face);
        ball(0,-.13,.32,.24,.15,.21,0xe5a271,face);
        ball(0,-.07,.516,.115,.074,.068,ink,face);
        for(const d of sides){
            const ear=group(.26*d,.16,0,face);
            ear.rotation.z=-d*(r===2?.86:r===4?.18:.54);
            const len=r===2?.91:r===1?.44:.66;
            blade(h,ear,0,0,0,len,.24,.08*d,-.14,fur);
            blade(h,ear,0,.046,.058,len*.8,.137,.05*d,-.094,silk);
            eye(.212*d,.023,.336,r===1?.128:.104,face);
            if(r>=3){
                blade(h,face,.08*d,.09,.365,.42,.068,.11*d,-.21,fire).rotation.z=-d*1.25;
                cone(.119*d,-.24,.421,.002,.042,.14,ivory,face);
            }
            const wing=group(.29*d,.01,0,body);
            wing.scale.x=d;
            const angle=[0,-1.94,.04,-.26,.38,.67][r];
            const span=[0,.83,1.12,1.56,1.94,1.73][r], peak=r===4?.28:.69;
            // Curved membrane panels share ribs at their scalloped tips.
            const wrist=[span*.54,peak,0];
            const tips=[[span,r===4?-.81:.26,-.22],[span*.77,-.38,-.28],[span*.48,-.64,-.25],[.07,-.51,0]];
            const shape=new h.THREE.Shape();
            shape.moveTo(0,0);shape.quadraticCurveTo(span*.24,peak*.86,...wrist.slice(0,2));
            shape.quadraticCurveTo(span*.85,peak+.14,span,tips[0][1]);
            for(let i=1;i<4;i++){
                const [x,y]=tips[i], [px,py]=tips[i-1];
                shape.quadraticCurveTo((px+x)*.5,(py+y)*.5+.42,x,y);
            }
            shape.closePath();
            const web=ball(0,0,0,1,1,1,silk,wing);
            web.geometry=new h.THREE.ShapeGeometry(shape,6);
            // Back surface also survives the field rig's single-sided bake.
            const back=new h.THREE.Mesh(web.geometry.clone(),web.material);
            back.geometry.index.array.reverse();back.geometry.computeVertexNormals();wing.add(back);
            h.tube([[0,0,0],[span*.24,peak*.74,0],wrist,[span*.83,peak-.02,0],[span,tips[0][1],0]],.055,fur,wing);
            for(const [x,y] of tips.slice(1)){
                h.tube([wrist,[(x+wrist[0])*.5,(peak+y)*.5,.042],[x,y,0]],.026,r===5?fire:fur,wing);
            }
            cone(wrist[0],peak+.075,0,.052,0,.204,ivory,wing);
            if(r>=4)blade(h,body,.13*d,-.39,0,r===5?1.36:.72,.135,.2*d,-.36,silk).rotation.z=d*2.63;
            if(r===5)flame(h,wing,wrist[0],peak,0,.68);
            animate(t=>{
                wing.rotation.z=d*(angle+.095*sin(t*4));
                wing.rotation.y=-d*(r===1?.54:.61*sin(t*(r===2?8:r===4?2.2:4)));
            });
        }
        if(r===5)h.ring(0,.36,-.32,.85,.034,fire,body);
        if(r>=3)flame(h,body,0,-.54,.41,.58);
        animate(t=>{body.position.y=.093*sin(t*4);face.rotation.z=.14*sin(t*2);});
    },

    32(h,r) {
        const purple=0x3b255d, trim=h.metal(0xfdbe6d), lilac=h.glow(0xefa4ff);
        h.ball(0,-.52,0,1.17,.523,.683,purple);
        for(let i=0;i<3;i++){
            const rim=collar(h,-.26-.22*i,1.14-.068*i,.052,i===1?0x9960ca:trim);
            rim.scale.y=.59;
        }
        for(const d of sides){
            const branch=h.group(.8*d,-.48,0);
            h.tube([[0,0,0],[.44*d,.52,0],[.652*d,1.041,-.08],[.6*d,1.77,-.2]],.059,trim,branch);
            for(let i=0;i<3;i++){
                const side=i%2?d:-d;
                blade(h,branch,d*(.39+.113*i),.51+i*.34,0,.62,.091,.089*side,-.082,0xbe7cd3).rotation.z=-side*.62;
            }
            orb(h,.6*d,1.77,-.2,.085,lilac,branch);
        }
        for(let i=0;i<r+2;i++){
            const u=(i/(r+1)-.5)*2;
            const child=h.group(u*.91,0,0);
            for(let j=0;j<5;j++) {
                const point=h.group(0,0,0,child);
                point.rotation.z=j*tau/5;
                h.cone(0,.22,0,.106,.004,.22,trim,point);
            }
            orb(h,0,0,0,.22,i%2?0x7260bf:0x8b54a4,child);
            const lid=h.group(0,0,.212,child);
            h.eye(0,0,0,.1,lid);
            const float=t=>{
                child.position.y=.46-.39*u*u+.085*sin(t*3-i);
                child.position.z=.18*cos(i*PI);
                child.rotation.z=.15*sin(t*2-i);
                lid.scale.y=.055+.945*Math.min(1,Math.max(0,3*sin(t*2-i*.6)+1.2));
            };
            float(0); h.animate(float);
        }
    }
});
})();

