// Early-floor evidence. All fixtures use the existing bell, lantern and scarf
// motifs. Static pigment is baked into one geometry. The second draw contains
// only the changing alarm lights and the wax carried to and left in each nest.
(function(root, factory){
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.DungeonSigns=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
    'use strict';
    const titles=['','The broken peal','The drowned lantern','The stolen thread'];
    const brass=0xd99246, gold=0xffca5c, umber=0x57302f, ivory=0xffedb4, ink=0x241f34;
    const amber=0xf28236, mint=0x7af6d2, red=0xb03d39, soot=0x302434;
    function build(T,world,run,mazeWorld,cell,ceiling){
        const {depth,maze,encounterSite:site,roosts=[]}=run;
        if(!titles[depth]||!maze.concept||maze.warehouse)return null;
        const positions=[],colors=[],indices=[],signals=[];
        const tone=new T.Color();
        const rng=mazeWorld.random(maze.seed+'-field-signs');
        const clear=(x,z,r)=>mazeWorld.canStand(maze.grid,x,z,cell,r);
        function vertex(x,y,z,hex,gain=1){
            positions.push(x,y,z);
            tone.setHex(hex).convertSRGBToLinear();
            colors.push(tone.r*gain,tone.g*gain,tone.b*gain);
        }
        // A turned profile with asymmetric washes of warm and cool pigment.
        function cast(x,y,z,profile,n=9,stretch=1,roughness=0){
            const start=positions.length/3,twist=rng()*6.28;
            for(let i=0;i<n;i++){
                const a=i*2*Math.PI/n+twist, dx=Math.cos(a),dz=Math.sin(a);
                const wash=.75+.24*Math.cos(a-1.3), scale=1+roughness*(rng()-.5);
                for(const [r,h,c] of profile)vertex(x+dx*r*scale,y+h,z+dz*r*stretch*scale,c,wash);
                for(let j=1;j<profile.length;j++){
                    const a=start+i*profile.length+j,b=start+(i+1)%n*profile.length+j;
                    if(profile[j-1][0])indices.push(a-1,a,b-1);
                    if(profile[j][0])indices.push(b-1,a,b);
                }
            }
        }
        function drip(x,z,r,c,stretch=1,y=.014){
            cast(x,0,z,[[r,y,c],[0,y+.008,c]],7,stretch,.33);
        }
        function rope(x,z,y){
            cast(x,0,z,[[.025,y,brass],[.023,ceiling,umber]],5);
        }
        function bell(x,z,y,r){
            cast(x,y,z,[[0,0,ink],[r,0,umber],[r,.05,gold],[r*.72,.13,brass],
                [r*.61,.34,umber],[r*.54,.4,gold],[r*.18,.47,brass],[0,.48,brass]],14);
            rope(x,z,y+.46);
            signals.push([x,y-.045,z]);
        }
        function wick(x,z,h){
            cast(x,0,z,[[.092,0,umber],[.1,h*.72,brass],[.087,h,ivory],[0,h-.015,amber]],8,1,.2);
            cast(x,h-.014,z,[[.018,0,soot],[.044,.078,gold],[0,.19,ivory]],6);
        }
        function tracks(x,z,direction){
            // Splayed toes on alternating sides, including a short wet skid.
            const dx=Math.cos(direction),dz=Math.sin(direction);
            for(let i=-3;i<=3;i++){
                const side=i%2?.13:-.13;
                const u=x+.49*i*dx-side*dz,v=z+.49*i*dz+side*dx;
                if(!clear(u,v,.3))continue;
                drip(u,v,.11,ink,1.2);
                for(const toe of [-1,0,1]){
                    const a=direction+toe*.64;
                    drip(u+.15*Math.cos(a),v+.15*Math.sin(a),.049,depth===2?0x509c98:0xd08748,.86);
                }
            }
        }
        function nest(x,z,kind){
            if(kind==='tracks'){tracks(x,z,rng()*6.28);return}
            const coals=kind==='ember';
            // A knotted flattened wick, partially filled with pooled wax.
            cast(x,0,z,[[.58,.005,ink],[.42,.046,umber],[.36,.10,coals?red:brass],
                [.28,.068,coals?amber:gold],[0,.059,coals?red:brass]],17,.87,.26);
            for(let i=0;i<8;i++){
                const a=i*2.4,d=.48+rng()*.39, u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
                if(clear(u,v,.14))drip(u,v,.03+rng()*.09,coals?amber:brass,1.2);
            }
            for(const s of [-1,1])wick(x+.24*s,z+.19,.14+rng()*.19);
        }
        function lantern(x,z){
            rope(x,z,4.22);
            cast(x,3.03,z,[[0,0,brass],[.29,.16,umber],[.32,.22,gold],[.30,.27,ink],
                [.26,.32,0x21736e],[.28,.58,mint],[.24,.8,ivory],[.34,.83,brass],
                [.34,.91,ink],[.1,1.07,brass],[.11,1.2,gold],[0,1.2,umber]],8);
            for(let j=0;j<6;j++){
                const a=j*Math.PI/3;
                cast(x+.276*Math.cos(a),3.23,z+.276*Math.sin(a),[[.027,0,brass],[.024,.67,ink]],5);
            }
            signals.push([x,2.99,z]);
            // An uneven pool below the recovered lamp with floating copper
            // scale and a broken turquoise reflection.
            cast(x,0,z,[[1.13,.012,0x122835],[.88,.022,0x195053],[0,.029,0x386665]],21,.66,.32);
            for(let i=0;i<13;i++)
                drip(x+rng()*.93-.45,z+rng()*.82-.41,.03+rng()*.13,i%3?mint:brass,.22,.033);
        }
        function thread(x,z){
            // Follow a loose, fraying strip of Rowan's yellow cloth into the
            // bed of wax. Two crimped red bands echo her scarf at the arch.
            for(let i=0;i<=36;i++){
                const t=i/36,a=t*7.4,r=.5+t*.92;
                const base=positions.length/3;
                for(const s of [-1,1]){
                    const d=r+s*(.066+.04*Math.sin(t*19));
                    vertex(x+d*Math.cos(a),.033+.026*(1+Math.sin(t*45+s)),z+d*.78*Math.sin(a),
                        i===28||i===30?red:s===1?gold:brass);
                }
                if(i)indices.push(base-2,base-1,base,base-1,base+1,base);
            }
            for(let j=0;j<5;j++){
                const a=j*2.4;
                wick(x+.34*Math.cos(a),z+.34*Math.sin(a),.11+j*.064);
            }
            signals.push([x,.44,z]);
        }
        for(const r of roosts)nest(r.x,r.z,r.kind);
        if(site){
            const {x,z}=site;
            if(site.kind==='junction'){
                bell(x-.53,z,3.28,.45);
                bell(x+.53,z,3.65,.38);
                tracks(x,z,Math.PI*.49);
            }else if(site.kind==='alcove')lantern(x,z);
            else if(site.kind==='spiral')thread(x,z);
        }
        if(!positions.length)return null;
        const geometry=new T.BufferGeometry();
        geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        geometry.setIndex(indices);
        const floor=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}));
        floor.name=titles[depth];
        world.add(floor);

        const gems=new T.InstancedMesh(new T.IcosahedronGeometry(1),
            new T.MeshBasicMaterial({toneMapped:false}),signals.length+3*roosts.length+run.enemies.length);
        gems.name='Signals and gathered wax';
        world.add(gems);
        const matrix=new T.Matrix4();
        let count=0;
        function glow(x,y,z,r,c){
            matrix.makeScale(r,r*1.24,r);
            matrix.setPosition(x,y,z);
            gems.setMatrixAt(count,matrix);
            gems.setColorAt(count++,tone.setHex(c).convertSRGBToLinear());
        }
        // The instance buffer is only dirtied on a delivery, a change of
        // alarm state, or while an inhabitant is moving with a load.
        let moving=false,lastSignal=-1,lastDeliveries=-1;
        return function update(){
            let deliveries=0,carrying=false;
            const signal=site?.triggered?2:site?.warning?1:0;
            for(const r of roosts)deliveries+=r.deliveries;
            for(const e of run.enemies)if(e.health>0&&e.habitat?.carrying)carrying=true;
            if(!moving&&!carrying&&lastSignal===signal&&lastDeliveries===deliveries)return;
            moving=carrying;lastSignal=signal;lastDeliveries=deliveries;
            count=0;
            for(const [x,y,z] of signals)
                glow(x,y,z,signal===1?.16:.096,signal===2?0xff4422:signal===1?gold:ivory);
            for(const r of roosts)for(let i=0;i<Math.min(3,r.deliveries);i++)
                glow(r.x+(i-1)*.14,.14,r.z-.052*(i%2),.084,gold);
            if(carrying)for(const e of run.enemies){
                if(e.health<=0||!e.habitat?.carrying)continue;
                const d=e.model===4?e.radius*1.25:.24*e.height;
                glow(e.x-d*Math.sin(e.heading),e.height*(e.model===4?.39:.46),
                    e.z-d*Math.cos(e.heading),.123,gold);
            }
            gems.visible=count>0;
            gems.count=count;
            gems.instanceMatrix.needsUpdate=true;
            if(gems.instanceColor)gems.instanceColor.needsUpdate=true;
        };
    }
    return {build};
});
