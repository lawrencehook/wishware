/* The proving hall. World-space collision, scenery and aim targets share
   dimensions. All trim is static and baked into a handful of mesh buffers. */
(function(root) {
    'use strict';
    const CELL = 3.2, SIZE = 25, C = CELL * 12, EDGE = CELL / 2, WIDTH = CELL * 23, FAR = EDGE + WIDTH;
    const bronze = 0xcf8745, gold = 0xffcb79, ink = 0x211c31, timber = 0x573642;
    const jade = 0x70e8cf, coral = 0xff9072, skylight = 0xffd4a3;
    const badge = [jade,0x86caff,0xdd9bff,coral,gold];
    const platforms = [], pylons = [];
    // A standing jump tops out at 0.78 m. Leave a landing before the next rise.
    for (let i=0; i<12; i++) {
        platforms.push({x:9.6 + [0,0,0,1,2,2,2,1,0,0,-1,-1][i],z:51.2-i*3.2,
            w:2.6,d:2.55,h:.52*Math.min(i+1,6,12-i)});
    }
    for (let i=0; i<8; i++) {
        pylons.push({x:64+(i%2?2.4:-2.4), z:51.2-4.8*i, w:4.8,d:1.4,h:2.6});
    }
    const obstacles = [...platforms,...pylons];
    function nearCourse(x,z) { return (x<15 || x>58) && z>=12 && z<=54; }
    function support(x,z,feet) {
        if (!nearCourse(x,z)) return 0;
        for (const b of obstacles) if (Math.abs(x-b.x)<=b.w/2 && Math.abs(z-b.z)<=b.d/2 && b.h<=feet+.32) return b.h;
        return 0;
    }
    function canStand(x,z,feet,radius=.32) {
        if (!nearCourse(x,z)) return true;
        for (const b of obstacles) {
            if (feet>=b.h-.015) continue;
            const dx=Math.max(0,Math.abs(x-b.x)-b.w/2), dz=Math.max(0,Math.abs(z-b.z)-b.d/2);
            if (dx*dx+dz*dz<radius*radius) return false;
        }
        return true;
    }
    function solid(x,y,z) {
        if (x<EDGE || x>FAR || z<EDGE || z>FAR || y<0 || y>21) return true;
        if (!nearCourse(x,z)) return false;
        return obstacles.some(b => y<=b.h && Math.abs(x-b.x)<=b.w/2 && Math.abs(z-b.z)<=b.d/2);
    }
    // Three aisles. Five ranks share each cross-row, with walking space on both sides.
    const displays=Array.from({length:37},(_,i)=>{
        const bank=Math.floor(i/13);
        const z=62-(i%13)*4.55;
        return Array.from({length:5},(_,j)=>[(C+[0,-15,15][bank]+(j-2)*2.76)/CELL,z/CELL]);
    });
    // Approach each obstacle course from the south. The target lane
    // points along the west wall so no exhibit blocks a practice shot.
    const stations={
        jump:{x:platforms[0].x,z:platforms[0].z+4.2,pitch:-.12},
        slalom:{x:64,z:pylons[0].z+4.2,pitch:-.12},
        range:{x:C-18.5-2*6.95,z:12.3,pitch:.027}
    };
    function map() {
        const grid=Array.from({length:SIZE},(_,z)=>Array.from({length:SIZE},(_,x)=>
            +(x===0 || z===0 || x===SIZE-1 || z===SIZE-1)));
        grid.blocked=new Set();
        const visited=new Set();
        for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++)visited.add(x+','+z);
        return {visited,size:SIZE,seed:'warehouse',warehouse:true,grid,rooms:[],doors:[],
            start:[12,21],exit:[12,23],approach:[12,22],outward:[0,1],
            displays,pads:displays[0],canStand,solid};
    }
    function plan(ctx,maze,unit,mini) {
        const at=n=>unit*(n/CELL+.5);
        const dot=(x,z,r,ink)=>{
            ctx.fillStyle=ink;
            ctx.beginPath();ctx.arc(at(x),at(z),unit*r,0,Math.PI*2);ctx.fill();
        };
        const strip=(x,z,w,h,ink)=>{
            ctx.fillStyle=ink;
            ctx.fillRect(at(x-w/2),at(z-h/2),w*unit/CELL,h*unit/CELL);
        };
        // Match the enamel in the hall. Each horizontal group is one
        // family. The short east aisle stops two rows before its neighbours.
        strip(C,C,WIDTH,WIDTH,'#172a3d');
        for(const x of [C-15,C,C+15]){
            const first=x>C?16.5:7.4;
            strip(x,(first+62)/2,14.0,65.9-first,'#213b4a');
            for(const s of [-1,1])strip(x+6.94*s,(first+62)/2,.14,65.9-first,'#5c7f81');
        }
        for(const side of [-1,1])for(let n=0;n<3;n++){
            const x=C+side*(18.5+n*6.95);
            dot(x,3.9,.53,'#ffc670');dot(x,3.9,.38,'#772e45');dot(x,3.9,.2,'#ffeca7');
        }
        for(const b of obstacles){
            const west=b.x<C;
            strip(b.x,b.z,b.w,b.d,west?'#65cfba':'#ef866f');
            strip(b.x,b.z-b.d*.38,b.w,b.d*.2,west?'#acf5c8':'#ffd6a1');
        }
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='bold 15px Georgia, serif';
        for (const row of maze.displays) {
            strip(row[2][0]*CELL,row[0][1]*CELL,13.7,3.33,'#101e32');
            for (const [i,[x,z]] of row.entries()) {
                dot(x*CELL,z*CELL,.365,'#'+badge[i].toString(16));
                if(mini)continue;
                ctx.fillStyle='#0d1424';
                ctx.fillText(['I','II','III','IV','V'][i],at(x*CELL),at(z*CELL));
            }
        }
        if(mini)return;
        ctx.fillStyle='#ffdfab';ctx.font='bold 21px Georgia, serif';
        for(const [text,x,z] of [['Targets',C,3.9],['Jump',9.6,56],['Slalom',64.5,56],
                ['Bellwick',C,69],['West',C-15,66.5],['East',C+15,66.5]]) {
            ctx.fillText(text,at(x),at(z));
        }
    }
    // Batch differently shaped and colored pieces together. Local coordinates
    // keep the village building frustum-cullable even with the old Three runtime.
    function workshop(T,world,outdoor=false) {
        const cube=new T.BoxGeometry(), tile=new T.PlaneGeometry(), disk=new T.CircleGeometry(1,48);
        const v=new T.Vector3(), n=new T.Vector3(), color=new T.Color();
        const rot=new T.Euler(0,0,0,'YXZ');
        const panels=[];
        function batch(name,light=false,collide=false) {
            const xyz=[],rgb=[],normal=[],index=[];
            function stamp(geometry,tint,x,y,z,w,h,d,roll=0,yaw=0,pitch=0) {
                const {position:p,normal:q}=geometry.attributes;
                const first=xyz.length/3;
                rot.set(pitch,yaw,roll);
                color.setHex(tint).convertSRGBToLinear();
                for(let i=0;i<p.count;i++) {
                    v.fromBufferAttribute(p,i); v.set(v.x*w,v.y*h,v.z*d).applyEuler(rot);
                    xyz.push(v.x+x,v.y+y,v.z+z);
                    n.fromBufferAttribute(q,i).applyEuler(rot);
                    normal.push(n.x,n.y,n.z);
                    const shade=outdoor || light?1:.65+.19*n.y+.12*n.z-.1*n.x;
                    rgb.push(color.r*shade,color.g*shade,color.b*shade);
                }
                for(const i of geometry.index.array) index.push(first+i);
            }
            function box(...args){stamp(cube,...args)}
            function circle(tint,x,y,z,r,flat=false){stamp(disk,tint,x,y,z,r,r,1,0,0,flat?-Math.PI/2:0)}
            function beam(tint,x,y,z,X,Y,Z,w,d=w) {
                const length=Math.hypot(X-x,Y-y,Z-z);
                box(tint,(x+X)/2,(y+Y)/2,(z+Z)/2,length,w,d,Math.atan2(Y-y,Math.hypot(X-x,Z-z)),Math.atan2(z-Z,X-x));
            }
            function finish() {
                if (!index.length) return null;
                const geo=new T.BufferGeometry();
                for(const [id,list] of [['position',xyz],['normal',normal],['color',rgb]]) geo.setAttribute(id,new T.Float32BufferAttribute(list,3));
                geo.setIndex(index);
                const mat=outdoor && !light?new T.MeshLambertMaterial({vertexColors:true}):
                    new T.MeshBasicMaterial({vertexColors:true,toneMapped:!light});
                const o=new T.Mesh(geo,mat);
                o.name=name;
                o.castShadow=o.receiveShadow=outdoor&&!light;
                world.add(o);
                return collide?o:null;
            }
            function inlay(tint,x,y,z,w,d){stamp(tile,tint,x,y,z,w,d,1,0,0,-Math.PI/2)}
            return {box,circle,beam,finish,inlay};
        }
        function sign(text,x,y,z,w,h,yaw=0,flat=false) { panels.push({text,x,y,z,w,h,yaw,flat}); }
        function finishSigns() {
            if(!panels.length || typeof document==='undefined') return;
            const canvas=document.createElement('canvas');
            canvas.width=1024;canvas.height=128*2**Math.ceil(Math.log2(panels.length));
            const ctx=canvas.getContext('2d');
            if(!ctx)return;
            const xyz=[],uv=[],index=[];
            panels.forEach(({text,x,y,z,w,h,yaw,flat},i)=>{
                const row=i*128;
                ctx.fillStyle='#111c2f';ctx.fillRect(0,row,1024,128);
                ctx.fillStyle='#d39953';
                for (const dy of [5,120]) ctx.fillRect(12,row+dy,1000,3);
                ctx.font='bold 79px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
                ctx.fillStyle='#ffe8ad';ctx.fillText(text,512,row+68,935);
                for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){
                    const dx=w*(u-.5);
                    if(flat)xyz.push(x+dx,y,z-(t-.5)*h);
                    else xyz.push(x+dx*Math.cos(yaw),y+(t-.5)*h,z-dx*Math.sin(yaw));
                    uv.push(u,1-(row+2+124*(1-t))/canvas.height);
                }
                const a=i*4;index.push(a,a+1,a+2,a,a+2,a+3);
            });
            const texture=new T.CanvasTexture(canvas);texture.encoding=T.sRGBEncoding;
            const geo=new T.BufferGeometry();
            geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
            geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
            const o=new T.Mesh(geo,new T.MeshBasicMaterial({map:texture,toneMapped:false}));
            o.name='Warehouse · enamel signs';o.userData.disposableTexture=texture;
            world.add(o);
        }
        return {batch,sign,finishSigns};
    }

    function entrance(T,world,maze,townWorld) {
        const {batch,sign,finishSigns}=workshop(T,world,true);
        const building=batch('Warehouse · loading bay',false,true), windows=batch('Warehouse · transoms',true);
        const {box,beam}=building;
        const x=25.6,z=53.5, w=12, d=8, mid=z+d/2;
        townWorld.boxes.push({x,y:3.1,z:mid,w,h:6.2,d,kind:'warehouse'});
        box(0x795449,x,3.1,mid,w,6.2,d);
        box(0x55414b,x,.39,mid,w+.12,.78,d+.12);
        // Stepped gable and a deep copper ridge, facing the footpath.
        for(let i=0;i<10;i++)box(0x844632,x,6.33+i*.27,mid,11.82-1.2*i,.28,d);
        for(const side of [-1,1]){
            const slope=-side*Math.atan(.45);
            box(0x20555a,x+side*3.25,7.51,mid,7.21,.32,9.8,slope);
            for(let i=0;i<=7;i++)box(0x396461,x+side*3.27,7.67,mid-4.7+i*1.34,7.21,.085,.087,slope);
            beam(bronze,x,9,z-.91,x+side*6.48,6.06,z-.91,.24,.27);
            box(timber,x+side*3.37,6.1,mid,.21,.39,d+1.35);
            for(let j=-1;j<=1;j++){
                const a=x+side*6.02, b=mid+j*2.6;
                box(ink,a,3.26,b,.18,3.83,2.2);
                windows.box(0xfbb860,a+side*.11,3.27,b,.04,3.46,1.88);
                box(timber,a+side*.15,3.27,b,.13,3.5,.14);
                for(const y of [2.36,3.61,4.34])box(timber,a+side*.15,y,b,.13,.1,1.95);
            }
            const a=x+side*4.34;
            box(ink,a,3.04,z-.1,2.42,3.83,.2);
            windows.box(0xffc767,a,3.1,z-.21,2.17,3.42,.06);
            box(timber,a,3.1,z-.27,.13,3.74,.12);
            for(const y of [2.05,3.44,4.2])box(timber,a,y,z-.27,2.42,.16,.12);
            for(const offset of [2.76,5.85])box(timber,x+side*offset,3.15,z-.15,.28,6.3,.44);
            for(let j=0;j<6;j++)box(j%2?0x29545c:0x356364,x+side*(.24+j*.43),2,z-.14,.419,4.02,.19);
            for (const y of [.28,2,3.77])box(0x975335,x+side*1.3,y,z-.3,2.6,.21,.16);
            for(const y of [.3,2.05])beam(bronze,x+side*2.52,y,z-.34,x+side*.12,y+1.67,z-.34,.14,.13);
            windows.box(jade,x+side*2.53,2.02,z-.44,.053,3.9,.04);
            box(ink,x+side*2.86,3.21,z-.57,.53,.84,.46);
            windows.box(skylight,x+side*2.86,3.21,z-.59,.55,.61,.48);
        }
        box(bronze,x,8.98,mid,.35,.35,10.05);
        box(timber,x,6.1,z-.17,12,.33,.32);
        box(ink,x,5.2,z-.22,6.22,1.46,.38);
        sign('W A R E H O U S E',x,5.2,z-.43,6,1.16,Math.PI);
        box(ink,x,7.16,z-.18,1.49,1.49,.21,Math.PI/4);
        windows.box(jade,x,7.16,z-.3,1.17,1.17,.03,Math.PI/4);
        box(timber,x,7.16,z-.38,.13,1.89,.1);
        box(timber,x,7.16,z-.38,1.89,.13,.1);
        windows.box(skylight,x,2,z-.34,.056,4,.05);
        for(let i=0;i<8;i++)box(0x976b45,x,.052,z-.32-i*.5,4.8,.083,.481);
        finishSigns();windows.finish();
        return {x,z:z-1.3,walls:[building.finish()]};
    }

    function floorboards(T,world){
        // Bake long pools of sun and the shadow under each truss once. The
        // small repeating plank texture supplies the close-up wood grain.
        const g=new T.PlaneGeometry(WIDTH,WIDTH,46,46);
        g.rotateX(-Math.PI/2);g.translate(C,0,C);
        const colors=[], v=g.attributes.position;
        const highlight=new T.Color(0xe6aa73).convertSRGBToLinear();
        const shadow=new T.Color(0x292639).convertSRGBToLinear();
        const out=new T.Color();
        for(let i=0;i<v.count;i++){
            const x=v.getX(i), z=v.getZ(i), side=Math.abs(x-C);
            const skylight=Math.exp(-.018*(x-C)**2);
            const lane=Math.exp(-.046*(side-27)**2);
            const sill=Math.max(0,Math.cos((z-x*.29)*.68))**4;
            const sun=(.3+1.6*sill)*Math.exp(-((side-19)**2)/170);
            const damp=Math.min(1,(WIDTH/2-Math.max(side,Math.abs(z-C)))/6);
            out.copy(shadow).lerp(highlight,Math.min(.68,.07+.2*lane+.24*skylight+.28*sun));
            out.multiplyScalar(.42+.58*damp);
            colors.push(out.r,out.g,out.b);
        }
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        const m=new T.MeshBasicMaterial({vertexColors:true});
        const floor=new T.Mesh(g,m);
        floor.name='Warehouse · honeyed oak';
        if(typeof document!=='undefined'){
            const c=document.createElement('canvas');c.width=c.height=512;
            const b=c.getContext('2d');
            if(b){
                let seed=11327;
                const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
                b.fillStyle='#302233';b.fillRect(0,0,512,512);
                for(let j=0;j<16;j++) {
                    const y=j*32;
                    const light=Math.floor(195+random()*60);
                    b.fillStyle='rgb('+light+','+light+','+light+')';b.fillRect(0,y+1,512,31);
                    b.fillStyle='#fff6de';b.fillRect(0,y+1,512,1);
                    for(let i=0;i<67;i++){
                        b.fillStyle=i%3?'rgba(61,39,27,.061)':'rgba(255,245,216,.28)';
                        b.fillRect(random()*512,y+2+random()*29,9+random()*105,.45+random()*1.6);
                    }
                    const joint=Math.floor(28+random()*456);
                    b.fillStyle='#6f6160';b.fillRect(joint,y,2,32);
                    for(const x of [joint-5,joint+5])for(const dy of [6,25]) b.fillRect(x,y+dy,2,2);
                }
                const texture=new T.CanvasTexture(c);
                texture.wrapS=texture.wrapT=T.RepeatWrapping;
                texture.repeat.set(10,10);texture.anisotropy=2;
                m.map=texture;floor.userData.disposableTexture=texture;
            }
        }
        world.add(floor);return floor;
    }
    function build(T,world,maze) {
        const {batch,sign,finishSigns}=workshop(T,world);
        const frame=batch('Warehouse · great hall',false,true);
        const fittings=batch('Warehouse · ribs and trim');
        const light=batch('Warehouse · lanterns and enamel',true);
        const {box,beam,circle}=fittings;
        const walls=[floorboards(T,world)];
        // High barrel roof, octagonal skylight rafters and glazed clerestories.
        frame.box(0x353049,C,10.5,EDGE-.3,WIDTH,21,.6);
        frame.box(0x353049,C,10.5,FAR+.3,WIDTH,21,.6);
        frame.box(0x222139,C,21.3,C,WIDTH,.6,WIDTH);
        for(const s of [-1,1]) {
            const x=C+s*WIDTH/2;
            frame.box(0x31283c,x+s*.27,10.5,C,.54,21,WIDTH);
            for(const height of [.47,3.5,9.8,11.3])box(timber,x-s*.19,height,C,.42,.49,WIDTH);
            for(let i=0;i<8;i++){
                const z=EDGE+4.6+i*9.2;
                box(ink,x-s*.05,6.67,z,.13,5.7,7.49);
                for(let j=-2;j<=2;j++){
                    const y=6.77-.25*Math.abs(j);
                    const l=z+j*1.42;
                    light.box(j%2?0xf7ae7a:0xffd699,x-s*.143,y,l,.043,4.39-.5*Math.abs(j),1.23);
                    light.box(0x938cc2,x-s*.154,5.1,l,.06,1.08,1.23);
                }
                for(const y of [5.66,7.37])box(0x402734,x-s*.28,y,z,.19,.132,7.45);
                for(let j=-3;j<=3;j++){
                    const a=Math.abs(j)/3;
                    box(j%2?0x6a3942:0x643639,x-s*.12,1.92,z+j*1.21,.27,2.51,1.17);
                    box(0xb26647,x-s*.275,2.91,z+j*1.21,.085,.06,.84-.25*a);
                }
            }
            for(let i=0;i<9;i++){
                const z=EDGE+i*9.2;
                box(0x703f41,x-s*.26,5.45,z,.62,10.9,.69);
                for(const y of [.79,3.5,9.83])box(bronze,x-s*.25,y,z,.87,.29,.81);
                const at=(u,y)=>[C+s*u,y,z];
                beam(0x985241,...at(WIDTH/2,10.2),...at(22,17.1),.67,.69);
                beam(0x865149,...at(22,17.1),...at(0,20),.64,.65);
                beam(0x69404a,...at(WIDTH/2,8.1),...at(26.5,12.8),.38,.39);
                beam(0x8b4540,...at(0,12.8),...at(WIDTH/2,12.8),.4,.47);
                beam(bronze,...at(0,12.57),...at(21,12.57),.073,.44);
                for(let j=0;j<4;j++){
                    const start=5.5*j;
                    beam(timber,...at(start,12.94),...at(start+5.5,18.96-j*.72),.32,.32);
                    beam(timber,...at(start+5.5,18.96-j*.72),...at(start+5.5,12.94),.26,.27);
                }
                if(i>0 && i<8) {
                    const a=C+s*19.6;
                    box(ink,a,10.66,z,.12,3.9,.12);
                    box(bronze,a,8.92,z,1.46,.28,1.46);
                    light.box(skylight,a,8.24,z,.96,1.16,.96);
                    box(bronze,a,7.55,z,1.26,.21,1.26);
                    for(const side of [-1,1])box(ink,a+side*.42,8.24,z,.075,1.4,1.08);
                    // Hanging jewels below the hoist lights.
                    light.box(gold,a,7.09,z,.33,.33,.33,Math.PI/4);
                }
            }
            box(ink,C+s*4.46,20.3,C,.68,.77,WIDTH);
            for(let i=0;i<8;i++)light.box(0x8279ac,C+s*2.2,20.73,6.2+i*9.2,3.89,.08,8.61);
            for(const z of [EDGE+.11,FAR-.11]){
                for(let j=0;j<7;j++){
                    const a=C+s*(7.96+j*4.37);
                    box(0x684044,a,6.2,z,.31,12.4,.36);
                    for(const y of [1.33,5.5,9.86])box(bronze,a,y,z,.35,.25,.4);
                }
                box(0x713f40,C+s*20.3,2.5,z,32.6,.42,.316);
            }
        }
        // The back wall reads as a single oversized bell wheel of stained glass.
        const cy=10.77;
        for(const [r,tint] of [[8.16,ink],[7.9,bronze],[7.56,ink],[7.33,0x8266ac],[6.49,ink],[6.21,0xe69580],[5.07,ink],[4.85,skylight],[3.03,ink],[2.63,0x793d53],[1.74,gold]]){
            light.circle(tint,C,cy,EDGE+.17+.043*(8.2-r),r);
        }
        for(let i=0;i<24;i++){
            const a=i*Math.PI/12, x=Math.cos(a), y=Math.sin(a);
            beam(ink,C+1.69*x,cy+1.69*y,2.2,C+7.55*x,cy+7.55*y,2.2,i%3?.105:.23,.165);
            light.box(i%3?gold:jade,C+x*6.95,cy+y*6.95,2.4,.58,.58,.24,Math.PI/4+a);
        }
        box(ink,C,cy,2.61,1.85,1.85,.19,Math.PI/4);
        light.box(jade,C,cy,2.82,.92,.92,.12,Math.PI/4);
        // Northern wall targets align with the long-distance practice lanes.
        for(const side of [-1,1]) for(let i=0;i<3;i++){
            const x=C+side*(18.5+i*6.95),y=[1.45,2.77,1.88][i];
            for(const [j,tint] of [ink,0xe2b975,0x61344a,0xffc876,0xc33e41,gold].entries())
                light.circle(tint,x,y,EDGE+.36+j*.03,1.32-.23*j);
        }
        sign('L O N G   R A N G E',C,1.72,2.35,11.8,1.55);
        // Inlaid colored strips identify rank in every aisle. Keep the center open.
        for(const row of maze.displays)for(const [i,[cx,cz]] of row.entries()){
            const x=cx*CELL,z=cz*CELL;
            fittings.inlay(ink,x,.024,z,2.48,1.89);
            light.inlay(badge[i],x,.035,z+.88,2.29,.088);
        }
        // The loading bay faces the player on the return trip. Tall enamel
        // ribbons mark the clear aisle to the doors from across the room.
        for(const side of [-1,1]) {
            for(let i=0;i<5;i++) {
                const x=C+side*(10.14+4.37*i), top=11.25, end=i%2?5.35:4.21;
                const z=FAR-.18;
                box(i%2?0x744058:0x24515e,x,(top+end)/2,z,3.16,top-end,.053);
                box(i%2?0x744058:0x24515e,x,end,z,2.235,2.235,.054,Math.PI/4);
                for(const s of [-1,1]) {
                    box(bronze,x+1.49*s,(top+end)/2,z-.074,.076,top-end,.065);
                    beam(bronze,x+1.49*s,end,z-.074,x,end-1.49,z-.074,.076,.065);
                }
                box(bronze,x,top,z-.07,3.65,.23,.165);
                const a=(top+end)/2;
                light.box(i%2?gold:jade,x,a,z-.092,1.42,1.42,.066,Math.PI/4);
                box(ink,x,a,z-.16,1.16,1.16,.051,Math.PI/4);
                light.box(skylight,x,a,z-.226,.42,.42,.06,Math.PI/4);
                for (const s of [-1,1])light.box(gold,x,a+s*1.26,z-.19,.218,.218,.09,Math.PI/4);
            }
            for(let i=0;i<4;i++){
                const z=FAR-4.7-i*4.3;
                box(bronze,C+side*.58,.017,z,1.34,.019,.148,0,side*.43);
            }
            for(const y of [1.28,3.6])box(0x714143,C+side*1.49,y,FAR-.359,2.74,.165,.15);
            box(bronze,C+side*.46,1.87,FAR-.44,.14,.78,.14);
            box(ink,C+side*3.68,3.4,FAR-.58,.79,1.54,.34);
            light.box(skylight,C+side*3.68,3.4,FAR-.696,.6,1.19,.24);
            box(bronze,C+side*3.68,3.4,FAR-.83,.095,1.2,.1);
        }
        for(const [i,r] of [1.95,1.7,1.51,1.37,.65,.49].entries()){
            light.box([ink,gold,ink,jade,ink,skylight][i],C,9.66,FAR-.22-.09*i,r,r,.054,Math.PI/4);
        }
        // Chalk baselines, drill lanes and the loading bay return arch.
        for(const side of [-1,1]){
            const x=side<0?9.6:64;
            for(const a of [-1,1])box(bronze,x+a*5.39,.012,33,.112,.021,46);
            box(bronze,C+side*7.5,.018,35,.071,.014,58);
            box(0x614040,C+side*3.68,4.4,FAR-.25,.87,8.8,.65);
            light.box(jade,C+side*2.98,3.15,FAR-.53,.153,6.3,.093);
            beam(bronze,C,7.74,FAR-.36,C+side*3.67,6.2,FAR-.36,.49,.35);
        }
        box(ink,C,3.3,FAR-.13,6.12,6.6,.24);
        light.box(jade,C,3.1,FAR-.26,.09,6.2,.05);
        sign('B E L L W I C K',C,5.55,FAR-.48,5.62,1.25,Math.PI);
        sign('V A U L T',9.6,4.51,54.4,8,1.47,Math.PI);
        sign('S L A L O M',64,4.51,54.4,8,1.47,Math.PI);
        for(const x of [9.6,64]){
            for(const s of [-1,1])box(bronze,x+s*3.55,8.81,54.4,.096,8.24,.096);
            sign(x<C?'J U M P':'S L A L O M',x,4.51,54.4,8,1.47);
        }
        for(const b of obstacles) {
            const {x,z,w,h,d}=b, vault=x<C, tint=vault?jade:coral;
            frame.box(vault?0x674334:0x5a3241,x,h/2,z,w,h,d);
            for(const side of [-1,1]){
                box(0xa67048,x+side*(w/2-.11),h/2,z,.17,h,d+.041);
                box(bronze,x,h/2,z+side*(d/2-.095),w+.032,h,.158);
            }
            light.box(tint,x,h+.008,z,w,.016,d);
            box(0x5c403d,x,h+.024,z,w-.27,.025,d-.28);
            if(!vault){
                const dir=x>64?-1:1;
                for(const side of [-1,1])for(const offset of [-.4,.45])
                    light.box(coral,x+offset*dir,1.25+side*.33,z+d/2+.03,1.18,.197,.055,-dir*side*.62);
            }else{
                for(const side of [-1,1])beam(bronze,x+side*(w/2-.21),.093,z+d/2+.026,x-side*(w/2-.21),h-.098,z+d/2+.026,.14,.062);
            }
        }
        walls.push(frame.finish());
        fittings.finish();light.finish();finishSigns();
        return walls;
    }
    const api={map,plan,build,entrance,support,canStand,solid,stations};
    if(typeof module!=='undefined' && module.exports)module.exports=api;
    else root.Warehouse=api;
})(typeof globalThis!=='undefined'?globalThis:this);
