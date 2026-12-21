/* Bellwick's score is generated locally. All timings use the audio clock. */
(function (root) {
    'use strict';
    const pitch = note => 440 * 2 ** ((note - 69) / 12);
    const village = [
        [50,57,62,66,69,0,76,74], [47,54,62,0,69,71,0,66],
        [43,50,59,62,0,69,67,0], [45,52,57,64,62,0,57,0]
    ];
    const depths = [
        [38,0,57,0,65,0,64,0], [34,0,53,0,62,0,0,0],
        [31,0,50,0,57,58,0,0], [33,0,52,0,61,0,57,0]
    ];
    // Admit a whole warning or retry while its source is still winding up.
    // Half of a two-hit cue can give the opposite timing information.
    const warningParts = {
        Refrain:6, Briars:6, Soulfire:3, Pyre:3, Fault:4, Undertow:4, Embers:5, Kiln:3,
        cinder:2, sentinel:2, guardian:3, Fissure:4, Volley:3, stoneTick:2, arrowTick:2, emberTick:2
    };
    // The two consumables share a 135 KiB mono file. A closed or muted
    // game needs no download. See the source notes in assets/provisions.md.
    const satchels=new WeakMap();
    const takes=Object.freeze({
        flask:[0,.72],thread:[1.44,2.16]
    });
    class Soundscape {
        static loadProvisions(ctx){
            if(!satchels.has(ctx)){
                const load=fetch('assets/provisions.wav').then(r=>{
                    if(!r.ok)throw Error('Provision audio unavailable');
                    return r.arrayBuffer();
                }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
                    if(!(buffer.duration>=2.879))throw Error('Incomplete provision audio');
                    return buffer;
                }).catch(e=>{
                    satchels.delete(ctx);
                    throw e;
                });
                satchels.set(ctx,load);
            }
            return satchels.get(ctx);
        }
        static provisionOffset(pack,index){
            return takes[pack][index%2];
        }
        prepareProvisions(){
            if(!this.effectsEnabled||this.provisions||this.loadingSupplies||typeof fetch!=='function')return;
            this.loadingSupplies=Soundscape.loadProvisions(this.ctx)
                .then(buffer=>{this.provisions=buffer},()=>{})
                .finally(()=>{this.loadingSupplies=null});
        }
        provision(pack){
            // One quiet voice, ducked under attacks. Never play a late
            // gulp after the player has already moved to another room.
            if(!this.effectsEnabled||this.active.size>=42)return;
            if(!this.provisions){
                this.prepareProvisions();
                const f=pack==='flask'?587:330;
                this.sound(f,f*.99,.038,.32,0,0,this.movement);
                return;
            }
            const {ctx}=this,at=ctx.currentTime;
            const src=ctx.createBufferSource(),gain=ctx.createGain();
            const offset=Soundscape.provisionOffset(pack,this.supplyTurn[pack]++);
            src.buffer=this.provisions;
            gain.gain.value=pack==='flask'?.32:.27;
            src.connect(gain);gain.connect(this.movement);
            this.track(src,gain,this.movement,[src,gain],at+.73);
            src.start(at,offset,.72);
        }
        track(src,gain,bus,nodes,end){
            this.active.add(src);
            this.voices.set(src,{bus,volume:gain.gain,end});
            src.onended=()=>{this.active.delete(src);nodes.forEach(node=>node.disconnect())};
        }
        constructor(ctx, output = ctx.destination) {
            this.ctx = ctx;
            const bus = (target, level) => {
                const node = ctx.createGain();
                node.gain.value = level; node.connect(target); return node;
            };
            this.master = bus(output, 0.82);
            this.effects = bus(this.master, 0.85);
            this.alerts = bus(this.effects, 1);
            this.movement = bus(this.effects, 1);
            // Automation lives downstream from the user's sliders. The
            // first tap of an imminent attack stays at its original level.
            this.background = bus(this.master, 1);
            this.bed = bus(this.background, 0);
            this.protectedUntil = 0;
            this.focusWarnings = true;
            this.music = bus(this.bed, 0.55);
            this.ambient = bus(this.bed, 0.7);
            this.echo = ctx.createDelay(1);
            this.echo.delayTime.value = 0.31;
            const bounce = bus(this.echo, 0.21);
            this.echo.connect(bounce);
            this.wet = bus(this.background, 0);
            this.echo.connect(this.wet);
            this.effects.connect(this.echo);
            this.bed.connect(this.echo);
            // Allow one shared delay line and a bounded set of transient voices.
            this.active = new Set();
            this.voices = new WeakMap();
            this.warning = new WeakSet();
            this.supplyTurn={flask:0,thread:0};
            this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
            const samples = this.noise.getChannelData(0);
            for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
            const layer = (type, hz) => {
                const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
                src.buffer = this.noise; src.loop = true;
                filter.type = type; filter.frequency.value = hz; filter.Q.value = 0.55;
                src.connect(filter);
                const gain = bus(this.ambient, 0);
                filter.connect(gain); src.start(0, Math.random() * 3);
                return gain.gain;
            };
            this.wind = layer('lowpass', 490);
            this.water = layer('bandpass', 2100);
            this.rumble = layer('lowpass', 150);
            this.playing = false;
        }
        mix(enabled, music, ambient, effects) {
            const now = this.ctx.currentTime;
            this.enabled = enabled;
            this.effectsEnabled = enabled && effects>0;
            if (!this.effectsEnabled) this.resetFocus();
            for (const [bus, value] of [[this.master, enabled ? 0.82 : 0], [this.music,music], [this.ambient,ambient], [this.effects,effects]]) {
                bus.gain.setTargetAtTime(value, now, 0.02);
            }
        }
        protectWarning(duration = .45) {
            if (!this.playing || !this.effectsEnabled || !this.focusWarnings) return;
            const now = this.ctx.currentTime, until = now+duration;
            if (until < this.protectedUntil+.04) return;
            this.protectedUntil = until;
            for (const node of [this.background,this.movement]) {
                const gain = node.gain;
                // Retarget smoothly if a second tell interrupts the release.
                if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
                else {
                    const held = gain.value;
                    gain.cancelScheduledValues(now);
                    gain.setValueAtTime(held,now);
                }
                gain.setTargetAtTime(node===this.background ? .46 : .34,now,.012);
                gain.setTargetAtTime(1,until,.13);
            }
        }
        resetFocus() {
            if (!this.protectedUntil) return;
            this.protectedUntil = 0;
            const now = this.ctx.currentTime;
            for (const node of [this.background,this.movement]) {
                node.gain.cancelScheduledValues(now);
                node.gain.setTargetAtTime(1,now,.025);
            }
        }
        releaseVoices(areaOnly) {
            const now = this.ctx.currentTime;
            for (const source of this.active) {
                const voice = this.voices.get(source);
                // The new floor's bell can already be playing when the next
                // frame changes the score. Preserve independent effects.
                if (voice.released || (areaOnly && voice.bus === this.effects)) continue;
                voice.released = true;
                const volume = voice.volume;
                if (volume.cancelAndHoldAtTime) volume.cancelAndHoldAtTime(now);
                else {
                    const held = volume.value;
                    volume.cancelScheduledValues(now);
                    volume.setValueAtTime(held, now);
                }
                volume.linearRampToValueAtTime(0, now + 0.08);
                source.stop(Math.min(voice.end, now + 0.09));
            }
        }
        pause() {
            this.resetFocus();
            this.bed.gain.cancelScheduledValues(this.ctx.currentTime);
            this.playing = false;
            this.bed.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
            this.wet.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
            this.releaseVoices(false);
        }
        start(depth) {
            this.bed.gain.cancelScheduledValues(this.ctx.currentTime);
            if (depth !== this.depth || !this.playing) {
                this.resetFocus();
                this.releaseVoices(true);
                // Pausing cuts a warning short, but its attack clock is frozen.
                // Reannounce any live windup once when the player returns.
                this.warning = new WeakSet();
                this.groundWarning = null; this.pulseDue = null;
                this.transpose = depth ? [0,-2,3,5,-5][(depth-1)%5] : 0;
                this.speed = depth ? [0.57,0.62,0.49,0.59,0.65][(depth-1)%5] : 0.39;
                if (depth !== this.depth) this.beat = 0;
                this.next = this.ctx.currentTime + 0.12;
                this.nextDetail = this.ctx.currentTime + 1;
                this.nextMix = 0;
                this.depth = depth;
            }
            this.playing = true;
            this.bed.gain.setTargetAtTime(1, this.ctx.currentTime, 0.22);
            this.wet.gain.setTargetAtTime(depth ? 0.24 : 0.05, this.ctx.currentTime, 0.22);
        }
        // One envelope per voice. Null frequency selects a filtered noise transient.
        sound(hz, endHz, volume, duration, offset=0, pan=0, bus=this.effects, attack=0.006, wave='sine') {
            if (!this.enabled || this.active.size >= 48) return;
            const ctx = this.ctx, at = ctx.currentTime + offset;
            const src = hz ? ctx.createOscillator() : ctx.createBufferSource();
            const gain = ctx.createGain(), nodes = [src, gain];
            if (hz) {
                src.type = wave;
                src.frequency.setValueAtTime(hz, at);
                src.frequency.exponentialRampToValueAtTime(endHz, at + duration);
                src.connect(gain);
            } else {
                src.buffer = this.noise;
                const filter = ctx.createBiquadFilter();
                filter.type = 'bandpass'; filter.frequency.value = endHz; filter.Q.value = 0.9;
                nodes.push(filter); src.connect(filter); filter.connect(gain);
            }
            gain.gain.setValueAtTime(0, at);
            gain.gain.linearRampToValueAtTime(volume, at + attack);
            gain.gain.exponentialRampToValueAtTime(0.00005, at + duration);
            if (pan && ctx.createStereoPanner) {
                const stereo = ctx.createStereoPanner(); nodes.push(stereo);
                stereo.pan.value = Math.max(-1, Math.min(1, pan));
                gain.connect(stereo); stereo.connect(bus);
            } else gain.connect(bus);
            this.track(src,gain,bus,nodes,at+duration+.01);
            if (hz) src.start(at); else src.start(at, Math.random() * 2);
            src.stop(at + duration + 0.01);
        }
        footstep(surface, pan) {
            if (!this.enabled) return;
            // Heel, sole and occasional grit have separate timing and resonance.
            const wood = ['wood','barracks','mine'].includes(surface), wet = surface === 'cistern';
            const soft = surface === 'lane', metal = surface === 'foundry';
            const pitch = (wood ? 164 : soft ? 88 : 118)*(0.8+Math.random()*0.36);
            const level = (soft ? 0.62 : 0.88)*(0.7+Math.random()*0.42)*
                (this.ctx.currentTime<this.protectedUntil ? .42 : 1);
            const texture = (wet ? 2200 : wood ? 510 : metal ? 1560 : soft ? 1340 : 840)*(0.68+Math.random()*0.64);
            this.sound(pitch,pitch*0.43,0.028*level,wood ? 0.19 : 0.095,0,pan);
            this.sound(null,texture,0.069*level,0.09+Math.random()*0.095,0.012,pan);
            if (wet || Math.random()<0.52) this.sound(null,texture*1.6,0.033*level,0.16,0.045+Math.random()*0.08,pan);
            if (metal || wood) this.sound(pitch*3,pitch*2.97,0.009,0.26,0.024,pan);
        }
        cue(kind, pan=0, phrase, replyPan=pan) {
            if (!this.enabled) return;
            if (warningParts[kind]) {
                if (this.active.size + warningParts[kind] > 48) return;
                this.protectWarning(kind.endsWith('Tick') ? .24 : kind==='Kiln'||kind==='cinder' ? .65 : .45);
            }
            const play = (...args) => this.sound(...args);
            const chord = (notes, spacing, amp) => notes.forEach((n,i) => {
                const f = pitch(n);
                play(f,f,amp,0.84,i*spacing,pan);
                play(f*2.01,f*2,amp*0.25,0.27,i*spacing,pan);
            });
            switch (kind) {
                case 'flask':
                case 'thread': return this.provision(kind);
                case 'kingfisher': {
                    // Short rising ticks lead into the whistle. The
                    // third note comes from the fledgling's own perch.
                    // Leave room for entire attack cues, even mid-flight.
                    // The movement bus also ducks notes scheduled ahead of
                    // a warning, and lets a room change cut the echo short.
                    if (!this.effectsEnabled || this.active.size>32 || this.ctx.currentTime<this.protectedUntil) return;
                    const bus=this.movement;
                    const tweet=(f,t,side,amp)=>{
                        play(null,3900,.015*amp,.052,t,side,bus);
                        play(f*.67,f*1.12,.018*amp,.119,t,side,bus,.017);
                        play(f,f*.749,.023*amp,.156,t+.055,side,bus,.008);
                    };
                    if(phrase==='lift'){
                        play(null,820,.126,.359,0,pan,bus);
                        play(238,149,.038,.287,.02,pan,bus,.025,'triangle');
                        play(1115,1098,.027,.412,.586,pan,bus);
                        tweet(2330,1.065,pan,.94);
                        // Pip's two notes carry down the pipe from the
                        // well. They sound in the open on the return trip.
                        play(1860,1940,.008,.187,1.41,pan,bus,.017);
                        play(2185,1840,.007,.196,1.627,pan,bus,.021);
                    }else if(phrase==='duet'){
                        tweet(1885,0,pan,.76);
                        tweet(2160,.212,pan,.72);
                        tweet(2460,.563,replyPan,.92);
                    }else if(phrase==='reply'){
                        tweet(2475,0,pan,.98);
                        tweet(1963,.192,pan,.74);
                    }else tweet(2410,0,pan,.74);
                    break;
                }
                case 'gate': chord([67,79,67,79],0.19,0.055); break;
                case 'snapRoots':
                    play(null,1700,.074,.09,0,-.34);
                    play(null,790,.091,.15,.061,.29);
                    play(211,69,.056,.31,.08,pan,this.effects,.005,'triangle');
                    chord([62,69],.12,.024);
                    break;
                case 'homeBell':
                    for (const delay of [.24,.96]) {
                        play(659,658,.027,1.8,delay,pan);
                        play(1324,1321,.009,.8,delay,pan);
                        play(1792,1785,.004,.36,delay,pan);
                    }
                    break;
                case 'talk': chord([62,69],0.07,0.029); break;
                case 'journal': play(null,1800,0.044,0.22); play(null,950,0.047,0.21,0.06); break;
                case 'level': chord([62,66,69,74,81],0.11,0.058); break;
                case 'purchase': chord([76,83,88],0.075,0.043); break;
                case 'rest': chord([55,62,71,74],0.19,0.04); break;
                case 'down': play(154,47,0.15,0.36); play(null,290,0.23,0.28); break;
                case 'fall': chord([57,53,50,45],0.25,0.06); break;
                case 'door': play(null,230,0.26,0.28); play(186,85,0.049,0.42,0.035,pan,this.effects,0.06,'triangle'); play(null,480,0.15,0.17,0.31); break;
                case 'foot': this.footstep(this.depth?'stone':'lane',pan); break;
                case 'raiseMirror':
                    play(null,830,.105,.13,0,-.28,this.movement);
                    play(141,244,.032,.16,.017,-.24,this.movement,.012,'triangle');
                    break;
                case 'deflect':
                    // Brass rim, then a higher glass partial just before the bow releases.
                    play(null,2710,.12,.09,0,-.18);
                    play(794,769,.041,.29,.003,-.18);
                    play(1723,1710,.019,.38,.009,.13);
                    break;
                case 'ward': play(null,3200,0.12,0.18); chord([91,86,79],0.037,0.034); break;
                case 'sweep': {
                    const f = 800+Math.random()*430;
                    play(null,f,0.16,0.25,0,0.5,this.effects,0.052);
                    play(null,f*0.42,0.14,0.29,0.07,-0.55,this.effects,0.04);
                    play(1140,891,0.019,0.48,0.095); break;
                }
                case 'pulse':
                    play(225,56,0.14,0.6); chord([62,69,76,83],0.058,0.047);
                    play(null,2600,0.035,1,0.06,0,this.effects,0.16); break;
                // A small vocabulary tied to the counter, across every floor.
                // Dry snaps signal Sweep, rising glass calls for Chime, and
                // two pitched stone fractures identify a Longbow interrupt.
                case 'Refrain':
                    // A low bronze doublet. Its upper partial is the very
                    // same E as the small answering bell in the village.
                    for(const [start,f] of [[0,330],[.16,247]]){
                        play(f,f*.994,.068,.72,start,pan,this.alerts,.006);
                        play(659,655,.037,.44,start,pan,this.alerts,.004);
                        play(f*2.73,f*2.716,.024,.27,start,pan,this.alerts,.006);
                    }
                    break;
                case 'Briars':
                    for(const delay of [0,.061,.177]){
                        play(null,2600-delay*7200,.14,.09,delay,pan,this.alerts);
                        play(430,118,.042,.095,delay,pan,this.alerts,.003,'triangle');
                    }
                    break;
                case 'Soulfire': case 'Pyre':
                    play(null,1780,.085,.62,0,pan,this.alerts,.077);
                    play(402,900,.048,.53,0,pan,this.alerts,.11);
                    play(607,1350,.038,.58,.06,pan,this.alerts,.13);
                    break;
                case 'Fault': case 'Undertow':
                    for(const delay of [0,.19]){
                        const f=delay?158:211;
                        play(f,f*.49,.079,.41,delay,pan,this.alerts,.008,'triangle');
                        play(null,delay?610:940,.2,.33,delay,pan,this.alerts);
                    }
                    break;
                // A stone seam comes apart underfoot. The last dry crack
                // returns shortly before each strike that is still pending.
                case 'Fissure': {
                    const slip=740+Math.random()*120;
                    play(null,slip,.18,.39,0,pan,this.alerts,.025);
                    play(128,63,.092,.48,.025,pan,this.alerts,.016,'triangle');
                    play(null,1590,.105,.18,.09,pan,this.alerts);
                    play(null,slip*.44,.135,.27,.16,pan,this.alerts);
                    break;
                }
                case 'Volley':
                    play(null,3310,.105,.31,0,pan,this.alerts,.03);
                    play(null,1900,.135,.36,.052,pan,this.alerts,.085);
                    play(1000+Math.random()*200,340,.033,.29,.04,pan,this.alerts,.017);
                    break;
                case 'stoneTick':
                    play(null,1170+Math.random()*210,.11,.095,0,pan,this.alerts);
                    play(null,530,.13,.14,.033,pan,this.alerts);
                    break;
                case 'arrowTick':
                    play(null,3180+Math.random()*310,.082,.17,0,pan,this.alerts,.06);
                    play(null,1500,.12,.13,.046,pan,this.alerts,.02);
                    break;
                case 'emberTick':
                    // Two sparks spit from the coals. Keep them short and
                    // above the hunter's cord and the lookout's whistle.
                    // Leave the first 34 ms clear for the hook's snap.
                    play(null,3650+Math.random()*410,.171,.034,.034,pan,this.alerts,.002);
                    play(null,4760+Math.random()*620,.139,.058,.081,pan,this.alerts,.003);
                    break;
                case 'Embers':
                    for(const delay of [0,.12,.17,.41])play(null,1900+delay*3800,.14,.075,delay,pan,this.alerts,.003);
                    play(null,700,.13,.49,0,pan,this.alerts,.09);
                    break;
                case 'Kiln':
                    play(null,390,.27,.92,0,pan,this.alerts,.22);
                    play(null,2850,.084,.66,.06,pan,this.alerts,.11);
                    play(85,65,.076,.66,.04,pan,this.alerts,.08);
                    break;
                case 'cinder':
                    play(380,1120,0.063,0.85,0,pan,this.alerts,0.16,'triangle');
                    play(null,2150,0.11,0.72,0.12,pan,this.alerts,0.19); break;
                case 'land': play(null,350,0.17,0.22); play(103,44,0.067,0.2); break;
                case 'sentinel': play(124,520,0.105,0.65,0,pan,this.alerts,0.19,'triangle'); play(null,1500,0.08,0.3,0,pan,this.alerts); break;
                case 'guardian': play(146,140,0.11,1,0,pan,this.alerts); play(304,300,0.077,0.83,0,pan,this.alerts); play(450,446,0.05,0.58,0,pan,this.alerts); break;
            }
        }
        update(run, player, yaw) {
            if (!this.playing || !this.enabled) return;
            if (this.depth !== run.depth) this.start(run.depth);
            const now = this.ctx.currentTime, underground = this.depth > 0;
            if (now >= this.nextMix) {
                this.nextMix = now + 0.1;
                const wind = underground ? 0.026 : 0.072 + 0.026*Math.sin(now*0.49);
                // While the well is dry, only the street wind should be
                // audible. A found pump still needs to be commissioned.
                const works = run.heritage?.works;
                const flow = !works || works.includes(0) ? .062 : works.includes(1) ? .044 : 0;
                const water = underground || !flow ? 0 : flow * Math.max(0, 1 - Math.hypot(player.x - 18.56, player.z - 20.48) / 10);
                const rumble = underground ? 0.17 + 0.04*Math.sin(now*0.68) : 0;
                if (wind !== this.lastWind) this.wind.setTargetAtTime(wind, now, 0.55);
                if (water !== this.lastWater) this.water.setTargetAtTime(water, now, 0.25);
                if (rumble !== this.lastRumble) this.rumble.setTargetAtTime(rumble, now, 0.5);
                this.lastWind = wind; this.lastWater = water; this.lastRumble = rumble;
                const field = run.fire;
                const lane=field?.length && (field.kind==='Fissure'||field.kind==='Volley');
                const coals=field?.kind==='Embers' && field.initial===false;
                if (field && !coals && field !== this.groundWarning && (lane ? field.initial :
                    field.hint || field.kind==='Refrain' || field.kind==='Undertow' || field.kind==='Pyre' || field.kind==='Embers')) {
                    const dx=field.fromX-player.x,dz=field.fromZ-player.z;
                    const distance=Math.hypot(dx,dz);
                    if(distance<27){
                        const before=this.active.size;
                        this.cue(field.kind,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,distance));
                        if(this.active.size>before)this.groundWarning=field;
                    }
                }
                // Read live combat time. Dispelling a field, pausing, or
                // leaving it never leaves an alarm scheduled in Web Audio.
                if((lane||coals) && !field.initial && field.pulses>0 && field.next>run.time &&
                    field.next-run.time<=.56 && (this.groundWarning!==field||this.pulseDue!==field.next)) {
                    const x=player.x-field.x,z=player.z-field.z;
                    const along=lane?Math.max(-field.length,Math.min(field.length,x*field.dx+z*field.dz)):0;
                    const dx=lane?along*field.dx-x:-x,dz=lane?along*field.dz-z:-z,distance=Math.hypot(dx,dz);
                    if(distance<=field.radius+2.4 && run.clearLine(field,player)) {
                        const before=this.active.size;
                        this.cue(coals?'emberTick':field.kind==='Fissure'?'stoneTick':'arrowTick',
                            (dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,distance));
                        if(this.active.size>before){this.groundWarning=field;this.pulseDue=field.next}
                    }
                }
                for (const enemy of run.enemies) {
                    if (!(enemy.echoClock > 0 || enemy.markClock > 0 || enemy.bellClock > 0 || (enemy.chargePhase === 'windup' && enemy.model !== 35))) { this.warning.delete(enemy); continue; }
                    if (this.warning.has(enemy)) continue;
                    const dx = enemy.x-player.x, dz = enemy.z-player.z;
                    const before = this.active.size;
                    this.cue(enemy.markClock > 0 ? 'cinder' : enemy.tier, (dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,Math.hypot(dx,dz)));
                    if (this.active.size > before) this.warning.add(enemy);
                }
            }
            if (now >= this.nextDetail) {
                const pan = Math.random()*1.6-0.8;
                if (underground) {
                    const kind = run.maze?.roomGrid?.[Math.round(player.z/3.2)]?.[Math.round(player.x/3.2)]?.kind;
                    if (kind === 'foundry' || kind === 'mine') {
                        const f = 260 + Math.random()*260;
                        this.sound(null,640,0.08,0.35,0,pan,this.ambient);
                        this.sound(f,f*0.99,0.029,1.75,0.01,pan,this.ambient);
                        this.sound(f*2.71,f*2.69,0.013,1.2,0.02,pan,this.ambient);
                    } else if (kind === 'chapel') {
                        const f = pitch([50,57,62][Math.floor(Math.random()*3)]);
                        for (const ratio of [1,2.01,3.04]) this.sound(f*ratio,f*ratio,0.022/ratio,3,0,pan,this.ambient,0.12);
                    } else {
                        const f = 560 + Math.random()*340;
                        this.sound(f,f*1.65,0.033,0.135,0,pan,this.ambient);
                        this.sound(f*1.5,f*1.48,0.015,0.48,0.06,pan,this.ambient);
                    }
                } else {
                    const f = 1900 + Math.random()*450;
                    this.sound(f,f*1.38,0.019,0.19,0,pan,this.ambient,0.055);
                    this.sound(f*1.25,f*0.96,0.014,0.23,0.21,pan,this.ambient,0.035);
                }
                this.nextDetail = now + 3 + Math.random()*6;
            }
            if (now + 0.12 < this.next) return;
            const bar = Math.floor(this.beat / 8) % 4, step = this.beat % 8;
            const notes = (underground ? depths : village)[bar];
            const delay = Math.max(0,this.next-now);
            if (!step) {
                const root = pitch(notes[0] + this.transpose);
                for (const ratio of [1,1.501]) this.sound(root*ratio,root*ratio*0.998,0.046,4.9,delay,0,this.music,0.74);
            }
            const note = this.beat >= 32 && step && Math.random() < 0.23 ? null : notes[step];
            if (note && (this.beat % 64 < 32 || step % 3 === 0)) {
                const f = pitch(note + this.transpose + (this.beat % 128 >= 64 && step > 3 ? -12 : 0));
                const pan = step%2 ? 0.27 : -0.27;
                const breath = underground ? run.depth%5===4 || run.depth%5===2 : this.beat%96>=64;
                if (breath) {
                    // Close beating harmonics swell together in the flooded halls.
                    this.sound(f*0.989,f,0.032,2.65,delay,pan,this.music,0.33);
                    this.sound(f*1.013,f*1.004,0.025,2.41,delay+0.04,-pan,this.music,0.44);
                    this.sound(f*3.002,f*3,0.006,1.63,delay,0,this.music,0.28);
                } else {
                    const accent = step===0 ? 1 : 0.64 + Math.random()*0.32;
                    this.sound(f*1.003,f,0.047*accent,1.7,delay,pan,this.music,underground?0.15:0.014,'triangle');
                    this.sound(f*2.005,f*2,0.015*accent,0.55,delay,0,this.music);
                    if (step && this.beat%32<16) this.sound(f*3.016,f*3,0.007,0.24,delay,-pan,this.music);
                }
            }
            this.next = Math.max(this.next,now-0.03) + this.speed;
            this.beat++;
        }
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = Soundscape;
    else root.Soundscape = Soundscape;
})(typeof globalThis !== 'undefined' ? globalThis : this);
