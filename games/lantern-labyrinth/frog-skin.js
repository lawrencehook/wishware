// A single seamless skin atlas for all Reed Choir stages. The RG channels hold
// tangent slopes, B holds mottling, A holds the pale rims of pigment cells.
// Mipmaps filter all four together as the camera backs away.
(() => {
'use strict';
const T=window.THREE;
let atlas;
function makeAtlas(){
    const w=1024,h=512,n=w*h;
    const pixels=new Uint8Array(n*4);
    const pigment=new Float32Array(n),relief=new Float32Array(n);
    let seed=0x83491;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const byte=v=>Math.max(0,Math.min(255,Math.round(v)));
    // Periodic clouds at several scales break up the large painted markings.
    function clouds(cell,strength,height){
        const cols=w/cell,rows=h/cell;
        const knots=Float32Array.from({length:cols*(rows+1)},()=>2*rand()-1);
        for(let y=0;y<h;y++){
            const a=Math.floor(y/cell)*cols,b=a+cols;
            let v=y%cell/cell;v*=v*(3-2*v);
            for(let x=0;x<w;x+=cell){
                const i=x/cell,j=(i+1)%cols;
                const left=knots[a+i]*(1-v)+knots[b+i]*v;
                const right=knots[a+j]*(1-v)+knots[b+j]*v;
                for(let k=0;k<cell;k++){
                    let u=k/cell;u*=u*(3-2*u);
                    const f=left+(right-left)*u,p=y*w+x+k;
                    pigment[p]+=strength*f;
                    relief[p]+=height*f;
                }
            }
        }
    }
    clouds(64,40,0);clouds(16,26,.18);clouds(4,14,.24);clouds(2,6,.12);
    // Raised granules and scattered, warm-edged dark freckles. Widen the
    // stamps towards the poles to account for longitude compression.
    for(let k=0;k<5700;k++){
        const x=rand()*w,y=h*Math.acos(2*rand()-1)/Math.PI;
        const fleck=k<460,r=fleck?3+rand()**2*9:1.4+rand()*2.4;
        const rx=r/(.35+.65*Math.sin(y*Math.PI/h));
        const dark=rand()<.72,shade=fleck?(dark?-116:95):rand()*36-14;
        const bump=fleck?.24:.32+rand()*.41;
        for(let j=Math.max(0,Math.ceil(y-r));j<=Math.min(h-1,y+r);j++){
            for(let i=Math.ceil(x-rx);i<=x+rx;i++){
                const d=((i-x)/rx)**2+((j-y)/r)**2;
                if(d>=1)continue;
                const p=j*w+((i+w)%w);
                const core=1-d;
                relief[p]+=bump*core*core;
                pigment[p]+=shade*Math.min(1,core*core*3);
                if(fleck)pixels[p*4+3]=byte(215*Math.max(0,1-4*Math.abs(d-.65)));
            }
        }
    }
    for(let y=0;y<h;y++){
        const fade=Math.min(1,y/30,(h-1-y)/30);
        for(let x=0;x<w;x++){
            const p=y*w+x,idx=4*p;
            const du=relief[y*w+(x+w-1)%w]-relief[y*w+(x+1)%w];
            const dv=relief[Math.max(0,p-w)]-relief[Math.min(n-1,p+w)];
            pixels[idx]=byte(128+du*130*fade);
            pixels[idx+1]=byte(128+dv*130*fade);
            pixels[idx+2]=byte(128+pigment[p]*fade);
            pixels[idx+3]*=fade;
        }
    }
    const map=new T.DataTexture(pixels,w,h,T.RGBAFormat);
    map.wrapS=T.RepeatWrapping;
    map.generateMipmaps=true;
    map.minFilter=T.LinearMipMapLinearFilter;
    map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    return map;
}
function finish(material,soft=false){
    atlas??=makeAtlas();
    material.normalMap=atlas;
    material.customProgramCacheKey=()=>soft?'reed-choir-throat':'reed-choir-skin-v2';
    material.onBeforeCompile=shader=>{
        // The field batch uses negative UVs for eyes, petals, lily and tongue.
        // Sample unconditionally so derivatives stay defined on triangle edges.
        shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
            #include <roughnessmap_fragment>
            vec4 coatTex = texture2D(normalMap, vUv);
            float coatMask = step(0.0,vUv.y);
            float sheath = ${soft?"1.0":"step(1.5,vUv.x)"};
            float pigment = (coatTex.b - 0.502) * coatMask * (1.0 - 0.79 * sheath);
            float rim = coatTex.a * coatMask * (1.0 - sheath);
            diffuseColor.rgb *= 1.0 + pigment * vec3(1.33,1.11,0.94);
            diffuseColor.rgb += rim * vec3(0.19,0.13,0.038);
            roughnessFactor = mix(roughnessFactor, clamp(0.56 - sheath * 0.12 + 0.32 * pigment - 0.25 * rim,0.31,0.72),coatMask);
        `).replace('#include <normal_fragment_maps>',`
            vec2 slopes = (coatTex.rg - vec2(0.502)) * 0.63 * coatMask * (1.0 - 0.46 * sheath);
            normal = perturbNormal2Arb(-vViewPosition, normal, vec3(slopes,1.0),faceDirection);
        `);
    };
}
function studio(pivot){
    pivot.traverse(o=>{
        if(!o.isMesh||!o.userData.frogSkin)return;
        // The study shares palette materials with other monster families.
        if(o.material.userData.studioPaint){
            o.material=o.material.clone();
            delete o.material.userData.studioPaint;
        }
        finish(o.material,o.userData.frogSkin==='soft');
    });
}
function field(geometry,material,uv){
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    finish(material);
}
window.FrogSkin={studio,field};
})();
