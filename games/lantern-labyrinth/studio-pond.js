// Layered reed beds and water are painted only on resize. A transparent Three view sits above them.
(() => {
'use strict';
function backdrop(canvas){
    const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d'),rand=MazeWorld.random('fen');
    const {sin,cos,PI}=Math;
    const gradient=ctx.createLinearGradient(0,0,0,h);
    ['#102839','#52786d','#b6b479','#447a71','#144655','#071f32'].forEach((col,i)=>gradient.addColorStop([0,.21,.36,.43,.68,1][i],col));
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    function oval(x,y,a,b,c,angle=0){
        ctx.beginPath();ctx.ellipse(x,y,a,b,angle,0,2*PI);ctx.fillStyle=c;ctx.fill();
    }
    function light(x,y,r,c){
        const fill=ctx.createRadialGradient(x,y,0,x,y,r);
        fill.addColorStop(0,c);fill.addColorStop(1,'#ffc05900');
        oval(x,y,r,r,fill);
    }
    light(w*.34,h*.21,h*.57,'#ffcf8080');
    for(let i=0;i<65;i++){
        const x=rand()*w,y=h*(.32+rand()*.06),b=(.005+rand()*.035)*h;
        oval(x,y-h*.35,b,h*.46,'#0d3a3a23',.14*rand()-.07);
        oval(x,y,b*6,b*rand()+4,'#143e3b4a');
    }
    for(let i=0;i<450;i++){
        const x=rand()*w,y=rand()*h*.34;
        oval(x,y,rand()*.09*h,rand()*.041*h,y<h*.14?'#09283760':'#2c504728',rand()-.5);
    }
    for(let i=0;i<900;i++){
        const x=rand()*w,y=h*(.387+.62*rand());
        oval(x,y,(.008+rand()**3*.12)*w,.25+rand()*h*.003,rand()<.5?'#bffde52b':'#0a304140');
    }
    for(let i=0;i<135;i++){
        const x=rand()*w,y=rand()*h*.4;
        light(x,y,h*(.01+.045*rand()),'#fed17d39');
        oval(x,y,1.4,1.4,'#fff0afaa');
    }
    function reed(x,y,length,lean){
        ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+lean*.16,y-length*.66,x+lean,y-length);
        ctx.quadraticCurveTo(x+lean*.26+length*.08,y-length*.5,x+length*.05,y);
        ctx.fillStyle=rand()<.45?'#21574c':'#103e42';ctx.fill();
        if(rand()<.14)oval(x+lean,y-length,length*.032,length*.13,'#b77344',lean/length);
    }
    for(const d of [-1,1])for(let i=0;i<100;i++){
        const k=rand()*.31;
        reed((d<0?k:1-k)*w,h*(.39+rand()*.13),h*(.03+rand()*.46)*(1-k*2.3),h*(rand()-.5)*.21);
    }
    function pad(x,y,r,flower){
        oval(x,y+r*.1,r*1.12,r*.35,'#081d32a6');
        oval(x,y,r,r*.31,rand()<.5?'#377865':'#457b55');
        oval(x,y-r*.06,r*.93,r*.21,'#8ba95878');
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.69,y+r*.27);ctx.fillStyle='#123e49';ctx.fill();
        if(flower){
            for(let j=-3;j<=3;j++)oval(x+j*r*.082,y-r*.21,r*.09,r*.25,'#ec9ea1',j*.45);
            for(let j=-2;j<=2;j++)oval(x+j*r*.065,y-r*.13,r*.08,r*.19,'#ffe1b6',j*.65);
            light(x,y-r*.23,r*.84,'#ffd363b0');
        }
    }
    for(let i=0;i<34;i++){
        const k=rand()*.29,y=.46+rand()*.56;
        pad((i%2?k:1-k)*w,y*h,h*(y-.24)*(.04+.145*rand()),i%6===0);
    }
    for(const d of [0,1])for(let i=0;i<38;i++)reed(w*(d?1-rand()*.12:rand()*.12),h*1.06,h*rand()*.41,h*(rand()-.5)*.34);
    const shade=ctx.createRadialGradient(w*.5,h*.48,h*.23,w*.5,h*.48,Math.max(w*.65,h*.7));
    shade.addColorStop(0,'#07192500');shade.addColorStop(1,'#051121c0');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
}
function create(canvas){
    const T=THREE,scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,3,-3,.1,45);
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.outputEncoding=T.sRGBEncoding;
    const pond=document.createElement('canvas');
    canvas.before(pond);
    // A raking key reveals surface relief. Keep the pond bounce low enough
    // that the jaw and folded limbs remain distinct from the throat.
    scene.add(new T.HemisphereLight(0xfff9eb,0x66b3bd,.46));
    function sun(x,y,z,color,power){const s=new T.DirectionalLight(color,power);s.position.set(x,y,z);scene.add(s)}
    sun(-6,7,3.6,0xffead0,.97);sun(3,2,-5,0xffd795,.94);sun(4,1,4,0xaddefd,.23);
    const floor=new T.Group();scene.add(floor);
    // Both contact layers share one feathered mask, with no shadow-map pass.
    const mask=document.createElement('canvas');mask.width=mask.height=128;
    const ctx=mask.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64);
    fade.addColorStop(0,'#fff');fade.addColorStop(.49,'#ffffffdd');
    fade.addColorStop(.78,'#ffffff66');fade.addColorStop(1,'#ffffff00');
    ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
    const texture=new T.CanvasTexture(mask);
    function contact(){
        const o=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
            map:texture,color:0x010510,transparent:true,depthWrite:false,opacity:.76
        }));
        o.rotation.x=-Math.PI/2;
        return o;
    }
    const shadow=contact(),belly=contact();
    floor.add(shadow);
    const waves=Array.from({length:5},()=>{
        const ring=new T.Mesh(new T.RingGeometry(.993,1,90),new T.MeshBasicMaterial({color:0xaefee3,transparent:true,depthWrite:false}));
        ring.rotation.x=-Math.PI/2;floor.add(ring);return ring;
    });
    const motes=document.createElement('canvas');motes.width=motes.height=32;
    const c=motes.getContext('2d'),g=c.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0,'white');g.addColorStop(.22,'#ffe18c');g.addColorStop(1,'#ffcc5000');c.fillStyle=g;c.fillRect(0,0,32,32);
    const points=new T.BufferGeometry(),data=new Float32Array(72*3),rand=MazeWorld.random(4);
    for(let i=0;i<data.length;i+=3){data[i]=(rand()-.5)*13;data[i+1]=rand()*6;data[i+2]=rand()*7-5}
    points.setAttribute('position',new T.BufferAttribute(data,3));
    const dust=new T.Points(points,new T.PointsMaterial({map:new T.CanvasTexture(motes),size:9,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    scene.add(dust);
    let rig,w,h,dpr,zoom=1,yaw=-.29,pitch=.21,drag;
    let facial=false,eyes,faceSpan=1,attention=0;
    const center=new T.Vector3(),spot=new T.Vector3(),watch={focus:0,lookX:0,lookY:0,blink:0,forward:0,side:0,turn:0};
    function reset(){facial=false;attention=0;zoom=1;yaw=-.29;pitch=.21}
    function face(){
        if(!eyes?.length)return;
        facial=true;zoom=1;yaw=0;pitch=.05;
    }
    function closeUp(){facial=false;zoom=1.85}
    canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)};
    canvas.onlostpointercapture=()=>drag=null;
    canvas.onpointermove=e=>{
        if(!drag){
            if(facial&&eyes.length&&!rig.pivot.userData.frog){
                const bounds=canvas.getBoundingClientRect();
                watch.lookX=2*(e.clientX-bounds.left)/bounds.width-1;
                watch.lookY=1-2*(e.clientY-bounds.top)/bounds.height;
                attention=1.4;
            }
            return;
        }
        yaw+=(e.clientX-drag.clientX)*.011;pitch=Math.max(.04,Math.min(1.15,pitch+(e.clientY-drag.clientY)*.008));drag=e;
    };
    canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.min(2.4,Math.max(.5,zoom*Math.exp(-e.deltaY*.001)))},{passive:false});
    function select(model,rank){
        // Detach the shared contact plane before disposing the old sculpt.
        belly.parent?.remove(belly);
        if(rig){scene.remove(rig.pivot);rig.dispose()}
        rig=studio.sculpt(model,rank);
        scene.add(rig.pivot);
        rig.pose(0);
        const box=new T.Box3().setFromObject(rig.pivot);
        floor.position.y=box.min.y+.044;
        const frog=rig.pivot.userData.frog;
        shadow.scale.set(1.7,1.23,1);shadow.rotation.z=0;
        if(frog){
            shadow.scale.set(.67*(box.max.x-box.min.x),.57*(box.max.z-box.min.z),1);
            frog.body.parent.add(belly);
            belly.position.set(.055,-.815,.015);
            belly.scale.set(rank===1?.83:1.28,rank===1?.68:.9,1);
        }
        shadow.position.x=shadow.position.z=0;
        eyes=frog?frog.eyes:rig.faces;
        // Threadlings scan behind fixed corneas. Their principal eyes have
        // their own pose controller instead of the shared eyelid rig.
        if(model===5){
            eyes=[];
            rig.pivot.traverse(globe=>{if(globe.name==='Gaze')eyes.push({globe})});
        }
        if(eyes?.length){
            const first=eyes[0].globe,last=eyes[eyes.length-1].globe;
            const radius=first.getWorldScale(spot).x*(frog?.19:1);
            const gap=first.getWorldPosition(spot).distanceTo(last.getWorldPosition(center));
            faceSpan=Math.max(.26,5.5*radius,.65*gap+3*radius);
        }
        reset();
        return !!eyes?.length;
    }
    const up=new T.Vector3(0,1,0);
    function draw(t,action,phase,spin,dt,gait,word,visible=true,strikeWindup=.72){
        // Rotation and the gaze timer keep their timing beneath the audio
        // panel. Pose the bones and upload the particles only when in view.
        if(spin&&!drag)yaw+=dt*.56;
        const frog=rig.pivot.userData.frog;
        const watching=facial&&attention>0&&!frog&&action==='idle';
        if(watching)attention=Math.max(0,attention-dt);
        if(!visible)return;
        if(w!==canvas.clientWidth||h!==canvas.clientHeight||dpr!==devicePixelRatio){
            w=Math.max(1,canvas.clientWidth);h=Math.max(1,canvas.clientHeight);
            dpr=devicePixelRatio;
            // Let small high-DPI previews use 2x without doubling the cost
            // of a large window. The painted background needs less detail.
            const scale=Math.min(dpr,2,Math.max(1,Math.sqrt(1800000/(w*h))));
            pond.width=w*Math.min(1.5,scale);pond.height=h*Math.min(1.5,scale);backdrop(pond);
            renderer.setPixelRatio(scale);
            renderer.setSize(w,h,false);
        }
        const idle=frog&&(action==='idle'||action==='breathe');
        const range=facial?faceSpan*Math.max(1,h/w)/zoom:Math.max(idle?2.32:2.66,action==='hop'?3.38:0,action==='tongue'?5.45*Math.max(Math.abs(Math.sin(yaw))*h/w,Math.sin(pitch)):0,2.88*h/w)/zoom;
        camera.left=-range*w/h;camera.right=-camera.left;camera.top=range;camera.bottom=-range;
        camera.position.set(0,12*Math.sin(pitch),12*Math.cos(pitch));camera.lookAt(0,0,0);camera.updateProjectionMatrix();
        const turn=gait?.turn?gait.turn*phase*2*Math.PI:0;
        if(action==='strike'&&!frog){
            watch.word=word;
            watch.blink=watch.lookX=watch.lookY=0;
            watch.focus=1;
            const release=.32+strikeWindup;
            if(t<.32||t>=release+.36)rig.pose(t,'idle',phase);
            else if(t<release)rig.pose(t,'cast',(t-.32)/strikeWindup,watch);
            else rig.pose(t,'release',(t-release)/.36,watch);
        }else if(action==='expressions'&&!frog){
            watch.word=word;
            // Drive the same poses as combat, with reproducible timing for scrubbing.
            const ease=T.MathUtils.smoothstep;
            watch.focus=ease(t,0,.35)-ease(t,4.6,5.8);
            watch.lookX=(.86-1.62*ease(t,1.04,1.24))*(1-ease(t,2,2.32));
            watch.lookY=.38*(1-ease(t,.9,1.3));
            watch.blink=ease(t,.98,1.07)-ease(t,1.14,1.29)+ease(t,4.7,4.87)-ease(t,4.98,5.31);
            if(t>=2.36&&t<3.96)rig.pose(t,'cast',Math.sin((t-2.36)*Math.PI/1.6),watch);
            else if(t>=4&&t<4.56)rig.pose(t,'hit',(t-4)/.56,watch);
            else rig.pose(t,'idle',phase,watch);
        }else if(gait&&frog){
            // A full pivot takes four footwork cycles. Use absolute angles so
            // stepping, looping and reverse scrubbing always show the same pose.
            rig.pose(t,'locomotion',gait.turn?(phase*4)%1:phase,gait);
            if(turn){
                frog.body.rotateOnWorldAxis(up,turn);
                frog.body.position.applyAxisAngle(up,turn);
            }
        }else if(gait)rig.pose(t,'locomotion',gait.turn?(phase*4)%1:phase,gait);
        else if(watching){
            watch.blink=0;
            watch.focus=T.MathUtils.smoothstep(attention,0,.46);
            rig.pose(t,action,phase,watch);
        }else rig.pose(t,action,phase);
        rig.pivot.rotation.y=yaw;
        if(!frog){
            const recoil=action==='hit'?Math.sin(phase*Math.PI):0;
            const fall=action==='knockout'?1-Math.pow(1-Math.min(1,phase*1.55),3):0;
            const overlay=eyes?.length?null:gait;
            const step=overlay&&!turn?Math.sin(phase*2*Math.PI):0;
            const dash=action==='evade'?Math.max(0,Math.min(1,(phase-.28)*1.35/.28)):0;
            const lift=.24*Math.sin(dash*Math.PI);
            const slide=action==='evade'?1.88*(dash-.5):0;
            rig.pivot.rotation.set(-.31*recoil+.09*(overlay?.forward||0),yaw+turn,
                .11*recoil+1.42*fall-.065*step-.12*(overlay?.side||0)-lift,'YXZ');
            rig.pivot.position.set(slide*Math.cos(yaw),-.36*fall+.13*recoil+.09*step*step+lift,-.29*recoil-slide*Math.sin(yaw));
            shadow.position.x=slide*Math.cos(yaw);shadow.position.z=-slide*Math.sin(yaw);
        }
        if(frog){
            shadow.rotation.z=yaw;
            const lift=Math.max(0,frog.body.position.y);
            belly.material.opacity=.57/(1+lift*4);
            belly.rotation.z=turn;
            belly.position.x=.055+frog.body.position.x;
            belly.position.z=.015+frog.body.position.z;
        }
        // Keep the animal centered while its wake trails opposite the stride.
        const dx=gait?gait.side*Math.cos(yaw)+gait.forward*Math.sin(yaw):0;
        const dz=gait?gait.forward*Math.cos(yaw)-gait.side*Math.sin(yaw):0;
        waves.forEach((ring,i)=>{
            const p=(t*.22+i/5)%1;
            ring.position.set(-dx*p*2,0,-dz*p*2);
            ring.scale.setScalar(1+p*2.9);ring.material.opacity=.6*(1-p)**2;
        });
        for(let i=1;i<data.length;i+=3)data[i]=((i*1.37+t*(.14+.045*Math.cos(i)))%6)-2.5;
        points.attributes.position.needsUpdate=true;
        if(facial){
            center.set(0,0,0);
            for(const eye of eyes)center.add(eye.globe.getWorldPosition(spot));
            camera.position.add(center.multiplyScalar(1/eyes.length));
        }
        renderer.render(scene,camera);
        return renderer.info.render;
    }
    return {select,draw,reset,closeUp,face};
}
window.Pond={create};
})();
