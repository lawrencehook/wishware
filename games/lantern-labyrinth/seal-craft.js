// The silent bell and thorn knot are seen from both sides. Project the
// artwork onto each shield in local metres, before the faces are instanced.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.SealCraft=factory();
})(globalThis,function(){
    'use strict';
    const pi=Math.PI,tau=2*pi;
    function paint(T,mesh,roots,shellCount){
        if(typeof document==='undefined')return;
        const canvas=document.createElement('canvas');
        canvas.width=512;
        canvas.height=512;
        const c=canvas.getContext('2d');
        if(!c?.createLinearGradient)return;
        const w=roots?2.8:1.8,h=3.3;
        const {position}=mesh.geometry.attributes;
        const uv=new Float32Array(position.count*2);
        for(let i=0;i<position.count;i++){
            uv[2*i]=.5+position.getX(i)/w;
            // The faceted jewels sit on top of the etched bell shell.
            // Only the shell takes the lily pattern behind them. The dark
            // bronze band has its own line of rivets below the windows.
            const y=position.getY(i);
            uv[2*i+1]=!roots&&i>=shellCount&&y>1.49&&y<1.869 ? .81+y*.04 : y/h;
        }
        mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
        // Pigment multiplies the different materials baked into the carving.
        // The unlit gold slash and pale wave glyphs stay readable in shadow.
        c.translate(256,512);
        c.scale(512/w,-512/h);
        c.lineCap='round';c.lineJoin='round';
        function shade(stops){
            const gr=c.createLinearGradient(-w/2,0,w/2,0);
            for(const [at,value] of stops)gr.addColorStop(at,value);
            c.fillStyle=gr;
            c.fillRect(-w/2,0,w,h);
        }
        function stroke(color,width){
            c.lineWidth=width;c.strokeStyle=color;c.stroke();
        }
        function line(x,y,u,v){
            c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
        }
        let seed=roots?460:932;
        const random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
        const r=()=>2*random()-1;
        function spot(x,y,rx,ry,angle,ink){
            c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);
            c.fillStyle=ink;c.fill();
        }
        if(roots){
            shade([[0,'#856878'],[.28,'#f9e4bd'],[.48,'#ffe8c0'],[.73,'#e4ac88'],[1,'#997389']]);
            const trunk=[[1.19,.225],[.86,.323],[.65,.643],[.698,.916],[.47,1.194],
                [0,1.55],[-.51,1.926],[-.763,2.11],[-.923,2.464],[-.768,2.782]];
            // Trace the cambium along the same two centre lines as the tubes.
            for(const s of [1,-1]){
                const vine=new T.CatmullRomCurve3(trunk.map(([x,y])=>new T.Vector3(s*x,y,0)));
                const centers=vine.getSpacedPoints(95);
                for(let i=0;i<140;i++){
                    const start=Math.floor(random()*90),length=4+Math.floor(random()*22);
                    const d=r()*.176;
                    c.beginPath();
                    for(let j=start;j<Math.min(start+length,95);j++){
                        const p=centers[j],v=centers[j+1],a=Math.atan2(v.y-p.y,v.x-p.x);
                        const offset=d*(1.25-j*.006)+.009*Math.sin(j*.31+i)+.003*r();
                        const x=p.x-offset*Math.sin(a),y=p.y+offset*Math.cos(a);
                        if(j===start)c.moveTo(x,y);else c.lineTo(x,y);
                    }
                    stroke(i%4?'#421d3d51':'#fff7b6bc',.004+random()*.014);
                }
                for(let i=0;i<18;i++){
                    const j=5+Math.floor(random()*84),p=centers[j],v=centers[j+1];
                    const a=Math.atan2(v.y-p.y,v.x-p.x),x=p.x+.06*r();
                    spot(x,p.y,.043,.012,a,'#422138ad');
                    spot(x,p.y+.008,.024,.004,a,'#fff1b8cc');
                }
            }
            // A cut cross section, with alternating close and wide growth
            // rings, radial splits and a deliberately off-centre heart.
            c.save();c.translate(.006,1.548);
            c.beginPath();c.ellipse(0,0,.325,.303,0,0,tau);
            c.fillStyle='#ffd89a';c.fill();c.clip();
            for(let i=1;i<=24;i++){
                const a=.014*i+.004*Math.sin(1.4*i);
                c.beginPath();
                for(let j=0;j<=72;j++){
                    const b=j*tau/72;
                    const d=a*(1+.055*Math.sin(5*b+2*a)+.044*Math.cos(3*b))+.003*r();
                    const x=d*Math.cos(b)+.013,y=.91*d*Math.sin(b)+.008;
                    if(j)c.lineTo(x,y);else c.moveTo(x,y);
                }
                stroke(i%5?'#7c355282':'#381e40dc',i%5?.005:.013);
            }
            for(let i=0;i<9;i++){
                c.save();c.rotate(2*pi*i/9+r()*.19);
                line(.343,0,.26,-.005);c.lineTo(.254,.011);c.lineTo(.16+.07*r(),0);
                stroke('#451b31cf',.008);c.restore();
            }
            c.restore();
        }else{
            // Deep indigo reflected in brushed brass, with two bright
            // vertical reflections that bow out with the flared skirt.
            shade([[0,'#6f607e'],[.16,'#927887'],[.21,'#e8c696'],[.26,'#fff4ce'],
                [.32,'#ba9c98'],[.42,'#fff3ee'],[.53,'#dbbed1'],[.7,'#92829d'],
                [.77,'#fff2e5'],[.8,'#b3bdcf'],[1,'#7e6884']]);
            for(let i=0;i<64;i++){
                const x=.81*r(),y=.92+1.43*random();
                c.beginPath();c.moveTo(x,y);c.lineTo(x*.89,y+.32);c.lineTo(x+.005,y+.137);
                c.fillStyle=i%4?'#2a20442c':'#fff0bc55';c.fill();
            }
            for(const [y,d] of [[1.14,.023],[1.208,.01],[1.348,.022],[1.516,.021],[1.824,.014],[1.937,.014],[2.124,.023]]){
                line(-.9,y,.9,y);stroke('#3c1d47de',d);
                line(-.9,y+d,.9,y+d);stroke('#ffe6a9d2',.007);
            }
            function diamond(x,y,d,h){
                line(x-d,y,x,y+h);c.lineTo(x+d,y);c.lineTo(x,y-h);c.closePath();
            }
            // Repeated lily windows behind the gems and bell teeth.
            for(let i=-8;i<=8;i++){
                const x=.62*Math.sin(i*pi/16);
                diamond(x,1.271,.049,.055);stroke('#48254fcc',.019);stroke('#ffebb3',.006);
                spot(x,1.271,.013,.024,0,'#512451dc');
                if(i%2===0)continue;
                for(const d of [-1,1]){
                    line(x,1.548,x+d*.017,1.603);
                    c.bezierCurveTo(x+d*.053,1.637,x+d*.067,1.724,x+d*.006,1.792);
                    stroke('#4c235365',.023);stroke('#fff2bfde',.007);
                }
                spot(x,1.688,.013,.039,0,'#f3fff0');
            }
            for(let i=0;i<32;i++){
                const x=.635*Math.sin((i-16)*pi/32);
                spot(x,1.45,.013,.017,0,'#30183aa1');
                spot(x-.003,1.458,.008,.009,0,'#ffffcbeb');
            }
            for(let i=0;i<13;i++){
                const x=.039*(i-6);
                line(x*1.39,1.97,x,2.085);
                stroke('#40234491',.008);stroke('#fff9bf87',.004);
            }
        }
        for(let i=0;i<3200;i++){
            const x=r()*w/2,y=random()*h;
            spot(x,y,.002+random()*.014,.001+.002*random(),roots?r()*pi:.11*r(),
                i%5?'#2a14342d':'#fffce589');
        }
        const texture=mesh.userData.disposableTexture=new T.CanvasTexture(canvas);
        texture.encoding=T.sRGBEncoding;texture.anisotropy=4;
        mesh.material.map=mesh.material.bumpMap=texture;
        mesh.material.bumpScale=roots?.009:.005;
        mesh.material.roughness=roots?.89:.58;
        mesh.material.metalness=roots?.025:.18;
    }
    // Only the release creates a draw. Both faces of the seal share a
    // single buffer and clock. The gate remains clear throughout the effect.
    function release(T,group,start){
        const roots=group.userData.thorns;
        const geometry=new T.BufferGeometry();
        const paint=new T.MeshBasicMaterial({
            transparent:true,side:T.DoubleSide,vertexColors:true,
            toneMapped:false,depthWrite:false
        });
        const burst=new T.Mesh(geometry,paint);
        burst.name=roots?'Thorn knot · cut':'Silent bell · peal';
        burst.userData.noBatch=true;
        burst.frustumCulled=false;
        group.parent.add(burst);
        const triangles=[],colors=[];
        const palette=(roots?
            [0xffcc63,0xf3793c,0xd0df69,0x85e3b2,0xffecaa]:
            [0xc5afff,0xffdb7f,0xb5f6ff,0x966cff,0xffeed1]
        ).map(v=>new T.Color(v).convertSRGBToLinear());
        function quad(a,b){
            const i=colors.length/3;
            for(const c of [a,b,b,a])colors.push(c.r,c.g,c.b);
            triangles.push(i,i+1,i+2, i,i+2,i+3);
        }
        const pieces=24,segments=56;
        for(let side=0;side<2;side++){
            for(let j=0;j<pieces;j++)quad(palette[j%4],palette[4]);
            if(!roots)for(let j=0;j<segments*2;j++)quad(palette[0],palette[j<segments?2:3]);
        }
        const pts=new T.BufferAttribute(new Float32Array(colors.length),3);
        pts.setUsage(T.DynamicDrawUsage);
        geometry.setIndex(triangles);
        geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        geometry.setAttribute('position',pts);
        function frame(time){
            const t=Math.max(0,(time-start)/.78);
            if(t>=1){
                group.parent.remove(burst);
                geometry.dispose();
                paint.dispose();
                return false;
            }
            paint.opacity=.98*Math.min(1,(1-t)*1.7);
            let i=0;
            for(const side of [-1,1]){
                const s=t+.07;
                for(let j=0;j<pieces;j++){
                    const a=j*2.3999632;
                    const sign=j%2?1:-1,seed=(j*13%29)/29;
                    const x=roots?sign*(.05+seed*.76+s*(1.07+.57*Math.sin(a))):
                        Math.cos(a)*(.58+s*(.32+seed));
                    const y=roots?1.55+Math.sin(a)*.87+(1.2+seed)*s-2.16*s*s:
                        1.61+Math.sin(a)*(.6+.46*s)+s*(.6+seed)-1.27*s*s;
                    const z=side*(.6+.27*Math.cos(a)+.24*s);
                    const h=(1-.47*t)*(.068+.09*seed);
                    const spin=roots?a+sign*s*5:s*.7*Math.sin(a);
                    const dx=h*Math.sin(spin),dy=h*Math.cos(spin);
                    const w=roots?.43*Math.cos(a+7*s):.42;
                    pts.setXYZ(i++,x-dx,y-dy,z);
                    pts.setXYZ(i++,x+dy*w,y-dx*w,z+.02);
                    pts.setXYZ(i++,x+dx,y+dy,z);
                    pts.setXYZ(i++,x-dy*w,y+dx*w,z-.02);
                }
                if(!roots)for(let j=0;j<2;j++){
                    const r=.49+j*.38+(1.04+.21*j)*(1-(1-t)**2);
                    const z=side*(.53+.32*t);
                    const outer=r+.038-.026*t;
                    for(let k=0;k<segments;k++){
                        const a=tau*k/segments,b=tau*(k+1)/segments;
                        const ax=Math.cos(a),ay=Math.sin(a),bx=Math.cos(b),by=Math.sin(b);
                        pts.setXYZ(i++,ax*r,1.61+ay*r,z);
                        pts.setXYZ(i++,ax*outer,1.61+ay*outer,z);
                        pts.setXYZ(i++,bx*outer,1.61+by*outer,z);
                        pts.setXYZ(i++,bx*r,1.61+by*r,z);
                    }
                }
            }
            pts.needsUpdate=true;
            return true;
        }
        frame(start);
        return frame;
    }
    return {paint,release};
});
