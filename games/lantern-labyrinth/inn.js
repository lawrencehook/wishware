/* Bellwick inn. Furniture and steps follow the collision shell in town.js.
   One painted mesh, one moving fire and lantern mesh, no additional lights. */
(function(root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.BellwickInn = factory();
})(globalThis, function() {
    'use strict';
    const TAU = Math.PI * 2;
    const oak=0x995b38, beam=0x673c30, umber=0x492936, trim=0xbc7747;
    const brass=0xe6aa56, gold=0xffd887, ivory=0xffe5ad, wine=0x9e3847, teal=0x328480, blue=0x374972;
    const atlas = {
        rug:[0,0,512,246], lake:[512,0,348,182], banner:[860,0,132,246],
        wood:[0,246,512,133], plaster:[0,379,344,133], harvest:[344,379,168,133], quilt:[512,182,348,161],
        stone:[512,343,348,169], cloth:[860,246,164,133], logs:[860,379,164,133], white:[992,0,32,32],
        charms:[32,84,136,188].map(y=>[992,y,32,52])
    };
    function random(seed) {
        return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    }

    // The atlas is drawn once. Its brush marks travel with the boards, textiles
    // and plaster. The GPU texture belongs to the current visit to Bellwick.
    let artwork;
    function paintAtlas(canvas) {
        canvas.width=1024; canvas.height=512;
        const c=canvas.getContext('2d'), r=random(71283);
        if (!c?.createLinearGradient) {
            if(c?.fillRect) { c.fillStyle='#fff'; c.fillRect(0,0,1024,512); }
            return;
        }
        function rect(color,x,y,w,h) {
            c.fillStyle=color;
            c.fillRect(x,y,w,h);
        }
        function poly(color,...p) {
            c.fillStyle=color; c.beginPath(); c.moveTo(p[0],p[1]);
            for (let i=2; i<p.length; i+=2) c.lineTo(p[i],p[i+1]);
            c.closePath(); c.fill();
        }
        function stroke(color,width,...p) {
            c.strokeStyle=color; c.lineWidth=width; c.beginPath(); c.moveTo(p[0],p[1]);
            for(let i=2; i<p.length; i+=2) c.lineTo(p[i],p[i+1]);
            c.stroke();
        }
        function diamond(x,y,a,b,color) { poly(color,x-a,y,x,y-b,x+a,y,x,y+b); }
        function disc(x,y,r,color) {
            c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,TAU); c.fill();
        }
        function tile(area,color,draw) {
            const [x,y,w,h]=area;
            c.save(); c.translate(x,y);
            c.beginPath(); c.rect(0,0,w,h); c.clip();
            rect(color,0,0,w,h); draw(w,h); c.restore();
        }
        const amber='#edb75e', sun='#ffe2a1', red='#a3404d', ink='#332746', pine='#206465';
        rect('#fff',0,0,1024,512);
        tile(atlas.wood,'#f6e3cf',(w,h)=>{
            for (let i=0; i<125; i++) {
                const x=r()*w, y=r()*h, k=9+r()*109, d=r()*4;
                const color=i%3 ? '#70292020' : '#fff9d673';
                poly(color,x-k,y,x,y-d,x+k,y+d*.35,x,y-d+r()*3);
            }
            for(const [x,y] of [[98,87],[362,34]]) {
                for(let i=0;i<4;i++) {
                    const w=15+i*11, h=4+i*3;
                    stroke('#63322a54',1.7, x-w*1.8,y, x-w*.5,y-h*.7, x,y-h, x+w*.76,y-h*.5, x+w*2,y+2);
                    stroke('#7c492f54',1.7, x-w*1.3,y, x,y+h*.86, x+w*1.6,y+2);
                }
                diamond(x,y,12,3,'#70432d7d');
            }
        });
        tile(atlas.plaster,'#faefdd',(w,h)=>{
            for(let i=0;i<245;i++){
                const x=r()*w,y=r()*h,k=2+34*r();
                poly(i%4?'#8843540d':'#fffce377', x-k,y, x+5,y-k*.6, x+k,y-k*.49, x-4,y+6);
            }
            for(let x=0;x<w;x+=47) for(let y=11;y<h;y+=41){
                const u=x+(y%2)*23.5;
                diamond(u,y,8,4,'#71334822'); diamond(u,y,3,11,'#71334826');
            }
        });
        // A still life over the window seat. Rosy light catches the
        // rim of the pewter jug and the loaf on the board.
        tile(atlas.harvest,'#24454b',()=>{
            c.save(); c.scale(.65,1);
            rect('#17343e',0,0,91,98); rect('#b36c52',0,93,260,44);
            poly('#703b40',0,129,0,108,174,96,256,122,256,134);
            poly('#557878',62,27,66,56,79,86,66,102,35,102,28,83,43,56,41,28);
            poly('#95aaa0',46,30,45,60,33,84,40,93,53,69,50,30);
            stroke(sun,3,39,29,64,29); stroke(amber,4,63,46,78,44,84,54,76,69);
            for(let i=0;i<3;i++){
                const x=106+30*i,y=i===1?58:71;
                disc(x,y,18,'#a8413c'); disc(x-5,y-4,12,'#e97141');
                disc(x-9,y-9,4,sun);
                poly('#638455',x,y-18,x+8,y-28,x+25,y-26,x+15,y-16);
            }
            poly('#233047',77,73,194,73,177,101,109,101);
            stroke(amber,5,78,75,194,75); stroke(sun,2,87,82,181,82);
            poly('#d98842',151,112,166,92,205,81,241,86,247,98,230,114,182,120);
            for(let i=0;i<3;i++)stroke('#ffdb8e',6,183+15*i,92,174+15*i,106);
            disc(89,108,9,red);disc(104,115,8,'#d95938');
            c.restore();
        });
        tile(atlas.stone,'#e5d7ca',(w,h)=>{
            for(let i=0;i<160;i++){
                const x=r()*w,y=r()*h,k=4+32*r();
                poly(i%3?'#69557620':'#ffefcd4f', x-k,y, x,y-k*.82, x+k*.68,y-4, x+k,y+5, x,y+k*.44);
            }
            poly('#fff5daab',0,0,w,0,w,8,w*.45,5,0,11);
            poly('#55476580',0,h,w,h,w,h-13,w*.55,h-6,0,h-9);
        });
        tile(atlas.cloth,'#f4ecea',(w,h)=>{
            for(let i=0;i<19;i++){
                const x=i*9;
                poly('#38183c35', x,0,x+7,0,x+2,h*.58,x+6,h,x,h);
                stroke('#ffedcb80',1.2,x+7,0,x+3,h*.58,x+6,h);
            }
            for(let i=0;i<h;i+=6)rect('#57325813',0,i,w,1);
        });

        tile(atlas.logs,'#2d1927',(w,h)=>{
            for(let j=0;j<6;j++)for(let i=0;i<7;i++){
                const x=13+26*i+(j%2)*12, y=13+22*j, s=11.5+r();
                disc(x,y,s,'#673833');
                disc(x+1,y-1,s*.77,r()<.5?'#df9964':'#c2784a');
                disc(x+1,y,s*.47,'#995335'); disc(x+1,y,s*.33,'#dc9b61');
                stroke('#7e3d33',1.5,x,y-1,x-4,y-4,x-6,y-8);
            }
        });

        // The old bell and the first green shoots, repeated upstairs in cloth.
        function bell(x,y,s) {
            c.save(); c.translate(x,y); c.scale(s,s);
            disc(0,20,6,sun); disc(0,-18,5,sun);
            poly(amber,-22,16,-15,7,-12,-8,-7,-14,0,-16,7,-14,12,-8,15,7,22,16);
            stroke(sun,3,-22,16,22,16);
            stroke(red,2,-14,9,0,6,14,9);
            diamond(0,-3,4,7,sun); c.restore();
        }
        // Each guest finds a different sign on their berth. The same signs
        // serve as the tiny labels on the cordial bottles downstairs.
        atlas.charms.forEach((bounds,i)=>{
            tile(bounds,[ink,red,pine,ink][i],()=>{
                stroke(amber,1.45,5,4,5,38,16,47,27,38,27,4);
                if(i===0){
                    disc(16,21,8,sun); disc(19,18,6.5,ink);
                    diamond(21,19,2,3,amber);
                } else if(i===1) bell(16,22,.423);
                else if(i===2) {
                    stroke(amber,2,16,31,16,11);
                    for(const s of [-1,1])for(const y of [17,26])
                        poly(sun,16,y,16+s*6,y-6,16+s*6,y-1,16,y+3);
                } else {
                    diamond(16,21,8,13,amber); diamond(16,21,5,9,ink);
                    diamond(16,21,3,5,sun);
                }
                diamond(16,38,3,3,sun);
            });
        });
        tile(atlas.rug,ink,(w,h)=>{
            [amber,ink,red,'#64263d',amber,'#842f42'].forEach((color,i)=>{
                const inset=[6,9,13,30,33,36][i];
                rect(color,inset,inset,w-inset*2,h-inset*2);
            });
            for(let side=0;side<2;side++){
                for(let i=24;i<w-21;i+=17){
                    diamond(i,side?h-21:21,7,5,i%2?sun:ink);
                }
                for(let i=38;i<h-23;i+=17) diamond(side?w-21:21,i,5,7,i%2?sun:ink);
                c.save();
                if(side){c.translate(w,h);c.rotate(Math.PI)}
                for(let i=0;i<4;i++){
                    const x=55+i*42;
                    poly('#bd4d4d',x,48,x+34,48,x+57,75,x+20,75);
                    stroke(amber,3,x,47,x+31,47,x+52,70);
                }
                c.restore();
            }
            for(let i=-2;i<=2;i++){
                const x=256+i*83,y=123, k=i===0?1:.55;
                diamond(x,y,83*k,78*k,amber); diamond(x,y,79*k,74*k,ink);
                diamond(x,y,66*k,60*k,pine); diamond(x,y,58*k,52*k,ink);
                if(!i)bell(x,y-4,1.4);
                else diamond(x,y,9,16,sun);
            }
            for(let i=0;i<h;i+=3)rect('#ffe1a214',0,i,w,1);
        });
        tile(atlas.quilt,'#29546a',(w,h)=>{
            for(let x=3;x<w+39;x+=41)for(let y=0;y<h+30;y+=40){
                diamond(x,y,20,20,(x+y)%2?pine:ink);
                diamond(x,y,14,13,(x+y)%2?'#3e928e':red);
                diamond(x,y,6,6,amber);
            }
            for(const y of [8,h-12])rect(sun,0,y,w,4);
        });
        tile(atlas.banner,'#702839',(w,h)=>{
            for(const x of [8,w-11])rect(amber,x,0,3,h);
            const x=w/2;
            stroke(amber,5,x,47,x,185);
            for(let i=0;i<5;i++)for(const d of [-1,1]){
                const u=x+d*(28+9*Math.sin(i)),v=71+i*23;
                stroke(amber,3,x,v+14,u,v-8,u,v-16);
                diamond(u,v-22,5,9,sun);
            }
            for(const d of [-1,1])stroke(amber,4,x,176,x+d*32,189);
            diamond(x,36,8,14,sun);
            bell(x,209,.66);
            for(let i=0;i<10;i++)rect('#3e214323',r()*w,0,r()*14,h);
        });

        // Painted from the opposite bank. A village in the distance, late sun,
        // and broken reflections across the lake are visible from both levels.
        tile(atlas.lake,ink,(w,h)=>{
            const sky=c.createLinearGradient(0,0,0,130);
            for (const [t,color] of [[0,'#4f5488'],[.43,'#e27c84'],[1,'#ffcb81']]) sky.addColorStop(t,color);
            rect(sky,0,0,w,h);
            for(let i=0;i<36;i++){
                const x=r()*w,y=8+53*r(), k=13+44*r();
                poly('#ffc68854',x-k,y,x,y-7,x+k,y-3,x+6,y+5);
            }
            disc(208,69,22,'#fff1a3');
            for(let j=0;j<3;j++){
                const ridge=[];
                for(let x=0;x<w+13;x+=11){
                    const height=74+17*j+13*Math.sin(x*.041+j)+19*r()+11*Math.sin(x*.081);
                    ridge.push(x,height);
                }
                poly(['#996483','#594d7d','#243558'][j],0,142,...ridge,w,142);
            }
            for(let i=0;i<34;i++){
                const x=r()*w,y=115+12*r(),h=15+25*r();
                poly('#163349',x-6,y,x,y-h,x+8,y);
            }
            for(let i=0;i<9;i++){
                const x=70+i*23,y=128,u=i===2?49:12+12*r();
                rect('#442d4a',x,y-u,21,u);
                poly('#242440',x-4,y-u,x+11,y-u-13,x+25,y-u);
                for(let j=0;j<2;j++)rect('#ffb656',x+4+j*8,y-u+3,5,7);
            }
            rect('#245065',0,128,w,h-128);
            for(let i=0;i<145;i++){
                const x=r()*w,y=128+r()*55;
                rect(x>176 && x<242 ? sun : i%4?'#397b86':'#162c47',x,y,r()*19+1,1+r()*2);
            }
            for(const d of [-1,1])for(let i=0;i<5;i++){
                const x=(d>0?0:w)+d*i*13,y=h-5-i*5;
                const k=128-i*17;
                for(let j=0;j<4;j++)poly('#101d38',x-20+j*3,y-j*k*.17,x,y-k*(.54+.16*j),x+20-j*3,y-j*k*.17);
            }
        });
    }

    function paintTexture(T) {
        if (!artwork && typeof document !== 'undefined') {
            artwork=document.createElement('canvas');
            paintAtlas(artwork);
        }
        if (!artwork) return null;
        const map=new T.CanvasTexture(artwork);
        map.encoding=T.sRGBEncoding;
        return map;
    }

    // A flat face has one normal. Its four corners can receive different
    // amounts of light from the hearth, the window bays and the brass lamps.
    function joinery(T,w,d,fire,stairs) {
        const vertices=[], shades=[], uvs=[], indices=[], pigments=new Map();
        function vertex(p,base,facing,lit,u,v) {
            const [x,y,z]=p;
            vertices.push(x,y,z); uvs.push(u,v);
            if (lit) {
                shades.push(base.r*lit,base.g*lit,base.b*lit);
                return;
            }
            const low=y<2.79, wall=Math.min(w-Math.abs(x),d-Math.abs(z));
            const edge=Math.min(1,Math.max(.04,wall)*1.23);
            const height=Math.min(1,Math.abs(y-(low?0:2.8))*2.12);
            const ceiling=Math.min(1,Math.abs(y-(low?2.6:5.75))*2.14);
            const corner=.66+.34*Math.max(edge,Math.min(height,ceiling));
            const shade=facing*corner*(.65+.35*edge);
            // Pool the light locally. Darker areas pick up the last violet light
            // from the sky. The loft's north window faces Bellwick's sunset.
            const hearth=low ? 2.47/(1+.91*(x-fire)**2+.77*(z+d-.36)**2+1.86*(y-.72)**2) : 0;
            const pendant=low ? 1.57/(1+.184*(x-1.1)**2+.289*z*z+.217*(y-2.16)**2)
                : 1.62/(1+.149*(x-1.1)**2+.216*z*z+.16*(y-5.11)**2);
            const stairLamp=1.36/(1+.81*(x-stairs)**2+.67*(z+(low?2.35:-2.84))**2+.75*(y-(low?2:4.8))**2);
            const wallLamp=low?1.72/(1+.87*(x-2.95)**2+.81*(z-d+.71)**2+1.24*(y-1.97)**2):0;
            const daylight=1/(1+1.24*x*x+.52*wall*wall+1.18*(y-(low?1.63:4.43))**2);
            const sun=z<0 ? daylight*(low ? .42:1.41) : 0;
            const sky=daylight*.87+.86/(1+.78*(x+w)**2+1.19*z*z);
            const light=hearth+.99*pendant+stairLamp+wallLamp+sun;
            const amber=light*(.375+.33*light);
            const wash=low ? .207:.322;
            shades.push(base.r*shade*(wash+amber+sky*.64),
                        base.g*shade*(.285+amber*.63+sky*.91),
                        (base.b*((low ? .504:.803)+amber*.269+sky*1.27)+base.r*.046)*shade);
        }
        const normal=new T.Vector3(), tangent=new T.Vector3();
        function quad(color,a,b,c,d,tile=atlas.white,lit=0,u=0,v=0,s=1,t=1) {
            const i=vertices.length/3;
            let tint=pigments.get(color);
            if (!tint) {
                tint=new T.Color(color).convertSRGBToLinear();
                pigments.set(color,tint);
            }
            normal.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
            tangent.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]);
            normal.cross(tangent).normalize();
            const f=.797+.196*normal.y+.237*normal.x+.206*normal.z;
            const [x,y,w,h]=tile;
            const u0=(x+3+u*(w-6))/1024, v0=1-(y+3+v*(h-6))/512;
            const u1=u0+s*(w-6)/1024, v1=v0-t*(h-6)/512;
            vertex(a,tint,f,lit,u0,v0); vertex(b,tint,f,lit,u0,v1);
            vertex(c,tint,f,lit,u1,v1); vertex(d,tint,f,lit,u1,v0);
            indices.push(i,i+1,i+2,i,i+2,i+3);
        }
        function floor(color,x,y,z,width,depth,tile,nx=1,nz=1) {
            for (let i=0;i<nx;i++) for(let j=0;j<nz;j++){
                const x0=x+width*(i/nx-.5),x1=x0+width/nx,z0=z+depth*(j/nz-.5),z1=z0+depth/nz;
                quad(color,[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],tile,0,i/nx,j/nz,1/nx,1/nz);
            }
        }
        function panel(color,x,y,z,width,height,nx,nz,tile,lit=0,cols=1,rows=1) {
            function point(i,j) {
                const side=width*(i/cols-.5);
                return [x+nz*side,y+height*(.5-j/rows),z-nx*side];
            }
            for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
                quad(color,point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),
                    tile,lit,i/cols,j/rows,1/cols,1/rows);
            }
        }
        // Join a pair of endpoints with a solid timber. Align the grain to
        // the long edge, including sloped stringers and diagonal roof braces.
        const along=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3();
        function timber(color,a,b,width,depth,tile=atlas.wood,lit=0) {
            along.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
            if(Math.abs(along.y)>.999)across.set(1,0,0);
            else across.set(-along.z,0,along.x).normalize();
            up.crossVectors(along,across).normalize();
            across.multiplyScalar(width/2); up.multiplyScalar(depth/2);
            const corner=(p,h,k)=>[p[0]+h*across.x+k*up.x,p[1]+h*across.y+k*up.y,p[2]+h*across.z+k*up.z];
            const cap=p=>[corner(p,1,1),corner(p,-1,1),corner(p,-1,-1),corner(p,1,-1)];
            const start=cap(a),end=cap(b);
            for(let i=0;i<4;i++){
                const j=(i+1)%4;
                quad(color,start[i],start[j],end[j],end[i],tile,lit);
            }
            quad(color,start[3],start[2],start[1],start[0],tile,lit);
            quad(color,end[0],end[1],end[2],end[3],tile,lit);
        }
        function box(c,x,y,z,w,h,d,tile=atlas.wood,lit=0) {
            if(h>w && h>d)timber(c,[x,y-h/2,z],[x,y+h/2,z],w,d,tile,lit);
            else if(d>w)timber(c,[x,y,z-d/2],[x,y,z+d/2],w,h,tile,lit);
            else timber(c,[x-w/2,y,z],[x+w/2,y,z],d,h,tile,lit);
        }
        function vessel(c,x,y,z,profile,count=7,lit=0,tile=atlas.white) {
            function ring(i) {
                const [height,radius]=profile[i];
                return Array.from({length:count},(_,k)=>{
                    const a=k*TAU/count;
                    return [x+radius*Math.cos(a),y+height,z+radius*Math.sin(a)];
                });
            }
            let lower=ring(0);
            for(let i=1;i<profile.length;i++){
                const upper=ring(i);
                for(let k=0;k<count;k++){
                    const j=(k+1)%count;
                    quad(c,lower[j],lower[k],upper[k],upper[j],tile,lit);
                }
                lower=upper;
            }
        }
        function mesh() {
            const geo=new T.BufferGeometry();
            geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
            geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
            geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));
            geo.setIndex(indices); geo.computeBoundingSphere();
            const map=paintTexture(T);
            const material=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false});
            const m=new T.Mesh(geo,material);
            m.name='inn interior';
            m.userData.disposableTexture=map;
            return m;
        }
        return {quad,box,timber,panel,floor,vessel,mesh};
    }

    // Small additive polygons for the glass, fire and embers. Animation follows
    // the same clock as Bellwick's trees, including pause and reduced motion.
    function light(T,clock) {
        const positions=[], motion=[], colors=[], indices=[], r=random(123);
        const honey=[1,.43,.09], hot=[1,.82,.34];
        function vertex(x,y,z,color,alpha,wind=0,rise=0,phase=0) {
            positions.push(x,y,z); motion.push(wind,rise,phase);
            colors.push(...color,alpha);
            return positions.length/3-1;
        }
        function halo(x,y,z,radius,alpha=.36,nx=0,nz=1) {
            const seed=r()*TAU;
            const center=vertex(x,y,z,honey,alpha,0,0,seed);
            for(let i=0;i<14;i++){
                const a=i*TAU/14, s=radius*Math.cos(a);
                vertex(x+nz*s,y+Math.sin(a)*radius,z-nx*s,honey,0,0,0,seed);
                indices.push(center,center+1+i,center+1+(i+1)%14);
            }
        }
        function flame(x,y,z,height,width) {
            const seed=r()*TAU, lean=(r()-.5)*width*.64;
            let previous;
            for(const [t,dx,w,c,alpha] of [[0,0,.377,hot,.55],[.23,.06,.48,hot,.71],
                [.436,.26,.325,honey,.69],[.71,-.076,.173,honey,.57],[1,.209,.019,[1,.27,.07],.19]]){
                const u=x+t*lean*.84+dx*width*(lean<0 ? .72:-.72);
                const p=vertex(u-width*w,y+t*height,z,c,alpha,width*t*.371,height*t*.19,seed+t*1.36);
                vertex(u+width*w,y+t*height,z,c,alpha,width*t*.371,height*t*.19,seed+t*1.36);
                if(t) indices.push(previous,previous+1,p,p,previous+1,p+1);
                previous=p;
            }
        }
        function coals(x,y,z) {
            for(let i=-5;i<=5;i++){
                const h=(.37+.58*r())*(1-.016*i*i);
                flame(x+i*.106,y,z,h,.172+r()*.081);
                flame(x+i*.112,y-.04,z+.014,.56*h,.15);
            }
            for(let i=0;i<18;i++){
                const seed=r()*TAU, dx=x+(r()-.5)*1.05, dy=y+.43+r()*.4;
                const tip=vertex(dx,dy,z,hot,.94,.049,.12,seed);
                vertex(dx-.009,dy-.031,z,honey,.2,.056,.12,seed);
                vertex(dx+.009,dy-.027,z,honey,.3,.056,.12,seed);
                indices.push(tip,tip+1,tip+2);
            }
            halo(x,y+.28,z+.11,.97,.43);
            halo(x,y+.18,z+.12,.65,.33);
        }
        // The northern windows face the evening sun. Project their two
        // mullions onto the boards along the same bearing as the outside sky.
        function windowLight(d,level) {
            const tint=[1,.72,.371], alpha=level ? .322 : .168;
            for(const u of [-.249,.249])for(const v of [1.319,1.874]){
                const a=positions.length/3;
                for(const [s,h] of [[-.24,0],[-.165,1],[.165,1],[.24,0]]){
                    for(const [t,k] of [[-.275,0],[-.177,1],[.177,1],[.275,0]]){
                        const fall=(v+t-.026)/.376;
                        vertex(u+s+.19*fall,level+.033,-d+.90*fall,tint,alpha*h*k,0,0,-1);
                    }
                }
                for(let i=0;i<3;i++)for(let j=0;j<3;j++){
                    const p=a+4*i+j;
                    indices.push(p,p+1,p+5,p,p+5,p+4);
                }
            }
            for(let i=0;i<16;i++){
                const distance=.64+r()*3.09;
                const x=(r()-.5)*.843+.19*distance, z=-d+.90*distance, y=level+1.315+r()*.684-.376*distance;
                const size=.006+r()*.013, phase=-3-i*.634;
                const p=vertex(x,y+size,z,hot,.91,.062,.11,phase);
                vertex(x-size,y,z+size,hot,.46,.062,.11,phase);
                vertex(x,y-size,z,hot,.53,.062,.11,phase);
                vertex(x+size,y,z-size,hot,.36,.062,.11,phase);
                indices.push(p,p+1,p+2,p,p+2,p+3);
            }
        }
        function mesh() {
            const geometry=new T.BufferGeometry();
            geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
            geometry.setAttribute('motion',new T.Float32BufferAttribute(motion,3));
            geometry.setAttribute('pigment',new T.Float32BufferAttribute(colors,4));
            geometry.setIndex(indices);
            geometry.computeBoundingSphere();
            geometry.boundingSphere.radius+=.25;
            const material=new T.ShaderMaterial({
                uniforms:{clockTime:clock||{value:0}}, side:T.DoubleSide, depthWrite:false,
                transparent:true, blending:T.AdditiveBlending,
                vertexShader:`
                    attribute vec4 pigment;
                    attribute vec3 motion;
                    uniform float clockTime;
                    varying vec4 tint;
                    void main(){
                        vec3 p=position;
                        float a=clockTime*(motion.z<0. ? .59 : 4.5)+motion.z;
                        float flicker=.64*sin(a)+.36*sin(1.61*a+motion.z);
                        p.xy+=motion.xy*vec2(sin(.77*a),flicker);
                        float fade=motion.z<0. ? (motion.y==0. ? 1. : .51+.45*flicker) : .92+.08*flicker;
                        tint=vec4(pigment.rgb,pigment.a*fade);
                        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
                    }`,
                fragmentShader:'varying vec4 tint; void main(){gl_FragColor=tint;}'
            });
            const m=new T.Mesh(geometry,material);
            m.name='Inn firelight';
            return m;
        }
        return {flame,halo,coals,windowLight,mesh};
    }

    function shell({kit,w,d,boxes,ceiling}) {
        const {box,panel,floor,timber,quad}=kit, r=random(684);
        function boards(x,y,z,width,depth) {
            floor(0x3e2537,x,y-.006,z,width,depth);
            const boards=[0xa66240,0xa56543,0xb6744b,0x92513b,0x9e6242];
            const count=Math.ceil(depth/.37), dz=depth/count;
            for(let i=0;i<count;i++) {
                const row=z-depth/2+(i+.5)*dz;
                for(let a=0;a<width-.01;){
                    let length=(a?2.4:1.12)+r()*1.72;
                    if(a+length>width-.67) length=width-a;
                    const flip=r()<.5?-1:1;
                    floor(boards[Math.floor(r()*boards.length)],x-width/2+a+length/2,y,row,
                        flip*(length-.007),flip*(dz-.008),atlas.wood,length>1.57?2:1);
                    a+=length;
                }
            }
        }
        boards(0,.012,0,w*2-.24,d*2-.24);
        for (const b of boxes) {
            const {x,y,z,w:width,h,d:depth}=b;
            if(b.kind==='floor'){
                boards(x,y+h/2+.009,z,width,depth);
                floor(0xca957f,x,y-h/2-.007,z,width,-depth,atlas.plaster,Math.ceil(width),Math.ceil(depth));
            } else if (b.kind==='wall'){
                const side=depth>.23, nx=side?-Math.sign(x):0, nz=side?0:-Math.sign(z);
                const len=side?depth:width;
                // Use the same spans as the plaster shell. Each cut window
                // still opens onto the street at both levels.
                const cols=Math.ceil(len/4.3), rows=Math.ceil(h/1.73);
                for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
                    const a=len*((i+.5)/cols-.5), t=y+h*((j+.5)/rows-.5);
                    panel(t<2.8?0xf2b995:0xecc19d,x+nx*.119+nz*a,t,z+nz*.119-nx*a,len/cols,h/rows,nx,nz,
                        atlas.plaster,0,Math.ceil(len/cols/1.15),2);
                }
            }
        }
        floor(0x553b4b,0,ceiling-.008,0,w*2-.24,-d*2+.24,atlas.wood,7,5);
        floor(0xffffff,1.1,.026,0,7.1,3.38,atlas.rug,8,4);
        for(const sign of [-1,1])for(let j=-9;j<=9;j++){
            const z=j*.17,x=1.1+sign*3.55;
            floor(j%2?brass:ivory,x+sign*.062,.022,z,.14,.049);
        }

        // Exposed joists stop over the stairwell. None hangs below the door.
        for(const x of [-4.83,-1.82,1.1,4.14,7.7]){
            box(beam,x,2.51,0,.184,.17,2*d-.26);
            box(trim,x,2.422,0,.113,.019,2*d-.32);
            for(const s of [-1,1]){
                const z=s*(d-.23);
                // Clear the hearth and the sideboard.
                if(x!==1.1 && !(s===1&&x===4.14)){
                    box(beam,x,2.67,z,.173,5.3,.154);
                    timber(oak,[x,1.98,z],[x,2.5,z-s*.58],.147,.109);
                } else box(beam,x,4.19,z,.17,2.96,.13);
            }
        }
        for(const s of [-1,1]){
            box(umber,1.46,2.555,s*2.53,12.76,.084,.165);
            for(const y of [0,2.8]){
                const z=s*(d-.181), x=s*(w-.174);
                box(beam,0,y+.175,z,2*w-.24,.299,.114);
                box(trim,0,y+.333,z-s*.025,2*w-.24,.046,.13);
                box(beam,0,y+2.416,z,2*w-.24,.162,.12);
                // Leave the full doorway clear at ground level.
                const span=x>0&&!y ? d-.89:d-.13;
                for(const side of [-1,1])
                    box(beam,x,y+.162,side*(d-.13-span/2),.106,.29,span);
                box(beam,x,y+2.416,0,.114,.15,2*d-.23);
            }
            box(beam,w-.206,1.215,s*.792,.17,2.42,.173);
            box(beam,-w+.211,3.12,s*(d-.24),.16,6.19,.18);
        }
        box(oak,w-.231,2.328,0,.201,.069,1.72);

        // Curtains fold from linen into a compact knot. No cloth is laid
        // across the glass or outside the room's collision margin.
        function windowBay(x,y,z,nx,nz,color) {
            function bar(h,len,thick,c){
                box(c,x+.198*nx,y+h,z+.198*nz,nx ? .132:len,thick,nz ? .132:len);
            }
            bar(2.216,1.67,.068,trim); bar(1.011,1.32,.078,oak);
            for(const side of [-1,1]){
                const at=(u,v,p)=>[x+p*nx+u*nz,y+v,z+p*nz-u*nx];
                const l=s=>side*.657-s, h=s=>side*.657+s;
                quad(color,at(l(.169),2.219,.208),at(l(.084),1.374,.225),
                    at(h(.084),1.374,.225),at(h(.169),2.219,.208),atlas.cloth);
                quad(color,at(l(.084),1.374,.226),at(l(.149),.885,.222),
                    at(h(.149),.885,.222),at(h(.084),1.374,.226),atlas.cloth);
                panel(brass,...at(side*.657,1.376,.234),.231,.053,nx,nz);
            }
        }
        for(const y of [0,2.8]){
            for(const s of [-1,1]){
                windowBay(0,y,s*d,0,-s,y?0x558194:0xbd4149);
                windowBay(w,y,s*1.9,-1,0,y?0x558194:0xbd4149);
            }
            windowBay(-w,y,0,1,0,y?0x558194:0xbd4149);
        }
    }

    // Burnished metal above and below the glass. The open ribs are painted on
    // the pane so even the small lamps keep their silhouette from across the room.
    function lamp({kit,fx},x,y,z,size,hang=0) {
        const {vessel,box,panel,quad}=kit;
        if (hang) box(umber,x,(y+.243*size+hang)/2,z,.029,hang-y-.24*size,.029);
        const rings=(color,profile,lit=0)=>vessel(color,x,y,z,
            profile.map(([h,r])=>[h*size,r*size]),6,lit);
        rings(beam,[[-.252,.012],[-.197,.11],[-.123,.175]]);
        rings(gold,[[-.124,.173],[-.034,.206],[.137,.146]],1.57);
        rings(brass,[[-.151,.158],[-.119,.185]]);
        rings(brass,[[.126,.189],[.153,.184],[.217,.063],[.247,.019]]);
        for(let j=0;j<6;j++){
            const a=(j+.5)*TAU/6,nx=Math.cos(a),nz=Math.sin(a);
            const rib=(r,t,b)=>[x+(nx*r+nz*t)*size,y+size*b,z+(nz*r-nx*t)*size];
            quad(umber,rib(.132,-.013,.139),rib(.183,-.013,-.037),rib(.183,.013,-.037),rib(.132,.013,.139));
            quad(umber,rib(.183,-.013,-.037),rib(.156,-.013,-.125),rib(.156,.013,-.125),rib(.183,.013,-.037));
            panel(0xffce65,x+nx*.16*size,y+.065*size,z+nz*.16*size,.148*size,.022*size,nx,nz,atlas.white,1.1);
        }
        fx.halo(x,y,z,.748*size,.361);
        fx.halo(x,y,z,.748*size,.361,1,0);
    }
    function candle({kit,fx},x,y,z,h) {
        kit.vessel(ivory,x,y,z,[[0,.048],[h,.04],[h,.006]],6);
        fx.flame(x,y+h,z,.111,.049); fx.halo(x,y+h+.046,z,.204,.26);
    }
    function picture({kit},x,y,z,width,nz=1,painting=atlas.lake) {
        const height=.523*width;
        kit.box(umber,x,y,z,width+.208,height+.213,.072);
        kit.panel(brass,x,y,z+nz*.038,width+.097,height+.098,0,nz);
        kit.panel(0xffffff,x,y,z+nz*.042,width,height,0,nz,painting,1.15);
        for(const s of [-1,1])
            kit.box(oak,x,y+s*(height/2+.08),z+nz*.036,width+.227,.046,.057);
    }

    function staircase(room) {
        const {kit,boxes,ramp,w}=room;
        const {box,timber,panel,floor}=kit;
        const {x1,x2,z1,z2,top}=ramp, run=z2-z1;
        const steps=boxes.filter(b=>b.kind==='step'), rise=top/steps.length;
        const height=z=>top*(z-z1)/run;
        for(const b of steps){
            const y=b.y+b.h*.5, front=b.z-b.d*.5;
            // Dress each solid tread, including the open gap below its riser.
            floor(trim,b.x,y+.006,b.z,b.w,b.d-.011,atlas.wood);
            panel(oak,b.x,y-rise*.5,front-.006,b.w,rise,0,-1,atlas.wood);
            panel(brass,b.x,y-.019,front-.029,b.w,.046,0,-1);
            floor(brass,b.x,y+.008,front+.016,b.w,.09);
        }
        // A sloped soffit follows the physical head clearance under the flight.
        timber(beam,[(x1+x2)/2,-.071,z1],[(x1+x2)/2,top-.071,z2],x2-x1,.152);
        for(const x of [x1+.044,x2-.014]){
            timber(beam,[x,.019,z1],[x,top+.019,z2],.1,.249);
            timber(trim,[x,.15,z1],[x,top+.15,z2],.108,.037);
        }
        // Below the low, impassable section there is space for fuel and a
        // linen cupboard. Leave the complete walkable end of the flight open.
        const first=z1+1.43, last=z1+run*1.845/top, face=x2-.074;
        kit.quad(oak,[face,height(last),last],[face,0,last],[face,0,first],[face,height(first),first],atlas.wood);
        box(beam,face,.077,(first+last)/2,.126,.127,last-first+.05);
        for(const u of [first,-1.204,-.324,last]){
            const h=height(u)-.088;
            box(beam,face-.012,h/2,u,.138,h,.117);
        }
        box(beam,(x1+x2)/2,.813,last,x2-x1-.091,1.61,.136);
        panel(0xf7d5b5,face+.012,.433,-.764,.731,.611,1,0,atlas.logs);
        panel(0xd9ac92,face+.012,.433,.117,.726,.611,1,0,atlas.logs);
        box(trim,face+.017,.767,-.32,.083,.068,1.603);
        for(let i=0;i<3;i++){
            panel(beam,face+.026,.31+i*.371,.88,.533,.324,1,0,atlas.wood);
            box(brass,face+.044,.303+i*.371,.881,.051,.051,.109);
        }
        // Travellers hang their coats on the pegs under the upper landing.
        box(oak,-w+.196,1.712,2.947,.147,.156,2.48);
        for(const [p,c] of [[2.29,0x14857b],[3.178,wine]]){
            const r=-w+.252;
            kit.quad(c,[r,1.56,p+.19],[r,.404,p+.363],[r,.477,p-.32],[r,1.56,p-.19],atlas.cloth);
            kit.quad(c,[r+.01,1.724,p+.101],[r+.012,1.414,p+.275],
                [r+.012,1.414,p-.273],[r+.01,1.724,p-.101],atlas.cloth);
            box(brass,r+.028,1.706,p,.113,.077,.067);
            panel(brass,r+.024,1.473,p,.199,.038,1,0);
        }
        // Both rails sit over the edges of the stairwell. The low approach,
        // upper landings and the passage beneath the high treads stay open.
        function rail(x,start,end,a,b) {
            timber(oak,[x,a+.848,start],[x,b+.848,end],.127,.091);
            timber(trim,[x,a+.895,start],[x,b+.895,end],.14,.023);
            timber(beam,[x,a+.246,start],[x,b+.246,end],.081,.076);
            for(let i=0;i<=12;i++){
                const t=i/12,z=start+(end-start)*t,h=a+(b-a)*t;
                if(i%4===0){
                    box(beam,x,h+.457,z,.119,.966,.119);
                    box(brass,x,h+.962,z,.164,.069,.164);
                    box(oak,x,h+.767,z,.148,.058,.148);
                } else {
                    box(beam,x,h+.56,z,.057,.58,.057);
                    box(i%2?trim:brass,x,h+.51,z,.079,.114,.079);
                }
            }
        }
        const z=z1+1.47;
        rail(x2-.014,z,z2-.12,height(z)+.076,top+.02);
        panel(oak,x1+.009,top-.1,0,run,.213,1,0,atlas.wood);
        const rim=x2+1.4;
        box(beam,rim,top-.105,0,.16,.272,run+.1);
        rail(rim,z1+.144,z2-.144,top,top);
        for(const end of [z1,z2])
            box(beam,x2,top-.102,end,2.8,.22,.115);
        // The stair keeper's tree, stitched into two old wall hangings.
        for(const side of [-1,1]){
            const y=side===1?5.62:3.18;
            panel(0xffffff,-w+.143,y,side*2.53,1.58,2.953,1,0,atlas.banner,1.07);
            box(trim,-w+.192,y+1.48,side*2.53,.104,.102,1.81);
        }
        box(beam,x2-.014,height(z)+1.18,z,.081,.401,.081);
        lamp(room,x2-.014,height(z)+1.496,z,.83);
    }

    function hearth(room) {
        const {kit,fx,fire:x,d}=room;
        const {box,quad,timber,floor,vessel}=kit;
        const z=-d, stones=[0xa96e61,0xbe886c,0xac7360,0xd69b72,0xc48d74];
        // Smoke-darkened plaster, an iron firebox and broad keystones. Stay
        // inside the north wall's existing reach so the room needs no new wall.
        box(0x693f42,x,1.232,z+.173,2.29,2.419,.105,atlas.stone);
        box(0x241224,x,.81,z+.235,1.49,1.313,.043,atlas.stone);
        for(let row=0;row<2;row++)for(let i=-2;i<=2;i++)
            floor(stones[i+2],x+i*.617,.021,z+.472+row*.452,.607,.441,atlas.stone);
        for(const side of [-1,1]){
            for(let i=0;i<3;i++)
                box(stones[i+(side>0?1:0)],x+side*.931,.266+i*.203,z+.281,.429,.193,.176,atlas.stone);
        }
        const count=11;
        function arch(a,r,t) { return [x+Math.cos(a)*r,.781+r*.82*Math.sin(a),z+t]; }
        for(let i=0;i<count;i++){
            const a=i*Math.PI/count+.007,b=(i+1)*Math.PI/count-.007;
            const t=i===5 ? .401:.37, inner=i===5 ? .675:.72;
            const u=arch(a,inner,t),v=arch(b,inner,t);
            quad(stones[(i*3+1)%5],arch(a,1.143,t),arch(b,1.143,t),v,u,atlas.stone);
            quad(0x623232,u,v,arch(b,inner,.251),arch(a,inner,.251),atlas.stone);
            quad(0x994f37,arch(b,1.143,t),arch(a,1.143,t),arch(a,1.143,.221),arch(b,1.143,.221),atlas.stone);
        }
        box(beam,x,1.758,z+.267,2.457,.134,.284);
        box(trim,x,1.839,z+.266,2.596,.046,.307);
        box(0xbd7e57,x,.106,z+.267,2.435,.16,.29,atlas.stone);
        box(0x291929,x,.196,z+.334,1.738,.05,.15);
        for(let i=-2;i<=2;i++){
            const a=x+i*.223;
            timber(i%2?0x6e3427:0x371c2b,[a-.228,.242,z+.351],[a+.215,.29,z+.324],.081,.095);
            box(0xff6b18,a,.31,z+.343,.165,.022,.057,atlas.white,1.45);
        }
        fx.coals(x,.33,z+.277);
        box(0x302435,x,.345,z+.4,1.62,.029,.039);
        for(const i of [-3,-2,2,3]) box(0x332033,x+i*.237,.335,z+.4,.041,.306,.04);
        for(const i of [-1,1]){
            candle(room,x+i*.91,1.865,z+.323,.197);
            candle(room,x+i*.737,1.865,z+.323,i<0 ? .265:.121);
        }
        // Hung within reach of the fender. A poker and shovel wait for the
        // next guest to bank the embers before retiring to the loft.
        box(beam,x+1.436,1.237,z+.209,.372,.078,.139);
        for(const side of [-1,1]){
            const u=x+1.437+side*.092;
            box(0x35263a,u,.879,z+.294,.022,.748,.028);
            box(brass,u,1.161,z+.298,.046,.185,.041);
            box(brass,u,1.259,z+.307,.069,.043,.063);
        }
        box(0x422e37,x+1.529,.434,z+.289,.136,.161,.047);
        timber(0x35263a,[x+1.346,.529,z+.287],[x+1.276,.389,z+.283],.026,.029);
        // A ceramic tea pot and two little cups waiting on the warm shelf.
        const y=1.861;
        vessel(teal,x,y,z+.303,[[0,.097],[.098,.134],[.203,.088],[.223,.112]],8);
        vessel(brass,x,y,z+.303,[[.223,.116],[.254,.049],[.297,.022]],8);
        timber(teal,[x-.07,y+.092,z+.315],[x-.221,y+.22,z+.315],.058,.061,atlas.white);
        for(const [a,b] of [[[.109,.081],[.194,.097]],[[.194,.097],[.204,.176]],[[.204,.176],[.097,.189]]]){
            timber(teal,[x+a[0],y+a[1],z+.301],[x+b[0],y+b[1],z+.301],.021,.026,atlas.white);
        }
        vessel(brass,x,y,z+.303,[[.038,.117],[.057,.129]],8);
        for(let i=0;i<2;i++){
            const u=x-.437+i*.847;
            vessel(i?ivory:wine,u,y,z+.325,[[0,.053],[.103,.061],[.108,.048]],6);
            vessel(brass,u,y,z+.325,[[.068,.06],[.084,.062]],6);
        }
    }

    function provisions(room) {
        const {kit,boxes,props,d}=room;
        const {box,timber,vessel,panel,floor}=kit;
        const bottle=(x,y,z,c,h,stamp)=>{
            vessel(c,x,y,z,[[0,.079],[h*.59,.088],[h*.77,.043],[h,.042]],6);
            vessel(brass,x,y,z,[[h*.84,.048],[h*.971,.048]],6);
            panel(0xffffff,x,y+h*.324,z-.077,.087,.13,0,-1,atlas.charms[stamp%4],1.14);
        };
        for(const b of props){
            const {x,z,w,h}=b;
            if(b.kind==='shelves'){
                box(umber,x,h/2,z+.173,w,h,.146);
                for(const s of [-1,1])box(oak,x+s*(w-.099)/2,h/2,z,.099,h,b.d);
                for(const y of [.063,.626,1.114,1.689,2.222]){
                    box(oak,x,y,z,w,.098,b.d);
                    box(trim,x,y+.024,z-.25,w,.028,.037);
                }
                for(const side of [-1,1]){
                    box(beam,x+side*.376,.34,z-.2,.731,.466,.07);
                    box(brass,x+side*.12,.356,z-.252,.061,.068,.05);
                }
                const jars=[0x2c7d70,0x994247,0xdd9559,0x49598d,0x4a8762];
                for(let i=0;i<5;i++){
                    if(i<3)bottle(x+.246*i,.675,z-.084,jars[i],.274+.085*i,i);
                    bottle(x-.315+.245*i,1.738,z-.058,jars[4-i],.369-.086*(i%2),4-i);
                }
                vessel(0xb5513c,x-.422,.675,z-.054,[[0,.137],[.187,.175],[.266,.104],[.287,.143]],7);
                vessel(brass,x-.422,.675,z-.054,[[.191,.174],[.22,.161]],7);
                vessel(oak,x-.422,.675,z-.054,[[.287,.143],[.309,.085],[.362,.036]],7);
                for(let i=0;i<5;i++){
                    const h=.281+.126*(i%2);
                    const bx=x-.651+i*.121;
                    box(jars[4-i],bx,1.163+h/2,z-.075,.108,h,.298,atlas.cloth);
                    panel(brass,bx,1.216,z-.226,.095,.018,0,-1);
                }
                for(const t of [0,.312]){
                    for(let j=0;j<3;j++)
                        vessel(j===1?0xd7996e:ivory,x+.14+t,1.166+j*.042,z-.039,[[0,.091],[.038,.137],[.05,.025]],6);
                }
            } else if (b.kind==='bench') {
                // The window seat occupies the original bench collider. A
                // folded travelling quilt picks up the colours of the loft.
                for(const u of [-1,1]) for(const v of [-1,1])
                    box(beam,x+u*(w/2-.16),.209,z+v*.354,.153,.39,.151);
                box(oak,x,.393,z,w,.16,b.d);
                box(beam,x,.786,z+.366,w,.733,.142);
                box(trim,x,1.142,z+.365,w+.059,.062,.194);
                box(0xa4424c,x,.54,z-.101,w-.128,.158,.788,atlas.cloth);
                for(const side of [-1,1]){
                    box(beam,x+side*(w/2-.081),.642,z-.024,.127,.483,.925);
                    box(oak,x+side*(w/2-.081),.883,z-.019,.166,.073,1);
                    box(side<0?0x478688:0xeaa95d,x+side*.884,.793,z+.068,.523,.389,.312,atlas.cloth);
                }
                floor(0xffffff,x+.125,.63,z-.086,1.02,.793,atlas.quilt);
                panel(0xffffff,x+.125,.476,z-.501,1.019,.298,0,-1,atlas.quilt);
                picture(room,x,1.764,d-.336,1.799,-1,atlas.harvest);
            } else if(b.kind==='tub'){
                vessel(oak,x,0,z,[[.019,.363],[.557,.436],[1.063,.361],[1.063,.011]],10,0,atlas.wood);
                for(const [y,r] of [[.119,.39],[.477,.443],[.92,.394],[1.027,.377]])
                    vessel(y===.477?brass:umber,x,y,z,[[0,r],[.052,r]],10);
                box(brass,x,.569,z-.43,.073,.081,.117);
                box(brass,x,.57,z-.481,.057,.221,.051);
                box(beam,x,.689,z-.481,.138,.053,.048);
                candle(room,x-.117,1.063,z-.123,.19);
                candle(room,x+.066,1.063,z,.27);
                // A bundle of sage drying above the tap.
                box(beam,x,2.187,d-.183,.611,.087,.129);
                for(let j=0;j<9;j++){
                    const a=(j-4)*.065, y=1.517+.103*(j%3), depth=d-.255-j*.006;
                    kit.quad([0x579755,0x32706b,0x8aaf65][j%3],
                        [x+a*.26,2.181,depth],[x+a+.062,y+.081,depth],
                        [x+a,y,depth-.022],[x+a-.093,y+.179,depth],atlas.cloth);
                }
                panel(brass,x,2.084,d-.322,.235,.037,0,-1);
            }
        }

        const sideboard=boxes.find(b=>b.kind==='furniture');
        const {x,z,h}=sideboard;
        box(oak,x,h/2,z,sideboard.w+.007,h,sideboard.d+.008);
        box(oak,x,h+.036,z,.711,.072,1.237);
        for(const side of [-1,1]){
            panel(0x753d35,x-.356,h*.51,z+side*.278,.501,.688,-1,0,atlas.wood);
            box(brass,x-.374,.538,z+side*.092,.052,.047,.053);
        }
        // Someone has just poured tea beside an open guest ledger.
        vessel(teal,x-.059,.971,z+.386,[[0,.077],[.154,.093],[.159,.076]],7);
        vessel(0x603335,x-.059,1.111,z+.386,[[0,.078],[0,.004]],7);
        box(wine,x,.998,z-.18,.482,.049,.558,atlas.cloth);
        for(const side of [-1,1]){
            floor(ivory,x,1.027,z-.18+.124*side,.437,.229);
            for(let i=0;i<5;i++)
                floor(0x764239,x+.118-i*.059,1.032,z-.183+.124*side,.011,.132+.02*(i%3));
        }
        vessel(blue,x,.973,z+.176,[[0,.059],[.073,.071],[.101,.042],[.126,.051]],6);
        timber(trim,[x,1.088,z+.176],[x+.147,1.394,z-.031],.012,.012);
        kit.quad(ivory,[x+.147,1.394,z-.031],[x+.085,1.214,z+.054],
            [x+.04,1.169,z+.126],[x+.121,1.325,z+.07]);
        vessel(brass,x-.059,1.093,z+.386,[[0,.092],[.013,.094]],7);
    }

    function loft(room) {
        const {kit,w,d,ramp,ceiling}=room;
        const {box,timber,quad,floor,panel}=kit;
        const ridge=ceiling-.29, eaves=5.69;
        // The upper floor's tall shell gets a pitched ceiling. Trusses,
        // braces and a king post explain where the lamp hangs.
        for(const side of [-1,1]){
            const z=side*(d-.154),a=(w-.155)*side;
            quad(0x9f6f60,[a,eaves,z],[-a,eaves,z],[-a,ridge,0],[a,ridge,0],atlas.wood);
            box(beam,0,eaves-.011,z,2*w-.23,.182,.162);
        }
        box(beam,0,ridge-.105,0,2*w-.24,.211,.244);
        for(const x of [-6.32,-1.82,1.1,4.14,7.68]){
            box(beam,x,eaves-.053,0,.174,.174,2*d-.282);
            box(oak,x,(ridge+eaves)/2,0,.166,ridge-eaves,.169);
            for(const s of [-1,1]){
                const z=(d-.22)*s;
                timber(beam,[x,eaves-.053,z],[x,ridge-.107,0],.185,.189);
                timber(oak,[x,eaves,0],[x,eaves+.976,s*2.308],.127,.122);
            }
        }
        lamp(room,1.1,5.129,0,1.278,eaves-.119);
        lamp(room,-6.32,4.792,2.84,.89,eaves-.119);
        const y=ramp.top;
        floor(0xb1c7ff,1.182,y+.021,0,6.83,3.13,atlas.rug,7,4);
        picture(room,2.527,y+1.626,-d+.242,2.121);
        for(const s of [-1,1]){
            panel(0xffffff,w-.177,y+2.088,3.435*s,1.24,2.307,-1,0,atlas.banner,1.07);
            box(trim,w-.192,y+3.241,3.435*s,.104,.102,1.425);
        }
        // Floor quilts along the edges, low enough to walk over. A folded
        // end and two pillows make each berth read as a place to sleep.
        for(const [x,s,c,stamp] of [[-3.349,-1,blue,0],[-3.349,1,wine,1],[2.587,1,teal,2],[5.852,-1,blue,3]]){
            const z=s*(d-.903);
            box(0xb7876a,x,y+.043,z,2.271,.061,1.209,atlas.cloth);
            floor(0xffffff,x+.302,y+.082,z,1.668,1.186,atlas.quilt);
            box(c,x-.343,y+.102,z,.351,.048,1.191,atlas.cloth);
            box(ivory,x-.833,y+.142,z,.448,.146,.831,atlas.cloth);
            box(oak,x,y+.318,s*(d-.22),2.303,.439,.136);
            box(trim,x,y+.544,s*(d-.237),2.362,.074,.151);
            panel(c,x,y+1.445,s*(d-.202),2.365,1.72,0,-s,atlas.cloth);
            panel(brass,x,y+.686,s*(d-.208),2.365,.039,0,-s);
            panel(0xffffff,x,y+1.753,s*(d-.211),.567,1.071,0,-s,atlas.charms[stamp],1.037);
            box(oak,x,y+2.334,s*(d-.238),2.472,.092,.135);
            for(const side of [-1,1]){
                panel(ivory,x+side*1.008,y+1.444,s*(d-.227),.218,1.69,0,-s,atlas.cloth);
            }
        }
    }

    function build(T,world,building,town,cell,clock) {
        const cx=building.x*cell, cz=building.z*cell;
        const w=building.width*cell/2, d=building.length*cell/2, fire=2.46;
        const local=list=>list.filter(b=>b.building===building.id).map(b=>({...b,x:b.x-cx,z:b.z-cz}));
        const stairs=town.ramps.find(r=>r.building===building.id);
        const ramp={x1:stairs.x1-cx,x2:stairs.x2-cx,z1:stairs.z1-cz,z2:stairs.z2-cz,top:stairs.top};
        const kit=joinery(T,w,d,fire,ramp.x2), fx=light(T,clock);
        const room={w,d,fire,kit,fx,ramp,ceiling:building.height-.2,boxes:local(town.boxes),props:local(town.furnishings)};
        shell(room);
        lamp(room,1.1,2.188,0,.825,2.433);
        lamp(room,2.967,2.003,d-.724,.74,2.59);
        picture(room,-3.323,1.467,-d+.197,2.132);
        staircase(room);
        hearth(room);
        provisions(room);
        loft(room);
        fx.windowLight(d,0);
        fx.windowLight(d,ramp.top);
        for(const mesh of [kit.mesh(),fx.mesh()]){
            mesh.position.set(cx,0,cz);
            world.add(mesh);
        }
        const view=(x,z,feet,tx,tz,pitch)=>({x:cx+x,z:cz+z,feet,angle:Math.atan2(x-tx,z-tz),pitch});
        world.userData.inn={
            fire:{x:cx+fire,z:cz-d+.32},
            views:{
                hearth:view(fire+.914,-d+2.61,0,fire,-d+.32,-.205),
                loft:view(5.914,2.764,ramp.top,-1.2,.15,-.035),
                door:view(w+2.598,0,0,0,0,-.039)
            }
        };
    }
    // The outdoor forge has its own small bounds, so the renderer can
    // cull it independently. Both fires share the same clock and program.
    function forgeFire(T,clock){
        const fire=light(T,clock);
        fire.coals(0,0,0);
        const mesh=fire.mesh();
        mesh.name='Forge · banked coals';
        mesh.scale.set(.95,.86,.74);
        mesh.position.set(0,1.185,.279);
        return mesh;
    }
    return {build,forgeFire};
});
