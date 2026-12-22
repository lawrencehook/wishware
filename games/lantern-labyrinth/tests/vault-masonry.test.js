'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {openGame,THREE}=require('./harness');
const Masonry=require('../vault-masonry');

function band(image,from,to){
    const {width,data}=image;
    const rgb=[0,0,0];
    for(let i=from*width*3;i<to*width*3;i++)rgb[i%3]+=data[i];
    return rgb.map(sum=>sum/(width*(to-from)));
}

function seam(image,vertical){
    const {width,height,data}=image;
    let join=0,inside=0;
    const count=vertical?height:width,step=vertical?width*3:3;
    for(let i=0;i<data.length;i++){
        const delta=Math.abs(data[i]-data[i+(Math.floor(i/step)%count===0?count-1:-1)*step]);
        if(Math.floor(i/step)%count===0)join+=delta;
        else inside+=delta;
    }
    // Ignore the exact pigment. The tile join should be no more visible
    // than an ordinary irregular mortar joint.
    assert.ok(inside>0&&join*(count-1)<inside*2.4);
}

test('paint wraps on the used UV axes and keeps the copper rail above a dark wall foot',()=>{
    for(const depth of [1,2,3,4,5]){
        const walls=[];
        for(let i=0;i<4;i++){
            const p=Masonry.paint(depth,i);
            assert.deepEqual([p.width,p.height],[256,i===3?256:512]);
            assert.ok(p.data instanceof Uint8Array);
            assert.equal(p.data.byteLength,p.width*p.height*3);
            seam(p,false);
            if(i===3){
                seam(p,true);
                const [r,g,b]=band(p,0,p.height);
                assert.ok(Math.max(r,g,b)-Math.min(r,g,b)<30,'muted paving under the warning rings');
                continue;
            }
            const [r,g,b]=band(p,106,114);
            assert.ok(r>g+20&&g>b+20,'warm rail at 1.26 m');
            const [red,green]=band(p,25,84);
            assert.ok(depth===3||depth===4?red>green:green>red,'mineral friezes differ from the green waterworks');
            assert.ok(Math.max(...band(p,0,10))<48,'wall contact shadow');
            for(const prior of walls)assert.notDeepEqual(p.data,prior);
            walls.push(p.data);
        }
        assert.deepEqual(Masonry.paint(depth,0).data,walls[0],'texture order does not change the pattern');
    }
});

test('a reduced-detail preview keeps its wall objects, map settings and town dimensions',t=>{
    const game=openGame({query:'?opening=1&moment=kingfisher#playtest',lowGraphics:true,town:true});
    t.after(()=>game.window.close());
    const {world,wallTextures,maze}=game.api.state;
    const wallMaps=new Set();
    let floor;
    world.traverse(o=>{
        if(o.name==='Curved masonry')wallMaps.add(o.material.map);
        if(o.material?.bumpScale===.012)floor=o.material.map;
    });
    assert.equal(wallMaps.size,3);
    assert.ok(floor);
    const versions=wallTextures.map(texture=>texture.version);
    for(const texture of wallTextures){
        assert.ok(wallMaps.has(texture));
        assert.equal(texture.image.height,512);
        assert.equal(texture.wrapS,THREE.RepeatWrapping);
        assert.equal(texture.minFilter,THREE.LinearMipMapLinearFilter);
        assert.equal(texture.generateMipmaps,true);
    }
    const wall=wallTextures[0],image=wall.image,pixels=image.data;
    game.window.VaultCraft.surfaces(wallTextures,floor,1);
    assert.deepEqual(wallTextures.map(texture=>texture.version),versions);
    game.api.start();
    game.api.position.x=maze.start[0]*3.2;
    game.api.position.z=maze.start[1]*3.2;
    game.api.travel();
    assert.equal(game.api.state.depth,0);
    assert.equal(game.api.state.wallTextures[0],wall);
    assert.equal(wall.image,image);
    assert.equal(image.height,256);
    assert.notEqual(image.data,pixels);
    assert.equal(image.data.length,256*256*3);
    assert.deepEqual(game.errors,[]);
});
