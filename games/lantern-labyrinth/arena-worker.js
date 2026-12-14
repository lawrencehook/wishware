// One dedicated worker runs at a time. The spectator can cancel it via terminate().
importScripts('maze.js', 'patterns.js', 'combat-rules.js','arena-sim.js', 'arena-league.js');
self.onmessage = ({data})=>{
    const ids = data.ranger ? ArenaLeague.rangerRoster : data.ids ?? Array.from({length:ArenaLeague.size}, (_,i)=>i);
    const draw = data.ranger ? ArenaLeague.rangerPairs(data.seed) : ArenaLeague.pairs(ids, data.seed);
    const duels = [];
    const board = ArenaLeague.standings(ids);
    let last = performance.now();
    for (const match of draw) {
        const state = ArenaSim.create(match.ids, match.seed, false, match.split||0);
        while (state.winner === null) ArenaSim.step(state);
        board.record(state);
        if(match.split)duels.push({...match,taken:state.fighters[0].taken,seconds:state.time});
        // Limit redraws and structured clones independently of simulation throughput.
        const now = performance.now();
        if (now-last >= 250) {
            last = now;
            const progress = board.snapshot();
            if (progress.done < progress.total) self.postMessage(progress);
        }
    }
    const result=board.snapshot();
    if(data.ranger)result.duels=duels;
    if(data.ranger&&data.compare){
        // Separate fixtures keep the published Elo schedule untouched.
        result.samples=100;
        for(const row of result.rows){
            if(row.id===ArenaSim.heroId)continue;
            row.knockouts=row.heroWins=row.damageToHero=row.lasted=0;
            for(let i=0;i<result.samples;i++){
                const seed=data.seed+i;
                const s=ArenaSim.create([ArenaSim.heroId,row.id],seed,false,1);
                while(s.winner===null)ArenaSim.step(s);
                const damage=s.fighters[0].taken;
                row.heroWins+=s.winningTeam;
                if(s.winningTeam&&!s.timeout)row.knockouts++;
                row.damageToHero+=damage;
                row.lasted+=s.time;
                if(!row.best||s.winningTeam>row.best.win||s.winningTeam===row.best.win&&
                    (damage>row.best.damage||damage===row.best.damage&&s.time<row.best.seconds))
                    row.best={seed,damage,seconds:s.time,win:s.winningTeam};
            }
            row.damageToHero/=result.samples;
            row.lasted/=result.samples;
        }
    }
    self.postMessage(result);
};
