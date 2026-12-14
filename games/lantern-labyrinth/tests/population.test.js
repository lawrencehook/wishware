const test=require('node:test');
const assert=require('node:assert/strict');
const Maze=require('../maze');
const Floor=require('../campaign-floor');
const {Run}=require('../combat');
const {create}=require('../campaign-pilot');
const {trial}=require('../campaign-worker');

test('population is paired across rules, balanced by discipline and independent of the map when pinned',()=>{
    const ids=new Set(),ranges=new Set(),counts={};
    for(let seed=0;seed<100;seed++){
        const s=create({build:'population',seed});
        const p=s.profile;
        assert.deepEqual(p,create({build:'population',seed,rule:'starter'}).profile);
        assert.deepEqual(p,create({build:'population',seed:(seed+1)%100,player:p.id}).profile);
        ids.add(p.id);ranges.add(p.range);
        counts[p.build]=(counts[p.build]||0)+1;
    }
    assert.equal(ids.size,100);
    assert.equal(ranges.size,100);
    assert.deepEqual(counts,{melee:25,magic:25,balanced:25,archery:25});
    assert.equal(create({seed:0}).profile,null);
    assert.throws(()=>create({build:'population',player:100}),RangeError);
});

test('a replay reconstructs individual tactics and a different pilot changes play on the same map',()=>{
    const opts={build:'population',seed:2,player:1,goal:2};
    const r=trial(opts);
    assert.deepEqual(r,trial(opts));
    const other=trial({...opts,player:0});
    assert.notEqual(r.shots,other.shots);
    assert.notEqual(r.seconds,other.seconds);
});

test('string pulling uses a non-cardinal bearing while respecting walls, doors and discovery',()=>{
    const grid=Array.from({length:8},()=>Array(10).fill(0));
    const route=Maze.route(grid,[1,1],[8,4]);
    assert.deepEqual(Maze.smoothRoute(grid,route),[[1,1],[8,4]]);
    const seen=new Set(route.map(c=>c.join(',')));
    assert.ok(Maze.smoothRoute(grid,route,seen).length>2);
    grid.blocked=new Set(['4,2']);
    assert.ok(Maze.smoothRoute(grid,route).length>2);
    grid.blocked.clear();
    grid[2][4]=1;
    assert.ok(Maze.smoothRoute(grid,route).length>2);
});

test('opening floor shortcuts preserve clearance along every segment',()=>{
    for(let d=1;d<=5;d++){
        const m=Floor.create(Maze.openingSeed(d),d);
        const route=Maze.smoothRoute(m.grid,Maze.route(m.grid,m.start,m.exit));
        for(let i=1;i<route.length;i++){
            const [x,z]=route[i-1],[u,v]=route[i];
            for(let j=0;j<=200;j++)
                assert.ok(Maze.canStand(m.grid,x+(u-x)*j/200,z+(v-z)*j/200,1,.1));
        }
    }
});

test('a longbow interrupts a committed charge that survives a quick body hit',()=>{
    const run=new Run(Floor.create('charge',5),5);
    const enemy=run.spawn('sentinel',run.maze.start);
    enemy.chargePhase='windup';
    const hp=enemy.health;
    run.hurtEnemy(enemy,1,false,null,'quick');
    assert.equal(enemy.health,hp-1);
    assert.equal(enemy.chargePhase,'windup');
    run.hurtEnemy(enemy,1,false,null,'heavy');
    assert.equal(enemy.chargePhase,'idle');
    assert.equal(enemy.health,hp-2);
});

test('the ranger escapes the repeated peek and sidestep on floor eight',()=>{
    const result=trial({seed:51,build:'archery',goal:9});
    assert.ok(result.success);
});
