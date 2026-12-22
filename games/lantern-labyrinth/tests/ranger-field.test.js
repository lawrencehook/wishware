const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {JSDOM}=require('jsdom');
const {openGame,THREE}=require('./harness');
const Arena=require('../arena-sim');
const Pilot=require('../dungeon-pilot');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');

function fieldWorker(messages=[]){
    const context=vm.createContext({
        URLSearchParams,postMessage:data=>messages.push(structuredClone(data)),
        importScripts(...files){
            for(const file of files)vm.runInContext(read(file),context,{filename:file});
        }
    });
    context.self=context;
    context.importScripts('ranger-field-worker.js');
    return context;
}

test('each HP comparison uses the first hit on the original enemy, including ties, misses and split HP bands',()=>{
    const worker=fieldWorker();
    const pair=(hp,arena,floor)=>({
        arena:{hp:79,log:arena},
        floor:{model:33,rank:1,hp,log:floor}
    });
    const data=structuredClone(worker.compareOpenings([
        pair(25,[{time:1,amount:26}],[{time:.2,action:'release'},{time:.3,amount:100,other:'Wanderer'},
            {time:.5,amount:25},{time:1.5,amount:100}]),
        pair(25,[{time:3,amount:31}],[]),
        pair(90,[],[{time:.8,amount:79}])
    ]));
    assert.equal(data.targets.length,2);
    const [scout,tough]=data.targets;
    assert.equal(scout.count,2);
    assert.deepEqual(scout.arena,{hits:2,min:26,max:31,median:2,atArena:0,atFloor:2});
    assert.deepEqual(scout.floor,{hits:1,min:25,max:25,median:.5,atArena:0,atFloor:1});
    assert.deepEqual(tough.arena,{hits:0,min:null,max:null,median:null,atArena:0,atFloor:0});
    assert.equal(data.floorKills,1);
    assert.equal(data.arenaKills,0);
    assert.equal(data.arenaAtFloor,2);
    assert.equal(data.floorAtArena,1);
});

function studio(t,hash='',observe=false){
    const url='http://localhost/ranger-studio.html?build=duelist&focus=agility'+hash;
    const {window:w}=new JSDOM(read('ranger-studio.html'),{url,runScripts:'outside-only',pretendToBeVisual:true});
    t.after(()=>{panel.ontoggle=null;w.close()});
    const workers=[];
    w.Worker=class{
        constructor(file){this.file=file;workers.push(this)}
        postMessage(data){this.payload=data}
        terminate(){this.terminated=true}
    };
    let frame,watch;
    const draws=[];
    w.requestAnimationFrame=fn=>{frame=fn;return 1};
    if(observe)w.IntersectionObserver=class{
        constructor(fn){watch=fn}
        observe(canvas){assert.equal(canvas.id,'stage')}
    };
    w.ArenaStage={heroIcon:()=>({toDataURL:()=>''}),create:()=>({draw(state){draws.push(state.time)}})};
    w.HTMLElement.prototype.scrollIntoView=()=>{};
    for(const file of ['maze','patterns','ranger-builds','combat-rules','arena-sim','lab-view','ranger-studio'])w.eval(read(file+'.js'));
    const $=id=>w.document.getElementById(id);
    const panel=$('field-check');
    function toggle(open){panel.open=open;panel.ontoggle()}
    return {w,$,panel,toggle,workers,draws,frame:t=>frame(t),visible:on=>watch([{isIntersecting:on}])};
}

test('offscreen reading skips arena draws but preserves the live clock and resumes on the current frame',t=>{
    const before=studio(t),reading=studio(t,'',true);
    reading.visible(false);
    before.draws.length=reading.draws.length=0;
    for(let i=1;i<=100;i++){
        before.frame(i*1000/60);
        reading.frame(i*1000/60);
    }
    assert.equal(before.draws.length,100);
    assert.equal(reading.draws.length,0);
    for(const id of ['clock','log'])assert.equal(reading.$(id).textContent,before.$(id).textContent);
    reading.visible(true);
    assert.deepEqual(reading.draws,[before.draws.at(-1)]);
    reading.visible(false);
    reading.$('pause').click();
    reading.$('restart').click();
    assert.equal(reading.draws.length,1);
    reading.visible(true);
    assert.equal(reading.draws.at(-1),0);
});

