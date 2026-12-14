const {test}=require('node:test');
const assert=require('node:assert/strict');
const Geometry=require('../plan-geometry');
const plans=require('../design/layouts');

function signedArea(loop){
    let sum=0,a=loop.at(-1);
    for(const b of loop){
        sum+=a[0]*b[1]-b[0]*a[1];
        a=b;
    }
    return sum*.5;
}
const orient=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
function intersects(a,b,c,d) {
    for(let k=0;k<2;k++){
        if(Math.max(a[k],b[k])<Math.min(c[k],d[k])||Math.max(c[k],d[k])<Math.min(a[k],b[k]))return false;
    }
    return orient(a,b,c)*orient(a,b,d)<=0&&orient(c,d,a)*orient(c,d,b)<=0;
}
function contains(loops,x,y){
    let inside=false;
    for(const ring of loops){
        let a=ring.at(-1);
        for(const b of ring){
            if((a[1]>y)!==(b[1]>y)&&x<a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]))inside=!inside;
            a=b;
        }
    }
    return inside;
}

test('study tracing preserves the main width and gives narrow paths twelve pixels',()=>{
    const loops=Geometry.trace({main:'M20 50 L100 50',bypass:'M80 50 L80 100',sites:[20,50,22],width:28});
    assert.equal(loops.length,1);
    for(const sign of [-1,1]){
        assert.ok(contains(loops,50,50+sign*13.6));
        assert.ok(!contains(loops,50,50+sign*14.4));
        assert.ok(contains(loops,80+sign*5.6,80));
        assert.ok(!contains(loops,80+sign*6.4,80));
        assert.ok(contains(loops,20,50+sign*21.6));
        assert.ok(!contains(loops,20,50+sign*22.4));
    }
});
for(const [index,islands] of [[1,3],[2,9],[3,0],[4,6],[24,4]]){
    const study=plans[index-1];
    test(study.name+' has one walkable region and simple, disjoint oriented boundaries',()=>{
        const loops=Geometry.trace(study);
        assert.equal(Geometry.trace(study),loops);
        assert.equal(loops.length,islands+1);
        const edges=[];
        for(const [i,ring] of loops.entries()){
            assert.ok(signedArea(ring)*(i?-1:1)>=36);
            assert.ok(ring.length>=3);
            let a=ring.at(-1);
            for(const b of ring){
                assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>.02);
                for(const [c,d] of edges){
                    if(a===d||b===c)continue;
                    assert.ok(!intersects(a,b,c,d),'contours cross at '+a+' to '+b+' and '+c+' to '+d);
                }
                edges.push([a,b]);
                a=b;
            }
        }
        const ends=study.main.match(/-?\d+/g).map(Number);
        assert.ok(contains(loops,ends[0],ends[1]));
        assert.ok(contains(loops,ends.at(-2),ends.at(-1)));
        for(let i=0;i<study.sites.length;i+=3)assert.ok(contains(loops,study.sites[i],study.sites[i+1]));
    });
}
