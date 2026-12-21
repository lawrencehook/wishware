/* Five discoveries and three optional council sites in Bellwick. One baked
   draw per site, plus a moving part where needed. All positions are in
   town units, with the front of a building facing local positive Z. */
(function(root){
'use strict';
const pi=Math.PI, tau=2*pi, sides=[-1,1];
const oak=0xa46846, bark=0x563533, beam=0x794337, birch=0xedb568, bronze=0xc18041, gold=0xffc464,
      ink=0x24344b, teal=0x218279, jade=0x5fcdb0, tile=0x266074, brick=0xba5436, rose=0xf37b56,
      pearl=0xffe7be, clay=0xe1ad77, grey=0x897674, sand=0xc6a999, slate=0x59576a, water=0x32c4bd,
      foam=0xa8fff3, amber=0xffdf79;
const sites=[
    {x:17.4,z:24.4,yaw:.44,height:1.55,view:{x:22.7,z:30.7},names:['Public cistern','Mill wheel']},
    {x:38,z:44,yaw:-.14,height:1.28,view:{x:36.8,z:49.9},names:['Barley terraces','High orchard']},
    {x:29.6,z:10.68,yaw:-.26,height:1.44,view:{x:26.4,z:15.2},names:['Weaving workshop','Weavers’ guild']},
    {x:44,z:24.3,yaw:0,height:1.05,view:{x:37.6,z:27.7},names:['Public bridge','Toll crossing']},
    {x:45,z:17,yaw:.11,height:1.96,view:{x:44.5,z:22.9},names:['Records hall','River ward']},
    {x:41.55,z:34.61,yaw:1.55,height:2.26,view:{x:47.87,z:33.23},names:['Lantern bakery','Sawmill']},
    {x:55.45,z:31.29,yaw:-1.44,height:2.42,view:{x:48.55,z:29.76},names:['Trade road','Deep well']},
    {x:16.8,z:46.3,yaw:1.49,height:2.32,view:{x:23.4,z:44.76},names:['Grain reserve','Night fair']}
];

// The same shapes form every beam, tile and lamp. Store their transformed
// normals and pigment directly in the site's vertex arrays at build time.
function brush(T,material){
    const templates=new Map(),tints=new Map();
    const p=new T.Vector3(),n=new T.Vector3(),unitY=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
    let points=[],normals=[],colors=[],faces=[];
    function paint(hex){
        if(!tints.has(hex))tints.set(hex,new T.Color(hex).convertSRGBToLinear());
        return tints.get(hex);
    }
    function dab(form,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0){
        if(!templates.has(form)){
            const shape=form.isBufferGeometry?form:
                form==='box'?new T.BoxGeometry():
                form==='bud'?new T.IcosahedronGeometry(.5,0):
                form==='orb'?new T.SphereGeometry(.5,8,5):
                form==='smallRing'?new T.TorusGeometry(.48,.022,4,14):
                form==='ring'?new T.TorusGeometry(.48,.022,5,24):
                form==='cord'?new T.TorusGeometry(.49,.010,4,24):
                form==='leaf'?new T.OctahedronGeometry(.5,0):
                form==='peak'?new T.ConeGeometry(.5,1,8):
                new T.CylinderGeometry(.5,.5,1,form==='drum'?20:8);
            templates.set(form,shape);
        }
        const shape=templates.get(form),{position,normal}=shape.attributes,base=points.length/3;
        const paintColor=paint(tint);
        if(rx!==null)q.setFromEuler(e.set(rx,ry,rz,'YXZ'));
        for(let i=0;i<position.count;i++){
            p.fromBufferAttribute(position,i);
            const shade=1+.18*p.y+.065*p.x+.025*p.z;
            p.set(p.x*w,p.y*h,p.z*d).applyQuaternion(q);
            points.push(x+p.x,y+p.y,z+p.z);
            n.fromBufferAttribute(normal,i);
            n.set(n.x/w,n.y/h,n.z/d).normalize().applyQuaternion(q);
            normals.push(n.x,n.y,n.z);
            // Tint the lower edge towards twilight. Enamel and lamp glass
            // catch the sun even when light graphics has disabled shadows.
            const light=tint===amber||tint===foam?2.55:1.45;
            const weight=shade*light*(.84+.16*n.y+.14*Math.min(1,Math.max(0,y+p.y)));
            colors.push(paintColor.r*weight,paintColor.g*weight,paintColor.b*weight);
        }
        if(shape.index)for(const j of shape.index.array)faces.push(base+j);
        else for(let j=0;j<position.count;j++)faces.push(base+j);
    }
    // A thin panel has a painted underside. Bake both faces instead of
    // switching the material on every spoke, pennant and canopy panel.
    function panel(tint,a,b,c,d){
        const rgb=paint(tint),base=points.length/3;
        v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
        n.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
        n.crossVectors(v,n).normalize();
        const corners=d?[a,b,c,d]:[a,b,c];
        for(const dir of [1,-1]){
            for(const [x,y,z,weight=1] of corners){
                points.push(x,y,z);
                normals.push(dir*n.x,dir*n.y,dir*n.z);
                const k=weight*(dir===1?1.54:1.21);
                colors.push(k*rgb.r,k*rgb.g,k*rgb.b);
            }
        }
        const back=base+corners.length;
        faces.push(base,base+1,base+2,back,back+2,back+1);
        if(d)faces.push(base,base+2,base+3,back,back+3,back+2);
    }
    const box=(...args)=>dab('box',...args);
    const round=(t,x,y,z,r,h,form='pole')=>dab(form,t,x,y,z,2*r,h,2*r);
    const ring=(t,x,y,z,r,flat=false,thin=false)=>dab(r<.36?'smallRing':thin?'cord':'ring',t,x,y,z,2*r,2*r,2*r,flat?pi/2:0);
    function strut(tint,x1,y1,z1,x2,y2,z2,width,form='box'){
        v.set(x2-x1,y2-y1,z2-z1);
        const height=v.length();
        q.setFromUnitVectors(unitY,v.normalize());
        dab(form,tint,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,width,height,width,null);
    }
    function cast(parent,name,x=0,y=0,z=0,moving=false){
        const geo=new T.BufferGeometry();
        for(const [key,array] of [['position',points],['normal',normals],['color',colors]])geo.setAttribute(key,new T.Float32BufferAttribute(array,3));
        geo.setIndex(faces);
        geo.computeBoundingSphere();
        const mesh=new T.Mesh(geo,material);
        mesh.position.set(x,y,z);
        mesh.name=name;
        mesh.castShadow=!moving;
        mesh.receiveShadow=true;
        mesh.userData.noBatch=true;
        parent.add(mesh);
        points=[];normals=[];colors=[];faces=[];
        return mesh;
    }
    return {dab,box,round,ring,strut,cast,panel,finish(){for(const g of templates.values())g.dispose()}};
}
function architecture(art){
    const {dab,box,round,strut}=art;
    // The quilt with the scorched patch from the buried loom can be seen
    // drying between the river ward's two houses once the family moves in.
    function quilt(x,y,z,side){
        box(teal,x,y,z,.893,.881,.045);
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
            const tint=i===-1&&j===-1?bark:(i+j)%2?pearl:brick;
            box(tint,x+i*.26,y+j*.26,z+side*.027,.24,.24,.021);
        }
        box(amber,x,y,z+side*.044,.155,.155,.023,0,0,pi/4);
        for(const dir of sides)box(birch,x+dir*.303,y+.439,z,.043,.118,.086);
    }
    function lantern(x,y,z,bracket=0){
        if(bracket){
            box(bronze,x,y+.437,z-bracket*.5,.053,.058,bracket+.035);
            strut(beam,x,y+.241,z-bracket,x,y+.437,z-.056,.044);
        }
        round(ink,x,y-.22,z,.155,.065);
        round(amber,x,y,z,.135,.37);
        for(const dx of sides)for(const dz of sides)box(bronze,x+dx*.097,y,z+dz*.097,.025,.4,.025);
        round(bronze,x,y+.28,z,.22,.22,'peak');
        round(gold,x,y+.4,z,.04,.1);
    }
    function crest(x,y,z,tint,size){
        box(bronze,x,y,z,size,size,.065,0,0,pi/4);
        box(tint,x,y,z+.04,.76*size,.76*size,.04,0,0,pi/4);
        box(amber,x,y,z+.07,.21*size,.44*size,.04,0,0,pi/4);
    }
    function roof(x,y,z,w,d,angle,colors){
        const length=w*.5/Math.cos(angle),rise=Math.tan(angle)*w*.5;
        for(const side of sides){
            const left=x+side*w*.25;
            box(bark,left,y+rise*.5,z,length+.09,.15,d,0,0,-side*angle);
            for(let i=0;i<6;i++){
                const f=(i+.5)/6;
                box(colors[i%3],x+side*w*.5*f,y+rise*(1-f)+.09,z,length/6+.064,.085,d+.035,0,0,-side*(angle-.075));
            }
            for(const face of sides)box(gold,left,y+rise*.5,z+face*(d/2+.035),length+.18,.115,.09,0,0,-side*angle);
            box(beam,x+side*w*.5,y-.05,z,.115,.16,d+.17);
        }
        box(bronze,x,y+rise+.11,z,.15,.19,d+.3);
        for(const face of sides)dab('bud',gold,x,y+rise+.12,z+face*(d/2+.17),.23,.34,.24);
    }
    function windowPane(x,y,z,w,h,face=1){
        box(bark,x,y,z,w+.12,h+.12,.13);
        box(amber,x,y,z+face*.075,w,h,.045);
        box(beam,x,y,z+face*.11,.06,h,.045);
        box(beam,x,y+.09,z+face*.11,w,.06,.045);
        box(oak,x,y-h*.5-.085,z+face*.06,w+.25,.11,.25);
    }
    function sack(x,y,z,color){
        dab('orb',color,x,y+.31,z,.54,.67,.47);
        round(beam,x,y+.59,z,.107,.045);
        round(color,x,y+.64,z,.137,.105);
        strut(0xb38544,x-.05,y+.6,z,x+.16,y+.52,z+.13,.03);
    }
    // The same hand-painted teapot appears by the tea seller on the
    // north bridge rail and underneath the night fair's stars.
    function tea(x,y,z){
        dab('orb',jade,x,y+.117,z,.36,.278,.31);
        round(teal,x,y+.243,z,.112,.048);
        round(bronze,x,y+.284,z,.036,.052);
        strut(teal,x-.121,y+.11,z,x-.274,y+.208,z,.071,'pole');
        art.ring(gold,x+.16,y+.14,z,.105);
        for(const side of sides){
            round(pearl,x+side*.372,y+.054,z,.079,.108);
            round(bark,x+side*.372,y+.111,z,.065,.009);
        }
    }
    // Turn a sequence of radii into the folds of cloth or a conical roof.
    // Radius, height, brightness. The lowest ring can be scalloped.
    function canopy(x,z,ratio,steps,rings,tints,drop=0){
        function point(i,j){
            const [r,y,light]=rings[j],a=i*tau/steps;
            return [x+r*Math.sin(a),y-(j===0&&i%2?drop:0),z+r*ratio*Math.cos(a),light];
        }
        for(let i=0;i<steps;i++){
            for(let j=1;j<rings.length;j++){
                art.panel(tints[i%tints.length],point(i,j-1),point(i+1,j-1),point(i+1,j),point(i,j));
            }
        }
    }
    return {lantern,crest,roof,windowPane,sack,quilt,canopy,tea};
}

// The same brass pump feeds either a public basin or a working water wheel.
function waterworks(a,mill,solid,animate){
    const {box,round,ring,dab,strut,lantern,crest,roof,sack}=a;
    const tiles=[teal,tile,0x307a75];
    if(!mill){
        solid(0,0,2.88,3.3,2.88,'fountain');
        round(slate,0,.102,0,1.44,.218,'drum');
        round(grey,0,.25,0,1.32,.17,'drum');
        round(teal,0,.52,0,1.19,.56,'drum');
        for(let i=0;i<18;i++){
            const angle=i*tau/18,x=Math.sin(angle),z=Math.cos(angle);
            box(i%3?grey:sand,x*1.21,.48,z*1.21,.395,.39,.16,0,angle);
            box(i%2?pearl:sand,x*1.21,.83,z*1.21,.425,.16,.26,0,angle);
            box(i%3?jade:amber,x*1.297,.48,z*1.297,.16,.16,.039,0,angle,pi/4);
        }
        for(const y of [.25,.7])ring(bronze,0,y,0,1.343,true,true);
        round(water,0,.785,0,1.09,.035,'drum');
        // Kit's bucket and the little brass tap made by Bram's apprentice.
        strut(bronze,0,.609,1.224,0,.609,1.58,.098,'pole');
        round(gold,0,.564,1.58,.073,.14);
        round(bronze,0,.686,1.441,.024,.161);
        box(gold,0,.765,1.441,.235,.05,.059);
        round(oak,0,.159,1.58,.192,.317);
        for(const y of [.061,.291])round(ink,0,y,1.58,.199,.034);
        round(water,0,.324,1.58,.167,.018);
        for(const side of sides){
            const x=side*.99;
            round(bark,x,1.67,-.25,.117,2.19);
            for(const y of [1.03,2.31,2.56])round(bronze,x,y,-.25,.17,.09);
            strut(oak,x,2.2,-.25,x-side*.52,2.67,-.25,.115);
            lantern(side*1.15,2.095,.41);
            strut(amber,side*1.15,2.45,.41,side*1.15,2.72,.41,.024);
        }
        box(beam,0,2.695,-.25,2.8,.21,.23);
        roof(0,2.69,-.3,2.96,1.97,.39,tiles);
        crest(0,2.8,.71,teal,.47);
        round(teal,0,1.24,-.42,.235,1.2);
        for(const y of [.95,1.41,1.775])round(gold,0,y,-.42,.269,.08);
        dab('orb',bronze,0,1.87,-.42,.59,.54,.59);
        round(amber,0,2.18,-.42,.16,.43,'peak');
        for(const s of sides){
            strut(bronze,0,1.84,-.42,s*.45,1.84,.025,.14,'pole');
            strut(gold,s*.45,1.84,.025,s*.45,1.73,.025,.17,'pole');
            strut(water,s*.45,1.73,.025,s*.45,.786,.025,.086,'pole');
            ring(foam,s*.45,.81,.025,.18,true);
            ring(jade,s*.45,.81,.025,.32,true,true);
        }
        animate('Cistern · falling beads',0,0,0,()=>{
            for(const s of sides)for(let j=0;j<7;j++)
                dab('bud',foam,s*.45,.798+j*.153,.055,.055,.085,.05);
        },(mesh,time)=>mesh.position.y=-(time*.876%.153));
        return;
    }
    solid(0,0,3.08,3.36,2.56);
    box(slate,0,.15,0,3.06,.335,2.3);
    box(clay,-.49,1.52,-.33,1.93,2.4,1.61);
    for(const side of sides){
        const x=-.49+side*.89;
        for(const z of [-1.086,.436])box(bark,x,1.46,z,.16,2.54,.15);
        strut(beam,-.49,1.1,.51,x,.42,.51,.14);
    }
    box(beam,-.49,1.16,.49,1.96,.14,.14);
    a.windowPane(-.86,1.85,.504,.67,.87);
    a.windowPane(-.49,1.76,-1.142,.81,.816,-1);
    for(const side of sides){
        strut(beam,-.49,.474,-1.147,-.49+side*.894,1.25,-1.147,.107);
        strut(beam,-1.465,1.81,-.33,-1.465,.87,-.33+side*.791,.112);
    }
    box(oak,-1.457,1.87,-.33,.112,.136,1.692);
    for(let i=0;i<7;i++)box(oak,-.49,2.76+i*.086,-.33,1.93-.25*i,.1,1.55);
    roof(-.49,2.63,-.33,2.62,2.11,.52,[brick,0x9f4237,0xc76138]);
    box(bark,.8,1.5,-.59,1.27,2.5,.48);
    box(water,.698,.34,.56,1.6,.075,1.19);
    for(const side of sides)box(oak,.721+side*.795,.394,.54,.095,.21,1.228);
    box(beam,.72,.44,1.13,1.7,.25,.11);
    strut(bronze,.59,1.49,-.65,.59,1.49,1.18,.29,'pole');
    // A cantilevered millrace pours onto the right-hand paddles.
    for(const side of sides)box(oak,1.33+side*.157,2.7,.21,.057,.25,1.4);
    box(bronze,1.33,2.61,.21,.315,.07,1.4);
    box(water,1.33,2.693,.21,.26,.07,1.4);
    box(water,1.33,2.417,.885,.258,.55,.067);
    lantern(-1.348,1.49,.71,.255);
    sack(-.65,.31,.81,clay);sack(-1.1,.31,.95,pearl);
    animate('Mill · oak waterwheel',.59,1.49,.804,()=>{
        const r=1.014;
        for(const z of [-.24,.24]){
            ring(bark,0,0,z,r);
            ring(bronze,0,0,z,r*.912,false,true);
        }
        for(let i=0;i<14;i++){
            const theta=i*tau/14,c=Math.cos(theta),s=Math.sin(theta);
            box(i%2?oak:birch,c*r,s*r,0,.24,.07,.57,0,0,theta);
            if(i%2)strut(beam,0,0,.14,c*r*.956,s*r*.956,.14,.113);
            dab('bud',gold,c*r*.956,s*r*.956,.261,.075,.075,.05);
        }
        dab('pole',bronze,0,0,.242,.42,.25,.42,pi/2);
        crest(0,0,.389,teal,.239);
    },(mesh,time)=>mesh.rotation.z=-time*.486);
}

function hillside(a,orchard,solid){
    const {box,round,dab,strut,ring}=a;
    // Low walled beds with visible spillways between terraces.
    const soil=0x643e35;
    solid(0,0,4.55,orchard?1.35:1.24,2.87);
    for(let i=0;i<3;i++){
        const z=i-1,h=.63-i*.16;
        box(soil,0,h/2,z,4.4,h,.94);
        for(const side of sides)box(beam,side*2.22,h*.5,z,.09,h,1);
        for(let j=0;j<9;j++){
            const x=j*.5-2;
            box(j%3?sand:grey,x,h*.5,z+.45,.49,h,.115);
            if(!i)box(grey,x,h*.5,-1.45,.49,h,.116);
        }
        box(water,0,h+.009,z-.31,4.22,.036,.141);
        if(orchard)continue;
        for(let j=0;j<20;j++){
            const x=(j-9.5)*.202,lean=.062*Math.sin(i*6+j),height=.49+.12*Math.sin(i*3+j*4);
            const y=h+height;
            strut(0xb39443,x,h,z,x+lean,y,z+.13,.03);
            for(const dir of sides){
                dab('leaf',0xafb04a,x+lean+dir*.063,y-height*.52,z+.11,.15,.39,.119,0,0,-dir*.53);
                dab('bud',j%2?amber:birch,x+lean+dir*.03,y+.018*dir,z+.155,.102,.239,.098,0,0,-dir*.29);
            }
        }
    }
    // Copper lift with a hand crank and an open channel feeding each bed.
    strut(bronze,-2.05,.433,1.26,-2.05,.947,-1.362,.188,'pole');
    round(beam,-2.05,.46,-1.272,.076,.922);
    for(let i=0;i<3;i++){
        const y=.63-i*.16,z=i-1.31;
        round(gold,-2.05,y+.224,z,.131,.124);
        round(water,-2.05,y+.086,z,.056,.175);
    }
    strut(ink,-2.05,.441,1.236,-2.05,.441,1.493,.066);
    strut(gold,-2.05,.441,1.49,-2.05,.842,1.49,.059);
    strut(oak,-2.05,.842,1.49,-2.05,.842,1.68,.084,'pole');
    if(!orchard)return;
    const colors=[0x456f4a,0x94ae47,0x82a847,0x668551];
    for(const dir of sides){
        const x=dir*1.16,z=dir*.24;
        round(beam,x,1.22,z,.158,1.51);
        for(let i=0;i<7;i++){
            const angle=i*2.4,r=i===6?0:.74;
            const bx=x+Math.cos(angle)*r,bz=z+Math.sin(angle)*r,y=2.24+(i===6?.91:.23*Math.cos(i));
            strut(oak,x,1.31,z,bx,y,bz,.105,'pole');
            for(let j=0;j<4;j++){
                const cx=bx+Math.cos(j*1.55)*.31,cz=bz+Math.sin(j*1.55)*.31;
                dab('bud',colors[(j+i)%4],cx,y+j*.085,cz,.895,.73,.849,0,angle,.28);
                if(j%2===0)continue;
                const px=cx+.17*Math.cos(angle),pz=cz+.18*Math.sin(j*1.55),py=y-.403+.151*(j-1);
                strut(beam,px,py+.203,pz,px,py,pz,.024);
                dab('orb',i%3?gold:rose,px,py-.061,pz,.226,.239,.226);
                dab('bud',i%3?gold:rose,px,py+.047,pz,.156,.231,.145);
                dab('leaf',0x6ca258,px+.068,py+.119,pz,.198,.078,.088,0,0,.24);
            }
        }
    }
    round(oak,0,.58,1,.348,.51);
    for(const y of [.42,.76])ring(bark,0,y,1,.359,true);
    for(let i=0;i<8;i++)dab('bud',i%3?amber:rose,.238*Math.sin(i*2.4),.84+i*.009,1+.238*Math.cos(i*2.4),.184,.248,.184);
}

function weaving(a,guild,solid,animate){
    const {box,dab,strut,round,crest}=a;
    const count=guild?2:1,w=guild?3.51:2.79,main=guild?0x434587:brick,trim=guild?jade:gold;
    solid(0,0,w,2.65,1.87);
    for(let i=0;i<7;i++)box(i%3?oak:beam,0,.085,(i-3)*.28,w,.17,.274);
    for(const dir of sides){
        const x=dir*(w*.5-.13);
        box(oak,x,1.381,-.744,.147,2.68,.147);
        box(bark,x,1.223,.81,.113,2.41,.113);
        strut(oak,x,1.9,.81,x,2.65,-.72,.072);
        round(amber,x,2.82,-.744,.095,.31,'peak');
    }
    // Scalloped canopy and a bolt of cloth with a woven chevron.
    for(let j=-4;j<=4;j++){
        const color=j%2?pearl:main,x=j*(w+.18)/9;
        box(color,x,2.637,.034,(w+.17)/9,.067,2.26,.201);
        dab('orb',color,x,2.366,1.121,(w+.16)/9,.31,.086);
    }
    box(bronze,0,2.44,1.12,w+.36,.093,.105);
    box(ink,0,1.343,-.8,w-.18,2.39,.069);
    box(oak,0,2.176,-.858,w-.087,.059,.074);
    a.quilt(0,1.729,-.916,-1);
    for(const y of [.411,.51,.794])box(y===.51?trim:main,0,y,-.845,w-.248,.058,.046);
    for(const dir of sides){
        box(beam,dir*(w*.5-.136),1.471,-.859,.121,2.567,.113);
        for(const y of [1.126,1.544,1.962])box(y===1.544?trim:main,dir*w*.291,y,-.852,.233,.233,.049,0,0,pi/4);
    }
    crest(0,2.419,1.181,main,.34);
    for(let i=0;i<count;i++){
        const x=guild?(i-.5)*1.6:0;
        for(const side of sides){
            box(beam,x+side*.61,1.19,.22,.139,2,.155);
            strut(birch,x+side*.61,.23,.79,x+side*.61,.98,.25,.09);
        }
        for(const y of [.59,1.97])strut(oak,x-.7,y,.22,x+.7,y,.22,.16,'pole');
        for(let j=0;j<19;j++){
            const tint=j%4?pearl:birch;
            box(tint,x+(j-9)*.054,1.586,.289,.021,.777,.025);
        }
        const bolt=i?teal:main;
        box(bolt,x,.834,.306,1.051,.905,.047);
        for(const side of sides){
            box(trim,x+side*.472,.843,.334,.054,.86,.01);
            for(const k of [0,1])strut(pearl,x,.471+k*.142,.343,x+side*.449,.761+k*.142,.343,.04);
        }
        crest(x,.978,.34,trim,.185);
        for(let j=0;j<11;j++)box(pearl,x+(j-5)*.096,.357,.303,.026,.103,.05);
    }
    // Spools of dyed linen.
    for(let j=0;j<5;j++){
        const x=-.73+j*.379,h=.381+.059*(j%2);
        round([rose,jade,amber,pearl,trim][j],x,.17+h*.5,.726,.126,h);
        for(const y of [.21,h+.17])round(beam,x,y,.726,.16,.055);
    }
    animate('Loom · passing shuttle',0,1.45,.39,()=>{
        for(let i=0;i<count;i++){
            const x=guild?(i-.5)*1.6:0;
            dab('bud',birch,x,0,0,.366,.096,.097);
            box(bronze,x,0,.017,.198,.075,.08);
        }
    },(mesh,time)=>mesh.position.x=.35*Math.sin(time*2.39));
}

function crossing(a,toll,solid){
    const {box,round,ring,strut,lantern,roof,dab}=a;
    // A shallow canal remains fordable outside the rails. The opening is
    // wider than the entire meadow path, including its curving approach.
    for(const side of sides){
        const z=side*2.99;
        for(let i=0;i<9;i++){
            const p=i*.31+3.17;
            box(i%2?water:0x339fa4,0,.019,side*p,3.68,.044,.321);
            box(jade,.9*Math.cos(i*3.1),.044,side*p,.32+.31*(i%2),.009,.068,0,.16);
            for(const dir of sides)dab('bud',i%2?grey:slate,dir*1.84,.054,side*p,.39,.24,.57);
        }
        for(let i=-5;i<=5;i++){
            const x=i*.344,zEnd=side*(5.74-.058*Math.abs(i));
            dab('bud',i%2?grey:slate,x,.059,zEnd,.62,.245,.565);
            if(i%3)continue;
            for(const d of sides)dab('leaf',d>0?teal:0x779d5b,x+d*.069,.217,zEnd,.106,.487,.111,0,0,-d*.401);
        }
        solid(0,z,5.91,1.13,.261);
        box(slate,0,.159,z,5.86,.331,.255);
        const height=x=>1.12-.051*x*x;
        for(let i=-6;i<6;i++){
            const x=i*.47,next=x+.47;
            strut(toll?beam:teal,x,height(x),z,next,height(next),z,.122);
            strut(toll?brick:gold,x,height(x)+.08,z,next,height(next)+.08,z,.06);
            const h=height(x+.235);
            box(oak,x+.235,h/2,z,.086,h,.093);
        }
        for(const dir of sides){
            const x=dir*2.84;
            box(beam,x,.59,z,.236,1.18,.245);
            box(bronze,x,1.2,z,.303,.11,.303);
            lantern(x,1.466,z);
        }
    }
    for(let i=-8;i<=8;i++){
        const x=i*.326;
        box(i%2?oak:0xb38157,x,.051,0,.319,.062,5.82);
        for(const dir of sides)box(ink,x,.088,dir*2.716,.071,.021,.071);
    }
    if(!toll){
        for(const side of sides){
            box(teal,0,.711,side*2.9,.68,.812,.073);
            a.crest(0,.715,side*2.9+.042,teal,.353);
        }
        return;
    }
    const z=3.73;
    solid(-1.22,z,1.57,2.75,1.39);
    box(brick,-1.22,.502,z,1.54,1,1.29);
    box(birch,-1.22,1.027,z,1.72,.137,1.63);
    for(const dx of sides)for(const dz of sides)box(beam,-1.22+dx*.671,1.743,z+dz*.531,.117,1.576,.117);
    roof(-1.22,2.477,z,1.92,1.94,.4,[brick,0x9e3735,rose]);
    box(bark,-1.22,2.014,z-.63,1.109,.529,.087);
    for(const dir of sides)box(bronze,-1.22+dir*.314,2.372,z-.63,.046,.354,.046);
    for(const x of [-1.488,-.976]){
        ring(amber,x,2.014,z-.682,.173);
        ring(amber,x,2.014,z-.578,.173);
        box(gold,x,2.014,z-.63,.097,.097,.142,0,0,pi/4);
    }
    for(let i=0;i<4;i++)for(let j=0;j<=i;j++)round(j%2?gold:amber,-1.53+i*.223,1.124+j*.044,z-.411,.097,.045);
}

function district(a,ward,solid){
    const {box,round,strut,lantern,crest,roof,windowPane}=a;
    if(ward){
        strut(beam,-.84,2.842,1.472,.84,2.842,1.472,.045);
        a.quilt(0,2.398,1.472,1);
        for(const side of sides){
            const x=side*2.06,h=side>0?2.79:3.13;
            solid(x,0,2.86,h+1.15,3.09);
            box(side>0?clay:pearl,x,h*.5,0,2.84,h,3);
            box(slate,x,.185,0,2.89,.37,3.06);
            for(const dir of sides){
                for(const back of sides)box(beam,x+dir*1.39,h*.5,back*1.47,.13,h,.13);
                box(beam,x+dir*1.424,h*.7,0,.091,.128,3.01);
                box(beam,x+dir*1.44,1.511,0,.064,1.071,.802);
                box(amber,x+dir*1.485,1.511,0,.034,.91,.671);
                box(bark,x+dir*1.509,1.511,0,.026,1.011,.058);
                box(bark,x+dir*1.509,1.611,0,.026,.052,.758);
                box(oak,x+dir*1.51,.987,0,.206,.095,.987);
                strut(beam,x+dir*1.295,h-.762,1.516,x+dir*.728,h-.03,1.516,.094);
            }
            for(let j=0;j<9;j++)box(beam,x,h+j*.134,0,2.84-j*.31,.165,2.95);
            roof(x,h,0,3.36,3.62,.681,side>0?[teal,tile,0x2d7777]:[brick,0x9d3840,0xbc5339]);
            box(bark,x-side*.572,1.011,1.51,.952,2.061,.169);
            box(side>0?brick:teal,x-side*.572,.972,1.609,.809,1.944,.055);
            crest(x-side*.572,1.54,1.649,gold,.236);
            windowPane(x+side*.624,1.348,1.51,.799,.864);
            windowPane(x,1.608,-1.51,.844,.967,-1);
            for(const dir of sides)strut(beam,x+dir*.577,h-.084,-1.521,x+dir*1.336,h-.827,-1.521,.12);
            box(beam,x,.673,-1.493,2.737,.128,.107);
            lantern(x,2.256,1.67,.206);
            box(slate,x+side*.927,h+.85,-.907,.432,1.96,.532);
            box(brick,x+side*.927,h+1.825,-.907,.562,.166,.648);
        }
        return;
    }
    // Open loggia with a back wall of ledgers, a display desk and brass seal.
    solid(0,-.21,5.77,4.58,2.73);
    box(slate,0,.274,0,5.82,.55,2.95);
    box(oak,0,1.932,-.882,5.72,2.89,1.09);
    box(ink,0,2.094,-.323,5.28,2.59,.041);
    for(const x of [-1.791,0,1.791])windowPane(x,1.993,-1.451,.688,1.051,-1);
    for(const x of [-2.76,-.91,.91,2.76]){
        box(beam,x,1.913,-1.457,.142,2.998,.143);
        for(const dir of sides)if(Math.abs(x+dir*.468)<2.827)
            strut(bark,x,2.587,-1.45,x+dir*.568,3.327,-1.45,.131);
    }
    box(bark,0,1.073,-1.44,5.702,.112,.128);
    for(const side of sides){
        const x=side*2.612;
        solid(x,1.21,.52,3.61,.58);
        round(sand,x,1.93,1.212,.197,3.35);
        for(const y of [.637,3.271])round(gold,x,y,1.212,.267,.183);
        lantern(x,2.11,1.544,.218);
    }
    const books=[teal,rose,amber,clay,brick,tile];
    for(let row=0;row<4;row++){
        const y=.833+row*.63;
        box(oak,0,y,-.028,5.28,.11,.71);
        for(let i=0;i<21;i++){
            const x=(i-10)*.235,h=.31+.05*((i*7+row)%4);
            box(books[(row*5+i)%6],x,y+.06+h*.5,-.069,.21,h,.407);
            box(gold,x,y+.168,.145,.197,.038,.041);
        }
    }
    box(oak,0,1.086,.771,2.951,1.109,.699);
    box(birch,0,1.631,.771,3.174,.088,.826);
    box(beam,0,.626,1.135,3.024,.14,.112);
    for(const dir of sides)box(beam,dir*1.338,1.109,1.135,.086,.928,.097);
    crest(0,1.117,1.141,teal,.432);
    for(const side of sides)box(pearl,side*.24,1.711,.813,.493,.071,.513,0,0,side*.093);
    box(ink,0,3.419,0,5.95,.296,2.932);
    roof(0,3.431,0,6.52,3.72,.413,[teal,tile,0x196770]);
    for(let j=0;j<9;j++)box(beam,0,3.61+j*.128,0,5.85-j*.6,.149,2.932);
    a.ring(gold,0,3.891,1.56,.51);
    crest(0,3.891,1.521,teal,.534);
}


// The player can spot the use of the upper room from the Trade road.
// Bake the dormer or flue into the shop, without another draw or collider.
function upstairs(a,timber,room){
    const {box,round,panel,strut,dab}=a;
    if(room==='family'){
        const x=timber?0:.89,z=timber?1.46:1.119;
        box(beam,x,3.507,z-.838,2.585,1.066,1.708);
        box(ink,x,3.543,z+.024,2.398,.885,.094);
        box(birch,x,3.052,z+.087,2.724,.135,.339);
        panel(oak,[x-1.329,3.941,z],[x+1.329,3.941,z],[x,4.191,z]);
        for(const side of sides){
            const e=x+side*.82;
            box(amber,e,3.531,z+.08,.554,.682,.052);
            box(beam,e,3.626,z+.125,.56,.044,.051);
            box(beam,e,3.524,z+.128,.053,.683,.051);
            // Drawn curtains and a ridge which throws the star into shade.
            panel(rose,[e+side*.119,3.187,z+.17],[e+side*.296,3.187,z+.17],
                [e+side*.296,3.892,z+.17],[e-side*.013,3.892,z+.17]);
            const tip=x+side*1.488;
            panel(teal,[x,4.222,z-1.838],[x,4.222,z+.283],[tip,3.921,z+.283],[tip,3.921,z-1.838]);
            strut(gold,x,4.222,z+.283,tip,3.921,z+.283,.089);
            strut(oak,x+side*1.147,3.854,z+.136,x+side*1.147,3.1,z+.136,.082);
            for(let i=0;i<4;i++){
                const u=e+side*(i-1.5)*.176;
                dab('leaf',i%2?jade:teal,u,3.179,z+.229,.219,.241,.112,.17,0,-.8+i*.51);
                dab('bud',i%2?rose:pearl,u,3.243+.05*(i%2),z+.278,.112,.097,.092);
            }
        }
        // Folded paper, with a warm side and a shaded side to each point.
        box(gold,x,3.939,z+.157,.018,.308,.014);
        const ray=(i,r)=>[x+r*Math.sin(i*tau/16),3.559+r*Math.cos(i*tau/16),z+.177];
        for(let i=0;i<16;i++){
            const point=n=>ray(n,n%2?.183:n%4?.315:.449);
            panel(i%2?amber:0xff9b35,[x,3.559,z+.301,1.55],point(i),point(i+1));
        }
        return;
    }
    if(room!==(timber?'kiln':'oven'))return;
    // Color the hot slots directly. No animated flame or extra light.
    const x=timber?-1.82:1.88,z=timber?-.256:-.773;
    if(timber){
        // Air circulates through the gaps in the first stack of dry boards.
        for(let i=0;i<5;i++){
            const y=1.61+i*.144;
            box(i%2?birch:clay,1.862,y,.105,1.261,.104,2.297);
            for(const side of sides)box(beam,1.862+side*.413,y+.066,.839,.083,.039,.298);
        }
        round(bronze,x,4.08,z,.521,1.57);
        round(ink,x,4.391,z,.543,.498);
        for(let i=0;i<8;i++){
            const t=i*tau/8;
            box(amber,x+.521*Math.sin(t),4.391,z+.521*Math.cos(t),.201,.33,.067,0,t);
        }
        round(bronze,x,4.843,z,.682,.48,'peak');
        round(gold,x,5.071,z,.081,.17);
    }else{
        box(brick,x,3.97,z,.818,1.756,.876);
        for(let j=-1;j<=1;j++){
            box(j%2?rose:clay,x+j*.258,4.038,z+.449,.227,.145,.035);
            box(amber,x+j*.236,4.558,z+.449,.13,.402,.035);
        }
        box(bronze,x,4.211,z,.91,.117,.973);
        box(ink,x,4.832,z,1.035,.151,1.069);
        for(const side of sides)box(brick,x+side*.231,5.008,z,.352,.261,.701);
    }
}

// The yard lease has a common plinth. On one shift the shopfront is hot
// brick and striped linen, on the other it opens into a sawtooth shed.
function yard(a,timber,solid,animate,room){
    const {box,dab,round,strut,lantern,windowPane,roof,panel,ring}=a;
    solid(0,-.06,5.72,3.01,2.97);
    box(slate,0,.142,-.06,5.72,.299,2.96);
    for(let i=-5;i<=5;i++)box(i%2?sand:clay,.514*i,.251,1.345,.503,.21,.22);
    if(timber){
        for(let i=-5;i<=5;i++)box(i%2?oak:beam,.506*i,.32,-.085,.494,.091,2.744);
        // A line of north lights echoes the surveyor's drawing.
        for(let i=0;i<3;i++){
            const x=(i-1)*1.95;
            box(tile,x,3.475,-.16,2.31,.148,3.017,0,0,.436);
            for(const side of sides){
                const z=-.16+side*1.487;
                box(beam,x,3.362,z,2.334,.173,.095,0,0,.436);
                box(gold,x,3.553,z,2.335,.076,.118,0,0,.436);
            }
            for(let j=-2;j<=2;j++)box(jade,x+.393*j,3.574+.183*j,-.16,.051,.079,3.031);
            box(teal,x+.938,3.434,-.16,.087,.881,2.823);
            for(let j=-1;j<=1;j++)box(foam,x+.994,3.455,-.16+j*.845,.039,.54,.712);
        }
        for(const z of [-1.252,1.072]){
            for(const dir of sides){
                const x=dir*2.624;
                box(beam,x,1.71,z,.201,2.864,.201);
                box(bronze,x,.472,z,.27,.29,.27);
                strut(oak,x,2.079,z,x-dir*.842,2.951,z,.126);
            }
            box(bark,0,2.982,z,5.87,.204,.189);
        }
        box(bark,0,1.531,-1.32,5.28,2.362,.159);
        for(let j=-1;j<=1;j++)windowPane(j*1.59,2.17,-1.401,1.025,.785,-1);
        for(let j=0;j<11;j++){
            const y=.431+j*.136;
            box([oak,clay,birch][j%3],.48*Math.cos(j),y,-.875,4.204,.127,.553);
        }
        // The first table has six brass marks along its apron.
        for(const x of [-1.994,.898])for(const z of [.11,1.064])box(beam,x,.681,z,.128,.716,.128);
        box(beam,-.525,.871,1.05,3.238,.193,.126);
        box(oak,-.525,1.041,.589,3.432,.178,1.334);
        for(let i=0;i<6;i++)box(gold,-1.425+i*.353,.879,1.127,.063,.063,.036,0,0,pi/4);
        // Fresh cross-sections, sapwood and bark face the road.
        for(const [x,y] of [[1.57,.669],[2.206,.669],[1.889,1.201]]){
            for(const [color,r,length] of [[bark,.317,2.21],[clay,.27,2.231],[oak,.155,2.244],[birch,.115,2.259]])
                dab('pole',color,x,y,.154,2*r,length,2*r,pi/2);
        }
        dab('pole',beam,-1.502,1.33,.533,.405,1.967,.405,0,0,pi/2);
        for(const j of [-1,0,1])box(oak,-1.502,1.33+j*.117,.718-Math.abs(j)*.032,1.969,.041,.042);
        box(teal,-.099,1.572,.121,.473,1.249,.547);
        strut(ink,-.099,1.618,-.203,-.099,1.618,.873,.163,'pole');
        for(let i=0;i<21;i++){
            const x=-1.521+.513*Math.sin(1.76*i),z=1.071+.141*Math.cos(2.41*i);
            dab('leaf',i%3?clay:birch,x,1.139,z,.106,.033,.049,0,i*1.3);
        }
        lantern(2.619,2.24,1.514,.351);
        animate('Sawmill · rip saw',-.099,1.618,.808,()=>{
            dab('drum',0x93b5c2,0,0,0,1.405,.078,1.405,pi/2);
            for(let i=0;i<24;i++){
                const p=(r,j)=>[r*Math.cos((i+j)*tau/24),r*Math.sin((i+j)*tau/24),0];
                panel(i%3?pearl:foam,p(.674,0),p(.836,.878),p(.677,1.033));
            }
            ring(ink,0,0,.048,.503);
            for(let j=0;j<4;j++)box(0x5a7791,0,0,.05,.935,.073,.033,0,0,j*pi/4);
            dab('pole',bronze,0,0,.072,.41,.166,.41,pi/2);
            a.crest(0,0,.151,teal,.151);
        },(mesh,time)=>mesh.rotation.z=-time*1.83);
        return;
    }

    // Warm masonry, iron oven and the last half of Tansy's first loaf.
    const fire=0xff6634;
    box(beam,0,1.64,-.523,5.163,2.841,1.621);
    for(const dir of sides){
        const x=dir*1.171;
        box(clay,x,1.701,-1.355,2.153,2.499,.124);
        windowPane(x,1.781,-1.451,1.163,.938,-1);
    }
    const hearth=-1.51;
    box(brick,hearth,1.644,.562,1.961,2.786,.953);
    box(brick,hearth,3.71,-.38,.782,2.954,.838);
    for(let i=0;i<5;i++)box(i%2?oak:rose,hearth+(i%2?.12:-.123),4.019+i*.19,.048,.347,.112,.033);
    box(bark,hearth,5.169,-.38,.94,.193,.991);
    box(brick,hearth,5.329,-.38,.82,.186,.844);
    box(ink,hearth,1.494,1.041,1.287,.871,.062);
    dab('drum',ink,hearth,1.892,1.052,1.267,.062,1.267,pi/2);
    for(const dir of sides){
        for(let i=0;i<5;i++)box(i%2?clay:sand,hearth+dir*.771,1.01+.197*i,1.09,.242,.177,.175);
    }
    for(let i=0;i<11;i++){
        const a=(i+.5)*pi/11;
        box(i===5?gold:i%2?clay:pearl,hearth+.779*Math.cos(a),1.906+.779*Math.sin(a),1.091,.255,.22,.186,0,0,a);
    }
    box(grey,hearth,1.012,1.186,1.923,.132,.49);
    // Curved tips and a red floor inside the oven make coal light
    // visible in the shade without adding another point light.
    box(0x9e352f,hearth,1.39,1.094,1.211,.594,.045);
    for(let i=-3;i<=3;i++){
        const x=hearth+.163*i,h=.38+.439*Math.abs(Math.cos(i*2.11)),bend=.128*Math.sin(i+1);
        for(const inner of [0,1]){
            const tint=inner?amber:fire,w=inner ? .084 : .138,z=inner?1.179:1.148;
            const y=1.102,reach=h*(inner ? .64 : 1),k=x+.037;
            const left=[k-w*.764,y+reach*.387,z,.92],right=[k+w*.764,y+reach*.387,z,1.08];
            panel(tint,[x-w,y,z,1.51],[x+w,y,z,1.51],right,left);
            panel(tint,left,right,[x+bend,y+reach,z,1.94]);
        }
    }
    for(let i=-2;i<=2;i++)dab('pole',bark,hearth+i*.296,.542,1.021,.281,.487,.281,pi/2);
    for(let i=-2;i<=2;i++)dab('pole',oak,hearth+i*.296,.542,1.041,.186,.487,.186,pi/2);
    box(ink,1.035,1.714,.333,3.127,1.713,.12);
    windowPane(1.086,1.858,.412,1.747,.803);
    for(const x of [-.491,2.533]){
        box(beam,x,1.591,1.194,.142,2.54,.142);
        lantern(x,1.958,1.539,.27);
    }
    box(teal,1.023,.761,.91,2.972,.83,.761);
    box(birch,1.023,1.216,.973,3.188,.114,1.012);
    for(let i=0;i<11;i++)box(tile,-.282+i*.262,.762,1.306,.224,.702,.033);
    function bread(x,y,z,w){
        dab('orb',0xe59634,x,y,z,w,.47*w,.576*w);
        for(let k=-1;k<=1;k++){
            // A scored crust, following the curvature of the loaf.
            function slice(j,edge){
                const t=j/3,theta=1.386-t*1.118;
                const u=k*.204+.108*(t-.5)+edge*(j===0||j===3 ? .006 : .033);
                const r=w*Math.sqrt(1-4*u*u);
                return [x+u*w,y+.248*r*Math.cos(theta),z+.307*r*Math.sin(theta),.75+t*.35];
            }
            for(let j=0;j<3;j++)panel(0xffdb95,slice(j,-1),slice(j,1),slice(j+1,1),slice(j+1,-1));
        }
    }
    for(let i=0;i<3;i++)bread(.143+i*.839,1.465,.867,.739);
    for(let i=0;i<7;i++)dab('bud',i%2?bronze:gold,-.142+i*.308,1.359,1.271,.337,.228,.258);
    box(pearl,2.204,1.412,1.253,.288,.287,.323);
    dab('orb',gold,2.349,1.429,1.248,.44,.327,.383);
    roof(.891,3.018,-.312,4.32,2.51,.443,[brick,0xd06242,0xa93d42]);
    for(let j=0;j<8;j++)box(beam,.891,3.022+j*.111,.817,3.886-.462*j,.144,.081);
    roof(-1.934,2.94,-.218,1.934,3.15,.33,[brick,rose,0xa93d42]);
    // A sloping awning, with a separately shaded scallop on each panel.
    for(let j=0;j<9;j++){
        const x=-.607+.367*j,next=x+.367,tint=j%2?pearl:0xd95042;
        panel(tint,[x,3.069,.881],[x,2.637,1.69],[next,2.637,1.69],[next,3.069,.881]);
        panel(tint,[x,2.637,1.69],[x+.058,2.418,1.733],[next-.058,2.418,1.733],[next,2.637,1.69]);
    }
    box(bronze,1.021,2.646,1.694,3.36,.069,.074);
    if(room==='family')return;
    dab('drum',teal,.891,3.418,.994,1.189,.108,1.167,pi/2);
    ring(gold,.891,3.418,1.051,.582);
    bread(.891,3.42,1.108,.867);
}

// Foxglove's east bend. Either build on the shoulder of the existing
// curved footpath. Only the Trade road lays setts across the walking line.
function basin(a,well,solid,animate){
    const {box,dab,round,strut,lantern,panel,ring,sack,canopy}=a;
    if(well){
        solid(0,0,3.21,1.17,3.21,'fountain');
        round(slate,0,.112,0,1.605,.229,'drum');
        round(teal,0,.299,0,1.288,.17,'drum');
        round(water,0,.397,0,1.158,.043,'drum');
        for(const r of [.544,.796])ring(foam,0,.425,0,r,true,true);
        for(let i=0;i<16;i++){
            const angle=i*tau/16,x=Math.sin(angle),z=Math.cos(angle);
            box(i%2?slate:grey,1.182*x,.674,1.182*z,.465,.811,.302,0,angle);
            box(i%3?sand:pearl,1.18*x,1.08,1.18*z,.495,.135,.384,0,angle);
            box(i%4?teal:jade,1.345*x,.693,1.345*z,.276,.271,.051,0,angle,pi/4);
            box(i%4?foam:amber,1.381*x,.692,1.381*z,.119,.121,.034,0,angle,pi/4);
        }
        for(const y of [.401,.953])ring(bronze,0,y,0,1.38,true,true);
        for(const side of sides){
            const x=side*1.31;
            box(beam,x,2.041,0,.266,3.65,.276);
            for(const dir of sides)strut(oak,x,2.531,0,x,3.361,dir*.941,.118);
            box(gold,x,3.345,0,.125,.084,2.18);
            for(const y of [1.221,2.606,3.151])round(bronze,x,y,0,.242,.156);
            lantern(x,2.81,.965);
        }
        strut(beam,-1.716,2.583,0,1.77,2.583,0,.19,'pole');
        for(let i=-3;i<=3;i++)dab('pole',i%2?oak:clay,.089*i,2.583,0,.391,.09,.391,0,0,pi/2);
        strut(gold,1.719,2.583,0,1.719,2.016,.418,.097);
        strut(beam,1.672,2.016,.418,2.044,2.016,.418,.097,'pole');
        box(ink,0,3.441,0,3.568,.152,.23);
        canopy(0,0,.84,16,[[2.077,3.328,.78],[1.21,3.66,1],[.536,4.262,1.17],[.112,5.124,1.3]],[tile,teal,0x269590,teal],.162);
        for(let i=0;i<8;i++){
            const ang=i*tau/8,x=Math.sin(ang),z=Math.cos(ang)*.84;
            strut(bronze,.112*x,5.128,.112*z,.536*x,4.271,.536*z,.05);
            strut(bronze,.536*x,4.271,.536*z,1.21*x,3.676,1.21*z,.05);
            strut(gold,1.21*x,3.676,1.21*z,2.099*x,3.353,2.099*z,.053);
        }
        round(bronze,0,5.142,0,.138,.221);
        dab('leaf',foam,0,5.43,0,.357,.575,.351);
        // An enamel cup on the sill, just small enough for a child's hand.
        round(pearl,.275,1.254,1.148,.127,.219);
        round(teal,.275,1.365,1.148,.111,.012);
        ring(gold,.409,1.271,1.148,.068);
        animate('Deep well · suspended bucket',0,2.583,0,()=>{
            round(clay,0,-.486,0,.027,.973);
            ring(ink,0,-1.22,0,.306);
            round(oak,0,-1.396,0,.316,.397);
            for(const y of [-1.551,-1.237])round(bronze,0,y,0,.329,.062);
            round(foam,0,-1.189,0,.282,.039);
        },(mesh,time)=>mesh.rotation.z=.142*Math.sin(time*2.12));
        return;
    }

    solid(0,0,4.58,2.638,2.437);
    // This lane is narrowest just before the curve and broadens beside
    // the wagon. Stagger the edges into the dirt at both ends.
    function sett(u,v){
        const bend=Math.max(0,u+1.6);
        return [u,.042,3.161+.03*(u+2.4)**2+.064*bend*bend+v];
    }
    for(let j=-1;j<=1;j++)for(let i=-8+Math.abs(j);i<6-Math.abs(j);i++){
        const left=i*.55+(j===0 ? .26 : 0),right=left+.512;
        const front=j*.598+.274,back=front-.548;
        panel((i+j)%3?0xa98370:sand,sett(left,back),sett(left,front),sett(right,front),sett(right,back));
    }
    // Spoked cart wheels, a curved salt-stained sail, and wool for export.
    for(const dir of sides){
        const z=dir*1.143;
        for(const x of [-1.394,1.394]){
            ring(bark,x,.697,z,.716);
            ring(gold,x,.697,z,.622,false,true);
            for(let i=0;i<5;i++)box(oak,x,.697,z,1.357,.071,.091,0,0,i*pi/5);
            dab('pole',bronze,x,.697,z,.31,.209,.31,pi/2);
            dab('pole',ink,x,.697,z+.085*dir,.15,.087,.15,pi/2);
        }
        box(oak,0,.839,dir*.972,4.432,.584,.157);
        box(bronze,0,1.155,dir*.972,4.523,.085,.189);
        box(beam,0,2.593,dir*1.184,4.755,.095,.071);
        for(const x of [-2.073,2.073])box(beam,x,1.797,dir*.949,.136,1.871,.167);
    }
    box(beam,0,.678,0,4.313,.201,1.942);
    box(ink,0,1.464,-.958,4.095,1.412,.099);
    for(let i=0;i<9;i++){
        const x=-2.349+i*.522;
        function sail(k,u){
            const a=k*pi/8;
            return [x+u,2.574+1.128*Math.sin(a),1.205*Math.cos(a),.77+.38*Math.sin(a)];
        }
        for(let j=0;j<8;j++)panel(i%2?pearl:0x397798,sail(j,0),sail(j,.522),sail(j+1,.522),sail(j+1,0));
        for(const s of sides)panel(i%2?brick:gold,[x,2.565,s*1.171],[x+.261,2.252,s*1.229],[x+.522,2.565,s*1.171]);
    }
    for(let j=0;j<4;j++)sack(-1.567+.491*j,1.03,.336,j%2?clay:pearl);
    for(let i=0;i<6;i++){
        const x=.714+.552*(i%2),y=1.261+.303*Math.floor(i/2);
        box([teal,rose,tile,jade,brick,pearl][i],x,y,.074,.515,.291,1.276);
        box(gold,x,y,.71,.124,.291,.041);
    }
    // Kit's letter is propped against the mailbag.
    box(beam,0,1.463,.807,.719,.578,.201);
    box(pearl,0,1.546,.937,.566,.367,.04,0,0,.146);
    for(const side of sides)strut(clay,.259*side,1.697+side*.031,.966,0,1.505,.966,.025);
    for(let i=0;i<5;i++)dab('bud',0xac6ff1,.061*Math.sin(i*tau/5),1.501+.061*Math.cos(i*tau/5),.982,.117,.112,.048);
    round(gold,0,1.506,.998,.039,.069);
    for(const side of sides)lantern(side*2.067,2.014,1.294,.278);
    // The coast marker points north, towards the bridge.
    solid(-2.693,.581,.418,3.865,.418);
    box(beam,-2.693,1.933,.581,.169,3.894,.169);
    box(teal,-2.731,3.245,.681,1.17,.438,.119);
    panel(teal,[-3.316,3.541,.723],[-3.316,2.953,.723],[-3.694,3.245,.723]);
    for(let i=0;i<7;i++){
        const y=.119*Math.sin(i*pi/2);
        strut(foam,-3.252+.149*i,3.245+y,.753,-3.103+.149*i,3.245+.119*Math.cos(i*pi/2),.753,.047);
    }
    lantern(-2.693,3.933,.581);
}

// The new square faces Clover's bend. Keep the fair's two counters
// separate so visitors can walk under the lanterns.
function square(a,fair,solid,animate){
    const {box,dab,round,strut,lantern,panel,ring,sack,tea,canopy}=a;
    if(fair){
        const plum=0x802863,indigo=0x372667,poppy=0xe54e64;
        // A steep silk peak with a swept skirt and gilded tips.
        canopy(0,-.138,.625,24,[[3.215,2.86,.86],[3.098,3.089,1],[1.711,3.401,.88],[.639,4.094,1.107],[.082,4.961,1.31]],
            [plum,0xb73c79,poppy,0xf59173,0x482879,indigo],.178);
        for(let i=0;i<12;i++){
            const th=i*tau/12,x=Math.sin(th),z=Math.cos(th)*.625;
            const path=[[.083,4.976],[.647,4.114],[1.731,3.417],[3.129,3.094],[3.221,2.856]];
            for(let j=1;j<path.length;j++){
                const [r,y]=path[j-1],[s,v]=path[j];
                strut(gold,x*r,y,z*r-.138,x*s,v,z*s-.138,.049);
            }
            dab('leaf',amber,3.211*x,2.799,3.211*z-.138,.119,.302,.119);
        }
        round(bronze,0,4.871,-.138,.086,.718);
        panel(rose,[0,5.301,-.138],[0,4.983,-.138],[.965,5.365,-.07]);
        // A moon cut from brass catches the same color as the lamps.
        function moon(i,outer){
            const t=i/12,angle=(.241+t*1.518)*pi;
            const u=.548*Math.cos(angle),v=.548*Math.sin(angle);
            return [outer?u:u+.344*Math.sin(t*pi),v+3.746,1.526];
        }
        panel(amber,moon(0,true),moon(1,true),moon(1,false));
        for(let j=1;j<11;j++)panel(amber,moon(j,true),moon(j+1,true),moon(j+1,false),moon(j,false));
        panel(amber,moon(11,true),moon(12,true),moon(11,false));
        strut(bronze,.335,3.298,1.521,.335,3.013,1.751,.047);
        for(const side of sides){
            const x=side*1.722;
            solid(x,-.165,1.764,2.917,2.314);
            box(slate,x,.102,-.165,1.786,.223,2.329);
            for(const z of [-1.156,.868])for(const dir of sides){
                const p=x+dir*.723;
                box(teal,p,1.63,z,.121,2.91,.121);
                box(bronze,p,.401,z,.183,.343,.183);
                strut(oak,p,2.365,z,p-.314*dir,2.977,z,.069);
            }
            box(side>0?indigo:plum,x,.611,.444,1.61,.951,.825);
            for(let j=-2;j<=2;j++){
                const p=x+j*.318;
                box(j%2?poppy:teal,p,.623,.878,.281,.774,.063);
                box(amber,p,.753,.925,.121,.121,.031,0,0,pi/4);
            }
            box(birch,x,1.143,.523,1.809,.126,1.138);
            lantern(x+side*.697,1.914,1.093,.172);
            box(indigo,x,1.518,-1.143,1.461,2.614,.055);
            for(let i=-1;i<=1;i++){
                const u=x+i*.412;
                strut(gold,u,2.764,-1.093,u,2.299+i*.151,-1.093,.018);
                dab('leaf',i?rose:jade,u,2.163+i*.151,-1.089,.261,.421,.162);
            }
        }
        tea(-1.742,1.204,.611);
        // Two little rabbit prizes for Clover's admirers.
        for(const j of sides){
            const x=1.712+j*.324;
            dab('bud',j===1?rose:jade,x,1.427,.589,.437,.506,.379);
            dab('orb',pearl,x,1.715,.596,.411,.419,.407);
            dab('bud',rose,x,1.681,.794,.078,.066,.047);
            for(const side of sides){
                dab('leaf',pearl,x+.101*side,2.021,.596,.141,.405,.159,0,0,-side*.137);
                dab('leaf',0xef9985,x+.103*side,2.014,.637,.069,.245,.107,0,0,-side*.137);
                dab('bud',ink,x+.075*side,1.728,.791,.057,.065,.041);
                dab('bud',pearl,x+.108*side,1.254,.713,.154,.108,.181);
            }
        }
        strut(bronze,-2.52,2.847,-1.079,2.52,2.847,-1.079,.063);
        animate('Night fair · paper lanterns',0,2.844,-1.074,()=>{
            for(let j=-5;j<=5;j++){
                const x=.466*j,h=.407-.011*j*j;
                box(beam,x,-h/2,0,.026,h,.026);
                dab('bud',[amber,rose,foam][(j+6)%3],x,-h-.161,0,.321,.395,.319);
                dab('leaf',gold,x,-h-.399,0,.119,.164,.119);
            }
        },(mesh,time)=>mesh.rotation.x=.127*Math.sin(1.51*time));
        return;
    }

    solid(0,-.231,5.286,2.931,2.547);
    box(slate,0,.137,-.233,5.318,.31,2.592);
    for(const dir of sides){
        const x=dir*1.307,z=-.319,h=dir===1?2.741:3.382;
        round(bark,x,.618,z,1.173,.732,'drum');
        round(oak,x,h*.5+.479,z,1.192,h-.793,'drum');
        for(let i=0;i<14;i++){
            const th=i*tau/14,u=Math.sin(th),v=Math.cos(th);
            box(i%2?0xcd8046:0xb96639,x+1.162*u,h*.5+.359,z+1.162*v,.482,h-.739,.076,0,th);
            if(i%2)continue;
            box(beam,x+1.166*u,.66,z+1.166*v,.109,.918,.133,0,th);
        }
        for(const y of [.843,h*.62,h-.241])ring(bronze,x,y,z,1.288,true);
        canopy(x,z,1,16,[[1.404,h-.042,.71],[1.291,h+.224,1],[.28,h+1.023,1.17],[.065,h+1.46,1.31]],
            [teal,0x286879,tile,0x3b978b]);
        round(gold,x,h+1.362,z,.071,.445);
        dab('bud',amber,x,h+1.639,z,.217,.223,.216);
        // One gilt sheaf on each bin.
        const y=h-.792;
        box(tile,x,y,.946,.675,.961,.084);
        strut(amber,x,y-.391,1.016,x,y+.348,1.016,.038);
        for(let i=-1;i<=1;i++)for(const side of sides){
            dab('leaf',gold,x+side*.111,y+.186*i,1.026,.139,.321,.084,0,0,-side*.653);
        }
    }
    // An empty green-lined shelf waits beside the tally and grain sacks.
    solid(0,1.312,2.363,1.39,.83);
    box(teal,0,.846,.999,2.313,1.273,.092);
    for(const y of [.274,1.099,1.458])box(beam,0,y,1.29,2.363,.098,.764);
    for(const x of [-1.101,0,1.101])box(oak,x,.757,1.299,.109,1.442,.74);
    sack(-.808,.331,1.311,pearl);
    sack(-.337,.331,1.354,clay);
    box(pearl,-.511,1.296,1.661,.578,.251,.065);
    for(let j=0;j<4;j++)box(beam,-.682+j*.114,1.293,1.703,.023,.144,.015);
    box(ink,.539,1.302,1.652,.579,.246,.058);
    for(const x of [-1.943,1.943])sack(x,.285,.832,clay);
    for(const dir of sides){
        box(bronze,dir*1.112,.795,1.673,.079,1.279,.063);
        for(const y of [.352,1.003,1.388])box(gold,1.112*dir,y,1.721,.063,.063,.042,0,0,pi/4);
    }
    lantern(-1.102,1.665,1.409);
}

const builds=[waterworks,hillside,weaving,crossing,district,yard,basin,square];
function build(T,world,town,choices,room){
    const landmarks=[],footprints=[],motions=[],meshes=[];
    const material=new T.MeshLambertMaterial({vertexColors:true});
    const art=brush(T,material);
    Object.assign(art,architecture(art));
    const group=new T.Group();
    group.name='Bellwick · kingdom discoveries';
    for(const [index,site] of sites.entries()){
        const choice=choices?.[index];
        if(choice!==0&&choice!==1)continue;
        const {x,z,names,yaw,height,view}=site,name=names[choice],plot=new T.Group();
        plot.name=name;
        plot.rotation.y=yaw;plot.position.set(x,0,z);
        group.add(plot);
        landmarks.push({index,x,z,name,height,view:{...view}});
        const moving=[];
        function solid(u,v,w,h,d,kind='heritage'){
            // TownWorld collision boxes are axis-aligned. Leave a little
            // extra clearance at the exposed corners of angled porches.
            const c=Math.cos(yaw),s=Math.sin(yaw);
            const box={kind,index,x:x+c*u+s*v,z:z+c*v-s*u,y:h/2,h,
                w:kind==='fountain'?w:Math.abs(c)*w+Math.abs(s)*d,
                d:kind==='fountain'?d:Math.abs(c)*d+Math.abs(s)*w};
            footprints.push(box);
            town.boxes.push(box);
        }
        function animate(title,u,y,v,paint,update){
            moving.push({title,u,y,v,paint,update});
        }
        builds[index](art,choice,solid,animate,room);
        if(index===5&&room)upstairs(art,choice,room);
        if(index===3&&choices[7]===1){
            // The little tea seller from the fair takes the north rail.
            // Bake the tray into the bridge without narrowing its walkway.
            art.box(birch,1.419,1.139,-2.986,1.183,.082,.359);
            art.tea(1.419,1.18,-2.986);
        }
        meshes.push(art.cast(plot,name+' · architecture'));
        for(const {title,u,y,v,paint,update} of moving){
            paint();
            const mesh=art.cast(plot,title,u,y,v,true);
            meshes.push(mesh);motions.push({mesh,update});
        }
    }
    art.finish();
    if(landmarks.length)world.add(group);
    function update(time,reducedMotion){
        const t=reducedMotion?0:time;
        for(const motion of motions)motion.update(motion.mesh,t);
    }
    function safePoint(x,z,radius=.32){
        const blocked=(a,b,box)=>box.kind==='fountain'?(a-box.x)**2+(b-box.z)**2<(box.w*.5+radius)**2:
            Math.max(0,Math.abs(a-box.x)-box.w*.5)**2+
            Math.max(0,Math.abs(b-box.z)-box.d*.5)**2<radius*radius;
        if(!footprints.some(box=>blocked(x,z,box)))return {x,z};
        const fits=(a,b)=>{
            if(town.exterior?.[Math.round(b/3.2)]?.[Math.round(a/3.2)]!==0)return false;
            return !town.boxes.some(box=>box.y-box.h/2<1.75&&blocked(a,b,box));
        };
        // Only called on construction. Try a safe landing near the player's
        // original position, then fall back to the center of the spawn lane.
        for(let i=1;i<=32;i++)for(let j=0;j<24;j++){
            const u=x+.16*i*Math.cos(j*pi/12),v=z+.16*i*Math.sin(j*pi/12);
            if(fits(u,v))return {x:u,z:v};
        }
        return {x:22.4,z:32};
    }
    let active=true;
    function dispose(){
        if(!active)return;
        active=false;
        world.remove(group);
        for(const mesh of meshes)mesh.geometry.dispose();
        material.dispose();
        for(const box of footprints){
            const i=town.boxes.indexOf(box);
            if(i>=0)town.boxes.splice(i,1);
        }
        footprints.length=motions.length=0;
    }
    return {landmarks,update,safePoint,dispose};
}
// The meadow is baked once, before a player may commission a project.
// Keep its stalks off the deck, the water and the two workshop thresholds.
function onFoundation(x,z){
    return (Math.abs(x-41.55)<1.61 && Math.abs(z-34.61)<2.96) ||
        (Math.abs(x-55.45)<1.57 && Math.abs(z-31.29)<2.84) ||
        (Math.abs(x-16.8)<1.94 && Math.abs(z-46.3)<2.79) ||
        (Math.abs(x-44)<3.14 && Math.abs(z-24.3)<3.29) ||
        (Math.abs(x-44)<2.2 && Math.abs(z-24.3)<6) ||
        (Math.abs(x-29.6)<1.8 && Math.abs(z-10.68)<1.15) ||
        (Math.abs(x-45)<3.7 && Math.abs(z-17)<1.8) ||
        (Math.abs(x-38)<2.3 && Math.abs(z-44)<1.5) ||
        (x-17.4)**2 + (z-24.4)**2 < 1.16**2;
}
// The five finds use the same baked pigments as the projects they unlock.
const api={build,onFoundation,brush};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.HeritageTown=api;
})(typeof globalThis!=='undefined'?globalThis:this);