test('field check starts on demand, cancels on close and ignores stale messages',t=>{
    const {$,panel,toggle,workers}=studio(t);
    assert.equal(panel.open,false);
    assert.deepEqual(workers.map(w=>w.file),['matchups-worker.js']);
    toggle(true);
    assert.equal(workers[1].file,'ranger-field-worker.js');
    toggle(false);
    assert.ok(workers[1].terminated);
    toggle(true);
    workers[1].onmessage({data:{done:90,pairs:100}});
    assert.doesNotMatch($('fieldStatus').textContent,/90/);
    workers[2].onerror();
    assert.match($('fieldStatus').textContent,/retry/);
    assert.equal(workers[0].terminated,undefined);
});

test('the field sight finds the nearest visible creature and respects a closed gallery door',()=>{
    const worker=fieldWorker();
    const maze=worker.CampaignFloor.create(Pilot.seed(1,0),1);
    const run=new worker.DungeonCombat.Run(maze);
    run.enemies.length=0;
    const far=run.spawn('wanderer',[1,1]),near=run.spawn('wanderer',[2,1]);
    const {x,z,axis}=maze.doors[0];
    const at=(u,v)=>({x:x*3.2+(axis==='x'?u:v),z:z*3.2+(axis==='x'?v:u),y:1});
    const key=x+','+z;
    for(let i=0;i<100;i++){
        const v=i*2/99-1;
        Object.assign(far,at(2.2,v));
        Object.assign(near,at(1.2,v));
        const from=at(-2.2,v),to=at(2.3,v);
        maze.grid.blocked.add(key);
        assert.equal(worker.visibleTarget(run,from,to),undefined);
        maze.grid.blocked.delete(key);
        assert.equal(worker.visibleTarget(run,from,to)?.enemy,near);
    }
});

test('only Watch Ranger extends the reticle past 16 m and the study matches 100 live release pitches',()=>{
    for(const mode of ['','&pilot=ranger&sight=wide','&pilot=ranger']){
        const g=openGame({town:true,query:'?opening=2&trial=0'+mode+'#playtest'});
        try{
            if(!mode)g.api.start();
            const {combat,camera}=g.api.state,{x,y,z}=camera.position;
            const visible=combat.enemies.filter(e=>combat.clearLine(camera.position,e));
            const pointAt=e=>{
                const p=combat.hitVolumes(e).head;
                g.api.setHeading(Math.atan2(x-p.x,z-p.z),Math.atan2(p.y-y,Math.hypot(x-p.x,z-p.z)));
                g.api.updateHud();
                return g.window.document.getElementById('targetInfo').textContent;
            };
            const near=visible.find(e=>Math.hypot(x-e.x,z-e.z)<15);
            const far=visible.find(e=>Math.abs(Math.hypot(x-e.x,z-e.z)-18)<1);
            assert.ok(pointAt(near).startsWith(near.name),mode||'player');
            assert.equal(pointAt(far).startsWith(far.name),mode==='&pilot=ranger',mode||'player');
            if(!mode){
                // The bow sits beneath the camera. A yaw-only release can
                // look plausible at eye level but misses this pitch sweep.
                const worker=fieldWorker();
                worker.THREE=THREE;
                worker.importScripts('ranger-anatomy.js');
                for(let i=0;i<100;i++){
                    g.api.setHeading(-1.2+(i*37%100)/200,-.45+.7*i/99);
                    assert.ok(g.api.shoot());
                    g.api.animateBow(.18);
                    const arrow=combat.arrows[0];
                    const rest=worker.arrowRest(camera.position,camera.getWorldDirection(new THREE.Vector3()));
                    assert.ok(arrow&&rest.distanceTo(arrow)<1e-9,'release '+i);
                    g.api.animateBow(.4);
                    combat.arrows.length=combat.cooldown=0;
                }
            }
            assert.deepEqual(g.errors,[]);
        }finally{g.dom.window.close()}
    }
});

