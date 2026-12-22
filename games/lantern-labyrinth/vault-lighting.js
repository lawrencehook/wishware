// Preview-only vault studies. A floor build touches the existing lighting rig,
// material pigments and static masonry vertex colors. No extra render pass.
(function(root){
'use strict';
const studies=[
    {id:'control',code:'L0',name:'Lantern Vaults',tag:'Current lighting',
        note:'The live floor palette, including your graphics settings.',swatches:[0x142539,0x657ba5,0x73f9de,0xffbe7d]},
    {id:'ember',code:'L1',name:'Last light',tag:'Bellwick sunset',
        note:'Low apricot light catches broken stone above deep blue footings.',swatches:[0x272446,0x715578,0xff9062,0xffda85],
        sky:0x88adff,ground:0x40306c,fill:.4,key:0xff8b52,direction:[-9,6,-5],power:.35,
        mist:0x343550,near:4.8,far:34,lamp:0xffb976,flame:.9,exposure:1.22,gain:2.35,
        stone:0x454b75,paving:0x243456,glass:0xffb561,foot:[.69,.74,1.08],lip:[1.76,1.16,.75]},
    {id:'tide',code:'L2',name:'Well of stars',tag:'Portal light',
        note:'Jade light rises along the banks. Brass lamps pick out the dry path.',swatches:[0x132339,0x11616a,0x86ffd9,0xffbd63],
        sky:0x7586d6,ground:0x425283,fill:.39,key:0x6bffbe,direction:[8,6,-7],power:.3,
        mist:0x15374a,near:4.2,far:32,lamp:0xffbf72,flame:.94,exposure:1.16,gain:1.57,
        stone:0x3b4e69,paving:0x252d4c,glass:0x67ffd7,foot:[.48,1.25,1.08],lip:[.61,1.44,1.15]},
    {id:'orchid',code:'L3',name:'Orchid hour',tag:'Mountain twilight',
        note:'Rose reflections lift violet shadows beneath a pale lilac skylight.',swatches:[0x251d44,0x714399,0xff97aa,0xffe199],
        sky:0x788cd8,ground:0x72467b,fill:.4,key:0xe6d6ff,direction:[-5,10,6],power:.29,
        mist:0x3b2c5c,near:5,far:34,lamp:0xffad75,flame:1,exposure:1.17,gain:2.17,
        stone:0x544970,paving:0x373352,glass:0xf1aeff,foot:[1.16,.67,.98],lip:[1.3,.78,1.46]}
];
const finishes=[
    {id:'plain',code:'M0',name:'Earlier stone',tag:'Reference',swatches:[0x1b2748,0x405778,0x7a8ca2,0x9ca8b1],
     note:'Earlier paving and walls, with the same route and collision.'},
    {id:'patina',code:'M1',name:'Old waterline',tag:'Surface',swatches:[0x182b42,0x589289,0x965638,0xe5ad68],
     note:'District colours, water marks and carved door leaves with bronze pulls.'},
    {id:'ribs',code:'M2',name:'Waterworks',tag:'Current stone',swatches:[0x172332,0x4f7074,0xd18b4c,0xffefa5],
     note:'Ribs span the straight galleries. Leaded glass marks the doors.'},
    {id:'sunset',code:'M3',name:'Evening glass',tag:'Lighting option',swatches:studies[1].swatches,
     note:'The same finished assembly in the Last light study.'}
];
const bows=[
    {id:'balanced',code:'B1',name:'Balanced',tag:'Recurve',swatches:[0x271722,0xb36238,0x147475,0xffdb8b],
     note:'Copper over dark walnut. A steady shot between the heavier and faster bows.'},
    {id:'quick',code:'B2',name:'Quickdraw',tag:'Kingfisher',swatches:[0x13192b,0x17656d,0x49cca1,0xffe697],
     note:'Swept green vanes and a short reflex tip. Faster follow-up shots with a lighter hit.'},
    {id:'heavy',code:'B3',name:'Longbow',tag:'Double horn',swatches:[0x171726,0x952b35,0xf0683b,0xffc367],
     note:'A wide red stave with two dark horns. Allow more time to recover after a heavy shot.'},
    {id:'piercing',code:'B4',name:'Piercing',tag:'Needle',swatches:[0x19152c,0x443878,0x8986ad,0xffa4fd],
     note:'A long silver point and a violet stone. Line up targets to hit as many as three.'}
];
function lightRig({scene,renderer,hemisphere,sunlight,light},p){
    hemisphere.color.setHex(p.sky);
    hemisphere.groundColor.setHex(p.ground);
    hemisphere.intensity=p.fill;
    sunlight.color.setHex(p.key);
    sunlight.position.set(...p.direction);
    sunlight.intensity=p.power;
    light.color.setHex(p.lamp);
    light.intensity=p.flame;
    scene.background.setHex(p.mist);
    scene.fog.color.copy(scene.background);
    scene.fog.near=p.near;
    scene.fog.far=p.far;
    renderer.toneMappingExposure=p.exposure;
}
// One 256² linear light map for the floor and its curved walls. Paint into
// a periodic tile once on entry. Project the same strokes across seams so
// every highlight stays on the stone when the player turns.
function paintGlass(texture,p){
    const data=texture.image.data;
    data.fill(0);
    for(let i=3;i<data.length;i+=4)data[i]=255;
    let seed=341;
    const random=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
    function dab(x,y,w,h,angle,tint,power){
        const a=Math.cos(angle),b=Math.sin(angle);
        const r=(tint>>16)*power,g=(tint>>8&255)*power,blue=(tint&255)*power;
        const dx=Math.abs(w*a)+Math.abs(h*b),dy=Math.abs(w*b)+Math.abs(h*a);
        for(let j=Math.floor(y-dy);j<=y+dy;j++)for(let i=Math.floor(x-dx);i<=x+dx;i++){
            const u=((i-x)*a+(j-y)*b)/w,v=((j-y)*a-(i-x)*b)/h;
            const t=1-u*u-v*v;
            if(t<=0)continue;
            const alpha=t*t,k=((i&255)+((j&255)<<8))*4;
            data[k]=Math.min(255,data[k]+alpha*r);
            data[k+1]=Math.min(255,data[k+1]+alpha*g);
            data[k+2]=Math.min(255,data[k+2]+alpha*blue);
        }
    }
    if(p.id==='ember'){
        // Bands of evening sun broken by the old window mullions.
        for(const [x,y] of [[42,55],[59,180],[170,110],[191,239]]){
            dab(x,y,67,122,.12,0xfd5721,.32);
            for(const [w,k] of [[11,-16],[7,0],[14,19]]){
                dab(x+k,y-6,1.4*w,96,.12,0xff701e,.44);
                dab(x+k,y, w,74,.12,0xff9533,.71);
                dab(x+k+w*.6,y+10,1.6,54,.12,0xffe381,.65);
            }
            for(let i=0;i<30;i++)dab(x+random()*58-29,y+random()*125-63,1+random()*4,5+random()*14,.15,0xffad46,.32);
        }
    }else if(p.id==='tide'){
        // Long, broken reflections. Amber accents belong to the lamps.
        for(const [x,y] of [[35,60],[158,17],[94,178],[224,134]]){
            dab(x,y,95,79,.18,0x19ff96,.42);
            for(let i=0;i<82;i++){
                const offset=random()*2-1;
                const a=x+random()*104-52,b=y+offset*73;
                dab(a,b,4+random()*27,1.5+random()*2.8,.12+.14*Math.sin(a*.12),0x68ffad,(1-Math.abs(offset))*.47);
            }
            dab(x+60,y-10,34,47,.09,0xff6521,.89);
            for(let i=0;i<26;i++)dab(x+56+random()*13,y+random()*56-38,2+random()*9,1.1,.12,0xffad31,.62);
        }
    }else{
        // Scalloped petals of the rose windows, softened by distance.
        for(const [x,y] of [[32,89],[139,31],[214,166],[95,199]]){
            dab(x,y,93,87,.42,0x5236ff,.32);
            const twist=random();
            for(let i=0;i<8;i++){
                const a=i*Math.PI/4+twist,c=Math.cos(a),s=Math.sin(a);
                dab(x+27*c,y+27*s,31,12,a,0xfd528b,.63);
                dab(x+35*c,y+35*s,17,6,a,0xffac41,.78);
                dab(x+54*c,y+54*s,12,9,a,0x96baff,.48);
            }
            dab(x,y,18,18,0,0xffc496,.86);
        }
    }
    texture.needsUpdate=true;
}
function projectGlass(object,texture,p){
    const g=object.geometry,pos=g.attributes.position,material=object.material;
    if(!g.attributes.uv2)g.setAttribute('uv2',new root.THREE.BufferAttribute(new Float32Array(pos.count*2),2));
    const uv=g.attributes.uv2,[dx,dy,dz]=p.direction;
    for(let i=0;i<pos.count;i++){
        const y=object.position.y+pos.getY(i);
        const x=object.position.x+pos.getX(i)-y*dx/dy,z=object.position.z+pos.getZ(i)-y*dz/dy;
        uv.setXY(i,(.8*x+.6*z)/36,(.8*z-.6*x)/36);
    }
    uv.needsUpdate=true;
    if(!material.lightMap){material.lightMap=texture;material.needsUpdate=true}
    // Keep amber pools on the paving below the scarab's warm charge cue.
    const bounce=p.id==='tide'?.5:.24;
    const paving=p.id==='ember'?.53:1;
    material.lightMapIntensity=p.gain*(object.name==='Curved masonry'?1:object.position.y>3?bounce:paving);
}
function pigments({world,wallTextures,floorTexture,depth}){
    const surfaces=new Map(),walls=[],stone=[];
    let glass;
    function remember(color,field){
        if(color&&!surfaces.has(color))surfaces.set(color,[color.clone(),field]);
    }
    world.traverse(o=>{
        const m=o.material;
        if(!m)return;
        if(m.map&&wallTextures.includes(m.map))remember(m.color,'stone');
        else if(m.map&&m.map===floorTexture)remember(m.color,'paving');
        else if(m.uniforms?.sun&&m.uniforms.clockTime)remember(m.uniforms.sun.value,'glass');
        if(o.name==='Curved masonry'||m.map===floorTexture)stone.push(o);
        if(o.name==='Curved masonry'){
            const {position,normal,color}=o.geometry.attributes;
            walls.push({position,normal,color,base:color.array.slice()});
        }
    });
    return p=>{
        // Retain some of each district's stone and stained glass.
        const target=new root.THREE.Color();
        for(const [color,[base,field]] of surfaces){
            color.copy(base).lerp(target.setHex(p[field]),field==='glass'?.82:depth===1?.66:.5);
            if(field!=='glass')color.multiplyScalar(p.id==='tide'?.66:.73);
        }
        if(stone.length){
            if(!glass){
                const T=root.THREE;
                glass=new T.DataTexture(new Uint8Array(256*256*4),256,256);
                glass.wrapS=glass.wrapT=T.RepeatWrapping;
                glass.generateMipmaps=true;
                glass.magFilter=T.LinearFilter;
                glass.minFilter=T.LinearMipMapLinearFilter;
                stone[0].userData.disposableTexture=glass;
            }
            paintGlass(glass,p);
            for(const o of stone)projectGlass(o,glass,p);
        }
        // Existing contour bands interpolate the gradient. Coincident
        // columns share coordinates and normals, even across batch seams.
        const [x,,z]=p.direction,span=Math.hypot(x,z);
        for(const {position,normal,color,base} of walls){
            for(let i=0;i<position.count;i++){
                const y=position.getY(i);
                const face=(normal.getX(i)*x+normal.getZ(i)*z)/span;
                const sweep=Math.sin(position.getX(i)*.71+position.getZ(i)*.43-y*.53);
                const rim=Math.max(0,Math.min(1,(y-.65)/3.3))*(.6+.27*face+.13*sweep);
                const low=Math.max(0,1-y*.52);
                for(let c=0;c<3;c++)color.array[3*i+c]=base[3*i+c]*(1+low*(p.foot[c]-1)+rim*(p.lip[c]-1));
            }
            color.needsUpdate=true;
        }
    };
}
function open(id,lining){
    const sheet=id==='sheet'&&root.parent&&root.parent!==root;
    const choice=studies.find(p=>p.id===id&&p.id!=='control');
    if(!sheet&&!choice)return null;
    const materialSheet=sheet&&lining==='sheet',bowSheet=sheet&&lining==='bows';
    let rig,paint,originalLamp,dress;
    return {
        sheet:!!sheet,
        lights(context){
            if(sheet){rig=context;return}
            const {light,depth}=context;
            if(originalLamp==null)originalLamp=light.color.getHex();
            if(!depth){light.color.setHex(originalLamp);return}
            lightRig(context,choice);
        },
        surfaces(context){
            if(!context.depth)return;
            const tint=pigments(context);
            if(sheet){
                paint=tint;
                if(materialSheet){
                    const {world,depth,wallTextures,floorTexture}=context;
                    const ribs=world.getObjectByName('Waterworks ribs');
                    dress=id=>{
                        root.VaultCraft.surfaces(wallTextures,floorTexture,id==='plain'?0:depth);
                        const built=id!=='plain'&&id!=='patina';
                        if(ribs)ribs.visible=built;
                        context.fittings?.select?.(id);
                        for(const station of context.stations||[])station.visible=built;
                    };
                }
            }
            else tint(choice);
        },
        async capture(draw,poseBow){
            if(!sheet)return;
            const post=(msg,transfer=[])=>root.parent.postMessage({vaultStudy:msg},
                root.location.origin==='null'?'*':root.location.origin,transfer);
            const renderer=rig?.renderer;
            try{
                if(!renderer||!paint)throw Error('The opening floor was unavailable.');
                if(!root.createImageBitmap)throw Error('This browser cannot transfer WebGL stills.');
                // One paused game, one camera, one WebGL context. Read each
                // frame before the browser clears its drawing buffer.
                for(const p of bowSheet?bows:materialSheet?finishes:studies){
                    if(bowSheet)poseBow(p.id);
                    else if(materialSheet){
                        dress(p.id);
                        if(p.id==='sunset'){lightRig(rig,studies[1]);paint(studies[1])}
                    }else if(p.id!=='control'){lightRig(rig,p);paint(p)}
                    draw();
                    if(renderer.getContext().isContextLost())throw Error('The 3D context was interrupted.');
                    const bitmap=await root.createImageBitmap(renderer.domElement);
                    const {calls,triangles}=renderer.info.render;
                    post({id:p.id,bitmap,calls,triangles},[bitmap]);
                }
            }catch(error){
                post({error:error.message||'Unable to capture this view.'});
            }finally{
                rig=paint=dress=null;
                renderer?.dispose();
                renderer?.forceContextLoss?.();
                post({done:true});
            }
        }
    };
}
const api={studies,finishes,bows,open};
if(typeof module==='object')module.exports=api;
else root.VaultLighting=api;
})(globalThis);
