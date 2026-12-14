/* Quiet, spatial movement sounds made from varied filtered noise. */
(function (root) {
    'use strict';
    const VOICES = {
        wanderer: { pitch: 1, range: 18, stride: 0.85, volume: 0.15 },
        hunter: { pitch: 1.2, range: 18, stride: 1, volume: 0.13 },
        sentinel: { pitch: 0.75, range: 22, stride: 1.15, volume: 0.2 },
        guardian: { pitch: 0.6, range: 26, stride: 1.4, volume: 0.24 }
    };
    class EnemyAudio {
        constructor(context, output = context.destination) {
            this.output = output;
            this.context = context; this.voices = new Set(); this.steps = new Map(); this.tick = 0; this.gap = 0;
            // Different heel impacts and trailing scrapes avoid an obvious repeating sample.
            this.samples = {};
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
            this.steps.clear(); this.gap = 0; this.frogs?.stop();
        }
        update(dt, run, player, yaw) {
            this.gap = Math.max(0, this.gap - dt);
            const tick = ++this.tick;
            let nearest = null, nearestDistance = Infinity;
            for (const enemy of run.enemies) {
                if (!(enemy.health > 0)) continue;
                const spec = VOICES[enemy.tier], distance = Math.hypot(enemy.x - player.x, enemy.z - player.z);
                let step = this.steps.get(enemy.id);
                if (!step) { step = { x: enemy.x, z: enemy.z, walked: Math.random() * spec.stride * 0.5 }; this.steps.set(enemy.id, step); }
                step.tick = tick;
                if (enemy.model === 6 && root.FrogAudio) {
                    // Sample only the start of a new tell. Never synthesize footfalls
                    // for frogs that move because their lily pad was pushed.
                    if (enemy.tell && enemy.tell !== step.tell && distance < spec.range) {
                        this.frogs ??= root.FrogAudio.create(this.context, this.output);
                        const word = enemy.tell.word;
                        const cue = word === 'choir' ? 'choir' : word === 'tongue' ? 'tongue' :
                            ['ripple','outer','left','right'].includes(word) ? 'splash' : 'croak';
                        const pan = ((enemy.x-player.x)*Math.cos(yaw)-(enemy.z-player.z)*Math.sin(yaw))/Math.max(1,distance);
                        const gain = (1-distance/spec.range)*(run.clearLine(player,enemy) ? .65 : .25);
                        this.frogs.play(cue, enemy.rank, gain, pan);
                    }
                    step.tell = enemy.tell;
                    continue;
                }
                const moved = Math.hypot(enemy.x - step.x, enemy.z - step.z);
                step.x = enemy.x; step.z = enemy.z;
                if (distance >= spec.range || moved > 2) { step.walked = 0; continue; }
                if (enemy.stagger > 0 || moved < 0.001) continue;
                step.walked += moved;
                if (step.walked >= spec.stride && distance < nearestDistance) {
                    nearest = enemy;
                    nearestDistance = distance;
                }
            }
            for (const id of this.steps.keys()) if (this.steps.get(id).tick !== tick) this.steps.delete(id);
            for (const voice of this.voices) {
                if (!this.steps.has(voice.enemy.id)) voice.stop();
                else voice.position(player, yaw, run);
            }
            if (this.gap > 0 || this.voices.size >= 3 || !nearest) return;
            this.call(nearest, player, yaw, run);
            this.steps.get(nearest.id).walked = Math.random() * VOICES[nearest.tier].stride * 0.2;
            this.gap = 0.18;
        }
        call(enemy, player, yaw, run) {
            const context = this.context, spec = VOICES[enemy.tier], filter = context.createBiquadFilter(), gain = context.createGain();
            const panner = context.createStereoPanner ? context.createStereoPanner() : context.createGain();
            const source = context.createBufferSource();
            const pool = this.samples[enemy.tier];
            source.buffer = pool[Math.floor(Math.random() * pool.length)];
            source.playbackRate.value = spec.pitch * (0.88 + Math.random() * 0.24);
            const variation = 0.8 + Math.random() * 0.2;
            filter.type = 'lowpass'; filter.Q.value = 0.5;
            source.connect(filter); filter.connect(gain); gain.connect(panner); panner.connect(this.output);
            let stopped = false, lastVolume, lastClear, lastPan;
            const voice = {
                enemy,
                position: (listener, heading, dungeon) => {
                    const dx = enemy.x - listener.x, dz = enemy.z - listener.z, distance = Math.hypot(dx, dz);
                    const clear = dungeon.clearLine(listener, enemy), attenuation = Math.max(0, 1 - distance / spec.range);
                    const volume = spec.volume * variation * attenuation * (clear ? 1 : 0.5);
                    if (volume !== lastVolume) gain.gain.setTargetAtTime(volume, context.currentTime, 0.025);
                    if (clear !== lastClear) filter.frequency.setTargetAtTime(clear ? 1600 : 450, context.currentTime, 0.025);
                    lastVolume = volume; lastClear = clear;
                    if (panner.pan) {
                        const pan = Math.max(-1, Math.min(1, (dx * Math.cos(heading) - dz * Math.sin(heading)) / Math.max(1, distance)));
                        if (pan !== lastPan) panner.pan.setTargetAtTime(pan, context.currentTime, 0.025);
                        lastPan = pan;
                    }
                },
                stop: () => {
                    if (stopped) return; stopped = true;
                    try { source.stop(); } catch (_) {}
                    source.disconnect(); filter.disconnect(); gain.disconnect(); panner.disconnect(); this.voices.delete(voice);
                }
            };
            gain.gain.value = 0; voice.position(player, yaw, run); this.voices.add(voice);
            source.onended = voice.stop; source.start();
        }
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = { EnemyAudio, VOICES };
    else root.EnemyAudio = EnemyAudio;
})(typeof globalThis !== 'undefined' ? globalThis : this);
