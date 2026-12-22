// The moon court. Everything runs off the match clock except the spectator camera.
(() => {
'use strict';
const T=window.THREE, tau=2*Math.PI;
const colors=['#75ead9','#ff916e','#dfb4ff','#f5d785','#95baff','#ff98c9','#c1f889','#f3f2ff','#ea7467','#6bc3fc'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function paint(size,fn){
    const c=document.createElement('canvas');
    c.width=c.height=size;
    fn(c.getContext('2d'),size);
    return c;
}
function wash(c,x,y,r,col,end='transparent'){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,end);
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function mosaic(c,n){
    const s=n/2;
    c.translate(s,s);c.scale(s/512,s/512);
    // Hand-set courses of blue slate with warm pools of lantern light.
    c.fillStyle='#172037';c.fillRect(-512,-512,1024,1024);
    const circle=(r,w,col)=>{
        c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
    };
    for(let i=0;i<10;i++){
        const count=(i+1)*6;
        for(let k=0;k<count;k++){
            const a=tau*(k+.45*(i%2))/count;
            c.beginPath();
            c.arc(0,0,i*52+.25,a,a+tau/count);
            c.arc(0,0,i*52+52,a+tau/count,a,true);
            c.closePath();c.fillStyle=['#2a4058','#2a3e57','#2f455e','#30445a','#2a415b'][(k*k+7*k+i*3)%5];
            c.fill();c.strokeStyle='#162438';c.lineWidth=1.35;c.stroke();
        }
    }
    wash(c,0,0,490,'#44768888');
    for(const r of [97,106,202,206,404,415,470,482,500])circle(r,r===470?4:1.6,r>400?'#daa367':'#a3cab47c');
    circle(493,6,'#71f2dd');
    for(let i=0;i<24;i++){
        c.rotate(tau/24);
        if(i%2===0){
            wash(c,0,-480,158,'#ffb55b60');
            c.beginPath();c.moveTo(0,-199);c.lineTo(31,-93);c.lineTo(0,-35);c.lineTo(-31,-93);c.closePath();
            c.fillStyle='#19365364';c.fill();c.strokeStyle='#9ecdb479';c.stroke();
            c.beginPath();c.moveTo(0,-199);c.lineTo(0,-35);c.lineTo(31,-93);
            c.fillStyle='#e3b07742';c.fill();
        }
        c.save();c.translate(0,-445);c.rotate(Math.PI/4);
        c.fillStyle=i%2?'#b68656':'#8cffea';c.fillRect(-10,-10,20,20);
        c.strokeStyle='#eac58d';c.strokeRect(-14,-14,28,28);c.restore();
        for(let k=0;k<8;k++){c.rotate(tau/192);c.fillStyle='#eac58db7';c.fillRect(-1,-481,2,7)}
        c.rotate(-tau/24);
    }
    // Granulation is baked into the world texture once, never over the viewport.
    let seed=2937;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<46000;i++){
        c.fillStyle=i%2?'#e0d9aa10':'#0e192b22';
        c.fillRect(rand()*1024-512,rand()*1024-512,1+rand()*5,rand()*2);
    }
}
function windows(c,n){
    c.scale(n/512,n/512);
    c.fillStyle='#121529';c.fillRect(0,0,512,512);
    wash(c,256,247,237,'#594268');
    c.fillStyle='#444059';c.fillRect(0,451,512,12);
    for(let i=0;i<3;i++){
        const x=124+i*132,y=i===1?90:166;
        c.save();c.beginPath();c.moveTo(x-57,444);c.lineTo(x-57,y+85);
        c.quadraticCurveTo(x-57,y+47,x,y);
        c.quadraticCurveTo(x+57,y+47,x+57,y+85);
        c.lineTo(x+57,444);c.closePath();
        c.lineWidth=12;c.strokeStyle='#9a704d';c.stroke();c.clip();
        const g=c.createLinearGradient(0,y,0,446);
        ['#498fbf','#47437f','#d07672','#ffc673'].forEach((col,j)=>g.addColorStop(j/3,col));
        c.fillStyle=g;c.fillRect(0,0,512,512);
        c.fillStyle='#211e3b';c.fillRect(x-3,y,6,400);
        for(let j=0;j<7;j++)c.fillRect(x-60,438-j*51,120,4);
        c.translate(x,y+87);c.rotate(Math.PI/4);c.fillStyle='#ffe6a0';c.fillRect(-23,-23,46,46);
        c.restore();
    }
    wash(c,256,423,235,'#ff995b55');
    for(let i=0;i<2;i++){
        const x=9+i*494;c.fillStyle='#30334c';c.fillRect(x-9,0,18,512);
        c.fillStyle='#16172f';c.fillRect(x-36,52,72,32);c.fillRect(x-36,395,72,56);
    }
}
const seat=(f,i,split)=>1+i-(f.team?split:0);
function badge(c,team,index){
    c.fillStyle=colors[team];c.strokeStyle='#0b1123';c.lineWidth=.09;
    c.beginPath();
    if(team){
        c.moveTo(0,-.57);c.lineTo(.57,0);c.lineTo(0,.57);c.lineTo(-.57,0);c.closePath();
    }else c.arc(0,0,.51,0,tau);
    c.fill();c.stroke();
    c.fillStyle='#0b1123';c.textAlign='center';c.textBaseline='middle';
    c.scale(.01,.01);c.font='bold 71px system-ui';c.fillText(String(index),0,-1);
}
// Both renderers read the same short-lived support cues from the replay log.
function support(state,i){
    const events=state.events;
    for(let k=(events?.length||0)-1;k>=0;k--){
        const e=events[k];
        if(state.time-e.time>.72)break;
        if(e.target===i&&(e.kind==='heal'||e.kind==='ward'))return e;
    }
}
// Match cloth and trim across the HUD, flat fallback and 3D rig.
const livery={
    ranger:[0x27573a,0x89be49],warden:[0x294887,0x75aeed],duelist:[0x882038,0xe35945],
    arcanist:[0x552684,0xad76ea],trapper:[0x684228,0xd39c43]
};
function heroIcon(build){
    return paint(128,c=>{
        c.fillStyle='#112339';c.strokeStyle='#ffc66a';c.lineWidth=5;
        c.beginPath();c.arc(64,64,58,0,tau);c.fill();c.stroke();
        c.fillStyle=livery[build]?'#'+livery[build][1].toString(16):'#149d9e';
        c.beginPath();c.moveTo(64,10);c.quadraticCurveTo(21,22,18,95);
        c.lineTo(64,115);c.lineTo(110,95);c.quadraticCurveTo(107,22,64,10);c.fill();
        c.fillStyle='#09172c';c.beginPath();c.moveTo(64,31);
        c.quadraticCurveTo(36,42,31,83);c.lineTo(64,99);c.lineTo(97,83);
        c.quadraticCurveTo(92,42,64,31);c.fill();c.stroke();
        c.fillStyle='#ffea9c';c.fillRect(46,60,8,15);c.fillRect(74,60,8,15);
        c.fillStyle='#8fffee';c.save();c.translate(64,98);c.rotate(Math.PI/4);
        c.fillRect(-7,-7,14,14);c.restore();
    });
}
// The ranger faces local -Z like the player. Merge each moving section by
// vertex color to keep the cloak, boots and three attack poses inexpensive.
function ranger(f,reduced){
    const rig=new T.Group(),body=new T.Group();
    rig.add(body);
    const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.7});
    const light=new T.MeshBasicMaterial({vertexColors:true});
    const [blue,teal]=livery[f.build]||[0x136879,0x1eaaa1];
    const ink=0x10162c,bronze=0xd38e42,gold=0xffd167,
        hide=0x6b3e38,ivory=0xfff1bd,ice=0x83fffd;
    const coords=[],normals=[],colors=[];
    function add(g,shade,x,y,z,rx=0,ry=0,rz=0){
        g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
        const {position,normal}=g.attributes,color=new T.Color(shade).convertSRGBToLinear();
        for(let k=0;k<(g.index||position).count;k++){
            const i=g.index?g.index.getX(k):k;
            coords.push(position.getX(i),position.getY(i),position.getZ(i));
            normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
            colors.push(color.r,color.g,color.b);
        }
        g.dispose();
    }
    function part(parent,x,y,z,mat=stone){
        const g=new T.BufferGeometry();
        for(const [key,data] of [['position',coords],['normal',normals],['color',colors]]){
            g.setAttribute(key,new T.Float32BufferAttribute(data,3));data.length=0;
        }
        const node=new T.Mesh(g,mat);
        parent.add(node);node.position.set(x,y,z);
        return node;
    }
    function oval(x,y,z,a,b,d,shade,rx=0){
        add(new T.SphereGeometry(1,16,11).scale(a,b,d),shade,x,y,z,rx);
    }
    function taper(x,y,z,top,base,h,shade,rx=0){
        add(new T.CylinderGeometry(top,base,h,12),shade,x,y,z,rx);
    }
    function trim(points,r,shade){
        const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
        add(new T.TubeGeometry(curve,16,r,6),shade,0,0,0);
    }
    // Hood, embroidered cowl and a star-shaped clasp.
    taper(0,.8,0,.22,.34,.44,blue);
    taper(0,.59,0,.33,.345,.05,bronze);
    taper(0,.91,0,.265,.28,.1,hide);
    oval(0,1.09,0,.31,.29,.24,teal);
    oval(0,1.47,.04,.385,.412,.35,blue);
    taper(0,1.76,.15,.023,.32,.4,teal,.63);
    oval(0,1.49,-.12,.363,.36,.242,teal);
    oval(0,1.48,-.237,.297,.311,.165,gold);
    oval(0,1.46,-.265,.272,.287,.166,ink);
    oval(0,1.207,-.065,.405,.118,.38,blue);
    oval(0,1.157,-.065,.397,.061,.373,gold);
    add(new T.OctahedronGeometry(.094),gold,0,1.12,-.386);
    // Fold accessories into existing moving sections, with no extra draws.
    if(f.build==='trapper'){
        // A coiled, knotted net hanging behind the belt.
        add(new T.TorusGeometry(.27,.044,5,18),bronze,.32,.78,.28,0,.64);
        for(const d of [-1,0,1]){
            add(new T.BoxGeometry(.48,.023,.023),ivory,.32,.78+d*.116,.28,0,.64);
            add(new T.BoxGeometry(.023,.48,.023),ivory,.32+d*.092,.78,.28-d*.069);
            oval(.32+d*.092,.52,.28-d*.069,.045,.062,.045,blue);
        }
    }
    const coat=part(body,0,0,0);
    for(const d of [-1,1])oval(.105*d,1.48,-.416,.034,.067,.026,ivory);
    add(new T.OctahedronGeometry(.051),ice,0,1.12,-.45);
    part(coat,0,0,0,light);
    taper(0,-.415,0,.29,.52,.9,blue);
    taper(0,-.841,0,.512,.53,.055,gold);
    for(const d of [-1,1])oval(d*.25,-.78,0,.18,.225,.162,teal);
    const cape=part(coat,0,1.21,.21);cape.scale.z=.52;
    const legs=[],arms=[];
    for(const d of [-1,1]){
        taper(0,-.18,0,.118,.086,.39,ink);
        taper(0,-.44,0,.128,.1,.32,hide);
        taper(0,-.32,0,.135,.129,.056,bronze);
        oval(0,-.58,-.058,.139,.095,.195,hide);
        legs.push(part(body,.168*d,.677,0));
        oval(0,0,0,.152,.144,.16,bronze);
        oval(0,-.17,0,.109,.194,.118,blue);
        taper(0,-.337,0,.119,.076,.19,hide);
        taper(0,-.27,0,.126,.123,.046,gold);
        oval(0,-.47,0,.091,.117,.101,ink);
        if(d===1&&f.build==='warden'){
            oval(.18,-.42,0,.098,.445,.445,blue);
            oval(.228,-.42,0,.098,.369,.369,ice);
            add(new T.TorusGeometry(.408,.039,6,24),gold,.21,-.42,0,0,Math.PI/2);
            add(new T.OctahedronGeometry(.14),gold,.332,-.42,0);
        }
        arms.push(part(coat,.34*d,1.065,0));
    }
    if(f.build==='arcanist'){
        taper(0,0,0,.045,.032,1.8,bronze);
        add(new T.TorusGeometry(.195,.032,6,22),gold,0,1,0);
        add(new T.OctahedronGeometry(.169),0xff6c28,0,1,0);
    }else{
        trim([[0,-.69,.27],[0,-.46,.032],[0,0,0],[0,.46,.032],[0,.69,.27]],.043,bronze);
        trim([[0,-.69,.27],[0,0,.34],[0,.69,.27]],.011,ivory);
        for(const d of [-1,1])add(new T.OctahedronGeometry(.076),gold,0,.69*d,.27);
    }
    const bow=part(arms[0],0,-.47,0);bow.rotation.x=-Math.PI/2;
    if(f.build==='ranger')bow.scale.set(1.1,1.45,1.35);
    taper(0,0,0,.035,.035,.23,hide);
    if(f.build==='duelist'){
        trim([[0,.1,0],[0,.63,0],[0,.91,.11],[0,1,.24],[0,.89,.28]],.072,ivory);
    }else taper(0,.445,0,.001,.132,.7,ice);
    add(new T.BoxGeometry(.43,.052,.058),gold,0,.098,0);
    const blade=part(arms[1],0,-.47,0,light);
    blade.rotation.x=-1.32;
    add(new T.TorusGeometry(.29,.027,6,32),ice,0,0,0);
    for(let k=0;k<6;k++){
        const a=k*tau/6;
        add(new T.OctahedronGeometry(.057),gold,.29*Math.cos(a),.29*Math.sin(a),0);
    }
    const seal=part(coat,0,1,-.77,light);
    function step(t){
        const word=f.tell?.word||f.action, swing=word==='slash', magic=word==='nova';
        const motion=reduced?0:1,draw=f.tell?1-f.tell.remaining/f.tell.duration:0;
        const walk=motion*Math.sin(11*t)*(f.tell?.035:.51);
        coat.position.y=.063*Math.abs(walk);
        coat.rotation.y=swing?motion*(draw-.45)*1.87:0;
        cape.rotation.x=-.41-motion*.1*Math.sin(t*5)-Math.abs(walk)*.37;
        legs[0].rotation.x=walk;legs[1].rotation.x=-walk;
        arms[0].rotation.x=magic?1.9:swing?.55:1.21+.34*draw;
        arms[1].rotation.x=magic?1.9:swing?1.8-.9*draw:.49+draw;
        arms[1].rotation.z=swing?.74*(1-draw):0;
        bow.visible=f.build!=='duelist'&&!swing&&!magic;blade.visible=swing||f.build==='duelist';seal.visible=magic;
        seal.rotation.z=t*motion;seal.scale.setScalar(.8+draw*1.2);
    }
    rig.userData={body,stone,step};return rig;
}
function create(canvas){
    let renderer;
    try{renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})}
    catch(e){return plan(canvas)}
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(43,1,.1,95);
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    renderer.outputEncoding=T.sRGBEncoding;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
    scene.background=new T.Color(0x201931);scene.fog=new T.Fog(0x241f3c,18,52);
    const textures=[];
    function texture(n,fn){
        const tex=new T.CanvasTexture(paint(n,fn));tex.encoding=T.sRGBEncoding;
        textures.push(tex);return tex;
    }
    const floor=texture(1536,mosaic),arches=texture(512,windows),glow=texture(128,c=>wash(c,64,64,64,'#fff'));
    arches.wrapS=T.RepeatWrapping;arches.repeat.x=16;
    floor.anisotropy=Math.min(4,renderer.capabilities?.getMaxAnisotropy?.()||1);
    function mesh(parent,geometry,options,y=0){
        const obj=new T.Mesh(geometry,new T.MeshBasicMaterial(options));
        parent.add(obj);obj.position.y=y;return obj;
    }
    const disc=(p,r,options,y)=>{const m=mesh(p,new T.CircleGeometry(r,96),options,y);m.rotation.x=-Math.PI/2;return m};
    disc(scene,10.5,{map:floor},0);
    disc(scene,48,{color:0x070917},-1.23);
    mesh(scene,new T.CylinderGeometry(17,17,10,96,1,true),{map:arches,side:T.BackSide},3.7);
    for(const [radius,y,h,color] of [[10.5,-.12,.23,0x8b4725],[10.75,-.36,.26,0x162034],[11,-.68,.43,0x29283f],[11.3,-1.02,.35,0x111728]]){
        mesh(scene,new T.CylinderGeometry(radius,radius,h,96),{color},y);
    }
    const sparks=new T.BufferGeometry(),positions=[];
    for(let i=0;i<380;i++)positions.push(13*Math.sin(i*38.37),.2+((i*1.137)%7),13*Math.cos(i*.822));
    sparks.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    const motes=new T.Points(sparks,new T.PointsMaterial({map:glow,size:.17,color:0xffc964,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    scene.add(motes);
    // Pool a single draw call for impacts, even when both teams hit at once.
    const impacts=new T.BufferGeometry();
    const flecks=new T.BufferAttribute(new Float32Array(10*8*3),3);
    impacts.setAttribute('position',flecks);
    const spray=new T.Points(impacts,new T.PointsMaterial({map:glow,size:.21,color:0xffdc86,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    spray.name='Impact sparks';spray.frustumCulled=false;
    scene.add(spray);
    const lights=[];
    for(let i=0;i<12;i++){
        const lamp=new T.Group(),a=i*tau/12;
        lamp.position.set(11.25*Math.sin(a),0,11.25*Math.cos(a));scene.add(lamp);
        mesh(lamp,new T.CylinderGeometry(.42,.76,1.98,8),{color:0x141730},-.24);
        mesh(lamp,new T.CylinderGeometry(.63,.37,.38,8),{color:0xb47839},.78);
        const flame=mesh(lamp,new T.OctahedronGeometry(.36),{color:0xffdf96},1.5);
        const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff6921,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
        sprite.scale.setScalar(3);sprite.position.y=1.4;lamp.add(sprite);lights.push({lamp,flame,a});
    }
    scene.add(new T.HemisphereLight(0xfffaff,0x9ca5fc,1.45));
    for(const [x,y,z,col,strength] of [[5,9,4,0xffdeb2,1.9],[-1,4,-6,0x79dfff,1.45]]){
        const light=new T.DirectionalLight(col,strength);
        light.position.set(x,y,z);scene.add(light);
    }
    function release(parent){
        const resources=new Set();
        parent.traverse(o=>{
            if(o.geometry&&!o.isSprite)resources.add(o.geometry);
            if(o.material)resources.add(o.material);
            if(o.skeleton)resources.add(o.skeleton);
        });
        resources.forEach(r=>r.dispose?.());parent.parent?.remove(parent);
    }
    const plates=[];
    function plate(team,index){
        const key=team*10+index;
        // One plate per numbered seat, shared across matches. The health fill
        // animates independently of the backing without generating new textures.
        return plates[key]??=texture(256,c=>{
            c.fillStyle='#0b1123';c.fillRect(50,94,205,68);
            c.translate(32,128);c.scale(51,204);
            badge(c,team,index);
        });
    }
    function fighter(f,i,split){
        const color=new T.Color(colors[split?f.team:i]).convertSRGBToLinear();
        const rank=1+f.id%5,model=1+Math.floor(f.id/5);
        const rig=f.id===185?ranger(f,reduced):window.FieldModels.create({model,rank,x:f.x,z:f.z,height:f.height},true);
        scene.add(rig);
        // Preserve pale jaw detail under the arena's much brighter sky light.
        if(model===6)rig.userData.stone.color.multiplyScalar(.56);
        const restScale=rig.userData.body.scale.clone();
        const shadow=disc(rig,1.28,{map:glow,color:0x000000,transparent:true,depthWrite:false},.012);
        const band=mesh(rig,new T.RingGeometry(split?.69:.72,.78,split&&f.team?6:48),{color},.029);
        band.rotation.x=-Math.PI/2;
        const burst=mesh(rig,new T.RingGeometry(.92,1,48),{color,transparent:true,depthWrite:false},.057);
        burst.rotation.x=-Math.PI/2;
        const guard=mesh(rig,new T.IcosahedronGeometry(1,1),{color,opacity:.18,transparent:true,wireframe:true,depthWrite:false});
        const bars=new T.Group();rig.add(bars);
        const front={depthTest:false,transparent:true,depthWrite:false,fog:false};
        if(split){
            const backing=mesh(bars,new T.PlaneGeometry(2.1,.525),{...front,map:plate(f.team,seat(f,i,split))});
            backing.position.x=-.19;backing.renderOrder=20;
        }else mesh(bars,new T.PlaneGeometry(1.74,.18),{...front,color:0x111224}).renderOrder=20;
        const bar=mesh(bars,new T.PlaneGeometry(1.64,.105),{...front,color});
        bar.renderOrder=21;
        // Reuse the same bolt for each windup. Its path always ends at the
        // locked target, so spectators can see when a dodge actually works.
        const bolt=mesh(rig,new T.OctahedronGeometry(.17),{color,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
        const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
        halo.scale.setScalar(1.34);bolt.add(halo);
        let link;
        if(split&&!reduced){
            const points=new T.BufferGeometry();
            points.setAttribute('position',new T.BufferAttribute(new Float32Array(13*3),3));
            link=new T.Line(points,new T.LineBasicMaterial({transparent:true,depthWrite:false}));
            link.frustumCulled=false;
            rig.add(link);
        }
        return {rig,shadow,restScale,bar,bars,guard,band,burst,bolt,link,color};
    }
    const focus=new T.Vector3();
    let rigs=[],match=null,poseTime,w,h,distance=18,yaw=0,pitch=.62,zoom=1,mode='auto',drag=null;
    function setCamera(next){
        mode=next;drag=null;
        if(next==='orbit'){pitch=.62;zoom=1}
        canvas.style.cursor=next==='orbit'?'grab':'';
        canvas.style.touchAction=next==='orbit'?'none':'';
    }
    const events={
        pointerdown(e){if(mode==='orbit'){drag=e;canvas.setPointerCapture?.(e.pointerId)}},
        pointermove(e){
            if(!drag||drag.pointerId!==e.pointerId)return;
            yaw-=(e.clientX-drag.clientX)*.008;pitch=clamp(pitch+(e.clientY-drag.clientY)*.007,.19,1.49);drag=e;
        },
        lostpointercapture(){drag=null},
        wheel(e){if(mode==='orbit'){e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.0012),.35,1.8)}}
    };
    for(const key in events)canvas.addEventListener(key,events[key],{passive:false});
    const temp=new T.Vector3(),inv=new T.Quaternion();
    function draw(state,dt=1/60){
        const {fighters,time,split}=state;
        const reset=match!==state;
        if(reset){
            rigs.forEach(o=>release(o.rig));rigs=fighters.map((f,i)=>fighter(f,i,split));match=state;
        }
        if(w!==canvas.clientWidth||h!==canvas.clientHeight){
            w=Math.max(canvas.clientWidth,1);h=Math.max(canvas.clientHeight,1);
            renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
        }
        let xmin=10,xmax=-10,zmin=10,zmax=-10,living=0;
        for(const f of fighters)if(f.hp>0){
            living++;
            xmin=Math.min(xmin,f.x);xmax=Math.max(xmax,f.x);
            zmin=Math.min(zmin,f.z);zmax=Math.max(zmax,f.z);
        }
        const ease=reset?1:1-Math.exp(-5*dt);
        const high=mode==='overhead';
        temp.set((xmin+xmax)/2,.99,(zmin+zmax)/2);
        if(high)temp.set(0,0,0);
        focus.lerp(temp,ease);
        if(mode!=='orbit'){
            yaw=high||reduced?0:.22*Math.sin(time*.19);
            const elevation=high?1.569:split&&living>2?.86:.58;
            pitch+=(elevation-pitch)*ease;zoom=1;
        }
        const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
        let target=high?28/Math.min(1,camera.aspect):9;
        // Fit both the vertical and horizontal camera frustum, including near-side fighters.
        for(const f of fighters)if(f.hp>0){
            const dx=f.x-focus.x,dz=f.z-focus.z,depth=dx*sy+dz*cy;
            const side=Math.abs(dx*cy-dz*sy);
            for(const y of [-.3,f.height+(f.y||0)+.45]){
                const dy=y-focus.y;
                target=Math.max(target,depth*cp+dy*sp+Math.max((side+1.6)/camera.aspect,Math.abs(dy*cp-depth*sp)+(split?1.19:.66))*2.97);
            }
        }
        distance+=(target-distance)*(reset?1:1-Math.exp(-dt*(target>distance?7:2)));
        camera.position.set(sy*cp,sp,cy*cp).multiplyScalar(distance*zoom).add(focus);
        camera.lookAt(focus);
        // Portrait and tactical views pull the camera far beyond the court.
        // Keep the mist behind the action and the whole ring inside the frustum.
        scene.fog.near=Math.max(18,distance*zoom+2);
        scene.fog.far=Math.max(52,scene.fog.near+30);
        const far=Math.max(95,distance*zoom+55);
        if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix()}
        const plateScale=clamp(29*distance*zoom/h,.9,2.1);
        motes.rotation.y=reduced?0:time*.017;motes.position.y=reduced?0:.32*Math.sin(time);
        for(const {lamp,flame,a} of lights){
            lamp.visible=high||Math.cos(a-yaw)<.35;
            flame.scale.y=reduced?1.6:1.52+.36*Math.sin(time*6+a);
        }
        const poseChanged=reset||time!==poseTime;
        poseTime=time;
        let count=0;
        fighters.forEach((f,i)=>{
            const {rig,shadow,restScale,bar,bars,guard,band,burst,bolt,link,color}=rigs[i];
            rig.visible=f.hp>0;
            if(!rig.visible)return;
            const {body,step,stone}=rig.userData;
            const lift=f.y||0,hit=f.flash||0,strike=f.strike||0;
            rig.position.set(f.x,0,f.z);rig.rotation.y=f.heading;
            shadow.scale.setScalar(1/(1+.26*lift));
            shadow.material.opacity=1/(1+.85*lift);
            body.position.y=lift;
            if(!reduced){
                // Keep the frog's authored crouch and the ranger's draw intact.
                const wind=f.tell&&f.model!==6&&f.id!==185?clamp(1-f.tell.remaining/f.tell.duration,0,1):0;
                const brace=wind*wind;
                const squeeze=.12*brace+.09*hit-.065*strike;
                const width=1/Math.sqrt(1-squeeze);
                body.scale.set(restScale.x*width,restScale.y*(1-squeeze),restScale.z*width);
                body.rotation.x=hit*.22+brace*.16-strike*.25;
                body.position.z=f.height*(.055*brace+.06*hit-.08*strike);
                if(hit>0){
                    const age=1-hit;
                    for(let k=0;k<8;k++){
                        const a=k*2.4+i,r=(.24+age*.68)*f.height;
                        const arc=age*(1.6+.3*(k%3)-2.1*age);
                        flecks.setXYZ(count++,f.x+r*Math.cos(a),lift+f.height*(.48+arc),f.z+r*Math.sin(a));
                    }
                }
            }
            const aid=split&&support(state,i);
            const flash=aid?clamp(1-(time-aid.time)/.72,0,1):0;
            const heal=aid&&aid.kind==='heal';
            const glow=reduced?0:flash;
            stone.emissive.setRGB(hit*.86,hit*.29+glow*(heal?.73:.32),hit*.13+glow*(heal?.22:.68));
            if(link){
                link.visible=!!aid&&aid.source!==i;
                if(link.visible){
                    const from=fighters[aid.source],dx=from.x-f.x,dz=from.z-f.z;
                    const c=Math.cos(f.heading),s=Math.sin(f.heading);
                    const pos=link.geometry.attributes.position;
                    for(let k=0;k<pos.count;k++){
                        const t=k/(pos.count-1);
                        const height=(1-t)*(lift+f.height*.58)+t*(from.y+from.height*.58);
                        pos.setXYZ(k,(dx*c-dz*s)*t,height+5*t*(1-t),(dx*s+dz*c)*t);
                    }
                    pos.needsUpdate=true;
                    link.material.color.setHex(heal?0x47ff72:0x72bdff);
                    link.material.opacity=flash;
                }
            }
            if(poseChanged&&step){
                if(f.model===6&&!reduced)FieldModels.poseFrog(rig.userData,f,time+i*.85);
                else if(!reduced&&FieldModels.expressive.has(f.model))FieldModels.poseCreature(rig.userData,f,time+i*.85);
                else step(time+i*.85);
            }
            window.FieldModels.warn(rig,f,reduced);
            const t=f.tell;
            bolt.visible=!!t&&!reduced&&t.word!=='slash'&&t.word!=='nova'&&t.word!=='tongue'&&!window.DungeonPatterns?.beats[t.word]?.move;
            if(t){
                const paint=rig.userData.area.children[0].material;
                if(t.word==='tongue')paint.color.setHex(0xff659b);else paint.color.copy(color);
                if(t.lane)paint.opacity*=split?.34:.5;
            }
            if(bolt.visible){
                const p=clamp(1-t.remaining/t.duration*2,0,1);
                const x=t.x-f.x,z=t.z-f.z,c=Math.cos(f.heading),s=Math.sin(f.heading);
                const start=lift+f.height*.54,end=t.low?.18:.62;
                const arc=t.low||t.lane?0:Math.min(1.75,Math.hypot(x,z)*.27);
                bolt.position.set((x*c-z*s)*p,start+(end-start)*p+4*p*(1-p)*arc,(x*s+z*c)*p);
                bolt.rotation.y=time*5;
                bolt.scale.setScalar(clamp((1-t.remaining/t.duration)*2,.1,1));
            }
            band.scale.setScalar(f.ward?1.35:1);
            burst.visible=strike>0&&!reduced;
            burst.scale.setScalar(2.4-1.78*strike);burst.material.opacity=strike;
            guard.visible=!!f.ward;
            guard.scale.set(1.02,f.height*.64,1.02);guard.position.y=lift+f.height*.5;
            bars.visible=fighters.length>2;
            if(bars.visible){
                if(split)bars.scale.setScalar(plateScale);
                bars.position.set(0,lift+f.height+.31,0);
                bars.quaternion.copy(inv.copy(rig.quaternion).invert()).multiply(camera.quaternion);
                bars.position.addScaledVector(temp.set(0,1,0).applyQuaternion(bars.quaternion),sp*sp*1.26);
                bar.scale.x=clamp(f.hp/f.maxHp,0,1);bar.position.x=.82*(bar.scale.x-1);
            }
        });
        spray.visible=count>0;
        if(count){impacts.setDrawRange(0,count);flecks.needsUpdate=true}
        renderer.render(scene,camera);
    }
    function dispose(){
        for(const key in events)canvas.removeEventListener(key,events[key]);
        release(scene);textures.forEach(t=>t.dispose());renderer.dispose?.();
    }
    return {draw,dispose,setCamera};
}
// Flat overhead fallback for machines without WebGL.
function plan(canvas){
    const c=canvas.getContext('2d'),floor=paint(1024,mosaic),sheet=new Image(),hero=heroIcon();
    const icons=new Map();
    sheet.src='assets/warehouse.webp?v=49';
    function draw(state){
        const {fighters,split}=state;
        const w=canvas.clientWidth,h=canvas.clientHeight,s=Math.min(w,h)/23;
        if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
        c.fillStyle='#121529';c.fillRect(0,0,w,h);c.save();
        c.translate(w/2,h/2);c.scale(s,s);
        c.beginPath();c.arc(0,0,10.5,0,tau);c.clip();
        c.drawImage(floor,-10.5,-10.5,21,21);
        c.restore();c.save();c.translate(w/2,h/2);c.scale(s,s);
        fighters.forEach(({tell:t},i)=>{
            if(!t||fighters[i].hp<=0)return;
            c.beginPath();c.strokeStyle=colors[split?fighters[i].team:i];c.lineWidth=t.lane?t.radius*2:.12;c.globalAlpha=t.lane?.35:.85;
            if(t.lane){c.moveTo(t.fromX,t.fromZ);c.lineTo(t.x,t.z)}
            else {c.arc(t.x,t.z,t.radius,0,tau);if(t.inner){c.moveTo(t.x+t.inner,t.z);c.arc(t.x,t.z,t.inner,0,tau)}}
            c.stroke();
        });
        c.globalAlpha=1;
        fighters.forEach((f,i)=>{
            if(f.hp<=0)return;
            const color=colors[split?f.team:i],aid=split&&support(state,i);
            if(aid){
                const from=fighters[aid.source];
                c.beginPath();c.strokeStyle=aid.kind==='heal'?'#88ff91':'#8ac2ff';c.lineWidth=.1;
                c.moveTo(from.x,from.z);c.lineTo(f.x,f.z);c.stroke();
            }
            c.beginPath();c.strokeStyle=color;c.lineWidth=.11;c.arc(f.x,f.z,1.1,0,tau);c.stroke();
            if(f.id===185){
                if(f.build&&!icons.has(f.build))icons.set(f.build,heroIcon(f.build));
                c.drawImage(icons.get(f.build)||hero,f.x-1.1,f.z-1.1,2.2,2.2);
            }
            else if(sheet.naturalWidth)c.drawImage(sheet,f.id%16*128,Math.floor(f.id/16)*128,128,128,f.x-1.24,f.z-1.24,2.48,2.48);
            c.fillStyle='#0b1123';c.fillRect(f.x-1.04,f.z-1.49,2.08,.2);
            c.fillStyle=color;c.fillRect(f.x-1,f.z-1.45,2*f.hp/f.maxHp,.12);
            if(split){
                c.save();c.translate(f.x-1.25,f.z-1.4);c.scale(.72,.72);
                badge(c,f.team,seat(f,i,split));c.restore();
            }
        });
        c.restore();
    }
    return {draw,dispose(){},setCamera(){},flat:true};
}
window.ArenaStage={create,colors,heroIcon};
})();
