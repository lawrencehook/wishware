// Twin Moons, at the foot of the old well. The gold windows are a motif
// for completed works. A roof is never a dwelling in the economy simulation.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.RoofCarving=factory();
})(globalThis,function(){
    'use strict';
    const width=1440,height=552,half=5.58,low=1.11,high=5.39;
    const face=0.052,edge=.15;
    function record(hero){
        const works=new Array(8).fill(-1);
        for(const pin of hero?.works||[])if(pin>=0&&pin<10)works[pin>>1]=pin%2;
        for(let i=0;i<3;i++)if(hero?.council?.[i]!=null)works[5+i]=+hero.council[i];
        // Multiplying by a number coprime to 100 scatters the founding twelve
        // and the eleven lights for each work across both riverbanks.
        const lights=Array.from({length:100},(_,i)=>{
            const rank=(37*i+13)%100;
            return rank<12?2:works[Math.floor((rank-12)/11)];
        });
        return {lights,count:lights.filter(v=>v>=0).length,water:works[0]};
    }

    // All pigment and reflected window light are painted once on floor load.
    // The narrow white margin is a swatch for the physical brass frame/pipe.
    function paint(canvas,state){
        canvas.width=1024;canvas.height=512;
        const c=canvas.getContext('2d');
        if(!c)return;
        c.fillStyle='#fff';c.fillRect(0,0,1024,512);
        c.save();
        c.scale?.(1024/1536,512/608);
        c.translate(48,28);
        c.beginPath();c.rect(0,0,width,height);c.clip();
        let seed=14983;
        const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        const pi=Math.PI;
        function rect(x,y,w,h,fill){
            c.fillStyle=fill;c.fillRect(x,y,w,h);
        }
        function path(points,fill,stroke,w=1){
            c.beginPath();c.moveTo(points[0],points[1]);
            for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
            if(fill){c.closePath();c.fillStyle=fill;c.fill()}
            if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
        }
        function disc(x,y,r,fill,stroke,w=1){
            c.beginPath();c.arc(x,y,r,0,pi*2);
            if(fill){c.fillStyle=fill;c.fill()}
            if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
        }
        function fade(y0,y1,colors){
            if(!c.createLinearGradient)return colors[0];
            const g=c.createLinearGradient(0,y0,0,y1);
            colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
            return g;
        }
        function glow(x,y,r,tint){
            if(!c.createRadialGradient)return;
            const g=c.createRadialGradient(x,y,0,x,y,r);
            g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00');
            rect(x-r,y-r,r*2,r*2,g);
        }
        c.lineJoin='round';c.lineCap='round';
        const blue='#132638',bronze='#b77b4d',gold='#efbd72',slate='#203447';
        // The violet mountains and amber gap through the pines repeat the
        // skyline of the water gate. A halo is picked into the copper sky.
        rect(0,0,width,height,fade(0,273,['#23344b','#605072','#c36c64','#ffc270']));
        glow(702,139,420,'#ffb0506b');
        for(let i=0;i<210;i++){
            const x=rand()*width,y=rand()*237,w=5+rand()*148;
            path([x,y,x+w,y-3-rand()*17,x+w*.4,y+1,x+w*.25,y+3],rand()<.42?'#ffcd8838':'#41294b42');
        }
        disc(720,207,163,fade(46,227,['#ffe29b','#e99347']));
        for(const r of [167,182,185,210,248])disc(720,207,r,null,r===182?gold:'#eeb38985',r===182?3:1.4);
        for(let i=0;i<91;i++){
            const t=(i-45)*pi/92,x=Math.sin(t),y=-Math.cos(t);
            const d=i%3?212:238;
            path([720+189*x,207+189*y,720+d*x,207+d*y],null,'#ffe19aaa',i%3?1:2.5);
        }
        for(let i=0;i<96;i++){
            const x=rand()*width,y=rand()*133,r=rand()*1.7;
            if(Math.abs(x-720)>210)disc(x,y,r,'#ffe5a4d8');
        }
        for(const side of [-1,1]){
            const X=x=>720+side*x;
            const ridge=[0,208,98,155,182,187,245,117,280,145,365,66,427,124,452,105,600,190,723,165];
            const contour=[];
            for(let i=2;i<ridge.length;i+=2){
                for(let j=0;j<10;j++){
                    const x=ridge[i-2]+(ridge[i]-ridge[i-2])*j/10;
                    const y=ridge[i-1]+(ridge[i+1]-ridge[i-1])*j/10+rand()*9;
                    contour.push(X(x),y);
                }
            }
            path([...contour,X(735),174,X(735),312,X(0),312],fade(105,271,['#51466a','#677289']),'#db9082',2.2);
            for(let i=6;i<=16;i+=4){
                const x=ridge[i],y=ridge[i+1];
                path([X(x-58),y+65,X(x),y,X(x+14),y+18,X(x-4),y+10,X(x-13),y+44,X(x-17),y+32], '#d3a294');
                path([X(x-58),y+65,X(x-14),y+27,X(x-8),y+20,X(x-16),y+49,X(x-19),y+36], '#8c7b8e');
            }
            for(let i=0;i<2;i++){
                const band=[];
                for(let j=0;j<=28;j++){
                    const x=j*26;
                    band.push(X(x),245-i*22+32*Math.sin(j/4+i*3)-x*.12+i*31+rand()*20);
                }
                path([...band,X(732),381,720,381],i?'#294656':'#404665');
            }
            for(let b=0;b<4;b++){
                const x=X(303+b*56),y=61+Math.sin(b*2+side)*27;
                path([x-13,y-3,x-4,y-1,x,y+4,x+7,y-3,x+16,y-6,x+6,y,x,y+8,x-6,y+2],blue);
            }
        }
        function pine(x,y,h,dark){
            for(let k=0;k<4;k++){
                const a=y-h+k*h*.19,b=(k*.032+.096)*h;
                path([x-b,a+h*.43,x-b*.51,a+h*.2,x,a,x+b*.52,a+h*.24,x+b,a+h*.45,x,a+h*.35],dark);
                path([x-b*.87,a+h*.39,x,a,x-b*.36,a+h*.28],'#60808387');
            }
        }
        for(let i=0;i<176;i++){
            const x=rand()*width;
            pine(x,293+Math.sin(x/92)*22,42+Math.abs(x-720)*.11*rand(),'#223946');
        }
        rect(0,292,width,260,fade(291,552,['#354352','#132736']));
        // Five terraces on each bank, ten homes per terrace. Windows go
        // dark individually. The sky, slate shingles and river stay fixed.
        let index=0;
        for(let row=0;row<5;row++){
            const base=268+row*49;
            for(const side of [-1,1]){
                for(let j=0;j<10;j++){
                    const light=state.lights[index++],w=45+rand()*9;
                    const x=720+side*(133+j*57+rand()*8+(row%2?9:0));
                    const y=base+Math.sin(j*.55+row*.53)*15-(j<6?0:(j-5)*6)+rand()*12;
                    const m=y-19-rand()*8,h=m-22-rand()*16,peak=x+side*(rand()*6-5);
                    const warm=light>=0;
                    const color=light===1?'#aaffdd':light===0?'#b5ffff':'#ffe394';
                    rect(x-w*.36,m,w*.73,y-m+12,warm?'#975541':'#455968');
                    path([x-w*.36,m,x,m,x,y+11,x-w*.36,y+11],warm?'#804336':'#263c4b');
                    path([x-w*.38,m,x,m+9,x+w*.4,m,peak,h+3],warm?'#df9452':'#435565');
                    rect(x-w*.17,h+6,w*.1,26,slate);
                    path([x-w*.58,m+4,peak,h-6,x+w*.56,m+5,x+w*.32,m+5,peak,h+5,x-w*.33,m+4],
                        warm?'#e4854d':'#4a6577',blue,3);
                    path([x-w*.55,m+1,peak,h-7,x+w*.55,m+2],null,warm?'#ffd588':'#95a5a1',2.4);
                    if(warm)glow(x,m+14,30,light===2?'#ff9b38ba':'#55f7e696');
                    rect(x-8,m+6,16,18,blue);
                    rect(x-6.3,m+8,5.4,13,warm?color:'#081e2a');
                    rect(x+1.2,m+8,5.4,13,warm?color:'#172734');
                    if(warm)rect(x-6,m+9,11,4,'#fff8b6');
                    path([x-w*.36,y+7,x+w*.34,y+7],null,'#071f2b',3);
                }
            }
        }
        for(const side of [-1,1]){
            for(let j=0;j<6;j++){
                const h=248+rand()*145,x=720+side*(665+rand()*73);
                pine(x,422+rand()*72,h,'#132735');
            }
            for(let j=0;j<3;j++)pine(720+side*(71+22*j),418,115+rand()*99,'#132835');
        }
        const wet=state.water>=0;
        const ripple=wet?'#78e3c3':'#8aa5ad';
        rect(0,491,width,61,fade(485,552,wet?['#2e8d8b','#134959']:['#334f62','#162634']));
        for(let i=0;i<321;i++){
            const x=rand()*width,y=rand()*52+494;
            rect(x,y,rand()*62+2,1+rand()*2,i%4?'#12233296':ripple+'aa');
        }
        for(let j=0;j<13;j++){
            const w=26+rand()*140;
            rect(720-w/2+j,496+j*4,w,2,j%3?gold:ripple);
        }
        // The central portal is the same dark timber frame and bronze bell
        // the Ranger passes outside. The water curls out from its threshold.
        disc(720,383,99,blue,bronze,6);
        disc(720,383,85,wet?'#328b85':'#337077',gold,2);
        glow(730,393,96,wet?'#8effe8db':'#64ddc0ad');
        for(let i=0;i<6;i++){
            const points=[];
            for(let j=0;j<22;j++){
                const t=j*.144+i*pi/3,r=84-j*2.8;
                points.push(720+Math.cos(t)*r,383+Math.sin(t)*r);
            }
            path(points,null,i%2?'#8bffe6':'#4bbdac',i%2?4:7);
        }
        disc(720,383,19,'#d3ffe8');
        for(const side of [-1,1]){
            const x=720+side*89;
            rect(x-14,165,28,317,blue);
            rect(x-7,174,14,263,'#83513f');
            rect(x-side*9,172,side*4,264,gold);
            path([x,171,x-side*72,110,x-side*78,123,x,202],bronze,blue,5);
            path([x,245,x-side*45,180,x-side*24,180,x,217],bronze,blue,5);
            const b=x+side*39;
            path([b-20,195,b+20,195,b+20,335,b,314,b-20,335],'#8a3543',blue,5);
            path([b,212,b+10,253,b,294,b-10,253],null,gold,3);
            for(let i=0;i<5;i++)rect(x-24+i%2*3,402+i*17,45,15,i%2?'#4e6470':'#263849');
        }
        path([568,185,636,132,720,51,806,134,872,185,831,182,720,93,609,182],slate,blue,7);
        path([567,186,635,130,720,51,805,131,874,187],null,gold,4);
        path([588,185,720,82,850,185],null,bronze,6);
        rect(610,165,220,15,blue);rect(628,165,184,5,bronze);
        rect(711,126,18,87,blue);
        disc(720,52,11,gold,blue,5);
        glow(719,227,102,'#ff993897');
        disc(720,274,12,bronze,blue,5);
        path([657,264,672,249,681,205,699,188,741,188,759,205,769,248,783,264,783,271,657,271],
            fade(187,270,['#d3833a','#ffe289','#ae542d','#ffc865']),blue,6);
        path([670,256,687,241,694,210,710,196,724,195,704,213,698,244],'#fff2a2a6');
        for(const y of [210,249,261])path([720-(y===210?37:51),y,720+(y===210?37:51),y],null,y===249?gold:'#8f4f2a',3);
        path([720,213,730,230,720,245,710,230],'#9e4c2d');
        for(let k=0;k<5;k++){
            const w=108+k*11;
            rect(720-w,436+k*11,w*2,11,blue);
            rect(720-w,436+k*11,w*2,4,k%2?bronze:'#caa679');
        }
        // Flecks follow the relief, once in texture space. No screen grain.
        for(let i=0;i<5400;i++){
            const x=rand()*width,y=rand()*height;
            rect(x,y,1+rand()*6,1+rand()*2,i%3?'#09263b34':'#fff1ba38');
        }
        for(let i=0;i<7;i++){
            const w=i*2.3+1,color=i===3?'#fad384':i===4?bronze:'#0d1e3388';
            path([w,w,width-w,w,width-w,height-w,w,height-w,w,w],null,color,2.5);
        }
        c.restore();
    }

    // The wall resolver samples distance along the actual Three.js masonry
    // vertices. Every trim strip, plate and pipe bends at the same joins.
    function surface(run,wallSurface){
        if(run.depth!==1||run.maze.layoutId!=='layout-24'||!run.maze.grid.contours)return null;
        const wall=wallSurface(5.06,38.94,1,0,11);
        if(!wall)return null;
        const points=[-half-edge,0,half+edge,10.28].map(u=>wall.sample(u));
        if(points.some(p=>p.nx<.90||p.nz<-.36||p.nz>.35))return null;
        return wall;
    }
    function view(run,wall){
        if(!wall)return;
        const a=wall.sample(),x=run.maze.start[0]*3.2,z=run.maze.start[1]*3.2;
        // View from the landing. Close enough to read, outside every aggro radius.
        return {x,z,angle:Math.atan2(x-a.x,z-a.z)+.07,pitch:Math.atan2(1.72,Math.hypot(x-a.x,z-a.z))};
    }
    function plate(wall,state){
        const center=wall.sample();
        const text=state.count+' of 100 windows shine. '+(state.count===100?
            'A hand has scratched one last word into the brass. “Stay.”':
            state.water<0?'Rain has worn a groove in the brass, all the way to the pump.':
            state.water===0?'A child at the cistern catches the first drops in a cup.':
            'At the mill, two bakers split the first loaf.');
        return {
            text,
            near(p,yaw){
                const x=p.x-center.x,z=p.z-center.z,d=x*x+z*z;
                // The gauge is part of this face. Walking past or turning
                // away must never select it over a creature or the stairs.
                return d<3.2*3.2&&x*center.nx+z*center.nz>0&&
                    x*Math.sin(yaw)+z*Math.cos(yaw)>.58*Math.sqrt(d);
            }
        };
    }
    function install(T,parent,wall,state){
        if(!wall)return null;
        const canvas=document.createElement('canvas');
        paint(canvas,state);
        const texture=new T.CanvasTexture(canvas);
        texture.encoding=T.sRGBEncoding;texture.anisotropy=4;
        const positions=[],uv=[],colors=[],indices=[];
        const tints=new Map();
        function vertex(u,y,d,tint,art=false){
            const p=wall.sample(u,d);
            positions.push(p.x,y,p.z);
            if(art)uv.push((48+(u/half+1)*width*.5)/1536,(28+(y-low)*height/(high-low))/608);
            else uv.push(.014,.5);
            let color=tints.get(tint);
            if(!color){
                color=new T.Color(tint).convertSRGBToLinear();
                tints.set(tint,color);
            }
            colors.push(color.r,color.g,color.b);
        }
        function strip(a,b,y0,y1,d0,d1,c0,c1=c0,art=false){
            const cuts=[a,...wall.cuts.filter(t=>t>a+.0001&&t<b-.0001),b];
            for(let k=0;k<cuts.length;k++){
                const i=positions.length/3;
                vertex(cuts[k],y0,d0,c0,art);
                vertex(cuts[k],y1,d1,c1,art);
                if(k>0)indices.push(i-2,i,i+1,i-2,i+1,i-1);
            }
        }
        const shade=0x142536,brass=0xd59251,gilt=0xffde97,patina=0x406262,bronze=0x6e4233;
        // The indented face stays behind narrow cast shadow bands.
        strip(-half,half,low,high,face,face,0xffffff,0xffffff,true);
        const stop=half+edge;
        for(const side of [-1,1]){
            const y=side<0?low:high;
            const a=Math.min(y,y+edge*side),b=a+edge;
            strip(-stop,stop,a,a+.06,.031,.127,shade,bronze);
            strip(-stop,stop,a+.06,a+.098,.127,.136,brass,brass);
            strip(-stop,stop,a+.098,b,.136,.055,gilt,patina);
            const u=side<0?-stop:half;
            strip(u,u+edge,low,high,.084,.084,bronze,patina);
            strip(u+.024,u+.072,low,high,.093,.093,gilt,brass);
        }
        // Pipe and inset pressure gauge lead from the gate into the dark.
        // These are faceted, shaded reliefs within the player's wall margin.
        function pipe(a,b,y,r,d,metal){
            const tones=metal?[shade,bronze,brass,gilt,brass,bronze]:[shade,0x2b4248,0x5d3934,0xe7a361,0xaf6139,patina];
            for(let i=0;i<6;i++){
                const t=i*Math.PI/6,f=(i+1)*Math.PI/6;
                strip(a,b,y-r*Math.cos(t),y-r*Math.cos(f),d+Math.sin(t)*r,d+Math.sin(f)*r,tones[i]);
            }
        }
        const wet=state.water>=0;
        pipe(.02,10.2,.65,.109,.029,false);
        for(const p of [1.21,3.32,5.43,7.54,9.65])pipe(p-.075,p+.075,.65,.131,.034,true);
        if(wet)strip(.08,10.2,.665,.699,.141,.139,0x60cfc0,0xa8fff1);
        for(const [u,y,r] of [[0,.665,.245],[10.2,.65,.17]]){
            strip(u-r*.66,u+r*.66,.21,1.12,.068,.068,shade,brass);
            for(const [scale,d,tint] of [[1,.12,shade],[.88,.154,brass],[.7,.161,bronze],[.48,.18,wet?0x86f7e6:patina]]){
                // A round bolt head on the end of the main.
                for(let i=0;i<12;i++){
                    const angle=i*Math.PI/6,to=angle+Math.PI/6;
                    indices.push(positions.length/3,positions.length/3+1,positions.length/3+2);
                    vertex(u,y,d,tint);
                    for(const a of [angle,to])vertex(u+Math.cos(a)*r*scale,y+Math.sin(a)*r*scale,d,tint);
                }
            }
        }
        const geo=new T.BufferGeometry();
        for(const [name,data,size] of [['position',positions,3],['color',colors,3],['uv',uv,2]])
            geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
        geo.setIndex(indices);
        const material=new T.MeshBasicMaterial({map:texture,vertexColors:true,toneMapped:false});
        const panel=new T.Mesh(geo,material);
        panel.name='The hundred roofs';
        panel.userData={noBatch:true,disposableTexture:texture,lights:state.count};
        parent.add(panel);
        return panel;
    }
    return {surface,view,install,record,plate,paint};
});
