'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./harness');
const names=['Barracks bunks','Chapel rose window','Foundry furnace'];

test('bunks, rose windows and furnaces have wall support across their width and leave doorways clear',()=>{
    for(const query of ['opening=1','opening=3','field=1.6.0.0.6.104.5.2.02.2.4.1.1.7222.15.2.3.866.6','survey=18']){
        const g=openGame({town:true,query:'?'+query+'#playtest'});
        try{
            const {maze,world,walls,depth}=g.api.state;
            const edges=walls.flatMap(w=>(w.userData.arcs||[]).map(({path,i})=>path[i]));
            const count=new Map();
            world.traverse(f=>{
                if(!names.includes(f.name))return;
                count.set(f.name,1+(count.get(f.name)||0));
                for(const door of maze.doors)assert.ok(Math.hypot(door.x*3.2-f.position.x,door.z*3.2-f.position.z)>5);
                for(const u of [-1.38,-.65,0,.65,1.38]){
                    const x=f.position.x+u*Math.cos(f.rotation.y),z=f.position.z-u*Math.sin(f.rotation.y);
                    assert.ok(edges.some(p=>{
                        const t=Math.max(0,Math.min(p.length,(x-p.x)*p.dx+(z-p.z)*p.dz));
                        return (x-p.x-p.dx*t)**2+(z-p.z-p.dz*t)**2<.145**2;
                    }),f.name+' leaves the wall on floor '+depth);
                }
            });
            assert.equal(count.size,names.length);
            if(depth===6)assert.equal(count.get('Barracks bunks'),4,'the bunks have moved to all four flanking walls');
            assert.deepEqual(g.errors,[]);
        }finally{g.window.close()}
    }
});
