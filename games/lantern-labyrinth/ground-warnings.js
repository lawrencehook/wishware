// The attack owns its footprint and timing. Pigment is fixed to that patch
// of ground. A single transparent surface shows the edge, motif and pulse.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.GroundWarnings=factory();
})(globalThis,function(){
    'use strict';
    const names={
        Fissure:['#76132b','#ff4b31','#ffde9a'],
        Volley:['#84321f','#f99224','#ffeda9'],
        Refrain:['#722943','#ec813c','#ffedac'],
        Briars:['#304830','#9cd737','#fff69a'],
        Undertow:['#0c3561','#3ebfff','#cffcfe'],
        Soulfire:['#5a206e','#dc53e1','#ffd9e6'],
        Pyre:['#70234d','#f869a0','#fff8bb'],
        Kiln:['#841627','#ff6229','#fff2a2'],
        Fault:['#76262c','#ff8a3a','#ffe5aa'],
        Embers:['#762253','#f35cb2','#ffdfc0']
    };
    // Small world-space marks retain their shape when still or desaturated.
    // Use a long canvas for lanes to keep the cracks and fletching crisp.
    function paint(kind,canvas){
        const c=canvas.getContext('2d');
        if(!c?.createLinearGradient)return false;
        const [dark,mid,light]=names[kind]||names.Embers;
        const lane=kind==='Fissure'||kind==='Volley';
        canvas.width=lane?128:512;
        canvas.height=lane?1024:512;
        const cx=canvas.width/2,cy=canvas.height/2,tau=Math.PI*2;
        let seed=729;
        function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
        function stroke(color,width){
            c.lineWidth=width;c.strokeStyle=color;c.stroke();
        }
        function pigment(w){
            stroke(dark,w*3.3);stroke(mid,w*2.2);stroke(light,w);
        }
        function trace(...p){
            c.beginPath();c.moveTo(p[0],p[1]);
            for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
        }
        function ring(r){
            c.beginPath();c.arc(0,0,r,0,tau);
        }
        function wash(grad){
            grad.addColorStop(0,dark);
            grad.addColorStop(.76,mid);
            grad.addColorStop(.93,dark);
            grad.addColorStop(1,light);
            return grad;
        }
        c.lineCap='round';c.lineJoin='round';
        c.translate(cx,cy);
        // The wash is flat in world space. A thin dark line runs inside the
        // bright perimeter, so the same edge reads on sunny or shadowed stone.
        if(lane){
            c.fillStyle=wash(c.createLinearGradient(0,0,cx,0));
            for(let i=0;i<2;i++){c.fillRect(0,-cy,cx,cy*2);c.scale(-1,1)}
            for(const side of [-1,1]){
                trace(59*side,-cy,59*side,cy);pigment(2);
                for(let j=-6;j<=6;j++){
                    const y=j*82;
                    trace(50*side,y-12,43*side,y,50*side,y+12);
                    stroke(dark,7);stroke(light,2);
                }
            }
            if(kind==='Fissure'){
                let x=2,y=-cy;
                while(y<cy){
                    const nx=(random()-.5)*43,ny=y+16+random()*31;
                    trace(x,y,nx,ny);
                    pigment(1.9+random()*1.8);
                    if(random()<.58){
                        const s=nx>0?1:-1;
                        trace(nx,ny,s*28,ny+10,s*43,ny-5);pigment(1.25);
                    }
                    x=nx;y=ny;
                }
            }else{
                for(let j=-5;j<=5;j++){
                    const y=j*94;
                    trace(0,y-37,0,y+24,-16,y+6,0,y+31,16,y+6,0,y+24);
                    pigment(2.5);
                    for(const side of [-1,1]){
                        trace(side*11,y-38,0,y-24);pigment(2);
                        trace(side*11,y-26,0,y-12);pigment(2);
                    }
                }
            }
        }else{
            ring(256);c.fillStyle=wash(c.createRadialGradient(0,0,0,0,0,256));c.fill();
            ring(248);pigment(4);
            ring(227);stroke(dark,5);stroke(light,1.8);
            const thorns=kind==='Briars',tide=kind==='Undertow',fault=kind==='Fault';
            const refrain=kind==='Refrain';
            const repeat=refrain?6:thorns?18:tide?13:fault?9:12;
            for(let j=0;j<repeat;j++){
                c.rotate(tau/repeat);
                if(refrain){
                    // Six tags on the bell above the stairs. The clappers
                    // point to the clear patch under the keeper's hands.
                    c.save();c.translate(0,-174);
                    c.beginPath();c.arc(0,-32,7,0,tau);pigment(2.5);
                    c.beginPath();c.moveTo(-28,18);
                    c.bezierCurveTo(-10,5,-25,-25,0,-25);
                    c.bezierCurveTo(25,-25,10,5,28,18);
                    c.closePath();c.fillStyle=dark;c.fill();pigment(3);
                    trace(-15,8,15,8);stroke(light,3);
                    c.beginPath();c.arc(0,23,5,0,tau);c.fillStyle=light;c.fill();
                    trace(-14,38,0,49,14,38);pigment(3);
                    c.restore();
                    c.save();c.rotate(tau/12);
                    trace(0,-211,7,-171,0,-131,-7,-171,0,-211);pigment(2);
                    c.restore();
                }else if(thorns){
                    for(const r of [110,186]){
                        const h=r/186;
                        c.save();c.translate(0,-r);c.scale(h,h);
                        c.beginPath();c.moveTo(-35,-4);c.bezierCurveTo(-16,-24,6,15,35,-4);pigment(4);
                        trace(-13,-3,-21,25,-1,4,5,-3,18,-25,17,-4);
                        c.fillStyle=dark;c.fill();stroke(light,2.7);
                        c.restore();
                    }
                }else if(tide){
                    for(const r of [95,167]){
                        c.beginPath();c.moveTo(-r*.29,-r);
                        c.bezierCurveTo(0,-r*1.2,r*.17,-r*.79,r*.38,-r);
                        c.quadraticCurveTo(r*.02,-r*.44,-r*.084,-r*.83);
                        pigment(3.5);
                    }
                }else if(fault){
                    let x=0,y=-45;
                    for(let k=0;k<6;k++){
                        const w=(random()-.5)*(k+1)*9;
                        trace(x,y,w,y-29);pigment(2+k*.56);
                        if(k===4){trace(w,y-29,w+28,y-41,w+29,y-58);pigment(2)}
                        x=w;y-=29;
                    }
                }else{
                    for(const r of [88,177]){
                        c.save();c.translate(0,-r);c.scale(r/177,r/177);
                        c.beginPath();c.moveTo(-16,22);
                        c.bezierCurveTo(-40,-7,2,-6,2,-45);
                        c.quadraticCurveTo(9,-27,8,-9);
                        c.quadraticCurveTo(23,-10,23,-21);
                        c.quadraticCurveTo(39,3,12,22);
                        c.quadraticCurveTo(1,32,-16,22);
                        c.fillStyle=dark;c.fill();pigment(3);
                        trace(-5,17,1,0,8,16);stroke(light,4);
                        c.restore();
                    }
                }
                trace(-6,-234,0,-242,6,-234);stroke(light,2.5);
            }
            ring(36);pigment(5);
        }
        // Short, dry highlights break up the even gradients.
        for(let i=0;i<720;i++){
            const x=(random()-.5)*2*cx,y=(random()-.5)*2*cy;
            if(!lane&&x*x+y*y>247*247)continue;
            c.fillStyle=random()<.57?'#fff4bb40':'#130e313d';
            c.fillRect(x,y,.65+random()*3,1.2+random()*5);
        }
        if(kind==='Embers'){
            // The circle leaves the corners of its canvas empty. Tuck the
            // upright flame into the top-left 64 pixels of the same ink.
            c.setTransform(1,0,0,1,4,4);
            const fire=c.createLinearGradient(0,0,0,64);
            fire.addColorStop(0,light);fire.addColorStop(.35,mid);
            fire.addColorStop(.75,dark);fire.addColorStop(1,mid);
            c.beginPath();c.moveTo(32,67);
            c.bezierCurveTo(23,50,-2,42,17,21);
            c.quadraticCurveTo(17,30,26,32);
            c.bezierCurveTo(20,17,33,16,32,1);
            c.bezierCurveTo(42,10,36,20,42,26);
            c.quadraticCurveTo(48,24,49,18);
            c.bezierCurveTo(64,39,38,50,32,67);
            c.fillStyle=fire;c.fill();stroke(dark,4.8);stroke(light,1.45);
            c.beginPath();c.moveTo(32,53);
            c.quadraticCurveTo(21,45,32,25);
            c.bezierCurveTo(31,38,46,34,32,53);
            c.fillStyle=light;c.fill();
            trace(34,40,31,50);stroke(mid,1.6);
            trace(22,45,17,37,18,35);stroke(mid,1.8);
        }
        return true;
    }
    // A first-person camera looking ahead cannot see the small circle at
    // its feet. Carry the painted flame motif up from the actual rim, on
    // the same draw as the floor. Other spells submit just the first quad.
    function patch(T){
        const points=[-1,0,-1, 1,0,-1, -1,0,1, 1,0,1];
        const uv=[0,1, 1,1, 0,0, 1,0],faces=[0,2,1, 2,3,1];
        function tip(a,y,u,v){
            points.push(Math.sin(a),y,Math.cos(a));
            uv.push(u,v);
        }
        // Both sides are visible. The strip narrows with the brushwork to
        // avoid shading a wide transparent quad at a first-person distance.
        function leaf(a,b,c){faces.push(a,b,c)}
        for(let i=0;i<20;i++){
            // Each lick has a different reach, curl and stroke direction.
            // Bake those differences into the strip, independent of time.
            const a=i*Math.PI/10,h=.793+.248*((i*7+3)%20)/19;
            const lean=.061*Math.sin(2.215*i-.84);
            const curl=.025*Math.sin(1.739*i-.11)+lean*.18;
            const width=.106+.016*Math.cos(1.54*i-.82);
            const shoulder=.79+.092*Math.sin(i*1.33);
            const k=points.length/3,u=(i*13%17)>7?1:0;
            const center=.5+.043*Math.cos(i*2.71);
            const edge=.5-u;
            tip(a-width*.27,.01,.5-edge*.36,0);
            tip(a+width*.27,.01,.5+edge*.36,0);
            tip(a+curl-width*.86,.42*h,.5-edge*.86,.42+.056*Math.sin(i*1.92));
            tip(a+curl+width*.86,.42*h,.5+edge*.86,.42+.056*Math.cos(i*1.92));
            tip(a+lean-width*.295,shoulder*h,.5-edge*.36,.85);
            tip(a+lean+width*.295,shoulder*h,.5+edge*.36,.85);
            tip(a+lean,h,center,1);
            leaf(k,k+1,k+2);leaf(k+2,k+1,k+3);
            leaf(k+2,k+3,k+4);leaf(k+4,k+3,k+5);leaf(k+4,k+5,k+6);
            if(i%2===0){
                const spark=a+lean*1.1,size=.795+.21*Math.sin(1.9*i);
                tip(spark,h+.05,.5,2);
                tip(spark-.019*size,h+.05+.061*size,.3,2);
                tip(spark+.019*size,h+.05+.061*size,.7,2);
                tip(spark,h+.05+.122*size,.5,2);
                leaf(k+7,k+8,k+9);leaf(k+9,k+8,k+10);
            }
        }
        const geometry=new T.BufferGeometry();
        geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
        geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        geometry.setIndex(faces);
        // Include the highest point of the small rise before each pulse.
        geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.52,0),1.52);
        return geometry;
    }
    // One material, one reusable mesh and one texture for the current field.
    // Move the bright stroke along the patch between the combat timestamps.
    // In reduced motion the line stays put and the patch still brightens.
    function build(T,world,reduced=false){
        const canvas=document.createElement('canvas');
        const uniforms={ink:{value:null},progress:{value:0},lane:{value:0},inner:{value:0},still:{value:reduced?1:0}};
        const material=new T.ShaderMaterial({
            uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
            vertexShader:`
                uniform float progress;
                uniform float still;
                varying vec2 coord;
                varying float dist;
                varying float ember;
                void main(){
                    coord=uv;
                    ember=step(.005,position.y);
                    vec3 point=position;
                    point.y*=1.+.08*(1.-still)*sin(3.14159*progress);
                    vec4 eye=modelViewMatrix*vec4(point,1.);
                    dist=-eye.z;
                    gl_Position=projectionMatrix*eye;
                }`,
            fragmentShader:`
                uniform sampler2D ink;
                uniform float progress;
                uniform float lane;
                uniform float inner;
                uniform float still;
                varying vec2 coord;
                varying float dist;
                varying float ember;
                void main(){
                    if(ember>.5){
                        vec4 paint;
                        if(coord.y>1.5){
                            float glint=smoothstep(.025,.2,abs(coord.x-.5));
                            paint=vec4(1.,.9-.46*glint,.72,.98);
                        }else{
                            paint=texture2D(ink,(vec2(4.,444.)+64.*coord)/512.);
                            paint.a*=.42+.58*smoothstep(0.,.27,coord.y);
                            paint.a*=1.-.55*smoothstep(.61,1.,coord.y);
                        }
                        paint.a*=(.69+.2*progress)*(1.-smoothstep(10.,22.,dist));
                        gl_FragColor=paint;
                        return;
                    }
                    vec2 v=2.*coord-1.;
                    float edge=lane>.5?max(abs(v.x),abs(v.y)):length(v);
                    if(edge>1.||edge<inner)discard;
                    vec3 pigment=texture2D(ink,coord).rgb;
                    float positionInCast=lane>.5?1.-coord.y:(edge-inner)/(1.-inner);
                    float wave=1.-smoothstep(.006,.046,abs(positionInCast-progress));
                    float bright=wave*(1.-still);
                    float rim=smoothstep(.955,.994,edge);
                    float heat=.1*progress;
                    float weight=.48+heat+min(.21,.26*pigment.g);
                    vec3 c=mix(pigment,vec3(1.,.91,.66),.79*bright+.2*rim);
                    if(inner>0.) {
                        float seam=1.-smoothstep(.012,.036,edge-inner);
                        c=mix(c,vec3(.59,1.,.9),seam);
                        rim=max(seam,rim);
                    }
                    gl_FragColor=vec4(c,min(.97,weight+.36*bright+.31*rim)*(1.-smoothstep(15.,34.,dist)));
                }`
        });
        const geometry=patch(T);
        const surface=new T.Mesh(geometry,material);
        surface.name='Ground warning';surface.visible=false;surface.renderOrder=2;
        surface.userData.noBatch=true;
        world.add(surface);
        let last;
        function change(kind){
            last=kind;
            geometry.setDrawRange(0,kind==='Embers'?geometry.index.count:6);
            const before=uniforms.ink.value;
            if(paint(kind,canvas)){
                const texture=new T.CanvasTexture(canvas);
                texture.anisotropy=kind==='Embers'?1:2;
                uniforms.ink.value=texture;
            }else{
                // Headless controllers with no drawing context still need the
                // same transform and a valid texture for projection checks.
                const data=new Uint8Array([255,68,39,255]);
                const texture=new T.DataTexture(data,1,1,T.RGBAFormat);
                texture.needsUpdate=true;
                uniforms.ink.value=texture;
            }
            surface.userData.disposableTexture=uniforms.ink.value;
            before?.dispose();
        }
        function update(f,time,delay){
            surface.visible=!!f;
            if(!f)return;
            if(last!==f.kind)change(f.kind);
            const duration=f.initial?(f.delay||delay):.85;
            uniforms.progress.value=Math.max(0,Math.min(1,1-(f.next-time)/duration));
            uniforms.lane.value=f.length?1:0;
            uniforms.inner.value=f.inner?f.inner/f.radius:0;
            surface.position.set(f.x,.045,f.z);
            surface.rotation.y=f.length?Math.atan2(f.dx,f.dz):0;
            surface.scale.set(f.radius,1,f.length||f.radius);
        }
        return {surface,update};
    }
    return {build,paint};
});
