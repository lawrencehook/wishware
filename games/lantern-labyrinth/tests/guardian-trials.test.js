const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Run,trials}=require('../combat');
const Floor=require('../campaign-floor');
const Arts=require('../arts');

function encounter(depth){
    const run=new Run(Floor.create('threshold',depth),depth);
    const guardian=run.enemies.find(e=>e.tier==='guardian');
    const player={x:guardian.x,z:guardian.z,y:0};
    run.enemies=[guardian];
    assert.ok(run.supportFire(guardian,player,0));
    assert.equal(run.fire.kind,trials[depth].kind);
    return {run,guardian,player};
}

test('each guardian gives a warning and commits once to its opening attack',()=>{
    for(const floor of Object.keys(trials)){
        const {run,guardian,player}=encounter(+floor);
        const hp=run.health,field=run.fire;
        assert.ok(field.delay>1);
        run.time=field.next-.01;
        run.burn(player);
        assert.equal(run.health,hp);
        run.time=field.next;
        run.burn({...player,x:player.x+field.radius+1});
        assert.equal(run.health,hp);
        run.time=field.next;
        run.burn(player);
        assert.ok(run.health<hp);
        run.fire=null;
        assert.equal(run.supportFire(guardian,player,0),false);
    }
});
test('Chime returns Soulfire while Sweep cuts Briars',()=>{
    for(const floor of [7,9,11,13]){
        const {run,guardian,player}=encounter(floor);
        const magic=run.fire.kind==='Soulfire';
        assert.equal(Arts.canDispel(run,player),magic);
        const hp=guardian.health;
        Arts.perform(run,magic?'pulse':'sweep',player,0);
        assert.equal(run.fire,null);
        assert.ok(run.events.some(e=>e.type===(magic?'dispel':'interrupt')));
        if(magic)assert.ok(hp-guardian.health>=guardian.damage);
    }
});
test('Fault breaks on a Longbow hit, also permits cover or defeating its caster',()=>{
    for(const floor of [12,14]){
        const {run,guardian,player}=encounter(floor);
        assert.equal(Arts.canDispel(run,player),false);
        run.hurtEnemy(guardian,1,true,player,'quick');
        const hp=run.health;
        run.time=run.fire.next;
        run.clearLine=()=>false;
        run.burn(player);
        assert.equal(run.health,hp);
        run.hurtEnemy(guardian,floor===12?1:guardian.health,false,player,floor===12?'heavy':'quick');
        assert.equal(run.fire,null);
    }
});
test('a follow-up shot preserves a long Chime stun',()=>{
    const run=new Run(Floor.create('stagger',4),4);
    const e=run.spawn('hunter',run.maze.start);
    Arts.perform(run,'pulse',e,0);
    const remaining=e.stagger;
    assert.ok(remaining>=1);
    run.hurtEnemy(e,1,false,e,'quick');
    assert.equal(e.stagger,remaining);
});


test('Soulfire attaches on contact, but escaping the warning keeps the player free',()=>{
    const {run,player}=encounter(7);
    const field=run.fire;
    run.time=field.next;
    run.burn({...player,x:player.x+field.radius+1});
    assert.ok(!field.attached);
    run.time=field.next;
    run.burn(player);
    assert.ok(field.attached);
    run.update(.01,{...player,x:player.x+.45});
    assert.equal(field.x,player.x+.45);
});

test('grounded players are slowed by active Briars, jumping clears a pulse',()=>{
    const {run,player}=encounter(9);
    assert.equal(run.travelSpeed(player),run.speed);
    run.time=run.fire.next;
    const hp=run.health;
    const jump={...player,y:.75};
    run.burn(jump);
    assert.equal(run.health,hp);
    assert.equal(run.travelSpeed(jump),run.speed);
    assert.ok(run.travelSpeed(player)<run.speed);
    assert.equal(run.travelSpeed({...player,x:player.x+10}),run.speed);
});

test('the Kiln follows its owner and the mantle halves the heat',()=>{
    const damage=relic=>{
        const {run,player,guardian}=encounter(10);
        run.relic=relic;
        const hp=run.health;
        guardian.x+=.1;
        const x=guardian.x;
        run.update(.01,player);
        assert.equal(run.fire.x,x);
        run.time=run.fire.next;
        run.burn(player);
        guardian.health=0;
        run.update(.01,player);
        assert.equal(run.fire,null);
        return hp-run.health;
    };
    assert.equal(damage('ember'),Math.ceil(damage('none')/2));
});

test('each opening challenge faces the Ranger on the first marked frame',()=>{
    for(const id of Object.keys(trials)){
        const depth=Number(id),run=new Run(Floor.create('threshold',depth),depth);
        const keeper=run.enemies.find(e=>e.tier==='guardian');
        const player={x:keeper.x+2,z:keeper.z+3,y:0};
        keeper.heading=0;
        assert.ok(run.supportFire(keeper,player,Math.sqrt(13)));
        assert.ok(Math.abs(keeper.heading-Math.atan2(-2,-3))<1e-10);
    }
});
