// Small CPU rasterizer for live portraits when WebGL is unavailable.
// A fixed light rig and depth buffer keep overlapping claws, wings and crests legible.
(() => {
const T=window.THREE;
function pixels(pivot,width,height){
    pivot.updateMatrixWorld(true);
    const depth=new Float32Array(width*height).fill(-Infinity),rgba=new Uint8ClampedArray(width*height*4);
    const view=new T.Matrix4().makeRotationX(.13);
    const matrix=new T.Matrix4(),normal=new T.Matrix3();
    const v=new T.Vector3(),n=new T.Vector3(),c=new T.Color();
    const exposure=x=>255*Math.pow(Math.min(1,Math.max(0,x)),1/2.2);
    pivot.traverse(o=>{
        // The frog cornea is a transparent procedural reflection. Rasterize
        // the underlying eye rather than treating that shader as opaque.
        if(!o.isMesh || !o.visible || o.material.userData.reflection || (o.material.isShaderMaterial&&o.material.transparent))return;
        matrix.multiplyMatrices(view,o.matrixWorld);
        normal.getNormalMatrix(matrix);
        const {position,color,normal:normals}=o.geometry.attributes;
        const mat=o.material,idx=o.geometry.index;
        const data=new Float32Array(position.count*6);
        for(let i=0;i<position.count;i++){
            v.fromBufferAttribute(position,i).applyMatrix4(matrix);
            n.fromBufferAttribute(normals,i).applyNormalMatrix(normal);
            const key=Math.max(0,-.46*n.x+.73*n.y+.5*n.z);
            const rim=Math.max(0,.61*n.x+.55*n.y-.59*n.z);
            const fill=Math.max(0,.8*n.x+.45*n.z);
            const glow=mat.emissiveIntensity||0;
            c.copy(mat.color);
            if(color)c.multiply(new T.Color().fromBufferAttribute(color,i));
            const j=i*6;
            data[j]=width/2+v.x*height/4;data[j+1]=height/2-v.y*height/4;data[j+2]=v.z;
            const ambient=mat.isMeshBasicMaterial?1:.26;
            data[j+3]=exposure(c.r*(ambient+key+.24*fill+rim)+glow*(mat.emissive?.r||0));
            data[j+4]=exposure(c.g*(ambient+.87*key+.44*fill+rim*.61)+glow*(mat.emissive?.g||0));
            data[j+5]=exposure(c.b*(ambient+.7*key+.81*fill+rim*.3)+glow*(mat.emissive?.b||0));
        }
        for(let i=0;i<(idx||position).count;i+=3){
            const a=6*(idx?idx.getX(i):i), b=6*(idx?idx.getX(i+1):i+1), d=6*(idx?idx.getX(i+2):i+2);
            const ax=data[a],ay=data[a+1],bx=data[b],by=data[b+1],cx=data[d],cy=data[d+1];
            const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
            if(Math.abs(det)<.0001)continue;
            const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(width-1,Math.max(ax,bx,cx));
            const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(height-1,Math.max(ay,by,cy));
            for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
                const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det;
                const w=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det;
                const f=1-u-w;
                if(u<0||w<0||f<0)continue;
                const z=u*data[a+2]+w*data[b+2]+f*data[d+2],p=y*width+x;
                if(z<=depth[p])continue;
                depth[p]=z;
                for(let k=0;k<3;k++)rgba[4*p+k]=u*data[a+3+k]+w*data[b+3+k]+f*data[d+3+k];
                rgba[4*p+3]=255;
            }
        }
    });
    return rgba;
}
window.portraitPixels=pixels;
window.sculptPortrait=(ctx,id,rank,t)=>{
    if(!ctx.canvas?.width || typeof ctx.canvas.width!=='number')return;
    const model=window.studio.sculpt(id,rank);
    model.pose(t);model.pivot.rotation.y=-.38;
    const width=Math.min(600,ctx.canvas.width),height=width*2/3;
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    canvas.getContext('2d').putImageData(new ImageData(pixels(model.pivot,width,height),width,height),0,0);
    ctx.fillStyle='#182332';ctx.fillRect(0,0,360,240);ctx.drawImage(canvas,0,0,360,240);
    model.dispose();
};
})();
