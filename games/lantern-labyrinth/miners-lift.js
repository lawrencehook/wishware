// Freight lifts in three recesses off the main route. The plate belongs to
// the cached floor, just like a spent spring. No map markers or saved unlocks.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.MinersLift=factory();
})(globalThis,function(){
    'use strict';
    const CELL=3.2, reach=3.05;
    // Face a treasure room across an unbroken sight line. The worn skid
    // tracks peter out before the chest, leaving its encounter undisturbed.
    const sites=[null,
        {id:'layout-24',at:[24,18],toward:[28,21],name:'Water lift',ink:0x21637c,edge:0x9fe8ee},
        {id:'layout-02',at:[24,43],toward:[19,38],name:'Seed lift',ink:0x457047,edge:0xffd66e},
        {id:'layout-01',at:[53,41],toward:[48,45],name:'Weavers’ lift',ink:0x923453,edge:0xffbe91}
    ];
    function inscription({depth,heritage}){
        const built=heritage?.works||[];
        if(depth===1)return 'The brass shows Kit’s crooked chimney, right down to the brick you replaced last spring.';
        if(depth===2){
            // An old delivery order remembers what you just built upstairs.
            const stop=built.includes(0)?'the public cistern':built.includes(1)?'the mill wheel':'the well';
            return '“Leave the seed sacks by '+stop+'.” Bram’s handwriting. The ink is wet.';
        }
        return 'Your mother’s quilt pads the brake. You can still see the square you scorched.';
    }

    const shadow=0x111726,iron=0x303045,wood=0x6c4035,oak=0xa96645,
        brass=0xd48a4a,honey=0xf2bd6a,glint=0xffe4a2,green=0x244646;

    // Two opaque draws. All lighting on the plate, rope and old metal is
    // painted into vertex colors, including both faces of the signal lamp.
    function cast(T){
        const positions=[],colors=[],indices=[],tone=new T.Color();
        function v(x,y,z,color,gain=1){
            positions.push(x,y,z);
            tone.setHex(color).convertSRGBToLinear();
            colors.push(tone.r*gain,tone.g*gain,tone.b*gain);
            return positions.length/3-1;
        }
        function quad(a,b,c,d){indices.push(a,b,c,a,c,d)}
        // Relief in the plane of the deck or across the hanging drum.
        function relief(profile,n=32,vertical=false,offset=0,back=0){
            let prev;
            for(const [r,h,color] of profile){
                const start=positions.length/3;
                for(let i=0;i<n;i++){
                    const a=i*Math.PI*2/n,x=r*Math.cos(a),z=r*Math.sin(a);
                    const shade=.79+.16*Math.cos(2*a+.6)+.1*Math.cos(7*a);
                    if(vertical)v(x,z,h,color,shade);
                    else v(x+offset,h,z+back,color,shade);
                    if(prev===undefined)continue;
                    const j=(i+1)%n;
                    if(r)quad(prev+i,prev+j,start+j,start+i);
                    else indices.push(prev+i,prev+j,start+i);
                }
                prev=start;
            }
        }
        function face(points,color){
            const start=positions.length/3;
            for(const p of points)v(...p,color);
            for(let i=2;i<points.length;i++)indices.push(start,start+i-1,start+i);
        }
        function mesh(name,options){
            const g=new T.BufferGeometry();
            g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
            g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
            g.setIndex(indices);
            g.computeBoundingSphere();
            const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide,...options}));
            m.name=name;
            return m;
        }
        return {v,quad,face,relief,mesh};
    }
    function decking(T,site,depth){
        const {v,quad,face,relief,mesh}=cast(T);
        relief([[1.64,.002,shadow],[1.56,.011,iron],[1.52,.021,brass],
            [1.49,.024,glint],[1.43,.021,wood],[1.36,.014,shadow],[0,.009,shadow]],40);
        function stamp(y,color,points){face(points.map(([x,z])=>[x,y,z]),color)}
        // Taper each timber to the circular rim, with uneven sunlit edges.
        const chord=u=>Math.sqrt(1.36**2-u*u);
        for(let i=-5;i<=5;i++){
            const x=i*.24;
            let last;
            for(const [u,c] of [[x-.116,wood],[x-.087,i%2?brass:oak],[x+.114,i%2?wood:0x552f32]]){
                const a=v(u,.017,-chord(u),c,.6),b=v(u,.017,chord(u),c);
                if(last!==undefined)quad(last,last+1,b,a);
                last=a;
            }
            // A little grain split beside the worn ends of each board.
            for(const s of [-1,1]){
                const u=x+.042*Math.sin(3*i+s),w=s*(chord(u)-.075);
                stamp(.0175,i%2?wood:oak,[[u-.011,w],[u+.016,w-.025*s],
                    [u+.03,w-.13*s],[u+.034,w-(.19+.08*Math.sin(5*i))*s]]);
            }
        }
        relief([[.85,.018,shadow],[.803,.024,brass],[.78,.027,honey],
            [.75,.027,wood],[.69,.028,green],[.64,.03,honey],[.61,.029,shadow],[0,.029,site.ink]]);
        for(let j=0;j<12;j++){
            const a=j*Math.PI/6,s=Math.sin(a),c=Math.cos(a);
            stamp(.027,j%3?brass:glint,[[1.385,0],[1.435,-.044],[1.492,0],[1.435,.044]]
                .map(([u,w])=>[s*u+c*w,c*u-s*w]));
        }
        // Each freight line stamps its cargo in brass on the platform.
        if(depth===1){
            stamp(.033,site.edge,[[0,-.49],[.223,-.063],[.241,.118],[.158,.273],
                [0,.335],[-.158,.273],[-.241,.118],[-.223,-.063]]);
            stamp(.035,0x4c8baa,[[.19,-.062],[.2,.12],[.1,.24],[-.064,.256],[.113,.133]]);
            // The plate's delivery address is carved into the drop.
            stamp(.036,green,[[-.17,.064],[0,-.098],[.17,.064]]);
            stamp(.036,green,[[-.115,.046],[.117,.046],[.117,.16],[-.115,.16]]);
            stamp(.036,green,[[.072,.008],[.11,-.111],[.156,-.092],[.115,.041]]);
            stamp(.039,glint,[[.096,-.065],[.11,-.1],[.151,-.087],[.141,-.054]]);
            stamp(.039,glint,[[-.067,.077],[-.012,.077],[-.012,.132],[-.067,.132]]);
        }else if(depth===2){
            stamp(.032,honey,[[-.02,-.29],[.02,-.29],[.02,.45],[-.02,.45]]);
            for(const s of [-1,1])for(const z of [-.19,.004,.198]){
                stamp(.033,site.edge,[[s*.039,z+.1],[s*.075,z-.032],[s*.264,z-.145],[s*.185,z+.029]]);
            }
            stamp(.034,glint,[[0,-.5],[.065,-.365],[0,-.222],[-.065,-.365]]);
        }else{
            for(const s of [-1,1])for(const t of [-1,1]){
                stamp(.033,s===t?site.edge:0xe7764e,[[s*.025,t*.025],[s*.466,t*.025],
                    [s*.309,t*.309],[s*.025,t*.466]]);
            }
            stamp(.035,shadow,[[.025,.025],[.217,.025],[.16,.135],[.025,.19]]);
        }
        // Twin scrapes left by handcarts, with exposed copper in short
        // patches. Keep the entire deck below the floor guide (46 mm).
        for(const s of [-1,1]){
            const x=s*.86;
            for(const [a,b] of [[1.32,3.88],[4.03,5.16],[5.42,7.08+s*.36],[7.67,8.9+s*.82]]){
                const u=x+Math.sin(a)*.07,w=x+Math.sin(b)*.07;
                stamp(.007,0x212234,[[u-.029,a],[u+.067,a+.07],[w+.034,b],[w-.03,b-.02]]);
                stamp(.01,a<5?brass:wood,[[u-.016,a+.06],[u+.04,a+.14],[w+.022,b-.12]]);
            }
            // Two counterweight lamps, suspended from the rear of the hoist.
            // All fittings stay above a jumping Ranger's head.
            const side=1.21*s;
            relief([[.061,6,wood],[.044,4.56,brass],[.138,4.5,iron],[.144,4.42,honey],
                [.097,4.36,brass],[.061,3.45,wood],[.25,3.28,honey],[.25,3.21,shadow],
                [.157,3.18,site.ink],[.212,2.93,site.edge],[.172,2.68,glint],
                [.198,2.65,brass],[.191,2.59,glint],[.056,2.47,wood],[0,2.41,brass]],9,false,side,-1.22);
            face([[side,4.45,-1.22],[side,4.3,-1.22],[s*.3,3.22,-1.22],[s*.205,3.22,-1.22]],brass);
            face([[side,4.45,-1.22],[s*.205,3.22,-1.22],[s*.205,3.22,-1.14],[side,4.45,-1.14]],wood);
            // Riveted enamel fins around the sheave.
            for(let i=0;i<4;i++){
                const h=3.4-.164*i,a=(.73+.32*Math.sin((i+1)*.61))*s;
                face([[s*.45,h,-1.22],[a,h+.11,-1.22],[a*.91,h-.003,-1.22],
                    [s*.45,h-.16,-1.22]],i%2?site.ink:brass);
                face([[a,h+.11,-1.213],[a*.91,h-.003,-1.213],[a*.842,h-.019,-1.213]],glint);
            }
        }
        return mesh('Brass lift plate and hoist');
    }
    function lamp(T){
        const {face,relief,mesh}=cast(T);
        relief([[.581,-.12,wood],[.607,-.095,honey],[.607,.095,brass],[.581,.12,wood]],32,true);
        for(const s of [-1,1]){
            relief([[.581,s*.12,iron],[.55,s*.15,glint],[.487,s*.147,brass],
                [.467,s*.164,shadow],[.44,s*.169,0xfff6d7],[.22,s*.184,0xffffff],
                [.16,s*.201,wood],[.135,s*.219,brass],[0,s*.24,0xffffff]],32,true);
            // Bent spokes break up the glass into a turning sunburst.
            for(let i=0;i<8;i++){
                const a=i*Math.PI/4;
                face([[.143,-.09],[.456,.07],[.456,.214],[.143,.205]].map(([r,b])=>
                    [r*Math.cos(a+b),r*Math.sin(a+b),s*.215]),iron);
            }
        }
        return mesh('Lift signal');
    }
    // Soft light falls off in two rings from each source. The narrow
    // shafts and reflection share one additive draw, with no light passes.
    function spill(T,site){
        const {v,quad,mesh}=cast(T);
        function pool(cx,y,z,w,h,color,flat=false){
            const center=v(cx,y,z,color);
            for(let i=0;i<=16;i++){
                const t=i*Math.PI/8,u=Math.cos(t)*w,k=Math.sin(t)*h;
                const a=v(cx+u*.55,y+(flat?0:k*.55),z+(flat?k*.55:0),color,.081);
                const b=v(cx+u,y+(flat?0:k),z+(flat?k:0),0);
                if(i)quad(a-2,b-2,b,a);
                if(i&&i%2===0)quad(center,a-4,a-2,a);
            }
        }
        pool(0,.012,0,3.96,3.54,0xffb65e,true);
        pool(0,3.04,-1.02,1.31,1.25,0xf3a243);
        for(const s of [-1,1]){
            pool(s*1.21,2.94,-.98,.54,.72,site.edge);
            const base=s*1.21;
            let last;
            for(const [off,c] of [[-.86,0],[-.54,0x4d3021],[-.13,0xf59c61],[.22,0x4d3021],[.53,0]]){
                const a=v(base+off*.09,2.87,-1.055,c,.7);
                const b=v(base+off*.64,1.51,-.59,c,.13);
                const d=v(base+off,.034,0,0);
                if(last!==undefined){
                    quad(last,last+1,b,a);
                    quad(last+1,last+2,d,b);
                }
                last=a;
            }
        }
        return mesh('Lift lamplight',{transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
    }
    function danger(run,p){
        if(run.hitGraceUntil>run.time||run.fire||run.tonguePull)return 'Wait for danger to pass';
        if(run.arrows.length||run.actionWait>0||run.cooldown>0||run.drawYaw!=null)return 'Finish your attack';
        for(const e of run.enemies){
            if(e.health<=0)continue;
            if(e.alert>0||e.search||e.tell||e.signal||e.dash||e.beat||e.chargePhase&&e.chargePhase!=='idle'||
                e.echoClock>0||e.markClock>0||e.bellClock>0)return 'Break pursuit first';
            if((e.x-p.x)**2+(e.z-p.z)**2<=e.notice**2&&run.clearLine(p,e))return 'Clear the lift first';
        }
        return '';
    }
    function build(T,world,run,reducedMotion=false){
        const {depth,maze}=run,site=sites[depth];
        if(!site||!maze.concept||maze.warehouse||maze.layoutId!==site.id)return null;
        const [u,w]=site.at,[cx,cz]=site.toward;
        const x=u*CELL,z=w*CELL,angle=Math.atan2(cx-u,cz-w);
        const view={x:x+2.86*Math.sin(angle),z:z+2.86*Math.cos(angle),angle,pitch:-.295};
        const rig=new T.Group(),signal=lamp(T),glow=spill(T,site);
        rig.name=site.name;
        rig.position.set(x,0,z);
        rig.rotation.y=angle;
        signal.position.set(0,3.04,-1.22);
        rig.add(decking(T,site,depth),signal,glow);
        world.add(rig);
        const light=signal.material.color;
        let started=-Infinity;
        function turn(t){
            const f=1-(1-t)**3;
            signal.rotation.z=f*Math.PI*.625;
            light.setRGB(1-.65*f,.63+.37*f,.28+.48*f);
            glow.material.color.setRGB(1-.63*f,.83+.17*f,.62+.38*f);
        }
        turn(maze.liftPlate?1:0);
        function update(p){
            const distance=(x-p.x)**2+(z-p.z)**2;
            rig.visible=distance<42**2;
            glow.visible=distance>2&&distance<28**2;
            if(glow.visible){
                const fade=Math.min(1,(distance-2)*.2,(28**2-distance)*.004);
                glow.material.opacity=fade*(.33+(reducedMotion?0:.031*Math.sin(run.time*2.9)));
            }
            if(started===-Infinity)return;
            const t=Math.min(1,(run.time-started)/.75);
            turn(t);
            if(t===1)started=-Infinity;
        }
        // These fixed sites have open floor across the entire interaction
        // radius. No per-frame ray test or extra pathfinding is needed.
        const near=p=>run.health>0&&(x-p.x)**2+(z-p.z)**2<reach**2;
        function prompt(p){
            if(!near(p))return '';
            const why=danger(run,p);
            if(why)return 'Lift · '+why;
            return maze.liftPlate?'F · Ride to arrival stairs':'F · Read the lift plate';
        }
        function use(p){
            if(!near(p))return null;
            const why=danger(run,p);
            if(why)return {ride:false,text:why+' to use the lift.'};
            if(!maze.liftPlate){
                maze.liftPlate=inscription(run);
                if(reducedMotion)turn(1);
                else started=run.time;
                return {ride:false,text:maze.liftPlate};
            }
            return {ride:true,text:'The '+site.name.toLowerCase()+' stops at the arrival stairs.'};
        }
        const journal=()=>maze.liftPlate?site.name+' · '+maze.liftPlate:'';
        return {view,update,prompt,use,journal};
    }
    return {build};
});
