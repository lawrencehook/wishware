// Reproducible team samples. The order and seed of a replay never depend on
// combat outcomes, so a balance edit can be tested against the same fixtures.
(function(root,factory){
    if(typeof module!=='undefined' && module.exports)
        module.exports=factory(require('./maze.js'), require('./patterns.js'), require('./arena-sim.js'));
    else root.ArenaTeams=factory(root.MazeWorld,root.DungeonPatterns,root.ArenaSim);
})(globalThis,function(Maze,Patterns,Sim){
    'use strict';
    const roster=Array.from({length:Patterns.families.length*5},(_,i)=>i);
    const measures=['damage','healing','prevented','control','interrupts','survival','attention'];
    function settings({format='3v3',ids=roster,games=100,seed=19}={}){
        if(!['2v2','3v3','5v5','1v3','hero'].includes(format))throw new RangeError('Unknown team format');
        // The hero always occupies the first slot, only the three mob slots rotate.
        const [split,right]=format==='hero'?[1,3]:format.split('v').map(Number);
        const slots=format==='hero'?right:split+right;
        if(!Number.isSafeInteger(games)||games<1)throw new RangeError('Choose a positive number of appearances');
        if(ids.length<slots||new Set(ids).size!==ids.length||ids.some(id=>roster[id]!==id||!Number.isInteger(id)))
            throw new RangeError('Choose enough distinct monsters to fill both teams');
        const perBlock=format==='1v3'?1:slots;
        const blocks=Math.ceil(games/perBlock);
        return {format,ids,seed,slots,split,blocks,games:games===100?100:blocks*perBlock,total:ids.length*blocks};
    }
    function shuffle(list,random){
        for(let i=list.length-1;i>0;i--){
            const j=Math.floor(random()*(i+1));
            [list[i],list[j]]=[list[j],list[i]];
        }
        return list;
    }
    function* schedule(options){
        const {format,ids,seed,slots,split,blocks}=settings(options);
        const random=Maze.random(seed+'-'+format);
        const positions=ids.map((_,i)=>i);
        // One shuffled cyclic permutation per slot. Distinct shifts prevent
        // duplicates. Every form occupies each slot exactly once per block.
        for(let block=0;block<blocks;block++){
            const pool=shuffle(ids.slice(),random);
            const shifts=shuffle(positions,random).slice(0,slots);
            for(let i=0;i<pool.length;i++){
                const lineup=shifts.map(k=>pool[(i+k)%pool.length]);
                if(format==='hero')lineup.unshift(Sim.heroId);
                yield {ids:lineup,split,seed:Math.floor(random()*4294967296)};
            }
        }
    }
    const count=r=>r.wins+r.losses;
    const rate=r=>r.wins/count(r);
    function table(ids){
        return new Map(ids.map(id=>[id,{id,elo:1500,wins:0,losses:0,timeouts:0,seconds:0,partners:new Map(),
            damage:0,healing:0,prevented:0,control:0,interrupts:0,survival:0,attention:0}]));
    }
    function record(row,win,match){
        if(!row.match||win&&!row.wins)row.match=match;
        if(win)row.wins++;
        else row.losses++;
    }
    function recordSide(side,won,change,state,match,roles,scored){
        const ids=side.map(r=>r.id), labels=[];
        for(const row of side){
            const fighter=state.fighters[match.ids.indexOf(row.id)];
            labels.push(fighter.archetype);
            if(scored&&!scored.has(row.id))continue;
            record(row,won,match);
            row.elo+=change;
            row.archetype=fighter.archetype;
            row.timeouts+=Number(state.timeout);
            row.seconds+=state.time;
            for(const stat of measures)row[stat]+=fighter[stat];
            for(const id of ids)if(id!==row.id){
                if(!row.partners.has(id))row.partners.set(id,{id,wins:0,losses:0});
                record(row.partners.get(id),won,match);
            }
        }
        if(side.length<2)return;
        const key=labels.sort().join('/');
        if(!roles.has(key))roles.set(key,{roles:labels,wins:0,losses:0});
        const group=roles.get(key);
        record(group,won,match);
        if(group.match===match&&(!group.ids||won))group.ids=ids;
    }
    const average=rows=>rows.reduce((sum,r)=>sum+r.elo,0)/rows.length;
    function rank(board){
        const rows=Array.from(board.values());
        // Unequal-side Elo absorbs the inherent advantage of having three
        // fighters. Center each role separately for comparisons within role.
        const offset=1500-average(rows);
        return rows.map(row=>{
            const out={...row,elo:Math.round(row.elo+offset),seconds:row.seconds/count(row)};
            for(const stat of measures)out[stat]/=count(row);
            // Lift is descriptive, not causal. Shrink sparse estimates toward
            // zero for ordering only. Always expose raw wins and losses.
            out.partners=Array.from(row.partners.values(),partner=>{
                const baseline=(rate(row)+rate(board.get(partner.id)))/2;
                return {...partner,lift:100*(rate(partner)-baseline)};
            }).sort((a,b)=>score(b)-score(a)||count(b)-count(a)||a.id-b.id);
            return out;
        }).sort((a,b)=>b.elo-a.elo||b.wins-a.wins||a.id-b.id);
    }
    function score(r){return r.lift*count(r)/(count(r)+8)}
    function run(options,progress){
        const start=performance.now();
        const {ids,format,games,seed,total,split,slots}=settings(options);
        const left=table(format==='hero'?[Sim.heroId]:ids),right=split===1?table(ids):left,roles=new Map();
        let done=0,last=start;
        for(const match of schedule(options)){
            const state=Sim.create(match.ids,match.seed,false,split);
            while(state.winner===null)Sim.step(state);
            match.winner=state.winningTeam;
            const a=match.ids.slice(0,split).map(id=>left.get(id));
            const b=match.ids.slice(split).map(id=>right.get(id));
            // Update scored members from the two *pre-match* team means.
            const expected=1/(1+10**((average(b)-average(a))/400));
            const change=24*(Number(match.winner===0)-expected);
            // Complete the final balanced block, crediting only the slots
            // needed for 100 samples. Each slot visits every form once.
            const block=Math.floor(done/ids.length);
            let scored;
            if(games===100){
                if(format==='1v3'){
                    // One measured mob member per elite bout, rotate teammates.
                    scored=new Set([match.ids[0],match.ids[1+block%3]]);
                }else if(games-block*slots<slots){
                    const remaining=games-block*slots;
                    scored=format==='hero'?new Set(match.ids.slice(0,1+remaining)):
                        new Set(match.ids.filter((_,slot)=>slot%split<remaining/2));
                }
            }
            recordSide(a,match.winner===0,change,state,match,roles,scored);
            recordSide(b,match.winner===1,-change,state,match,roles,scored);
            done++;
            if(progress&&done<total&&performance.now()-last>=250){
                last=performance.now();
                progress({format,games,seed,done,total,ms:last-start});
            }
        }
        const rows=rank(left), mobs=split===1?rank(right):[];
        const compositions=Array.from(roles.values()).sort((a,b)=>count(b)-count(a)||b.wins-a.wins);
        const summary={format,games,seed,done,total,rows,mobs,compositions,ms:performance.now()-start};
        if(format==='hero'){
            // All opponents are identical, so rank by observed win rate.
            // The seeded Elo order breaks ties between equally frequent winners.
            summary.hero=rows[0];
            summary.rows=mobs.sort((a,b)=>b.wins-a.wins||b.elo-a.elo||a.id-b.id);
        }
        return summary;
    }
    return {run,schedule};
});
