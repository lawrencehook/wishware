// The plan is static for a visit. Paint it once at screen resolution, then
// composite live actors, damage and the simulated Ranger's aim at 30 Hz.
function campaignWatch(canvas){
    const ctx=canvas.getContext('2d'),base=document.createElement('canvas');
    const town=MazeWorld.town(),cell=3.2,turn=Math.PI*2;
    const stops={inn:[3,11],keeper:[5.97,9.66],guide:[7.45,8.5],smith:[5.44,4.94],workshop:[3,4],rowan:[8,3],waygate:town.exit};
    let last,lastRoute,lastWork,ratio,w,h,scale,ox,oy,unit;
    const x=u=>ox+scale*u,z=v=>oy+scale*v;
    const dark='#071923',cream='#f3db9e',mint='#9fffe1';

    function circle(g,u,v,r,color){
        g.beginPath();g.arc(u,v,r,0,turn);g.fillStyle=color;g.fill();
    }
    function ring(g,u,v,r,color,width){
        g.beginPath();g.arc(u,v,r,0,turn);g.strokeStyle=color;g.lineWidth=width;g.stroke();
    }
    function line(g,u,v,a,b,t,width){
        g.beginPath();g.moveTo(u,v);g.lineTo(a,b);
        g.strokeStyle=t;g.lineWidth=width;g.stroke();
    }
    function facet(g,color,points){
        g.beginPath();
        for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
        g.closePath();g.fillStyle=color;g.fill();
    }
    function wash(g,u,v,r,color){
        const gradient=g.createRadialGradient(u,v,0,u,v,r);
        gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
        g.fillStyle=gradient;g.fillRect(u-r,v-r,2*r,2*r);
    }

    // One small atlas. Silhouettes carry the role even in grayscale.
    const sheet=document.createElement('canvas'),tile=48;
    const symbols={roamer:0,sentinel:1,hunter:2,caster:3,guardian:4,loot:5,spent:6,ranger:7};
    function makeAtlas(){
        sheet.width=tile*8;sheet.height=tile;
        const g=sheet.getContext('2d'),ink='#321e31',light='#fff2bb';
        function select(id){
            g.setTransform(tile/24,0,0,tile/24,(symbols[id]+.5)*tile,tile/2);
            g.lineJoin='round';g.lineCap='round';
        }
        function cut(color,outline,highlight){
            facet(g,color,outline);g.strokeStyle=dark;g.lineWidth=2.1;g.stroke();
            facet(g,highlight,outline.slice(0,4).concat([0,0]));
        }
        select('roamer');
        circle(g,0,0,9,dark);circle(g,0,0,7.25,'#ec8766');
        facet(g,'#ffd296',[-6,-2,-2,-6,4,-5,-2,-2]);
        circle(g,0,1.5,3,ink);
        select('sentinel');
        cut('#f6ad73',[-8,-6,0,-10,8,-6,8,2,0,10,-8,2],light);
        facet(g,'#964239',[0,-7,6,-4,5,1,0,7]);
        facet(g,ink,[-5,-2,5,-2,0,2]);
        select('hunter');
        cut('#ff6857',[-10,-9,0,-5,10,-9,6,2,0,10,-6,2],'#ffbb86');
        facet(g,ink,[-4,-3,0,0,4,-3,0,5]);
        select('caster');
        cut('#ee9afa',[0,-11,3,-4,10,-1,4,3,1,10,-3,4,-10,1,-4,-3],'#ffe3fa');
        facet(g,'#6b386e',[0,-5,3,0,0,5,-3,0]);
        select('guardian');
        cut('#ffca74',[-10,-7,-4,-2,0,-10,4,-2,10,-7,7,5,0,10,-7,5],light);
        facet(g,'#c6433e',[-7,0,0,3,7,0,5,5,0,8,-5,5]);
        circle(g,0,2,2.25,ink);
        for(const id of ['loot','spent']){
            select(id);
            cut(id==='loot'?'#ffd276':'#777467',[0,-10,10,0,0,10,-10,0],id==='loot'?light:'#b6ac88');
            facet(g,dark,[0,-5,5,0,0,5,-5,0]);
            if(id==='loot')circle(g,0,0,2,'#ffd276');
        }
        select('ranger');
        cut(mint,[0,-11,8,8,0,5,-8,8],'#effff0');
        facet(g,'#29b7a2',[0,-6,0,4,-5,6]);
    }
    makeAtlas();
    function mark(i,u,v,size){
        ctx.drawImage(sheet,tile*i,0,tile,tile,u-size/2,v-size/2,size,size);
    }

    // Pigment is anchored to the sheet, with every pass behind the plan.
    function paper(g,width,height){
        const paint=g.createLinearGradient(0,0,width,height);
        paint.addColorStop(0,'#112b36');paint.addColorStop(.58,'#0a1e2b');paint.addColorStop(1,'#071620');
        g.fillStyle=paint;g.fillRect(0,0,width,height);
        g.fillStyle='#8bbdb218';
        for(let v=18;v<height;v+=24)for(let u=18;u<width;u+=24)g.fillRect(u,v,1.4,1.4);
        let seed=831;
        const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
        for(let i=0;i<width*height/600;i++){
            const u=rand()*width,v=rand()*height;
            line(g,u,v,u+9+rand()*37,v+rand()*2-1,i%2?'#f6d87a07':'#04152216',1+rand()*2);
        }
    }
    function compass(g,u,v,size){
        g.save();g.translate(u,v);
        ring(g,0,0,size*.72,'#7296996b',1);
        ring(g,0,0,size*.85,'#7296994a',.85);
        for(let i=0;i<8;i++){
            const r=i%2?size*.62:size;
            facet(g,i?'#73969d94':'#ffe098',[-size*.13,0,0,-r,size*.13,0]);
            facet(g,'#264655',[0,0,0,-r,size*.13,0]);
            g.rotate(Math.PI/4);
        }
        circle(g,0,0,2,cream);g.font='bold 10px Georgia,serif';
        g.fillStyle='#e5cc94';g.textAlign='center';g.fillText('N',0,-size-3);g.restore();
    }

    const colors={arrival:'#71bba9',descent:'#7baee3',hall:'#90aaa9',chapel:'#ba90c3',
        mine:'#d3a266',gallery:'#a2b4a7',cistern:'#67cdc1',foundry:'#f18c57',barracks:'#c0776b'};
    // The same small sigils appear in the room wash and beside its name.
    function sigil(g,kind,u,v,r){
        const color=colors[kind]||cream;
        g.save();g.translate(u,v);g.scale(r/10,r/10);g.lineJoin='round';g.lineCap='round';
        switch(kind){
            case 'mine':case 'gallery':
                facet(g,color,[0,-10,4,-5,1,9,-3,-4]);
                facet(g,color,[-9,-5,-4,-2,-2,8,-7,4]);
                facet(g,color,[10,-4,7,4,3,8,5,-2]);
                break;
            case 'chapel':
                circle(g,0,6,2.6,color);
                facet(g,color,[-9,4,-6,0,-5,-5,0,-8,5,-5,6,0,9,4]);
                circle(g,0,-8,1.6,color);line(g,-3,-4,-4,0,cream,1);
                break;
            case 'foundry':
                facet(g,color,[-7,-3,-3,0,1,-10,7,0,6,6,0,9,-6,6]);
                facet(g,cream,[-3,6,1,0,3,5,0,8]);break;
            case 'barracks':
                facet(g,color,[-8,-7,0,-10,8,-7,7,3,0,9,-7,3]);
                line(g,0,-6,0,4,cream,2);line(g,-4,-3,4,-3,cream,2);break;
            case 'cistern':
                facet(g,color,[0,-10,5,-2,3,2,0,3,-3,2,-5,-2]);
                for(let i=0;i<2;i++)line(g,-8+i*3,5+3*i,8-i*3,5+3*i,color,1.6);
                break;
            case 'arrival':case 'descent':
                for(let j=0;j<3;j++){
                    const y=kind==='arrival'?6-j*5:-6+j*5;
                    line(g,-8+j*2,y,8-j*2,y,color,2.7);
                }
                break;
            default:
                for(const d of [-1,1])line(g,d*5,-5,d*5,6,color,2.8);
                line(g,-8,-7,8,-7,color,2.7);line(g,-8,8,8,8,color,2.7);
        }
        g.restore();
    }

    function label(g,name,u,v,size,align='center'){
        g.font='600 '+size+'px Georgia,serif';
        g.textAlign=align;g.lineWidth=3;g.strokeStyle='#081a27';
        g.strokeText(name,u,v);g.fillStyle='#e9d9b6';g.fillText(name,u,v);
    }
    function nameRooms(g,map,chests,padX,padZ){
        const wide=padX>=132;
        if(!wide&&(padZ<59||w<350))return;
        const names=map.rooms.filter(r=>chests.some(c=>c.room===r)||
            (wide&&(r.kind==='arrival'||r.kind==='descent')));
        const font=wide?13:w<560?10:12;
        for(const end of [-1,1]){
            const list=names.filter(r=>((wide?x(r.cx)-w/2:z(r.cz)-h/2)<0?-1:1)===end)
                .sort((a,b)=>wide?a.cz-b.cz:a.cx-b.cx);
            const step=wide?47:112,limit=wide?h:w;
            if(list.length*step>limit)continue;
            let next=wide?(end>0?92:53):58;
            for(let i=0;i<list.length;i++){
                const r=list[i],px=x(r.cx),py=z(r.cz);
                const center=Math.min(limit-step*(list.length-i-.5),Math.max(next,wide?py:px));
                next=center+step;
                const a=wide?(end<0?19:w-19):center,b=wide?center:(end<0?17:h-39);
                const t=colors[r.kind]||cream;
                if(wide)line(g,a-end*7,b+13,px,py,t+'75',.8);
                else line(g,a,b+(end<0?18:-9),px,py,t+'75',.8);
                if(wide){
                    sigil(g,r.kind,a,b,10);
                    label(g,r.name,a-end*15,b+4,font,end<0?'left':'right');
                }else{
                    sigil(g,r.kind,a,b,8);
                    label(g,r.name,a,b+17,font);
                }
            }
        }
    }

    // The five foundations and three council plots, in world metres.
    // Draw only commissioned sites into the map behind the Ranger.
    const sites=[[17.4,24.4],[38,44],[29.6,10.68],[44,24.3],[45,17],[41.55,34.61],[55.45,31.29],[16.8,46.3]];
    function drawWorks(g,months){
        const r=Math.min(16,Math.max(7,scale*.58));
        for(const {i,side} of months){
            const [a,b]=sites[i],cx=x(a/cell),cz=z(b/cell);
            const dye=side?'#ef9968':'#59c9bf';
            g.save();g.translate(cx,cz);g.scale(r/10,r/10);
            circle(g,0,1,10.7,'#092024c9');
            if(i===0){
                ring(g,0,0,7,cream,2.4);
                if(side){
                    for(let j=0;j<4;j++){g.rotate(turn/8);line(g,0,-9,0,9,dye,2)}
                    circle(g,0,0,2.5,cream);
                }else circle(g,0,0,5.5,dye);
            }else if(i===1){
                for(const [u,v] of [[-4,2],[4,2],[0,-4]]){
                    circle(g,u,v,4.6,'#a6be73');circle(g,u-1,v-1,1.8,dye);
                }
            }else if(i===3||i===6&&!side){
                g.rotate(-.16);
                for(let j=-7;j<9;j+=4)line(g,j,-5,j,5,dye,3.1);
                for(const sign of [-1,1])line(g,-9,sign*6,9,sign*6,cream,1.4);
            }else if(i===6) sigil(g,'cistern',0,0,7.5);
            else{
                // The River ward gives several families a shared roofline.
                const ward=i===4&&side;
                if(ward)g.scale(.64,.64);
                for(const u of ward?[-6,6]:[0]){
                    facet(g,'#ebc890',[u-5.8,6,u-5.8,-1,u,-7,u+5.8,-1,u+5.8,6]);
                    facet(g,dye,[u-8,0,u,-8,u+8,0]);
                    line(g,u-5,0,u+5,0,'#703c32',1.2);
                    line(g,u,3,u,6,dark,3);
                }
            }
            g.restore();
        }
    }
    function drawVillage(g,run,months){
        // Follow the meadow trail beyond the square. The village errands
        // represent stops only, so these paths have no direction arrows.
        const path=new Path2D();
        const meadow=[[22.4,24.5],[22.4,21.7],[31,21.7],[40,25],[46,23],[50,24],
            [52,32],[47,40],[43,46],[35,49],[25,48],[23,41],[22.4,32]];
        for(let i=0;i<meadow.length;i++){
            const a=meadow[i],b=meadow[(i+1)%meadow.length];
            if(!i)path.moveTo(x(a[0]/cell),z(a[1]/cell));
            path.quadraticCurveTo(x(a[0]/cell),z(a[1]/cell),x((a[0]+b[0])/(2*cell)),z((a[1]+b[1])/(2*cell)));
        }
        path.closePath();
        wash(g,x(14),z(6),7*scale,'#a8914369');
        wash(g,x(9),z(14),6*scale,'#498f6580');
        const random=MazeWorld.random('campaign-ink');
        for(let i=0;i<490;i++){
            const a=x(random()*20),b=z(random()*20),l=scale*(.07+.17*random());
            facet(g,i%2?'#142e3144':'#b5bf7140',[a,b,a+l,b-l*.35,a+l*1.8,b+.9]);
        }
        for(const [weight,tone] of [[.61,'#234642'],[.43,'#a18b5b'],[.28,'#b69f6d']]){
            g.lineWidth=scale*weight;g.strokeStyle=tone;g.stroke(path);
        }
        // Small clusters of autumn crowns and the flower beds flanking
        // the village lane. Keep the shop labels and the gate road open.
        for(const [a,b] of [[5,2],[2,6.5],[2.2,7.5],[14,2],[16,3],[17.5,6],
            [16.9,8],[18,10],[17,12.5],[15.8,14],[13,15.9],[12,17.4],
            [9,17.6],[7,16],[5.2,15],[4,13.9],[12.4,8.6],[9,12.4]]){
            const px=x(a),py=z(b),s=scale*(.62+.31*random()),gold=random()<.23;
            circle(g,px+2,py+4,s,'#132d319e');
            for(let j=0;j<7;j++){
                const angle=j*turn/7,radius=s*(.32+.21*random());
                circle(g,px+.54*s*Math.cos(angle),py+.54*s*Math.sin(angle),radius,gold?'#936036':'#23544b');
            }
            circle(g,px-.08*s,py-.14*s,s*.76,gold?'#be7941':'#427a55');
            for(let j=0;j<5;j++){
                const u=px+(random()-.68)*s,v=py+(random()-.72)*s;
                circle(g,u,v,s*.213,gold?'#e9aa50':'#699858');
            }
        }
        const road=(a,b,c,d)=>{
            line(g,x(a),z(b),x(c),z(d),'#1e423b',scale*.88);
            line(g,x(a),z(b),x(c),z(d),'#a8926282',scale*.63);
        };
        g.lineCap='round';
        road(7,2,7,10.5);road(3,4,10,4);road(2,10.5,11,10.5);
        for(const b of town.buildings){
            const u=x(b.x),v=z(b.z),a=b.width*scale/2,d=b.length*scale/2;
            const red=b.id==='inn';
            g.fillStyle='#10282c';g.fillRect(u-a-1,v-d-1,2*a+2,2*d+5);
            g.fillStyle=red?'#b5603c':'#558483';g.fillRect(u-a,v-d,2*a,2*d);
            for(let j=0;j<6;j++)line(g,u-a,v+d*(j/3-1),u+a,v+d*(j/3-1),'#f3c39055',1);
            facet(g,red?'#824535':'#3e616a',[u-a,v,u+a,v,u+a,v+d,u-a,v+d]);
            for(const side of [-1,1]){
                const tip=u+side*a,peak=u+side*.52*a;
                facet(g,side<0?'#1428388e':'#ffe8a734',[tip,v-d,peak,v,tip,v+d]);
                line(g,tip,v-d,peak,v,'#f5c8918c',1.15);
                line(g,tip,v+d,peak,v,'#f5c8918c',1.15);
            }
            line(g,u-.54*a,v,u+.54*a,v,'#edbd7e',1.6);
            g.fillStyle='#ffcf75';g.fillRect(u+.33*a,v+.3*d,.18*a,.16*d);
        }
        const fx=x(5.8),fz=z(6.4);
        circle(g,fx,fz,scale*.55,'#358d8c');ring(g,fx,fz,scale*.55,cream,1.25);
        ring(g,fx,fz,scale*.35,'#80cbbd',1.5);circle(g,fx,fz,scale*.14,'#c5f5df');
        if(months?.length)drawWorks(g,months);
        const small=w<520;
        for(const [id,[a,b]] of Object.entries(stops)){
            if(id==='rowan'&&run.highestDepth<5)continue;
            const house=id==='inn'||id==='workshop';
            const names={inn:'Inn',workshop:'Workshop',keeper:'Tansy',guide:'Kit',smith:'Bram',rowan:'Rowan',waygate:'Waygate'};
            if(!house&&id!=='waygate')circle(g,x(a),z(b),3.5,'#f2c581');
            const gate=id==='waygate';
            label(g,names[id],x(a)+(house?0:7),z(b)+(house?scale+13:gate?-11:-6),small?10:12,house?'center':'left');
        }
    }

    function trail(g,pts){
        if(!pts?.length)return;
        const path=new Path2D();
        for(const p of pts)path.lineTo(x(p[0]),z(p[1]));
        g.lineCap='round';g.lineJoin='round';
        g.strokeStyle='#081a23bf';g.lineWidth=unit*.49;g.stroke(path);
        g.setLineDash([unit*.45,unit*.41]);
        g.strokeStyle='#baf0cb';g.lineWidth=unit*.185;g.stroke(path);
        g.setLineDash([]);
        for(let i=1;i<pts.length;i++){
            const a=pts[i-1],b=pts[i],vx=x(b[0])-x(a[0]),vy=z(b[1])-z(a[1]);
            const l=Math.hypot(vx,vy);
            if(l<unit*3)continue;
            const dx=vx/l,dz=vy/l,r=unit*.38;
            for(let j=unit*1.7;j<l-unit;j+=unit*4.7){
                const u=x(a[0])+dx*j,v=z(a[1])+dz*j;
                facet(g,'#cffff1',[u+dx*r,v+dz*r,u+dz*r-dx*r,v-dx*r-dz*r,u-dz*r-dx*r,v+dx*r-dz*r]);
                g.lineWidth=.8;g.strokeStyle='#0e2732';g.stroke();
            }
        }
    }

    function build(map,run,route,months){
        const g=base.getContext('2d'),home=map===town;
        const shape=new Path2D(),loops=map.grid.contours;
        let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
        function include(a,b){
            minX=Math.min(minX,a);maxX=Math.max(maxX,a);
            minZ=Math.min(minZ,b);maxZ=Math.max(maxZ,b);
        }
        if(loops?.length)for(const loop of loops)for(const [a,b] of loop)include(a,b);
        else {
            include(.5,.5);include(map.grid.length-1.5,map.grid.length-1.5);
        }
        const pad=w<550?16:29;
        scale=Math.min((w-2*pad)/(maxX-minX),(h-2*pad)/(maxZ-minZ));
        ox=(w-scale*(minX+maxX))/2;oy=(h-scale*(minZ+maxZ))/2;
        unit=Math.max(12,Math.min(16,Math.min(w,h)*.03));
        if(loops?.length){
            for(const loop of loops){
                loop.forEach(([a,b],i)=>{if(i)shape.lineTo(x(a),z(b));else shape.moveTo(x(a),z(b))});
                shape.closePath();
            }
        }else if(home){
            for(let i=0;i<town.outline.length;i+=2)shape.lineTo(x(town.outline[i]-.5),z(town.outline[i+1]-.5));
            shape.closePath();
        }else map.grid.forEach((row,v)=>row.forEach((value,u)=>{
            if(!value)shape.rect(x(u-.5),z(v-.5),scale,scale);
        }));
        g.setTransform(ratio,0,0,ratio,0,0);
        g.lineJoin='round';g.lineCap='round';
        paper(g,w,h);
        const edge=x(minX),top=z(minZ);
        // Old survey lines and a narrow cut edge behind the true contour.
        if(loops?.length||home){
            for(const width of [40,39,25,24,13,11]){
                g.lineWidth=width;
                g.strokeStyle=width===40||width===25||width===13?'#51757672':'#0d2430';
                g.stroke(shape);
            }
            g.save();g.translate(0,4);
            g.strokeStyle='#061620';g.lineWidth=8;g.stroke(shape);g.restore();
            g.lineWidth=6;g.strokeStyle='#19333f';g.stroke(shape);
            g.lineWidth=4;g.strokeStyle='#62838b';g.stroke(shape);
            if(loops)for(const loop of loops){
                // Hachures point out of the walkable contour. Carry spacing
                // over short segments around the smaller interior islands.
                let step=2;
                for(let i=0;i<loop.length;i++){
                    const [a,b]=loop[i],[c,d]=loop[(i+1)%loop.length];
                    const n=Math.hypot(c-a,d-b);
                    if(!n)continue;
                    const dx=(c-a)/n,dz=(d-b)/n,length=n*scale;
                    for(;step<length;step+=7){
                        const u=x(a)+dx*step,v=z(b)+dz*step;
                        const l=7.8+2.5*Math.sin(.17*u+v);
                        line(g,u+dz*3,v-dx*3,u+dz*l+dx*2,v-dx*l+dz*2,'#91a58f4b',1);
                    }
                    step-=length;
                }
            }
        }
        if(!home)nameRooms(g,map,run.chests,edge,top);
        if(edge>80&&h>390)compass(g,w-43,48,21);
        const ground=g.createLinearGradient(0,0,w*.35,h);
        ground.addColorStop(0,home?'#487964':'#456a73');
        ground.addColorStop(.44,home?'#345f4e':'#284c5e');
        ground.addColorStop(1,home?'#274641':'#193046');
        g.fillStyle=ground;g.fill(shape,'evenodd');
        g.save();g.clip(shape,'evenodd');
        if(home)drawVillage(g,run,months);
        else {
            // Fade the room's characteristic colour into the stone floor.
            for(const r of map.rooms){
                const u=x(r.cx),v=z(r.cz);
                const t=colors[r.kind]||'#8a9da5';
                wash(g,u,v,scale*5.3,t+'6d');
                g.globalAlpha=.43;
                sigil(g,r.kind,u,v,Math.min(scale*1.72,23));
                g.globalAlpha=1;
            }
            g.globalAlpha=1;
            for(let j=0;j<h/16;j++)for(let i=0;i<w/27;i++){
                const a=i*27+(j%2?0:-13),b=j*16;
                if((i*3+j*7)%5<2)line(g,a,b,a+26,b,'#a4cac211',1.2);
                if((i*7+j*3)%4<1)line(g,a,b,a,b+15,'#05172122',1.1);
            }
            if(loops?.length){
                g.strokeStyle='#04132242';g.lineWidth=14;g.stroke(shape);
                g.strokeStyle='#0e1d2c80';g.lineWidth=6;g.stroke(shape);
            }
            trail(g,route);
        }
        g.restore();
        g.lineWidth=1.1;g.strokeStyle=home?'#99b589':'#d3bc86';g.stroke(shape);
        if(w>410&&h>330){
            const dist=(home?5:10),len=scale*dist/cell,y=h-15;
            line(g,15,y,15+len,y,'#9fbcb0',1.5);
            for(const a of [15,15+len])line(g,a,y-3,a,y+2,'#9fbcb0',1);
            g.font='10px system-ui';g.textAlign='left';g.fillStyle='#abc7c0';g.fillText(dist+' m',21+len,y+3);
        }
        last=map;lastRoute=route;lastWork=months?.at(-1);
    }

    // Lanes have flat ends. A ring's center stays open, matching inside()
    // in the attack code, including when the pilot stands in the safe hole.
    const warning={Refrain:'#ffb04d',Signal:'#ffdd78',Soulfire:'#e579ff',Fault:'#ff864c',Briars:'#c8ec77',Undertow:'#61ccff'};
    function danger(color){
        ctx.globalAlpha=.64;ctx.fillStyle=color;ctx.fill('evenodd');ctx.globalAlpha=1;
        ctx.strokeStyle='#541a2c97';ctx.lineWidth=3;ctx.stroke();
        ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.stroke();
    }
    function disk(a,b,r,color='#ff804e',inner=0){
        const u=x(a/cell),v=z(b/cell);
        ctx.beginPath();ctx.arc(u,v,r*scale/cell,0,turn);
        if(inner>0){ctx.moveTo(u+inner*scale/cell,v);ctx.arc(u,v,inner*scale/cell,0,turn)}
        danger(color);
    }
    function lane(a,b,c,d,r,color){
        const l=Math.hypot(c-a,d-b);
        if(!l)return;
        const sx=(d-b)*r/l,sy=(a-c)*r/l;
        ctx.beginPath();ctx.moveTo(x((a+sx)/cell),z((b+sy)/cell));
        ctx.lineTo(x((c+sx)/cell),z((d+sy)/cell));
        ctx.lineTo(x((c-sx)/cell),z((d-sy)/cell));
        ctx.lineTo(x((a-sx)/cell),z((b-sy)/cell));
        ctx.closePath();danger(color);
    }
    function area(t){
        const color=warning[t.kind]||'#ff804e';
        if(t.lane)lane(t.fromX,t.fromZ,t.x,t.z,t.radius,color);
        else if(t.length)lane(t.x-t.dx*t.length,t.z-t.dz*t.length,
            t.x+t.dx*t.length,t.z+t.dz*t.length,t.radius,color);
        else disk(t.x,t.z,t.radius,color,t.inner);
    }
    function hazard(e){
        if(e.tell)area(e.tell);
        if(e.markClock>0)disk(e.markX,e.markZ,DungeonCombat.MARK_RADIUS,warning.Soulfire);
        if(e.echoClock>0)disk(e.echoX,e.echoZ,DungeonCombat.BELL_RADIUS);
        if(e.signal)disk(e.x,e.z,1.4,warning.Signal);
        if(e.chargePhase==='windup')lane(e.x,e.z,e.x+7.65*e.chargeX,e.z+7.65*e.chargeZ,e.radius+.5,'#ff7852');
        if(e.bellClock>0)disk(e.x,e.z,DungeonCombat.BELL_RADIUS);
    }

    function creature(e){
        const u=x(e.x/cell),v=z(e.z/cell),boss=e.tier==='guardian';
        const r=unit*(boss?.78:.52),size=2*r;
        if(e.flash||e.alert||e.stagger>0)
            ring(ctx,u,v,r,e.flash?'#fffcda':e.stagger>0?'#bbe4fd':'#ff775b',1.3);
        mark(boss?symbols.guardian:e.caster?symbols.caster:symbols[e.tier]??symbols.roamer,u,v,size);
        if(e.health<e.maxHealth){
            const y=v-r-4;
            ctx.fillStyle=dark;ctx.fillRect(u-r-1,y-1,size+2,4);
            ctx.fillStyle='#ffac7d';ctx.fillRect(u-r,y,size*Math.max(0,e.health/e.maxHealth),2);
        }
    }
    function ranger(sim,u,v){
        const {run,last:a}=sim;
        const angle=-(a?.yaw||0),r=unit*.82;
        if(a?.art&&a.radius>0){
            const arc=a.art==='pulse'?Math.PI:Math.acos(Arts.profile(run,a.art).forward);
            const center=angle-Math.PI/2;
            ctx.beginPath();ctx.arc(u,v,a.radius*scale/cell,center-arc,center+arc);
            ctx.lineWidth=2;ctx.strokeStyle=a.art==='pulse'?'#c1abff':mint;ctx.stroke();
        }
        if(a?.target&&a.target.health>0){
            const t=a.target,range=Math.hypot(sim.player.x-t.x,sim.player.z-t.z)*scale/cell;
            // The bot leads a moving target. Show where the shot is aimed.
            line(ctx,u,v,u+Math.sin(angle)*range,v-Math.cos(angle)*range,a.shot?'#fff4a4':'#fff6dcaa',a.draw?1.6:1);
            ring(ctx,x(t.x/cell),z(t.z/cell),unit*.72,'#ffec9e',1);
        }
        circle(ctx,u,v,r*1.34,'#88ffe551');
        circle(ctx,u,v,r*.91,'#062327ca');
        if(run.health<run.maxHealth){
            ring(ctx,u,v,r,dark,3.5);
            ctx.beginPath();ctx.arc(u,v,r,-Math.PI/2,-Math.PI/2+turn*Math.max(0,run.health/run.maxHealth));
            ctx.strokeStyle=run.health>run.maxHealth*.3?mint:'#ffb069';ctx.lineWidth=2.15;ctx.stroke();
        }
        ctx.save();ctx.translate(u,v);ctx.rotate(angle);
        mark(symbols.ranger,0,0,r*2.3);ctx.restore();
    }

    return sim=>{
        const dpr=Math.min(2,devicePixelRatio||1);
        const width=canvas.clientWidth,height=canvas.clientHeight;
        if(width<40||height<40)return;
        const home=!sim.map,map=sim.map||town,run=sim.run;
        const months=home?sim.village?.months:undefined;
        if(last!==map||lastRoute!==sim.route||lastWork!==months?.at(-1)||w!==width||h!==height||ratio!==dpr){
            ratio=dpr;w=width;h=height;
            base.width=canvas.width=Math.round(w*ratio);
            base.height=canvas.height=Math.round(h*ratio);
            build(map,run,sim.route,months);
        }
        ctx.resetTransform();ctx.drawImage(base,0,0);
        ctx.setTransform(ratio,0,0,ratio,0,0);
        const u=x(map.exit[0]),v=z(map.exit[1]),r=unit*.8;
        const exit=run.gate&&!run.gate.open?(run.gate.kind==='pulse'?'#ceabff':'#ffa858'):'#74cfff';
        circle(ctx,u,v,r+1,dark);ring(ctx,u,v,r,exit,2);ring(ctx,u,v,r*.62,exit,1.4);
        if(home){
            const stop=stops[sim.stop]||town.start;
            ranger(sim,x(stop[0]),z(stop[1]));
            return;
        }
        for(const c of run.chests){
            const open=c.state==='open',cx=x(c.x/cell),cz=z(c.z/cell);
            if(!open)circle(ctx,cx,cz,unit*.85,c.guarded?'#ff80524b':'#ffd27629');
            mark(open?symbols.spent:symbols.loot,cx,cz,open?unit*.88:unit*1.46);
        }
        for(const e of run.enemies)hazard(e);
        if(run.fire)area(run.fire);
        for(const e of run.enemies)if(e.health>0)creature(e);
        for(const a of run.arrows)line(ctx,x(a.x/cell),z(a.z/cell),
            x((a.x-a.vx*.08)/cell),z((a.z-a.vz*.08)/cell),'#fff0a6',1.7);
        ranger(sim,x(sim.player.x/cell),z(sim.player.z/cell));
    };
}
