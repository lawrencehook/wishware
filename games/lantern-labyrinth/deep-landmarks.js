// Fixed, shallow relief on the arrival arch. Work in local rail coordinates.
// Bake enamel, bronze and highlights into one opaque mesh per survey.
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.DeepLandmarks=factory();
})(globalThis,function(){
    'use strict';
    const names={18:'Wax lanterns',24:'Breathing pipes',27:'Tide scrolls'};
    const iron=0x312131,shadow=0x181b2a,brass=0xd78a46,shine=0xffda89;
    function build(T,rail,depth,mouth){
        if(!Number.isInteger(depth)||!Object.hasOwn(names,depth))return null;
        const positions=[],colors=[],faces=[],tone=new T.Color();
        function point(x,y,d,c,gain=1){
            positions.push(x,y,mouth-d);
            tone.setHex(c).convertSRGBToLinear();
            colors.push(tone.r*gain,tone.g*gain,tone.b*gain);
            return positions.length/3-1;
        }
        // A stamped plaque with a stepped edge. The same profile can form
        // a hexagonal cell, a round gauge or a seed of sea glass.
        function disc(x,y,n,profile){
            let prev;
            for(const [r,d,c] of profile){
                const base=positions.length/3;
                if(!r)point(x,y,d,c);
                for(let i=0;i<n;i++){
                    const a=Math.PI*2*i/n;
                    if(r)point(x+r*Math.sin(a),y+r*Math.cos(a),d,c,.84+.24*Math.cos(a-.6));
                    if(prev===undefined)continue;
                    const j=(i+1)%n;
                    if(r)faces.push(prev+i,base+i,prev+j,base+i,base+j,prev+j);
                    else faces.push(prev+i,base,prev+j);
                }
                prev=base;
            }
        }
        // Join paired edges, retaining the hand-painted value change across
        // a narrow strip or the length of a curl.
        function strip(count,section){
            for(let i=0;i<=count;i++){
                const [a,b]=section(i/count);
                const j=point(...a);
                point(...b);
                if(i)faces.push(j-2,j,j-1,j-1,j,j+1);
            }
        }
        function line(x,y,u,v,w,d,c){
            const h=w*.5/Math.hypot(x-u,y-v),dx=(v-y)*h,dy=(x-u)*h;
            strip(1,t=>[[t?u-dx:x-dx,t?v-dy:y-dy,d,c,.62],[t?u+dx:x+dx,t?v+dy:y+dy,d,c,1.18]]);
        }
        function mounting(x,w){
            // A real metal backing meets the column from both sides.
            const a=x-w*.5,b=x+w*.5;
            for(const u of [a,b])strip(1,t=>[[u,.82,.16+t*.2,shadow],[u,3.15,.16+t*.2,iron]]);
            line(x,.82,x,3.15,w,.302,shadow);
        }
        function wax(side){
            // A few cells are dark and spent. The others hang off the
            // diagonal comb, with warm spill under their lower rims.
            for(const [u,y,r,lit] of [
                [1.88,3.45,.43,1],[2.58,3.45,.43,side<0],[3.28,3.45,.43,0],
                [1.53,4.06,.43,0],[2.23,4.06,.43,1],[2.93,4.06,.43,side>0],
                [1.88,4.67,.43,1],[2.58,4.67,.43,0],
                [1.88,2.67,.32,0],[1.88,2.11,.32,1],[1.88,1.55,.32,1]
            ]){
                const x=side*u;
                disc(x,y,6,[[r,-.08,iron],[r,.34,0x71372e],[.9*r,.41,shine],[.76*r,.43,brass],
                    [.72*r,.32,lit?0xbf511e:iron],[0,.36,lit?0xffdf61:0x6c3923]]);
            }
            for(const [u,y,length] of [[1.88,1.38,.51],[2.52,3.13,.29],[2.68,3.14,.54]]){
                const x=side*u;
                line(x,y,x,y-length,.075,.39,brass);
                disc(x,y-length,7,[[.065,.39,brass],[0,.45,shine]]);
            }
        }
        function pipes(side){
            // An emerald pressure dial, four graduated pipes and the rail
            // that carries them out from the stone capital.
            const x=side*1.88;
            mounting(x,.16);
            line(x,3.14,3.32*side,3.14,.24,.25,iron);
            line(x,3.17,3.32*side,3.17,.075,.27,brass);
            for(let i=0;i<4;i++){
                const u=side*(1.94+i*.38),top=4.96-i*.39;
                strip(12,t=>{
                    const a=t*2*Math.PI,dx=.17*Math.cos(a),d=.26+.17*Math.sin(a);
                    const gain=.2+.85*Math.pow(Math.max(0,Math.sin(a+.45)),4);
                    return [[u+dx,3.16,d,brass,gain],[u+dx,top,d,shine,gain]];
                });
                for(const y of [3.32,top-.1,top]){
                    line(u-.18,y,u+.18,y,.075,.44,y===top-.1?iron:shine);
                }
            }
            line(x,.76,x,3.17,.18,.32,iron);
            line(x,.78,x,3.16,.09,.33,brass);
            for(const y of [1.02,1.28,2.65,2.91])line(x-.15,y,x+.15,y,.09,.35,shine);
            disc(x,2,24,[[.36,.2,shadow],[.36,.38,iron],[.32,.43,shine],[.27,.43,brass],[.25,.4,shadow],[0,.38,0x278778]]);
            for(let i=-4;i<=4;i++){
                const a=i*.49,s=Math.sin(a),c=Math.cos(a);
                line(x+s*.17,2+c*.17,x+s*.23,2+c*.23,.018,.44,i>2?0xff8844:0xfff0b3);
            }
            line(x,2,x+side*.124,2.14,.036,.45,0xffb647);
            disc(x,2,8,[[.055,.455,brass],[0,.47,shine]]);
        }
        function tides(side){
            // Sweep from the pier into a curling crest. Carry the carved
            // edges back to the bronze socket for side views on the return.
            const layers=[0x103646,0x136479,0x43b9b3,0xb4f2db];
            const edge=(t,j,d,c)=>{
                const a=3.72-7.55*t,r=1.01-.96*t,w=.13+.14*Math.sin(t*Math.PI);
                const radius=r+w*(j*.5-1)*Math.sqrt(1-t);
                return [side*(2.73+radius*Math.cos(a)),3.83+radius*Math.sin(a),d??.32+.16*Math.sin(.73*j),
                    c,.62+.5*Math.sin(t*13+.6)**2];
            };
            for(let i=0;i<4;i++)strip(36,t=>[edge(t,i,null,layers[i]),edge(t,i+1,null,layers[i])]);
            for(const i of [0,4])strip(36,t=>[edge(t,i,null,0x267688),edge(t,i,.14,shadow)]);
            strip(36,t=>[edge(t,0,.14,0x103646),edge(t,4,.14,0x43b9b3)]);
            const x=side*1.88;
            mounting(x,.46);
            disc(x,3.18,8,[[.22,.17,iron],[.2,.36,brass],[.14,.39,0x136479],[0,.42,0x43b9b3]]);
            for(let i=0;i<6;i++){
                const y=.99+i*.35;
                line(x-side*.25,y,x+side*.25,y+.19,.26,.32,0x143747);
                line(x-side*.25,y+.06,x+side*.25,y+.25,.095,.35,0x58c6bd);
            }
            for(const y of [.91,3.04]){
                line(x-.29,y,x+.29,y,.12,.38,brass);
                disc(x,y,8,[[.115,.39,shine],[.085,.42,0x1e6170],[0,.52,0xcaffed]]);
            }
        }
        for(const side of [-1,1]){
            if(depth===18)wax(side);
            else if(depth===24)pipes(side);
            else tides(side);
        }
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        geo.setIndex(faces);
        const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
        mesh.name=names[depth];
        rail.add(mesh);
        return mesh;
    }
    return {build};
});
