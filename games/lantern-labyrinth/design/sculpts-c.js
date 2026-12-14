/* Turntable studies 23–32. +Z is the face and +Y is up. */
(() => {
'use strict';
const {sin,cos,PI} = Math, tau = 2*PI;
// A cast stores energy. Keep the same silhouette on the first frame of
// the dash or discharge, then release it through the wing tips.
function load(a,p){
    return a==='cast'?p*p*(3-2*p):a==='release'||a==='dive'?(1-p)**3:0;
}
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
function blade(h,parent,x,y,z,length,width,sweep,bow,tint,finish) {
    const o=h.ball(x,y,z,1,1,1,tint,parent);
    // Paint on the straight feather so shafts and bars follow the bend.
    if(finish)h.surface(h.coat(o,finish.low,finish.high,finish.paint,true),finish.kind);
    else o.geometry=o.geometry.clone();
    const g=o.geometry, p=g.attributes.position;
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
// ShapeGeometry contains only the boundary. Split its triangles in the
// close-up study to give the membrane interior pigment samples. The field
// rig keeps the original outline, vertex budget and single draw.
function batWeb(h,shape){
    const g=new h.THREE.ShapeGeometry(shape,h.field?6:14);
    if(h.field)return g;
    const p=g.attributes.position,indices=[],vertices=[],steps=8;
    for(let k=0;k<g.index.count;k+=3){
        const a=g.index.getX(k),b=g.index.getX(k+1),c=g.index.getX(k+2);
        for(let j=0;j<=steps;j++){
            const row=vertices.length/3,n=steps-j;
            for(let i=0;i<=n;i++){
                const u=i/steps,v=j/steps,w=1-u-v;
                vertices.push(p.getX(a)*w+p.getX(b)*u+p.getX(c)*v,
                    p.getY(a)*w+p.getY(b)*u+p.getY(c)*v,0);
                const t=row+i;
                if(i<n)indices.push(t,t+1,t+n+1);
                if(i+1<n)indices.push(t+1,t+n+2,t+n+1);
            }
        }
    }
    g.setIndex(indices);
    g.setAttribute('position',new h.THREE.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new h.THREE.BufferAttribute(new Float32Array(vertices.length/3*2),2));
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    return g;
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
        // The flight plan changes with the outline. The dart folds down,
        // the glider levels out, the kite fans, the razor hooks back, and
        // the pennant rides high above a long, divided tail.
        const [base,tip,edge,shadow,sail,angle,fan,bend,trail,bodyWidth]=[
            [0x7693af,0xccedeb,0xe8c17a,0x233d62,.67,1.6,.67,-.15,.38,1.02],
            [0xf3ae3d,0xffda76,0xffefb4,0x734226,1.1,1.28,.49,.13,.43,.8],
            [0xd64930,0xff8b43,0xf6b149,0x542336,.99,.82,1.27,.17,1,1],
            [0x9052cf,0xd69bff,0xffe8b6,0x36205f,1.05,1.91,.94,-1.52,.82,.8],
            [0x138b88,0x5cf3ce,0xffce61,0x143454,1.08,.47,1.49,.5,1.44,1.19]
        ][r-1];
        const body=h.group(0,0,0),trim=h.metal(edge);
        const enamel=(x,y,z)=>{
            const patina=sin(13*x-9*y+2*sin(9*z))*cos(18*y+6*z);
            const rim=Math.exp(-175*(z-.62)**2);
            return .31*y+.23*patina+.64*rim-.48*Math.exp(-215*(z-.48)**2);
        };
        h.surface(h.coat(h.ball(0,0,0,.43*bodyWidth,r===1?.69:.52,.47,shadow,body),ink,base,enamel),'metal');
        h.surface(h.coat(h.ball(0,0,.23,.37*bodyWidth,.43,.33,base,body),shadow,tip,enamel),'metal');
        h.surface(h.ring(0,0,.522,.245,.043,trim,body),'metal');
        // A pale shaft, paired dark crossbars and dipped tips echo a
        // raptor's primary feathers. The brass leading blade wears at its lip.
        function pennon(i){
            return {kind:i?'feather':'metal',low:ink,high:i?edge:ivory,paint(x,y,z){
                const side=Math.abs(x),along=y-.3*side+.047*i;
                const shaft=Math.exp(-85*x*x);
                const bars=Math.exp(-66*(along-.18)**2)+.72*Math.exp(-126*(along-.53)**2);
                const grain=.058*cos(along*38+sin(z*9+i));
                if(!i)return .16*y+.41*side-.46*shaft+.24*grain;
                return .14*y+.54*shaft-.69*bars+.38*Math.max(0,5*(y-.8))+grain;
            }};
        }
        // A gimballed lens settles on its target ahead of the body. Keep
        // the two sprung copper shields outside the shared eye mechanism.
        const lens=h.group(0,0,.57,body);
        lens.name='Kite focus carriage';
        const iris=h.eye(0,0,0,.205,lens);
        iris.name='Kite aperture';
        const bezel=h.group(0,0,-.05,lens);
        for(let i=0;i<8;i++){
            const a=i*PI/4;
            const rivet=orb(h,.285*sin(a),.285*cos(a),-.025,.023,i%2?ink:gold,bezel);
            rivet.scale.z=.04;
        }
        if(r>=3){
            const band=h.ring(0,0,.012,.322,.014,h.glow(0x67eee0),bezel);
            band.scale.y=1.1;
        }
        // The silhouette evolves from a dart into a broad sail, then a
        // swept-back interceptor. Tuck the outer primaries before a dive.
        const tuck=(a,p)=>a==='dive'||a==='evade'?sin(PI*p):a==='knockout'?p:
            a==='hit'?.45*sin(PI*p):0;
        h.surface(h.cone(0,-.36,.36,.01,.145,.38,trim,body),'metal').rotation.x=-.35;
        for(const d of sides){
            const shield=h.group(0,d*.124,0,lens);
            shield.name='Aperture guard';
            h.surface(h.tube([[-.214,0,-.046],[-.131,.067*d,.081],[0,.101*d,.117],
                [.131,.067*d,.081],[.214,0,-.046]],.025,trim,shield),'metal');
            const wing=h.group(.21*d,.03,0,body);
            wing.name='Copper sail';
            // The inner vanes work in pairs, like the flaps of a glider.
            // Their sockets share the same hinge so the brass stays attached.
            const brake=h.group(0,0,0,wing),rudder=h.group(0,0,0,wing);
            brake.name='Kite brake';rudder.name='Kite rudder';
            const n=6;
            for(let i=0;i<n;i++) {
                const hinge=i<2?wing:i<4?brake:rudder;
                const u=i/(n-1), len=(r===1?1.62:1.96)-(r===4?1.36:.88)*u;
                const vane=blade(h,hinge,d*i*.055,-.13*u,-i*.05,len,r===5?.29:.235,d*bend*(1-.65*u),-.28,
                    [trim,tip,base,base,shadow,tip][i],pennon(i));
                vane.rotation.z=-d*(angle+fan*u);
                if(i===0&&r>=4){
                    const barb=blade(h,wing,d*.09,.16,.047,1.32,.121,d*.22,-.17,h.glow(tip));
                    barb.rotation.z=-d*(r===4?.95:.29);
                }
                if(i%2===1) {
                    const socket=h.group(0,0,0,hinge);
                    socket.position.copy(vane.position);
                    socket.rotation.z=vane.rotation.z;
                    const mid=d*bend*(1-.65*u)*.52*.52;
                    h.ball(mid,len*.52,-.018,.088,.16,.06,trim,socket);
                    h.ball(mid+.01*d,len*.52,.021,.052,.113,.045,shadow,socket);
                }
            }
            const crest=blade(h,body,d*.1,.2,.21,.53,.125,.11*d,-.32,trim,pennon(0));
            const tail=h.group(.17*d,-.31,-.1,body);
            tail.scale.set(r===1?.28:r===4?1.6:1,trail,trail);
            h.tube([[0,0,0],[.43*d,-.26,-.48],[.31*d,-.62,-.82],[.5*d,-1,-1.14]],.035,trim,tail);
            blade(h,tail,.5*d,-1,-1.14,.54,r===5?.235:.14,d*.14,-.2,base,pennon(2)).rotation.z=PI;
            h.animate((t,a,p,m)=>{
                const fold=tuck(a,p),prime=load(a,p);
                const move=a==='locomotion',turn=move?(m?.turn||0):0;
                const f=move?(m?.forward||0):0,side=move?(m?.side||0):0;
                const brakeLoad=Math.max(0,-f),speed=Math.max(0,f);
                const steer=.8*side+turn,inside=Math.max(0,d*steer);
                const gust=move?sin(tau*p):0;
                const flare=m?.word==='flock'||m?.word==='tail';
                const flick=a==='release'?sin(PI*p)*(1-p):0;
                const sweep=prime*(flare?-.46:m?.word==='dart'?.61:.24)-.3*flick;
                const recoil=a==='hit'?sin(PI*p):0;
                const scan=.014*sin(2.1*t+r*.36)*(1-prime);
                shield.position.y=d*(.124+scan+.034*prime-.036*fold);
                shield.rotation.x=d*(.07-.34*prime+.68*fold);
                crest.rotation.z=-d*(.36+.055*sin(1.8*t)+.23*prime+.51*recoil);
                crest.rotation.x=-.84*fold+.08*sin(3*t+d);
                // Hold the leading edge, trim the trailing vanes. The inside
                // sail spills lift and the opposite sail catches the air.
                wing.scale.x=sail*(1-.32*fold+.12*prime-.21*inside-.1*speed);
                wing.rotation.z=d*(.19*sin(3*t+d*.12)*(move?.22:1)-.52*fold-sweep+.26*brakeLoad+.075*gust);
                wing.rotation.y=d*(.11*cos(3*t)+.78*fold+.36*prime+.52*speed-.31*brakeLoad+.49*inside)+.24*turn;
                brake.rotation.y=d*(.18*speed-.45*brakeLoad+.24*inside+.26*fold-.09*gust);
                brake.rotation.z=d*(.13*f+.09*gust-.23*inside-.2*sweep);
                rudder.rotation.z=d*(.33*f-.37*inside-.53*sweep+.11*gust+.07*sin(t*4));
                rudder.rotation.y=d*(.38*speed-.57*brakeLoad+.31*fold+.24*prime)-.29*steer;
                tail.rotation.x=.29*cos(3*t+d)-.65*fold-.46*f+.12*gust;
                tail.rotation.y=.57*turn+.42*side+.1*sin(4*t+d);
                tail.rotation.z=.23*turn+d*(.13*sin(t*4)+prime*(flare?.73:.18)+.44*brakeLoad-.13*speed);
            });
        }
        h.animate((t,a,p,m)=>{
            const fold=tuck(a,p),prime=load(a,p),move=a==='locomotion';
            const side=move?(m?.side||0):0,turn=move?(m?.turn||0):0;
            const bank=side*.48+turn*.34;
            const strike=a==='release'?sin(PI*p)*(1-p):0;
            const arc=move?sin(tau*p):0;
            body.position.y=.075*sin(2.4*t)-.09*fold+.075*arc+.19*prime-.24*strike;
            body.position.z=-.18*prime+.28*strike;
            body.rotation.z=.15*sin(t*1.3)*(move?.22:1)-bank-.14*arc*turn+
                (m?.word==='bank'?.86:m?.word==='return'?-.76:m?.word==='tail'?-.51:.08)*prime;
            body.rotation.y=.24*cos(t*1.3)*(move?.17:1)*(1-prime)+.34*turn-.17*side;
            body.rotation.x=(move?(m?.forward||0)*.31:0)-.26*prime+.48*strike+(a==='hit'?-.52:.47)*fold;
            const recoil=a==='hit'?sin(PI*p):0;
            const scan=Math.tanh(3.4*sin(t*(2.1-r*.13))) *(1-prime)*(1-fold);
            lens.rotation.y=.14*scan+.22*bank+.24*turn;
            lens.rotation.x=.072*cos(1.18*t)*(1-prime)-.24*recoil+.11*fold;
            lens.position.z=.57+.048*prime-.048*fold;
            lens.rotation.z=-.72*body.rotation.z+.22*recoil;
            bezel.rotation.z=.28*scan+prime*PI*.5-.33*fold;
        });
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
        const fur=[0,0x534365,0x682e45,0x35214c,0x282556,0x633139][r];
        const silk=[0,0x965472,0xf9717b,0xe46d32,0x9b63fa,0xffbf3e][r];
        const fire=glow(r===5?0xffef92:0xff792a);
        const body=group(),face=group(0,.28,.16,body);
        const beat=t=>t*[0,3.8,8.2,6.5,3.75,4.8][r]+.22*sin(1.55*t);
        const fold=(a,p)=>a==='knockout'?Math.min(1,p*2):a==='hit'?.55*sin(PI*p):
            (a==='evade'||a==='dive'?.75*sin(PI*p):0)+.38*load(a,p);
        // Pups flutter twice per stride. Adults use a deep stroke and
        // hold the outer half of the wing extended during the glide.
        const flaps=r<3?2:1;
        // Field travel can jump several stride cycles during a fast dash.
        // Keep its wing clock continuous while the body changes direction.
        const cycleAt=(t,a,p)=>a==='locomotion'&&!h.field?tau*p*flaps:beat(t);
        const cry=(a,p,m)=>{
            if(m?.word==='dive'||m?.word==='bank')return 0;
            // Echo winds up with two throaty pulses. A spark is a short chirrup.
            const call=load(a,p);
            return m?.word==='echo'?call*(.7+.3*cos(4*PI*call)):m?.word==='spark'?call*call:call;
        };
        const puff=(a,p)=>a==='release'?sin(PI*p)*(1-p):0;
        const size=[0,1.32,1.06,1,.91,1.04][r];
        face.scale.setScalar(size);
        const plush=(x,y,z)=>.23*y-.1*z+.08*sin(x*24+3*sin(y*7+z))+.08*cos(22*z-9*y);
        const ruff=r===4?0xb6a3ff:0xf0a573;
        const mask=(x,y,z)=>{
            const a=Math.abs(x);
            const eyes=Math.exp(-11*((a-.45)**2+(y-.05)**2));
            const blaze=Math.exp(-21*(a-.19*Math.max(0,y))**2);
            const cheeks=Math.exp(-28*(y+.44-.29*a)**2);
            return plush(x,y,z)+Math.max(z,0)*(.59*blaze-.84*eyes+.54*cheeks);
        };
        h.surface(h.coat(ball(0,-.16,0,.39,.58,.37,fur,body),ink,ruff,plush),'fur');
        h.surface(h.coat(ball(0,-.17,.22,.29,.44,.21,silk,body),fur,ruff,
            (x,y,z)=>.63*z-.67*Math.abs(x)+.14*sin(13*(y-.4*Math.abs(x))),true),'fur');
        h.surface(h.coat(ball(0,0,0,.47,.41,.39,fur,face),ink,ruff,mask),'fur');
        const jaw=group(0,-.209,.3,face);
        jaw.name='Ember jaw';
        ball(0,-.04,.085,.147,.055,.118,ink,jaw);
        const throat=ball(0,-.032,.13,.1,.036,.074,fire,jaw);
        ball(0,-.073,.056,.149,.052,.131,0xbe7759,jaw);
        const muzzle=group(0,-.13,.32,face);
        muzzle.name='Hearth muzzle';
        h.surface(h.coat(ball(0,0,0,.24,.15,.21,0xe5a271,muzzle),fur,ivory,
            (x,y,z)=>.21*y-.43*Math.exp(-44*x*x)+.18*z,true),'fur');
        h.surface(ball(0,.06,.196,.115,.074,.068,ink,muzzle),'hide');
        // The nose twitches twice, then one ear turns to the source.
        const sniff=t=>Math.pow(Math.max(0,cos(2.04*t+.28*r)),6)*(.58+.42*cos(15.1*t));
        const listen=t=>Math.pow(Math.max(0,cos(2.04*t+.28*r-.63)),6);
        for(const d of sides){
            const ear=group(.26*d,.16,0,face);
            ear.rotation.z=-d*(r===2?.38:r===4?.77:.54);
            const len=r===2?1.06:r===1?.44:r===4?.54:.66;
            blade(h,ear,0,0,0,len,.24,.08*d,-.14,fur,{kind:'fur',low:ink,high:ruff,paint:plush});
            blade(h,ear,0,.046,.058,len*.8,.137,.05*d,-.094,silk,{
                kind:'membrane',low:fur,high:ruff,paint:(x,y,z)=>.34*y-.47*x*x+.13*cos(17*y-3*x*d)});
            const socket=eye(.212*d,.023,.336,r===1?.128:.104,face);
            socket.name='Hearth eye';
            const earRest=ear.rotation.z;
            ear.name='Listening ear';
            // Broad nostrils, pale cheek ruffs and the hooked hind claws.
            ball(.061*d,.07,.249,.025,.019,.016,0x180e20,muzzle);
            const cheek=group(.27*d,-.072,.25,face);
            cheek.name='Hearth cheek fan';
            for(let j=0;j<3;j++){
                const tuft=blade(h,cheek,.046*j*d,.036*j,-j*.036,
                    .21-.023*j,.064,.056*d,-.026,j===1?0xc68466:0x925268);
                tuft.rotation.z=d*(2.54-j*.28);
            }
            const foot=group(.131*d,-.56,.064,body);
            ball(0,0,0,.083,.11,.089,fur,foot);
            for(const x of [-.035,.035])cone(x,-.094,.033,.006,.027,.12,ivory,foot).rotation.x=-.42;
            animate((t,a,p,m)=>{
                const curl=fold(a,p);
                const hear=a==='idle'?listen(t)*(.62+.38*d*sin(t*1.02)):0;
                const turn=a==='locomotion'?(m?.turn||0):0;
                const call=load(a,p);
                const side=a==='locomotion'?(m?.side||0):0;
                const forward=a==='locomotion'?(m?.forward||0):0;
                const cycle=cycleAt(t,a,p);
                const hit=a==='hit'?sin(PI*p):0;
                ear.rotation.z=earRest+d*(.32*hear+.042*sin(t*4)-.46*curl+.2*call)+.23*turn;
                ear.rotation.x=.08+.27*hear-.91*curl+.24*call;
                ear.rotation.y=d*(.31*hear+.23*call)+turn*.32;
                cheek.rotation.z=d*(.11*sin(cycle-.49)+.34*call-.49*hit+.38*puff(a,p));
                cheek.rotation.y=d*(.42*curl-.22*hear);
                socket.position.y=.023+.012*hear-.012*hit;
                socket.rotation.y=-d*(.082+.073*call)+.083*turn;
                socket.rotation.x=.042*sin(t*3)+.081*curl;
                // Hook the feet forward to brake or sweep them behind the hips.
                foot.rotation.x=.37+.21*sin(cycle-.45)+curl+.65*forward+.25*d*turn;
                foot.rotation.z=-.41*side+d*(.18*Math.max(0,-forward)+.28*call);
            });
            if(r>=3){
                blade(h,face,.08*d,.09,.365,.42,.068,.11*d,-.21,fire).rotation.z=-d*1.25;
                cone(.119*d,-.24,.421,.002,.042,.14,ivory,face);
            }
            const wing=group(.29*d,.01,0,body);
            wing.scale.x=d;
            const angle=[0,-1.94,-.48,-.26,.56,.48][r];
            const span=[0,.83,1.04,1.56,1.94,1.73][r], peak=r===4?.28:.69;
            // Curved membrane panels share ribs at their scalloped tips.
            const wrist=[span*.54,peak,0];
            const tips=[[span,r===4?-1.14:.26,-.22],[span*.77,r===4?-.64:-.38,-.28],[span*.48,-.64,-.25],[.07,-.51,0]];
            const shape=new h.THREE.Shape();
            shape.moveTo(0,0);shape.quadraticCurveTo(span*.24,peak*.86,...wrist.slice(0,2));
            shape.quadraticCurveTo(span*.85,peak+.14,span,tips[0][1]);
            for(let i=1;i<4;i++){
                const [x,y]=tips[i], [px,py]=tips[i-1];
                shape.quadraticCurveTo((px+x)*.5,(py+y)*.5+.42,x,y);
            }
            shape.closePath();
            const web=ball(0,0,0,1,1,1,silk,wing);
            web.geometry=batWeb(h,shape);
            web.name='Ember membrane';
            // Warm translucent-looking trailing edge, darker at the wing root.
            // Bake the tint into the existing one-draw field rig.
            const {position:v,uv}=web.geometry.attributes,pigment=[];
            for(let i=0;i<v.count;i++){
                const x=v.getX(i),y=v.getY(i),u=x/span;
                uv.setXY(i,u,(y+1.16)/2.1);
                // Fine branching veins spread from the wrist through each
                // scallop. The web is darker near the ribs and thin at the rim.
                const dx=x-wrist[0],dy=y-peak;
                const a=Math.atan2(dx,-dy),distance=Math.hypot(dx,dy);
                const arc=a*13+sin(8*distance+2*a)*.32;
                const veins=Math.pow(Math.max(0,cos(arc)),10)+.4*Math.pow(Math.max(0,cos(2.1*arc+distance*9)),6);
                const fade=.65+.32*u+.19*Math.max(0,-y)-.32*Math.exp(-9*distance*distance);
                const light=fade*(1-.28*veins);
                pigment.push(light*1.31,light*.98,light*.87);
            }
            web.geometry.setAttribute('color',new h.THREE.Float32BufferAttribute(pigment,3));
            web.material=web.material.clone();
            web.material.userData.studioPaint=false;
            web.material.vertexColors=true;
            // Only the single-sided field bake needs a second mesh. Avoid
            // coincident shading samples in the CPU portrait renderer.
            h.surface(web,'membrane');
            if(h.field){
                const back=new h.THREE.Mesh(web.geometry.clone(),web.material);
                back.geometry.index.array.reverse();
                back.geometry.computeVertexNormals();
                wing.add(h.surface(back,'membrane'));
            }else web.material.side=h.THREE.DoubleSide;
            h.tube([[0,0,0],[span*.24,peak*.74,0],wrist,[span*.83,peak-.02,0],[span,tips[0][1],0]],.055,fur,wing);
            for(const [x,y] of tips.slice(1)){
                h.tube([wrist,[(x+wrist[0])*.5,(peak+y)*.5,.042],[x,y,0]],.026,r===5?fire:fur,wing);
            }
            cone(wrist[0],peak+.075,0,.052,0,.204,ivory,wing);
            if(r>=4)blade(h,body,.13*d,-.39,0,r===5?1.36:.72,.135,.2*d,-.36,silk).rotation.z=d*2.63;
            if(r===5)flame(h,wing,wrist[0],peak,0,.68);
            wing.name='Hearth wing';
            animate((t,a,p,m)=>{
                const curl=fold(a,p),move=a==='locomotion';
                const turn=move?(m?.turn||0):0,side=move?(m?.side||0):0;
                const f=move?(m?.forward||0):0,bank=turn+.7*side;
                const wind=load(a,p),snap=puff(a,p);
                const effort=Math.min(1,Math.abs(f)+Math.abs(turn)+Math.abs(side));
                const flare=m?.word==='eclipse'?.65:m?.word==='flare'?-.35:0;
                const cycle=cycleAt(t,a,p)+d*(.48*turn+.31*side)+.14*effort*sin(tau*p);
                const stroke=sin(cycle)+.19*sin(2*cycle);
                // Flex the short wing on the inside of a turn, then let
                // the outside wing make a longer, deeper power stroke.
                const inside=Math.max(0,d*bank);
                const spread=r===1?.21:r===4?.66:1;
                const depth=.29*spread*(1-effort)+effort*(.53+.12*Math.abs(f)-.16*d*bank)*(r===4?.71:1);
                const open=effort*(r===1?1.78:r===2?.38:r===5?-.26:0);
                const flareLift=wind*(flare||(m?.word==='bank'?d*.38:r===1?1.26:.23));
                // Keep the wing tips apart above the crown and clear of the feet.
                const arc=angle+open+depth*stroke-.66*curl+flareLift-.62*snap;
                wing.rotation.z=d*Math.min(r===5?.86:1.07,Math.max(-2.3+1.27*effort,arc));
                wing.rotation.x=.14*cos(cycle+.46)*spread+d*.35*bank-.27*f;
                const wrap=r===1?1-effort:0;
                wing.rotation.y=d*(wrap*(-.54-.09*stroke)-(1-wrap)*.54*cos(cycle-.25)
                    +(move?.32*f+.48*inside:0)+.98*curl-.49*snap);
                wing.scale.x=d*(1-.135*(spread+(1-spread)*effort)*(1+sin(cycle-.85))-.27*curl-.18*inside+.19*snap);
            });
        }
        if(r===5)h.ring(0,.36,-.32,.85,.034,fire,body);
        if(r>=3)flame(h,body,0,-.54,.41,.58);
        animate((t,a,p,m)=>{
            const curl=fold(a,p), steering=a==='locomotion';
            const call=cry(a,p,m),snap=puff(a,p),charge=load(a,p);
            const cycle=cycleAt(t,a,p),turn=steering?(m?.turn||0):0;
            const side=steering?(m?.side||0):0,f=steering?(m?.forward||0):0;
            const bank=m?.word==='bank'?charge:0;
            const effort=Math.min(1,Math.abs(f)+Math.abs(turn)+Math.abs(side));
            const twitch=a==='idle'?sniff(t):0;
            const tilt=a==='idle'?listen(t)*sin(1.02*t):0;
            const hit=a==='hit'?sin(PI*p):0;
            muzzle.position.y=-.13+.018*twitch+.023*call;
            muzzle.rotation.x=-.14*twitch-.16*call+.23*hit;
            muzzle.scale.x=1+.067*call+.042*twitch;
            jaw.rotation.x=.067+.073*sin(t*2)+.81*call+.28*hit+.56*snap;
            throat.scale.y=.036*(1+1.25*call);
            body.position.y=-(.084+.086*effort)*sin(cycle-.89)+.04*sin(t*1.44)+.18*charge-.26*snap;
            body.position.z=-.14*call+.29*snap;
            body.rotation.x=.07*cos(cycle)+.28*curl+.39*f-.39*call+.47*snap;
            body.rotation.z=-.44*side-.31*turn+.66*bank+.085*turn*cos(cycle);
            body.rotation.y=.33*turn+.14*side*sin(cycle);
            face.rotation.z=.14*sin(t*2)-body.rotation.z*.62+.16*tilt+.24*hit;
            face.rotation.y=.16*sin(t*1.8)*(1-curl)+.23*tilt+.27*turn-.12*side;
            face.rotation.x=-body.rotation.x*.55+.046*sin(t*2.44)-.18*call-.24*hit;
        });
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

