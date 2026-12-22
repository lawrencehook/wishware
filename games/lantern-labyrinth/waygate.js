// Bellwick's waygate, the far stair and the return landing. These are scenery,
// never collision, arrow targets or new light sources. The bell, checkpoint
// lights and breakable seals stay attached to their original parent groups.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./heritage-town'),require('./seal-craft'));
    else root.Waygate=factory(root.HeritageTown,root.SealCraft);
})(globalThis,function(Town,Craft){
    'use strict';
    const pi=Math.PI,sides=[-1,1];
    const ink=0x172034,deep=0x243353,blue=0x35506c,slate=0x547189,edge=0x89a5ae;
    const bronze=0xaa5a2e,gold=0xf2a745,gilt=0xffda89,amber=0xffdf79;
    const jade=0x1e7775,teal=0x42caa9,foam=0xa8fff3,oak=0x6e4034,wood=0xac643a;

    function view(run,id){
        const {maze,depth}=run;
        const home=id==='gate'&&!depth,up=id==='return'&&depth>0&&depth<=5;
        if(!home&&!up&&!(id==='seal'&&(depth===2||depth===3)&&run.gate))return;
        const [a,b]=up?maze.approach:[0,1];
        const [gx,gz]=up?maze.start:maze.exit;
        const d=home?8.2:up?4.5:6.4;
        // Looking along the bend in the village path keeps the festoon
        // lantern out of the center of the bell.
        const x=gx*3.2+a*d+(home?1.025:0),z=gz*3.2+b*d;
        if(!run.canStand(x,z,.32)||!run.clearLine({x,z},{x:gx*3.2,z:gz*3.2}))return;
        return {x,z,angle:Math.atan2(x-gx*3.2,z-gz*3.2),pitch:home?.19:up?-.12:.07};
    }

    // One small seamless sheet of pigment and fireflies. Its coordinates
    // follow the water in the opening, so the brushwork stays off the screen.
    // Only the bytes survive a floor change. clearWorld owns each GPU copy.
    let pigment;
    function paper(T){
        if(!pigment){
            let seed=573;
            const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
            pigment=new Uint8Array(128*128*4);
            for(let i=0;i<pigment.length;i+=4){
                pigment[i]=256*rand();
                pigment[i+1]=256*rand();
                pigment[i+2]=256*rand();
            }
            for(let i=0;i<120;i++){
                const x=rand()*128,y=rand()*128,r=.56+rand()*1.47;
                for(let v=Math.floor(y)-2;v<=y+2;v++)for(let u=Math.floor(x)-2;u<=x+2;u++){
                    const p=4*((v&127)*128+(u&127))+3;
                    const k=1-((u-x)**2+(v-y)**2)/(r*r);
                    if(k>0)pigment[p]=Math.max(pigment[p],255*k*k);
                }
            }
        }
        const map=new T.DataTexture(pigment,128,128);
        map.wrapS=map.wrapT=T.RepeatWrapping;
        map.magFilter=T.LinearFilter;
        map.minFilter=T.LinearMipMapLinearFilter;
        map.generateMipmaps=true;
        map.needsUpdate=true;
        return map;
    }

    const vertex=`
        varying vec2 gate;
        varying vec2 drift;
        #include <fog_pars_vertex>
        void main(){
            gate=uv*2.-1.;
            vec3 eye=cameraPosition-modelMatrix[3].xyz;
            vec2 offset=vec2(dot(eye,modelMatrix[0].xyz),dot(eye,modelMatrix[1].xyz));
            float distanceZ=abs(dot(eye,modelMatrix[2].xyz));
            drift=clamp(offset/(distanceZ+2.),-.85,.85)*vec2(.42,.34);
            vec4 mvPosition=modelViewMatrix*vec4(position,1.);
            gl_Position=projectionMatrix*mvPosition;
            #include <fog_vertex>
        }`;
    const fragment=`
        varying vec2 gate;
        varying vec2 drift;
        uniform float time;
        uniform sampler2D brush;
        #include <fog_pars_fragment>
        void main(){
            float t=time*.075;
            vec2 uv=gate;
            #ifdef VILLAGE
                float rim=length(uv);
                vec2 p=uv+(drift-vec2(.11,-.36))*(1.-rim*rim);
                float r=length(p);
                // Sweeping bands curl toward a low, off-center vanishing point.
                float a=2.5*log(.062+r)-t*1.37;
                vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
                vec3 wet=texture2D(brush,q*vec2(.037,.095)+vec2(t*.04,0.)).rgb-.5;
                vec3 dry=texture2D(brush,q*vec2(.115,.54)+wet.xy*.02-vec2(t*.114,.012)).rgb-.5;
                float rough=.184*wet.r+.066*dry.g+.029*dry.r;
                float ribbon=abs(q.y+.056+rough+.13*q.x*q.x)*1.35;
                float curl=abs(q.x+.17+.31*q.y+rough*.86);
                float foam=1.-smoothstep(.008,.106,ribbon);
                float foamEdge=1.-smoothstep(.001,.032,abs(ribbon-.071+dry.b*.023));
                float eddy=1.-smoothstep(.005,.055,curl);
                float mist=.47+.21*wet.g+.16*dry.g+.14*q.x-.17*uv.y;
                vec3 col=mix(vec3(.029,.165,.243),vec3(.15,.87,.657),mist);
                col+=vec3(.21,.26,.11)*(1.-smoothstep(.0,.45,ribbon));
                col+=vec3(.54,.55,.41)*(foam*(.71+wet.g)+foamEdge*.54+eddy*.45);
                col+=vec3(.36,.27,.19)*(1.-smoothstep(.03,.31,r));
                col+=vec3(.43,.51,.42)*smoothstep(.84,.995,rim+rough*.54);
            #else
                // Three receding vaults, a descending flight of lit steps and
                // a little amber door. The recess stays dark behind the boss.
                float rim=max(length(vec2(uv.x,max(uv.y-.23,0.)*1.3)),-uv.y);
                vec2 p=uv+drift*(1.-rim*rim);
                vec3 stone=texture2D(brush,p*vec2(.19,.28)).rgb-.5;
                float d=max(length(vec2(p.x,max(p.y-.13,0.)*1.23)),-p.y);
                float course=-log(max(.075,d)) * 1.68;
                float arch=fract(course+stone.r*.014);
                float ridge=1.-smoothstep(.025,.109,arch);
                float light=.6+.3*p.y+stone.g*.08+.28*arch;
                vec3 col=mix(vec3(.043,.055,.135),vec3(.076,.27,.33),light*d);
                col+=vec3(.11,.51,.46)*ridge*(.37+.46*d);
                float way=1.-smoothstep(.056,.082,length(vec2(p.x,max(p.y-.016,0.))));
                col+=vec3(1.,.73,.28)*way*smoothstep(-.09,-.065,p.y);
                col+=vec3(.44,.22,.063)*(1.-smoothstep(0.,.34,length(p)));
                if(p.y<-.09){
                    float lane=abs(p.x)/(.071-.76*p.y);
                    float edge=1.-smoothstep(.015,.061,abs(lane-.98));
                    float tread=fract(sqrt(-p.y)*11.+stone.r*.036);
                    float stepLight=(1.-smoothstep(.04,.2,tread))*(1.-smoothstep(.84,.99,lane));
                    col*=.34+.3*tread;
                    col+=vec3(.12,.63,.62)*edge+vec3(.85,.52,.23)*stepLight*(.42+.29*p.y);
                }
                col+=vec3(.12,.57,.53)*smoothstep(.87,1.02,rim);
            #endif
            float spark=texture2D(brush,uv*vec2(.48,.64)-vec2(.039,.307)*t).a;
            col+=spark*vec3(.82,.74,.48)*(.64+.32*sin(uv.x*31.+t*11.));
            gl_FragColor=vec4(col,1.);
            #include <fog_fragment>
        }`;

    // An opaque convex fan bounds the fragment work, even when a player
    // stands underneath the lintel. No discard, extra camera or scene copy.
    function opening(T,parent,town,clock){
        const geometry=new T.BufferGeometry(),xyz=[0,0,0],uv=[.5,.5],index=[];
        const w=town?1.443:1.123,h=town?1.89:1.46;
        const point=(x,y)=>{xyz.push(w*x,h*y,0);uv.push(.5+x*.5,.5+y*.5)};
        if(town){
            for(let i=0;i<48;i++)point(Math.cos(i*pi/24),Math.sin(i*pi/24));
        }else{
            for(let i=0;i<=24;i++)point(Math.cos(i*pi/24),.29+.71*Math.sin(i*pi/24));
            point(-1,-1);point(1,-1);
        }
        const n=xyz.length/3-1;
        for(let i=1;i<=n;i++)index.push(0,i,1+i%n);
        geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        geometry.setIndex(index);
        const map=paper(T),uniforms=T.UniformsUtils.clone(T.UniformsLib.fog);
        uniforms.brush={value:map};
        uniforms.time=clock;
        const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
            defines:town?{VILLAGE:1}:{},fog:true,side:T.DoubleSide,uniforms});
        const surface=new T.Mesh(geometry,material);
        surface.userData.noBatch=true;
        surface.userData.disposableTexture=map;
        // Let the depth buffer reject the parts hidden by the guardian or
        // a seal before shading the current. Transparent warnings draw later.
        surface.renderOrder=1;
        surface.name=town?'Waygate · current':'Descent · vaults';
        surface.position.set(0,town?2.11:1.54,town?.015:-.18);
        parent.add(surface);
        return surface;
    }

    // Beveled individual stones. The gilt lip and teal inset run around
    // both faces, including the approaches from the far side of an island.
    function crown(art,town){
        const {panel,dab}=art;
        const rx=town?1.424:1.106,ry=town?1.871:1.019,y=town?2.11:1.963;
        const n=town?36:18,angle=pi/18,outer=town?.293:.219;
        const point=(a,r,z,l=1)=>[(rx+r)*Math.cos(a),y+(ry+r)*Math.sin(a),z,l];
        for(let i=0;i<n;i++){
            const a=i*angle,b=a+angle,m=a+.5*angle;
            const stone=[blue,slate,blue,deep,blue][i%5];
            const light=.89+.17*Math.sin(i*5.3);
            const z=.211+.012*Math.cos(i*7);
            panel(ink,point(a,0,-.19),point(b,0,-.19),point(b,0,.19),point(a,0,.19));
            panel(blue,point(a,outer,-z),point(b,outer,-z),point(b,outer,z),point(a,outer,z));
            for(const dir of sides){
                const rim=(t,r0,r1,z0,z1,k=.57,l=1,gap=0)=>{
                    panel(t,point(a+gap,r0,dir*z0,k),point(a+gap,r1,dir*z1,l),
                        point(b-gap,r1,dir*z1,l*.86),point(b-gap,r0,dir*z0,k*.8));
                };
                rim(gold,0,.042,.19,.214,1.34,.85);
                rim(ink,.042,outer,.184,.18);
                rim(edge,.042,.075,.184,z,.64,light,.003);
                rim(stone,.075,outer-.035,z,z,.55,1.25*light,.004);
                rim(blue,outer-.035,outer,z,.174,.9,.51,.005);
                if((town?i%3:i%5)===1){
                    const p=point(m,(outer+.036)/2,dir*(z+.005));
                    dab('leaf',gold,p[0],p[1],p[2],outer*.91,.159,.07,0,0,m);
                    dab('leaf',foam,p[0],p[1],p[2]+dir*.029,outer*.61,.097,.052,0,0,m);
                }
            }
        }
    }

    function lantern({box,round},x,y,z){
        round(ink,x,y-.233,z,.157,.076);
        round(gold,x,y-.181,z,.15,.032);
        round(amber,x,y,z,.137,.34);
        for(const s of sides)for(const d of sides)box(bronze,x+s*.097,y,z+d*.097,.021,.36,.021);
        round(bronze,x,y+.264,z,.21,.208,'peak');
        round(gilt,x,y+.385,z,.046,.102);
    }

    // A shallow relief, two raised bands and a dark bronze clapper, all
    // stamped into the fixed arch. The playable Shift Bell has its own rig.
    function bell(T,{dab,box,round},top,silent=false){
        const profile=[[0,-.36],[.27,-.41],[.55,-1.21],[.686,-1.21],
            [.691,-1.135],[.55,-.94],[.457,-.432],[.375,-.302],
            [.215,-.185],[.203,-.065],[0,-.062]];
        const shell=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),silent?48:24);
        dab(shell,silent?0x533089:0xd17a37,0,top,0,1,1,1);
        box(oak,0,top-.053,0,.516,.195,.336);
        round(bronze,0,top-.171,0,.251,.081,'drum');
        round(gilt,0,top-.201,0,.254,.028,'drum');
        round(ink,0,top-.455,0,.48,.067,'drum');
        round(gilt,0,top-.425,0,.483,.039,'drum');
        round(gold,0,top-.489,0,.49,.024,'drum');
        round(oak,0,top-.904,0,.57,.115,'drum');
        round(gold,0,top-.842,0,.563,.033,'drum');
        round(gilt,0,top-.968,0,.596,.038,'drum');
        // The underside stays hollow so the striker reads from below.
        const lip=new T.LatheGeometry([[.549,-1.245],[.713,-1.245],[.734,-1.216],
            [.732,-1.153],[.676,-1.116]].map(([r,y])=>new T.Vector2(r,y)),silent?40:24);
        dab(lip,bronze,0,top,0,1,1,1);
        dab('ring',gilt,0,top-1.156,0,1.489,1.489,1.371,pi/2);
        for(let i=0;i<16;i++){
            const a=2*pi*i/16,x=Math.sin(a),z=Math.cos(a);
            dab('leaf',gilt,x*.574,top-.909,z*.574,.098,.095,.047,0,a);
            if(i%2)continue;
            dab('leaf',bronze,x*.511,top-.662,z*.511,.275,.325,.093,.166,a);
            dab('leaf',gilt,x*.543,top-.662,z*.543,.207,.226,.061,.166,a);
            dab('leaf',silent?0xb58cff:jade,x*.561,top-.662,z*.561,.098,.143,.062,.166,a);
        }
        round(ink,0,top-1.034,0,.049,.536);
        dab('orb',0x6e3429,0,top-1.253,0,.305,.348,.305);
        round(gold,0,top-1.272,0,.155,.048);
        return shell.attributes.position.count;
    }

    function belfry(art){
        const {dab,box,round,strut,panel}=art;
        // The existing timber roof, hanging bell and cloth pennants stay
        // in place. These braces land beneath their eaves.
        box(oak,0,5.90,0,4.82,.272,.447);
        box(gold,0,5.778,0,4.86,.045,.469);
        box(wood,0,6.37,0,.178,1.24,.257);
        for(const s of sides){
            const x=s*2.046;
            box(oak,x,3,0,.334,5.96,.442);
            strut(oak,x,4.087,0,.755*s,5.89,0,.231);
            strut(wood,x,5.86,0,.05*s,6.982,0,.176);
            for(const d of sides){
                for(let i=-1;i<=1;i++)box(i===0?wood:bronze,x+i*.094,3.385,d*.22,.052,4.608,.032);
                strut(bronze,x,4.087,d*.111,.755*s,5.89,d*.111,.066);
                strut(wood,x,4.769,d*.116,1.014*s,5.729,d*.116,.069);
                box(gilt,x,5.882,d*.242,.166,.166,.05,0,0,pi/4);
            }
            for(const y of [1.355,3.19,4.176,5.611]){
                box(bronze,x,y,0,.436,.151,.553);
                box(gilt,x,y+.041,0,.449,.036,.561);
            }
            for(let i=0;i<5;i++){
                const w=.38-i*.033,y=.15+i*.267;
                round(i%2?blue:slate,x,y,0,w,.265);
                round(i%2?slate:edge,x,y+.105,0,w+.014,.034);
            }
            round(bronze,x,1.353,0,.321,.091);
            // Each lit post grows from the old step, clear of the footpath.
            round(blue,s*1.76,.525,.714,.211,.915);
            round(gold,s*1.76,.962,.714,.217,.064);
            lantern(art,s*1.76,1.242,.714);
            let u=x,v=1.242;
            for(let j=0;j<17;j++){
                const gx=x+s*.163*Math.sin(j*.705),gy=v+.204;
                strut(wood,u,v,.289,gx,gy,.289,.039);
                for(const d of sides){
                    const a=.566+1.121*j+.62*d;
                    const tint=[0xe9512f,0xd13a2f,0xd39b36,0xa24030,0x837236][(j+2+d)%5];
                    dab('leaf',tint,gx+d*.092,gy+.087*Math.cos(a),.321+.023*Math.sin(a),
                        .145,.291,.068,.32,.26,-d*(.894+.641*Math.sin(a)));
                }
                u=gx;v=gy;
            }
        }
        // Broad stone sill, weathered with reflected green light.
        for(let i=0;i<3;i++){
            const y=.04+i*.077;
            round([blue,slate,deep][i],0,y,.35,2.4-i*.163,.081,'drum');
            round([jade,jade,teal][i],0,y+.023,.35,2.412-i*.163,.016,'drum');
        }
        // Worn flagstones with a soft jade wash toward the water.
        const tile=(a,r,k)=>[r*Math.sin(a),.237,.35+r*Math.cos(a),k];
        for(let i=0;i<20;i++){
            const a=pi*i/10+.004,b=pi*(i+1)/10-.004;
            panel([slate,edge,slate,blue][i%4],tile(a,.708,1.37),tile(a,2.06,.62),
                tile(b,2.06,.75),tile(b,.708,1.12));
            panel(jade,tile(a,.063,1.42),tile(a,.693,.94),tile(b,.693,.82),tile(b,.063,1.36));
            if(i%2)continue;
            const m=(a+b)*.5;
            box(gold,Math.sin(m)*1.881,.238,.35+Math.cos(m)*1.881,.12,.012,.12,0,m+pi/4);
        }
    }

    function descent({box,dab}){
        // The first Toll Bell tag hangs at 3.40. Keep the keystone below it,
        // the center clear of the two real seals and the old bell at 4.72.
        for(const s of sides){
            const x=1.25*s;
            box(ink,x,1.009,0,.295,2.028,.346);
            for(let i=0;i<5;i++){
                const y=.194+i*.391;
                box(i%2?slate:blue,x,y,0,.289,.376,.392);
                box(jade,x,y,0,.15,.375,.412);
                box(foam,x,y,0,.049,.356,.418);
            }
            for(const y of [.174,1.897]){
                box(bronze,x,y,0,.375,.168,.486);
                box(gilt,x,y+.051,0,.387,.035,.501);
            }
            box(deep,x,3.363,0,.17,2.796,.206);
            box(gold,x,3.733,0,.069,1.852,.222);
            for(const y of [2.323,3.151,4.46]){
                dab('leaf',bronze,x,y,0,.292,.429,.346);
                dab('leaf',gilt,x,y,0,.176,.239,.386);
            }
        }
        box(oak,0,4.798,0,2.776,.152,.374);
        box(gold,0,4.821,0,2.801,.067,.384);
        // A shallow threshold keeps the guardian's entire stance in view.
        // Gold chevrons point inward, away from the teal home marker.
        for(let i=0;i<5;i++){
            const y=.019+i*.018,z=1.38-i*.339;
            box(i%2?blue:slate,0,y*.5,z,2.19,y,.338);
            box(bronze,0,y-.005,z+.159,2.186,.009,.027);
            for(const s of sides){
                box(teal,s*.938,y+.002,z,.09,.003,.316);
                if(i===1||i===3)box(gilt,s*.111,y+.004,z,.265,.005,.046,0,-s*.54);
            }
        }
    }

    function brush(T){
        return Town.brush(T,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));
    }
    function build(T,exit,depth,clock,shiftBell=false){
        const art=brush(T),town=depth===0;
        crown(art,town);
        if(!shiftBell)bell(T,art,town?5.76:4.72);
        if(town)belfry(art);
        else descent(art);
        art.cast(exit,town?'Waygate · autumn belfry':'Descent · arch');
        art.finish();
        return opening(T,exit,town,clock);
    }

    function arrival(T,entry,depth){
        const art=brush(T);
        const {box,strut,round,dab}=art;
        // Same footprint and pitch as the old steps. A home-shaped crest
        // and pale return stripes still read under warm lantern light.
        box(blue,0,.029,0,1.8,.056,1.8);
        for(let i=0;i<5;i++){
            const h=.12+i*.16,z=-.5-i*.3;
            box(i%2?slate:blue,0,h*.5,z,1.8,h,.297);
            box(jade,0,h-.034,z+.145,1.78,.068,.024);
            box(foam,0,h-.014,z+.147,1.734,.016,.029);
            for(const s of sides)box(gold,s*.66,h+.008,z,.066,.014,.273);
        }
        for(const s of sides){
            const x=.862*s;
            box(jade,x,.064,.26,.086,.012,1.184);
            box(gold,s*.293,.063,.113,.559,.012,.073,0,-s*.622);
            box(foam,s*.293,.063,.198,.559,.012,.092,0,-s*.622);
            box(teal,s*.226,.063,.47,.095,.012,.301);
            for(const i of [0,2,4]){
                const z=-.5-i*.3,h=.12+i*.16;
                round(bronze,x,h+.275,z,.038,.577);
                round(gold,x,h+.535,z,.071,.066);
            }
            strut(oak,x,.654,-.45,x,1.353,-1.776,.099);
            strut(gilt,x,.71,-.45,x,1.409,-1.776,.048);
            // Two small bells carved into the return rail, one on each
            // post. They echo the arrival note found in the journal.
            round(ink,x,.48,-.433,.114,.78);
            round(bronze,x,.868,-.433,.137,.084);
            box(gold,x,.568,-.315,.195,.285,.052);
            box(jade,x,.568,-.28,.164,.258,.041);
            dab('orb',gilt,x,.589,-.246,.109,.139,.059);
            box(gilt,x,.531,-.245,.141,.036,.046);
            dab('bud',amber,x,.493,-.245,.052,.049,.04);
            dab('leaf',foam,x,1.009,-.433,.193,.277,.19);
        }
        box(teal,0,.064,.62,.532,.012,.076);
        // A low, carved handrail leaves both checkpoint beacons unobstructed.
        art.cast(entry,'Arrival · twin bells');
        art.finish();
    }
    function thornKnot(T,art,light){
        // The main stems grow out of the feet of the arch and tuck behind
        // the upper stones. Small runners twist alternately in front and
        // behind them. Keep the fork above the knot open at eye height.
        for(const side of sides){
            const path=new T.CatmullRomCurve3([
                [1.19,.225],[.86,.323],[.65,.643],[.698,.916],[.47,1.194],
                [0,1.55],[-.51,1.926],[-.763,2.11],[-.923,2.464],[-.768,2.782]
            ].map(([x,y],i)=>new T.Vector3(side*x,y-1.5,side*.082*Math.sin(i*1.55))));
            const bark=new T.TubeGeometry(path,38,.115,9);
            const {position,normal}=bark.attributes;
            for(let i=0;i<position.count;i++){
                const t=Math.floor(i/10)/38;
                const r=.032-.075*t+.011*Math.cos(2*pi*(i%10)/3+12*t);
                position.setXYZ(i,position.getX(i)+r*normal.getX(i),
                    position.getY(i)+r*normal.getY(i),position.getZ(i)+r*normal.getZ(i));
            }
            art.dab(bark,side>0?0x82312c:0xa44f27,0,1.5,0,1,1,1);
            const tendril=[];
            for(let i=0;i<=22;i++){
                const p=path.getPointAt(i/22);
                p.x+=.112*Math.cos(i*1.29);
                p.z+=.118*Math.sin(i*1.29);
                tendril.push(p);
            }
            const runner=new T.CatmullRomCurve3(tendril);
            art.dab(new T.TubeGeometry(runner,37,.033,5),0xe48137,0,1.5,0,1,1,1);
            // Pairs of lanceolate leaves follow the runners. A pale midrib
            // and a shadow fold meet at the tip of each leaf.
            for(const t of [.185,.34,.63,.82,.89]){
                const p=path.getPointAt(t),s=t<.5?side:-side;
                for(const flip of [1,-1]){
                    const x=p.x+s*.05,y=p.y+1.5,z=p.z+.046;
                    const start=[x,y,z,.6],crown=[x+s*.17,y+.098*flip,z+.077,1.34];
                    const tip=[x+s*(flip<0?.275:.333),y+.262*flip,z+.063,1.07];
                    art.panel(t<.64?0xdb6223:0x708044,start,[x+s*.052,y+.184*flip,z+.041,1.3],tip,crown);
                    art.panel(t<.64?0x9d2a2b:0x244747,start,crown,tip,[x+s*.227,y+.05*flip,z+.043,.74]);
                }
            }
            for(const t of [.15,.287,.69,.826]){
                const p=path.getPointAt(t),d=t>.5?-side:side;
                const y=p.y+1.5;
                art.dab('peak',oak,p.x+d*.116,y+.087,p.z,.193,.407,.152,0,0,-d*1.037);
                light.dab('peak',amber,p.x+d*.22,y+.15,p.z,.121,.272,.104,0,0,-d*1.037);
                art.dab('leaf',t<.5?0xb33827:0xcd672d,p.x-.124*d,y+.063,p.z+.051,.166,.387,.071,.21,.12,d*.94);
            }
        }
        // A bright diagonal cut mark, unlike the magic seal's sound waves.
        art.dab(new T.SphereGeometry(.5,24,12),0xa7502e,0,1.55,.05,.656,.603,.37);
        // Irregular growth rings frame the cut in the heartwood.
        art.dab('smallRing',0xad5830,.012,1.547,.191,.435,.417,.565);
        art.dab('smallRing',0x421a22,-.009,1.559,.213,.307,.278,.528);
        art.dab('smallRing',0xbc6b34,.007,1.542,.228,.169,.156,.451);
        art.dab('leaf',0x35172a,0,1.55,.235,.187,.692,.037,0,0,.908);
        art.dab('ring',wood,0,1.55,.166,.647,.656,1.73);
        light.dab('ring',amber,0,1.55,.223,.693,.684,.955);
        light.dab('leaf',amber,0,1.55,.263,.101,.703,.053,0,0,.908);
    }
    function weatherBark(geometry){
        // Break the even sheen of the tubes with long, dark fissures and
        // warmer bark ridges. All pigment is baked once in local coordinates.
        const {position:p,normal:n,color:c}=geometry.attributes;
        for(let i=0;i<p.count;i++){
            const grain=Math.sin(13*n.getX(i)+5*n.getY(i)+p.getY(i)*3.2);
            const cut=Math.cos(17*p.getX(i)+11*p.getY(i));
            const k=.77+.31*grain+.19*cut+.13*n.getY(i);
            c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*(.33+.67*k));
        }
    }
    function silentBell(T,art,light){
        // Violet inside the arch. Only this bell has two rings
        // around its clapper, distinct from the exit bell high overhead.
        const shellCount=bell(T,art,2.33,true);
        art.box(oak,0,2.808,0,.075,.969,.085);
        for(const s of sides)art.strut(bronze,s*.49,2.518,0,s*.174,2.314,0,.058);
        art.dab('leaf',gold,0,2.56,0,.318,.365,.174);
        light.dab('leaf',foam,0,2.56,.062,.171,.24,.116);
        for(const r of [.785,1.008]){
            light.dab(new T.TorusGeometry(.48,.013,4,48),foam,0,1.626,0,r*2.084,r*2.084,1.13);
        }
        for(const s of sides)for(const t of sides)
            light.dab('leaf',foam,s*.888,1.626+t*.389,0,.124,.205,.127,0,0,-s*t*.41);
        light.dab('orb',foam,0,1.046,.113,.181,.19,.13);
        return shellCount;
    }
    function seal(T,group,roots){
        const art=brush(T),light=Town.brush(T,new T.MeshBasicMaterial({
            color:roots?0xffb455:0xbbadff,toneMapped:false
        }));
        group.userData.thorns=roots;
        const shellCount=roots?thornKnot(T,art,light):silentBell(T,art,light);
        // Exit chambers can be entered from either bank. Mirror the same
        // carvings around the opaque recess without adding more draws.
        const name=roots?'Thorn knot':'Silent bell';
        for(const pass of [art,light]){
            const front=pass.cast(group,name);
            pass.finish();
            if(roots&&pass===art)weatherBark(front.geometry);
            const seal=new T.InstancedMesh(front.geometry,front.material,2);
            group.remove(front);
            seal.name=pass===art?name:name+' · light';
            seal.userData.noBatch=true;
            seal.receiveShadow=pass===art;
            if(pass===art)Craft.paint(T,seal,roots,shellCount);
            const transform=new T.Matrix4();
            seal.setMatrixAt(0,transform.makeTranslation(0,0,.349));
            seal.setMatrixAt(1,transform.makeRotationY(pi).setPosition(0,0,-.397));
            const sphere=seal.geometry.boundingSphere;
            sphere.radius+=.407+Math.hypot(sphere.center.x,sphere.center.z);
            sphere.center.set(0,sphere.center.y,0);
            seal.frustumCulled=true;
            group.add(seal);
        }
    }
    // Both glyphs are passable scenery. Cut the carving away only while
    // the eye is inside it, leaving the prompt and lock logic untouched.
    // The parent belongs to the unseal event and must never be re-enabled.
    function cutaway(group,eye){
        const origin=group.parent.position,dx=eye.x-origin.x,dz=eye.z-origin.z;
        const carving=group.children[0],light=group.children[1];
        if(carving.visible&&dx*dx+dz*dz>1.7)return;
        const quarter=group.parent.rotation.y!==0;
        const x=quarter?-dz:dx,z=quarter?dx:dz;
        const distance=Math.max(0,Math.abs(z)-(z<0?.397:.349));
        let inside;
        if(group.userData.thorns){
            const dy=eye.y-1.55;
            inside=x*x+1.1*dy*dy+1.22*distance*distance<.345*.345;
        }else{
            // The mouth flares toward the rim and narrows at the crown.
            const down=2.33-eye.y;
            const r=down<.39?.241+.53*Math.max(0,down):
                down<.95?.409+.215*down:down<1.25?.74:.174;
            inside=down>-.04&&down<1.44&&x*x+distance*distance<r*r;
        }
        carving.visible=light.visible=!inside;
    }
    return {build,arrival,seal,view,cutaway,release:Craft.release};
});

