// The four field bows share the same rest, string length and arrow. Each
// limb has its own outline and inlay, including the part visible at rest.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.BowCraft=factory();
})(globalThis,function(){
    'use strict';
    // profile rows give height from grip, setback of the stave and width.
    // A centreline through (0, -.13) and (.62, .12) holds the rest and nocks.
    const forms={
        balanced:{
            ink:[0x271722,0x693827,0xb36238,0xe8a35e,0x6b342a,0xd6873b,0xffdb8b,0x147475,0x84f2c2],
            profile:[[0,-.13,.027],[.14,-.122,.029],[.28,-.089,.027],[.4,-.022,.021],
                [.5,.063,.018],[.57,.108,.015],[.62,.12,.012],[.665,.102,.003]]
        },
        quick:{
            ink:[0x13192b,0x163243,0x17656d,0x49cca1,0x683b2b,0xef9853,0xffe697,0x017d9c,0x8af7f0],
            profile:[[0,-.13,.024],[.14,-.119,.024],[.28,-.058,.022],[.37,.023,.018],
                [.48,.105,.015],[.56,.132,.011],[.62,.12,.012],[.675,.047,.002]]
        },
        heavy:{
            ink:[0x171726,0x431e32,0x952b35,0xf0683b,0x512329,0xc4773a,0xffc367,0xcd411d,0xffd14c],
            profile:[[0,-.13,.031],[.13,-.13,.034],[.27,-.119,.036],[.37,-.083,.034],
                [.52,.042,.025],[.57,.087,.023],[.62,.12,.018],[.698,.144,.002]]
        },
        piercing:{
            ink:[0x19152c,0x242049,0x443878,0xad85da,0x34324f,0x8986ad,0xffeddb,0x7845c8,0xffa4fd],
            profile:[[0,-.13,.024],[.16,-.122,.025],[.28,-.077,.019],[.43,-.034,.015],
                [.52,.04,.023],[.58,.102,.016],[.62,.12,.013],[.711,.125,.001]]
        }
    };
    // A single, local-space pigment map. The left panel follows the stave
    // as it bends. The right panel wraps the glove and bracer. Keep the
    // linear values in the same space as the four vertex-colour palettes.
    const finish=new WeakMap();
    function pigment(T){
        if(finish.has(T))return finish.get(T);
        const w=256,h=512,pixels=new Uint8Array(w*h*4);
        let seed=342155;
        const fleck=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
        const line=(d,n)=>Math.max(0,1-Math.abs(d)/n);
        const ink=(i,c,s)=>{
            pixels[i]=Math.min(255,Math.max(0,Math.round(255*(c+s))));
            pixels[i+1]=Math.min(255,Math.max(0,Math.round(255*c)));
            pixels[i+2]=Math.min(255,Math.max(0,Math.round(255*(c-s))));
            pixels[i+3]=255;
        };
        // A knot and a pair of long split fibres pull the surrounding
        // grain aside. Use a broken edge on the ochre beside each cut.
        for(let y=0;y<h;y++){
            const knot=(y-195)/44,taper=Math.max(0,1-knot*knot);
            const vein=2.7*Math.sin(y*.052)+3.9*Math.sin(y*.023)+.9*Math.sin(y*.097);
            const warp=Math.sin(y*.043),skew=Math.cos(y*.017);
            for(let x=0;x<w/2;x++){
                const i=(y*w+x)*4;
                const local=(x-38-3*warp)*.083;
                const offset=9*local*taper/(.4+local*local);
                const grain=x+vein+.07*(x-64)*warp-offset+.6*fleck();
                const broad=Math.sin(grain*.25+1.4*skew);
                const thin=Math.sin(grain*1.18+warp);
                const cut=Math.sin(.53*grain+2*broad+2*skew);
                const split=Math.max(0,cut-.34)*Math.max(0,thin+.52);
                const dust=(fleck()-.5)*.14;
                let wood=.71+.094*broad+.07*thin-.36*split+dust;
                wood+=.23*line(cut-.88,.15)*(.45+fleck());
                wood-=.29*line(local*local+knot*knot*1.45-.52,.23)*(.4+fleck());
                if(y<66)wood=.72+dust*2+.07*Math.sin(x*.18+y*.87);
                if(y>272&&y<335){
                    const ridge=Math.abs(Math.sin((x-2)*Math.PI/22));
                    const d=Math.abs(y-303)-ridge*13;
                    wood-=.34*line(d,1.9);
                    wood+=.28*line(d-2,1.5);
                }
                ink(i,wood,.028*broad+.08*split);
                // Hand-stitched leather, with worn diagonal tooling and
                // glints on one side of the raised edge near each seam.
                const u=(x-64)/64,crease=Math.sin(y*.13+x*.09+warp);
                let hide=.71+dust*2.7+.048*crease+.085*Math.sin(x*.4+3*skew);
                const seam=Math.abs(u)-.62+.07*skew;
                hide-=.24*line(seam,.055);
                if((y+39)%14<8){
                    hide+=.50*line(seam-.058,.033);
                    hide-=.18*line(seam+.051,.032);
                }
                if(y>148&&y<275){
                    const piping=(y-156-32*Math.abs(u)+80)%42;
                    hide-=.26*line(piping-15,2.8);
                    hide+=.24*line(piping-18,2);
                }
                ink(i+512,hide,.03*crease);
            }
        }
        const map=new T.DataTexture(pixels,w,h,T.RGBAFormat);
        map.name='Split yew and tooled hide';
        map.generateMipmaps=true;
        map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
        map.needsUpdate=true;
        finish.set(T,map);
        return map;
    }
    const grip={x:-.049,y:-.055,z:-.13};
    const offset=y=>grip.x*Math.max(0,Math.min(1,(.17-y)/.085));
    function stave(T,style){
        const {ink,profile}=forms[style],paint=ink.map(hex=>new T.Color(hex).convertSRGBToLinear());
        const positions=[],colors=[],uv=[],indices=[],shorten=[],bend=[];
        function point(x,y,z,key,gain=1,u=0){
            const c=paint[key],i=positions.length/3;
            uv.push(.25+.224*u,.015+Math.abs(y)*1.32);
            const light=gain*(key===7||key===8?1.9:1.48);
            positions.push(x+offset(Math.abs(y)),y,z);
            colors.push(c.r*light,c.g*light,c.b*light);
            // Rigid handle. Tip and string share their two exact displacements.
            const strength=Math.min(1,Math.max(0,(Math.abs(y)-.08)/.54))**1.8;
            shorten.push(0,-Math.sign(y)*strength,0);bend.push(0,0,strength);
            return i;
        }
        function cross(y){
            let j=1;
            while(j<profile.length-1&&profile[j][0]<y)j++;
            const a=profile[j-1],b=profile[j],t=(y-a[0])/(b[0]-a[0]);
            // Smooth the grain at each limb change. Keep the grip, nock
            // and the two extreme tips fixed at the measured profile.
            const left=profile[Math.max(0,j-2)],right=profile[Math.min(j+1,profile.length-1)];
            const m=(b[0]-a[0])*(b[1]-left[1])/(b[0]-left[0]);
            const n=(b[0]-a[0])*(right[1]-a[1])/(right[0]-a[0]);
            const z=a[1]+t*t*(3-2*t)*(b[1]-a[1])+t*(1-t)*((1-t)*m-t*n);
            return [z,a[2]+t*(b[2]-a[2])];
        }
        const sides=12;
        for(const sign of [-1,1]){
            // Long streaks of split grain taper under the ferrules.
            let last;
            function ring(y,width,k,handle=false){
                const [z,w]=cross(y),r=handle?.033:width*w;
                const start=positions.length/3;
                for(let side=0;side<sides;side++){
                    const a=sign*side*2*Math.PI/sides;
                    const grain=[1,.68,1.2,.72,1,.82,.66,.8,.64,1.22,.79,1][side];
                    const color=k??([1,2,3,2,2,1,0,1,2,2,3,1][side]);
                    const slant=handle&&y>0?Math.sin(a)*.004:0;
                    point(r*Math.cos(a),sign*(y+slant),z+Math.sin(a)*r*(handle?1:.62),
                        color,(k==null?grain:1)*(.86+.14*Math.sin(3*a+32*y)),Math.cos(a));
                }
                if(last!=null)for(let i=0;i<sides;i++){
                    const next=(i+1)%sides;
                    indices.push(last+i,start+i,start+next,last+i,start+next,last+next);
                }
                last=start;
            }
            // A leather binding, brass edge and setting of coloured enamel.
            for(let i=0;i<6;i++){
                ring(i*.014,1,0,true);
                ring(i*.014+.004,1,1,true);
                ring(i*.014+.013,1,4,true);
            }
            ring(.088,1.24,0);ring(.092,1.28,6);ring(.102,1.29,5);ring(.108,1.04,4);
            const trim=[
                [.14,1.1,1],[.145,1.22,6],[.152,1.19,5],
                [.19,1.04,null],[.25,1,null],[.28,1,null],[.32,1,null],[.35,1,null],[.37,1,null],
                [.398,1.04,4],[.403,1.21,5],[.407,1.24,6],[.416,1.2,5],
                [.425,1.14,0],[.46,1.15,7],[.47,1.16,0],
                [.478,1.19,5],[.481,1.17,6],[.49,1.06,4],
                [.52,1,null],[.54,1,null],[.56,1,null],[.573,1.06,0],[.577,1.26,6],
                [.587,1.28,5],[.594,1.17,4],[.602,1.08,0],
                [.615,1.02,1],[.62,1.04,0],[.626,1.16,5],[.633,1.04,6],
                [profile.at(-1)[0],0,4]
            ];
            for(const row of trim)ring(...row);
            // Ridged planes run along the face of the stave. Their raised
            // spines catch the lamp as the Ranger raises the bow.
            function leaf(rows,edge,spine){
                let prev;
                for(const [y,x,w,lift=0] of rows){
                    const [z,r]=cross(y);
                    const c=z+r*.58+lift,x0=x+r*.46;
                    const a=point(x0-w,sign*y,c+w*.3,edge,.72,-.66);
                    const b=point(x0+.002,sign*y,c+.003+w*.23,spine,1.32);
                    const d=point(x0+w,sign*y,c-w*.3,edge,1.15,.66);
                    if(prev){
                        const [l,m,n]=prev;
                        indices.push(l,a,m,a,b,m,m,b,n,b,d,n);
                    }
                    prev=[a,b,d];
                }
            }
            leaf([[.15,0,0],[.205,0,.011],[.25,0,.005],[.28,0,.004],[.32,0,.003],[.37,0,0]],5,6);
            leaf([[.166,0,0,.006],[.205,0,.006,.008],[.238,0,0,.005]],7,8);
            // The visible crest is unique even before the bow is raised.
            leaf([[.391,0,0,.002],[.438,0,.017,.009],[.494,0,0,.002]],4,6);
            leaf([[.411,0,0,.008],[.439,0,.010,.019],[.47,0,0,.009]],7,8);
            if(style==='balanced'){
                for(const s of [-1,1])leaf([[.472,s*.006,0],[.497,s*.015,.005],[.544,s*.013,0]],5,6);
                leaf([[.543,0,0],[.571,0,.006],[.58,0,0,.002]],7,8);
            }else if(style==='quick'){
                // Overlapping swept vanes, modelled on a kingfisher wing.
                for(const y of [.394,.438,.476]){
                    leaf([[y,-.007,0],[y+.034,-.028,.014,-.009],[y+.109,-.062,0,-.025]],1,3);
                    leaf([[y+.025,-.026,0],[y+.054,-.038,.003,-.005],[y+.108,-.062,0,-.021]],7,8);
                }
            }else if(style==='heavy'){
                for(const s of [-1,1]){
                    leaf([[.375,0,0],[.421,s*.034,.01,-.005],[.465,s*.033,.008],[.512,s*.015,0]],5,6);
                    leaf([[.455,s*.023,0],[.513,s*.039,.014,-.012],[.582,s*.056,.008,-.03],[.635,s*.052,0,-.045]],0,2);
                    leaf([[.49,s*.031,0],[.518,s*.041,.008],[.54,s*.045,0]],5,6);
                }
            }else{
                for(const s of [-1,1])leaf([[.458,s*.006,0],[.52,s*.037,.007,-.009],
                    [.558,s*.032,.005,-.009],[.607,s*.008,0]],4,6);
                leaf([[.482,0,0],[.525,0,.015,.004],[.573,0,0]],7,8);
            }
        }
        // The top edge of a brass shelf meets the underside of the
        // shaft. Its far lip is the rest at (0, 0, -.13).
        const shelf=positions.length/3;
        for(const [x,y] of [[-.033,-.046],[.009,-.021],[.012,-.007],[-.034,-.007]]){
            point(x-grip.x,y,-.151,5,1,x/.05);
            point(x-grip.x,y,-.107,6,.82,x/.05);
        }
        for(let i=0;i<8;i+=2){
            const a=shelf+i,b=shelf+(i+2)%8;
            indices.push(a,b,a+1,a+1,b,b+1);
        }
        for(let i=0;i<2;i++){
            const n=shelf+i;
            indices.push(n,n+2,n+4,n,n+4,n+6);
        }
        const g=new T.BufferGeometry();
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        g.setIndex(indices);g.computeVertexNormals();
        g.morphTargetsRelative=true;
        g.morphAttributes.position=[shorten,bend].map(values=>new T.Float32BufferAttribute(values,3));
        // Morph weights are distances in metres. All poses fit this sphere.
        g.boundingSphere=new T.Sphere(new T.Vector3(),.76);
        return g;
    }
    // One sleeve and one cupped glove per hand. The sleeve is solved along
    // the elbow-to-wrist axis by the existing first-person armature.
    function glove(T,bowHand){
        const ink=[0x1b1924,0x362234,0x5c3534,0xa05e40,0x261b28,0x8c4938,0xeab777,
            0x16354a,0x376571,0x8bb8a4].map(hex=>new T.Color(hex).convertSRGBToLinear());
        const mat=new T.MeshStandardMaterial({vertexColors:true,map:pigment(T),roughness:.84,metalness:.055,side:T.DoubleSide});
        const p=[],c=[],uv=[],idx=[];
        function vertex(x,y,z,key,gain){
            gain*=1.42;
            const a=ink[key];c.push(a.r*gain,a.g*gain,a.b*gain);
            p.push(x,y,z);return p.length/3-1;
        }
        function skin(name){
            const g=new T.BufferGeometry();
            g.setAttribute('position',new T.Float32BufferAttribute(p,3));
            g.setAttribute('color',new T.Float32BufferAttribute(c,3));
            g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
            g.setIndex(idx.slice());g.computeVertexNormals();
            const part=new T.Mesh(g,mat);part.name=name;
            p.length=0;c.length=0;uv.length=0;idx.length=0;
            return part;
        }
        function strip(n,rings,section,bracer=false){
            let prev,k=0;
            for(const row of rings){
                const start=p.length/3;
                const v=bracer ? (row[0]+.53)*.93+.02 : .61+k/(rings.length-1)*.32;
                for(let i=0;i<n;i++){
                    const a=2*Math.PI*i/n;
                    uv.push(.75+.225*Math.cos(a),v);
                    section(row,a,i);
                }
                k++;
                if(prev!=null)for(let i=0;i<n;i++){
                    const j=(i+1)%n;idx.push(prev+i,start+i,start+j,prev+i,start+j,prev+j);
                }
                prev=start;
            }
        }
        strip(12,[
            [-.53,0,0],[-.53,.053,0],[-.46,.065,8],[-.36,.066,7],[-.31,.063,1],
            [-.29,.066,6],[-.27,.066,5],[-.24,.062,1],[-.17,.06,3],
            [.04,.056,2],[.07,.057,4],[.087,.059,6],[.11,.058,5],
            [.12,.057,4],[.16,.055,2],[.22,.055,3],[.27,.055,4],
            [.28,.056,6],[.30,.057,5],[.32,.052,4],[.35,.049,1],
            [.39,.046,2],[.43,.047,1],[.46,.044,2],[.49,.039,0],[.49,0,0]
        ],([y,r,key],a,i)=>{
            const band=y>.04&&y<.17?.028*Math.cos(a):0;
            const stud=i%3===0&&y===.11;
            vertex(r*Math.cos(a),y+band,r*Math.sin(a),stud?6:key,.83+.18*Math.sin(i*5.85+y*53));
        },true);
        const sleeve=skin('Ranger bracer');sleeve.geometry.parameters={height:1};
        const side=bowHand?1:-1;
        // Palm, thumb crossing the top of the grip and four tapered fingers.
        strip(10,[[-.058,.018,0],[-.047,.038,1],[-.03,.045,2],[.017,.045,2],[.045,.037,3],[.051,.018,1]],
            ([y,r,key],a,i)=>vertex(-side*.014+r*Math.cos(a),y,.009+r*Math.sin(a),key,.82+.14*Math.sin(i*4)));
        for(let k=0;k<4;k++){
            const y=.027-k*.022,s=1-k*.043;
            strip(7,[[-.026,.054,.006,1],[-.003,.049,.012,2],[.024,.041,.012,3],
                [.037,.025,.011,2],[.037,.009,.011,1],[.029,-.011,.006,0]],([x,z,r,key],a,i)=>
                vertex(side*(x*s+r*Math.sin(a)*.54),y+.011*s*Math.cos(a)-x*.13,z+r*Math.sin(a),key,i<2?1.08:.77));
        }
        strip(8,[[-.041,.01,.004,1],[-.039,.027,.019,2],[-.019,.043,.021,3],
            [.008,.036,.017,2],[.025,.032,.009,1]],([x,y,r,key],a)=>
            vertex(x*side,y+r*.84*Math.cos(a),.041+r*Math.sin(a),key,.97+.11*Math.cos(a)));
        const hand=skin('Ranger glove');
        return {sleeve,hand};
    }
    // The nocked arrow has thread bindings, a ridged broadhead and three
    // flights. Keep the same silhouette on loosing, in one much simpler mesh.
    // Local +Y runs from nock to tip. In flight the origin is at mid-shaft.
    function broadhead(T,held=false,forked=false){
        const palette=(forked?[0x125f65,0x36dbab,0x87ffe2,0x238b94,0xbbffef,0xeafff2]:
            [0x432730,0xb66b3b,0xe9b665,0x24606e,0x8bebcf,0xffedbd])
            .map(hex=>new T.Color(hex).convertSRGBToLinear());
        const p=[],c=[],idx=[],base=held?0:.31;
        function point(x,y,z,key,gain=1){
            const a=palette[key];
            p.push(x,y-base,z);c.push(a.r*gain,a.g*gain,a.b*gain);
            return p.length/3-1;
        }
        const profile=held?[
            [0,.009,5],[.015,.009,0],[.024,.008,4],[.117,.007,1],[.128,.008,0],
            [.132,.008,5],[.138,.008,3],[.141,.008,5],[.146,.007,1],
            [.527,.007,2],[.54,.008,0],[.544,.009,5],[.556,.009,3],[.559,.009,4],
            [.572,.009,3],[.577,.009,5],[.582,.008,0],[.62,.008,1],[.626,.011,2],[.642,.01,0]
        ]:[[0,.012,4],[.15,.012,1],[.56,.012,2],[.62,.013,0]];
        const sides=held?7:5;
        let prev;
        for(const [y,r,key] of profile){
            const a=p.length/3;
            for(let i=0;i<sides;i++){
                const t=2*Math.PI*i/sides;
                point(r*Math.cos(t),y,r*Math.sin(t),key,.84+.24*Math.cos(t+.8));
            }
            if(prev!=null)for(let i=0;i<sides;i++){
                const k=(i+1)%sides;
                idx.push(prev+i,a+i,a+k,prev+i,a+k,prev+k);
            }
            prev=a;
        }
        for(let i=0;i<3;i++){
            const t=i*2*Math.PI/3+.22,u=Math.cos(t),v=Math.sin(t);
            const a=point(0,.03,0,3),b=point(.029*u,.018,.029*v,5),
                d=point(.022*u,.086,.022*v,4),e=point(0,.125,0,3);
            idx.push(a,b,d,a,d,e);
        }
        const radius=held?.033:.041,cap=held?.72:.735;
        for(const s of [-1,1])for(const side of [-1,1]){
            const n=point(0,.623,side*.009,3),k=point(0,.668,side*.014,5);
            const wing=point(s*radius,.605,0,4),tip=point(0,cap,0,5);
            idx.push(n,wing,k,wing,tip,k);
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));
        g.setAttribute('color',new T.Float32BufferAttribute(c,3));
        g.setIndex(idx);
        const opts={vertexColors:true,side:T.DoubleSide};
        if(held)g.computeVertexNormals();
        const m=held?new T.MeshStandardMaterial({...opts,roughness:.62,metalness:.13}):
            new T.MeshBasicMaterial({...opts,color:forked?0xbcfff2:0xffffff});
        const mesh=new T.Mesh(g,m);
        mesh.name=forked?'Green flight':'Brass broadhead';
        return mesh;
    }
    function build(T){
        const bow=new T.Group(),cache=new Map();
        const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
            emissive:new T.Color(.006,.003,.007),map:pigment(T),roughness:.63,metalness:.12,morphTargets:true});
        let body,style,previous=-1;
        const line=new T.BufferGeometry().setFromPoints([new T.Vector3(0,-.62,.12),
            new T.Vector3(0,0,.12),new T.Vector3(0,.62,.12)]);
        line.boundingSphere=new T.Sphere(new T.Vector3(),.72);
        const string=new T.Line(line,new T.LineBasicMaterial({color:0xdec293}));
        string.name='Flax string';bow.add(string);
        const arrow=broadhead(T,true);
        arrow.rotation.x=-Math.PI/2;
        bow.add(arrow);arrow.visible=false;
        function pose(id,draw){
            if(!Object.hasOwn(forms,id))id='balanced';
            if(id===style&&draw===previous)return;
            if(id!==style){
                if(!cache.has(id))cache.set(id,stave(T,id));
                if(!body){
                    body=new T.Mesh(cache.get(id),material);
                    body.frustumCulled=false;bow.add(body);
                }else body.geometry=cache.get(id);
                style=id;body.name='Stave '+id;
            }
            // Moving nocks pull the recurved limbs together. A string half
            // stays 62 cm long across the full draw and follow-through.
            const pull=.24*draw,bend=.062*draw*draw;
            const h=Math.sqrt(.62**2-(pull-bend)**2);
            body.morphTargetInfluences[0]=.62-h;
            body.morphTargetInfluences[1]=bend;
            if(draw!==previous){
                const p=line.attributes.position;
                p.setXYZ(0,0,-h,.12+bend);
                p.setXYZ(1,0,0,.12+pull);
                p.setXYZ(2,0,h,.12+bend);p.needsUpdate=true;
                arrow.position.set(0,0,.12+pull);
            }
            previous=draw;
        }
        pose('balanced',0);
        return {bow,string,arrow,grip,pose};
    }
    return {build,glove,broadhead};
});
