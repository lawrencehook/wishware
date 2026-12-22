// One linear data map for all nine primaries outside the singing bank.
// RG = signed slope, B = pigmentation, A = roughness. Keep eye UVs at zero.
(function(root){
'use strict';
const T=root.THREE;
const source=typeof document!=='undefined'&&document.currentScript?.src;
const kinds=['fur','scale','hide','feather','shell','metal','membrane','wood'];
const tiles={};
for(const [i,key] of kinds.entries()){
    tiles[key]=new T.Vector4(240/1024,240/512,(i%4*256+8)/1024,(Math.floor(i/4)*256+8)/512);
}
const identity=new T.Vector4(1,1,0,0);
let atlas;
function finish(material,rect){
    if(!atlas){
        atlas=source?new T.TextureLoader().load(new URL('assets/creature-surface.webp',source).href):new T.Texture();
        atlas.flipY=false;
        atlas.name='Bellwick · creature surfaces';
        atlas.generateMipmaps=true;
        atlas.minFilter=T.LinearMipMapLinearFilter;
    }
    material.normalMap=atlas;
    material.customProgramCacheKey=()=>'bellwick-coat-v1';
    material.onBeforeCompile=shader=>{
        shader.uniforms.coatRect={value:rect};
        shader.fragmentShader='uniform vec4 coatRect;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
            #include <roughnessmap_fragment>
            vec2 coatUV=vUv * coatRect.xy + coatRect.zw;
            vec4 detailTex=texture2D(normalMap,coatUV);
            float coatWeight=step(0.002,coatUV.y);
            float grain=(detailTex.b - 0.502)*coatWeight;
            diffuseColor.rgb*=1.0+grain*vec3(1.09,1.14,1.22);
            roughnessFactor=mix(roughnessFactor,detailTex.a,coatWeight);
        `).replace('#include <normal_fragment_maps>',`
            vec2 relief=(detailTex.rg-vec2(0.502))*coatWeight*.82;
            normal=perturbNormal2Arb(-vViewPosition,normal,vec3(relief,1.0),faceDirection);
        `);
    };
}
function studio(root){
    root.traverse(o=>{
        const tile=tiles[o.userData.surface];
        if(!tile||!o.isMesh||!o.geometry.attributes.uv)return;
        if(o.material.userData.studioPaint){
            o.material=o.material.clone();
            delete o.material.userData.studioPaint;
        }
        finish(o.material,tile);
    });
}
function pack(o,buffer,offset){
    const r=tiles[o.userData.surface],uv=o.geometry.attributes.uv;
    if(!r||!uv)return;
    for(let i=0;i<uv.count;i++){
        buffer[2*(offset+i)]=Math.round(65535*(r.z+r.x*Math.max(0,Math.min(1,uv.getX(i)))));
        buffer[2*(offset+i)+1]=Math.round(65535*(r.w+r.y*Math.max(0,Math.min(1,uv.getY(i)))));
    }
}
function field(geo,mat,uv){
    geo.setAttribute('uv',new T.BufferAttribute(uv,2,true));
    finish(mat,identity);
}
root.CreatureSurface={studio,field,pack,kinds};
})(window);
