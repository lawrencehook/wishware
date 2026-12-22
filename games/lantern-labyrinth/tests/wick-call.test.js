const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Patterns=require('../patterns');
const Coach=require('../combat-coach');
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const p={x:16,y:0,z:16};

function den(depth=14) {
    const r=new Run({},0);
    r.depth=depth;
    r.time=10;
    r.canStand=r.clearLine=()=>true;
    const pack=[4,5,6].map(x=>{
        const e=r.spawn('wanderer',[x,3]);
        Patterns.configure(e,4,Patterns.rankAt(4,depth));
        return Object.assign(e,{pack:true,attack:0,listenUntil:14,alert:1,lastSeen:[5,5]});
    });
    const act=(e,dt=1/30,point=p,visible=true)=>Patterns.act(r,e,dt,point,visible,gap(e,point));
    return {r,pack,act};
}

test('a single light hit cuts the first wick call and one visible answer can follow',()=>{
    const {r,pack:[a,b,c],act}=den();
    act(a);
    assert.equal(a.tell.duration,1.12);
    assert.ok(a.tell.wickCall);
    assert.equal(a.tell.wickReply,false);
    act(a,.15);
    assert.match(Coach.cue(r,p),/pink ears/);
    r.hurtEnemy(a,1,false,p,'quick');
    assert.equal(a.tell,null);
    assert.equal(a.health,a.maxHealth-1);
    act(b);
    assert.match(b.tell.label,/Last call/);
    assert.equal(b.tell.wickReply,true);
    r.hurtEnemy(b,1,false,p,'balanced');
    act(c);
    assert.ok(!c.tell);
    assert.ok(!r.fire);
    assert.equal(Coach.cue(r,p),'');
    assert.equal(r.health,r.maxHealth);
});

test('the light cannot jump cover, outlast its window, overlap another singer or replace a hazard',()=>{
    for(const condition of ['hidden','expired','busy','hazard','lost']){
        const {r,pack:[a,b],act}=den();
        act(a);
        if(condition!=='busy')r.hurtEnemy(a,a.health,true,p,'heavy');
        if(condition==='hidden')r.clearLine=(actor,to)=>to!==r.denEcho;
        if(condition==='expired')r.time+=3;
        if(condition==='hazard')r.fire={kind:'Fault'};
        act(b,1/30,p,condition!=='lost');
        assert.ok(!b.tell,condition);
        if(condition==='hazard')assert.equal(r.fire.kind,'Fault');
    }
});

test('a completed call leaves two pulses at the original mark and ends the exchange',()=>{
    const {r,pack:[a,b],act}=den();
    const away={x:19,y:0,z:p.z};
    act(a);
    act(a,1.13,away);
    assert.equal(r.health,r.maxHealth);
    assert.equal(a.tell,null);
    assert.equal(a.beat,0);
    assert.equal(r.fire?.kind,'Embers');
    assert.equal(r.fire.id,a.id);
    assert.equal(r.fire.pulses,2);
    assert.equal(gap(p,r.fire),0);
    for(let i=0;i<2;i++){
        r.time=r.fire.next;
        r.burn(away);
    }
    assert.equal(r.fire,null);
    act(b);
    assert.ok(!b.tell);
    assert.equal(r.health,r.maxHealth);
});

test('the silent approach is a pair of committed bounds, blocked by walls and independent of the bow',()=>{
    for(let seed=0;seed<100;seed++){
        const {r,pack:[a],act}=den();
        r.enemies=[a];
        const point={...p,z:20};
        r.drawYaw=(seed-50)/20;
        const origin={...a};
        for(let i=0;i<2;i++){
            const from={...a};
            act(a,1/30,point);
            assert.ok(a.dash&&a.dash.remaining<4.4);
            const {dx,dz,remaining}=a.dash;
            for(let j=0;j<10;j++){
                r.time+=1/30;
                if(a.dash)act(a,1/30,{...point,x:point.x+.025*j});
            }
            assert.ok(Math.abs(a.x-from.x-dx*remaining)<1e-6);
            assert.ok(Math.abs(a.z-from.z-dz*remaining)<1e-6);
            assert.equal(a.dash,null);
            r.time+=.25;
        }
        assert.ok(gap(a,origin)>6);
        assert.equal(r.health,r.maxHealth);
        assert.ok(a.crossed);
    }
    const {r,pack:[a],act}=den();
    r.enemies=[a];
    r.canStand=()=>false;
    const pos={...a};
    act(a);
    assert.ok(!a.dash);
    assert.equal(gap(a,pos),0);
});

test('young litter mates and lone non-pack mice never start the signal or bound',()=>{
    for(const depth of [8,14]){
        const {r,pack:[a],act}=den(depth);
        a.pack=depth===8;
        act(a);
        assert.ok(!r.denEcho);
        assert.ok(!a.dash);
    }
});
