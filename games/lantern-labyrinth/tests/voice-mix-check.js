/* Playback-free Web Audio check for a fresh, isolated voices.html page.
   In a Playwright harness, after navigating to the sheet, run
   await page.evaluate(require('./tests/voice-mix-check.js')).
   Measures stereo energy. Listening and recognition still need a human. */
'use strict';
module.exports = async function measureAttackMix() {
    const hz=24000;
    const bank=await MonsterRecordings.load(new OfflineAudioContext(1,1,hz));
    const clips=MonsterRecordings.clips.filter(c=>!c.code.endsWith('3'));
    async function measure(i,focus) {
        const ctx=new OfflineAudioContext(2,.48*hz,hz);
        const clip=clips[i%clips.length], rank=1+i%5;
        const side=(i+Math.floor(i/clips.length))%2?.85:-.85;
        const random=Math.random, Worker=window.Worker;
        // Identical noise and variation within each pair. Restore globals
        // before yielding. The fallback worker has no job on a decoded bank.
        let state=(i+71)*827;
        try {
            window.Worker=undefined;
            Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
            const score=new Soundscape(ctx), enemy=new EnemyAudio(ctx,score.effects,true,score);
            enemy.recordings=bank;
            score.focusWarnings=focus;
            score.mix(true,.55,.7,.85);
            score.start(1);
            score.update({depth:1,enemies:[]},{x:0,z:0},0);
            enemy.preview(clip.model,rank,'move',false,-side);
            enemy.preview(clip.model,rank,'warn',false,side,clip);
            score.footstep('foundry',0);
        } finally {
            Math.random=random;
            window.Worker=Worker;
        }
        const output=await ctx.startRendering();
        const target=output.getChannelData(side>0?1:0),other=output.getChannelData(side>0?0:1);
        let a=0,b=0,peak=0;
        for(let j=.012*hz;j<.35*hz;j++){
            a+=target[j]**2; b+=other[j]**2;
            peak=Math.max(peak,Math.abs(target[j]),Math.abs(other[j]));
        }
        if(!(a>0&&b>0&&Number.isFinite(a+b))) throw Error('Missing channel in '+clip.code);
        return {trial:i,code:clip.code,rank,side,db:10*Math.log10(a/b),peak};
    }
    const full=[],game=[];
    for(let i=0;i<100;i++){
        full.push(await measure(i,false));
        game.push(await measure(i,true));
    }
    function median(values){
        values.sort((a,b)=>a-b);
        return (values[49]+values[50])/2;
    }
    const summary=rows=>({
        warningSideLouder:rows.filter(r=>r.db>0).length,
        medianDb:median(rows.map(r=>r.db)),
        peak:Math.max(...rows.map(r=>r.peak)),
        reversed:rows.filter(r=>r.db<=0)
    });
    const deltas=game.map((r,i)=>r.db-full[i].db);
    return {trials:100,full:summary(full),game:summary(game),
        improved:deltas.filter(n=>n>0).length,medianGainDb:median(deltas)};
};
