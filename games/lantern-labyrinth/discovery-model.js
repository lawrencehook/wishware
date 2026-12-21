// Portable echoes of Bellwick's five projects. Facing +Z and centered on
// the origin, each owns one mesh, geometry and material for a single reveal.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./heritage-town'));
    else root.DiscoveryModel=factory(root.HeritageTown);
})(typeof globalThis==='undefined'?this:globalThis,function(Town){
    'use strict';
    const names=['Brass pump','Copper screw','Weaver’s loom','Keystone','Bell seal'];
    const pi=Math.PI,tau=2*pi,sides=[-1,1];
    const dark=0x382137,oak=0x975237,bronze=0xba642c,brass=0xf6a83f,gold=0xffdf79,
        ivory=0xffe7be,teal=0x138478,jade=0x5fcdb0,water=0x64f8ff,red=0xcc3939;

    function tools(T,a){
        function lathe(color,profile){
            const path=profile.map(([r,y])=>new T.Vector2(r,y));
            a.dab(new T.LatheGeometry(path,24),color,0,0,0,1,1,1);
        }
        function curve(color,radius,path,steps=12){
            const line=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)));
            a.dab(new T.TubeGeometry(line,steps,radius,8,false),color,0,0,0,1,1,1);
        }
        function wedge(color,top,bottom,h,d,y,z){
            const shape=new T.Shape();
            shape.moveTo(-bottom,-h);shape.lineTo(-top,h);
            shape.lineTo(top,h);shape.lineTo(bottom,-h);shape.closePath();
            const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelSize:.017,bevelThickness:.017,bevelSegments:1});
            a.dab(geo,color,0,y,z-d*.5,1,1,1);
        }
        function jewel(color,x,y,z,size,side=1){
            a.box(bronze,x,y,z,size,size,.035,0,0,pi/4);
            a.box(gold,x,y,z+side*.016,size*.89,size*.89,.023,0,0,pi/4);
            a.dab('leaf',color,x,y,z+side*.029,size,size,.083);
        }
        return {lathe,curve,wedge,jewel};
    }

    function pump(T,{lathe,round,ring,strut,dab,curve,jewel}){
        // A turned brass foot, verdigris barrel and a bent wooden lever.
        lathe(brass,[[0,-.49],[.215,-.49],[.215,-.436],[.16,-.412],[.112,-.344],[.112,.285],[0,.285]]);
        round(teal,0,-.093,0,.143,.527,'drum');
        for(const y of [-.355,-.269,.09,.167])round(y===.09?bronze:brass,0,y,0,.16,.045,'drum');
        ring(gold,0,-.429,0,.196,true);
        for(let i=0;i<8;i++){
            const angle=(i+.5)*tau/8,x=Math.sin(angle),z=Math.cos(angle);
            dab('bud',bronze,x*.211,-.463,z*.211,.033,.033,.033);
            if(i%2===0)dab('bud',gold,x*.159,.167,z*.159,.029,.029,.029);
        }
        for(const side of sides)jewel(water,0,-.091,side*.139,.132,side);
        lathe(bronze,[[0,.18],[.168,.18],[.167,.255],[.123,.313],[.09,.34],[.077,.416],[0,.416]]);
        round(gold,0,.259,0,.165,.026,'drum');
        curve(brass,.055,[[-.087,.167,0],[-.233,.167,0],[-.333,.107,0],[-.366,.007,0]]);
        round(gold,-.366,.009,0,.076,.062);
        round(dark,-.366,-.024,0,.05,.012);
        dab('orb',water,-.366,-.125,0,.092,.102,.092);
        round(water,-.366,-.085,0,.045,.099,'peak');
        curve(brass,.038,[[0,.413,0],[.161,.421,0],[.306,.334,0],[.397,.105,0],[.421,.006,0]]);
        strut(oak,.39,.138,0,.451,-.12,0,.105,'pole');
        for(const k of [0,1,2])strut(bronze,.403+k*.014,.083-k*.059,0,.408+k*.014,.063-k*.059,0,.112,'pole');
        dab('orb',gold,.452,-.123,0,.111,.08,.111);
        dab('pole',teal,0,.42,0,.158,.224,.158,pi/2);
        for(const side of sides)dab('bud',gold,0,.42,side*.11,.099,.099,.063);
    }

    function screw(T,{round,strut,dab,box}){
        // Continuous auger flights. Separate faces keep a bright edge along
        // the spiral, even if the reveal is viewed nearly side-on.
        const upper=[],lower=[],edge=[];
        function section(i){
            const t=i/72,angle=tau*(3*t+.125);
            const point=(r,y)=>[r*Math.sin(angle),-.375+.7*t+y,r*Math.cos(angle)];
            return [point(.076,0),point(.226,.018),point(.226,-.031),point(.076,-.049)];
        }
        function quad(vertices,a,b,c,d){vertices.push(...a,...b,...c,...c,...d,...a)}
        let prev=section(0);
        quad(edge,prev[3],prev[2],prev[1],prev[0]);
        for(let i=1;i<=72;i++){
            const next=section(i);
            quad(upper,prev[0],prev[1],next[1],next[0]);
            quad(edge,prev[1],prev[2],next[2],next[1]);
            quad(lower,prev[2],prev[3],next[3],next[2]);
            prev=next;
        }
        quad(edge,...prev);
        for(const [vertices,tint] of [[upper,0xf17438],[lower,0x9e4026],[edge,gold]]){
            const geo=new T.BufferGeometry();
            geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
            geo.computeVertexNormals();
            dab(geo,tint,0,0,0,1,1,1);
        }
        round(0x8e3122,0,-.005,0,.083,.9,'drum');
        for(const side of sides){
            round(teal,0,-.033+side*.407,0,.119,.077,'drum');
            round(brass,0,-.033+side*.453,0,.134,.037,'drum');
            round(jade,0,-.033+side*.375,0,.118,.019,'drum');
        }
        round(bronze,0,.477,0,.061,.102);
        box(brass,.142,.516,0,.364,.05,.099);
        strut(oak,.281,.515,-.044,.306,.609,.182,.087,'pole');
        dab('bud',teal,.306,.609,.182,.113,.109,.097);
        dab('bud',gold,0,.545,0,.076,.048,.076);
        round(brass,0,-.529,0,.061,.058);
        dab('leaf',jade,0,-.59,0,.114,.132,.114);
    }

    function loom(T,{round,box,strut,dab}){
        const indigo=0x464084;
        for(const side of sides){
            const x=side*.425;
            box(oak,x,0,0,.079,.923,.091);
            box(dark,x,-.455,0,.141,.096,.43);
            strut(bronze,x,-.429,.179,x,-.148,0,.052);
            round(brass,x,.467,0,.068,.062);
            dab('bud',gold,x,.509,0,.091,.103,.091);
            for(const y of [-.339,.41]){
                strut(brass,x,y,0,x+side*.099,y,0,.117,'pole');
                dab('pole',gold,x,y,0,.093,.139,.093,pi/2);
            }
        }
        for(const y of [-.339,.41])strut(bronze,-.424,y,0,.424,y,0,.097,'pole');
        for(let i=-7;i<=7;i++)box(i%3?ivory:brass,i*.045,.257,.016,.014,.279,.023);
        strut(dark,-.356,.182,.05,.356,.182,.05,.046);
        dab('bud',red,.028,.242,.053,.391,.111,.079,0,0,.061);
        box(brass,.025,.242,.094,.096,.058,.021);
        box(indigo,0,-.118,.023,.706,.51,.073);
        // Same off-center scorch and cream patchwork as the guild's quilt.
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
            const tint=i===-1&&j===-1?dark:(i+j)%2?ivory:red;
            box(tint,i*.155,-.118+j*.145,.023,.144,.136,.083);
        }
        for(const side of sides){
            box(gold,0,-.118,side*.043+.023,.091,.091,.018,0,0,pi/4);
            for(let i=-1;i<=1;i++)box(jade,side*.287,-.118+i*.143,.023,.063,.063,.084,0,0,pi/4);
        }
        for(let i=-6;i<=6;i++)box(i%2?ivory:brass,i*.051,-.397,.054,.021,.082,.021);
    }

    function keystone(T,{wedge,box,strut,dab,curve,jewel}){
        const blue=0x214c88,stone=0x92a6cc;
        wedge(stone,.395,.221,.41,.364,0,0);
        wedge(blue,.398,.382,.042,.393,.372,0);
        wedge(brass,.413,.391,.021,.421,.443,0);
        wedge(brass,.248,.22,.031,.396,-.396,0);
        for(const side of sides){
            const z=side*.214;
            for(const dir of sides){
                strut(bronze,dir*.342,.347,z,dir*.194,-.37,z,.034);
                dab('bud',gold,dir*.292,.357,z,.071,.071,.055);
                dab('bud',gold,dir*.159,-.373,z,.064,.064,.06);
            }
        }
        // The arch in the inset repeats the silhouette of the crossing.
        wedge(blue,.289,.146,.287,.036,0,.197);
        curve(gold,.025,[[-.152,-.257,.243],[-.183,-.015,.243],[-.139,.135,.243],
            [0,.185,.243],[.139,.135,.243],[.183,-.015,.243],[.152,-.257,.243]],22);
        jewel(water,0,-.011,.238,.139);
        box(brass,0,.153,.269,.096,.119,.046);
        // A thumbprint is pressed into a lead tablet on the reverse.
        dab('drum',blue,0,-.007,-.203,.412,.056,.511,pi/2);
        for(let i=0;i<4;i++){
            const r=.066+i*.031;
            curve(i%2?ivory:brass,.012,[[-r,-r,-.242],[-r,.047,-.242],[0,r*1.28,-.242],
                [r,.041,-.242],[r*.841,-r*1.12,-.242]]);
        }
    }

    function seal(T,{lathe,round,ring,dab,curve,jewel}){
        const violet=0x713f8e;
        // Turn the inside lip as well so the clapper reads from below.
        lathe(brass,[[0,.193],[.164,.13],[.22,-.122],[.332,-.289],[.389,-.289],
            [.397,-.226],[.324,-.174],[.263,-.037],[.223,.176],[.163,.276],[.081,.309],[0,.309]]);
        round(violet,0,.036,0,.257,.157,'drum');
        for(const y of [-.043,.118])round(gold,0,y,0,.268,.026,'drum');
        ring(bronze,0,-.192,0,.361,true);
        ring(gold,0,-.237,0,.409,true);
        ring(bronze,0,.227,0,.204,true);
        round(dark,0,-.237,0,.037,.28);
        dab('orb',bronze,0,-.371,0,.177,.161,.177);
        round(gold,0,-.383,0,.087,.021);
        for(const side of sides){
            jewel(red,0,.037,side*.259,.147,side);
            for(const dir of sides)dab('leaf',gold,dir*.183,.037,side*.181,.082,.112,.082);
        }
        round(bronze,0,.32,0,.119,.056);
        dab(new T.TorusGeometry(.101,.024,6,24),gold,0,.438,0,1,1,1);
        curve(red,.031,[[-.059,.352,.021],[-.152,.418,.011],[-.247,.349,.019],[-.31,.218,.04]]);
        round(brass,-.31,.211,.04,.046,.046);
        round(red,-.31,.135,.04,.059,.13,'peak');
    }

    const sculpt=[pump,screw,loom,keystone,seal];
    function build(T,index){
        if(!Number.isInteger(index)||!sculpt[index])throw RangeError('Unknown Bellwick discovery');
        const material=new T.MeshLambertMaterial({vertexColors:true,emissive:0x241309});
        const a=Town.brush(T,material),holder=new T.Group();
        try{
            sculpt[index](T,Object.assign(a,tools(T,a)));
            const mesh=a.cast(holder,names[index],0,0,0,true);
            holder.remove(mesh);
            mesh.receiveShadow=false;
            const geo=mesh.geometry;
            if(index===1)geo.rotateZ(-.38);
            geo.center();
            const bounds=geo.boundingBox.getSize(new T.Vector3());
            const scale=Math.min(.65/bounds.x,.612/bounds.y);
            geo.scale(scale,scale,scale);
            return mesh;
        }finally{a.finish()}
    }
    return {build};
});
