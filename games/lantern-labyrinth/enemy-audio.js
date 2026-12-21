/* Quiet, spatial movement sounds made from varied filtered noise. */
(function (root) {
    'use strict';
    const VOICES = {
        wanderer: { pitch: 1, range: 18, stride: 0.85, volume: 0.15 },
        hunter: { pitch: 1.2, range: 18, stride: 1, volume: 0.13 },
        sentinel: { pitch: 0.75, range: 22, stride: 1.15, volume: 0.2 },
        guardian: { pitch: 0.6, range: 26, stride: 1.4, volume: 0.24 }
    };
    const denMouse=(enemy,run)=>enemy.model===4&&enemy.pack&&run.depth===8;
    // Little acoustic models, baked into short reusable mono buffers. Impulse
    // spacing and resonance describe what moves, from horn to wire to water.
    // Each row gives body resonances, stride, then windup and gait gestures.
    const anatomy = {
        4:  [[790,1840,2880], .72, 'squeak','claws'],   // Rushwick
        9:  [[290,960,2050], .95, 'surf','bubble'],     // Ribbon Eel
        12: [[155,421,885], 1.4, 'bellow','hooves'],   // Thornhart
        17: [[295,732,1690], 1.2, 'splash','wade'],     // Bog Stilts
        18: [[365,742,1515], 1.1, 'hoot','fan'],       // Mourning Fan
        20: [[212,882,1737], 1.1, 'roll','plate'],     // Tin Procession
        23: [[411,1182,2300], 1.4, 'wire','sail'],     // Rust Kite
        31: [[940,1960,3150], 1.3, 'chirp','flap'],    // Hearth Bat
        33: [[418,858,1270], 1.2, 'rally','rustle'],   // Wanderer
        35: [[135,327,941], 1.35, 'ratchet','stone'],  // Sentinel
        37: [[102,243,601], 1.7, 'knell','bronze']     // Guardian
    };
    // Small, close sounds for the opening roosts. Two different accents per
    // activity alternate independently so neighbours rarely share a cadence.
    const habits={
        gather:[440,1300,2860],feed:[720,1370,2410],flutter:[320,610,1940],
        stalk:[230,580,1020],scuff:[140,472,910],drop:[350,790,2100]
    };
    // The young hunter and moth already have a wingbeat. Only interrupt
    // it for these particular attacks. A counter to a loose arrow has no
    // chain member, whereas the second of a pair explicitly ends the chain.
    const windups={
        hook:[527,1220,2550],returnHook:[790,1620,2860],wingfold:[323,889,2180],
        lookout:[866,1420,2460]
    };
    const windupRange=24,lookoutReach=22;
    function windup(e){
        const t=e.tell;
        if(!t)return e.model===33&&e.signal>0&&!e.called?'lookout':undefined;
        if(e.model===34&&t.counter&&t.word==='dart'&&t.lane)return t.chain===false?'returnHook':'hook';
        if(e.model===1&&t.word==='dive')return 'wingfold';
    }
    function bake(context, body, gesture, length) {
        const rate = Math.min(16000, context.sampleRate);
        const buffer = context.createBuffer(1,Math.ceil(length*rate),rate);
        const data = buffer.getChannelData(0), tau = Math.PI*2;
        // A pressure puff through three damped resonators. Short impulses
        // sound like a knock; longer bursts excite the same body with air.
        function puff(start,duration,level,decay=.008,rough=.22) {
            const first=Math.floor(start*rate), n=Math.min(data.length-first,Math.floor(duration*rate));
            const air=new Float32Array(n);
            for(let i=0;i<n;i++) {
                const e=Math.sin(Math.PI*i/n);
                air[i]=(Math.random()*2-1)*level*e*e;
                data[first+i]+=rough*air[i];
            }
            const end=Math.min(data.length-first,n+Math.floor(5*decay*rate));
            const damping=Math.exp(-1/(rate*decay));
            for(const hz of body){
                const phase=tau*hz/rate, a=2*damping*Math.cos(phase);
                const gain=Math.sin(phase)*Math.sqrt(1-damping)*.62;
                let prev=0,older=0;
                for(let i=0;i<end;i++){
                    const y=a*prev-damping*damping*older+(i<n?gain*air[i]:0);
                    data[first+i]+=y;
                    older=prev;prev=y;
                }
            }
        }
        // Falling bat clicks, bubble transients and the voiced part of
        // calls vary in contour, with a little throat flutter and rasp.
        function call(at,duration,hz,end,level,rasp=.18){
            const start=Math.floor(at*rate),n=Math.min(data.length-start,Math.floor(duration*rate));
            let phase=0;
            for(let i=0;i<n;i++){
                const t=i/n;
                phase+=tau*(end+(hz-end)*(1-t)**2)*(1+rasp*(.17*Math.sin(29*t)+.09*(Math.random()-.5)))/rate;
                const tone=Math.sin(phase);
                data[start+i]+=level*Math.sin(Math.PI*t)*(tone+rasp*Math.sin(phase*2.04)+rasp*.4*Math.sin(phase*3.12));
            }
        }
        const droplets=(count,span)=>{for(let i=0;i<count;i++){
            const hz=370+Math.random()*1050;
            call(span*Math.random(),.018+Math.random()*.05,hz,hz*1.6,.13);
        }};
        const off=gesture.endsWith('1');
        switch(gesture){
            case 'lookout':
                // A soft inhalation, then two clear ascending notes. Keep
                // the signal distinct from a Wanderer's sling attack.
                puff(0,.084,.19,.004,.46);
                call(.012,.211,849,1314,.45,.05);
                call(.195,.278,1289,1960,.55,.067);
                puff(.244,.18,.13,.003,.61);
                break;
            case 'hook':
                // The hook catches, then the tight cord bends upwards.
                puff(0,.027,.74,.016,.36);
                puff(.021,.239,.42,.005,.52);
                call(.013,.347,443,1270,.43,.117);
                call(.038,.305,924,2540,.16,.086);
                puff(.296,.021,.6,.027,.24);
                break;
            case 'returnHook':
                // A much shorter descending double snap marks a new aim.
                for(const [at,f] of [[0,1570],[.139,1830]]){
                    puff(at,.027,.84,.012,.34);
                    call(at+.004,.147,f,598,.53,.23);
                    call(at+.008,.114,f*1.48,943,.176,.17);
                }
                puff(.202,.123,.36,.006,.27);
                break;
            case 'wingfold':
                // Papery edges tuck in, with one low, hollow clap.
                puff(0,.039,.72,.006,.47);
                puff(.02,.104,.75,.003,.82);
                puff(.104,.049,1,.017,.32);
                call(.11,.211,516,179,.47,.32);
                puff(.169,.265,.62,.005,.56);
                break;
            case 'gather0':case 'gather1':
                // Fibres snap a moment after the dry scrape.
                puff(0,off?.108:.17,.52,.003,.7);
                for(let i=0;i<6;i++)puff(.063+i*.028+Math.random()*.016,.009,.2+Math.random()*.44,.005,.5);
                break;
            case 'feed0':case 'feed1':
                for(const t of off?[0,.028,.121,.168]:[0,.091,.109,.202]){
                    puff(t,.009,.76,.006,.5);puff(t+.006,.042,.24,.003,.5);
                }
                break;
            case 'flutter0':case 'flutter1':
                for(const t of off?[0,.053,.109,.182]:[0,.082,.151])puff(t,.054,.65,.004,.16);
                break;
            case 'stalk0':case 'stalk1':
                puff(0,.059,.86,.028,.08);puff(off?.088:.04,.135,.23,.004,.45);break;
            case 'scuff0':case 'scuff1':
                puff(0,.023,1,.031,.14);puff(off?.12:.062,.102,.44,.013,.28);break;
            case 'drop0':case 'drop1':
                puff(0,.026,.75,.018,.19);puff(off?.053:.088,.032,.33,.009,.42);
                puff(.112,.088,.17,.004,.51);break;
            case 'flush':
                puff(0,.157,.85,.006,.56);puff(.105,.36,.66,.004,.12);
                for(let i=0;i<10;i++)puff(.19+Math.random()*.24,.011,.68,.009,.36);
                break;
            case 'claws': for(const t of [0,.03,.095,.117])puff(t,.014,.7);break;
            case 'squeak': puff(0,.19,.4);call(.02,.086,1180,2270,.23);call(.14,.14,1920,1050,.19);break;
            case 'surf': puff(0,.41,1);droplets(19,.36);call(.09,.24,177,482,.23);break;
            case 'bubble': puff(0,.19,.57);droplets(6,.14);break;
            case 'hooves': puff(0,.021,1,.028);puff(.055,.019,.8,.024);puff(.084,.125,.34);break;
            case 'bellow': puff(0,.46,1);call(.02,.34,86,175,.36,.7);call(.24,.23,147,69,.26,.64);break;
            case 'splash': puff(.04,.32,1);droplets(14,.37);puff(.3,.038,.9,.03);break;
            case 'wade': puff(0,.043,1,.024);puff(.045,.16,.61);droplets(4,.19);break;
            case 'hoot': puff(0,.33,.55);call(.04,.16,370,510,.24);call(.21,.28,463,269,.28,.32);break;
            case 'fan': for(let j=0;j<6;j++)puff(j*.027,.046,.9-j*.1);break;
            case 'roll': for(const t of [0,.14,.24,.31,.36])puff(t,.02,.68,.052,.05);break;
            case 'plate': puff(0,.02,1,.045,.08);puff(.079,.026,.6,.035);break;
            case 'wire': puff(0,.15,.88);call(.07,.245,1160,316,.18,.36);puff(.27,.031,1,.052);break;
            case 'sail': puff(0,.185,.86,.006,.46);puff(.12,.032,.9);break;
            case 'chirp': for(const t of [0,.135,.215,.265])call(t,.038,2880,840,.18,.055);puff(.23,.22,.56);break;
            case 'flap': puff(0,.111,1,.004,.13);puff(.115,.083,.67,.003,.18);break;
            case 'rally': puff(0,.36,.72);call(.02,.16,432,607,.25);call(.21,.265,650,927,.31,.31);break;
            case 'rustle': puff(0,.23,.73,.004,.5);break;
            case 'ratchet': for(const t of [0,.145,.242,.306,.345,.37])puff(t,.029,1,.016);puff(.31,.18,.68);break;
            case 'stone': puff(0,.033,1,.039);puff(.04,.165,.44,.005,.45);break;
            case 'knell': puff(0,.023,1,.13,.05);puff(.192,.026,.86,.1,.04);break;
            case 'bronze': puff(0,.032,1,.042,.07);puff(.052,.016,.84,.045,.05);break;
        }
        let peak=.01;
        for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));
        for(let i=0;i<data.length;i++)data[i]*=.84/peak*Math.min(1,(data.length-i-1)/(.02*rate));
        return buffer;
    }

    // Build the bank off the render thread when possible. The first sound can
    // still be made on demand if workers are blocked or haven't finished yet.
    const script=root.document?.currentScript?.src;
    if(typeof DedicatedWorkerGlobalScope!=='undefined'&&root instanceof DedicatedWorkerGlobalScope&&
        root.location.search.split('&',1)[0]==='?foley'){
        const context={sampleRate:16000,createBuffer(_,length){
            const data=new Float32Array(length);
            return {getChannelData:()=>data};
        }};
        for(const [body,,warning,motion] of Object.values(anatomy)){
            for(const key of [warning,motion]){
                const data=bake(context,body,key,key===warning ? .52 : .27).getChannelData(0);
                root.postMessage({key,data},[data.buffer]);
            }
        }
        for(const [name,body] of Object.entries(habits))for(const suffix of ['0','1']){
            const key=name+suffix,data=bake(context,body,key,.27).getChannelData(0);
            root.postMessage({key,data},[data.buffer]);
        }
        for(const [key,body] of Object.entries(windups)){
            const data=bake(context,body,key,.52).getChannelData(0);
            root.postMessage({key,data},[data.buffer]);
        }
        const data=bake(context,habits.flutter,'flush',.52).getChannelData(0);
        root.postMessage({key:'flush',data},[data.buffer]);
        root.close();
        return;
    }
    function warm(context,cache){
        if(!script||!root.Worker||context.sampleRate<16000)return;
        try{
            const url=new URL(script);
            // Keep the worker and the main thread on the same sound bank
            // when a returning player picks up a new game script.
            const version=url.searchParams.get('v');
            url.search=version?'?foley&v='+encodeURIComponent(version):'?foley';
            const worker=new root.Worker(url);
            worker.onmessage=({data:{key,data}})=>{
                if(cache.has(key))return;
                const buffer=context.createBuffer(1,data.length,16000);
                buffer.getChannelData(0).set(data);
                cache.set(key,buffer);
            };
            worker.onerror=e=>{e.preventDefault();worker.terminate()};
        }catch{/* No Worker access on some local previews. */}
    }

    class EnemyAudio {
        static hasVoice(model){return !!anatomy[model]}
        preview(model,rank,event,low=false,pan=0,clip){
            if(!EnemyAudio.hasVoice(model)||this.voices.size>=3)return;
            const enemy={model,rank,x:pan,z:0,tier:'wanderer',tell:{low}};
            this.call(enemy,{x:0,z:0},0,{clearLine:()=>true},event,clip);
        }
        async loadRecordings(decoded){
            if(!root.MonsterRecordings)return false;
            if(this.recordings)return true;
            try{
                this.recordings=decoded || await root.MonsterRecordings.load(this.context);
                return true;
            }catch{
                // The cached synthesized palette remains available offline.
                return false;
            }
        }
        constructor(context, output = context.destination, previewOnly = false, score) {
            this.output = output;
            this.score = score;
            this.alertGap = 0;
            // Hearing survives a pause or a mute, even though the voices stop.
            this.heard=new WeakMap();
            this.context = context; this.voices = new Set(); this.steps = new Map(); this.tick = 0; this.gap = 0;
            // Different heel impacts and trailing scrapes avoid an obvious repeating sample.
            this.samples = {};
            this.foley = new Map();
            warm(context,this.foley);
            this.takes=new Map();
            if(root.MonsterRecordings){
                for(const clip of root.MonsterRecordings.clips){
                    if(!this.takes.has(clip.model))this.takes.set(clip.model,{clips:[],next:0});
                    this.takes.get(clip.model).clips.push(clip);
                }
                if(!previewOnly)this.loadRecordings();
            }
            if(previewOnly)return;
            for (const tier of Object.keys(VOICES)) this.samples[tier] = Array.from({ length: 4 }, () => {
                const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.3), context.sampleRate);
                const data = buffer.getChannelData(0); let low = 0;
                const scrape = 0.05 + Math.random() * 0.05;
                for (let i = 0; i < data.length; i++) {
                    const t = i / context.sampleRate, noise = Math.random() * 2 - 1;
                    low = low * 0.94 + noise * 0.06;
                    const heel = Math.min(1, t / 0.006) * Math.exp(-t * 48);
                    const drag = t > scrape ? Math.sin(Math.min(1, (t - scrape) / 0.2) * Math.PI) * Math.exp(-(t - scrape) * 12) : 0;
                    const envelope = Math.sin(Math.PI*t/0.3);
                    if (tier === 'hunter') {
                        const beat = Math.sin(t*39)**4;
                        data[i] = (low*1.65 + noise*0.16)*envelope*beat;
                    } else if (tier === 'wanderer') {
                        data[i] = (low*1.12+noise*0.055)*envelope*(1-t);
                    } else {
                        const resonance = tier === 'guardian' ? 670 : 1410;
                        const ring = Math.sin(t*resonance)*0.36 + Math.sin(t*resonance*2.31)*0.15;
                        data[i] = low*2.7*heel + noise*0.22*drag + ring*Math.exp(-t*19);
                    }
                }
                return buffer;
            });
        }
        silence() {
            for (const voice of this.voices) voice.stop();
            this.steps.clear(); this.gap = this.alertGap = 0; this.frogs?.stop();
        }
        update(dt, run, player, yaw) {
            this.gap = Math.max(0, this.gap - dt);
            this.alertGap = Math.max(0, this.alertGap - dt);
            const tick = ++this.tick;
            let nearest = null, nearestDistance = Infinity, alert, priority=0, quiet;
            const site=run.encounterSite;
            for (const enemy of run.enemies) {
                if (!(enemy.health > 0)) continue;
                const spec = VOICES[enemy.tier], distance = Math.hypot(enemy.x - player.x, enemy.z - player.z);
                let step = this.steps.get(enemy.id);
                if (!step) { step = { x: enemy.x, z: enemy.z, walked: Math.random() * spec.stride * 0.5 }; this.steps.set(enemy.id, step); }
                step.tick = tick;
                if (enemy.model === 6 && root.FrogAudio) {
                    if (!this.frogs && distance < spec.range+5) {
                        // Decode on approach, before the first short windup.
                        this.frogs = root.FrogAudio.create(this.context,this.score?.alerts || this.output);
                        this.frogs.unlock?.();
                    }
                    // Sample only the start of a new tell. Never synthesize footfalls
                    // for frogs that move because their lily pad was pushed.
                    if (enemy.tell && enemy.tell !== step.tell && distance < spec.range) {
                        const word = enemy.tell.word;
                        const cue = word === 'choir' ? 'choir' : word === 'tongue' ? 'tongue' :
                            ['ripple','outer','left','right'].includes(word) ? 'splash' : 'croak';
                        const pan = ((enemy.x-player.x)*Math.cos(yaw)-(enemy.z-player.z)*Math.sin(yaw))/Math.max(1,distance);
                        const gain = (1-distance/spec.range)*(run.clearLine(player,enemy) ? .65 : .25);
                        if (this.frogs.status!=='unavailable') this.score?.protectWarning();
                        this.frogs.play(cue, enemy.rank, gain, pan);
                    }
                    step.tell = enemy.tell;
                    continue;
                }
                const profile=anatomy[enemy.model],accent=windup(enemy);
                // Let the most audible living witness answer once at the start
                // of the five-second search. Consume simultaneous edges, even
                // under a louder attack or outside earshot, to avoid echoes.
                if(denMouse(enemy,run)&&enemy.listenUntil>run.time&&this.heard.get(enemy)!==enemy.listenUntil){
                    this.heard.set(enemy,enemy.listenUntil);
                    if(enemy.listenUntil-run.time>4.75&&distance<spec.range&&!this.alertGap){
                        const audible=(1-distance/spec.range)*(run.clearLine(player,enemy)?1:.5);
                        const score=.8+.2*audible;
                        if(score>priority){priority=score;alert={enemy,event:'pack'}}
                    }
                }
                // Read the same alarm edges that move the reserves. The bridge
                // lookout already has its rising whistle below.
                const fleeing=enemy.encounter==='spiral'&&site?.warning;
                const flush=enemy.encounter==='alcove'&&(site?.marked||run.fire?.id===enemy.id);
                if(flush&&!step.flush&&distance<spec.range&&3-distance/spec.range>priority){
                    priority=3-distance/spec.range;alert={enemy,event:'flush'};
                }
                step.flush=flush;
                if(profile||accent){
                    // Identify new windups by identity, including chained beats
                    // with no intervening idle frame. Do not repeat on every hit.
                    const tell=fleeing?'nest':enemy.signal>0&&!enemy.called&&!enemy.tell?'rally':enemy.chargePhase==='windup'?'charge':enemy.tell;
                    const rush=profile&&(enemy.chargePhase==='rush'||enemy.dash);
                    const hurt=profile&&step.health>enemy.health && !(step.cooldown>0);
                    // A hook reaches the 18 m limit of an ordinary hunter
                    // step. Keep the attack audible across its whole lane.
                    const range=accent==='lookout'?lookoutReach:accent?windupRange:spec.range;
                    const audible=accent==='lookout'?distance<=range:distance<range;
                    // Let a second simultaneous windup follow the first by
                    // a beat. Cancel on interrupt, departure or expiry so a
                    // suppressed warning can never fire after the attack.
                    const fresh = tell && tell!==step.tell;
                    if (!tell || !audible) step.pending = 0;
                    // A glance around cover can restart the alarm for one
                    // frame. Never double an already sounding whistle.
                    else if (fresh) step.pending = accent==='lookout'&&step.whistleUntil>this.context.currentTime?0:.24;
                    else step.pending = Math.max(0,(step.pending||0)-dt);
                    const warn = step.pending>0 && (fresh || this.alertGap===0);
                    const event=warn?'warn':rush&&!step.rush?'rush':hurt?'hurt':null;
                    step.tell=tell;step.rush=rush;step.health=enemy.health;
                    step.cooldown=Math.max(0,(step.cooldown||0)-dt);
                    if(event&&(event==='warn'?audible:distance<spec.range)){
                        const attack = event==='warn' && tell!=='rally' && tell!=='nest';
                        const score=(attack?5:event==='warn'?3:event==='rush'?2:1)-distance/range;
                        if(score>priority){priority=score;alert={enemy,event}}
                        if(event==='hurt')step.cooldown=.43;
                    }
                }else if(step.tell){
                    step.tell=null;
                    step.pending=0;
                }
                const activity=enemy.habitat?.activity;
                if(activity!==step.activity){
                    const event=activity==='gather'?'gather':activity==='feed'?
                        (step.activity==='deliver'?'drop':'feed'):null;
                    if(event&&!enemy.stagger&&distance<12&&(!quiet||distance<quiet.distance))quiet={enemy,event,distance};
                    step.activity=activity;
                }
                const moved = Math.hypot(enemy.x - step.x, enemy.z - step.z);
                step.x = enemy.x; step.z = enemy.z;
                if (distance >= (activity?12:spec.range) || moved > 2) { step.walked = 0; continue; }
                if (enemy.stagger > 0 || moved < 0.001) continue;
                step.walked += moved;
                if (step.walked >= (profile?.[1]||spec.stride) && distance < nearestDistance) {
                    nearest = enemy;
                    nearestDistance = distance;
                }
            }
            for (const id of this.steps.keys()) if (this.steps.get(id).tick !== tick) this.steps.delete(id);
            for (const voice of this.voices) {
                if (voice.fade && voice.tell!==this.steps.get(voice.enemy.id)?.tell) voice.fade();
                else if (!this.steps.has(voice.enemy.id)) voice.stop();
                else voice.position(player, yaw, run);
            }
            if(alert){
                // Attack cues take precedence over movement without increasing
                // the existing three-voice limit, even in the warehouse.
                if(this.voices.size>=3&&(alert.event==='warn'||alert.event==='flush')){
                    // Prefer an old footfall, then a resolved attack. A new
                    // danger must clearly outrank a still-useful warning.
                    let victim, cost=priority;
                    for(const voice of this.voices){
                        const over=voice.tell && voice.tell!==this.steps.get(voice.enemy.id)?.tell;
                        const value=over ? .4 : (voice.priority || 0)+.25;
                        if(value<cost){cost=value;victim=voice}
                    }
                    victim?.stop();
                }
                if(this.voices.size<3){
                    const voice=this.call(alert.enemy,player,yaw,run,alert.event);
                    voice.priority=priority;
                    if(alert.event==='warn'){
                        const step=this.steps.get(alert.enemy.id);
                        voice.tell=step.tell;
                        if(step.tell==='rally')step.whistleUntil=this.context.currentTime+.5;
                        step.pending=0;
                        this.alertGap=.065;
                    }
                    this.gap=Math.max(this.gap,.12);
                }
            }
            if (this.gap > 0 || this.voices.size >= 3) return;
            if(quiet&&this.voices.size<2&&(!nearest||nearest.habitat?.activity)){
                this.call(quiet.enemy,player,yaw,run,quiet.event);
                this.gap=.24;return;
            }
            if(!nearest)return;
            const h=nearest.habitat;
            const motion=h?.activity?(h.role==='moth'?'flutter':h.role==='keeper'?'scuff':
                h.role==='stalker'?'stalk':h.carrying?'gather':'move'):'move';
            if(h?.activity&&this.voices.size>=2)return;
            this.call(nearest,player,yaw,run,motion);
            this.steps.get(nearest.id).walked = Math.random() * VOICES[nearest.tier].stride * 0.2;
            this.gap = 0.18;
        }
        call(enemy, player, yaw, run, event='move', clip) {
            const context = this.context, spec = VOICES[enemy.tier], filter = context.createBiquadFilter(), gain = context.createGain();
            const panner = context.createStereoPanner ? context.createStereoPanner() : context.createGain();
            const source = context.createBufferSource();
            const pool = this.samples[enemy.tier];
            const profile=anatomy[enemy.model];
            const major=event==='warn',ambient=habits[event],flush=event==='flush',yip=event==='pack';
            const wick=major && run.depth===14 && enemy.model===4 && enemy.rank===3 && enemy.pack && enemy.tell?.wickCall;
            const accent=major&&windup(enemy);
            const bank=this.recordings&&this.takes.get(enemy.model);
            let excerpt;
            if(accent){
                if(!this.foley.has(accent))this.foley.set(accent,bake(context,windups[accent],accent,.52));
                source.buffer=this.foley.get(accent);
                source.playbackRate.value=.965+.07*Math.random();
            }else if(ambient||flush){
                const step=this.steps.get(enemy.id);
                const accents=step?(step.accents??={}):{};
                const accent=accents[event]==null?Math.round(Math.random()):1-accents[event];
                accents[event]=accent;
                const key=flush?'flush':event+accent;
                if(!this.foley.has(key))this.foley.set(key,bake(context,ambient||habits.flutter,key,flush?.52:.27));
                source.buffer=this.foley.get(key);
                source.playbackRate.value=.89+.22*Math.random();
            }else if(bank&&event!=='hurt'){
                // The young den uses A2 for a search and A1 for attacks.
                // A wick call also uses A2 without moving the rotation.
                const den=denMouse(enemy,run);
                excerpt=clip || bank.clips[wick||yip?1:major?(den?0:bank.next):2];
                if(major&&!clip&&!den&&!wick)bank.next=1-bank.next;
                source.buffer=this.recordings;
                const pitch=1.1-.05*(Math.max(1,Math.min(5,enemy.rank||1))-1);
                source.playbackRate.value=pitch*(event==='rush'?.78:enemy.tell?.low?.93:1)*(.955+.09*Math.random());
            }else if(profile){
                const key=profile[major||yip?2:3];
                if(!this.foley.has(key))this.foley.set(key,bake(context,profile[0],key,major||yip?0.52:0.27));
                source.buffer=this.foley.get(key);
                const rank=Math.max(1,Math.min(5,enemy.rank||1));
                const rate=event==='hurt'?1.55:event==='rush'?0.7:yip?.76:enemy.tell?.low?0.87:1;
                source.playbackRate.value=rate*(1.08-.045*(rank-1))*(.945+.11*Math.random());
            }else{
                source.buffer = pool[Math.floor(Math.random() * pool.length)];
                source.playbackRate.value = spec.pitch * (0.88 + Math.random() * 0.24);
            }
            // One yip, two shapes. A low rising call hands off to a higher,
            // falling answer. Bend the same recording (or offline squeak)
            // in its existing voice so the answering side stays clear.
            if(wick){
                const rate=source.playbackRate,reply=enemy.tell.wickReply;
                const pitch=rate.value;
                rate.setValueAtTime(pitch*(reply?1.26:.81),context.currentTime);
                rate.exponentialRampToValueAtTime(pitch*(reply?.99:1.06),context.currentTime+.36);
            }
            const whistle=accent==='lookout';
            const level=ambient?.084:flush?.25:whistle?.24:accent?.37:profile?({warn:.31,rush:.23,hurt:.10,move:.112,pack:.24})[event]:spec.volume;
            // A lookout can signal across the full opening bridge. Start
            // only inside that reach, with a soft tail as the ranger leaves.
            const range=ambient?12:whistle?lookoutReach+7:accent?windupRange:spec.range;
            // Alternate the weight of the two strides on a recorded gait.
            const step = profile && event==='move' && this.steps.get(enemy.id);
            const light = step && (step.light = !step.light);
            if (step) source.playbackRate.value *= light ? 1.045 : .955;
            const variation = (light ? .84 : 1)*(0.8 + Math.random() * 0.2);
            filter.type = 'lowpass'; filter.Q.value = 0.5;
            // Calls for help yield to a strike even after playback starts.
            const warning=(major&&!whistle)||flush;
            if (warning) this.score?.protectWarning(wick ? .68 : undefined);
            const bus=warning ? this.score?.alerts : this.score?.movement;
            source.connect(filter); filter.connect(gain); gain.connect(panner); panner.connect(bus || this.output);
            let stopped = false, lastVolume, lastClear, lastPan;
            const voice = {
                enemy, event,
                position: (listener, heading, dungeon) => {
                    const dx = enemy.x - listener.x, dz = enemy.z - listener.z, distance = Math.hypot(dx, dz);
                    const clear = dungeon.clearLine(listener, enemy), attenuation = Math.max(0, 1 - distance / range);
                    const volume = level * variation * attenuation * (clear ? 1 : 0.5);
                    if (volume !== lastVolume) gain.gain.setTargetAtTime(volume, context.currentTime,
                        warning && lastVolume===undefined ? .006 : .025);
                    // Localize the initial transient immediately. Slew only
                    // subsequent changes as the listener turns or finds cover.
                    if (clear !== lastClear) {
                        const hz=clear ? (profile||ambient||flush||accent?4400:1600) : 450;
                        if(lastClear===undefined)filter.frequency.value=hz;
                        else filter.frequency.setTargetAtTime(hz,context.currentTime,.025);
                    }
                    lastVolume = volume; lastClear = clear;
                    if (panner.pan) {
                        const pan = Math.max(-1, Math.min(1, (dx * Math.cos(heading) - dz * Math.sin(heading)) / Math.max(1, distance)));
                        if(lastPan===undefined)panner.pan.value=pan;
                        else if(pan!==lastPan)panner.pan.setTargetAtTime(pan,context.currentTime,.025);
                        lastPan = pan;
                    }
                },
                stop: () => {
                    if (stopped) return; stopped = true;
                    try { source.stop(); } catch (_) {}
                    source.disconnect(); filter.disconnect(); gain.disconnect(); panner.disconnect(); this.voices.delete(voice);
                }
            };
            // Cancel an interrupted singer without chopping through a
            // nonzero sample. The short tail still counts against the cap.
            if(wick)voice.fade=()=>{
                if(voice.ending)return;
                voice.ending=true;
                gain.gain.setTargetAtTime(0,context.currentTime,.002);
                source.stop(context.currentTime+.014);
            };
            gain.gain.value = 0; voice.position(player, yaw, run); this.voices.add(voice);
            source.onended = voice.stop;
            if(excerpt)source.start(0,excerpt.offset,excerpt.duration);
            else source.start();
            return voice;
        }
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = { EnemyAudio, VOICES };
    else root.EnemyAudio = EnemyAudio;
})(typeof globalThis !== 'undefined' ? globalThis : this);
