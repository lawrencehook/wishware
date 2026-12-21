// node tests/deep-route-trials.js [--floor=27] [--treasure] [--archer|--returning] [--reference]
// The reference is the previous 10-layout cycle on the very same seeds.
// The archer moves the two melee points to Archery and Magic.
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const Pilot=require('../dungeon-pilot');
const Combat=require('../combat');
const Arts=require('../arts');
const Deep=require('../deep-routes');
const source=process.argv.includes('--reference')?require('../campaign-floor'):Deep;
const treasure=process.argv.includes('--treasure'),archer=process.argv.includes('--archer');
const returning=process.argv.includes('--returning');
assert.ok(!archer||!returning,'Choose the returning campaign hero or the experimental archer');
const requested=process.argv.find(arg=>arg.startsWith('--floor='))?.slice(8);
const depths=requested?[Number(requested)]:Deep.depths;
assert.ok(depths.every(d=>Deep.depths.includes(d)),'Choose floor 18, 24 or 27');
const host={DungeonCombat:Combat};
vm.runInNewContext(fs.readFileSync(require.resolve('../jump-kit'),'utf8'),{window:host});
const kit=new URLSearchParams({kit:1,power:8,speed:3,vitality:6,mastery:20,multi:1,archery:2,magic:2,melee:2});
if(archer){kit.set('archery',3);kit.set('magic',3);kit.set('melee',0)}
const count=100;

for(const depth of depths){
    const starts=new Map();
    let clears=0,deaths=0,timeouts=0,quiet=0,hits=0,metres=0,stalls=0,oneChest=0,twoChests=0;
    for(let i=0;i<count;i++){
        const seed=i?Pilot.seed(depth,i):Deep.surveySeed(depth);
        const map=source.create(seed,depth),run=new Combat.Run(map,depth);
        if(returning)host.JumpKit.returning(run);
        else host.JumpKit.apply(run,kit);
        assert.equal(Arts.points(run),0);
        const guide=Deep.guide(run,treasure);
        metres+=guide.metres;
        const player={x:map.start[0]*3.2,y:0,z:map.start[1]*3.2};
        const pilot=Pilot.create(run,'ranger',{route:guide.points,limit:210,pace:true});
        let still=0,longest=0,first;
        while(!pilot.stats.done){
            const {x,z}=player,step=pilot.tick(player,1/30);
            if(!first&&step.target)first=step.target.name;
            if(step.action==='Advance'&&x===player.x&&z===player.z)longest=Math.max(longest,++still);
            else still=0;
            assert.ok(run.canStand(player.x,player.z,.32),'Invalid player position on '+seed);
            if(treasure)for(const chest of run.chests){
                if(chest.state!=='open'&&Math.hypot(chest.x-player.x,chest.z-player.z)<2.4&&run.clearLine(player,chest)){
                    run.openChest(chest);
                    break;
                }
            }
            run.drainEvents();
        }
        const s=pilot.stats;
        const opened=run.chests.filter(c=>c.state==='open').length;
        oneChest+=Number(opened>=1);
        twoChests+=Number(opened>=2);
        starts.set(first,(starts.get(first)||0)+1);
        clears+=s.clear;
        deaths+=Number(!run.health);
        timeouts+=Number(s.timeout);
        stalls+=Number(longest>=30);
        quiet+=s.pacing.longest;
        hits+=s.damage;
    }
    assert.equal(clears+deaths+timeouts,count);
    console.log({depth,count,reference:source!==Deep,treasure,archer,returning,oneChest,twoChests,
        clears,deaths,timeouts,stalls,meanMetres:Math.round(metres/count),
        meanLongestQuietSeconds:+(quiet/count).toFixed(2),meanDamageTaken:+(hits/count).toFixed(2),
        firstTargets:Object.fromEntries([...starts].sort((a,b)=>b[1]-a[1]).slice(0,4))});
}
