'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Run}=require('../combat'),Floor=require('../campaign-floor'),Pilot=require('../dungeon-pilot');

function choose({reaction=.3,age=.4,kind='Fault',bow='heavy',cover=false,rule,policy='ranger',
        alert=true,initial=true,mothZ=9,profiled=true}={}){
    const r=new Run(Floor.create(Pilot.seed(12,0),12),12),p={x:0,z:0,y:0};
    r.enemies=[];
    const guard=r.spawn('guardian',[0,0]),moth=r.spawn('cinder',[0,0]);
    guard.z=9;moth.z=mothZ;moth.x=3.2;
    r.time=age;r.cooldown=1;r.bowStyle=bow;
    r.fire={id:guard.id,kind,initial,x:alert?0:12,z:0,fromX:0,fromZ:9,radius:9,delay:1.6,next:1.6};
    r.clearLine=(a,b)=>!cover||b!==guard;
    const profile=profiled?{range:12,delay:0,reaction,caster:.55,side:1,lead:0}:null;
    const ai=Pilot.create(r,policy,{profile,route:[[0,0],[0,1]],rule});
    const target=ai.tick(p,1/30).target;
    return target===guard?'guardian':target===moth?'moth':'none';
}

test('a marked Longbow user recognizes a visible Fault after the usual reaction delay',()=>{
    assert.equal(choose({age:.29}),'moth');
    assert.equal(choose({age:.31}),'guardian');
    assert.equal(choose({age:.31,reaction:.44}),'moth');
    assert.equal(choose({age:.45,reaction:.44}),'guardian');
    assert.equal(choose({cover:true}),'moth');
    assert.equal(choose({alert:false}),'moth');
    assert.equal(choose({initial:false}),'moth');
});

test('ranking the active guardian as a caster still respects distance, kit and profile',()=>{
    for(const changes of [{mothZ:6},{kind:'Pyre'},{bow:'quick'},{rule:'arrows'},{policy:'spam'}])
        assert.equal(choose(changes),'moth',JSON.stringify(changes));
    assert.equal(choose({profiled:false,mothZ:6}),'moth');
});
