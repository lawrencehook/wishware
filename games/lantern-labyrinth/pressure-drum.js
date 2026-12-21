// A weathered housing for the pressure main. Both paths around it and
// its cover come from the floor outline. The bands only dress that surface.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.PressureDrum=factory();
})(globalThis,function(){
    'use strict';
    const tau=Math.PI*2;
    function plan(record){
        const work=record?.works?.find(code=>code===0||code===1);
        return work===0?'cistern':work===1?'mill':'dry';
    }
    function paint(canvas,mode){
        canvas.width=1024;
        canvas.height=512;
        const c=canvas.getContext('2d');
        if(!c?.createLinearGradient)return;
        c.scale(canvas.width/1536,1);
        const wet=mode!=='dry',ink='#162333',coal='#362733',light='#fff1bd';
        const bright=wet?'#93fff0':'#ffd186',medium=wet?'#3fb8b0':'#db8444',dark=wet?'#275460':'#794032';
        let seed=3107;
        const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        function gradient(x,z,w,h,stops){
            const g=c.createLinearGradient(x,z,x+w,z+h);
            stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
            return g;
        }
        function rect(x,y,w,h,fill){
            c.fillStyle=fill;c.fillRect(x,y,w,h);
        }
        function stroke(color,width){
            c.strokeStyle=color;c.lineWidth=width;c.stroke();
        }
        function line(col,w,x,y,...p){
            c.beginPath();c.moveTo(x,y);
            for(let j=0;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
            stroke(col,w);
        }
        function disk(x,y,r,fill){
            c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
        }
        function pipe(x,y,w,h){
            rect(x+3,y+5,w,h,'#0b162bc4');
            rect(x,y,w,h,gradient(x,y,w>h?0:w,w>h?h:0,
                ['#241b26','#773738','#e09a54','#ffdd8b','#a95337','#69433d','#233043']));
        }
        function rivet(x,y){
            disk(x,y+1,4.5,ink);disk(x,y,3.4,'#ac7041');disk(x-.7,y-1,1.7,'#ffdb87');
        }
        function crest(x,y){
            // A pressure gauge floats above two rippling half-moons.
            c.save();c.translate(x,y);
            disk(0,7,106,'#0d1627b5');
            const metal=gradient(-37,-106,84,198,
                ['#874734','#ffe6a9','#b57143','#653333','#d59248','#734338']);
            disk(0,0,106,metal);
            disk(0,0,99,ink);disk(0,0,92,'#c68c5b');
            disk(0,0,87,gradient(0,-90,0,178,['#172137','#243554',dark]));
            for(let i=0;i<32;i++){
                c.rotate(tau/32);
                if(i%4===0)rivet(0,-98);
                if(i>10&&i<20)continue;
                line(i%4?medium:bright,i%4?1.7:4,0,-81,0,i%4?-75:-68);
            }
            c.save();c.beginPath();c.arc(0,0,85,0,tau);c.clip();
            for(let i=0;i<4;i++){
                c.beginPath();c.moveTo(-96,0);
                const level=(wet?23:58)+i*13;
                for(let u=-96;u<98;u+=2)c.lineTo(u,level+6*Math.sin(u/14+i*1.26));
                c.lineTo(98,90);c.lineTo(-96,90);c.closePath();
                c.fillStyle=wet?i%2?'#206479':'#2898a1':'#7b4735';c.fill();
                stroke(wet?i%2?'#6cebd4':'#a7ffe9':'#d98d61',2);
            }
            c.restore();
            // The needle and hub remember the actual project.
            c.save();c.rotate(!wet?-1.97:mode==='mill'?.43:1.22);
            c.beginPath();c.moveTo(-6,17);c.lineTo(0,-68);c.lineTo(6,17);c.closePath();
            c.fillStyle=bright;c.fill();stroke(light,1);c.restore();
            disk(0,0,16,coal);disk(0,0,13,metal);disk(0,0,8,ink);disk(0,-1,6,bright);
            c.translate(0,44);
            if(mode==='mill'){
                disk(0,0,20,coal);disk(0,0,16,bright);disk(0,0,13,dark);
                for(let i=0;i<4;i++){c.rotate(Math.PI/4);line(bright,2,0,14,0,-14)}
            }else{
                c.beginPath();c.moveTo(0,-21);
                c.bezierCurveTo(-7,-7,-15,0,-15,6);
                c.arc(0,6,15,Math.PI,0,true);
                c.bezierCurveTo(15,0,7,-7,0,-21);
                c.fillStyle=wet?medium:ink;c.fill();stroke(bright,2.8);
                if(wet)disk(-5,5,3,light);
            }
            c.restore();
        }
        c.lineJoin=c.lineCap='round';
        rect(0,0,1536,512,'#172638');
        for(let x=0;x<1536;x+=96){
            const panel=gradient(x+4,0,91,0,
                ['#20313f','#304658',x%192?'#3b6070':'#425569','#273746','#172535']);
            rect(x+2,0,93,512,panel);
            rect(x+4,0,1.7,512,'#94c7bb66');
            for(let k=0;k<14;k++)rect(x+rnd()*90,93+rnd()*292,1+rnd()*5,6+rnd()*68,
                k%3?'#a3eed40b':'#1921302e');
            for(const y of [82,419])rivet(x+48,y);
        }
        for(let x=0;x<1536;x+=384){
            for(const [a,b,w] of [[44,0,33],[102,0,12],[282,0,12],[338,0,33]]){
                pipe(x+a-w/2,b,w,512);
                for(const y of [110,355]){
                    pipe(x+a-w/2-4,y,w+8,19);rivet(x+a,y+9);
                }
            }
            for(const side of [-1,1]){
                const edge=x+192+side*123;
                for(let row=0;row<3;row++){
                    const u=edge+row*8*side;
                    for(const [color,w] of [[ink,9],[row===2?bright:medium,4]])
                        line(color,w,u,230,u+side*8,246,u,262);
                }
            }
            crest(x+192,244);
        }
        for(const y of [12,54,391,453,489]){
            rect(0,y+4,1536,22,ink);
            pipe(0,y,1536,18);
            for(let x=18;x<1536;x+=48)rivet(x,y+9);
        }
        for(const y of [44,434,439]){
            rect(0,y-4,1536,9,coal);
            rect(0,y,1536,3,medium);
            for(let x=2;x<1536;x+=48)rect(x,y,34,1.5,bright);
        }
        for(let k=0;k<7200;k++){
            const x=rnd()*1536,y=rnd()*512;
            rect(x,y,.65+rnd()*4,.75+rnd()*2,k%4?'#c4fff016':'#140e3260');
        }
    }
    function build(T,world,s,record){
        const canvas=document.createElement('canvas'),mode=plan(record);
        paint(canvas,mode);
        const texture=new T.CanvasTexture(canvas);
        texture.encoding=T.sRGBEncoding;
        texture.anisotropy=4;
        const xyz=[],uv=[],color=[],faces=[];
        const segments=s.sides;
        // Heights are measured down the sheet. The collar protrudes
        // at most 22 cm from the stone, inside the player's 32 cm margin.
        const rings=[[0,.22,.15],[10,.16,.34],[16,.07,.68],[48,.072,.89],[52,.11,1],[75,.11,.83],
            [79,.016,.61],[117,.016,.87],[232,.016,1],[329,.016,.9],[388,.016,.73],
            [392,.097,.99],[410,.097,.8],[414,.019,.6],[451,.019,.88],[456,.12,1],
            [474,.12,.71],[481,.083,.52],[490,.09,.42],[494,.18,.63],[501,.22,.35],[512,.22,.13]];
        for(let i=0;i<=segments;i++){
            const angle=(i/segments-.125)*tau,sn=Math.sin(angle),cs=Math.cos(angle);
            const shade=.88+.095*cs-.052*sn;
            for(let k=0;k<rings.length;k++){
                const [v,depth,ao]=rings[k],r=s.radius*3.2+depth;
                const j=xyz.length/3,light=ao*shade;
                xyz.push(sn*r,6-v*(6/512),cs*r);
                color.push(light,light,.98*light);
                // A dial faces the approaching Ranger on either bank.
                uv.push(i/segments,1-v/512);
                if(i&&k){
                    const a=j-rings.length;
                    faces.push(a-1,a,j,j,j-1,a-1);
                }
            }
        }
        const g=new T.BufferGeometry();
        for(const [key,v,n] of [['position',xyz,3],['uv',uv,2],['color',color,3]])
            g.setAttribute(key,new T.Float32BufferAttribute(v,n));
        g.setIndex(faces);
        const metal=new T.MeshBasicMaterial({vertexColors:true,map:texture,toneMapped:false});
        const mesh=new T.Mesh(g,metal);
        mesh.name='Pressure drum';
        mesh.position.set(s.x*3.2,0,s.z*3.2);
        mesh.userData={noBatch:true,mode,disposableTexture:texture};
        world.add(mesh);return mesh;
    }
    function view(run,id){
        if(id!=='drum'||!run.maze.drum)return;
        const {x,z}=run.maze.drum;
        // A random rover sometimes occupies the eastern bank. Choose a
        // quiet viewpoint without displacing or silencing a live patrol.
        for(const [angle,d] of [[Math.PI/2,7.2],[-.61,8.1],[1.69,7.6],[-.75,7.2],[0,8.1]]){
            const view={x:x*3.2+d*Math.sin(angle),z:z*3.2+d*Math.cos(angle),angle,pitch:.138};
            if(!run.canStand(view.x,view.z,.32))continue;
            if(run.enemies.some(e=>e.health>0 && Math.hypot(e.x-view.x,e.z-view.z)<=e.notice && run.clearLine(view,e)))continue;
            return view;
        }
    }
    return {plan,paint,build,view};
});
