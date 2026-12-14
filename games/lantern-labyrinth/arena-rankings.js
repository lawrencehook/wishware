// A fixed draw keeps comparisons reproducible across balance changes.
(() => {
    'use strict';
    const seed = 19;
    const ids = Array.from({length:ArenaLeague.size}, (_,id)=>id);
    let worker, summary, view, selected;
    const percent = (wins,total)=>total ? (100*wins/total).toFixed(1)+'%' : '—';
    const games = r=>r.wins+r.losses;
    function table(labels, rows) {
        const cells = (values, tag)=>'<tr>'+values.map(v=>'<'+tag+'>'+v+'</'+tag+'>').join('')+'</tr>';
        return '<table><thead>'+cells(labels,'th')+'</thead><tbody>'+
            rows.map(row=>cells(row,'td')).join('')+'</tbody></table>';
    }
    function groups(by, label) {
        const groups = new Map();
        for (const row of summary.rows) {
            const key = by(row);
            if (!groups.has(key)) groups.set(key, {wins:0,losses:0,seconds:0,damage:0,count:0});
            const group = groups.get(key);
            group.wins += row.wins;
            group.losses += row.losses;
            group.seconds += row.seconds*games(row);
            group.damage += row.damage*games(row);
            group.count++;
        }
        const sorted = [...groups].sort(([a],[b])=>a.localeCompare(b));
        return table([label,'Forms','W–L','Win rate','Avg damage','Avg time'],
            sorted.map(([key,r])=>[key,r.count,r.wins+'–'+r.losses,percent(r.wins,games(r)),
                (r.damage/games(r)).toFixed(1),(r.seconds/games(r)).toFixed(1)+'s']));
    }
    function matchup(id) {
        const {name,portrait} = ArenaUI;
        const row = summary.rows.find(r=>r.id===id);
        const options = ids.map(n=>'<option value="'+n+'"'+(id===n?' selected':'')+'>'+name(n)+'</option>');
        const abilities = Object.entries(row.abilities).sort((a,b)=>b[1].damage-a[1].damage);
        const grid = ids.map(n=>{
            const result = summary.matrix[id][n];
            const label = name(n)+(result>0?' · Win':result<0?' · Loss':'');
            return '<button type="button" class="tile '+(result>0?'win':result<0?'loss':'')+'" '+
                (result?'data-watch="'+n+'"':'disabled')+' title="'+label+'" aria-label="'+label+'">'+
                portrait(n)+(result>0?'W':result<0?'L':'–')+'</button>';
        });
        return '<div class="row">'+portrait(id)+'<select aria-label="Inspect monster">'+options.join('')+
            '</select><span>'+row.archetype+' · '+row.elo+' Elo · '+row.wins+' wins · '+row.losses+' losses</span></div>'+
            table(['Ability','Uses','Hits','Hit rate','Damage'],abilities.map(([word,a])=>
                [word,a.uses,a.hits,percent(a.hits,a.uses),a.damage]))+
            '<h3>Head to head</h3><p>Choose an opponent to replay the exact fight. Green W means '+name(id)+
            ' won. Red L means it lost. Each group runs from rank I to V.</p>'+
            '<div style="display:flex;flex-wrap:wrap;gap:8px;--size:27px">'+
            grid.map((_,i)=>i%5?'':'<div>'+grid.slice(i,i+5).join('')+'</div>').join('')+'</div>';
    }
    function render(tab) {
        const {name,portrait} = ArenaUI;
        const {rows,total} = summary;
        const current = selected ?? rows[0].id;
        const buttons = ['Leaderboard','Matchups','By group'].map((label,i)=>
            '<button data-tab="'+i+'" class="'+(i===tab?'gold':'')+'">'+label+'</button>');
        let html;
        if (tab===0) {
            html = '<p>Choose a monster to see its abilities and replay any pairing. Elo starts at 1,500 and rewards wins against stronger opponents. T is the number of fights decided at the time limit.</p>'+
                '<div id="results">'+table(['Monster','Elo','W–L','Win rate','Avg damage','Avg time','T'],
                    rows.map((r,i)=>['<button data-id="'+r.id+'">'+(i+1)+' '+portrait(r.id)+' '+name(r.id)+'</button>',
                        r.elo,r.wins+'–'+r.losses,percent(r.wins,games(r)),r.damage.toFixed(1),r.seconds.toFixed(1)+'s',r.timeouts]))+'</div>';
        } else if (tab===1) html = matchup(current);
        else html = '<p>Each fighter contributes one result per fight, including fights within the same group.</p>'+
            groups(r=>'Rank '+(r.id%5+1),'Evolution')+'<h3>Fighting styles</h3>'+groups(r=>r.archetype,'Archetype');
        view.innerHTML = '<div class="row">'+buttons.join('')+'<small>'+total.toLocaleString()+' fights · Seed '+seed+'</small></div>'+html;
    }
    function show(content,watch) {
        // Keep callbacks scoped to this view when the dialog is reused for another panel.
        view = document.createElement('section');
        content.replaceChildren(view);
        view.onchange = event=>{
            selected = Number(event.target.value);
            render(1);
        };
        view.onclick = event=>{
            const button = event.target.closest('button');
            if (!button) return;
            const {tab,id,watch:opponent} = button.dataset;
            if (tab!==undefined) render(Number(tab));
            if (id!==undefined) {
                selected = Number(id);
                render(1);
            }
            if (opponent!==undefined) {
                // Regenerate the schedule on demand to preserve both the seed and starting sides.
                const current = selected ?? summary.rows[0].id;
                for (const match of ArenaLeague.pairs(ids,seed)) {
                    if (match.ids.includes(current) && match.ids.includes(Number(opponent))) {
                        watch(match.ids,match.seed);
                        break;
                    }
                }
            }
        };
        if (summary) return render(0);
        view.textContent = 'Simulating every pairing…';
        if (worker) return;
        function failed() {
            worker?.terminate();
            worker = null;
            view.textContent = 'The rankings worker could not run. Reopen Rankings to try again.';
        }
        try {
            worker = new Worker('arena-worker.js');
            worker.onerror = failed;
            worker.onmessage = ({data})=>{
                if (data.done<data.total) {
                    view.textContent = data.done.toLocaleString()+' of '+data.total.toLocaleString()+' fights complete…';
                    return;
                }
                summary = data;
                worker.terminate();
                worker = null;
                if (view.isConnected) render(0);
            };
            worker.postMessage({ids,seed});
        } catch { failed() }
    }
    let rangerBoard;
    function ranger(content,watch){
        const panel=document.createElement('section');
        content.replaceChildren(panel);
        function render({rows,duels,total}){
            const {name,portrait}=ArenaUI;
            const hero=ArenaLeague.size;
            const index=rows.findIndex(r=>r.id===hero),r=rows[index];
            const taken=duels.reduce((n,m)=>n+m.taken,0)/duels.length;
            panel.innerHTML='<h3>Ranger · #'+(index+1)+' of '+rows.length+' · '+r.elo+' Elo</h3>'+
                '<p>'+r.wins+' wins · '+r.losses+' losses · '+taken.toFixed(1)+' average damage taken</p>'+
                '<p>One duel per pair against rank III monsters. The Ranger always has 100 HP, speed 5 and four arts (arrow, volley, slash and nova). Dungeon skills and upgrades do not carry over. Choose a rival to replay the exact bout.</p>'+
                '<small>'+total+' duels · Seed '+seed+' · Starting Elo 1,500</small>'+
                table(['Fighter','Elo','W–L','Damage to Ranger','Replay'],rows.map((row,i)=>{
                    const m=duels.find(d=>d.ids[1]===row.id);
                    return [(i+1)+' '+portrait(row.id)+' '+name(row.id),row.elo,row.wins+'–'+row.losses,
                        m?m.taken:'—',m?'<button data-rival="'+row.id+'">▶ '+m.seconds.toFixed(1)+'s</button>':'—'];
                }));
            panel.onclick=e=>{
                const id=e.target.closest('button')?.dataset.rival;
                const m=duels.find(d=>d.ids[1]===Number(id));
                if(m)watch(m.ids,m.seed,'Ranger replay',m.split);
            };
        }
        if(rangerBoard)return render(rangerBoard);
        panel.textContent='Running rank III duels…';
        const task=new Worker('arena-worker.js');
        task.onmessage=({data})=>{
            if(data.done<data.total)return;
            task.terminate();
            rangerBoard=data;
            if(panel.isConnected)render(data);
        };
        task.onerror=()=>{task.terminate();panel.textContent='Could not run duels. Reopen Ranger Elo to retry.'};
        task.postMessage({ranger:true,seed});
    }
    window.ArenaRankings = {show,ranger};
})();
