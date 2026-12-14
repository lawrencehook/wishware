// Offline relief authoring for creature-surface.js. No per-frame noise or CPU synthesis.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const width=1024,height=512,stride=4*width+1,pixels=Buffer.alloc(height*stride);
const {sin,cos,PI,abs,exp,floor,min,max,hypot}=Math,tau=2*PI;
let state=52392;
const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
const fract=x=>x-floor(x),smooth=x=>x*x*(3-2*x);
const byte=n=>max(0,min(255,Math.round(255*n)));
const cells=Float32Array.from({length:256*256},()=>random()*2-1);
function noise(u,v,a,b){
    const x=u*a,y=v*b,i=floor(x),j=floor(y),s=smooth(fract(x)),t=smooth(fract(y));
    const get=(x,y)=>cells[(((x%a+a)%a)&255)+256*(((y%b+b)%b)&255)];
    return ((1-s)*get(i,j)+s*get(i+1,j))*(1-t)+((1-s)*get(i,j+1)+s*get(i+1,j+1))*t;
}
const n=240,wrap=x=>(x+n)%n;
for(let tile=0;tile<8;tile++){
    const relief=new Float32Array(n*n),tone=new Float32Array(n*n),rough=new Float32Array(n*n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const k=i+j*n,u=i/n,v=j/n;
        const grain=noise(u,v,126,97),patch=noise(u,v,13,9),curl=noise(u,v,6,5);
        const mottling=.045*patch+.058*curl;
        let h=0,p=0,r=.55;
        switch(tile){
        case 0:{ // Swept undercoat with longer overlapping guard hairs.
            const w=u+.013*curl+.005*patch+.013*sin(tau*(2*v+u));
            const hair=noise(w,v,153,17),tuft=noise(w,v,42,7);
            h=.31*hair+.23*tuft+.12*grain;p=.17*hair+.093*tuft+mottling;r=.81-.07*hair;break;
        }
        case 1:{ // Staggered crescent edges on wet scales.
            const row=floor(17*v),x=fract(u*27+.5*(row%2))-.5;
            const y=fract(17*v)-.63+1.28*x*x;
            const border=exp(-105*y*y),rim=exp(-112*(y+.14)**2);
            h=.33*rim-.36*border+.053*grain;
            p=mottling+.14*rim-.27*border+.046*grain;r=.32+.15*border+.035*patch;break;
        }
        case 2:{ // Soft worn hide with pores in irregular clusters.
            const pores=max(0,noise(u,v,74,52)-.41)**2;
            h=.18*grain-1.5*pores+.23*patch;p=mottling-.65*pores+.062*grain;r=.67+.08*grain;break;
        }
        case 3:{ // Feather shaft and paired diagonal barbs.
            const x=fract(u*2+.04*curl)-.5;
            const shaft=exp(-840*x*x),barb=noise(u,v-.56*abs(x)+.012*patch,8,99);
            h=.24*barb+.54*shaft+.077*grain;p=.18*barb+.22*shaft+.63*mottling;r=.62-.21*shaft;break;
        }
        case 4:{ // Growth rings in lacquered chitin.
            const ring=sin(tau*(v*14+.66*curl+.23*patch));
            const edge=max(0,ring)**6;
            h=.28*edge+.14*grain+.13*patch;p=mottling+.044*ring-.14*edge+.06*grain;r=.39+.07*grain+.16*edge;break;
        }
        case 5:{ // Brushed bronze, oxidized stipples and pinholes.
            const cut=noise(u,v+.03*curl,5,171),pit=max(0,grain+.41*patch-.57);
            h=.15*cut-.65*pit+.09*grain;p=.085*cut-.39*pit+.7*mottling;r=.41+.12*cut+.34*pit;break;
        }
        case 6:{ // Fine wing capillaries between taut folds.
            const ridge=sin(tau*(u*13+curl*.35+patch*.23+v));
            const vein=max(0,ridge)**9;
            h=.16*ridge+.32*vein+.085*grain;p=.06*ridge-.235*vein+mottling+.04*grain;r=.48+.16*vein;break;
        }
        case 7:{ // Long grain with darker splits.
            const fiber=noise(u+.042*curl+.007*patch,v,94,5);
            h=.28*fiber+.083*grain+.36*patch;p=mottling+.17*fiber+.06*grain;r=.71+.1*fiber;break;
        }}
        relief[k]=h;tone[k]=p;rough[k]=r;
    }
    // Repeat eight texels into each gutter to protect adjacent mip levels.
    for(let y=-8;y<n+8;y++)for(let x=-8;x<n+8;x++){
        const i=wrap(x),j=wrap(y),k=j*n+i;
        const at=(floor(tile/4)*256+y+8)*stride+1+4*(tile%4*256+x+8);
        pixels[at]=byte(.502+.55*(relief[j*n+wrap(i-1)]-relief[j*n+wrap(i+1)]));
        pixels[at+1]=byte(.502+.55*(relief[wrap(j-1)*n+i]-relief[wrap(j+1)*n+i]));
        pixels[at+2]=byte(.502+tone[k]);pixels[at+3]=byte(max(.25,rough[k]));
    }
}
function uint(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(name,data){const b=Buffer.concat([Buffer.from(name),data]);return Buffer.concat([uint(data.length),b,uint(z.crc32(b))])}
fs.writeFileSync(path.join(__dirname,'../assets/creature-surface.png'),Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([uint(width),uint(height),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',z.deflateSync(pixels,{level:9})),chunk('IEND',Buffer.alloc(0))
]));
