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
    class Soundscape {
        constructor(ctx) {
            this.ctx = ctx;
            const bus = (target, level) => {
                const node = ctx.createGain();
                node.gain.value = level; node.connect(target); return node;
            };
            this.master = bus(ctx.destination, 0.82);
            this.effects = bus(this.master, 0.85);
            this.alerts = bus(this.effects, 1);
            this.bed = bus(this.master, 0);
            this.music = bus(this.bed, 0.55);
            this.ambient = bus(this.bed, 0.7);
            this.echo = ctx.createDelay(1);
            this.echo.delayTime.value = 0.31;
            const bounce = bus(this.echo, 0.21);
            this.echo.connect(bounce);
            this.wet = bus(this.master, 0);
            this.echo.connect(this.wet);
            this.effects.connect(this.echo);
            this.bed.connect(this.echo);
            // Allow one shared delay line and a bounded set of transient voices.
            this.active = new Set();
            this.voices = new WeakMap();
            this.warning = new WeakSet();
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
            for (const [bus, value] of [[this.master, enabled ? 0.82 : 0], [this.music,music], [this.ambient,ambient], [this.effects,effects]]) {
                bus.gain.setTargetAtTime(value, now, 0.02);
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
            this.bed.gain.cancelScheduledValues(this.ctx.currentTime);
            this.playing = false;
            this.bed.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
            this.wet.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
            this.releaseVoices(false);
        }
        start(depth) {
            this.bed.gain.cancelScheduledValues(this.ctx.currentTime);
            if (depth !== this.depth || !this.playing) {
                this.releaseVoices(true);
                // Pausing cuts a warning short, but its attack clock is frozen.
                // Reannounce any live windup once when the player returns.
                this.warning = new WeakSet();
                this.groundWarning = null;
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
            this.active.add(src);
            this.voices.set(src, { bus, volume: gain.gain, end: at + duration + 0.01 });
            src.onended = () => { this.active.delete(src); nodes.forEach(node => node.disconnect()); };
            if (hz) src.start(at); else src.start(at, Math.random() * 2);
            src.stop(at + duration + 0.01);
        }
        footstep(surface, pan) {
            if (!this.enabled) return;
            // Heel, sole and occasional grit have separate timing and resonance.
            const wood = ['wood','barracks','mine'].includes(surface), wet = surface === 'cistern';
            const soft = surface === 'lane', metal = surface === 'foundry';
            const pitch = (wood ? 164 : soft ? 88 : 118)*(0.8+Math.random()*0.36);
            const level = (soft ? 0.62 : 0.88)*(0.7+Math.random()*0.42);
            const texture = (wet ? 2200 : wood ? 510 : metal ? 1560 : soft ? 1340 : 840)*(0.68+Math.random()*0.64);
            this.sound(pitch,pitch*0.43,0.028*level,wood ? 0.19 : 0.095,0,pan);
            this.sound(null,texture,0.069*level,0.09+Math.random()*0.095,0.012,pan);
            if (wet || Math.random()<0.52) this.sound(null,texture*1.6,0.033*level,0.16,0.045+Math.random()*0.08,pan);
            if (metal || wood) this.sound(pitch*3,pitch*2.97,0.009,0.26,0.024,pan);
        }
        cue(kind, pan=0) {
            const play = (...args) => this.sound(...args);
            const chord = (notes, spacing, amp) => notes.forEach((n,i) => {
                const f = pitch(n);
                play(f,f,amp,0.84,i*spacing,pan);
                play(f*2.01,f*2,amp*0.25,0.27,i*spacing,pan);
            });
            switch (kind) {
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
                const water = underground ? 0 : 0.062 * Math.max(0, 1 - Math.hypot(player.x - 18.56, player.z - 20.48) / 10);
                const rumble = underground ? 0.17 + 0.04*Math.sin(now*0.68) : 0;
                if (wind !== this.lastWind) this.wind.setTargetAtTime(wind, now, 0.55);
                if (water !== this.lastWater) this.water.setTargetAtTime(water, now, 0.25);
                if (rumble !== this.lastRumble) this.rumble.setTargetAtTime(rumble, now, 0.5);
                this.lastWind = wind; this.lastWater = water; this.lastRumble = rumble;
                const field = run.fire;
                if (field && field !== this.groundWarning && (field.hint || field.kind==='Undertow' || field.kind==='Pyre' || field.kind==='Embers')) {
                    const dx=field.fromX-player.x,dz=field.fromZ-player.z;
                    const distance=Math.hypot(dx,dz);
                    if(distance<27){
                        const before=this.active.size;
                        this.cue(field.kind,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,distance));
                        if(this.active.size>before)this.groundWarning=field;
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
