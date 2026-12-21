// Twin Moons. Two capped water mains under the scarab patrols, still
// carrying the seal of the pump recovered on this floor.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.BridgeMarks=factory();
})(typeof globalThis==='undefined'?this:globalThis,function(){
    'use strict';
    const soot=0x111929,cut=0x30262c,rust=0x72412e,bronze=0xad6b44,
        brass=0xd59d64,shine=0xf1cf90,patina=0x335454,slate=0x758791;

    function cover(T){
        const positions=[],colors=[],faces=[],tone=new T.Color();
        function vertex(x,y,z,color,gain=1){
            positions.push(x,y,z);
            tone.setHex(color).convertSRGBToLinear();
            colors.push(tone.r*gain,tone.g*gain,tone.b*gain);
        }
        // A cast rim and inset enamel. Bake highlights into the metal so
        // the stamp stays readable under the same light as the wax tracks.
        function disc(x,z,sides,profile){
            let prev;
            for(const [radius,y,color] of profile){
                const base=positions.length/3;
                if(radius===0)vertex(x,y,z,color);
                for(let i=0;i<sides;i++){
                    const a=2*Math.PI*i/sides;
                    if(radius)vertex(x+radius*Math.cos(a),y,z+radius*Math.sin(a),color,
                        .74+.27*Math.cos(2*a+.9)+.07*Math.sin(7*a));
                    if(prev===undefined)continue;
                    const j=(i+1)%sides;
                    if(radius)faces.push(prev+i,base+i,prev+j, base+i,base+j,prev+j);
                    else faces.push(prev+i,base,prev+j);
                }
                prev=base;
            }
        }
        // All relief, even the bolt heads, sits below the guide at 46 mm.
        function stamp(y,color,outline){
            const base=positions.length/3;
            const contour=outline.map(([x,z])=>new T.Vector2(x,z));
            for(const [x,z] of outline)vertex(x,y,z,color);
            for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[]))
                faces.push(base+a,base+c,base+b);
        }
        function bar(x,z,w,h,y,color){
            stamp(y,color,[[x-w,z-h],[x+w,z-h],[x+w,z+h],[x-w,z+h]]);
        }
        // Crown the metal in shallow strips. The cut corners and a dark,
        // oxidised underside are visible even from a grazing angle.
        function pipe(x,w,r,h,gain){
            for(const [z,y,color,chamfer] of [[-1,0,soot,.046],[-.84,.33,rust,.017],
                [-.61,.7,bronze,0],[-.35,.9,brass,0],[-.18,1,bronze,0],
                [.13,.9,bronze,0],[.46,.68,rust,0],[.62,.5,patina,.008],
                [.84,.29,cut,.026],[1,0,soot,.046]]){
                const i=positions.length/3;
                vertex(x-w+chamfer,.002+y*h,z*r,color,gain*.68);
                vertex(x+w-chamfer,.002+y*h,z*r,color,gain);
                if(z!==-1)faces.push(i-2,i,i-1, i-1,i,i+1);
            }
        }
        for(const sign of [-1,1]){
            // Short sections of recessed pipe, each terminating in a heavy
            // collar. No dots, arrows or running stripe down the passage.
            pipe(1.13*sign,.627,.144,.009,.64);
            for(const offset of [.86,1.73])pipe(sign*offset,.119,.208,.024,1.22);
            // A hooked foot has scraped through the dust beside each collar.
            for(let i=-1;i<=1;i++){
                const u=(1.21+i*.141)*sign,v=.528-i*i*.054+sign*.037;
                const toe=[u+.094*sign+.027*i,v-.25+.037*i*sign];
                const joint=[u+.031*sign,v-.115],heel=[u+.013*sign,v+.031];
                stamp(.004,soot,[[u-.049*sign,v],[u-.025*sign,v-.137],toe,joint,heel]);
                stamp(.007,slate,[toe,joint,heel,[u+.052*sign,v-.103]]);
            }
        }
        disc(0,0,36,[[.68,.002,soot],[.642,.013,cut],[.602,.026,brass],
            [.578,.032,shine],[.556,.03,bronze],[.468,.028,brass],
            [.449,.034,shine],[.412,.021,cut],[.39,.021,patina],[0,.021,0x193439]]);
        // Old tool scars along the lower lip of the cover.
        for(const [x,h] of [[-.074,.097],[-.013,.068],[.039,.115]]){
            stamp(.034,rust,[[x,.463],[x+.016,.471],[x+.06,.463+h]]);
            stamp(.035,shine,[[x+.016,.471],[x+.033,.484],[x+.06,.463+h]]);
        }
        for(let i=0;i<8;i++){
            const a=(i+.5)*Math.PI/4;
            disc(.514*Math.cos(a),.514*Math.sin(a),6,
                [[.048,.03,cut],[.036,.036,rust],[.029,.039,shine],[0,.039,brass]]);
        }
        // Match the bent spout, lever and falling drop on the brass pump.
        stamp(.026,brass,[[-.056,.236],[-.056,.178],[0,.145],[0,-.071],
            [-.131,-.071],[-.157,-.045],[-.157,-.009],[-.242,-.009],[-.242,-.081],
            [-.175,-.151],[0,-.151],[0,-.184],[.126,-.184],[.126,.145],[.187,.178],[.187,.236]]);
        stamp(.026,brass,[[.033,-.186],[.033,-.265],[.151,-.265],[.261,-.166],
            [.316,-.031],[.265,-.008],[.204,-.136],[.128,-.202]]);
        bar(.064,.018,.061,.056,.029,bronze);
        bar(.064,.18,.117,.017,.029,shine);
        disc(.067,-.225,8,[[.061,.027,rust],[.043,.033,shine],[0,.033,brass]]);
        stamp(.027,0xb8ccc6,[[-.2,.013],[-.13,.125],[-.144,.177],
            [-.192,.201],[-.246,.18],[-.266,.132]]);
        stamp(.031,slate,[[-.2,.013],[-.13,.125],[-.144,.177],[-.192,.201],[-.17,.124]]);

        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        g.setIndex(faces);
        g.computeBoundingSphere();
        return g;
    }

    function build(T,world,{depth,maze}){
        if(depth!==1||!maze.concept||maze.warehouse||maze.layoutId!=='layout-24')return null;
        // Permanent fittings remain after a kill or a return to a cached floor.
        // Patrols run from 20 to 23 and 41 to 44, both on row 32. The drawn
        // bridge slopes south, so the wider shoulder swaps sides at the hub.
        const geometry=cover(T),material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
        const mains=new T.Group();
        mains.name='Pump mains';
        for(const side of [-1,1]){
            const cap=new T.Mesh(geometry,material);
            cap.position.set((32+10.5*side)*3.2,0,32*3.2+1.68*side);
            if(side===1)cap.rotation.y=Math.PI;
            cap.updateMatrix();
            cap.matrixAutoUpdate=false;
            mains.add(cap);
        }
        world.add(mains);
        return mains;
    }
    return {build};
});
