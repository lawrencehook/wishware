'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Maze=require('../maze');
const shell=[[-3,-3],[70,-3],[70,70],[-3,70]];
const board=contours=>Object.assign([],{contours,blocked:new Set(),doorBounds:new Map()});
const stand=(g,x,z,r=0)=>Maze.canStand(g,x,z,1,r);
const ray=(g,x,z,u,v)=>Maze.contourHit(g,{x,z},{x:u,z:v},1);

test('floors sharing immutable contours can have different door states and leaf widths',()=>{
    const g=board([shell]),other=board(g.contours);
    for(const p of [g,other])assert.ok(stand(p,5,5,.1));
    g.blocked.add('5,5');
    g.doorBounds.set('5,5',{x:.025,z:.4});
    assert.ok(!stand(g,5,5,.1));
    assert.ok(stand(other,5,5,.1));
    assert.equal(ray(g,4,5,6,5),.4875);
    assert.equal(ray(other,4,5,6,5),Infinity);
    assert.ok(stand(g,5.13,5,.1));
    g.doorBounds.set('5,5',{x:.4,z:.025});
    assert.ok(!stand(g,5.13,5,.1));
    assert.equal(ray(g,4,5,6,5),.3);
    g.blocked.clear();
    assert.ok(stand(g,5,5,.1));
    assert.equal(ray(g,4,5,6,5),Infinity);
    g.blocked.add('5,5');
    assert.ok(!stand(g,5,5,.1));
});

test('holes, thin slivers, large bodies and map edges keep exact contour collision',()=>{
    const hole=[[4.25,4],[8,4],[8,8],[4.25,8]],sliver=[[3.5,1],[3.500000001,1],[3.500000001,3],[3.5,3]];
    const g=board([shell,hole,sliver]);
    assert.ok(stand(g,4.01,4.5));
    assert.ok(!stand(g,4.02,4.5,.24));
    assert.ok(stand(g,4,4.5,.25));
    assert.ok(!stand(g,4,4.5,.26));
    assert.ok(!stand(g,6,6));
    assert.ok(!stand(g,6.25,6.25,.1));
    assert.equal(ray(g,3,2,4,2),.5);
    for(const x of [-2.9,69.9]){
        assert.ok(stand(g,x,1));
        assert.ok(!stand(g,x,1,.2));
    }
    assert.ok(stand(g,1,5,.1));
    assert.ok(!stand(g,1,5,5));
});


test('an early western edge cannot hide a nearer hit in the same strip',()=>{
    const outer=[[0,0],[0,12],[12,12],[12,0]],pillar=[[7,2],[7,6],[9,6],[9,2]];
    const g=board([outer,pillar]);
    assert.ok(stand(g,5,5,.1));
    assert.ok(!stand(g,8,5,.1));
    assert.equal(ray(g,5,5,13,5),.25);
    assert.equal(ray(g,11,5,3,5),.25);
});
