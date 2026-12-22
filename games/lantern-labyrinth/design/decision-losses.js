// Count real floor attempts inside an existing decision study. A waypoint
// departure, a visit to town and a first-frame turnaround never start combat.
'use strict';
const Replay=require('../campaign-replay');

function threat(run){
    const b=run.lastBlow;
    if (!b?.sourceName) return 'Unknown';
    if (b.charge) return b.sourceName+' charge';
    const attack=b.tell?.label?.split(' · ')[0];
    return attack ? b.sourceName+' · '+attack : b.sourceName;
}
function study(rule) {
    const rows=[];
    // One observer per player. This is passive and never draws from a
    // random stream, sends an input or calls step() on its own.
    function watch(sim){
        const seen=new Set(),frames=[];
        let active,first,row,next,baseline=sim.totals.damage;
        return function afterStep(run,was){
            if(!run.depth || !(run.time>was))return;
            const d=run.depth;
            if(active!==run){
                active=run;
                first=!seen.has(d);
                seen.add(d);
                row=rows[d-1]??={players:0,firstFalls:0,untouched:0,visits:0,falls:0,blocked:0,sources:{}};
                if(first)row.players++;
                frames.length=0;
                next=0;
            }
            if(run===sim.run && !sim.done){
                // Keep at most four whole-second bookmarks until this floor
                // has a real loss to watch. Never serialize the world.
                if(!row.clip && run.time>=next){
                    const link=Replay.url(sim,{rule});
                    if(link){
                        if(frames.length===4)frames.shift();
                        frames.push({link,seconds:sim.totals.seconds});
                    }
                    next=run.time+.99;
                }
                return;
            }
            row.visits++;
            if(run.health<=0){
                if(first)row.firstFalls++;
                row.falls++;
                const cause=threat(run);
                row.sources[cause]=(row.sources[cause]||0)+1;
                if(!row.clip && frames.length){
                    const mark=frames[0];
                    row.clip={seed:sim.seed,player:sim.profile.id,at:Math.floor(mark.seconds),
                        lead:+(sim.totals.seconds-mark.seconds).toFixed(1),cause,link:mark.link};
                }
            }else if(sim.done && sim.action.startsWith('Blocked on floor'))row.blocked++;
            if(first && sim.totals.damage===baseline && run.health>0 && sim.depth>d)row.untouched++;
            baseline=sim.totals.damage;
            active=null;
        };
    }
    return {watch,rows};
}
module.exports={study,threat};
