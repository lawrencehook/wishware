// First person, for the Warden loan and practice. The guard clock lives in the game.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.MirrorShield=factory();
})(globalThis,function(){
    'use strict';
    const tau=Math.PI*2;
    const clamp=t=>Math.max(0,Math.min(1,t));
    function ease(t){t=clamp(t);return t*t*(3-2*t);}

    // One rigid, indexed mesh. The radius of the buckler is one local unit,
    // with +Z toward the wearer. Keep the grip low to expose the silver.
    function mount(T){
        const p=[],pigment=[],index=[];
        function point(x,y,z,color,polish=0,gain=1){
            p.push(x,y,z);
            pigment.push((color>>16)*gain/255,(color>>8&255)*gain/255,(color&255)*gain/255,polish);
            return p.length/3-1;
        }
        function strip(n,rows,section){
            let prev;
            for(const row of rows){
                const start=p.length/3;
                for(let i=0;i<n;i++)section(row,Math.cos(tau*i/n),Math.sin(tau*i/n),i);
                if(prev!=null)for(let i=0;i<n;i++){
                    const j=(i+1)%n;
                    index.push(prev+i,start+i,start+j,prev+i,start+j,prev+j);
                }
                prev=start;
            }
        }
        const dark=0x18192a,gold=0xe3a04f,brass=0x884332,ivory=0xffdfa0,indigo=0x1b3656;
        const ring=([r,z,color,polish],x,y)=>point(r*x,r*y,z,color,polish,1+.13*y-.08*x);
        // The convex plate and raised step into a narrow, recessed enamel band.
        point(0,0,.119,0xffffff,1);
        for(let i=0;i<48;i++)index.push(0,1+i,1+(i+1)%48);
        strip(48,[
            [.27,.108,0xffffff,1],[.53,.076,0xffffff,1],
            [.77,.026,0xffffff,1],[.79,.009,0xffffff,1]
        ],ring);
        strip(48,[
            [.778,.021,0x142137,.12],[.791,.037,dark,.04],[.802,.055,ivory,.67],
            [.821,.054,gold,.45],[.833,.018,brass,.24],[.84,.01,dark,0],
            [.86,.019,indigo,.16],[.923,.018,0x285278,.22],[.936,.017,dark,0],
            [.949,.057,brass,.28],[.965,.076,ivory,.69],[.99,.06,gold,.47],
            [1,.038,brass,.17],[.99,-.049,0x482032,0],[.966,-.089,indigo,.06]
        ],ring);
        const gilt=[ivory,0xffba57,brass,0xd6722d],lapis=[0x88ffff,0x12a9de,0x072969,0x286399];
        // Facet colours follow the local radial direction for each stone.
        function jewel(x,y,z,r,w,h,a,palette){
            const u=Math.cos(a),v=Math.sin(a);
            const facet=(i,c,k)=>{
                const dx=u*r*Math.cos(i*tau/4)-v*w*Math.sin(i*tau/4);
                const dy=v*r*Math.cos(i*tau/4)+u*w*Math.sin(i*tau/4);
                return point(x+dx,y+dy,z,c,.18,k);
            };
            for(let i=0;i<4;i++){
                const c=palette[i];
                index.push(point(x,y,z+h,palette===lapis?0x71ecf5:ivory,.25,i<2?1.12:.64),
                    facet(i,c,1.15),facet(i+1,c,.84));
            }
        }
        for(let i=0;i<24;i++){
            const a=tau*i/24,x=.889*Math.cos(a),y=.889*Math.sin(a);
            if(i%6===0){
                jewel(x,y,.047,.168,.082,.054,a,gilt);
                jewel(x,y,.086,.112,.045,.053,a,lapis);
            }else jewel(x,y,.021,.028,i%3===0?.068:.031,.019,a,gilt);
        }
        // The Arena Warden's gold diamond, on an eight-point compass rose.
        for(let i=0;i<8;i++){
            const a=i*tau/8,r=i%2?.185:.259;
            jewel(r*Math.cos(a),r*Math.sin(a),.103,r,.049,.039,a,gilt);
        }
        jewel(0,0,.132,.264,.212,.09,Math.PI/2,gilt);
        jewel(0,0,.196,.167,.126,.088,Math.PI/2,lapis);

        const leather=0x744035,shadow=0x341f2a,hide=0xa45937;
        // A leather-wrapped horizontal handle, pinned through both feet.
        strip(10,[
            [-.469,.086,brass],[-.392,.083,gold],[-.37,.073,leather],[-.35,.071,shadow],
            [-.322,.075,hide],[-.28,.071,leather],[-.27,.068,shadow],[-.24,.073,leather],
            [.22,.073,leather],[.233,.069,shadow],[.26,.075,hide],[.308,.071,leather],
            [.319,.068,shadow],[.344,.076,leather],[.369,.074,shadow],[.39,.083,gold],[.473,.079,brass]
        ],([x,r,c],u,v)=>point(x-u*.016,-.648+u*r,.235-v*r,c));
        for(const x of [-.47,.47]){
            strip(8,[[.337,.07,dark],[.329,.096,ivory],[.291,.103,gold],
                [.219,.098,brass],[.129,.082,indigo],[0,.112,dark]],
                ([z,r,c],u,v)=>point(x+r*u,-.647+r*v,z,c,.084));
            jewel(x,-.647,.336,.084,.084,.032,0,gilt);
        }
        // Bent left wrist. Lined cuff, two brass bindings and the glove.
        strip(12,[
            [-2.58,-.86,.62,.39,indigo],[-1.72,-.504,.55,.319,0x265265],
            [-1.53,-.383,.52,.31,dark],[-1.49,-.367,.51,.316,ivory],
            [-1.41,-.332,.5,.291,leather],[-1.29,-.288,.472,.268,0x482131],
            [-1.192,-.241,.44,.239,leather],[-1.16,-.223,.428,.262,gold],
            [-1.107,-.2,.421,.257,ivory],[-1.09,-.19,.41,.244,brass],
            [-1.054,-.174,.398,.215,shadow],[-.978,-.138,.368,.212,leather],
            [-.923,-.086,.364,.241,hide],[-.879,-.063,.361,.26,leather],
            [-.858,-.052,.353,.27,shadow],[-.833,-.047,.37,.278,hide],
            [-.794,-.041,.372,.278,leather],[-.77,-.04,.363,.27,shadow],
            [-.71,-.037,.321,.239,shadow],[-.636,-.025,.247,.144,dark]
        ],([y,x,z,r,c],u,v,i)=>point(x+u*r,y+.042*u,z+v*r*.581,c,0,.965-.164*u+.07*Math.sin(i*4)));
        for(let i=0;i<4;i++){
            const x=.126-i*.109,y=-.654-.009*i;
            strip(8,[
                [-.16,.362,.035,shadow],[-.13,.405,.053,leather],
                [-.101,.421,.056,hide],[-.042,.41,.053,leather],
                [-.009,.406,.05,shadow],[.024,.405,.053,hide],
                [.068,.38,.055,leather],[.1,.315,.054,hide],
                [.126,.245,.046,leather],[.096,.194,.028,shadow]
            ],([dy,z,r,c],u,v)=>point(x+r*u+.14*dy,y+dy,z+r*v,c,0,.98+.13*v));
        }
        strip(8,[
            [-.242,.061,.319,.04,shadow],[-.182,.132,.381,.092,leather],
            [-.115,.169,.431,.089,hide],[-.067,.18,.444,.076,leather],
            [-.036,.173,.466,.076,shadow],[.006,.153,.478,.068,leather],
            [.043,.114,.477,.054,hide],[.062,.103,.468,.024,shadow]
        ],([dy,x,z,r,c],u,v)=>point(x+r*u,-.704+dy+.033*u,z+r*v*.74,c,0,.95+.09*v));
        const geometry=new T.BufferGeometry();
        geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
        geometry.setAttribute('pigment',new T.Float32BufferAttribute(pigment,4));
        geometry.setIndex(index);
        geometry.computeVertexNormals();
        return geometry;
    }

    // Eye-space reflection of cool skylight and warm lamp slits. Only the
    // guard catches the incoming glint. No scene copy, lights or render pass.
    function silver(T){
        // A raw program in r128 can be warmed on this hidden mesh without
        // recompiling for the dungeon's fog and different light counts.
        return new T.RawShaderMaterial({
            uniforms:{gleam:{value:0},sweep:{value:0},rim:{value:0}},
            toneMapped:false,side:T.DoubleSide,
            vertexShader:`
                precision highp float;
                uniform mat4 modelViewMatrix,projectionMatrix;
                uniform mat3 normalMatrix;
                attribute vec3 position,normal;
                attribute vec4 pigment;
                varying mediump vec4 enamel;
                varying mediump vec2 at,shine;
                void main(){
                    vec4 view=modelViewMatrix*vec4(position,1.);
                    vec3 local=pigment.a>.99?vec3(.51*position.xy,1.):normal;
                    vec3 n=normalize(normalMatrix*local);
                    shine=reflect(normalize(view.xyz),n).xy;
                    at=position.xy;
                    float key=.75+.27*max(0.,dot(n,vec3(-.39,.6,.7)));
                    enamel=vec4(pigment.rgb*key,pigment.a);
                    gl_Position=projectionMatrix*view;
                }`,
            fragmentShader:`
                precision mediump float;
                uniform float gleam,sweep,rim;
                varying mediump vec4 enamel;
                varying mediump vec2 at,shine;
                void main(){
                    float window=shine.x-.45*shine.y;
                    float stripe=1.-smoothstep(.031,.18,abs(window+.39));
                    float thread=1.-smoothstep(.012,.038,abs(window+.16));
                    float lantern=1.-smoothstep(0.,.146,abs(window-.54));
                    vec3 light=vec3(.57,.77,.92)*(.73*stripe+.29*thread)+vec3(.87,.5,.22)*lantern;
                    vec3 c=enamel.rgb+enamel.a*light;
                    if(enamel.a>.99){
                        float sky=shine.y+.121*shine.x;
                        c=mix(vec3(.25,.49,.58),vec3(.05,.108,.231),smoothstep(-.96,.05,sky));
                        c=mix(c,vec3(.48,.72,.82),smoothstep(.043,.71,sky));
                        c+=light*.51;
                        float r=dot(at,at);
                        c*=.72+.34*smoothstep(.034,.109,r)-.51*smoothstep(.41,.616,r);
                        float etch=1.-smoothstep(.001,.012,abs(r-.519));
                        c+=vec3(.119,.159,.18)*etch;
                    }
                    if(gleam>0. && enamel.a>.0){
                        vec2 hit=mix(vec2(.496-.61*sweep,.083+.38*sweep),vec2(-.22,.928),rim);
                        vec2 p=abs(at-hit);
                        float glint=max(0.,1.-min(p.x*31.+p.y*2.4,p.y*41.+p.x*2.6));
                        float halo=max(0.,1.-dot(p,p)*10.);
                        c+=vec3(1.,.867,.54)*gleam*(glint*2.4+halo*halo*.65);
                    }
                    gl_FragColor=vec4(c,1.);
                }`
        });
    }
    function create(T,camera){
        const guard=new T.Mesh(mount(T),silver(T));
        const u=guard.material.uniforms;
        guard.name='Warden · Mirror shield';
        guard.visible=false;
        camera.add(guard);
        let retired=false;
        function compile(renderer){
            if(!retired)renderer.compile?.(guard,camera);
        }
        function hide(){
            guard.visible=false;
            u.gleam.value=u.sweep.value=u.rim.value=0;
        }
        function update(elapsed,deflected,reduced){
            const hit=Number.isFinite(deflected)&&deflected>=0;
            if(retired||!Number.isFinite(elapsed)||elapsed<0||elapsed>=.95)return hide();
            if(hit ? deflected>=(reduced?.065:.146) : reduced&&elapsed>.68)return hide();
            const age=hit?deflected:0;
            // On a catch the wrist folds away from the pose at contact, even
            // mid-raise. The arrow hand is clear for the return shot by 150ms.
            const t=elapsed-age,lift=ease(t/.127);
            const leave=reduced?0:hit?ease(age/.146):ease((t-.68)/.27);
            const drop=reduced?0:1-lift*(1-leave);
            const recoil=reduced?0:ease(age/.078);
            const aspect=camera.aspect,wide=clamp((aspect-.55)/.91);
            // Match the bow's reach. Pull the entire model nearer along its
            // camera rays to prevent the rim cutting into walls at arm's length.
            const z=.54*.49,half=z*Math.tan(camera.fov*Math.PI/360)/camera.zoom;
            const radius=Math.min(.491,.453*aspect),side=.129+.046*clamp((aspect-1.08)/.62)+radius/aspect;
            const x=-(side+drop*.32+recoil*.348)*half*aspect;
            const height=.107+.218*wide;
            const y=-(height+drop*(.886+radius-height)+.31*leave)*half;
            guard.position.set(x,y,-z);
            guard.scale.setScalar(half*radius);
            guard.rotation.set(-.124+.12*drop,Math.min(.57,.93*side*aspect*half/z)+.26*drop,
                -.083-.404*drop,'YXZ');
            u.gleam.value=hit?(reduced?.47:1)*(1-ease(age/.139)):0;
            u.sweep.value=hit&&!reduced?ease(age/.125):0;
            u.rim.value=hit&&!reduced?1-lift:0;
            guard.visible=true;
        }
        function dispose(){
            if(retired)return;
            retired=true;
            hide();
            camera.remove(guard);
            guard.geometry.dispose();
            guard.material.dispose();
        }
        return {compile,update,hide,dispose};
    }
    return {create};
});
