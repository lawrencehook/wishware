/* Bellwick's small neighbors. Geometry is baked once per moving part.
   Local positive Z points toward the animal's nose. */
(function (root) {
    'use strict';
    const cream = 0xffefd1, ink = 0x211727, pink = 0xff9c98, gold = 0xffc447, brass = 0xcd642d;
    const spots = [
        ['bird', 'Pip', 19.33, .864, 21.20, .72, 'Whistle to Pip', 'Pip sings two notes back.', 'Pip adds a third note.'],
        ['cat', 'Crumb', 25.6, .035, 25.4, -.98, 'Pet Crumb', 'Crumb leans into your hand.', 'A purr like a tiny forge.'],
        ['fox', 'Ember', 50, .035, 24, -1.55, 'Bow to Ember', 'Ember bows even lower.', 'Ember sweeps the grass with her tail.'],
        ['hare', 'Clover', 25, .035, 48, 2.83, 'Tap for Clover', 'Clover answers with two hops.', 'Two hops, just like before.']
    ];

    // Spend the detail on silhouettes and eyes. Tiny, tapered marks are
    // eight triangles each, baked into the part they follow.
    function globe(T,sides,rows){
        // No UVs on these pieces. Share the poles and the closing edge.
        const points=[0,1,0],index=[],bottom=1+sides*(rows-1);
        for(let j=1;j<=rows;j++){
            const angle=Math.PI*j/rows,r=Math.sin(angle),y=Math.cos(angle);
            for(let i=0;i<sides;i++){
                const next=(i+1)%sides,meridian=2*Math.PI*i/sides;
                if(j<rows)points.push(r*Math.sin(meridian),y,r*Math.cos(meridian));
                const lo=1+sides*(j-1),hi=lo-sides;
                if(j<rows)index.push(j===1?0:hi+i,lo+i,lo+next);
                if(j>1)index.push(hi+i,j===rows?bottom:lo+next,hi+next);
            }
        }
        points.push(0,-1,0);
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(points,3));
        g.setAttribute('normal',g.attributes.position);
        g.setIndex(index);
        return g;
    }
    function painter(T){
        const material=new T.MeshLambertMaterial({vertexColors:true,transparent:true});
        const leaf=new T.BufferGeometry();
        leaf.setAttribute('position',new T.Float32BufferAttribute([
            1,0,0, -1,0,0, 0,1,0, 0,-1,0, 0,0,1, 0,0,-1
        ],3));
        leaf.setAttribute('normal',leaf.attributes.position);
        leaf.setIndex([4,0,2, 4,2,1, 4,1,3, 4,3,0, 5,2,0, 5,1,2, 5,3,1, 5,0,3]);
        // Leave a tiny flat tip on ears and bills to avoid collapsed faces.
        const shapes={leaf,round:globe(T,7,4),face:globe(T,10,6),
            soft:globe(T,6,3),point:new T.CylinderGeometry(.04,1,2,5)};
        const tint=new T.Color(),p=new T.Vector3(),n=new T.Vector3(),turn=new T.Euler();
        let coords=[],normals=[],colors=[],indices=[];
        function dab(color,x,y,z,w,h,d,roll=0,pitch=0,shape='round',yaw=0){
            const geo=shapes[shape],base=coords.length/3;
            tint.setHex(color).convertSRGBToLinear();
            if(color===0xfff9e6)tint.multiplyScalar(1.6);
            turn.set(pitch,yaw,roll,'YXZ');
            for(let i=0;i<geo.attributes.position.count;i++){
                p.fromBufferAttribute(geo.attributes.position,i);
                n.fromBufferAttribute(geo.attributes.normal,i);
                const warmth=.96+.16*p.y;
                p.set(p.x*w,p.y*h,p.z*d).applyEuler(turn);
                n.set(n.x/w,n.y/h,n.z/d).normalize().applyEuler(turn);
                coords.push(x+p.x,y+p.y,z+p.z);
                normals.push(n.x,n.y,n.z);
                colors.push(tint.r*warmth,tint.g*(.96+.11*n.y),tint.b*(1-.065*n.y),1);
            }
            for(const i of geo.index.array)indices.push(base+i);
        }
        function eye(iris,s,z,w,h,tilt){
            const x=s*.111,y=.047,yaw=s*.42;
            const segments=12,first=coords.length/3;
            turn.set(0,yaw,0);
            function ring(radius,lift,color){
                tint.setHex(color).convertSRGBToLinear();
                for(let i=0;i<segments;i++){
                    const angle=2*Math.PI*i/segments,u=radius*Math.cos(angle),v=radius*Math.sin(angle);
                    p.set(w*u,h*v+tilt*s*u,lift).applyEuler(turn);
                    n.set(.58*u,.46*v,1).normalize().applyEuler(turn);
                    coords.push(x+p.x,y+p.y,z+p.z);
                    normals.push(n.x,n.y,n.z);
                    const light=1-.41*v;
                    colors.push(tint.r*light,tint.g*light,tint.b*light,1);
                }
            }
            ring(1.06,-.023,ink);
            ring(.975,.006,ink);
            ring(.78,.017,iris);
            ring(.59,.022,0x130e20);
            const centre=coords.length/3;
            p.set(0,0,.027).applyEuler(turn);
            coords.push(x+p.x,y,z+p.z);normals.push(0,0,1);colors.push(.004,.004,.018,1);
            for(let i=0;i<segments;i++){
                const j=(i+1)%segments;
                for(let k=first;k<centre-segments;k+=segments){
                    indices.push(k+i,k+j,k+i+segments,k+j,k+j+segments,k+i+segments);
                }
                indices.push(centre-segments+i,centre-segments+j,centre);
            }
            dab(0xfff9e6,x+s*.009-.012,y+.018,z+.024,.015,.016,.012,0,0,'leaf');
            dab(cream,x+s*.009+.009,y-.012,z+.025,.007,.008,.008,0,0,'leaf');
        }
        // A continuous swept curve keeps the tabby rings and fox brush
        // on their own fur as the tails turn in profile.
        function tail(path){
            const first=coords.length/3,sides=8;
            for(let j=0;j<path.length;j++){
                const [x,y,radius,color]=path[j],a=path[j-1]||path[j],b=path[j+1]||path[j];
                const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
                const prev=first+(j-1)*sides,cur=prev+sides;
                tint.setHex(color).convertSRGBToLinear();
                for(let i=0;i<sides;i++){
                    const angle=i*2*Math.PI/sides,next=(i+1)%sides;
                    const c=Math.cos(angle),s=Math.sin(angle),nx=dy*c/length,ny=-dx*c/length;
                    coords.push(x+radius*nx,y+radius*ny,radius*s);
                    normals.push(nx,ny,s);
                    colors.push(tint.r*(1+ny*.26),tint.g*(1+ny*.16),tint.b,1);
                    if(j>0&&j<path.length-1)indices.push(prev+i,cur+i,cur+next);
                    if(j>1)indices.push(prev+i,cur+next,prev+next);
                }
            }
        }
        // Ada's blanket stays below the collar and in front of the tail.
        // Tuck the top and hem into the body and close both side folds.
        function quilt(){
            const start=coords.length/3,slots=[];
            const edge=[[0,.249,.316],[.081,.255,.3],[.156,.281,.259],[.215,.311,.208],
                [.252,.341,.133],[.266,.353,.024],[.264,.342,-.11]];
            const hem=[[0,.158,.292],[.084,.136,.277],[.16,.134,.256],[.219,.123,.174],
                [.271,.129,.081],[.292,.098,-.032],[.294,.126,-.119]];
            const normal=new T.Triangle();
            function face(side,slot,a,b,c){
                normal.a.set(side*a[0],a[1],a[2]);
                normal.b.fromArray(side>0?b:c);normal.b.x*=side;
                normal.c.fromArray(side>0?c:b);normal.c.x*=side;
                normal.getNormal(n);
                for(const v of [normal.a,normal.b,normal.c]){
                    indices.push(coords.length/3);coords.push(v.x,v.y,v.z);
                    normals.push(n.x,n.y,n.z);colors.push(1,1,1,1);slots.push(slot);
                }
            }
            let previous;
            for(let i=0;i<edge.length;i++){
                const a=edge[i],b=hem[i];
                const row=[[a[0]*.7,Math.min(.273,a[1]+.017),a[2]*.68]];
                for(const amount of [0,.13,.67,.83,1])row.push(a.map((x,j)=>x+(b[j]-x)*amount));
                row.push([b[0]*.75,b[1]+.052,b[2]*.7]);
                if(i>0)for(const side of [-1,1])for(let j=0;j<row.length-1;j++){
                    const slot=j===2?1+(i%2):j===3?3:0;
                    face(side,slot,previous[j],previous[j+1],row[j+1]);
                    face(side,j===2?1:slot,previous[j],row[j+1],row[j]);
                    if(i===edge.length-1)face(side,0,row[j],row[j+1],[.174,.244,-.115]);
                }
                previous=row;
            }
            // The stitched apple from the awning.
            for(const side of [-1,1])dab(0xd84136,.011*side,.206,.309,.018,.027,.011,-.25*side,0,'leaf');
            dab(0x66cba7,.008,.233,.314,.016,.008,.009,.4,0,'leaf');
            return {start,slots};
        }
        // The contact patch shares the moving body's draw. Leave the
        // cached sunlight alone when a friend turns or jumps.
        function footprint(y){
            coords.push(0,y,.015);normals.push(0,1,0);colors.push(.014,.007,.021,.64);
            for(let i=0;i<12;i++){
                const a=i*Math.PI/6;
                coords.push(.42*Math.sin(a),y,.015+.452*Math.cos(a));
                normals.push(0,1,0);colors.push(.014,.007,.021,0);
                indices.push(0,i+1,(i+1)%12+1);
            }
        }
        function finish(parent,x=0,y=0,z=0){
            const g=new T.BufferGeometry();
            g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
            g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
            g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
            g.setIndex(indices);
            const mesh=new T.Mesh(g,material);
            mesh.position.set(x,y,z);
            parent.add(mesh);
            coords=[];normals=[];colors=[];indices=[];
            return mesh;
        }
        return {dab,eye,tail,footprint,quilt,finish,mark:()=>indices.length};
    }

    function sculpt(T,world,art,spot,hasQuilt){
        const [kind,name,x,y,z,yaw,action,first,again]=spot;
        const group=new T.Group(),{dab,finish}=art;
        const bird=kind==='bird',fox=kind==='fox',hare=kind==='hare',cat=kind==='cat';
        const coat=bird?0x247fb9:fox?0xc84429:hare?0xc4a28e:0xe7892c;
        const trim=bird?0x153965:fox?0x572035:hare?0x765468:0x9f3b21;
        const iris=bird?0x56c9d4:fox?0xff9e40:hare?0xac6144:0x5bc49d;
        const teal=0x55d5c8;
        group.name=name;group.position.set(x,y,z);group.rotation.y=yaw;
        group.scale.setScalar(bird?.68:fox?1.28:hare?.95:1);
        world.add(group);

        if(!bird)art.footprint(cat?-.021:0);
        dab(coat,0,.283,-.045,.229,.262,.30,0,.39,'face');
        dab(cream,0,.29,.137,.173,.213,.157);
        if(bird){
            // A yellow bib, short gripping feet and a forked tail distinguish
            // Pip from the long-billed bird that can join Pip on this rim.
            dab(0xf7af32,0,.281,.18,.139,.178,.126);
            for(const s of [-1,1]){
                dab(trim,s*.061,.216,-.381,.066,.048,.267,0,.25,'soft',-s*.14);
                dab(teal,s*.051,.251,-.364,.027,.029,.217,0,.25,'leaf',-s*.16);
                dab(brass,s*.095,.083,.068,.026,.071,.03,0,.18,'leaf');
                for(let i=-1;i<=1;i++)dab(gold,s*.095+i*.026,.021,.099,.016,.021,.061,0,.23,'leaf',i*.27);
                for(let i=0;i<3;i++)dab(cream,s*(.037+i*.031),.349-i*.015,.279-i*.012,.013,.024,.014,s*.44,0,'leaf');
            }
        }else{
            if(hare)dab(cream,0,.25,-.32,.105,.117,.112,0,0,'soft');
            for(const s of [-1,1]){
                dab(coat,s*.158,.145,-.107,.12,.179,.195);
                dab(fox?trim:cream,s*.097,.162,.153,.079,.19,.078,0,.04,'soft');
                dab(cream,s*.098,.036,.21,.084,.071,.112,0,0,'soft');
                for(let i=0;i<2;i++)dab(fox?trim:coat,s*(.075+i*.028),.032,.302,.006,.017,.012,0,0,'leaf');
                if(!hare)dab(cream,s*.072,.28,.222,.08,.12,.037,-s*.34,-.26,'leaf');
                if(cat)for(let j=0;j<2;j++)dab(trim,s*(.209-j*.005),.33+j*.042,-.132+j*.081,.025,.069,.03,.27*s,.32,'leaf');
            }
        }
        const quilt=cat&&hasQuilt?art.quilt():null;
        const body=finish(group);
        if(quilt)body.name='Crumb · Ada’s quilt';
        dab(coat,0,.029,0,.252,fox?.181:.209,.21,0,0,'face');
        if(bird){
            for(const s of [-1,1]){
                dab(cream,s*.137,-.01,.135,.11,.081,.065,s*.22,0,'soft',s*.41);
                dab(trim,s*.109,.058,.158,.119,.089,.062,0,0,'soft',s*.38);
                dab(teal,s*.141,.14,.119,.09,.029,.05,-s*.18,0,'leaf',s*.54);
            }
            dab(gold,0,-.006,.239,.077,.088,.043,0,1.58,'point');
            dab(0xe87125,0,-.033,.236,.068,.084,.025,0,1.43,'point');
            dab(teal,-.021,.219,-.094,.06,.039,.137,-.09,.35,'soft',.31);
            dab(coat,.02,.21,-.105,.056,.038,.146,-.09,.33,'soft',-.22);
            dab(cream,-.026,.245,-.11,.019,.012,.075,-.09,.36,'leaf',.31);
        }else{
            if(fox)dab(cream,0,-.035,.194,.097,.077,.13);
            for(const s of [-1,1]){
                dab(cream,s*.049,-.049,fox?.228:.174,.075,.062,fox?.092:.066,0,0,'soft');
                dab(fox?cream:trim,s*.183,-.027,.113,fox?.114:.06,fox?.053:.018,.043,s*.24,0,'leaf',s*.42);
                if(fox)dab(cream,s*.183,-.069,.112,.087,.044,.047,-s*.27,0,'leaf',s*.38);
                const len=hare?.268:fox?.191:.153,spread=hare?.29+s*.115:.41;
                const shape=hare?'round':'point',rise=.126+len*.53;
                dab(hare?coat:trim,s*.153,rise,0,hare?.089:.124,len,.085,-s*spread,0,shape);
                dab(pink,s*.153,rise,hare?.052:.037,.058,len*.76,.039,-s*spread,hare?0:-.16,hare?'round':'point');
                if(!fox)for(let i=0;i<2;i++)dab(cream,s*.172,-.049-i*.024,.201,.105,.006,.007,s*(.11-i*.23),0,'leaf',s*.21);
                dab(cat?trim:cream,s*.113,.132,.155,.039,.012,.023,s*(fox?.08:-.28),0,'leaf',s*.37);
                dab(ink,s*.019,-.066,fox?.304:.227,.025,.006,fox?.017:.013,s*.35,0,'leaf');
                if(hare)dab(cream,s*.031,.185,.108,.026,.058,.032,-s*.23,-.59,'leaf');
            }
            dab(hare?pink:fox?ink:0xa23e39,0,-.024,fox?.325:.231,.044,.027,.029,0,0,'soft');
            if(cat)for(let i=-1;i<=1;i++)dab(trim,.055*i,.191,.114,.02,.059,.033,.17*i,-.68,'leaf');
            if(!hare){
                dab(0x128479,0,-.156,0,.179,.047,.184,0,0,'soft');
                dab(gold,0,-.19,.184,.046,.05,.044,0,0,'soft');
                dab(ink,0,-.202,.22,.007,.018,.007,0,0,'leaf');
            }
        }
        // Lids stay on the face. The eyes are last in the existing draw so
        // a blink needs only a draw range change, never another material.
        const eyeZ=bird?.205:.186;
        for(const s of [-1,1])for(const t of [-1,1])
            dab(ink,s*.111+t*.02,.046,eyeZ+.004-s*t*.008,.026,.009,.011,-t*.28,0,'leaf',s*.39);
        const closed=art.mark();
        for(const s of [-1,1])art.eye(iris,s,eyeZ,bird?.055:.049,fox?.045:cat?.05:.057,fox?.006:0);
        const head=finish(body,0,.499,.14);
        head.name=name+' · Face';
        let tail,wings;
        if(bird){
            wings=[-1,1].map(s=>{
                dab(trim,s*.049,-.1,-.077,.071,.18,.18,0,.63);
                for(let j=0;j<3;j++){
                    dab(j===1?coat:trim,s*.075,-.135-j*.035,-.22+j*.073,.037,.122,.048,0,.83,'soft');
                    dab(j===1?cream:teal,s*.107,-.137-j*.017,-.15+j*.059,.014,.042,.023,0,.69,'leaf');
                }
                dab(coat,s*.083,-.057,-.032,.051,.126,.136,0,.56,'soft');
                dab(teal,s*.113,-.074,-.082,.031,.047,.104,0,-.31,'leaf');
                return finish(body,s*.187,.388,-.032);
            });
        }else if(!hare){
            art.tail(cat?[
                [0,.038,0,trim],[.143,.056,.078,coat],[.253,.108,.082,coat],
                [.314,.191,.082,trim],[.328,.224,.082,trim],[.344,.251,.083,coat],
                [.351,.314,.083,coat],[.348,.337,.083,trim],[.337,.373,.082,trim],
                [.322,.396,.081,cream],[.291,.423,.071,cream],[.257,.439,.048,cream],[.221,.444,0,cream]
            ]:[
                [0,.03,0,trim],[.106,.063,.099,coat],[.207,.096,.138,coat],
                [.34,.175,.161,coat],[.43,.274,.15,coat],[.455,.315,.144,cream],
                [.506,.41,.101,cream],[.532,.493,.058,cream],[.521,.567,0,cream]
            ]);
            tail=finish(body,0,.113,-.216);
        }
        return {kind,group,body,head,tail,wings,yaw,x,z,closed,quilt,shut:false,action:'F · '+action,first,again,visits:0,until:0};
    }


    function create(T,world,highestDepth=0,works=[]) {
        const art = painter(T);
        // Kit tells us about the loan on F11. Once Ada has a bed, the
        // blanket is back with her. Nothing is persisted on the animal.
        const loan = highestDepth>=11 && highestDepth<15;
        const palette = loan && (typeof module==='object'&&module.exports ?
            require('./shelter-story') : root.ShelterStory)?.quiltColors;
        const friends = spots.map(spot=>sculpt(T,world,art,spot,!!palette));
        const borrower = friends.find(f=>f.quilt);
        function setWorks(order){
            if(!borrower)return;
            const {quilt,body}=borrower;
            const choice=order.includes(4)?0:order.includes(5)?1:-1;
            if(quilt.choice===choice)return;
            const swatches=palette(choice).map(c=>new T.Color(c).convertSRGBToLinear());
            const attr=body.geometry.attributes.color;
            for(let i=0;i<quilt.slots.length;i++){
                const c=swatches[quilt.slots[i]];
                attr.setXYZ(quilt.start+i,c.r,c.g,c.b);
            }
            attr.needsUpdate=true;
            quilt.choice=choice;
        }
        setWorks(works);

        // One reusable little burst above the current friend, no light or texture.
        for (const s of [-1,1]) art.dab(gold,s*.041,.041,0,.062,.087,.057,-s*.62,0,'soft');
        art.dab(gold,0,-.027,0,.099,.079,.065,0,Math.PI,'point');
        const heart = art.finish(world);
        heart.visible = false;
        let time = 0, favorite = null;
        function nearby(player) {
            for (const f of friends) {
                const dx=f.x-player.x, dz=f.z-player.z;
                if (dx*dx+dz*dz < 2.25*2.25) return f;
            }
            return null;
        }
        function prompt(player, reply=false) {
            const f = nearby(player);
            if (!f) return '';
            if (time < f.until) {
                if (reply && f.kind==='bird') return 'Pip sings. The kingfisher answers.';
                return f.visits===1 ? f.first : f.again;
            }
            return f.action;
        }
        function interact(player) {
            const f = nearby(player);
            if (!f) return false;
            if (time >= f.until) {
                f.until = time+2.6; f.visits++;
                favorite = f;
            }
            return true;
        }
        function update(dt, player, reducedMotion, outside) {
            time += dt;
            heart.visible = false;
            for (const f of friends) {
                const dx=player.x-f.x, dz=player.z-f.z, distance=dx*dx+dz*dz;
                f.group.visible = distance < 24*24;
                if (!f.group.visible) continue;
                const responding = time < f.until && outside;
                const u = responding ? 1-(f.until-time)/2.6 : 0;
                const wave = reducedMotion ? Number(responding) : Math.sin(u*Math.PI);
                const idle = reducedMotion ? 0 : Math.sin(time*2.1+f.z);
                const target = responding && distance>.04 ? Math.atan2(dx,dz) : f.yaw;
                const turn = target - f.group.rotation.y;
                f.group.rotation.y += Math.atan2(Math.sin(turn),Math.cos(turn))*(reducedMotion ? 1 : 1-Math.exp(-dt*6));
                // Small expressions are visible only up close. Change the
                // draw range on a blink, leaving the buffers untouched.
                const close = !reducedMotion && distance<100;
                const blink = close && ((time+.7*f.x)%(3.22+.041*f.z)<.116 || f.kind==='cat' && wave>.72);
                if (blink!==f.shut) {
                    f.head.geometry.setDrawRange(0,blink?f.closed:Infinity);
                    f.shut=blink;
                }
                f.head.rotation.y = .22*idle*(1-wave);
                f.head.rotation.x = -.11 + .08*idle + (f.kind==='fox' ? .73 : -.35)*wave;
                f.head.rotation.z = f.kind==='cat' ? .43*wave : 0;
                f.body.scale.y = 1+.026*idle;
                if (f.kind==='hare') {
                    const fraction = reducedMotion || u>.63 ? 0 : u/.63*2%1;
                    const hop = 4*fraction*(1-fraction);
                    const grounded=f.body.position.y===0 && hop===0;
                    f.body.position.y = .29*hop;
                    f.body.scale.y += .055*hop;
                    if(!grounded){
                        // Keep the penumbra on the path through both hops.
                        const a=f.body.geometry.attributes.position;
                        const h=-f.body.position.y/f.body.scale.y;
                        for(let j=0;j<13;j++)a.setY(j,h);
                        a.updateRange.count=39;
                        a.needsUpdate=true;
                    }
                    if (close) f.head.rotation.x += .036*Math.sin(time*15)*Math.max(0,idle);
                } else if (f.kind==='bird') {
                    f.body.position.y = reducedMotion ? 0 : .65*wave;
                    const lift = wave*(reducedMotion ? .35 : 1+.95*Math.sin(27*time));
                    f.wings[0].rotation.z = -lift;
                    f.wings[1].rotation.z = lift;
                    if (close) {
                        f.head.rotation.z = .155*Math.sin(time*1.74)*(1-wave);
                        f.head.rotation.x += .12*Math.sin((f.visits>1?6:4)*Math.PI*u)*wave;
                    }
                } else f.tail.rotation.z = .17*idle + wave*(reducedMotion ? .2 : .4*Math.sin(9*time));

                if (responding && f===favorite) {
                    heart.visible = true;
                    heart.position.set(f.x,f.group.position.y+1.06+f.body.position.y*f.group.scale.y+(reducedMotion ? .25 : .58*u),f.z);
                    heart.rotation.y = Math.atan2(dx,dz);
                    heart.scale.setScalar(Math.min(1, wave*3));
                }
            }
        }
        return {prompt,interact,update,setWorks};
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = {create};
    else root.Critters = {create};
})(typeof globalThis !== 'undefined' ? globalThis : this);
