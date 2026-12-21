/* In a fresh voices.html page, run
   await page.evaluate(require('./tests/opening-mix-check.js'),'hook')
   with hook, returnHook, wingfold, lookout or hook+sparks/returnHook+sparks.
   Compares direct stereo energy in the first 340 ms, not human recognition. */
'use strict';
module.exports=async function measureOpeningMix(cue){
    const [alarm,overlap]=cue.split('+');
    if(!['hook','returnHook','wingfold','lookout'].includes(alarm))throw Error('Unknown warning');
    if(overlap&&overlap!=='sparks')throw Error('Unknown overlap');
    const rate=24000,rows=[];
    // Use the same offline fallback as a browser without workers. Each
    // sample has its own seeded step and cast. None uses a field recording.
    function sample(ctx,i){
        const {Worker,MonsterRecordings}=window,random=Math.random;
        let seed=713209+42587*i;
        try{
            window.Worker=undefined;
            window.MonsterRecordings=undefined;
            Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
            // Capture three independent stereo pairs before the room echo.
            const merge=ctx.createChannelMerger(6);
            merge.connect(ctx.destination);
            function tap(slot){
                const gain=ctx.createGain(),split=ctx.createChannelSplitter(2);
                gain.connect(split);
                split.connect(merge,0,slot);split.connect(merge,1,slot+1);
                return gain;
            }
            const warning=tap(0),score=new Soundscape(ctx,tap(2));
            score.mix(true,.55,.7,.85);
            score.start(2);
            warning.gain.value=score.master.gain.value*score.effects.gain.value;
            score.alerts.disconnect();
            score.alerts.connect(warning);
            const enemy=new EnemyAudio(ctx,score.effects,false,score);
            const u=((i*29)%100)/99;
            const distance=alarm==='wingfold'?2+5*u:alarm==='lookout'?4+18*u:3+15*u;
            const side=(i%2?1:-1)*(.22+.78*Math.random());
            const target={id:1,model:alarm==='wingfold'?1:34,tier:'hunter',health:50,
                x:distance*side,z:-distance*Math.sqrt(1-side*side)};
            if(alarm==='lookout'){target.model=33;target.tier='wanderer'}
            const friends=[-1,1].map((d,j)=>({id:2+j,model:34,tier:'hunter',health:50,x:1.32*d,z:-.82}));
            const crowd={depth:2,enemies:[target,...friends],clearLine:()=>true};
            const player={x:0,z:0};
            enemy.update(1/30,crowd,player,0);
            // Start the player's own step just BEFORE the warning, with
            // all three enemy voices already assigned to moving feet.
            score.footstep(['stone','mine','cistern','foundry'][i%4],-.18);
            for(const actor of crowd.enemies)enemy.call(actor,player,0,crowd,'move');
            if(alarm==='lookout'){
                score.movement=warning; // Earlier footsteps keep their original routing.
                target.signal=.95;
            }else target.tell=alarm==='wingfold'?{word:'dive'}:{word:'dart',counter:true,lane:true,chain:alarm==='hook'};
            enemy.update(1/30,crowd,player,0);
            if(overlap){
                // A simultaneous Ember reminder from the very same side.
                const sparks=tap(4);
                sparks.gain.value=warning.gain.value;
                score.alerts=sparks;
                score.update({...crowd,time:2,fire:{kind:'Embers',x:side,z:0,
                    initial:false,radius:1.65,next:2.48,pulses:2}},player,0);
                if(score.pulseDue!==2.48)throw Error('Missing Ember reminder');
            }
            const voices=[...enemy.voices];
            return {side,distance,voices:voices.length,warnings:voices.filter(v=>v.event==='warn').length};
        }finally{
            window.Worker=Worker;
            window.MonsterRecordings=MonsterRecordings;
            Math.random=random;
        }
    }
    for(let i=0;i<100;i++){
        const ctx=new OfflineAudioContext(6,rate*.34,rate);
        const row=sample(ctx,i);
        const out=await ctx.startRendering();
        const channels=[0,1,2,3,4,5].map(j=>out.getChannelData(j)),energy=new Float64Array(6);
        let peak=0;
        for(let j=0;j<out.length;j++){
            for(let c=0;c<6;c++)energy[c]+=channels[c][j]**2;
            for(let c=0;c<2;c++)peak=Math.max(peak,Math.abs(channels[c][j]+channels[c+2][j]+channels[c+4][j]));
        }
        const db=offset=>10*Math.log10((energy[0]+energy[1]+1e-14)/(energy[offset]+energy[offset+1]+1e-14));
        const correct=offset=>(energy[offset+1]-energy[offset])*row.side>0;
        rows.push({...row,peak,db:db(2),castOverSparks:overlap?db(4):null,
            correct:correct(0)&&(!overlap||correct(4))});
    }
    const stats=field=>{
        const v=rows.map(r=>r[field]).sort((a,b)=>a-b);
        return {min:v[0],median:(v[49]+v[50])/2,max:v[99]};
    };
    const count=f=>rows.filter(f).length;
    return {cue,trials:rows.length,issued:count(r=>r.warnings===1),correctSide:count(r=>r.correct),
        overSteps:count(r=>r.db>0),db:stats('db'),castOverSparks:overlap?stats('castOverSparks'):null,
        peak:stats('peak').max,maxVoices:stats('voices').max,
        misses:rows.filter(r=>!r.correct||r.warnings!==1||r.voices!==3||r.peak>=1)};
};

