const {test}=require('node:test');
const assert=require('node:assert/strict');
const Sim=require('../arena-sim');
const Arts=require('../arts');
const Rules=require('../combat-rules');
const {Run}=require('../combat');
const Maze=require('../maze');

function dungeon(){
    const run=new Run(Maze.dungeon(31,123),1);
    run.enemies.length=0;
    const origin={x:run.maze.start[0]*3.2,z:run.maze.start[1]*3.2};
    run.talents=(1<<2)|(1<<4); // Wide crescent and Resonance.
    run.clearLine=()=>true;
    return {run,origin};
}
function arena(ids){
    const s=Sim.create([Sim.heroId,...ids],19,true,1);
    const [hero,...foes]=s.fighters;
    Object.assign(hero,{x:0,z:0,attack:0});
    foes.forEach((f,i)=>Object.assign(f,{x:2*i-1,z:-1,posted:true,attack:1}));
    return {s,hero,foes};
}

test('Ranger sweep matches dungeon Wide crescent geometry and timing',()=>{
    const {run,origin}=dungeon();
    const target=run.spawn('hunter',run.maze.start);
    target.x+=2;
    target.z-=.09;
    assert.equal(Arts.reaches(run,'sweep',origin,0,target),false);
    target.z-=.02;
    assert.equal(Arts.reaches(run,'sweep',origin,0,target),true);
    const radius=Arts.perform(run,'sweep',origin,0);
    assert.equal(target.maxHealth-target.health,23);
    const {s,hero,foes}=arena([25]);
    foes[0].hp=20;
    Sim.step(s);
    assert.equal(hero.tell.word,'slash');
    assert.equal(hero.tell.radius,radius);
    assert.equal(hero.sweepReady,s.time+run.sweepWait);
    while(hero.tell)Sim.step(s);
    assert.equal(hero.attack,run.actionWait);
    assert.equal(foes[0].hp,0);
});

test('Resonance and Ranger pulse share cooldown, interrupt delay and guardian exemption',()=>{
    const {run,origin}=dungeon();
    const target=run.spawn('hunter',run.maze.start);
    const guardian=run.spawn('guardian',run.maze.start);
    target.attack=guardian.attack=0;
    const radius=Arts.perform(run,'pulse',origin,0);
    assert.equal(target.maxHealth-target.health,14);
    const {s,hero,foes}=arena([25,25,180]);
    Sim.step(s);
    assert.equal(hero.tell.word,'nova');
    assert.equal(hero.tell.radius,radius);
    assert.equal(hero.pulseReady,s.time+run.pulseWait);
    while(hero.tell)Sim.step(s);
    assert.equal(foes[0].slow,target.stagger);
    assert.equal(foes[0].attack,target.attack);
    assert.ok(guardian.attack<target.attack&&foes[2].attack<foes[0].attack);
    assert.ok(foes[2].taken>0&&foes[2].slow<=0);
    assert.equal(hero.attack,run.actionWait);
});

test('later dungeon upgrades preserve the pinned control profile',()=>{
    const {run,origin}=dungeon();
    run.talents=3<<4;
    const target=run.spawn('hunter',run.maze.start);
    Arts.perform(run,'pulse',origin,0);
    assert.equal(run.pulseWait,8);
    assert.equal(target.stagger,2.2);
    assert.equal(Rules.pulse[1].cooldown,13);
    assert.equal(Rules.pulse[1].stagger,1.2);
    assert.ok(Object.isFrozen(Rules.pulse[1]));
});
