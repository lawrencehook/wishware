// The fittings beneath the three Twin Moons chests belong to their rooms.
// In repeat expeditions, choosing either of Bellwick's two water projects
// fills the channels. The chest, relic, guard triggers and lift stay separate.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.PumpStations=factory();
})(globalThis,function(){
    'use strict';
    const pi=Math.PI,iron=0x384356,ink=0x101926,black=0x111121,steel=0x748090,
        rust=0x88482f,bronze=0xb76938,brass=0xe9a653,gold=0xffcf7d,
        teal=0x347879,blue=0x264963,water=0x31bcb8,foam=0x9ce9dd,pearl=0xffe9bd;
    const socket=1.06;
    const styles={
        mine:['Pit drain',0x783e37],gallery:['Ore grate',0x445d77],
        cistern:['Sluice dial',0x176c74],foundry:['Cooling jacket',0x944638],
        chapel:['Chapel basin',0x57407a],barracks:['Miners’ basin',0x984246]
    };

    // Keep the latch, gauge and socket in view, within F reach. Step a
    // little farther off-center if that keeps us clear of a patrol.
    function view(run,kind){
        if(run.depth!==1||!Object.hasOwn(styles,kind))return;
        const chest=run.chests.find(c=>c.room.kind===kind);
        if(!chest)return;
        let best=-Infinity,result;
        for(const angle of [.14,0,-.14,-.32,.32]){
            const x=chest.x+2.37*Math.sin(angle),z=chest.z+2.37*Math.cos(angle);
            if(!run.canStand(x,z,.32)||!run.clearLine({x,z},chest))continue;
            let gap=.32;
            for(const e of run.enemies)gap=Math.min(gap,Math.hypot(e.x-x,e.z-z)-e.notice);
            const score=gap-.25*Math.abs(angle-.14);
            if(score>best){best=score;result={x,z,angle,pitch:-.308};}
        }
        return result;
    }

    // Indexed, one-sided and painted in object space. All the relief fits
    // above the carpet trim and below the trail, 46 mm off the stone.
    function casting(T){
        const positions=[],colors=[],faces=[],tint=new T.Color();
        function vertex(x,y,z,color,value=1){
            positions.push(x,y,z);
            tint.setHex(color).convertSRGBToLinear();
            colors.push(tint.r*value,tint.g*value,tint.b*value);
            return positions.length/3-1;
        }
        // Convex inlays, always facing up when seen across the floor.
        function stamp(y,color,points){
            const a=positions.length/3;
            for(const [x,z,v] of points)vertex(x,y,z,color,v);
            const [[x,z],[u,w],[s,t]]=points;
            const up=(w-z)*(s-x)>(u-x)*(t-z);
            for(let i=2;i<points.length;i++){
                if(up)faces.push(a,a+i-1,a+i);
                else faces.push(a,a+i,a+i-1);
            }
        }
        function disc(x,z,profile,n=24,scallop=false){
            let previous;
            for(const [r,y,color] of profile){
                const base=positions.length/3;
                if(!r)vertex(x,y,z,color);
                for(let i=0;i<n;i++){
                    const a=2*pi*i/n,bump=scallop?.933+.067*Math.cos(a*8):1;
                    if(r)vertex(x+r*Math.cos(a)*bump,y,z+r*Math.sin(a)*bump,
                        color,.84+.26*Math.cos(2*a+.87)+.095*Math.sin(5*a));
                    if(previous===undefined)continue;
                    const next=(i+1)%n;
                    if(r)faces.push(previous+i,base+i,base+next,previous+i,base+next,previous+next);
                    else faces.push(previous+i,base,previous+next);
                }
                previous=base;
            }
        }
        function finish(group,label){
            const geometry=new T.BufferGeometry();
            geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
            geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
            geometry.setIndex(faces);
            geometry.computeBoundingSphere();
            const m=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
            m.name=label;
            m.userData.noBatch=true;
            m.matrixAutoUpdate=false;
            group.add(m);
            return m;
        }
        return {stamp,disc,finish,vertex,faces};
    }

    function flange({disc,stamp},wet){
        // Repeat DiscoveryModel.pump's 215 mm rim and eight bolt holes.
        const x=-socket;
        disc(x,0,[[.428,.02,black],[.397,.025,iron],[.37,.027,rust],[.348,.034,gold],
            [.275,.034,bronze],[.238,.04,brass],[.215,.036,gold],[.192,.026,ink],[0,.026,wet?teal:blue]]);
        for(let i=0;i<8;i++){
            const a=(i+.5)*pi/4;
            disc(x+.31*Math.sin(a),.31*Math.cos(a),[[.043,.035,rust],[.033,.039,ink],[0,.039,iron]],6);
        }
        // Copper leaf and cut enamel. Water catches the light on a return trip.
        stamp(.029,wet?foam:brass,[[x,-.161],[x+.113,.028],[x+.078,.11],[x,.144],[x-.08,.108],[x-.111,.017]]);
        stamp(.031,wet?water:teal,[[x,-.125],[x+.087,.028],[x+.061,.084],[x,.115],[x-.065,.083],[x-.084,.017]]);
        stamp(.033,wet?pearl:foam,[[x-.008,-.081],[x-.049,.055],[x-.072,.018]]);
    }

    function channels({stamp},wet,color,mine){
        for(const s of [-1,1]){
            const strip=(y,t,a,b,w=socket)=>stamp(y,t,[[-w,s*a,.67],[-w,s*b],[w,s*b,.82],[w,s*a]]);
            strip(.013,black,.455,.705);
            strip(.016,color,.458,.677);
            strip(.018,ink,.49,.637);
            strip(.02,wet?water:iron,.514,.622);
            strip(.023,brass,.46,.483);
            strip(.022,bronze,.646,.674);
            for(const d of [-1,1]){
                const x=socket*d;
                stamp(.015,ink,[[x-.193,0],[x+.193,0],[x+.178,s*.57],[x+.062,s*.705],[x-.105,s*.705],[x-.178,s*.57]]);
                stamp(.017,bronze,[[x-.13,0],[x+.13,0],[x+.117,s*.54],[x+.058,s*.65],[x-.118,s*.65]]);
                stamp(.019,wet?teal:color,[[x-.086,0],[x+.084,0],[x+.061,s*.56],[x-.086,s*.56]]);
                if(wet)stamp(.021,foam,[[d*.08,.539*s],[d*.59,.57*s],[d*.29,.549*s]]);
            }
            for(let j=-3;j<=3;j++){
                const x=.293*j;
                if(mine||Math.abs(j)===3){
                    stamp(.024,mine?steel:brass,[[x-.051,s*.465],[x+.044,s*.465,.68],[x+.044,s*.671],[x-.051,s*.671]]);
                }else{
                    stamp(.024,color,[[x-.074,s*.568],[x,.48*s],[x+.074,s*.568],[x,.656*s]]);
                    stamp(.026,j%2?gold:teal,[[x-.043,s*.568],[x,.515*s],[x+.043,s*.568],[x,.621*s]]);
                }
            }
        }
    }

    function grate({stamp},wet,ore){
        const x=socket;
        function slab(y,t,w,h){
            stamp(y,t,[[x-w,-h,.75],[x+w,-h],[x+w,h,.79],[x-w,h]]);
        }
        slab(.021,ink,.432,.48);
        slab(.023,steel,.391,.462);
        slab(.025,iron,.364,.429);
        slab(.027,wet?teal:black,.312,.382);
        for(let i=-2;i<=2;i++){
            const z=i*.145;
            const bar=(a,b,shift=0)=>{
                stamp(.029,steel,[[x+a,z-.033],[x+a,z+.042,.42],[x+b,z+.042+shift,.42],[x+b,z-.033+shift]]);
                stamp(.03,0xb6b9b6,[[x+a,z-.033],[x+a,z-.016],[x+b,z-.016+shift],[x+b,z-.033+shift]]);
            };
            if(i===0){bar(-.33,-.174,.052);bar(.142,.33,-.034);}
            else bar(-.33,.33);
        }
        // Slivers of the vein fan out of the bent iron.
        for(const [u,v,h] of [[.143,.286,-.112],[-.133,-.287,-.107],[0,-.033,-.334]]){
            const a=x+u,b=x+v;
            stamp(.034,rust,[[a-.119,.123],[a,.227],[a+.094,.115],[b,h]]);
            stamp(.036,ore,[[a-.119,.123],[a,.227],[b,h]]);
            stamp(.038,gold,[[a-.119,.123],[a-.051,.119],[b,h]]);
        }
    }

    function gauge({stamp,disc},wet,color){
        const x=socket;
        disc(x,0,[[.437,.02,ink],[.406,.024,bronze],[.374,.028,gold],[.349,.028,brass],
            [.322,.026,ink],[.299,.025,0xe5c9a1],[0,.025,pearl]]);
        const dial=(a,r)=>[x+Math.sin(a)*r,-Math.cos(a)*r];
        for(let j=-5;j<=5;j++){
            const a=.437*j;
            stamp(.028,j===5?rust:iron,[dial(a-.065,.273),dial(a+.065,.273),dial(a+.062,j%2?.191:.232),dial(a-.062,j%2?.191:.232)]);
        }
        const hand=wet?.9:-1.83;
        stamp(.03,0xb43532,[dial(hand,.245),dial(hand+pi/2,.039),dial(hand-pi/2,.039)]);
        disc(x,0,[[.069,.032,iron],[.045,.036,gold],[0,.036,brass]],10);
        stamp(.029,color,[[x-.102,.16],[x,.105],[x+.102,.16],[x,.251]]);
    }

    function basin({stamp,disc},color){
        const x=socket;
        disc(x,0,[[.449,.02,ink],[.422,.027,bronze],[.384,.03,gold],[.351,.027,blue],[0,.025,ink]],40,true);
        for(let i=0;i<8;i++){
            const a=i*pi/4;
            const point=(r,t)=>[x+r*Math.cos(a)-t*Math.sin(a),r*Math.sin(a)+t*Math.cos(a)];
            stamp(.03,i%2?color:teal,[point(.182,0),point(.256,-.084),point(.354,0),point(.256,.084)]);
            stamp(.031,i%2?0xc697db:foam,[point(.245,0),point(.256,-.038),point(.327,0)]);
        }
        // A bell on blue tile, matching the chest lining.
        disc(x,.135,[[.053,.03,bronze],[0,.03,brass]],9);
        stamp(.034,brass,[[x-.155,.122],[x-.094,-.071],[x-.048,-.117],[x+.046,-.117],[x+.09,-.071],[x+.155,.122]]);
        stamp(.035,gold,[[x-.179,.124],[x-.134,.076],[x+.134,.076],[x+.179,.124]]);
        stamp(.036,pearl,[[x-.042,-.088],[x-.078,.055],[x-.029,.048]]);
        disc(x,-.128,[[.039,.035,gold],[0,.035,brass]],8);
    }

    function build(T,group,chest,heritage,main){
        const kind=chest.room.kind;
        if(!Object.hasOwn(styles,kind))return;
        const [name,color]=styles[kind],works=heritage?.works;
        const wet=works?.includes(0)||works?.includes(1);
        const mine=kind==='mine'||kind==='gallery',art=casting(T);
        channels(art,wet,color,mine);
        flange(art,wet);
        if(mine)grate(art,wet,kind==='mine'?0xf68942:0x72bdb8);
        else if(kind==='cistern'||kind==='foundry')gauge(art,wet,color);
        else basin(art,color);
        main?.draw(art,chest,wet);
        return art.finish(group,name);
    }
    return {build,view};
});
