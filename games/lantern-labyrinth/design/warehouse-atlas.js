// Run with Node after editing any sculpt. The same atlas serves the overview and distant displays.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const T=require('../../../libs/three-0.128.0/three.min.js');
global.window={THREE:T};
require('../enemy-model');
for(const f of ['sculpts-a','sculpts-b','sculpts-c','sculpts-live','portrait','studio'])require('./'+f);
const tile=128,width=tile*16,height=tile*12,stride=width*4+1;
const out=Buffer.alloc(height*stride);
for(let i=0;i<185;i++){
    const model=1+Math.floor(i/5),rank=1+i%5;
    const rig=window.studio.sculpt(model,rank);
    rig.pose(.8);
    // The eel faces along its spine. A three-quarter view exposes the tail.
    rig.pivot.rotation.y=model===9?-.98:-.22;
    const box=new T.Box3().setFromObject(rig.pivot),size=box.getSize(new T.Vector3());
    const scale=3.68/Math.max(size.x,size.y+.13*size.z);
    rig.pivot.scale.multiplyScalar(scale);
    rig.pivot.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale);
    const pixels=window.portraitPixels(rig.pivot,tile*2,tile*2);
    for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){
        const j=4*((i%16)*tile+x)+(Math.floor(i/16)*tile+y)*stride+1;
        const k=(y*tile*4+x*2)*4;
        let alpha=0;
        for(const offset of [0,4,8*tile,8*tile+4])alpha+=pixels[k+offset+3];
        if(!alpha)continue;
        for(let c=0;c<3;c++){
            const value=pixels[k+c]+pixels[k+c+4]+pixels[k+c+8*tile]+pixels[k+c+8*tile+4];
            out[j+c]=Math.min(255,Math.round(value*255/alpha));
        }
        out[j+3]=Math.round(alpha/4);
    }
    rig.dispose();
}
function uint(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(name,data){const b=Buffer.concat([Buffer.from(name),data]);return Buffer.concat([uint(data.length),b,uint(z.crc32(b))])}
fs.writeFileSync(path.join(__dirname,'../assets/warehouse.png'),Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([uint(width),uint(height),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',z.deflateSync(out,{level:9})),chunk('IEND',Buffer.alloc(0))
]));