test('eye and chest trials use real anchors, independent shots and a moving duel in each of 100 poses',t=>{
    const {$,w,workers,toggle}=studio(t,'#anatomy');
    toggle(true);
    assert.equal(workers[1].payload.type,'anatomy');
    assert.equal($('openings').hidden,true);
    const choose=rank=>{$('aimRank').value=String(rank);$('aimRank').onchange()};
    choose(3);
    assert.ok(workers[1].terminated);
    assert.equal(workers[2].payload.rank,3);
    workers[1].onmessage({data:{error:'obsolete'}});
    const messages=[],worker=fieldWorker(messages);
    worker.onmessage({data:workers[2].payload});
    assert.equal(messages.at(-1).error,undefined);
    assert.equal(messages.length,10);
    for(const [i,data] of messages.entries()){
        const {face,chest,arena,model,rank,power}=data.row;
        assert.equal(data.done,i+1);
        assert.equal(data.trials,100);
        assert.equal(model,w.DungeonPatterns.primaryModels()[i]);
        assert.equal(rank,3);
        assert.equal(face.aligned,100);
        assert.ok(face.critical>=80&&face.critical>chest.critical);
        assert.equal(face.hp,chest.hp);
        for(const s of [face,chest]){
            assert.ok(s.critical<=s.hits&&s.hits<=100);
            assert.equal(s.damage,(s.hits+s.critical)*power);
            assert.equal(s.fatal,s.hp<=power?s.hits:s.hp<=2*power?s.critical:0);
        }
        assert.ok(arena.hits<=arena.landed&&arena.landed<=100);
        workers[2].onmessage({data});
        const links=Array.from($('aimRows').rows[i].querySelectorAll('a'),a=>new URL(a.href).searchParams);
        assert.equal(links[0].get('aim'),'1');
        assert.equal(+links[0].get('watch'),model);
        assert.ok(links[1].has('warehouse'));
        assert.equal(+links[1].get('model'),model);
        assert.equal(+links[1].get('rank'),rank);
        assert.equal(+links[1].get('mastery'),2);
        assert.equal(+links[2].get('matchup'),5*(model-1)+rank-1);
        assert.equal(links[2].get('start'),null);
        assert.equal(links[3].get('start'),'rim');
        assert.equal(links[2].get('seed'),links[3].get('seed'));
        assert.equal(+links[2].get('seed'),arena.contrast??19);
    }
    // Independently check the moving arena. A later hit must never turn a
    // missed opening cast into a success.
    const frog=messages.find(m=>m.row.model===6).row.arena;
    let hits=0,landed=0,damage=0,rim=0,contrast;
    for(let seed=19;seed<119;seed++){
        const state=Arena.create([Arena.heroId,27],seed,true,1,'baseline');
        while(state.winner===null&&state.time<20&&!state.fighters[0].hits)Arena.step(state);
        const attacks=state.events.filter(e=>e.source===0&&['cast','hit'].includes(e.kind));
        hits+=Number(attacks[1]?.kind==='hit');
        const first=attacks.find(e=>e.kind==='hit');
        if(first){damage+=first.amount;landed++}
        const near=Arena.rimTrial(27,seed);
        while(near.winner===null&&near.fighters[0].uses<2)Arena.step(near);
        rim+=Number(near.fighters[0].hits>0);
        if((near.fighters[0].hits>0)!==(attacks[1]?.kind==='hit'))contrast??=seed;
    }
    assert.deepEqual([frog.hits,frog.landed,frog.damage],[hits,landed,damage]);
    assert.deepEqual([frog.rim,frog.contrast],[rim,contrast]);
    assert.ok(hits<landed);
    assert.ok(messages.some(m=>m.row.arena.steps>0));
    assert.ok(workers[2].terminated);
    assert.equal($('aimRows').rows.length,10);
    assert.match($('aimFindings').textContent,/1000/);
    $('restart').click();
    assert.equal(w.location.hash,'#anatomy');
    assert.equal(new URL(w.location.href).searchParams.get('aimRank'),'3');
    choose(2);
    assert.equal(workers[3].payload.rank,2);
    choose(3);
    assert.equal(workers.length,4);
    assert.ok(workers[3].terminated);
    assert.equal($('aimRows').rows.length,10);
    $('fieldOpenings').click();
    assert.equal(w.location.hash,'#field-check');
    assert.equal($('anatomy').hidden,true);
    toggle(false);
    assert.ok(workers[4].terminated);
});

