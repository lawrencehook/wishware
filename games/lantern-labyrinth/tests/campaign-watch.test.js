const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const MazeWorld=require('../maze');
const Arts=require('../arts');
const DungeonCombat=require('../combat');
const CampaignPilot=require('../campaign-pilot');
const source=fs.readFileSync(require.resolve('../campaign-watch'),'utf8');

function recorder(width=352,height=352,devicePixelRatio=1){
    class Path2D {
        constructor(){this.points=[]}
        lineTo(a,b){this.points.push([a,b])}
        moveTo(a,b){this.lineTo(a,b)}
        closePath(){}
        quadraticCurveTo(){}
        rect(){}
    }
    const all=[];
    function createElement(tag){
        assert.equal(tag,'canvas');
        const calls=[],context={};
        for(const key of ['beginPath','moveTo','lineTo','arc','closePath','fill','stroke','fillText','strokeText',
            'fillRect','setLineDash','clip','save','restore','setTransform','resetTransform','rotate','translate','scale',
            'drawImage','createLinearGradient','createRadialGradient']){
            context[key]=(...args)=>{
                assert.ok(args.every(x=>typeof x!=='number'||Number.isFinite(x)),key);
                calls.push([key,...args]);
                if(key.startsWith('create'))return {addColorStop(){}};
            };
        }
        const el={calls,clientWidth:width,clientHeight:height,getContext:()=>context};
        all.push(el);
        return el;
    }
    const screen=createElement('canvas');
    const draw=vm.runInNewContext(source+'\ncampaignWatch(screen)',{
        MazeWorld,Arts,DungeonCombat,screen,document:{createElement},devicePixelRatio,Path2D
    });
    return {screen,draw,base:all[1],atlas:all[2],all};
}

// Exactly ten CSS pixels per metre, with a 16 px margin on all sides.
function scene(){
    const coords=[[0,0],[10,0],[10,10],[0,10]];
    const enemies=['wanderer','sentinel','hunter','hunter','guardian'].map((tier,i)=>({
        tier,caster:i===3,x:6.4+4.8*i,z:19.2,health:10,maxHealth:10
    }));
    return {
        player:{x:3.2,z:3.2},route:[[1,1],[9,1],[9,9]],
        map:{exit:[9,9],rooms:[],grid:{contours:[coords]}},
        run:{health:80,maxHealth:100,enemies,arrows:[],chests:[
            {x:8,z:8,state:'closed'},{x:24,z:8,state:'open'}
        ]}
    };
}

test('a live redraw reuses a single plan and symbol atlas, and resizes at most to 2×',()=>{
    const {draw,screen,base,atlas,all}=recorder(944,531,3);
    const sim=scene();
    draw(sim);
    const b=base.calls.length,stamps=atlas.calls.length;
    const first=screen.calls.filter(q=>q[0]==='drawImage');
    assert.equal(first[0][1],base);
    assert.deepEqual(first.slice(1).map(q=>q[2]/q[4]),[5,6,0,1,2,3,4,7]);
    assert.equal(screen.width,1888);
    assert.equal(screen.height,1062);
    sim.player.x+=.3;
    sim.run.enemies[0].health=2;
    draw(sim);
    assert.equal(base.calls.length,b);
    assert.equal(atlas.calls.length,stamps);
    assert.equal(all.length,3);
    assert.ok(screen.calls.some(q=>q[0]==='fillRect'),'damaged enemy health appears');
    sim.route=[[1,1],[4,5],[9,9]];
    draw(sim);
    assert.ok(base.calls.length>b);
    screen.clientWidth=376;screen.clientHeight=365;
    draw(sim);
    assert.equal(screen.width,752);
    assert.equal(screen.height,730);
    assert.equal(atlas.calls.length,stamps);
    assert.equal(all.length,3);
});

test('hollow and rectangular warnings keep the playable hole, flat ends and real widths',()=>{
    const {draw,screen}=recorder();
    const sim=scene(),e=sim.run.enemies[0];
    e.tell={x:16,z:16,radius:4,inner:2};
    sim.run.fire={x:16,z:16,dx:1,dz:0,length:4,radius:2};
    draw(sim);
    const calls=screen.calls;
    const circles=calls.filter(q=>q[0]==='arc'&&q[1]===176&&q[2]===176);
    assert.deepEqual(circles.map(q=>q[3]),[40,20]);
    assert.ok(calls.some(q=>q[0]==='fill'&&q[1]==='evenodd'));
    assert.deepEqual(calls.filter(q=>q[0]==='lineTo').map(q=>q.slice(1)),[[216,156],[216,196],[136,196]]);
    e.tell={lane:true,fromX:3.2,fromZ:3.2,x:12.8,z:3.2,radius:1.6};
    sim.run.fire=null;
    screen.calls.length=0;
    draw(sim);
    const mark=calls.findIndex(q=>q[0]==='moveTo');
    assert.deepEqual(calls.slice(mark,mark+4).map(q=>q.slice(1)),[[48,32],[144,32],[144,64],[48,64]]);
});

test('aim follows the actual heading, even when the bot leads a moving target',()=>{
    const {draw,screen}=recorder();
    const sim=scene();
    sim.last={target:sim.run.enemies[1],yaw:-Math.PI/2,draw:1};
    draw(sim);
    const aim=screen.calls.find(q=>q[0]==='lineTo');
    assert.ok(aim[1]>200&&Math.abs(aim[2]-48)<.0001);
    assert.deepEqual(screen.calls.find(q=>q[0]==='rotate'),['rotate',Math.PI/2]);
    const hp=screen.calls.find(q=>q[0]==='arc'&&q[4]===-Math.PI/2);
    assert.ok(Math.abs((hp[5]-hp[4])/(2*Math.PI)-.8)<.00001);
});

test('live village and dungeon frames leave the campaign and its route unchanged',()=>{
    const {draw,base}=recorder(376,365,2);
    const sim=CampaignPilot.create({seed:16,build:'balanced'});
    draw(sim);
    assert.ok(base.calls.some(q=>q[0]==='fillText'&&q[1]==='Workshop'));
    assert.ok(!base.calls.some(q=>q[0]==='fillText'&&q[1]==='Rowan'));
    while(!sim.map&&!sim.done)sim.step();
    const before=sim.summary(),route=structuredClone(sim.route);
    draw(sim);
    assert.deepEqual(sim.summary(),before);
    assert.deepEqual(sim.route,route);
    const size=base.calls.length;
    for(let i=0;i<100;i++){
        sim.step();
        const snapshot=sim.summary();
        draw(sim);
        assert.deepEqual(sim.summary(),snapshot);
    }
    assert.equal(base.calls.length,size);
    assert.deepEqual(sim.route,route);
});

test('only building another work redraws the village during a council visit',()=>{
    const {draw,base}=recorder();
    const sim=CampaignPilot.create();
    sim.village={months:[]};
    draw(sim);
    const size=base.calls.length;
    draw(sim);
    assert.equal(base.calls.length,size);
    for(let i=0;i<8;i++){
        const before=base.calls.length;
        sim.village.months.push({i,side:i%2});
        draw(sim);
        assert.ok(base.calls.length-before>size,'expected map and project marks for '+i);
        const after=base.calls.length;
        draw(sim);
        assert.equal(base.calls.length,after);
    }
});
