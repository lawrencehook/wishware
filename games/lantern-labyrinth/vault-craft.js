// Waterworks inspired by the Sunken Vault, Tide Scale and Whalebone plates.
// Measure each span on the contour itself, leaving floor collision untouched.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./vault-masonry'));
    else root.VaultCraft=factory(root.VaultMasonry);
})(globalThis,function(masonry){
    'use strict';
    const cell=3.2;
    // Intersect a ceiling rail with the actual chamber, including isolated
    // columns and concave openings. Offsets are metres from the room centre.
    // An open passage gets a ceiling hanger before the next room.
    function beamSpan(map,room,alongZ,offset){
        const origin=alongZ?room.cz:room.cx;
        const slice=(alongZ?room.cx:room.cz)+offset/cell;
        const i=alongZ?1:0,j=1-i;
        const loops=map.grid.contours,limit=3.5*cell;
        let left=-limit,right=limit;
        if(loops?.length){
            let crossings=0;
            for(const loop of loops)for(let k=0;k<loop.length;k++){
                const a=loop[k],b=loop[(k+1)%loop.length];
                if((a[j]>slice)===(b[j]>slice))continue;
                const d=(a[i]+(slice-a[j])*(b[i]-a[i])/(b[j]-a[j])-origin)*cell;
                if(d<0){left=Math.max(left,d-.08);crossings++}
                else right=Math.min(right,d+.08);
            }
            if(!(crossings%2))return null;
        }else{
            const solid=v=>alongZ?map.grid[Math.round(v)]?.[Math.round(slice)]:map.grid[Math.round(slice)]?.[Math.round(v)];
            if(solid(origin))return null;
            for(const side of [-1,1])for(let n=1;n<=3;n++){
                if(!solid(origin+n*side))continue;
                const d=(n-.5)*cell+.08;
                if(side<0)left=-d;else right=d;
                break;
            }
        }
        if(right-left<1.6)return null;
        return {left,right,middle:(left+right)*.5,length:right-left};
    }
    function plan(map){
        const loops=map.grid?.contours;
        if(!loops?.length)return [];
        const doors=map.doors||[],ribs=[];
        // Sweep both ways through the map. Pair crossings in order, including
        // islands. A bearing pad needs straight stone under its full width.
        for(const axis of [0,1]){
            const along=1-axis,slices=new Map();
            for(const loop of loops)for(let i=0;i<loop.length;i++){
                const a=loop[i],b=loop[(i+1)%loop.length],d=b[along]-a[along];
                if(Math.abs(d)<1e-5)continue;
                const slope=(b[axis]-a[axis])/d;
                for(let v=Math.ceil(Math.min(a[along],b[along])*2);v<Math.max(a[along],b[along])*2;v++){
                    if(!slices.has(v))slices.set(v,[]);
                    slices.get(v).push({
                        u:a[axis]+slope*(v*.5-a[along]),slope,
                        edge:Math.min(Math.abs(v*.5-a[along]),Math.abs(v*.5-b[along]))*cell
                    });
                }
            }
            for(const [key,hits] of slices){
                if(hits.length%2)continue;
                hits.sort((a,b)=>a.u-b.u);
                const v=key/2;
                for(let j=1;j<hits.length;j+=2){
                    const a=hits[j-1],b=hits[j],u=(a.u+b.u)/2;
                    const width=(b.u-a.u)*cell,edge=Math.min(a.edge,b.edge);
                    if(width<3||width>11.6||edge<.46||Math.max(Math.abs(a.slope),Math.abs(b.slope))>.21)continue;
                    const x=axis?v:u,z=axis?u:v;
                    const near=([dx,dz])=>Math.hypot(dx-x,dz-z);
                    if(near(map.start)<2||near(map.exit)<2||doors.some(q=>near([q.x,q.z])<2))continue;
                    // The miner's crossing has its own lintel, brass
                    // chimes and hanging foundry bell.
                    if(map.bellBridge&&((Math.abs(z-26.5)<2.55&&Math.abs(x-39.5)<2)||
                        (Math.abs(z-38)<1&&Math.abs(x-31.7)<2)))continue;
                    const room=map.roomGrid?.[Math.round(z)]?.[Math.round(x)];
                    if(room&&room.kind!=='gallery')continue;
                    ribs.push({axis,x:x*cell,z:z*cell,width,edge,left:a.slope,right:b.slope});
                }
            }
        }
        const keep=[];
        for(const rib of ribs.sort((a,b)=>b.edge-a.edge||a.width-b.width)){
            if(keep.every(p=>Math.hypot(p.x-rib.x,p.z-rib.z)>12.5))keep.push(rib);
            if(keep.length>=22)break;
        }
        return keep;
    }

    const palettes=[
        // Cast bronze, milky glass and old copper in the pump galleries.
        [0x172332,0x304257,0x4f7074,0x91c0a8,0x754134,0xd18b4c,0xffcf7f,0xffefa5],
        // Glazed scales along the cistern's ribs.
        [0x172337,0x253953,0x326978,0x66afa9,0x365363,0x67b4bb,0x8df1d1,0xd3fff2],
        // Root-coloured braces and rose quartz at the den.
        [0x181d30,0x393141,0x614752,0xb16f69,0x4f383c,0xb76748,0xff9566,0xffd384],
        // Lavender quartz and inlaid bone at the mine.
        [0x1b1830,0x342641,0x53486d,0xb59fb4,0x5b3642,0xbe7c52,0xedb56b,0xffe3cd],
        // Green casting sand and burnished bell metal.
        [0x0f1a33,0x1f324b,0x385462,0x789fa1,0x54402e,0xb88646,0xffcc63,0xffed98]
    ];
    function install(T,world,map,depth){
        if(!Number.isInteger(depth)||depth<1||depth>5)return;
        const spans=plan(map);
        if(!spans.length)return;
        const vertices=[],colors=[],indices=[];
        const ink=palettes[depth-1].map(rgb=>new T.Color(rgb).convertSRGBToLinear());
        // All ribs, inlaid tiles and hanging glass share one opaque mesh.
        // Baked colours keep the shape readable without extra shadow passes.
        function point(r,u,y,v,key,k=1){
            const a=ink[key],t=Math.max(0,Math.min(1,u/r.width+.5));
            const across=u+v*(r.left*(1-t)+r.right*t);
            const index=vertices.length/3;
            vertices.push(r.x+(r.axis?v:across),y,r.z+(r.axis?across:v));
            colors.push(a.r*k,a.g*k,a.b*k);
            return index;
        }
        function quad(a,b,c,d){indices.push(a,b,c,c,d,a)}
        function span(r,index){
            const half=r.width/2;
            const node=(u,y,v,color,k)=>point(r,u,y,v,color,k);
            // Springers take their whole footprint from a straight wall
            // segment. Below a jump, all trim lies within its collision margin.
            for(const side of [-1,1]){
                function band(y1,y2,reach,w,key,base=key){
                    const xs=[-w,-w*.71,w*.71,w],feet=[-.022,reach,reach,-.022];
                    let prev;
                    for(let j=0;j<4;j++){
                        const v=xs[j],x=side*(half-feet[j]),m=[.42,.62,1.12,.45][j];
                        const q=[node(x,y1,v,base,m*.76),node(x,y2,v,key,m)];
                        if(prev)quad(prev[0],prev[1],q[1],q[0]);
                        prev=q;
                    }
                }
                band(.02,3.12,.095,.36,2,1);
                band(.15,.34,.132,.385,5,4);
                band(.43,2.59,.107,.174,3,1);
                band(2.34,2.55,.137,.369,4);band(2.55,2.63,.15,.383,6,5);
                band(2.63,2.81,.126,.37,2);
                band(2.81,2.99,.215,.4,5,4);
                band(2.99,3.09,.26,.44,6,5);
            }
            // A cut-stone arch, notched brass trim and a blue shadow along
            // the intrados. Alternate crests mark every second brace.
            const n=22,pendant=index%3!==1;
            const spring=3.01,top=depth===2?5.82:5.68;
            function section(t,inset,v,key,k=1){
                const a=Math.PI*t,m=Math.sin(a);
                const crest=depth===2?1.18-Math.abs(Math.cos(a))*.32:
                    depth===3?.89-.11*Math.cos(t*6*Math.PI):
                    depth===4?1-.49*Math.abs(Math.cos(a)):
                    depth===5?.92+.08*Math.cos(t*4*Math.PI):1;
                const y=spring+(top-spring)*m*Math.min(1,crest)-inset*m;
                return node((half+.04-inset)*Math.cos(a),y,v,key,k);
            }
            for(let j=0;j<n;j++){
                const a=j/n,b=(j+1)/n;
                const k=.82+.22*Math.sin(j*14.15+index*79);
                const inner=depth===3?.52+.082*Math.sin(j*1.8):.54;
                const u=(t,v,edge,color,power)=>section(t,edge,v,color,power);
                for(const face of [-1,1]){
                    function panel(d1,d2,v,key,base,lo=a,hi=b){
                        const z=v*face;
                        quad(u(lo,z,d1,key,k),u(hi,z,d1,key,k),
                             u(hi,z,d2,base,k*.8),u(lo,z,d2,base,k*.8));
                    }
                    panel(.02,inner,.268,1,0);
                    panel(.045,inner-.09,.277,3,j%3===0?1:2,a+.0015,b-.0015);
                    panel(.095,.135,.282,6,5);
                    panel(inner-.09,inner,.284,j%4?5:6,4);
                    if(j%3===1){
                        const l=(a+b)*.5,v=face*.302;
                        quad(u(l,v,.15,6),u(l+.012,v,.26,5),u(l,v,.392,4),u(l-.012,v,.26,6));
                    }
                }
                quad(u(a,-.268,.02,0),u(b,-.268,.02,0),u(b,.268,.02,1),u(a,.268,.02,1));
                quad(u(a,-.284,inner,1),u(b,-.284,inner,1),u(b,.284,inner,0),u(a,.284,inner,0));
                quad(u(a,-.041,inner+.008,4),u(b,-.041,inner+.008,5),u(b,.041,inner+.008,5),u(a,.041,inner+.008,4));
            }
            for(const t of [0,1])quad(section(t,.02,-.268,1),section(t,.54,-.284,1),
                section(t,.54,.284,1),section(t,.02,.268,1));
            // A suspended glass drop. The facets catch the amber of the
            // village lamps without adding a dynamic light to the corridor.
            function jewel(sections){
                let prev;
                for(const [y,radius,color] of sections){
                    const ring=[];
                    for(let i=0;i<8;i++){
                        const a=i*Math.PI/4;
                        ring.push(node(Math.sin(a)*radius,y,Math.cos(a)*radius,color,.8+.19*Math.sin(i*5)));
                    }
                    if(prev)for(let i=0;i<8;i++)quad(prev[i],prev[(i+1)%8],ring[(i+1)%8],ring[i]);
                    prev=ring;
                }
            }
            jewel([[6,.115,0],[top-.25,.322,4],[top-.32,.35,6],[top-.41,.315,5],[top-.67,.178,4],[top-.72,.21,6],[top-.75,.18,4]]);
            if(depth===5&&pendant){
                // Flared lip over a small ochre clapper.
                jewel([[top-.69,.09,4],[top-.78,.095,6],[top-.87,.2,5],[top-1.08,.24,4],
                    [top-1.17,.322,6],[top-1.24,.335,5],[top-1.27,.31,4],[top-1.26,.08,0],
                    [top-1.31,.10,7],[top-1.4,0,4]]);
            }else if(pendant)jewel([[top-.71,.04,5],[top-.88,.045,5],[top-1.01,.22,6],[top-1.24,.19,7],[top-1.43,.025,6],[top-1.54,0,4]]);
            else jewel([[top-.73,.18,4],[top-.94,0,5]]);
        }
        const ranges=spans.map((r,i)=>{
            const start=indices.length;
            span(r,i);
            const radius=Math.hypot(r.width*.5+.2,3.1);
            const bounds=new T.Sphere(new T.Vector3(r.x,3,r.z),radius);
            return {start,end:indices.length,bounds};
        });
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        geo.setIndex(indices);geo.computeBoundingSphere();
        const object=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false}));
        object.name='Waterworks ribs';object.userData.noBatch=true;
        object.userData.spans=spans.length;
        // A gallery often contains a dozen spans. Keep one draw, but only
        // submit indices for the visible bays in front of the fog boundary.
        const order=geo.index.array.slice();
        geo.index.setUsage(T.DynamicDrawUsage);
        let last=-1;
        object.userData.select=(frustum,camera,far)=>{
            let mask=0,count=0;
            for(let i=0;i<ranges.length;i++){
                const {bounds}=ranges[i];
                if(bounds.center.distanceToSquared(camera)>(far+bounds.radius)**2)continue;
                if(frustum.intersectsSphere(bounds))mask|=1<<i;
            }
            if(mask===last)return;
            last=mask;
            for(let i=0;i<ranges.length;i++){
                if(!(mask&(1<<i)))continue;
                const {start,end}=ranges[i];
                for(let j=start;j<end;j++)geo.index.array[count++]=order[j];
            }
            geo.setDrawRange(0,count);
            if(count){
                geo.index.updateRange.count=count;
                geo.index.needsUpdate=true;
            }
        };
        world.add(object);
        return object;
    }
    // Keep the four world-space maps, their UVs and existing mip filters.
    // Swap RGB pixels and dimensions together, including on return to town.
    const original=new WeakMap();
    function surfaces(textures,floor,depth){
        // The five districts repeat below the refuge. At most five
        // finishes are retained per texture, however long the descent.
        const style=Number.isSafeInteger(depth)&&depth>0?1+(depth-1)%5:0;
        if(!masonry)return;
        for(const [index,texture] of [...textures,floor].entries()){
            const image=texture?.image;
            if(!image)continue;
            let record=original.get(texture);
            if(!record){
                const {width,height,data}=image;
                if(!style||width!==256||height!==256||data?.length!==width*height*3)continue;
                record={base:{width,height,data},style:0,finishes:[]};
                original.set(texture,record);
            }
            if(record.style===style)continue;
            const finish=style?(record.finishes[style]??=masonry.paint(style,index)):record.base;
            Object.assign(image,finish);
            record.style=style;
            texture.needsUpdate=true;
        }
    }

    function view(map,run){
        const spans=plan(map);
        let best,score=-Infinity;
        for(const r of spans)for(const sign of [-1,1]){
            const dx=r.axis?sign:0,dz=r.axis?0:sign;
            const x=r.x-dx*8.4,z=r.z-dz*8.4;
            if(!run.canStand(x,z,.4)||!run.clearLine({x,z},r))continue;
            const clearance=run.enemies.reduce((d,e)=>Math.min(d,Math.hypot(x-e.x,z-e.z)),8);
            // Prefer a long sightline without spawning beside an enemy.
            const weight=clearance+(run.clearLine({x,z},{x:r.x+dx*9,z:r.z+dz*9})?3:0);
            if(weight>score){
                best={x,z,angle:Math.atan2(-dx,-dz)};
                score=weight;
            }
        }
        return best;
    }
    return {plan,install,surfaces,view,beamSpan};
});
