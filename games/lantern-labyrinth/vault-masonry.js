// Hand-cut stone for five districts, from the reservoir to the Bell Deep. Rasterised
// into the existing RGB textures once per floor, always in world UVs.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.VaultMasonry=factory();
})(globalThis,function(){
    'use strict';
    const stone=[null,[0x9ba5bd,0xa4a9b5,0x998fa7,0xc0b29f,0xb3afba,0xb2c1cb],
        [0x8d9fad,0xadb2ad,0x9bb2bf,0x94909b,0xbcc2af,0xa8b8bd],
        [0x8f889e,0xc0aca1,0xb8a295,0x9a8b91,0xbcaeb1,0xaaa0b0],
        [0x888096,0xaca2c2,0xb0b4c7,0xae9fa7,0x87889d,0x978aaf],
        [0x8499aa,0xa4a3a9,0x9ba5b0,0x8c8f9b,0xc0b49b,0x8097a6]];
    const glaze=[0,0x368a7e,0x3a9593,0x863d42,0x6a496f,0x26695e];
    const lichen=[0,0xc6a436,0x62cc87,0xe36931,0xcc847e,0xbd8d3e];
    const ink=0x18213c,shade=0x464b6c,brass=0xe77d36,gold=0xffc952;
    const mix=(a,b,t)=>blend(a,b,Math.round(t*256));
    const between=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    const loop=(p,fn)=>{let a=p[p.length-1];for(const b of p){fn(a,b);a=b}};
    // The raster uses packed RGB. Integer weights from 0 to 256 leave
    // enough space to blend red and blue together without a carry.
    const redBlue=0xff00ff,green=0x00ff00;
    function blend(a,b,w){
        const t=256-w;
        const rb=((a&redBlue)*t+(b&redBlue)*w)>>>8;
        const g=((a&green)*t+(b&green)*w)>>>8;
        return (rb&redBlue)|(g&green);
    }
    // A tile is 3.2 m wide. The 6 m walls get twice the vertical resolution
    // of a floor tile, keeping the pigment scale close in both directions.
    // The first scanline is at ground level.
    function raster(floor){
        const height=floor?256:512,width=256,data=new Uint32Array(width*height);
        const low=new Float32Array(height),high=new Float32Array(height);
        function fill(path,col,alpha=1){
            let y0=height,y1=-height;
            for(let j=0;j<path.length;j++){
                y0=Math.min(y0,path[j][1]);y1=Math.max(y1,path[j][1]);
            }
            y0=Math.ceil(y0-.5);y1=Math.ceil(y1-.5);
            if(!floor){y0=Math.max(y0,0);y1=Math.min(y1,height)}
            if(y0>=y1)return;
            low.fill(1e4,0,y1-y0);high.fill(-1e4,0,y1-y0);
            let a=path[path.length-1];
            for(let index=0;index<path.length;index++){
                const p=path[index];
                const dir=a[1]<p[1],start=dir?a:p,end=dir?p:a;
                const y=Math.max(y0,Math.ceil(start[1]-.5)),last=Math.min(y1,Math.ceil(end[1]-.5));
                if(y>=last){a=p;continue}
                const slope=(end[0]-start[0])/(end[1]-start[1]);
                let x=start[0]+(y+.5-start[1])*slope;
                for(let j=y-y0;j<last-y0;j++,x+=slope){low[j]=Math.min(x,low[j]);high[j]=Math.max(x,high[j])}
                a=p;
            }
            const w=alpha*256|0;
            for(let y=y0;y<y1;y++){
                const row=(y&(height-1))*width,last=Math.round(high[y-y0]),first=Math.round(low[y-y0]);
                if(w===256){for(let x=first;x<last;x++)data[row+(x&255)]=col}
                else for(let x=first;x<last;x++){
                    const i=row+(x&255);
                    data[i]=blend(data[i],col,w);
                }
            }
        }
        function dab(x,y,w,h,tilt,c,a=1){
            const opacity=a*256|0;
            for(let u=Math.round(x-w);u<x+w;u++){
                const d=u+.5-x,t=y+d*tilt,r=h*(1-d*d/(w*w));
                const end=Math.round(t+r);
                for(let v=Math.round(t-r);v<end;v++){
                    const i=(u&255)+((v&(height-1))<<8);
                    data[i]=blend(data[i],c,opacity);
                }
            }
        }
        return {height,width,data,fill,dab};
    }
    // A small periodic Voronoi diagram, so that the floor meets itself
    // without long straight seams aligned with the old collision grid.
    function flagstones(depth,random,draw){
        const seeds=[],cols=[0,4,5,3,3,4][depth],rows=8-cols;
        const jitter=[0,.56,.56,.32,.77,.31][depth];
        for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
            seeds.push([(i+jitter*random()+.42*(j&1))*256/cols,(j+jitter*random())*256/rows]);
        for(const s of seeds){
            const [x,y]=s;
            let p=[[x-85,y-85],[x+85,y-85],[x+85,y+85],[x-85,y+85]];
            for(const q of seeds)for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
                if(q===s)continue;
                const dx=q[0]-x+256*u,dy=q[1]-y+256*v;
                if(dx*dx+dy*dy>150*150)continue;
                const level=dx*(x+.5*dx)+dy*(y+.5*dy),cut=[];
                loop(p,(a,b)=>{
                    const da=a[0]*dx+a[1]*dy-level,db=b[0]*dx+b[1]*dy-level;
                    if((da>0)!==(db>0))cut.push(between(a,b,da/(da-db)));
                    if(db<=0)cut.push(b);
                });
                p=cut;
            }
            draw(p,s);
        }
    }
    // Alternate broad ashlar and narrow courses in the vaults, inclined
    // basalt in the Drowned Works, then shorter bricks in the Copper Kilns.
    // The sill and course heights continue through material boundaries.
    const masonry=[null,
        [[112,166,229,254,304,388,437,466,512],[3,2,4,3,2,3,4,2]],
        [[112,186,216,278,342,401,470,512],[4,3,4,4,3,4,3]],
        [[112,149,181,227,261,295,331,390,421,450,481,512],[4,3,4,3,4,3,3,4,3,4,3]],
        [[112,184,272,301,391,458,512],[3,2,5,3,2,4]],
        [[112,151,243,316,352,448,512],[4,3,3,5,3,3]]
    ];
    function courses(depth,index,draw){
        const [rows,counts]=masonry[depth];
        for(let j=0;j<rows.length-1;j++){
            const n=counts[j],width=256/n;
            const edge=(i,l)=>{
                const t=i*2*Math.PI/n;
                const step=depth===2?(l-.5)*.34*(j%2?1:-1):depth===4?(l-.5)*.18:0;
                const x=width*(i+(j%2)*.51+step+.026*index+.12*Math.sin(t+j+.29*index+l*.68));
                const k=j+l;
                return [x,rows[k]+(k===0||k===rows.length-1?0:3.2*Math.sin(x*Math.PI/128+.73*k+depth))];
            };
            for(let i=0;i<n;i++){
                const p=[edge(i,0),edge(i+1,0),edge(i+1,1),edge(i,1)];
                draw(p,between(p[0],p[2],.5));
            }
        }
    }
    // Taper both the cut and its upper lip. Weathering runs over the
    // relief as it does the stone, including where a mark crosses the tile.
    function relief(depth,index,fill,dab,random){
        const bone=0xffdda4,amethyst=0xd4b1fe;
        function stroke(ax,ay,bx,by,w,t,c,alpha){
            const r=1/Math.hypot(bx-ax,by-ay),x=(ay-by)*r,y=(bx-ax)*r;
            fill([[ax-x*w,ay-y*w],[ax+x*w,ay+y*w],[bx+x*t,by+y*t],[bx-x*t,by-y*t]],c,alpha);
        }
        function carve(ax,ay,bx,by,w,t,c){
            stroke(ax,ay-1,bx,by-1,w+2,t+1.5,ink,.73);
            stroke(ax,ay,bx,by,w,t,c,.83);
            stroke(ax,ay+1,bx,by+1,w*.35,t*.35,bone,.63);
        }
        if(depth===4){
            // Split antler tines share the outline of a vein of quartz.
            for(const x of [64,192]){
                for(const side of [-1,1]){
                    const p=(u,v)=>[x+u*side,v];
                    carve(...p(0,27),...p(18,44),4,3.4,brass);
                    carve(...p(18,44),...p(44,57),3.4,3.1,brass);
                    carve(...p(44,57),...p(56,81),3.1,.6,bone);
                    carve(...p(17,44),...p(11,65),2.8,.6,bone);
                    carve(...p(32,51),...p(32,77),2.7,.5,bone);
                    carve(...p(32,63),...p(41,85),1.9,.4,bone);
                }
                dab(x,75,9,11,0,ink,.7);
                dab(x,76,6,9,0,amethyst,.88);
                dab(x-1,78,3,4,.3,bone,.77);
            }
            // Short seams in individual blocks. Leave gaps between them
            // so they cannot read as a route marker from across a room.
            for(let j=0;j<=index;j++){
                let x=30+random()*192,y=157+random()*204;
                for(let k=0;k<7;k++){
                    const u=x+5+random()*14,v=y+(k%3===1?-7:12)+random()*6;
                    stroke(x,y,u,v,7,5,amethyst,.25);
                    stroke(x,y,u,v,2.7,1.6,amethyst,.8);
                    stroke(x-1,y+1,u,v+1,1,.6,k%3?bone:gold,.95);
                    if(k===3)stroke(x,y,x-3,y+27,2,.25,amethyst,.8);
                    x=u;y=v;
                }
            }
        }else{
            // Cast bells on alternating panels, with scalloped sound rings.
            for(let x=32;x<256;x+=64){
                const y=(x+index*64)%128===32?57:51;
                if(y===51){
                    // A quieter panel between bells. The central cut is
                    // green casting sand left in an empty mould.
                    dab(x,57,18,26,0,ink,.72);
                    dab(x,59,15,22,0,0x489186,.75);
                    dab(x,59,12,18,0,ink,.55);
                    carve(x,39,x,79,1.35,1.35,brass);
                    continue;
                }
                for(const size of [28,22]){
                    let a=x-size,b=y;
                    for(let i=1;i<=16;i++){
                        const t=Math.PI*i/16,u=x-size*Math.cos(t),v=y+size*Math.sin(t);
                        carve(a,b,u,v,1.2,1.2,size===28?brass:bone);
                        a=u;b=v;
                    }
                }
                dab(x,y-19,5,6,0,ink);dab(x,y-19,3,4,0,gold);
                dab(x,y+10,6,9,0,ink);dab(x,y+12,4,6,0,brass);
                for(const side of [-1,1]){
                    fill([[x,y+13],[x+10*side,y+7],[x+14*side,y-10],[x+20*side,y-15],[x,y-15]],
                        side<0?0xe39d4e:0xb06c41,.89);
                    carve(x,y+13,x+10*side,y+7,1,1.5,brass);
                    carve(x+10*side,y+7,x+14*side,y-10,1.5,1,brass);
                }
                carve(x-20,y-15,x+20,y-15,2,2,bone);
                dab(x-5,y,2,6,-.28,bone,.69);
            }
        }
    }
    const wave=Float32Array.from({length:256},(_,x)=>Math.sin(x*Math.PI/128));
    let grain;
    function stoneGrain(){
        // Bake one repeating 256 KiB field for all twelve surfaces. The
        // channels hold X and Y in 1/64 texels and a signed lightness shift.
        const lut=new Int32Array(65536),noise=Float32Array.from({length:256},(_,x)=>wave[x*x*x&255]*.5);
        for(let y=0,q=0;y<256;y++)for(let x=0;x<256;x++){
            const u=(x+3*y)&255,v=(3*x-2*y)&255;
            const chisel=noise[(x*9+35*y)&255]+.66*wave[(13*x+15*y)&255];
            const dx=.94*wave[(u*2+v)&255]+.54*wave[(y*15+x*4)&255]+.39*chisel;
            const dy=.86*wave[(u*3-v)&255]+.49*wave[(x*13-y*4)&255]+.42*chisel;
            const weight=.55*wave[(x+2*y+dx*3)&255]+.39*wave[(x*5-y*3+dy*4)&255]+.4*wave[(3*x-8*y+18*chisel)&255];
            const speckle=wave[(x*7-17*y+23*dx)&255]*7+noise[(x+y*4+dx*13)&255]*15;
            const pigment=Math.round(weight*27+speckle+2*chisel);
            lut[q++]=(((Math.floor(dx*64)+128)&255)<<16)|(((Math.floor(dy*64)+128)&255)<<8)|(pigment&255);
        }
        return lut;
    }
    function weather(data,height,hue){
        // Bilinear sampling breaks the straight joints. Shade the contact
        // at the floor and ceiling, then write the texture's RGB bytes.
        const lut=grain??=stoneGrain(),floor=height===256;
        const out=new Uint8ClampedArray(data.length*3),mask=data.length-1;
        for(let row=0,i=0,j=0;row<height;row++){
            const contact=floor?1:Math.min(1,.17+row*.023,.12+(height-1-row)*.048);
            for(let n=0;n<256;n++,i++,j+=3){
                const t=lut[i&65535],u=(t>>>16)-128,v=(t>>>8&255)-128;
                const x=(i+(u>>6))&255,y=(row+(v>>6))<<8;
                const l=(x+y)&mask,r=(((x+1)&255)+y)&mask;
                const c0=data[l],c1=data[r],c2=data[(l+256)&mask],c3=data[(r+256)&mask];
                const mixX=(u&63)<<2;
                const c=c0===c1&&c0===c2&&c0===c3 ? c0 :
                    blend(blend(c0,c1,mixX),blend(c2,c3,mixX),(v&63)<<2);
                const d=(t<<24)>>24;
                const stain=floor?0:row<96?24:row<118?0:Math.max(0,Math.min(97,165-row+d*2));
                const rgb=stain?blend(c,hue,stain):c;
                out[j]=((rgb>>16)+d*1.23)*contact;
                out[j+1]=((rgb>>8&255)+d*.78)*contact;
                out[j+2]=((rgb&255)+d*.59)*contact;
            }
        }
        return new Uint8Array(out.buffer);
    }
    function paint(depth,index){
        const floor=index===3,{width,height,data,fill,dab}=raster(floor);
        let seed=depth*7353+index*397;
        const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        const pick=list=>list[Math.floor(random()*list.length)];
        const hue=glaze[depth],moss=lichen[depth],clusters=[];
        function slab(p,centre,plate=false){
            const [x,y]=centre;
            const wet=!floor&&y<206;
            const tint=plate?mix(hue,ink,.23+random()*.32):mix(pick(stone[depth]),floor?0xaea8af:hue,floor?.42:wet?.08+random()*.21:random()*.08);
            const shadow=mix(tint,ink,floor?.52:.76),light=mix(tint,0xffdda4,.66);
            const face=[],sides=[];
            for(let i=0;i<p.length;i++){
                const a=p[i],b=p[(i+1)%p.length],cut=plate?.065:.05+random()**2*.17;
                const c=between(a,b,cut),d=between(b,a,cut*.78);
                for(const point of [c,d]){
                    const dx=x-point[0],dy=y-point[1],d=Math.sqrt(dx*dx+dy*dy);
                    const key=plate?1:.5+random()*1.25;
                    const amt=(floor?3.3:5.3)*(.71+.77*random());
                    sides.push([point[0]+dx*key/d,point[1]+dy*key/d]);
                    face.push([point[0]+dx*(amt+key)/d,point[1]+dy*(amt+key)/d]);
                }
            }
            fill(sides,shadow);
            fill(face,tint);
            // A different fracture plane and grain direction on every stone.
            const edge=Math.floor(random()*face.length);
            fill([face[edge],face[(edge+1)%face.length],face[(edge+2)%face.length],
                between(face[(edge+3)%face.length],centre,.85)],pick([light,shadow]),.26);
            for(let i=0;i<face.length;i++){
                const j=(i+1)%face.length,a=sides[i],b=sides[j];
                const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
                const lit=(-dx*.85-dy*.46)/len;
                const bevel=lit>0?mix(tint,light,.19+.8*lit):mix(shadow,ink,-lit*.42);
                fill([a,b,face[j],face[i]],bevel);
                if(len<12)continue;
                const glint=lit>.18?pick([0xffebc9,0xcce3de,gold]):shade;
                const inside=between(face[i],centre,random()*.25+.11);
                fill([face[i],face[j],inside],lit>0?light:shadow,.45);
                const k=.15+random()*.25;
                if(!plate&&random()<(floor?.12:wet?.26:.085))clusters.push(between(a,b,k));
                fill([between(a,b,k),between(b,a,k*.45),between(face[j],face[i],k*1.3)],glint,.33+random()*.31);
                if(!plate&&random()<.5){
                    const tip=between(face[i],centre,.18+random()*.62),start=between(face[i],face[j],.23+random()*.61);
                    const turn=between(start,tip,.6);turn[0]+=random()*7-3;
                    fill([start,[start[0]+2,start[1]-1],turn],shadow,.68);
                    fill([turn,[turn[0]+1,turn[1]-1],tip],shadow,.58);
                }
                const n=plate?0:random()<.38?4:1;
                for(let f=0;f<n;f++){
                    const [u,v]=between(a,b,k+random()*.31);
                    const color=f%3===1?moss:f%3===2?light:shadow;
                    dab(u,v,1.6+random()*4,.84+random()*1.8,random()-.46,color,.64);
                }
            }
        }
        fill([[0,0],[256,0],[256,height],[0,height]],floor?0x485364:ink);
        if(floor)flagstones(depth,random,slab);
        else{
            courses(depth,index,slab);
            // Sill, relief panels and riveted waterline at 1.26 m.
            for(let x=0;x<256;x+=64){
                slab([[x,9],[x+64,9],[x+64,102],[x,102]],[x+32,55],true);
            }
            function rule(y,h,c){fill([[0,y],[256,y],[256,y+h],[0,y+h]],c)}
            function line(a,b,w,color,alpha=1){
                fill([[a[0],a[1]],[b[0],b[1]],[b[0],b[1]+w],[a[0],a[1]+w]],color,alpha);
            }
            if(depth>=4)relief(depth,index,fill,dab,random);
            else for(let x=0;x<256;x+=32){
                if(depth===1){
                    for(let layer=0;layer<2;layer++){
                        let prev;
                        for(let i=0;i<=8;i++){
                            const u=x+i*4,t=u*Math.PI/64;
                            const q=[u,layer===0?43+12*Math.sin(t)+7*Math.sin(t*2):66+13*Math.sin(t+.83)+4*Math.sin(t*2)];
                            if(prev){line(prev,q,-4,ink,.65);line(prev,q,2.6,0x9de5c8,.38)}
                            prev=q;
                        }
                    }
                }else if(depth===2){
                    for(let y=25,j=0;y<99;y+=16,j++){
                        let prev;
                        for(let i=0;i<=8;i++){
                            const q=[x+(j%2)*16+i*4,y-8*Math.sin(i*Math.PI/8)];
                            if(prev){line(prev,q,3,ink,.6);line(prev,q,-2,0x97d9bb,.6)}
                            prev=q;
                        }
                    }
                }else{
                    const y=x%64===0?72:63;
                    fill([[x+7,26],[x+9,y],[x+16,y+9],[x+23,y],[x+25,26]],ink,.67);
                    fill([[x+11,27],[x+12,y-1],[x+16,y+4],[x+20,y-1],[x+22,27]],0x9b5c51,.46);
                    line([x+7,y],[x+16,y+11],3,brass,.66);
                    line([x+16,y+11],[x+24,y],3,brass,.66);
                    line([x+3,24],[x+29,24],3,brass,.67);
                }
            }
            rule(0,11,0x394252);rule(9,3,mix(hue,shade,.4));
            rule(94,8,ink);rule(101,16,0x8b533c);rule(105,8,brass);rule(112,3,gold);
            rule(97,2,mix(hue,brass,.5));
            rule(101,2,0x6b3a32);
            for(let i=0;i<10;i++){
                // Verdigris bleeding into the joints on both sides of the tide line.
                const x=random()*256,y=93+random()*33;
                for(let j=0;j<4;j++){
                    const v=x+random()*12,h=12+random()*43;
                    dab(v,y-h*.45,.9+random()*4.2,h,0,pick([hue,brass,ink]),.15+random()*.25);
                }
                if(i%4===0)clusters.push([x,y]);
            }
            for(let x=0;x<256;x+=64){
                dab(x,107,9,10,0,ink);dab(x,109,8,8,0,brass);
                dab(x,109,6,6,0,ink);dab(x,110,4.5,4.5,0,brass);dab(x-1,112,3,2,0,gold);
                for(let i=0;i<17;i++)dab(x+random()*64,107+random()*6,1+random()*9,.6+random()*.7,.18-random()*.36,pick([gold,shade]),.54);
            }
        }
        for(const [x,y] of clusters){
            const growth=pick([moss,moss,hue,brass]),edge=mix(growth,gold,.28);
            const amount=4+random()*8;
            dab(x,y,amount,3,.16,ink,.6);dab(x+2,y+.8,amount*.78,2,.12,growth,.74);
            for(let i=0;i<amount;i++){
                const u=x+random()*26-12,v=y+random()*7-3;
                const w=1+random()*3;
                dab(u,v,w,w*.76,random()-.45,i%3===0?ink:i%2?growth:edge,.75);
                if(i%4===0)dab(u-.5,v+1,w*.7,.9,0,gold,.64);
            }
        }
        // Thin washes catch in chips; dry marks run across their edges.
        for(let i=0;i<height;i++){
            const x=random()*256,y=random()*height,t=.26*wave[(y+64*index)&255]+random()*.2-.06;
            const pigment=pick([ink,hue,0xf9d7a4,0xd7d9e1]);
            const size=random()**2;
            dab(x,y,2+size*19,1.1+size*4,t,pigment,.08+random()*.21);
            if(i%3===0)dab(x,y-1,1+random()*7,.8,t,pigment,.41);
            if(i%5===0)dab(x,y+1,1+random()*7,.8,t,pigment,.5);
        }
        return {width,height,data:weather(data,height,hue)};
    }
    return {paint};
});

