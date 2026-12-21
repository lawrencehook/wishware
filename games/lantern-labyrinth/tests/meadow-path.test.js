'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame,THREE:T,press}=require('./harness');

test('Foxglove wears the existing walking loop in a single draw, from Ember to Clover',t=>{
    const game=openGame({town:true,lowGraphics:true});
    t.after(()=>game.window.close());
    game.api.start();
    const {world}=game.api.state;
    const paths=world.children.filter(o=>o.name==='Foxglove footpath');
    assert.equal(paths.length,1);
    const trail=paths[0],g=trail.geometry,{position,color,normal,uv}=g.attributes;
    assert.ok(g.index.count/3<=1152);
    const bytes=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,g.index.array.byteLength);
    assert.ok(bytes<=124416);
    assert.equal(trail.castShadow,false);
    assert.equal(trail.receiveShadow,true);
    assert.ok(trail.material.transparent&&!trail.material.depthWrite);
    assert.ok(trail.renderOrder<0,'paint the translucent verge under the animals');
    let shared=false;
    world.traverse(o=>{if(o!==trail&&o.material?.map===trail.material.map)shared=true});
    assert.ok(shared&&trail.material.map?.isTexture,'borrow a grain texture from the square');
    for(const a of [position,color,normal,uv]){
        assert.equal(a.count,position.count);
        assert.ok(a.array.every(Number.isFinite));
    }
    for(let i=0;i<position.count;i++){
        assert.ok(position.getY(i)>0&&position.getY(i)<.03);
        assert.ok(normal.getY(i)>.99,'all paint faces up');
        assert.ok(color.getW(i)>=0&&color.getW(i)<=1);
    }
    const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
    const loop=[[22.4,24.5],[22.4,21.7],[31,21.7],[40,25],[46,23],[50,24],[52,32],
        [47,40],[43,46],[35,49],[25,48],[23,41],[22.4,32]];
    const curve=new T.CatmullRomCurve3(loop.map(([x,z])=>new T.Vector3(x,.9,z)));
    const lane=curve.getSpacedPoints(400).filter(p=>Math.max(p.x,p.z)>34);
    const point=new T.Vector3(),triangle=new T.Triangle(),weights=new T.Vector3();
    for(const p of lane){
        ray.set(p,down);
        const hits=ray.intersectObject(trail);
        const underfoot=hits.some(({face,point})=>{
            const {a,b,c}=face;
            triangle.a.fromBufferAttribute(position,a);
            triangle.b.fromBufferAttribute(position,b);
            triangle.c.fromBufferAttribute(position,c);
            triangle.getBarycoord(point,weights);
            const opacity=weights.x*color.getW(a)+weights.y*color.getW(b)+weights.z*color.getW(c);
            return opacity>(Math.max(p.x,p.z)>39.5?.93:.08);
        });
        assert.ok(underfoot,'continuous footpath at '+[p.x,p.z]);
    }
    for(const bed of world.children.filter(o=>/autumn brush|wildflower beds/.test(o.name))){
        const verts=bed.geometry.attributes.position;
        for(let i=0;i<verts.count;i++){
            point.fromBufferAttribute(verts,i);
            if(point.y<.052||point.y>.52||Math.max(point.x,point.z)<33.4)continue;
            if(point.y>.0935&&point.z>49.43&&point.z<53.43)
                assert.ok(Math.abs(point.x-25.6)>2.4,'no plants through the loading planks');
            const blocked=lane.some(p=>(p.x-point.x)**2+(p.z-point.z)**2<.51**2);
            assert.ok(!blocked,'standing leaf on the trail '+[point.x,point.y,point.z]);
        }
    }
    for(const [x,z,action,reply] of [[48.52,24,/Bow to Ember/,/bows even lower/],[24,48,/Tap for Clover/,/two hops/]]){
        Object.assign(game.api.position,{x,z});
        game.api.updateHud();
        const label=()=>game.window.document.getElementById('travel').textContent;
        assert.match(label(),action);
        press(game,'KeyF');
        assert.match(label(),reply);
        press(game,'KeyF','keyup');
    }
    assert.deepEqual(game.errors,[]);
});