test('100 live openings pair the first lock by model and rank and replay each witness in both engines',t=>{
    const {w,$,panel,toggle,workers}=studio(t,'#field-check');
    assert.ok(panel.open);
    toggle(true);
    const messages=[],worker=fieldWorker(messages),pairs=[];
    const duel=worker.duel;
    worker.duel=floor=>{
        const arena=duel(floor);
        pairs.push({arena,floor});
        return arena;
    };
    worker.onmessage();
    const summary=messages.at(-1);
    assert.equal(summary.error,undefined);
    assert.deepEqual(messages.map(m=>m.done),[10,20,30,40,50,60,70,80,90,100]);
    assert.equal(summary.pairs,100);
    assert.equal(pairs.length,100);
    assert.equal(summary.shots.releases,100);
    assert.equal(summary.shots.seen,100);
    assert.equal(summary.shots.heads,pairs.filter(p=>p.floor.release.critical).length);
    assert.equal(summary.shots.landed,pairs.filter(p=>p.arena.log[1]?.amount).length);
    assert.ok(summary.shots.landed<summary.shots.casts);
    const fatal=(from,at)=>pairs.filter(p=>p[from].log.find(e=>!e.other&&e.amount)?.amount>=p[at].hp).length;
    assert.equal(summary.floorAtArena,fatal('floor','arena'));
    assert.equal(summary.arenaAtFloor,fatal('arena','floor'));
    assert.equal(summary.floorKills,fatal('floor','floor'));
    assert.equal(summary.arenaKills,fatal('arena','arena'));
    assert.equal(summary.targets.reduce((n,row)=>n+row.count,0),100);
    assert.ok(summary.floorKills>summary.arenaKills);
    assert.equal(summary.examples[0].floor.trial,0);
    assert.ok(summary.examples.some(e=>e.floor.switched));
    for(const data of messages)workers[1].onmessage({data});
    assert.ok(workers[1].terminated);
    assert.match($('fieldResults').textContent,new RegExp('F1 '+summary.floorKills+'/100'));
    const tables=$('fieldResults').querySelectorAll('.targetHP table');
    assert.equal(tables.length,summary.targets.length);
    assert.deepEqual(Array.from($('fieldResults').querySelectorAll('.swapHP b'),b=>b.textContent),
        [summary.arenaAtFloor+'/100',summary.floorAtArena+'/100']);
    for(const [i,t] of summary.targets.entries()){
        const table=tables[i],sample=pairs[t.trial];
        assert.equal(sample.floor.model,t.model);
        assert.equal(sample.floor.rank,t.rank);
        assert.equal(table.tHead.rows[0].cells[3].textContent,'Arena '+sample.arena.hp+' HP');
        assert.equal(table.tHead.rows[0].cells[4].textContent,'F1 '+sample.floor.hp+' HP');
        for(const [j,side] of [t.arena,t.floor].entries()){
            const row=table.tBodies[0].rows[j],url=new URL(row.querySelector('a').href);
            assert.equal(Number(url.searchParams.get(j?'trial':'seed')),j?sample.floor.trial:sample.arena.seed);
            assert.equal(row.cells[2].textContent,side.hits?side.median.toFixed(2)+'s':'—');
            assert.equal(row.cells[3].textContent,side.atArena+'/'+t.count);
            assert.equal(row.cells[4].textContent,side.atFloor+'/'+t.count);
        }
    }
    $('restart').click();
    $('swap').click();
    assert.equal(workers.length,2);
    assert.equal(w.location.hash,'#field-check');

    const articles=$('fieldResults').querySelectorAll('article');
    assert.equal(articles.length,summary.examples.length);
    for(const [i,{floor,arena}] of summary.examples.entries()){
        const [watch,pilot,play]=Array.from(articles[i].querySelectorAll('a'),a=>new URL(a.href));
        assert.equal(+watch.searchParams.get('matchup'),5*(floor.model-1)+floor.rank-1);
        assert.equal(watch.searchParams.get('build'),'baseline');
        assert.equal(+watch.searchParams.get('seed'),19+floor.trial);
        const duel=Arena.create([Arena.heroId,arena.matchup],arena.seed,true,1,'baseline');
        while(duel.winner===null)Arena.step(duel);
        assert.equal(duel.fighters[1].maxHp,arena.hp);
        assert.deepEqual(arena.log.filter(e=>e.amount).map(e=>e.amount),
            duel.events.filter(e=>e.source===0&&e.kind==='hit').map(e=>e.amount));
        assert.equal(pilot.hash,'#playtest');
        assert.equal(play.hash,'#playtest');
        assert.equal(pilot.searchParams.get('pilot'),'ranger');
        const saved={version:1,coins:51,highestDepth:24};
        const g=openGame({town:true,saved,query:pilot.search+pilot.hash});
        try{
            const {combat,maze}=g.api.state;
            assert.equal(maze.seed,Pilot.seed(1,floor.trial));
            assert.equal(g.window.document.getElementById('pilotPlay').search,play.search);
            assert.equal(combat.damage,floor.power);
            assert.equal(combat.bowStyle,'balanced');
            assert.equal(combat.archeryLevel,2);
            assert.equal(combat.talents,20);
            assert.equal(g.window.Arts.points(combat),0);
            const names=new Map(combat.enemies.map(e=>[e.id,e.name]));
            const hits=[],drain=combat.drainEvents.bind(combat);
            combat.drainEvents=()=>{
                const events=drain();
                for(const e of events)if(e.type==='hit')hits.push([names.get(e.id),e.amount,e.headshot]);
                return events;
            };
            let now=g.window.performance.now();
            const frames=[];
            for(let n=0;n<100&&combat.time<floor.log.at(-1).time-1e-6;n++){
                g.tick(now+=33.334);
                const text=id=>g.window.document.getElementById(id).textContent;
                frames.push({label:text('targetInfo'),action:text('pilotAction'),yaw:g.api.state.camera.rotation.y});
            }
            const first=frames.find(f=>f.action.startsWith('Loose arrow'));
            assert.ok(first.label.startsWith(floor.name));
            if(floor.switched){
                const other=floor.log.find(e=>e.other&&!e.amount).other;
                const switchAt=frames.findIndex(f=>f.action.endsWith(' · '+other));
                assert.ok(switchAt>0);
                const labels=frames.slice(switchAt).map(f=>f.label.split(' · ')[0]).filter(Boolean);
                assert.equal(labels[0],other);
                assert.ok(labels.includes(floor.name));
                // On the competing target the camera turns over several
                // frames. Do not snap straight through the first creature.
                assert.equal(frames[switchAt].label,'');
                const turn=i=>Math.abs(frames[i].yaw-frames[i-1].yaw);
                assert.ok(turn(switchAt)>turn(switchAt+1)&&turn(switchAt+1)>.02);
            }
            assert.deepEqual(hits,floor.log.filter(e=>e.amount).map(e=>[e.other||floor.name,e.amount,e.action==='headshot']));
            assert.deepEqual(JSON.parse(g.window.localStorage.getItem('dungeon-progress-v1')),saved);
            assert.equal(g.window.localStorage.getItem('bellwick-test-v1'),null);
            assert.deepEqual(g.errors,[]);
        }finally{g.dom.window.close()}
    }
});
