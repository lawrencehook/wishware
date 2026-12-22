// A brass fanlight and a painted, bound oak leaf. All the doors on a floor
// share one painting and one stationary mesh. The leaf stays the ray target,
// with the original hinge, size, collision gate and spray surface.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.VaultDoors=factory();
})(globalThis,function(){
    'use strict';
    const palettes=[
        {tone:['#392535','#633739','#83453a','#ad6546'],glass:['#112e39','#23666a','#32867d','#86d9b5','#ffe4a0']},
        {tone:['#182334','#21344c','#294455','#44606b'],glass:['#102236','#184f63','#276c82','#7ed7d9','#fff1b1']},
        {tone:['#30212d','#422838','#623140','#82404a'],glass:['#2a203f','#743759','#a14567','#ff8f7e','#ffdfa1']}
    ];
    const scheme=d=>palettes[(d-1)%3];
    const tau=2*Math.PI;
    function paint(canvas,depth){
        const c=canvas.getContext('2d');
        if(!c?.createLinearGradient)return false;
        canvas.width=512;canvas.height=512;
        c.scale(1,.8);
        const {tone,glass}=scheme(depth);
        let state=613+depth;
        const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
        const rect=(key,x,y,w,h)=>{c.fillStyle=key;c.fillRect(x,y,w,h)};
        const line=(key,width,...xy)=>{
            c.beginPath();c.moveTo(xy[0],xy[1]);
            for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
            c.lineWidth=width;c.strokeStyle=key;c.stroke();
        };
        const disc=(key,x,y,r)=>{
            c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=key;c.fill();
        };
        const stroke=(key,width)=>{
            c.lineWidth=width;c.strokeStyle=key;c.stroke();
        };
        function gradient(x,y,u,v,keys){
            const paint=c.createLinearGradient(x,y,u,v);
            keys.forEach((k,i)=>paint.addColorStop(i/(keys.length-1),k));
            return paint;
        }
        const dark='#191828',high='#ffe6a6';
        const brass=gradient(70,90,365,560,['#774533','#e6a568','#955538','#ffc479','#74402f','#d08345']);
        // Long bands of quarter-sawn timber. Their low-frequency colour
        // changes remain legible in the mip levels at the far end of a hall.
        rect(dark,0,0,512,640);
        c.lineCap='round';c.lineJoin='round';
        for(let i=0;i<8;i++){
            const left=i*64;
            const wood=gradient(left,0,left+43,635,[tone[0],tone[1],tone[2+(i%2)],tone[2],tone[1],dark]);
            rect(wood,left+1,0,62,640);
            rect('#ffce881f',left+2,0,3,620);
            rect('#140f1c4f',left+59,0,4,638);
            c.save();c.beginPath();c.rect(left+2,0,60,640);c.clip();
            for(let j=0;j<62;j++){
                const x=left+rand()*62,y=rand()*665-62,d=20+rand()*189,s=4+rand()*8;
                c.beginPath();c.moveTo(x,y);
                c.bezierCurveTo(x+s,y+d*.52,x-s,y+d*.71,x+1,y+d);
                stroke(j%3?'#ffce7d19':'#0f102437',rand()*3+.3);
            }
            c.restore();
            for(let j=0;j<3;j++){
                const x=left+12+rand()*38,y=40+rand()*560;
                line('#1c112480',2.1,x-1,y-24,x+2,y-4,x-1,y+10,x,y+22);
                line('#f6bd7c33',1,x,y-24,x+3,y-6);
            }
        }
        const arch=(w,h)=>{
            c.beginPath();c.moveTo(256-w,619);c.lineTo(256-w,195);
            c.bezierCurveTo(256-w,103,182,h+42,256,h);
            c.bezierCurveTo(330,h+42,256+w,103,256+w,195);
            c.lineTo(256+w,619);
        };
        // Moldings cast a cool wide shadow below a narrower warm highlight.
        arch(208,21);stroke(dark,44);stroke(tone[3],32);stroke(tone[1],17);stroke(brass,6);
        arch(174,62);stroke('#170f21a1',10);stroke('#fdcb7d6b',3);
        function rivet(x,y,r=6){
            disc('#100e1cc2',x+2,y+4,r+1);
            disc('#542f29',x,y,r);
            disc('#b77840',x-.5,y-1,r*.74);
            disc('#fff1ae',x-r*.31,y-r*.36,r*.28);
        }
        for(const side of [-1,1]){
            c.save();
            if(side===1){c.translate(512,0);c.scale(-1,1)}
            rect('#100e18aa',0,0,28,640);rect(tone[2],3,2,18,638);
            rect('#ffcc8057',16,0,4,640);
            for(const y of [75,146,228,326,418,552])rivet(49,y,5);
            for(const y of [99,520]){
                c.beginPath();c.moveTo(0,y-22);c.lineTo(101,y-11);
                c.quadraticCurveTo(119,y-7,140,y-20);
                c.lineTo(163,y);c.lineTo(140,y+20);
                c.quadraticCurveTo(119,y+7,101,y+11);
                c.lineTo(0,y+22);c.closePath();
                stroke('#1f1526',10);c.fillStyle='#303543';c.fill();
                line('#818078',2.5,1,y-15,112,y-6,144,y-10);
                line('#12152a',4,0,y+12,104,y+7,147,y+9);
                for(const x of [14,50,89,139])rivet(x,y,7);
            }
            c.restore();
        }
        const cy=286;
        disc('#180f2399',256,cy+8,159);disc(brass,256,cy,155);
        disc(dark,256,cy,147);disc(gradient(150,170,313,425,[glass[0],glass[1],glass[0]]),256,cy,121);
        for(let j=0;j<36;j++){
            const a=j*tau/36,s=Math.sin(a),u=Math.cos(a);
            if(j%6===0)rivet(256+s*135,cy+u*135,6);
            else line(j%2?'#aa7244':'#f0b776',3,256+s*130,cy+u*130,256+s*140,cy+u*140);
        }
        c.beginPath();c.arc(256,cy,122,0,tau);stroke(brass,5);
        // Inlaid emblems recall the bell keeper's tree, the water wheel
        // and the first autumn moths. Their silhouettes carry the colour cue.
        c.save();c.translate(256,cy);
        if((depth-1)%3===0){
            function twig(x,y,angle,len,w,order){
                const nx=x+Math.sin(angle)*len,ny=y-Math.cos(angle)*len;
                line('#221824',w+3,x+1,y+2,nx+1,ny+2);
                line('#d4934f',w,x,y,nx,ny);line(high,w*.24,x-w*.24,y,nx,ny);
                if(!order){
                    c.save();c.translate(nx,ny);c.rotate(angle);
                    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-15,-9,0,-24);
                    c.quadraticCurveTo(14,-9,0,0);c.fillStyle=rand()<.5?glass[3]:high;c.fill();
                    c.restore();
                    return;
                }
                twig(nx,ny,angle-.49,len*.72,w*.61,order-1);
                twig(nx,ny,angle+.49,len*.72,w*.61,order-1);
            }
            twig(0,56,0,55,16,3);
            for(const side of [-1,1]){
                twig(0,29,side*1.08,38,10,2);
                line('#df9e57',7,0,41,24*side,68,62*side,78);
                line(high,3,0,48,13*side,76,33*side,84);
            }
        }else if((depth-1)%3===1){
            disc(high,0,0,19);disc(glass[3],0,0,12);
            for(let i=0;i<8;i++){
                c.rotate(tau/8);
                c.beginPath();c.moveTo(4,-22);c.bezierCurveTo(28,-35,33,-76,6,-100);
                c.bezierCurveTo(14,-75,-29,-47,4,-22);
                c.fillStyle=i%2?glass[3]:glass[2];c.fill();stroke('#f8c882',3);
                disc(high,33,-85,4);
            }
        }else{
            for(const side of [-1,1]){
                c.save();c.scale(side,1);
                c.beginPath();c.moveTo(6,-16);c.quadraticCurveTo(34,-67,93,-57);
                c.quadraticCurveTo(87,-9,49,10);c.quadraticCurveTo(69,44,24,76);
                c.quadraticCurveTo(16,40,6,12);c.closePath();c.fillStyle=glass[2];c.fill();stroke(high,4);
                line('#eea867',4,8,4,60,-36);disc('#291c36',53,-23,15);disc(glass[3],53,-23,10);
                line(brass,4,0,-21,18,-59,40,-70);
                c.restore();
            }
            line('#e4a156',13,0,-22,0,38);disc(high,0,-26,10);
        }
        c.restore();
        // Kick plate and handle backplate line up with the relief geometry.
        rect('#121526',0,586,512,54);rect('#7c4e3d',0,586,512,4);rect(brass,0,592,512,3);
        for(let j=0;j<10;j++)rivet(22+j*52,614,7);
        for(const x of [65,447]){
            disc(dark,x,341,29);disc(brass,x,341,23);disc('#343044',x,341,15);rivet(x,341,9);
        }
        // Flecks of patina and short reflected glints. No per-frame noise.
        for(let i=0;i<730;i++){
            const x=rand()*512,y=rand()*640;
            rect(rand()<.43?'#fff8be31':'#22102049',x,y,rand()*3,1+rand()*3);
        }
        return true;
    }

    // Each pup's home is in the cell immediately beyond the threshold.
    // A chase can move the creature but never its original wax trail.
    function tracks(doors,pup,point,quad,ix){
        const {litter:l,postHeading:h}=pup;
        const x=Math.round(l.x/3.2-Math.sin(h)),z=Math.round(l.z/3.2-Math.cos(h));
        const door=doors.find(d=>d.x===x&&d.z===z);
        if(!door)return;
        const side=Math.sign(door.axis==='x'?x*3.2-l.x:z*3.2-l.z);
        const p=(a,y,b,k)=>point(door,a,y,b*side,k);
        // The wax flows over the brass collar and down the timber. Keep
        // every drop on the fixed frame, clear of the swinging leaf.
        for(const s of [-1,1]){
            const lengths=s<0?[.19,.56,.12,.32]:[.43,.12,.24,.15];
            for(let j=0;j<4;j++){
                const u=1.46*s-.091+j*.061,len=lengths[j];
                let last;
                // Uneven, narrowing strands and a bead at each tip.
                for(const [y,b,w,drift] of [[1.944,.346,.032,0],[1.913,.345,.031,0],[1.88,.26,.033,0],
                    [1.88-.3*len,.26,.019,-.006],[1.88-.8*len,.256,.012,.004],[1.88-len,.265,.017,.004],
                    [1.861-len,.263,.013,.006],[1.855-len,.254,.003,.006]]){
                    const x=u+drift*s;
                    const row=[p(x-w,y,b,7),p(x-.004,y,b+.006,4),p(x+w,y,b,8)];
                    if(last)for(let i=0;i<2;i++)quad(last[i],last[i+1],row[i+1],row[i]);
                    last=row;
                }
            }
        }
        // Uneven pairs of prints lead toward the sill. Their height clears
        // the lamp's floor wash and stays below the combat warning plane.
        function pad(x,z,w,h){
            const center=p(x-.17*w,.028,z,4);
            const edges=w>.04?8:6;
            let last=p(x+w,.018,z,7);
            for(let i=1;i<=edges;i++){
                const a=i*tau/edges;
                const next=p(x+w*Math.cos(a),.018,z+h*Math.sin(a),i>4?8:7);
                ix.push(center,last,next);
                last=next;
            }
        }
        for(const s of [-1,1])for(let j=0;j<4;j++){
            const x=s*(.52+(j%2)*.23+j*.07),z=.27+j*.29+(s<0?.10:0);
            pad(x,z,.094,.072);
            for(let i=-1;i<=1;i++)pad(x+i*.073-s*.031,z-.113+.025*i*i,.026,.038);
        }
        return {door,side};
    }

    // A mouse with wax on its feet climbed to the brass pull. These
    // small scuffs stay fixed to the oak through the whole swing.
    function smudges(T,material,side){
        const vertices=[],colors=[];
        const [shade,amber,gold,shine]=[0x72372a,0xc16a30,0xffb75f,0xffe5a8]
            .map(k=>new T.Color(k).convertSRGBToLinear());
        function tri(a,b,c,center,start,end){
            vertices.push(...a,...b,...c);
            for(const dye of [center,start,end])colors.push(dye.r,dye.g,dye.b);
        }
        function print(x,y,angle,s){
            const u=s*Math.cos(angle),v=s*Math.sin(angle);
            function at(dx,dy,z){return [x+dx*u-dy*v,y+dx*v+dy*u,side*z]}
            function pad(a,b,w,h){
                const center=at(a-.14*w,b+.25*h,.094);
                let last=at(a+w,b,.089),tint=amber;
                for(let j=1;j<=10;j++){
                    const next=at(a+w*Math.cos(j*tau/10),b+h*Math.sin(j*tau/10),.089);
                    const dye=j===3?shine:j<5?gold:j<7||j===10?amber:shade;
                    tri(center,last,next,gold,tint,dye);
                    last=next;tint=dye;
                }
            }
            pad(0,0,.086,.066);
            for(let i=-1;i<=1;i++)pad(i*.069,.118-.03*i*i,.027,.038);
            for(const u of [-.033,.018])
                tri(at(u-.014,-.04,.089),at(u,-.21-u*2,.088),at(u+.012,-.04,.089),amber,shade,amber);
        }
        print(2.115,1.14,-.39,1);
        print(2.249,.84,.37,.79);
        print(1.955,.63,-.35,.66);
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        const prints=new T.Mesh(g,material);
        prints.name='Waxy paw prints';
        return prints;
    }

    // One batched, double-sided leaded fanlight above the actual lintels.
    // No new lamp, transparent pane, depth prepass or collision surface.
    function windows(T,doors,depth,fitted,enemies){
        const points=[],colors=[],ix=[];
        const {glass}=scheme(depth);
        const palette=[...glass,'#1f1a28','#50383a','#aa7140','#f3bd77','#392938','#675055']
            .map(color=>new T.Color(color).convertSRGBToLinear());
        function point(d,x,y,z,k,power=1){
            const c=palette[k],axis=d.axis==='x',index=points.length/3;
            points.push(3.2*d.x+(axis?z:x),y,3.2*d.z+(axis?-x:z));
            colors.push(c.r*power,c.g*power,c.b*power);
            return index;
        }
        function quad(a,b,c,d){ix.push(a,b,c,c,d,a)}
        for(const door of doors){
            const leaf=(r,a,z,k,power)=>point(door,1.57*r*Math.cos(a),3.55+1.35*r*Math.sin(a),z,k,power);
            const parts=18;
            for(let j=0;j<parts;j++){
                const a=Math.PI*j/parts,b=Math.PI*(j+1)/parts;
                const weather=.8+.1*Math.sin(j*46)+.13*Math.cos(j*12);
                // Curved outer casing, brass inner lip and blocks of old slate.
                quad(leaf(1,a,-.19,6),leaf(1,b,-.19,6),leaf(1,b,.19,7),leaf(1,a,.19,7));
                for(const side of [-1,1]){
                    function ribbon(r1,r2,z1,z2,k1,k2,k=1){
                        quad(leaf(r1,a,z1*side,k1,k),leaf(r2,a,z2*side,k2,k),
                            leaf(r2,b,z2*side,k2,k),leaf(r1,b,z1*side,k1,k));
                    }
                    ribbon(.78,1,.16,.19,5,j%2?9:10,weather);
                    ribbon(.9,.97,.23,.2,6,8,weather);
                    ribbon(.72,.8,.16,.22,9,6);
                    ribbon(.705,.72,.13,.16,8,7);
                    const base=side*.065;
                    // Morning light spreads out from the centre. Thin lead
                    // came follows each segment. The upper arc is opaque.
                    quad(leaf(.08,a,base,4),leaf(.7,a,base,j%2),leaf(.7,b,base,1),leaf(.08,b,base,3));
                    ribbon(.64,.695,.08,.11,1,3,weather);
                    quad(leaf(.38,a,base,2),leaf(.56,(a+b)*.5,base+side*.01,j%2?3:2),
                        leaf(.38,b,base,2),leaf(.22,(a+b)*.5,base+side*.01,3));
                    quad(leaf(.07,a,.11*side,8),leaf(.71,a,.11*side,5),
                        leaf(.71,a+.019,.11*side,5),leaf(.07,a+.04,.11*side,7));
                    if(j%3===1){
                        const mid=(a+b)*.5;
                        quad(leaf(.59,mid,.14*side,8),leaf(.49,mid-.046,.14*side,4),
                            leaf(.42,mid,.14*side,3),leaf(.49,mid+.046,.14*side,4));
                    }
                }
                // The glass behind the clapper is shared by both approaches.
                ix.push(leaf(.1,a,0,3),leaf(.1,b,0,3),leaf(0,0,0,4));
            }
            for(const side of [-1,1]){
                const p=(x,y,z,k)=>point(door,x,y,z*side,k);
                if(fitted){
                    // Set the fan into a deep timber screen. The stone sides
                    // meet the arch at x = ±1.32. The cornice reaches the
                    // ceiling, leaving no strip of sky above a closed door.
                    function plank(x1,x2,y1,y2,z,key,light){
                        quad(p(x1,y1,z,light),p(x2,y1,z,light),p(x2,y2,z,key),p(x1,y2,z,key));
                    }
                    plank(-1.34,1.34,3.52,6,.028,5,6);
                    for(let i=0;i<10;i++){
                        const a=1.32*(i-5)/5;
                        plank(a+.008,a+.258,3.7,5.74,.038,i%2?9:5,i%2?6:10);
                    }
                    plank(-1.32,1.32,5.45,5.61,.067,6,5);
                    plank(-1.32,1.32,5.49,5.51,.071,7,8);
                    plank(-1.32,1.32,5.67,5.88,.068,5,9);
                    for(const s of [-1,1]){
                        quad(p(.04*s,5.07,.08,8),p(1.32*s,4.48,.08,6),
                            p(1.32*s,4.68,.08,7),p(.04*s,5.18,.08,6));
                        quad(p(.28*s,5.24,.081,7),p(1.32*s,4.78,.081,6),
                            p(1.32*s,4.83,.081,7),p(.28*s,5.26,.081,6));
                    }
                    quad(p(-.12,5.17,.09,7),p(0,5.31,.09,8),p(.12,5.17,.09,7),p(0,4.99,.09,8));
                }
                // Slender corbels stop above a jumping Ranger's head.
                for(const s of [-1,1]){
                    quad(p(s*1.55,2.83,.27,6),p(s*1.55,3.52,.27,5),
                        p(s*.86,3.31,.27,7),p(s*1.22,3.14,.27,7));
                    quad(p(s*1.49,2.97,.28,6),p(s*1.52,3.35,.28,9),
                        p(s*1.07,3.32,.28,6),p(s*1.29,3.19,.28,8));
                }
                quad(p(-.19,4.74,.246,9),p(-.1,4.98,.246,8),p(.1,4.98,.246,8),p(.19,4.74,.246,9));
                quad(p(-.12,4.76,.25,7),p(0,4.95,.25,4),p(.12,4.76,.25,7),p(0,4.61,.25,6));
            }
        }
        const pup=depth===8&&enemies?.find(e=>e.litter);
        const den=pup&&tracks(doors,pup,point,quad,ix);
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(points,3));
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        g.setIndex(ix);g.computeBoundingSphere();
        const fan=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
        fan.name='Gallery fanlights';
        if(den)fan.userData.den=den;
        return fan;
    }

    function build(T,world,map,depth,timber,metal,compare=false,enemies){
        if(!depth||!map.doors?.length)return;
        const fan=windows(T,map.doors,depth,!!map.grid?.doorBounds,enemies);
        world.add(fan);
        const canvas=document.createElement('canvas');
        let material=timber;
        if(paint(canvas,depth)){
            const map=new T.CanvasTexture(canvas);
            map.encoding=T.sRGBEncoding;map.anisotropy=4;
            fan.userData.disposableTexture=map;
            // A faint pigment term keeps the seal legible inside dark turns.
            material=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,
                emissiveIntensity:.21,roughness:.81,metalness:.13});
        }
        const rings=new T.TorusGeometry(.102,.023,5,16);
        const bronze=new T.MeshStandardMaterial({color:0xb07336,roughness:.58,metalness:.43});
        const settings=[];
        function mount(leaf,hinge,door){
            const den=fan.userData.den;
            if(den&&den.door===door)hinge.add(smudges(T,fan.material,den.side));
            // Compress the painting to a sliver of outer wood on all thin
            // edges instead of repeating the medallion over the hinge.
            const {normal,uv}=leaf.geometry.attributes;
            for(let i=0;i<uv.count;i++)if(Math.abs(normal.getZ(i))<.5)
                uv.setX(i,.02+uv.getX(i)*.017);
            leaf.name='Guild door';
            leaf.material=material;
            const handles=[];
            for(const side of [-1,1]){
                const ring=new T.Mesh(rings,bronze);
                ring.name='Brass pull';
                ring.position.set(2.305,1.42,side*.143);
                ring.rotation.x=side*.24;
                hinge.add(ring);
                handles.push(ring);
            }
            if(!compare)return;
            const earlier=[];
            for(const y of [.5,2.7]){
                const bar=new T.Mesh(new T.BoxGeometry(2.62,.12,.21),metal);
                bar.position.set(1.32,y,0);earlier.push(bar);hinge.add(bar);
            }
            const knob=new T.Mesh(new T.SphereGeometry(.065,8,6),metal);
            knob.position.set(2.38,1.45,.16);earlier.push(knob);hinge.add(knob);
            for(const o of earlier)o.visible=false;
            settings.push({leaf,earlier,handles});
        }
        function select(id){
            fan.visible=id==='ribs'||id==='sunset';
            for(const {leaf,earlier,handles} of settings){
                leaf.material=id==='plain'?timber:material;
                for(const o of earlier)o.visible=id==='plain';
                for(const o of handles)o.visible=id!=='plain';
            }
        }
        return {mount,select};
    }
    // Find a view down a real corridor without starting inside a doorway.
    function view(run){
        let best=-Infinity,pose;
        for(const door of run.maze.doors){
            const x=door.x*3.2,z=door.z*3.2;
            for(const d of [4.6,4.1,3.7,3.3,2.7])for(const sign of [1,-1]){
                const dx=door.axis==='x'?sign:0,dz=door.axis==='x'?0:sign;
                const p={x:x+d*dx,z:z+d*dz},to={x:x+1.68*dx,z:z+1.68*dz};
                if(!run.canStand(p.x,p.z,.38)||!run.clearLine(p,to))continue;
                let score=d;
                for(const e of run.enemies){
                    const gap=Math.hypot(p.x-e.x,p.z-e.z);
                    if(gap<13&&run.clearLine(p,e))score-=13-gap;
                }
                if(score>best){
                    best=score;
                    pose={...p,angle:Math.atan2(dx,dz),pitch:.13,door};
                }
            }
        }
        return pose;
    }
    return {paint,windows,build,view};
});
