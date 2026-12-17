// The piano roll, playback and sheet-music highlight behind piece.html.
// The page turns its data into one `piece` and calls startPlayer(piece):
//
//   title        named in the sheet music's label
//   voices       [[{t, length, pitches, level}]]: beats, ascending; level (0–1) is optional
//   groups       for each voice, the index of the toggle and colour it belongs to
//   names        one per toggle;  colors: one per toggle
//   instruments  one per voice: piano, organ, violin, viola, cello, harpsichord, flute, soloViolin, contrabass
//   tempoMap     [{beat, seconds, secondsPerBeat}], ascending
//   totalBeats   where the piece ends
//   bars         beat at which each measure heard begins (may be empty: then the clock is shown)
//   label        index of a measure heard → 'm. 12' or 'Pickup';  lastLabel: what follows the slash
//   sheet        null, or {width, left, viewWidth, bars: [{file, imageHeight, y, h, x, width}],
//                printed: index of a measure heard → index in bars}
//   span         beats the roll shows on a wide screen;  dotScale, dotMax: size of its dots
//   gain         master volume;  seating: optional {instrument: stereo position}
//   legato       optional (voice, note) → whether the note is bowed on from the one before
//   bpm          for the length of that bowing
//   onPlay       optional, called as playback starts
//
// It returns {change, stop, seekTo, isRunning} for a page's own controls.
function startPlayer(piece) {
const {voices, groups, names, colors, instruments, tempoMap, totalBeats, bars, sheet} = piece;
const lightColors = piece.lightColors ?? colors;
const measures = bars.length;
const enabled = names.map(() => true);
let lowest = Infinity, highest = -Infinity;
for (const part of voices) {
    for (const n of part) {
        for (const p of n.pitches) {
            if (p < lowest) lowest = p;
            if (p > highest) highest = p;
        }
    }
}
if (!Number.isFinite(lowest)) { lowest = 60; highest = 72; }
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),play=document.querySelector('#play'),seek=document.querySelector('#seek'),speed=document.querySelector('#speed'),bar=document.querySelector('#bar'),liveBpmEl=document.querySelector('#live-bpm');
const harmonyStrip=document.querySelector('#harmony-strip'),harmonyTrack=document.querySelector('#harmony-track'),harmonyCanvas=document.querySelector('#harmony-ribbon'),harmonyNowEl=document.querySelector('#harmony-now'),harmonyMetaEl=document.querySelector('#harmony-meta');
let lastLiveBpm = null;
seek.max = totalBeats;

function scoreSeconds(beat) {
    const segment = tempoMap.findLast(entry => entry.beat <= beat) ?? tempoMap[0];
    return segment.seconds + (beat - segment.beat) * segment.secondsPerBeat;
}
function scoreBeat(seconds) {
    const segment = tempoMap.findLast(entry => entry.seconds <= seconds) ?? tempoMap[0];
    return segment.beat + (seconds - segment.seconds) / segment.secondsPerBeat;
}

// Optional real-recording beat synchronization (piece.syncedAudio = {url, performer, license, sourceUrl, points: [[beat, sec], ...]}).
const syncedAudio = piece.syncedAudio?.url && piece.syncedAudio.points?.length >= 2 ? piece.syncedAudio : null;
let audioMode = syncedAudio ? 'recording' : 'synth';
let syncAudio = null, syncAudioPromise = null;
const origLiveBpmHidden = liveBpmEl ? liveBpmEl.hidden : true;

function syncSecAt(beat) {
    const pts = syncedAudio.points;
    if (beat <= pts[0][0]) return pts[0][1];
    const last = pts.length - 1;
    if (beat >= pts[last][0]) return pts[last][1];
    let lo = 0, hi = last;
    while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (pts[mid][0] <= beat) lo = mid; else hi = mid;
    }
    const [b0, s0] = pts[lo], [b1, s1] = pts[hi];
    const frac = b1 > b0 ? (beat - b0) / (b1 - b0) : 0;
    return s0 + frac * (s1 - s0);
}
function syncBeatAt(sec) {
    const pts = syncedAudio.points;
    if (sec <= pts[0][1]) return pts[0][0];
    const last = pts.length - 1;
    if (sec >= pts[last][1]) return totalBeats;
    let lo = 0, hi = last;
    while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (pts[mid][1] <= sec) lo = mid; else hi = mid;
    }
    const [b0, s0] = pts[lo], [b1, s1] = pts[hi];
    const frac = s1 > s0 ? (sec - s0) / (s1 - s0) : 0;
    return Math.min(totalBeats, b0 + frac * (b1 - b0));
}
function syncLocalBpmAt(beat) {
    const b0 = Math.max(0, beat - 2), b1 = Math.min(totalBeats, beat + 2);
    const dt = syncSecAt(b1) - syncSecAt(b0);
    return dt > 0.05 ? (60 * (b1 - b0)) / dt : (piece.bpm || 60);
}
function createSyncAudioEl(url) {
    const el = new Audio();
    el.preload = 'auto';
    el.preservesPitch = true;
    el.webkitPreservesPitch = true;
    el.mozPreservesPitch = true;
    el.addEventListener('ended', () => {
        if (running && audioMode === 'recording') {
            offset = totalBeats;
            stop();
        }
    });
    el.src = url;
    return el;
}
function loadSyncAttempt(url, timeoutMs) {
    return new Promise((resolve, reject) => {
        const el = createSyncAudioEl(url);
        let settled = false;
        const finish = (ok, err) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            el.removeEventListener('canplay', onReady);
            el.removeEventListener('canplaythrough', onReady);
            el.removeEventListener('error', onErr);
            if (ok) resolve(el);
            else {
                try { el.pause(); el.removeAttribute('src'); el.load(); } catch {}
                reject(err);
            }
        };
        const onReady = () => finish(true);
        const onErr = () => finish(false, new Error('Synced recording could not be loaded'));
        const timer = setTimeout(() => finish(false, new Error('Synced recording timed out')), timeoutMs);
        el.addEventListener('canplay', onReady);
        el.addEventListener('canplaythrough', onReady);
        el.addEventListener('error', onErr);
        if (el.readyState >= 3) finish(true);
    });
}
function prepareSyncedAudio() {
    if (!syncedAudio) return Promise.reject(new Error('No synced recording'));
    if (syncAudio && syncAudio.readyState >= 3) return Promise.resolve();
    if (syncAudioPromise) return syncAudioPromise;
    syncAudioPromise = (async () => {
        if (syncAudio) {
            try { syncAudio.pause(); syncAudio.removeAttribute('src'); syncAudio.load(); } catch {}
            syncAudio = null;
        }
        try {
            syncAudio = await loadSyncAttempt(syncedAudio.url, 4000);
        } catch {
            // Retry once on a fresh connection if an HTTP/1.1 range socket stalled
            const retryUrl = syncedAudio.url + (syncedAudio.url.includes('?') ? '&' : '?') + 'r=1';
            syncAudio = await loadSyncAttempt(retryUrl, 6000);
        }
    })().finally(() => { syncAudioPromise = null; });
    return syncAudioPromise;
}
// Warm the synced recording only when this tab is visible (instant Play, zero background-tab contention)
if (syncedAudio) {
    let warmed = false;
    const warmIfVisible = () => {
        if (warmed || document.hidden || audioMode !== 'recording') return;
        warmed = true;
        document.removeEventListener('visibilitychange', warmIfVisible);
        prepareSyncedAudio().catch(() => {});
    };
    if (!document.hidden) setTimeout(warmIfVisible, 0);
    else document.addEventListener('visibilitychange', warmIfVisible);
}

const SUSTAINED = new Set(['violin', 'viola', 'cello', 'soloViolin', 'contrabass', 'flute', 'organ']);
const BOWED = new Set(['violin', 'viola', 'cello', 'soloViolin', 'contrabass']);
// Ensemble string FLACs have a 350-450ms -24dB fade-in before reaching steady tone at loopStart.
const SLOW_ONSET_STRINGS = new Set(['violin', 'viola', 'cello']);
function measureSustainRMS(buffer, loopStart, loopEnd) {
    const ch = buffer.getChannelData(0);
    const sr = buffer.sampleRate;
    const i0 = Math.max(0, Math.min(ch.length - 1, Math.round((loopStart || 0) * sr)));
    const i1 = Math.max(i0 + 1, Math.min(ch.length, Math.round((loopEnd > loopStart ? loopEnd : buffer.duration) * sr)));
    let sum = 0;
    const stride = 4;
    let count = 0;
    for (let i = i0; i < i1; i += stride) { sum += ch[i] * ch[i]; count++; }
    return count ? Math.sqrt(sum / count) : 0.075;
}
let audio, master, clock, bowedBus, roomSend, dryVoiceOut, bowedVoiceOut;
function buildChamberImpulse(context, duration = 1.65, decay = 2.45) {
    const sr = context.sampleRate;
    const length = Math.round(sr * duration);
    const impulse = context.createBuffer(2, length, sr);
    let seed = 1337;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed / 1073741823.5) - 1; };
    const earlyMs = [[14, 26, 41], [19, 33, 49]];
    for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < length; i++) {
            const t = i / length;
            // Gentle pre-delay fade-in over first 18ms, then warm low-passed decay.
            const env = Math.min(1, i / (sr * 0.018)) * Math.pow(1 - t, decay);
            lp = lp * 0.66 + rand() * 0.34;
            data[i] = lp * env;
        }
        // Subtle stereo-decorrelated early hall reflections to bridge brief rests naturally.
        for (let k = 0; k < earlyMs[ch].length; k++) {
            const idx = Math.round(sr * earlyMs[ch][k] / 1000);
            const amp = 0.32 * Math.pow(0.72, k) * (k % 2 ? -1 : 1);
            if (idx < length) data[idx] += amp;
        }
    }
    return impulse;
}
function computeVoicePans() {
    const n = voices.length;
    const pans = new Array(n).fill(0);
    if (piece.seating) {
        // Group sibling voices that share the same instrument so Violin I & II sit apart on stage.
        const byInst = new Map();
        for (let v = 0; v < n; v++) {
            const inst = instruments[v];
            if (!byInst.has(inst)) byInst.set(inst, []);
            byInst.get(inst).push(v);
        }
        for (const [inst, list] of byInst) {
            const base = piece.seating[inst] ?? 0;
            if (list.length === 1) {
                pans[list[0]] = base;
            } else {
                const spread = Math.min(0.24, 0.36 / list.length);
                list.forEach((v, idx) => {
                    const off = (idx - (list.length - 1) / 2) * spread;
                    pans[v] = Math.max(-0.72, Math.min(0.72, base + off));
                });
            }
        }
    } else if (n >= 2 && instruments.some(inst => BOWED.has(inst))) {
        // Default gentle chamber stereo spread for multi-voice bowed ensembles without explicit seating.
        for (let v = 0; v < n; v++) {
            pans[v] = -0.40 + (0.80 * v) / (n - 1);
        }
    }
    return pans;
}
function connectOutputs(context) {
    // True safety limiter (default Web Audio -24dB / 12:1 crushes and pumps sustained string chords).
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 10;
    limiter.ratio.value = 4;
    limiter.attack.value = 0.015;
    limiter.release.value = 0.22;
    limiter.connect(context.destination);
    master = context.createGain();
    master.gain.value = piece.gain;
    master.connect(limiter);
    // Warm chamber room tail for sustained ensemble samples (piano/harpsichord stay dry).
    const convolver = context.createConvolver();
    convolver.buffer = buildChamberImpulse(context);
    roomSend = context.createGain();
    roomSend.gain.value = 0.25;
    roomSend.connect(convolver);
    convolver.connect(master);
    // Dedicated warm EQ bus for bowed strings: gentle body warmth + silky roll-off on >3.1kHz bow fizz.
    bowedBus = context.createGain();
    const bodyWarmth = context.createBiquadFilter();
    bodyWarmth.type = 'peaking';
    bodyWarmth.frequency.value = 230;
    bodyWarmth.Q.value = 0.85;
    bodyWarmth.gain.value = 1.4;
    const bowSilk = context.createBiquadFilter();
    bowSilk.type = 'highshelf';
    bowSilk.frequency.value = 3100;
    bowSilk.gain.value = -3.4;
    bowedBus.connect(bodyWarmth);
    bodyWarmth.connect(bowSilk);
    bowSilk.connect(master);
    bowSilk.connect(roomSend);
    // Per-voice stereo panners (separate dry & bowed chains to support live instrument swapping).
    const pans = computeVoicePans();
    dryVoiceOut = [];
    bowedVoiceOut = [];
    for (let v = 0; v < voices.length; v++) {
        const dryPan = context.createStereoPanner();
        dryPan.pan.value = pans[v];
        dryPan.connect(master);
        dryVoiceOut.push(dryPan);
        const bowPan = context.createStereoPanner();
        bowPan.pan.value = pans[v];
        bowPan.connect(bowedBus);
        bowedVoiceOut.push(bowPan);
    }
}
// Resolve the sample once per instrument and pitch, before the playback clock starts.
const samples = new Map();
const sampleLibraries = {
    piano: {file: 'piano', read: () => ({piano: PIANO_SAMPLES})},
    ensemble: {file: 'ensemble-samples', read: () => ENSEMBLE_SAMPLES},
    concerto: {file: 'concerto-samples', read: () => CONCERTO_SAMPLES}
};
const libraryFor = {
    piano: 'piano', organ: 'ensemble', violin: 'ensemble', viola: 'ensemble', cello: 'ensemble',
    harpsichord: 'concerto', flute: 'concerto', soloViolin: 'concerto', contrabass: 'concerto'
};
const banks = {};
async function loadBank(name) {
    if (banks[name]) return;
    const library = sampleLibraries[name];
    const script = document.createElement('script');
    script.src = 'bach-data/' + library.file + '.js';
    await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = () => { script.remove(); reject(new Error('Sample bank unavailable')); };
        document.head.append(script);
    });
    banks[name] = library.read();
}
let running = false, offset = 0, start = 0;
let startSeconds = 0, playbackSpeed = 1;
let nextNote = [], raf = null, playRequest = 0;
const playing = new Set();

// Practice loop [loopA, loopB] in beats (null when unset).
let loopA = null, loopB = null, loopActive = false;
// Live piano-roll drag-scrub state (grab the roll and pull left/right past the playhead,
// with Pointer Lock so mouse scrubbing works indefinitely without hitting screen edges).
let scrubbing = false, scrubWasRunning = false, scrubPointerType = 'mouse';
let scrubMoved = false, scrubStartX = 0, scrubPrevX = 0, scrubBeat = 0, scrubClickBeat = 0;
let scrubWasLocked = false;
let shiftLoopDrag = false, shiftAnchorBeat = 0;
let viewLeft = 0, viewSpan = 16, viewW = 800;
const ZOOM_MIN = 0.01, ZOOM_MAX = 4.0;
let zoom = 1;
let hoverActive = false, hoverX = 0, hoverY = 0;
const touchPointers = new Map();
let pinchStartDist = 0, pinchStartZoom = 1, pinching = false;
const originalInstruments = [...instruments];
const INSTRUMENT_LABELS = [
    ['piano', 'Piano'],
    ['harpsichord', 'Harpsichord'],
    ['organ', 'Organ'],
    ['soloViolin', 'Solo violin'],
    ['violin', 'Violin'],
    ['viola', 'Viola'],
    ['cello', 'Cello'],
    ['flute', 'Flute'],
    ['contrabass', 'Contrabass'],
];
const decodedSamples = new Map();
const preparedPairs = new Set();
let prepPromise = null;

async function prepareInstrument() {
    if (!audio) {
        audio = new AudioContext();
        connectOutputs(audio);
    }
    await audio.resume();
    const missingVoices = [];
    for (let v = 0; v < voices.length; v++) {
        const pair = v + ':' + instruments[v];
        if (!preparedPairs.has(pair)) missingVoices.push(v);
    }
    if (!missingVoices.length) return;
    if (prepPromise) {
        await prepPromise;
        return prepareInstrument();
    }
    prepPromise = (async () => {
        const neededBanks = new Set(missingVoices.map(v => libraryFor[instruments[v]]));
        await Promise.all([...neededBanks].map(loadBank));
        const pendingDecode = [];
        const notes = new Map();
        for (const voice of missingVoices) {
            const instrument = instruments[voice];
            const bank = banks[libraryFor[instrument]][instrument];
            const roots = Object.keys(bank).map(Number);
            for (const pitch of new Set(voices[voice].flatMap(n => n.pitches))) {
                const keyFull = instrument + pitch;
                if (samples.has(keyFull)) continue;
                const root = roots.reduce((best, r) => Math.abs(pitch - r) < Math.abs(pitch - best) ? r : best);
                const key = instrument + root;
                const sample = bank[root];
                if (!decodedSamples.has(key)) {
                    const bytes = Uint8Array.from(atob(sample.data || sample), char => char.charCodeAt(0));
                    const p = audio.decodeAudioData(bytes.buffer);
                    decodedSamples.set(key, p);
                    pendingDecode.push(p);
                }
                notes.set(keyFull, {key, instrument, root, loopStart: sample.loopStart, loopEnd: sample.loopEnd});
            }
        }
        await Promise.all(pendingDecode);
        for (const [keyFull, note] of notes) {
            const buffer = await decodedSamples.get(note.key);
            let normGain = 1;
            if (BOWED.has(note.instrument) && note.loopEnd > note.loopStart) {
                const rms = measureSustainRMS(buffer, note.loopStart, note.loopEnd);
                if (rms > 0.005) normGain = Math.max(0.55, Math.min(1.65, 0.075 / rms));
            }
            samples.set(keyFull, {...note, buffer, normGain});
        }
        for (const voice of missingVoices) preparedPairs.add(voice + ':' + instruments[voice]);
    })().finally(() => { prepPromise = null; });
    return prepPromise;
}

// Join adjacent notes of a bowed phrase (legato pitch change OR gentle bow-change on repeated pitch).
// Automatically active on touching bowed notes (including double-stops) even when a score omits `legato: true`.
function bowTransition(left, right, voice) {
    if (!left || !right) return null;
    const isBowed = BOWED.has(instruments[voice]);
    const allowLegato = piece.legato ? !!piece.legato(voice, right) : isBowed;
    if (!allowLegato) return null;
    const beatsPerSecond = piece.bpm / 60 * playbackSpeed;
    // Tempo-aware ~24ms tolerance so millisecond timestamps join cleanly at both Adagio and Presto.
    const tolBeats = Math.max(.018, .024 * beatsPerSecond);
    if (Math.abs(right.t - left.t - left.length) > tolBeats) return null;
    const samePitch = left.pitches.some(p => right.pitches.includes(p));
    const maxSec = samePitch ? .040 : .060;
    const dur = Math.min(maxSec, left.length / beatsPerSecond / 3, right.length / beatsPerSecond / 3);
    return { dur, samePitch };
}

function sound(pitch, when, duration, age, instrument, level, fadeIn, fadeOut, voice = 0, noteIndex = 0, nextGapSec = Infinity) {
    const sample = samples.get(instrument + pitch);
    if (!sample) return;
    const source = audio.createBufferSource();
    source.buffer = sample.buffer;
    const isBowed = BOWED.has(instrument);
    const isSustained = SUSTAINED.has(instrument);
    const effLevel = level * (sample.normGain ?? 1);
    // Tiny natural ensemble detune (±2.5¢) prevents metallic phase-cancellation on same-instrument unisons.
    const cents = isBowed ? (((voice % 5) - 2) * 1.35) : 0;
    const semitoneShift = pitch - sample.root;
    const transpose = 2 ** ((semitoneShift + cents / 100) / 12);
    source.playbackRate.value = transpose;
    // Enter ensemble strings at steady sustain (skipping the 400ms -24dB pre-bow silence) and shape with envelope.
    const loopLen = sample.loopEnd > sample.loopStart ? sample.loopEnd - sample.loopStart : 0;
    const skipPreSilence = SLOW_ONSET_STRINGS.has(instrument) && loopLen > 0;
    const useSustainStart = !!(fadeIn || skipPreSilence);
    // Alternate phase across voice AND noteIndex so overlapping same-pitch re-bows never phase-cancel.
    const voicePhase = (isBowed && useSustainStart && loopLen > 0.4)
        ? (((voice * 0.19) + ((noteIndex & 1) * 0.37)) % (loopLen * 0.65))
        : 0;
    let skip = age * transpose + (useSustainStart ? sample.loopStart + voicePhase : 0);
    if (loopLen > 0) {
        source.loop = true;
        source.loopStart = sample.loopStart;
        source.loopEnd = sample.loopEnd;
        if (skip >= source.loopEnd) {
            skip = source.loopStart + (skip - source.loopStart) % loopLen;
        }
    } else if (skip >= source.buffer.duration) return;
    const envelope = audio.createGain();
    const end = when + duration;
    let defaultRelease = instrument === 'harpsichord' ? .075 : instrument === 'piano' ? .22 : isBowed ? .18 : .15;
    // Prevent detached bowed notes from bleeding 180ms over the start of the next note on the same string.
    if (isBowed && !fadeOut && Number.isFinite(nextGapSec) && nextGapSec >= -0.01 && nextGapSec < 0.15) {
        defaultRelease = Math.max(.036, Math.min(defaultRelease, nextGapSec + .034));
    }
    const fadeOutDur = fadeOut ? fadeOut.dur : 0;
    const fadeInDur = fadeIn ? fadeIn.dur : 0;
    const releaseSeconds = fadeOutDur || defaultRelease;
    const defaultAttack = isBowed ? .026 : instrument === 'flute' ? .022 : instrument === 'organ' ? .016 : .004;
    const attack = Math.min(duration * 0.45, fadeInDur && age < .001 ? fadeInDur : defaultAttack);
    // Repeated pitch gets a gentle -3dB bow-change inflection (mid=0.52) instead of a -16dB drop-out.
    const inMid = fadeIn?.samePitch ? 0.52 : Math.SQRT1_2;
    const outMid = fadeOut?.samePitch ? 0.52 : Math.SQRT1_2;
    envelope.gain.setValueAtTime(0, when);
    if (fadeInDur && age < .001) {
        envelope.gain.linearRampToValueAtTime(effLevel * inMid, when + attack / 2);
        envelope.gain.linearRampToValueAtTime(effLevel, when + attack);
    } else if (isBowed && age < .001) {
        // Convex bow-catch curve: responsive onset without click or sluggish fade-in.
        envelope.gain.linearRampToValueAtTime(effLevel * 0.72, when + attack * 0.45);
        envelope.gain.linearRampToValueAtTime(effLevel, when + attack);
    } else {
        envelope.gain.linearRampToValueAtTime(effLevel, when + attack);
    }
    // Organic bow sustain contour (gentle bloom + phrase-end taper) instead of an organ-like flat plateau.
    let endLevel = effLevel;
    if (isBowed && duration >= 0.32 && age < .001) {
        const bloomAt = when + Math.max(attack + 0.04, Math.min(attack + 0.45, duration * 0.36));
        endLevel = effLevel * (fadeOutDur ? 0.95 : 0.84);
        if (bloomAt < end - 0.03) {
            envelope.gain.linearRampToValueAtTime(effLevel * 1.045, bloomAt);
            envelope.gain.linearRampToValueAtTime(endLevel, end);
        } else {
            envelope.gain.linearRampToValueAtTime(endLevel, end);
        }
    } else {
        envelope.gain.setValueAtTime(effLevel, end);
    }
    if (fadeOutDur) {
        envelope.gain.linearRampToValueAtTime(endLevel * outMid, end + releaseSeconds / 2);
        envelope.gain.linearRampToValueAtTime(0, end + releaseSeconds);
    } else {
        envelope.gain.exponentialRampToValueAtTime(.0001, end + releaseSeconds);
    }
    // Tame bright harmonic fizz when extreme high notes (+5..+16st) pitch-stretch a string sample.
    let stretchFilter = null;
    if (isBowed && semitoneShift >= 5) {
        stretchFilter = audio.createBiquadFilter();
        stretchFilter.type = 'lowpass';
        stretchFilter.frequency.value = Math.max(2400, 4400 / Math.pow(transpose, 0.55));
        stretchFilter.Q.value = 0.7;
        source.connect(stretchFilter);
        stretchFilter.connect(envelope);
    } else {
        source.connect(envelope);
    }
    if (isBowed && bowedVoiceOut?.[voice]) {
        envelope.connect(bowedVoiceOut[voice]);
    } else {
        const dest = dryVoiceOut?.[voice] || master;
        envelope.connect(dest);
        if (isSustained && roomSend) envelope.connect(roomSend);
    }
    const note = {source, envelope};
    playing.add(note);
    source.onended = () => {
        playing.delete(note);
        source.disconnect();
        stretchFilter?.disconnect();
        envelope.disconnect();
    };
    source.start(when, skip);
    source.stop(end + releaseSeconds + .01);
}

function position() {
    if (scrubbing && scrubMoved) return scrubBeat;
    if (!running) return offset;
    if (audioMode === 'recording' && syncAudio) {
        return Math.max(0, Math.min(totalBeats, syncBeatAt(syncAudio.currentTime)));
    }
    return Math.min(totalBeats, scoreBeat(startSeconds + Math.max(0, audio.currentTime - start) * playbackSpeed));
}

function measureIndexAt(beat) {
    if (!measures) return -1;
    return Math.max(0, bars.findLastIndex(b => b <= beat + 0.01));
}
function measureEndBeat(index) {
    return index + 1 < measures ? bars[index + 1] : totalBeats;
}
function snapRangeToMeasures(a, b) {
    const lo = Math.max(0, Math.min(a, b));
    const hi = Math.min(totalBeats, Math.max(a, b));
    if (!measures) return [lo, hi];
    const iA = measureIndexAt(lo);
    const iB = measureIndexAt(hi);
    return [bars[iA], measureEndBeat(iB)];
}

const loopBtn = document.querySelector('#loop-toggle');
const zoomWrap = document.querySelector('.roll-zoom');
const zoomOutBtn = document.querySelector('#zoom-out');
const zoomResetBtn = document.querySelector('#zoom-reset');
const zoomInBtn = document.querySelector('#zoom-in');
const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES  = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
function keyFifthsAt(beat) {
    if (!piece.keyMap || !piece.keyMap.length) return 0;
    let f = piece.keyMap[0][1];
    for (let i = 0; i < piece.keyMap.length; i++) {
        if (piece.keyMap[i][0] <= beat + 0.001) f = piece.keyMap[i][1];
        else break;
    }
    return f;
}
function pitchNameAt(midi, beat) {
    const table = keyFifthsAt(beat) < 0 ? FLAT_NAMES : SHARP_NAMES;
    return table[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}

// Krumhansl-Schmuckler local key-modulation timeline (Viterbi-smoothed across 24 major/minor keys).
const KS_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KS_MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const PC_FIFTHS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]; // C=0, G=1, D=2 ... F=11 on circle of fifths
const KEY_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const KEY_FLAT  = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
function spellKeyName(pc, mode, sigFifths) {
    // Prefer standard key spellings (e.g., E♭/B♭/A♭/D♭ major, F♯/C♯/G♯ minor) with key-signature hint.
    const preferFlat = mode === 0
        ? (pc === 5 || pc === 10 || pc === 3 || pc === 8 || pc === 1 || (pc === 6 && sigFifths < 0))
        : (pc === 2 || pc === 7 || pc === 0 || pc === 5 || pc === 10 || (pc === 3 && sigFifths <= -5));
    return (preferFlat ? KEY_FLAT[pc] : KEY_SHARP[pc]) + (mode === 0 ? ' major' : ' minor');
}
function keyRelationLabel(seg, home) {
    if (!home) return '';
    if (seg.pc === home.pc && seg.mode === home.mode) return 'home key';
    if (seg.pc === home.pc && seg.mode !== home.mode) return seg.mode === 0 ? 'parallel major' : 'parallel minor';
    if (seg.mode !== home.mode && ((home.mode === 0 && (home.pc + 9) % 12 === seg.pc) || (home.mode === 1 && (home.pc + 3) % 12 === seg.pc))) {
        return seg.mode === 0 ? 'relative major' : 'relative minor';
    }
    if ((home.pc + 7) % 12 === seg.pc) return 'dominant';
    if ((home.pc + 5) % 12 === seg.pc) return 'subdominant';
    const d = Math.abs(PC_FIFTHS[seg.pc] - PC_FIFTHS[home.pc]);
    const fifthDist = Math.min(d, 12 - d);
    return fifthDist >= 4 ? 'distant modulation' : 'modulation';
}
function buildHarmonyMap() {
    if (!totalBeats || totalBeats < 4) return null;
    // Pre-normalize 24 key templates for fast dot-product correlation.
    const templates = [];
    for (let k = 0; k < 24; k++) {
        const pc = k % 12, mode = k < 12 ? 0 : 1, base = mode === 0 ? KS_MAJ : KS_MIN;
        const arr = new Float64Array(12);
        let mean = 0;
        for (let i = 0; i < 12; i++) { arr[(i + pc) % 12] = base[i]; mean += base[i]; }
        mean /= 12;
        let norm = 0;
        for (let i = 0; i < 12; i++) { arr[i] -= mean; norm += arr[i] * arr[i]; }
        norm = Math.sqrt(norm) || 1;
        for (let i = 0; i < 12; i++) arr[i] /= norm;
        templates.push({pc, mode, arr, fifth: PC_FIFTHS[mode === 0 ? pc : (pc + 3) % 12]});
    }
    // Slice timeline into ~60-110 overlapping harmonic bins (measure-aligned when measures exist).
    let edges = [];
    if (measures >= 6) {
        const step = Math.max(1, Math.round(measures / 90));
        for (let i = 0; i < measures; i += step) edges.push(bars[i]);
        edges.push(totalBeats);
    } else {
        const count = Math.max(4, Math.min(72, Math.round(totalBeats / 4)));
        for (let i = 0; i <= count; i++) edges.push(totalBeats * i / count);
    }
    const nBins = edges.length - 1;
    if (nBins < 2) return null;
    const hist = Array.from({length: nBins}, () => new Float64Array(12));
    // Accumulate weighted pitch-class duration per bin (with bass emphasis).
    const allNotes = [];
    for (let v = 0; v < voices.length; v++) {
        for (const n of voices[v]) allNotes.push(n);
    }
    for (const n of allNotes) {
        const t0 = n.t, t1 = n.t + Math.min(n.length, 4);
        // Binary search first bin containing t0
        let lo = 0, hi = nBins - 1;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (edges[mid + 1] <= t0) lo = mid + 1; else hi = mid;
        }
        for (let b = lo; b < nBins && edges[b] < t1; b++) {
            const overlap = Math.min(edges[b + 1], t1) - Math.max(edges[b], t0);
            if (overlap <= 0) continue;
            for (const p of n.pitches) {
                const w = overlap * (p < 55 ? 1.35 : 1.0);
                hist[b][((p % 12) + 12) % 12] += w;
            }
        }
    }
    // Smooth each bin with its immediate neighbors (0.25, 0.5, 0.25) so harmonic context bridges brief passing chords.
    const smooth = Array.from({length: nBins}, (_, b) => {
        const out = new Float64Array(12);
        const add = (idx, weight) => { if (idx >= 0 && idx < nBins) for (let i = 0; i < 12; i++) out[i] += hist[idx][i] * weight; };
        add(b - 1, 0.25); add(b, 0.5); add(b + 1, 0.25);
        return out;
    });
    // Score every bin against all 24 keys + Viterbi smoothing.
    const prev = Array.from({length: nBins}, () => new Int8Array(24));
    let dp = new Float64Array(24);
    for (let b = 0; b < nBins; b++) {
        const vec = smooth[b];
        let mean = 0, sum = 0;
        for (let i = 0; i < 12; i++) sum += vec[i];
        mean = sum / 12;
        let norm = 0;
        for (let i = 0; i < 12; i++) { const d = vec[i] - mean; norm += d * d; }
        norm = Math.sqrt(norm);
        const scores = new Float64Array(24);
        if (norm > 1e-6) {
            for (let k = 0; k < 24; k++) {
                let dot = 0;
                const tpl = templates[k].arr;
                for (let i = 0; i < 12; i++) dot += ((vec[i] - mean) / norm) * tpl[i];
                scores[k] = dot;
            }
        }
        if (b === 0) {
            for (let k = 0; k < 24; k++) dp[k] = scores[k];
        } else {
            const nextDp = new Float64Array(24);
            for (let k = 0; k < 24; k++) {
                let bestVal = -Infinity, bestPrev = 0;
                const fk = templates[k].fifth;
                for (let j = 0; j < 24; j++) {
                    let penalty = 0;
                    if (j !== k) {
                        const df = Math.abs(fk - templates[j].fifth);
                        const dist = Math.min(df, 12 - df);
                        penalty = 0.32 + dist * 0.045;
                    }
                    const val = dp[j] + scores[k] - penalty;
                    if (val > bestVal) { bestVal = val; bestPrev = j; }
                }
                nextDp[k] = bestVal;
                prev[b][k] = bestPrev;
            }
            dp = nextDp;
        }
    }
    let bestK = 0;
    for (let k = 1; k < 24; k++) if (dp[k] > dp[bestK]) bestK = k;
    const path = new Int8Array(nBins);
    path[nBins - 1] = bestK;
    for (let b = nBins - 2; b >= 0; b--) path[b] = prev[b + 1][path[b + 1]];
    // Merge adjacent identical keys into clean segments.
    const segs = [];
    for (let b = 0; b < nBins; b++) {
        const k = path[b], pc = k % 12, mode = k < 12 ? 0 : 1;
        if (segs.length && segs[segs.length - 1].k === k) {
            segs[segs.length - 1].end = edges[b + 1];
        } else {
            const sigF = keyFifthsAt(edges[b]);
            segs.push({k, pc, mode, start: edges[b], end: edges[b + 1], name: spellKeyName(pc, mode, sigF)});
        }
    }
    // Home key: longest duration segment among opening/closing or overall dominant.
    const durByKey = new Map();
    for (const s of segs) durByKey.set(s.k, (durByKey.get(s.k) || 0) + (s.end - s.start));
    const home = segs.reduce((a, b) => (durByKey.get(b.k) > durByKey.get(a.k) ? b : a), segs[0]);
    const uniqueKeys = new Set(segs.map(s => s.k)).size;
    return {segs, home, uniqueKeys};
}
const harmonyMap = harmonyStrip ? buildHarmonyMap() : null;
let harmonyHoverBeat = null;
function harmonyColor(seg, light) {
    // Map circle-of-fifths position to a calm, refined hue wheel; shift minor slightly deeper/cooler.
    const fifth = PC_FIFTHS[seg.mode === 0 ? seg.pc : (seg.pc + 3) % 12];
    const hue = (42 + fifth * 30) % 360; // C major = warm gold (~42deg), G = olive-gold, D = sage, F = amber...
    if (light) {
        const sat = seg.mode === 0 ? 44 : 34;
        const lit = seg.mode === 0 ? 64 : 50;
        return `hsl(${hue} ${sat}% ${lit}%)`;
    }
    const sat = seg.mode === 0 ? 46 : 36;
    const lit = seg.mode === 0 ? 48 : 35;
    return `hsl(${hue} ${sat}% ${lit}%)`;
}
function renderHarmonyRibbon(t) {
    if (!harmonyMap || !harmonyCanvas || !harmonyStrip) return;
    if (harmonyStrip.hidden) harmonyStrip.hidden = false;
    const w = harmonyCanvas.clientWidth, h = harmonyCanvas.clientHeight;
    if (!w || !h) return;
    const d = Math.min(2, Math.max(1, devicePixelRatio || 1));
    if (harmonyCanvas.width !== Math.round(w * d) || harmonyCanvas.height !== Math.round(h * d)) {
        harmonyCanvas.width = Math.round(w * d);
        harmonyCanvas.height = Math.round(h * d);
    }
    const hctx = harmonyCanvas.getContext('2d');
    hctx.setTransform(d, 0, 0, d, 0, 0);
    hctx.clearRect(0, 0, w, h);
    const light = document.documentElement.dataset.theme === 'light';
    for (let i = 0; i < harmonyMap.segs.length; i++) {
        const s = harmonyMap.segs[i];
        const x0 = (s.start / totalBeats) * w;
        const x1 = (s.end / totalBeats) * w;
        hctx.fillStyle = harmonyColor(s, light);
        hctx.fillRect(x0, 0, Math.max(1, x1 - x0), h);
        if (i > 0) {
            hctx.fillStyle = light ? 'rgba(255,255,255,.55)' : 'rgba(11,16,18,.65)';
            hctx.fillRect(Math.round(x0), 0, 1, h);
        }
    }
    // Loop bracket tint if active
    if (loopActive && loopA !== null && loopB !== null) {
        const lx0 = (loopA / totalBeats) * w, lx1 = (loopB / totalBeats) * w;
        hctx.fillStyle = light ? 'rgba(255,255,255,.28)' : 'rgba(233,206,128,.22)';
        hctx.fillRect(lx0, 0, Math.max(2, lx1 - lx0), h);
    }
    // Hover cursor
    if (harmonyHoverBeat !== null) {
        const hx = (harmonyHoverBeat / totalBeats) * w;
        hctx.fillStyle = light ? 'rgba(45,44,30,.55)' : 'rgba(255,255,255,.65)';
        hctx.fillRect(Math.round(hx), 0, 1.5, h);
    }
    // Playhead tick
    const px = Math.max(1, Math.min(w - 2, (t / totalBeats) * w));
    hctx.fillStyle = light ? '#1f1d12' : '#fffdf0';
    hctx.fillRect(px - 1, 0, 2.5, h);
    // Caption text
    const activeBeat = harmonyHoverBeat !== null ? harmonyHoverBeat : t;
    const seg = harmonyMap.segs.find(s => activeBeat >= s.start && activeBeat <= s.end) ?? harmonyMap.segs[harmonyMap.segs.length - 1];
    if (harmonyNowEl) harmonyNowEl.textContent = seg.name;
    if (harmonyMetaEl) {
        if (harmonyHoverBeat !== null) {
            const rel = keyRelationLabel(seg, harmonyMap.home);
            const mLbl = measures ? 'm. ' + (measureIndexAt(activeBeat) + 1) : clockText(scoreSeconds(activeBeat));
            harmonyMetaEl.textContent = `${mLbl} · ${rel}`;
        } else {
            const rel = keyRelationLabel(seg, harmonyMap.home);
            harmonyMetaEl.textContent = harmonyMap.uniqueKeys > 1
                ? `${rel} · ${harmonyMap.uniqueKeys} key areas`
                : `stays in ${harmonyMap.home.name}`;
        }
    }
}
if (harmonyTrack && harmonyMap) {
    let draggingRibbon = false;
    const beatFromPointer = e => {
        const rect = harmonyTrack.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
        return frac * totalBeats;
    };
    harmonyTrack.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        draggingRibbon = true;
        harmonyTrack.setPointerCapture?.(e.pointerId);
        const target = beatFromPointer(e);
        harmonyHoverBeat = target;
        change(() => { offset = target; });
    });
    harmonyTrack.addEventListener('pointermove', e => {
        const b = beatFromPointer(e);
        harmonyHoverBeat = b;
        if (draggingRibbon) change(() => { offset = b; });
        else renderHarmonyRibbon(Math.max(0, position()));
    });
    harmonyTrack.addEventListener('pointerup', () => { draggingRibbon = false; });
    harmonyTrack.addEventListener('pointercancel', () => { draggingRibbon = false; });
    harmonyTrack.addEventListener('pointerleave', () => {
        if (!draggingRibbon) {
            harmonyHoverBeat = null;
            renderHarmonyRibbon(Math.max(0, position()));
        }
    });
}
function minZoomForWidth(w) {
    const baseSpan = w < 600 ? piece.span / 2 : piece.span;
    const maxSpan = Math.max(baseSpan, totalBeats);
    return Math.max(ZOOM_MIN, Math.min(1, baseSpan / maxSpan));
}
function updateZoomUI() {
    if (!zoomWrap) return;
    const minZ = minZoomForWidth(canvas.clientWidth || viewW);
    const isAll = minZ < 0.98 && zoom <= minZ + 0.002;
    const label = Math.abs(zoom - 1) < 0.02
        ? '1×'
        : isAll
        ? 'All'
        : (zoom >= 2 ? zoom.toFixed(1).replace(/\.0$/, '') : zoom >= 0.1 ? zoom.toFixed(2).replace(/0$/, '').replace(/\.0$/, '') : zoom.toFixed(2)) + '×';
    if (zoomResetBtn) zoomResetBtn.textContent = label;
    zoomWrap.classList.toggle('is-zoomed', Math.abs(zoom - 1) >= 0.02);
    if (zoomOutBtn) zoomOutBtn.disabled = zoom <= minZ + 0.001;
    if (zoomInBtn) zoomInBtn.disabled = zoom >= ZOOM_MAX - 0.005;
}
function setZoom(next) {
    const minZ = minZoomForWidth(canvas.clientWidth || viewW);
    let z = Math.max(minZ, Math.min(ZOOM_MAX, next));
    if (Math.abs(z - 1) < 0.04) z = 1;
    if (Math.abs(z - zoom) < 0.0005) { updateZoomUI(); return; }
    zoom = z;
    updateZoomUI();
    render();
}
if (zoomOutBtn) zoomOutBtn.onclick = () => setZoom(zoom / 1.45);
if (zoomInBtn) zoomInBtn.onclick = () => setZoom(zoom * 1.45);
if (zoomResetBtn) zoomResetBtn.onclick = () => setZoom(1);
updateZoomUI();
function formatBeatTag(beat) {
    if (measures) return piece.label(measureIndexAt(beat));
    return clockText(scoreSeconds(beat));
}
function updateLoopUI() {
    if (!loopBtn) return;
    if (loopActive && loopA !== null && loopB !== null) {
        const aTag = measures ? piece.label(measureIndexAt(loopA)) : clockText(scoreSeconds(loopA));
        const bIdx = measures ? Math.max(measureIndexAt(loopA), measureIndexAt(Math.max(loopA, loopB - 0.02))) : -1;
        const bTag = measures ? piece.label(bIdx).replace('m. ', '') : clockText(scoreSeconds(loopB));
        loopBtn.textContent = aTag === 'm. ' + bTag || aTag === bTag ? `Loop ${aTag} ×` : `Loop ${aTag}–${bTag} ×`;
        loopBtn.setAttribute('aria-pressed', 'true');
        loopBtn.title = 'Click to clear loop (or press L)';
    } else if (loopA !== null) {
        loopBtn.textContent = `Loop ${formatBeatTag(loopA)}–?`;
        loopBtn.setAttribute('aria-pressed', 'true');
        loopBtn.title = 'Seek to end point and click again to set B (Shift-drag on roll or Shift-click sheet also sets A–B)';
    } else {
        loopBtn.textContent = 'Loop A–B';
        loopBtn.setAttribute('aria-pressed', 'false');
        loopBtn.title = 'Set an A–B practice loop (or Shift-drag on piano roll / Shift-click sheet music)';
    }
}
function setLoop(a, b) {
    if (a === null || b === null || b - a < 0.05) {
        loopA = loopB = null;
        loopActive = false;
    } else {
        loopA = Math.max(0, a);
        loopB = Math.min(totalBeats, b);
        loopActive = true;
    }
    updateLoopUI();
    render();
}
function clearLoop() {
    loopA = loopB = null;
    loopActive = false;
    updateLoopUI();
    render();
}
if (loopBtn) {
    loopBtn.onclick = () => {
        if (loopActive || loopA !== null) { clearLoop(); return; }
        const cur = position();
        if (measures) {
            const startIdx = measureIndexAt(cur);
            // Skip a tiny opening pickup if we're sitting at beat 0 and there are full measures ahead
            const aIdx = (startIdx === 0 && measures > 1 && piece.label(0) === 'Pickup') ? 1 : startIdx;
            const bIdx = Math.min(measures - 1, aIdx + 3);
            setLoop(bars[aIdx], measureEndBeat(bIdx));
        } else {
            const a = cur;
            const b = Math.min(totalBeats, scoreBeat(scoreSeconds(a) + 8));
            setLoop(a, b);
        }
        change(() => { offset = loopA; });
    };
    updateLoopUI();
}

function scrubSoundBetween(prevBeat, nextBeat) {
    if (!audio || !samples.size || prevBeat === nextBeat) return;
    const forward = nextBeat > prevBeat;
    const lo = forward ? prevBeat : nextBeat;
    const hi = forward ? nextBeat : prevBeat;
    const now = audio.currentTime + 0.004;
    let triggered = 0;
    const MAX_PER_FRAME = 10;
    for (let v = 0; v < voices.length; v++) {
        if (!enabled[groups[v]]) continue;
        const notes = voices[v];
        const instrument = instruments[v];
        for (let i = 0; i < notes.length; i++) {
            const n = notes[i];
            if (n.t > hi) break;
            const crossed = forward ? (n.t > lo && n.t <= hi) : (n.t >= lo && n.t < hi);
            if (!crossed) continue;
            const secDur = Math.max(0.14, Math.min(0.62, scoreSeconds(n.t + n.length) - scoreSeconds(n.t)));
            for (let k = 0; k < n.pitches.length; k++) {
                if (triggered >= MAX_PER_FRAME) return;
                sound(n.pitches[k], now, secDur, 0, instrument, (n.levels?.[k] ?? n.level ?? 0.78) * 0.92, 0, 0);
                triggered++;
            }
        }
    }
}

function release(note) {
    const now = audio.currentTime;
    try {
        if (note.envelope.gain.cancelAndHoldAtTime) note.envelope.gain.cancelAndHoldAtTime(now);
        else note.envelope.gain.cancelScheduledValues(now);
        note.envelope.gain.setTargetAtTime(.0001, now, .005);
        note.source.stop(now + .025);
    } catch {}
}

function pump() {
    const deadline = audio.currentTime + .18;
    const loopCap = loopActive && loopB !== null ? loopB : totalBeats;
    voices.forEach((notes, voice) => {
        while (nextNote[voice] < notes.length) {
            const index = nextNote[voice];
            const n = notes[index];
            if (loopActive && n.t >= loopCap - .001) break;
            const onset = start + (scoreSeconds(n.t) - startSeconds) / playbackSpeed;
            if (onset > deadline) break;
            nextNote[voice]++;
            const when = Math.max(onset, start, audio.currentTime);
            const noteEndBeat = loopActive ? Math.min(n.t + n.length, loopCap) : n.t + n.length;
            const duration = start + (scoreSeconds(noteEndBeat) - startSeconds) / playbackSpeed - when;
            if (duration <= 0 || !enabled[groups[voice]]) continue;
            const fadeIn = bowTransition(notes[index - 1], n, voice);
            const fadeOut = bowTransition(n, notes[index + 1], voice);
            const nextN = notes[index + 1];
            const nextGapSec = nextN ? (scoreSeconds(nextN.t) - scoreSeconds(n.t + n.length)) / playbackSpeed : Infinity;
            for (let k = 0; k < n.pitches.length; k++) {
                sound(n.pitches[k], when, duration, when - onset, instruments[voice], n.levels?.[k] ?? n.level ?? 1, fadeIn, fadeOut, voice, index, nextGapSec);
            }
        }
    });
}

function stop() {
    playRequest++;
    offset = position();
    running = false;
    clearInterval(clock);
    if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
    if (syncAudio && !syncAudio.paused) syncAudio.pause();
    playing.forEach(release);
    play.textContent = offset >= totalBeats ? 'Replay' : 'Play';
    render();
}

function schedule() {
    playbackSpeed = Number(speed.value) || 1;
    if (audioMode === 'recording' && syncAudio) {
        syncAudio.playbackRate = Math.max(0.25, Math.min(2.5, playbackSpeed));
        const targetSec = syncSecAt(offset);
        if (Math.abs(syncAudio.currentTime - targetSec) > 0.08) {
            try { syncAudio.currentTime = targetSec; } catch {}
        }
        running = true;
        play.textContent = 'Pause';
        const p = syncAudio.play();
        if (p && typeof p.catch === 'function') {
            p.catch(err => {
                console.error(err);
                if (running && audioMode === 'recording') stop();
            });
        }
        animate();
        return;
    }
    start = audio.currentTime + .025;
    startSeconds = scoreSeconds(offset);
    nextNote = voices.map(notes => {
        const index = notes.findIndex(n => n.t + n.length > offset);
        return index < 0 ? notes.length : index;
    });
    running = true;
    play.textContent = 'Pause';
    pump();
    clock = setInterval(pump, 40);
    animate();
}

function change(fn) {
    const resume = running;
    stop();
    fn?.();
    if (resume && offset < totalBeats) schedule();
    else {
        play.textContent = offset >= totalBeats ? 'Replay' : 'Play';
        render();
    }
}

const audioModeWrap = document.querySelector('#audio-mode');
const audioModeBtns = audioModeWrap ? [...audioModeWrap.querySelectorAll('button[data-mode]')] : [];
const voiceTrayHint = document.querySelector('.voice-tray-hint');
const origVoiceTrayHint = voiceTrayHint ? voiceTrayHint.textContent : '';

function syncScoreMeta() {
    if (!syncedAudio || typeof syncedAudio.syncScore !== 'number') return null;
    const score = syncedAudio.syncScore;
    const tier = score >= 65 ? 'tight' : score >= 50 ? 'good' : 'fair';
    const label = score >= 65 ? 'Tight' : score >= 50 ? 'Good' : 'Fair';
    const parts = [`Alignment SyncScore: ${score.toFixed(1)} / 100 (${label})`];
    if (typeof syncedAudio.medLagMs === 'number') parts.push(`median lag ${syncedAudio.medLagMs} ms`);
    if (typeof syncedAudio.hit50Pct === 'number') parts.push(`${syncedAudio.hit50Pct}% within 50 ms`);
    return {
        score,
        tier,
        text: `Sync ${Math.round(score)}`,
        title: `${parts.join(' · ')}. Measured independently via 2D pitch-entry cross-correlation against the score.`,
    };
}

function renderSyncedNotice(statusEl, playingNow = false) {
    if (!statusEl) return;
    if (!syncedAudio) { statusEl.textContent = ''; return; }
    statusEl.replaceChildren();
    const prefix = playingNow ? 'Playing synced recording' : 'Synced recording';
    const note = document.createElement('span');
    note.textContent = `${prefix} · ${syncedAudio.performer} — auto-aligned (best effort; switch to Synth for exact beat sync)`;
    statusEl.append(note);
    const meta = syncScoreMeta();
    if (meta) {
        const badge = document.createElement('span');
        badge.className = `sync-badge tier-${meta.tier}`;
        badge.title = meta.title;
        badge.setAttribute('aria-label', meta.title);
        const dot = document.createElement('i');
        dot.setAttribute('aria-hidden', 'true');
        badge.append(dot, document.createTextNode(meta.text));
        statusEl.append(badge);
    }
}

function updateAudioModeUI() {
    if (!audioModeWrap) return;
    audioModeWrap.hidden = !syncedAudio;
    if (!syncedAudio) return;
    const meta = syncScoreMeta();
    audioModeBtns.forEach(btn => {
        const isRec = btn.dataset.mode === 'recording';
        btn.setAttribute('aria-pressed', String(btn.dataset.mode === audioMode));
        if (isRec) btn.title = `Synced real recording · ${syncedAudio.performer} (${syncedAudio.license})${meta ? ` · ${meta.text}/100` : ''} — best-effort auto-alignment`;
        else btn.title = 'Interactive browser synthesizer (exact beat sync, voice muting & instrument swapping)';
    });
    if (voiceTrayHint) {
        voiceTrayHint.textContent = audioMode === 'recording'
            ? 'Voice muting & instrument swapping switch to Synth mode'
            : origVoiceTrayHint;
    }
    if (liveBpmEl) {
        liveBpmEl.hidden = audioMode === 'recording' ? false : origLiveBpmHidden;
        lastLiveBpm = null;
    }
    const statusEl = document.querySelector('#status');
    if (statusEl) {
        if (audioMode === 'recording') renderSyncedNotice(statusEl, running);
        else if (statusEl.textContent.includes('synced recording') || statusEl.textContent.includes('Synced recording')) statusEl.textContent = '';
    }
}

async function setAudioMode(nextMode, statusNote = '') {
    if (!syncedAudio || (nextMode !== 'recording' && nextMode !== 'synth') || nextMode === audioMode) return;
    const wasRunning = running;
    const curBeat = position();
    if (wasRunning) stop();
    audioMode = nextMode;
    offset = curBeat;
    updateAudioModeUI();
    const statusEl = document.querySelector('#status');
    if (statusEl && statusNote) statusEl.textContent = statusNote;
    else if (statusEl && !wasRunning && audioMode !== 'recording') statusEl.textContent = '';
    if (!wasRunning) { render(); return; }
    const id = ++playRequest;
    play.disabled = true;
    play.textContent = 'Loading…';
    try {
        if (audioMode === 'recording') await prepareSyncedAudio();
        else await prepareInstrument();
        if (id !== playRequest) return;
        if (statusEl && !statusNote) {
            if (audioMode === 'recording') renderSyncedNotice(statusEl, true);
            else statusEl.textContent = '';
        }
    } catch (err) {
        console.error(err);
        if (id === playRequest && audioMode === 'recording') {
            audioMode = 'synth';
            updateAudioModeUI();
            if (statusEl) statusEl.textContent = 'Recording unavailable in this browser — switched to Synth.';
            try { await prepareInstrument(); } catch { play.disabled = false; play.textContent = 'Retry'; return; }
        } else {
            play.disabled = false;
            play.textContent = 'Retry';
            return;
        }
    } finally {
        play.disabled = false;
    }
    if (id !== playRequest) return;
    piece.onPlay?.();
    schedule();
}

audioModeBtns.forEach(btn => {
    btn.addEventListener('click', () => setAudioMode(btn.dataset.mode));
});
updateAudioModeUI();

play.onclick = async () => {
    if (running) { stop(); return; }
    const id = ++playRequest;
    play.disabled = true;
    play.textContent = 'Loading…';
    const statusEl = document.querySelector('#status');
    try {
        if (audioMode === 'recording') {
            try {
                await prepareSyncedAudio();
            } catch (recErr) {
                console.warn('Synced recording fallback to synth:', recErr);
                audioMode = 'synth';
                updateAudioModeUI();
                if (statusEl) statusEl.textContent = 'Recording format unavailable here — switched to Synth.';
                await prepareInstrument();
            }
        } else {
            await prepareInstrument();
        }
        if (id !== playRequest) return;
        if (statusEl && audioMode === 'recording') {
            renderSyncedNotice(statusEl, true);
        } else if (statusEl && !statusEl.textContent.includes('switched to Synth')) {
            statusEl.textContent = '';
        }
    } catch (error) {
        if (id === playRequest) {
            play.textContent = 'Retry';
            if (statusEl) statusEl.textContent = 'Audio could not be loaded. Please try again.';
        }
        console.error(error);
        return;
    } finally {
        play.disabled = false;
    }
    if (id !== playRequest) return;
    if (loopActive && (offset < loopA || offset >= loopB - .01)) offset = loopA;
    else if (offset >= totalBeats) offset = 0;
    piece.onPlay?.();
    schedule();
};
seek.oninput=()=>{const target=Number(seek.value);change(()=>offset=target);};speed.addEventListener('change',()=>change());
const voicesContainer = document.querySelector('.voices');
const voiceSelects = [];
const resetInstBtn = document.createElement('button');
resetInstBtn.type = 'button';
resetInstBtn.className = 'voice-reset';
resetInstBtn.textContent = '↺ Reset instruments';
resetInstBtn.hidden = true;
function updateSwapUI() {
    let anySwapped = false;
    voiceSelects.forEach(({pill, sel, groupIdx}) => {
        const firstVoice = groups.indexOf(groupIdx);
        const swapped = firstVoice >= 0 && instruments[firstVoice] !== originalInstruments[firstVoice];
        pill.classList.toggle('is-swapped', swapped);
        if (swapped) anySwapped = true;
    });
    resetInstBtn.hidden = !anySwapped;
}
async function applyGroupInstrument(groupIdx, newInst) {
    for (let i = 0; i < groups.length; i++) {
        if (groups[i] === groupIdx) instruments[i] = newInst;
    }
    updateSwapUI();
    if (audioMode === 'recording') {
        await setAudioMode('synth', 'Switched to Synth to swap instruments.');
        return;
    }
    if (audio) {
        const statusEl = document.querySelector('#status');
        try {
            if (statusEl) statusEl.textContent = 'Loading instrument…';
            await prepareInstrument();
            if (statusEl) statusEl.textContent = '';
            change();
        } catch (err) {
            if (statusEl) statusEl.textContent = 'Could not load instrument samples.';
            console.error(err);
        }
    }
}
resetInstBtn.onclick = async () => {
    for (let i = 0; i < instruments.length; i++) instruments[i] = originalInstruments[i];
    voiceSelects.forEach(({sel, groupIdx}) => {
        const firstVoice = groups.indexOf(groupIdx);
        if (firstVoice >= 0) sel.value = originalInstruments[firstVoice];
    });
    updateSwapUI();
    if (audio) {
        await prepareInstrument();
        change();
    }
};
names.forEach((name, v) => {
    const pill = document.createElement('div');
    pill.className = 'voice-pill';
    const b = document.createElement('button');
    b.type = 'button';
    const dot = document.createElement('i');
    dot.style.background = `light-dark(${lightColors[v % lightColors.length]}, ${colors[v % colors.length]})`;
    b.append(dot, name);
    b.setAttribute('aria-pressed', 'true');
    b.title = 'Mute or unmute ' + name.toLowerCase();
    b.onclick = () => {
        enabled[v] = !enabled[v];
        b.setAttribute('aria-pressed', enabled[v]);
        pill.classList.toggle('is-muted', !enabled[v]);
        if (audioMode === 'recording') {
            setAudioMode('synth', 'Switched to Synth to mute/solo voices.');
        } else {
            change();
        }
    };
    const sel = document.createElement('select');
    sel.className = 'voice-inst';
    sel.setAttribute('aria-label', name + ' instrument');
    sel.title = 'Swap instrument for ' + name.toLowerCase();
    for (const [id, label] of INSTRUMENT_LABELS) {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = label;
        sel.append(opt);
    }
    const firstVoice = groups.indexOf(v);
    sel.value = firstVoice >= 0 ? instruments[firstVoice] : 'piano';
    sel.onchange = () => applyGroupInstrument(v, sel.value);
    pill.append(b, sel);
    voicesContainer.append(pill);
    voiceSelects.push({pill, sel, groupIdx: v});
});
voicesContainer.append(resetInstBtn);

function clockText(seconds) {
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}
const staff = document.querySelector('#staff');
const paper = document.querySelector('.paper');
const engraving = document.querySelector('#engraving');
const highlight = document.querySelector('#measure-highlight');
const hoverRect = document.querySelector('#measure-hover');
const loopRect = document.querySelector('#measure-loop');
document.querySelector('.sheet:not(.recording)').hidden = !sheet;
if (sheet) engraving.setAttribute('width', sheet.width);
let imageFile, lastMeasure = -1, currentSystemBar = null;
function updateSheetLoopRect() {
    if (!sheet || !loopRect) return;
    if (!loopActive || !currentSystemBar || !measures) {
        loopRect.setAttribute('width', '0');
        return;
    }
    const iA = measureIndexAt(loopA);
    const iB = Math.max(iA, measureIndexAt(Math.max(loopA, loopB - 0.02)));
    let minX = Infinity, maxX = -Infinity;
    for (let i = iA; i <= iB; i++) {
        const b = sheet.bars[sheet.printed(i)];
        if (b && b.file === currentSystemBar.file && b.y === currentSystemBar.y) {
            if (b.x < minX) minX = b.x;
            if (b.x + b.width > maxX) maxX = b.x + b.width;
        }
    }
    if (minX < maxX) {
        loopRect.setAttribute('x', minX);
        loopRect.setAttribute('y', currentSystemBar.y);
        loopRect.setAttribute('width', maxX - minX);
        loopRect.setAttribute('height', currentSystemBar.h);
    } else {
        loopRect.setAttribute('width', '0');
    }
}
function showMeasure(t) {
    if (!measures) {
        bar.textContent = clockText(scoreSeconds(t)) + ' / ' + clockText(scoreSeconds(totalBeats));
        return;
    }
    const index = Math.max(0, bars.findLastIndex(beat => beat <= t));
    if (index === lastMeasure) { updateSheetLoopRect(); return; }
    lastMeasure = index;
    const label = piece.label(index);
    bar.textContent = label + ' / ' + piece.lastLabel;
    if (!sheet) return;
    const {file, imageHeight, y, h, x, width} = sheet.bars[sheet.printed(index)];
    currentSystemBar = {file, y, h};
    if (file !== imageFile) {
        imageFile = file;
        engraving.setAttribute('href', file);
        engraving.setAttribute('height', imageHeight);
    }
    staff.setAttribute('viewBox', [sheet.left, y, sheet.viewWidth, h].join(' '));
    staff.setAttribute('aria-label', piece.title + ', ' + label);
    highlight.setAttribute('x', x);
    highlight.setAttribute('y', y);
    highlight.setAttribute('width', width);
    highlight.setAttribute('height', h);
    updateSheetLoopRect();
    const scale = staff.clientWidth / sheet.viewWidth;
    const left = (x - sheet.left) * scale, right = (x - sheet.left + width) * scale;
    if (left < paper.scrollLeft || right > paper.scrollLeft + paper.clientWidth) {
        paper.scrollLeft = (left + right - paper.clientWidth) / 2;
    }
}

// Hit-test printed measures on the currently visible staff system.
function sheetMeasureAt(clientX) {
    if (!sheet || !currentSystemBar || !measures) return null;
    const rect = staff.getBoundingClientRect();
    if (!rect.width) return null;
    const svgX = sheet.left + ((clientX - rect.left) / rect.width) * sheet.viewWidth;
    const curIdx = Math.max(0, lastMeasure);
    let best = null, bestDist = Infinity;
    for (let i = 0; i < measures; i++) {
        const b = sheet.bars[sheet.printed(i)];
        if (!b || b.file !== currentSystemBar.file || b.y !== currentSystemBar.y) continue;
        if (svgX >= b.x && svgX <= b.x + b.width) {
            const dist = Math.abs(i - curIdx);
            if (dist < bestDist) { bestDist = dist; best = { index: i, bar: b }; }
        }
    }
    return best;
}
if (sheet && staff) {
    staff.style.cursor = 'pointer';
    staff.addEventListener('pointermove', e => {
        const hit = sheetMeasureAt(e.clientX);
        if (hoverRect) {
            if (hit) {
                hoverRect.setAttribute('x', hit.bar.x);
                hoverRect.setAttribute('y', hit.bar.y);
                hoverRect.setAttribute('width', hit.bar.width);
                hoverRect.setAttribute('height', hit.bar.h);
            } else {
                hoverRect.setAttribute('width', '0');
            }
        }
    });
    staff.addEventListener('pointerleave', () => {
        if (hoverRect) hoverRect.setAttribute('width', '0');
    });
    staff.addEventListener('click', e => {
        const hit = sheetMeasureAt(e.clientX);
        if (!hit) return;
        if (e.shiftKey) {
            const anchorBeat = loopA !== null ? loopA : bars[Math.max(0, lastMeasure)];
            const [a, b] = snapRangeToMeasures(anchorBeat, bars[hit.index]);
            setLoop(a, b);
            change(() => { offset = a; });
        } else {
            change(() => { offset = bars[hit.index]; });
        }
    });
}

const lens = typeof createHarmonyLens === 'function' ? createHarmonyLens(piece, () => render()) : null;
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

// Native vector optical-glass note renderer (drawn directly at exact pixel radius + 2x supersampled canvas
// for razor-smooth anti-aliased borders and pure opacity-driven shine — no downscaled bitmap aliasing).
const colorRgbCache = new Map();
function colorRgb(hex) {
    if (colorRgbCache.has(hex)) return colorRgbCache.get(hex);
    let s = hex.replace('#', '');
    if (s.length === 3) s = s[0]+s[0]+s[1]+s[1]+s[2]+s[2];
    const n = parseInt(s, 16);
    const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const bright = [
        Math.round(rgb[0] + (255 - rgb[0]) * 0.52),
        Math.round(rgb[1] + (254 - rgb[1]) * 0.52),
        Math.round(rgb[2] + (248 - rgb[2]) * 0.52),
    ];
    const entry = { rgb, bright };
    colorRgbCache.set(hex, entry);
    return entry;
}
function rgbaStr(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
}
function drawNoteGem(g, xx, yy, r, rgb, bright, mode, light, alpha) {
    const active = mode === 'active';
    const past = mode === 'past';

    // Fast crisp vector dot when zoomed far out (thousands of notes visible at once)
    if (r < 2.2) {
        g.globalAlpha = alpha * (active ? 1 : past ? 0.55 : 0.88);
        g.fillStyle = active ? rgbaStr(bright, 0.96) : rgbaStr(rgb, 0.92);
        g.beginPath();
        g.arc(xx, yy, r, 0, Math.PI * 2);
        g.fill();
        return;
    }

    // 1. Silky vector glass body (pure clean anti-aliased circle, zero harsh dark border)
    const body = g.createRadialGradient(xx - r * 0.26, yy - r * 0.28, r * 0.08, xx, yy, r);
    if (active) {
        body.addColorStop(0, `rgba(255,254,248,${light ? 0.94 : 0.96})`);
        body.addColorStop(0.42, rgbaStr(bright, light ? 0.88 : 0.90));
        body.addColorStop(0.84, rgbaStr(rgb, 0.94));
        body.addColorStop(1, rgbaStr(rgb, 0.86));
    } else if (past) {
        body.addColorStop(0, rgbaStr(bright, light ? 0.34 : 0.28));
        body.addColorStop(0.75, rgbaStr(rgb, light ? 0.52 : 0.44));
        body.addColorStop(1, rgbaStr(rgb, light ? 0.62 : 0.54));
    } else {
        body.addColorStop(0, rgbaStr(bright, light ? 0.62 : 0.50));
        body.addColorStop(0.52, rgbaStr(rgb, light ? 0.78 : 0.68));
        body.addColorStop(0.92, rgbaStr(rgb, light ? 0.92 : 0.88));
        body.addColorStop(1, rgbaStr(rgb, light ? 0.84 : 0.82));
    }
    g.globalAlpha = alpha;
    g.fillStyle = body;
    g.beginPath();
    g.arc(xx, yy, r, 0, Math.PI * 2);
    g.fill();

    // 2. Soft internal caustic glow pooled in lower-right (pure white/tinted opacity, stays inside r)
    if (!past && r >= 3.2) {
        const cr = r * 0.46;
        const cx2 = xx + r * 0.24, cy2 = yy + r * 0.26;
        const caust = g.createRadialGradient(cx2, cy2, 0, cx2, cy2, cr);
        caust.addColorStop(0, `rgba(255,254,248,${active ? 0.52 : (light ? 0.44 : 0.36)})`);
        caust.addColorStop(1, 'rgba(255,254,248,0)');
        g.fillStyle = caust;
        g.beginPath();
        g.arc(cx2, cy2, cr, 0, Math.PI * 2);
        g.fill();
    }

    // 3. Curved upper-left glass meniscus sheen (pure white opacity — airy, razor-smooth vector ellipse)
    if (r >= 3.0) {
        g.save();
        g.translate(xx - r * 0.20, yy - r * 0.28);
        g.rotate(-Math.PI * 0.20);
        const sa = active ? 0.72 : past ? 0.26 : (light ? 0.66 : 0.54);
        const ry = r * 0.23;
        const sheen = g.createLinearGradient(0, -ry, 0, ry);
        sheen.addColorStop(0, `rgba(255,255,255,${sa})`);
        sheen.addColorStop(0.6, `rgba(255,255,255,${(sa * 0.22).toFixed(2)})`);
        sheen.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = sheen;
        g.beginPath();
        g.ellipse(0, 0, r * 0.46, ry, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
    }

    // 4. Whisper-thin top-left white opacity rim highlight (no dark outline)
    if (!past && r >= 3.8) {
        g.strokeStyle = `rgba(255,255,255,${active ? 0.78 : (light ? 0.68 : 0.52)})`;
        g.lineWidth = Math.max(0.75, r * 0.11);
        g.lineCap = 'round';
        g.beginPath();
        g.arc(xx, yy, r - Math.max(0.7, r * 0.10), -Math.PI * 0.84, -Math.PI * 0.30);
        g.stroke();
    }
}

function render(){
 const t=Math.max(0,position());
 if(running && loopActive && loopB !== null && t >= loopB){
     stop();
     offset = loopA;
     schedule();
     return;
 }
 if(running&&t>=totalBeats){stop();return;}
 if(document.activeElement!==seek||running||scrubbing)seek.value=t;showMeasure(t);
 if(liveBpmEl&&!liveBpmEl.hidden){const curSpeed=running?playbackSpeed:(Number(speed.value)||1);const live=audioMode==='recording'&&syncedAudio?Math.max(1,Math.round(syncLocalBpmAt(t)*curSpeed)):Math.max(1,Math.round((60/(tempoMap.findLast(e=>e.beat<=t)??tempoMap[0]).secondsPerBeat)*curSpeed));if(live!==lastLiveBpm){lastLiveBpm=live;liveBpmEl.textContent=live+' BPM';}}
 renderHarmonyRibbon(t);
 lens?.draw(t,enabled);
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(3,Math.max(2,devicePixelRatio||1));if(!w||!h)return;if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 const light=document.documentElement.dataset.theme==='light';
 const palette=light?lightColors:colors;
 const gold=light?'#836b26':'#e9ce80';
 const baseSpan=w<600?piece.span/2:piece.span;
 const span=Math.max(2,Math.min(Math.max(baseSpan,totalBeats),baseSpan/zoom));
 const curDotScale=piece.dotScale*Math.max(0.26,Math.min(1.30,Math.pow(zoom,0.34)));
 const left=Math.max(0,Math.min(Math.max(0,totalBeats-span),t-span*.38));
 viewLeft=left; viewSpan=span; viewW=w;
 const x=b=>12+(b-left)*(w-24)/span,y=p=>h-44-(p-lowest)*(h-80)/(highest-lowest||1);
 const px=x(t);
 const nowSec=scoreSeconds(t);
 const motionOk=!reducedMotion?.matches;
 const canHover=hoverActive && !scrubbing && !shiftLoopDrag && !pinching && hoverY>=14 && hoverY<=h-30;
 let hoverHit=null, hoverHitDist=Infinity, hoverRibbonHit=null;

 // Atmospheric stage backdrop (calm uniform recessed wash + hairline inset rim)
 const stageGrad=ctx.createLinearGradient(0,14,0,h-30);
 if(light){
     stageGrad.addColorStop(0,'rgba(45,44,30,0.042)');
     stageGrad.addColorStop(0.14,'rgba(45,44,30,0.014)');
     stageGrad.addColorStop(0.86,'rgba(45,44,30,0.014)');
     stageGrad.addColorStop(1,'rgba(45,44,30,0.048)');
 } else {
     stageGrad.addColorStop(0,'rgba(0,0,0,0.24)');
     stageGrad.addColorStop(0.16,'rgba(18,28,30,0.12)');
     stageGrad.addColorStop(0.84,'rgba(18,28,30,0.12)');
     stageGrad.addColorStop(1,'rgba(0,0,0,0.28)');
 }
 ctx.fillStyle=stageGrad;
 ctx.beginPath();
 ctx.roundRect(0,14,w,h-44,6);
 ctx.fill();
 ctx.strokeStyle=light?'rgba(45,44,30,0.08)':'rgba(255,255,255,0.055)';
 ctx.lineWidth=1;
 ctx.stroke();

 // Subtle octave C pitch reference lines (labels drawn on top after wing fades)
 const firstC=Math.ceil(lowest/12)*12;
 const octaveLines=[];
 for(let c=firstC;c<=highest;c+=12){
     const cy=y(c);
     if(cy<20||cy>h-36)continue;
     octaveLines.push([c,cy]);
     ctx.fillStyle=light?'rgba(45,44,30,0.065)':'rgba(237,236,225,0.05)';
     ctx.fillRect(0,Math.round(cy),w,1);
 }

 // Soft luminous light-curtain trailing behind the playhead
 if(px>0){
     const trailW=Math.min(px,scrubbing?108:84);
     const grad=ctx.createLinearGradient(px-trailW,0,px,0);
     grad.addColorStop(0,'rgba(233,206,128,0)');
     grad.addColorStop(0.7,scrubbing?(light?'rgba(131,107,38,0.08)':'rgba(233,206,128,0.07)'):(light?'rgba(131,107,38,0.045)':'rgba(233,206,128,0.04)'));
     grad.addColorStop(1,scrubbing?(light?'rgba(131,107,38,0.18)':'rgba(233,206,128,0.16)'):(light?'rgba(131,107,38,0.10)':'rgba(233,206,128,0.09)'));
     ctx.fillStyle=grad;
     ctx.fillRect(px-trailW,15,trailW,h-47);
 }

 // A-B practice loop band on the piano roll
 if(loopA !== null){
     const xa=x(loopA);
     if(loopActive && loopB !== null){
         const xb=x(loopB);
         const rx=Math.max(0,xa), rw=Math.min(w,xb)-rx;
         if(rw>0){
             ctx.fillStyle=light?'rgba(131,107,38,0.11)':'rgba(233,206,128,0.09)';
             ctx.fillRect(rx,15,rw,h-47);
         }
         ctx.strokeStyle=gold;ctx.lineWidth=1.5;ctx.globalAlpha=.85;
         if(xa>=0&&xa<=w){ctx.beginPath();ctx.moveTo(xa,15);ctx.lineTo(xa,h-32);ctx.stroke();}
         if(xb>=0&&xb<=w){ctx.beginPath();ctx.moveTo(xb,15);ctx.lineTo(xb,h-32);ctx.stroke();}
         ctx.fillStyle=gold;ctx.font='600 10px ui-monospace,monospace';
         if(xa>=0&&xa<=w-12)ctx.fillText('A',xa+4,12);
         if(xb>=12&&xb<=w)ctx.fillText('B',xb-10,12);
         ctx.globalAlpha=1;
     } else if(xa>=0&&xa<=w){
         ctx.strokeStyle=gold;ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.globalAlpha=.85;
         ctx.beginPath();ctx.moveTo(xa,15);ctx.lineTo(xa,h-32);ctx.stroke();
         ctx.setLineDash([]);
         ctx.fillStyle=gold;ctx.font='600 10px ui-monospace,monospace';
         ctx.fillText('A',xa+4,12);
         ctx.globalAlpha=1;
     }
 }

 // Measure barlines & numbers (thin out barlines gracefully when zoomed far out)
 ctx.font='11px monospace';
 let lastLabelRight=-Infinity, lastBarX=-Infinity;
 for(let i=0;i<measures;i++){const xx=x(bars[i]);if(xx<0)continue;if(xx>w)break;const lbl=piece.label(i).replace('m. ', '');const lw=ctx.measureText(lbl).width;const drewLabel=xx+4>=lastLabelRight+6&&xx+4+lw<=w-4;if(drewLabel){ctx.fillStyle=light?'#4b5450':'#647371';ctx.fillText(lbl,xx+4,h-12);lastLabelRight=xx+4+lw;}if(drewLabel||xx>=lastBarX+12){ctx.fillStyle=light?'rgba(30,44,42,.15)':'rgba(255,255,255,.065)';ctx.fillRect(xx,18,1,h-48);lastBarX=xx;}}

 // Voices: draw back-to-front (accompaniment/bass first, lead/solo voice 0 on top)
 // so shared pitches never hide the melody behind accompaniment notes.
 const activeSparks=[];
 for(let v=voices.length-1;v>=0;v--){
    const notes=voices[v];
    const group=groups[v];
    const color=palette[group%palette.length];
    const {rgb, bright}=colorRgb(color);
    const on=enabled[group];
    ctx.strokeStyle=ctx.fillStyle=color;
    for(const n of notes){
        const xx=x(n.t);
        if(xx>w+30) break;
        const xEnd=x(n.t+n.length);
        if(xEnd < -30) continue;
        const active=(running||scrubbing) && t>=n.t && t<n.t+n.length;
        const past=n.t+n.length<=t;
        const dotR=Math.min(piece.dotMax,3.7+Math.sqrt(n.length)*4.1)*curDotScale;
        const ribbonH=Math.max(3.0,Math.min(7.0,dotR*.88));
        const ribW=xEnd-xx;
        const ageSec=(running||scrubbing) ? (running ? nowSec-scoreSeconds(n.t) : Math.abs(nowSec-scoreSeconds(n.t))) : -1;

        n.pitches.forEach((pitch,i)=>{
            const yy=y(pitch);
            const lvl=n.levels?.[i] ?? n.level ?? .78;
            const depthBoost=0.88 + Math.min(1.1, lvl) * 0.18;
            const r=(active && on ? dotR*1.16 : dotR)*depthBoost;

            // Sheer tapering sustain ribbon (only for genuinely held notes; gently fades like acoustic decay)
            if(ribW > r*3.6){
                const rx0=Math.max(-6,xx + r*0.65);
                const rx1=Math.min(w+6,xEnd);
                const rw=rx1-rx0;
                if(rw>2){
                    const ry=yy-ribbonH/2;
                    const baseA=on ? (active ? .28 : past ? .10 : .19) : .04;
                    const ribGrad=ctx.createLinearGradient(rx0,0,rx1,0);
                    ribGrad.addColorStop(0,rgbaStr(rgb,baseA));
                    ribGrad.addColorStop(0.72,rgbaStr(rgb,baseA*0.68));
                    ribGrad.addColorStop(1,rgbaStr(rgb,baseA*0.20));
                    ctx.globalAlpha=1;
                    ctx.fillStyle=ribGrad;
                    ctx.beginPath();
                    ctx.roundRect(rx0,ry,rw,ribbonH,ribbonH/2);
                    ctx.fill();
                    // Luminous played segment up to the playhead
                    if(active && on && px>rx0){
                        const litW=Math.min(rx1,px)-rx0;
                        if(litW>1){
                            ctx.fillStyle=color;
                            ctx.globalAlpha=.48;
                            ctx.beginPath();
                            ctx.roundRect(rx0,ry,litW,ribbonH,ribbonH/2);
                            ctx.fill();
                        }
                    }
                    // Whisper-thin tapering top white sheen
                    if(on && rw>8){
                        const topGrad=ctx.createLinearGradient(rx0,0,rx1,0);
                        const ta=active ? .45 : past ? .08 : .24;
                        topGrad.addColorStop(0,`rgba(255,255,255,${ta})`);
                        topGrad.addColorStop(1,'rgba(255,255,255,0)');
                        ctx.globalAlpha=1;
                        ctx.fillStyle=topGrad;
                        ctx.fillRect(rx0+ribbonH*0.35,ry+0.5,Math.max(1,rw-ribbonH*0.7),0.85);
                    }
                }
            }

            // Native vector optical-glass note head
            const mode=active && on ? 'active' : (past ? 'past' : 'upcoming');
            const alpha=on ? (active ? 1 : past ? .44 : (.76 + Math.min(1, lvl) * .22)) : .12;
            drawNoteGem(ctx, xx, yy, r, rgb, bright, mode, light, alpha);

            if(canHover && on){
                const dNote=Math.hypot(hoverX-xx,hoverY-yy);
                if(dNote<=Math.max(11,r+5) && dNote<=hoverHitDist){
                    hoverHitDist=dNote;
                    hoverHit={xx,yy,r,pitch,group,color,beat:n.t};
                } else if(!hoverHit && ribW>r*3.6 && hoverX>=xx && hoverX<=xEnd && Math.abs(hoverY-yy)<=Math.max(6,ribbonH*0.8+2)){
                    hoverRibbonHit={xx,yy,r,pitch,group,color,beat:n.t};
                }
            }

            if(on && (active || (motionOk && ageSec>=0 && ageSec<0.44))){
                activeSparks.push([xx,yy,r,lvl,color,active,ageSec]);
            }
        });
    }
 }

 // Top pass: silky luminous radial bloom & gossamer expanding light ring on strike
 for(const [xx,yy,r,lvl,color,active,ageSec] of activeSparks){
     if(active){
         const glowR=r+10+lvl*12;
         const g=ctx.createRadialGradient(xx,yy,r*.2,xx,yy,glowR);
         g.addColorStop(0,color);
         g.addColorStop(1,'rgba(0,0,0,0)');
         ctx.globalAlpha=light ? .20 : .28;
         ctx.fillStyle=g;
         ctx.beginPath();ctx.arc(xx,yy,glowR,0,Math.PI*2);ctx.fill();
         // Brief translucent white sheen pulse right at note onset
         if(ageSec>=0 && ageSec<0.22){
             const k=1-ageSec/0.22;
             const pulseR=r*(0.9 + (1-k)*0.6);
             const pg=ctx.createRadialGradient(xx-r*0.2,yy-r*0.25,0,xx,yy,pulseR);
             pg.addColorStop(0,`rgba(255,255,255,${(k*k*(light?.65:.85)).toFixed(2)})`);
             pg.addColorStop(1,'rgba(255,255,255,0)');
             ctx.globalAlpha=1;
             ctx.fillStyle=pg;
             ctx.beginPath();ctx.arc(xx,yy,pulseR,0,Math.PI*2);ctx.fill();
         }
     }
     if(motionOk && ageSec>=0 && ageSec<0.44){
         const p=ageSec/0.44;
         const ease=1-(1-p)*(1-p);
         const ringR=r+ease*(12+lvl*10);
         ctx.globalAlpha=(1-p)*(1-p)*(light?.36:.50);
         ctx.strokeStyle=color;
         ctx.lineWidth=1.0*(1-p*0.35);
         ctx.beginPath();ctx.arc(xx,yy,ringR,0,Math.PI*2);ctx.stroke();
     }
 }

 // Soft left/right wing fade masks so notes glide smoothly in & out
 const bg=light?'236,240,242':'11,16,18';
 const fadeW=22;
 const leftFade=ctx.createLinearGradient(0,0,fadeW,0);
 leftFade.addColorStop(0,`rgba(${bg},0.92)`);
 leftFade.addColorStop(1,`rgba(${bg},0)`);
 ctx.globalAlpha=1;
 ctx.fillStyle=leftFade;
 ctx.fillRect(0,14,fadeW,h-44);
 const rightFade=ctx.createLinearGradient(w-fadeW,0,w,0);
 rightFade.addColorStop(0,`rgba(${bg},0)`);
 rightFade.addColorStop(1,`rgba(${bg},0.92)`);
 ctx.fillStyle=rightFade;
 ctx.fillRect(w-fadeW,14,fadeW,h-44);

 // Crisp octave C labels on top of the left fade
 ctx.font='10px ui-monospace,monospace';
 ctx.fillStyle=light?'rgba(75,84,80,0.52)':'rgba(168,180,176,0.44)';
 for(const [c,cy] of octaveLines){
     ctx.fillText('C'+(c/12-1),5,cy-3);
 }

 // Luminous playhead prism beam + soft bloom + faceted top diamond pip
 const headColor=scrubbing ? gold : (light ? '#2d2c1e' : '#f3eed8');
 const beamGlow=ctx.createLinearGradient(px-7,0,px+7,0);
 beamGlow.addColorStop(0,'rgba(233,206,128,0)');
 beamGlow.addColorStop(0.5,scrubbing?(light?'rgba(131,107,38,0.26)':'rgba(233,206,128,0.30)'):(light?'rgba(45,44,30,0.10)':'rgba(243,238,216,0.16)'));
 beamGlow.addColorStop(1,'rgba(233,206,128,0)');
 ctx.fillStyle=beamGlow;
 ctx.fillRect(px-7,15,14,h-47);
 ctx.globalAlpha=scrubbing ? .98 : (light ? .82 : .80);
 ctx.fillStyle=headColor;
 ctx.fillRect(px-.75,15,scrubbing?2:1.5,h-47);
 ctx.beginPath();
 ctx.moveTo(px,10.5);ctx.lineTo(px+4,15);ctx.lineTo(px,19.5);ctx.lineTo(px-4,15);ctx.closePath();
 ctx.fill();
 ctx.globalAlpha=light?.35:.65;
 ctx.fillStyle='#ffffff';
 ctx.beginPath();
 ctx.moveTo(px,11.6);ctx.lineTo(px+1.8,14.8);ctx.lineTo(px,14.8);ctx.lineTo(px-2.2,14.8);ctx.closePath();
 ctx.fill();
 ctx.globalAlpha=1;

 // Hover inspection crosshair, note highlight ring, and frosted floating pill
 if(canHover){
     const hit=hoverHit||hoverRibbonHit;
     const hx=hit?hit.xx:hoverX;
     ctx.fillStyle=light?'rgba(45,44,30,0.09)':'rgba(255,255,255,0.08)';
     ctx.fillRect(Math.round(hx),15,1,h-47);

     let label, dotColor=null, targetX=hoverX, targetY=hoverY;
     if(hit){
         targetX=hit.xx; targetY=hit.yy; dotColor=hit.color;
         ctx.strokeStyle=hit.color;
         ctx.lineWidth=1.5;
         ctx.globalAlpha=.82;
         ctx.beginPath();ctx.arc(hit.xx,hit.yy,hit.r+3.2,0,Math.PI*2);ctx.stroke();
         ctx.strokeStyle='#ffffff';
         ctx.lineWidth=0.8;
         ctx.globalAlpha=light?.55:.45;
         ctx.beginPath();ctx.arc(hit.xx,hit.yy,hit.r+1.6,0,Math.PI*2);ctx.stroke();
         ctx.globalAlpha=1;
         const pName=pitchNameAt(hit.pitch,hit.beat);
         const vName=names.length>1?names[hit.group]:'';
         label=[pName,vName,formatBeatTag(hit.beat)].filter(Boolean).join(' · ');
     } else {
         const hBeat=Math.max(0,Math.min(totalBeats,left+((hoverX-12)/Math.max(1,w-24))*span));
         const hPitch=Math.max(21,Math.min(108,Math.round(lowest+((h-44-hoverY)/Math.max(1,h-80))*(highest-lowest||1))));
         label=pitchNameAt(hPitch,hBeat)+' · '+formatBeatTag(hBeat);
     }

     ctx.font='500 11px "Instrument Sans",system-ui,sans-serif';
     const tw=ctx.measureText(label).width;
     const padL=dotColor?20:10, padR=10;
     const pillW=tw+padL+padR, pillH=22;
     let bx=targetX-pillW/2;
     let by=targetY-(hit?hit.r+pillH+8:pillH+10);
     if(by<18) by=targetY+(hit?hit.r+10:14);
     const maxX=(by<48 && zoomWrap)?Math.max(8,w-pillW-116):w-pillW-8;
     bx=Math.max(8,Math.min(maxX,bx));
     by=Math.max(18,Math.min(h-32-pillH,by));

     ctx.globalAlpha=hit?1:.88;
     ctx.fillStyle=light?'rgba(248,250,250,0.93)':'rgba(17,26,28,0.93)';
     ctx.strokeStyle=light?'rgba(45,44,30,0.15)':'rgba(255,255,255,0.15)';
     ctx.lineWidth=1;
     ctx.beginPath();
     ctx.roundRect(bx,by,pillW,pillH,11);
     ctx.fill();
     ctx.stroke();
     if(dotColor){
         ctx.fillStyle=dotColor;
         ctx.beginPath();ctx.arc(bx+11,by+pillH/2,3.4,0,Math.PI*2);ctx.fill();
     }
     ctx.fillStyle=light?'#2d2c1e':'#edece1';
     ctx.textBaseline='middle';
     ctx.fillText(label,bx+padL,by+pillH/2+0.5);
     ctx.textBaseline='alphabetic';
     ctx.globalAlpha=1;
 }
}

// Click to seek; click-and-drag the roll left/right to scrub live audio forward/backward
// (with Pointer Lock for infinite scrubbing); Shift-drag to set an A-B loop.
function beatFromClientX(clientX, leftOverride, spanOverride) {
    const rect = canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const span = spanOverride ?? viewSpan;
    const left = leftOverride ?? viewLeft;
    const w = rect.width || viewW;
    return Math.max(0, Math.min(totalBeats, left + ((lx - 12) / Math.max(1, w - 24)) * span));
}
function releasePointerLock() {
    if (document.pointerLockElement === canvas) {
        try { document.exitPointerLock(); } catch {}
    }
}
canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType !== 'touch') return;
    canvas.setPointerCapture(e.pointerId);
    hoverActive = false;
    if (e.pointerType === 'touch') {
        touchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (touchPointers.size === 2) {
            const [p1, p2] = [...touchPointers.values()];
            pinchStartDist = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
            pinchStartZoom = zoom;
            pinching = true;
            scrubbing = false;
            scrubMoved = false;
            canvas.classList.remove('is-scrubbing');
            return;
        }
    }
    const rect = canvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const clickedBeat = beatFromClientX(e.clientX);

    if (e.shiftKey) {
        shiftLoopDrag = true;
        shiftAnchorBeat = clickedBeat;
        const [a, b] = snapRangeToMeasures(clickedBeat, clickedBeat);
        setLoop(a, b);
        return;
    }

    const curPos = position();
    scrubWasRunning = running;
    scrubPointerType = e.pointerType || 'mouse';
    scrubbing = true;
    scrubMoved = false;
    scrubWasLocked = false;
    scrubStartX = lx;
    scrubPrevX = lx;
    scrubBeat = curPos;
    scrubClickBeat = clickedBeat;
    canvas.classList.add('is-scrubbing');
    piece.onPlay?.();
    // Warm up real instrument samples immediately so scrubbing plays live audio.
    prepareInstrument().catch(() => {});
});
canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' && touchPointers.has(e.pointerId)) {
        touchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinching && touchPointers.size >= 2) {
            const [p1, p2] = [...touchPointers.values()];
            const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            if (dist > 0 && pinchStartDist > 0) {
                setZoom(pinchStartZoom * (dist / pinchStartDist));
            }
            return;
        }
    }
    if (pinching) return;
    if (shiftLoopDrag) {
        const curBeat = beatFromClientX(e.clientX);
        const [a, b] = snapRangeToMeasures(shiftAnchorBeat, curBeat);
        setLoop(a, b);
        return;
    }
    if (!scrubbing) {
        if (e.pointerType !== 'touch') {
            const rect = canvas.getBoundingClientRect();
            hoverX = e.clientX - rect.left;
            hoverY = e.clientY - rect.top;
            hoverActive = true;
            if (!running) render();
        }
        return;
    }
    const rect = canvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const w = Math.max(1, rect.width - 24);
    const isLocked = document.pointerLockElement === canvas;

    if (!scrubMoved) {
        const delta0 = isLocked ? e.movementX : (lx - scrubStartX);
        if (Math.abs(delta0) < 4) return;
        scrubBeat = position();
        scrubMoved = true;
        if (running) stop();
        offset = scrubBeat;
        scrubPrevX = lx;
        // Capture mouse via Pointer Lock so the user can scrub indefinitely past screen edges.
        if (scrubPointerType === 'mouse' && !isLocked && canvas.requestPointerLock) {
            try {
                const req = canvas.requestPointerLock();
                if (req && typeof req.catch === 'function') req.catch(() => {});
            } catch {}
        }
        render();
        return;
    }

    // Skip the single transition frame when Pointer Lock engages to avoid OS synthetic jump.
    if (isLocked !== scrubWasLocked) {
        scrubWasLocked = isLocked;
        scrubPrevX = lx;
        return;
    }

    const dx = isLocked ? e.movementX : (lx - scrubPrevX);
    scrubPrevX = lx;
    if (!dx || Math.abs(dx) > 300) return;

    // Grab-the-roll physics: dragging left pulls future notes into the playhead (forward),
    // dragging right pulls past notes back across the playhead (backward).
    const prevBeat = scrubBeat;
    const nextBeat = Math.max(0, Math.min(totalBeats, prevBeat - (dx / w) * viewSpan));
    scrubBeat = nextBeat;
    offset = nextBeat;

    scrubSoundBetween(prevBeat, nextBeat);
    render();
});
canvas.addEventListener('pointerleave', () => {
    if (!hoverActive) return;
    hoverActive = false;
    if (!running) render();
});
canvas.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.altKey) return;
    e.preventDefault();
    const factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.08 : 0.004));
    setZoom(zoom * factor);
}, { passive: false });
function finishCanvasPointer(e) {
    if (e && e.pointerId !== undefined) touchPointers.delete(e.pointerId);
    if (pinching) {
        if (touchPointers.size < 2) pinching = false;
        return;
    }
    if (shiftLoopDrag) {
        shiftLoopDrag = false;
        if (loopActive && loopA !== null) {
            change(() => { offset = loopA; });
        }
        return;
    }
    if (!scrubbing) return;
    const wasMoved = scrubMoved;
    const shouldResume = scrubWasRunning;
    const targetBeat = wasMoved ? scrubBeat : scrubClickBeat;
    scrubbing = false;
    scrubMoved = false;
    scrubWasLocked = false;
    canvas.classList.remove('is-scrubbing');
    releasePointerLock();

    if (wasMoved) {
        offset = targetBeat;
        if (shouldResume && offset < totalBeats) {
            schedule();
        } else {
            play.textContent = offset >= totalBeats ? 'Replay' : 'Play';
            render();
        }
    } else {
        // Simple click: jump directly to clicked beat (and audition chord if paused)
        change(() => { offset = targetBeat; });
        if (!shouldResume) {
            scrubSoundBetween(Math.max(0, targetBeat - 0.04), targetBeat + 0.04);
        }
    }
}
canvas.addEventListener('pointerup', finishCanvasPointer);
canvas.addEventListener('pointercancel', finishCanvasPointer);
window.addEventListener('pointerup', finishCanvasPointer);
window.addEventListener('blur', () => { touchPointers.clear(); pinching = false; hoverActive = false; finishCanvasPointer(); });
document.addEventListener('pointerlockchange', () => {
    if (scrubbing && document.pointerLockElement !== canvas) {
        scrubWasLocked = false;
    }
});
function animate(){
    raf=null;
    render();
    if(running) raf=requestAnimationFrame(animate);
}
new ResizeObserver(() => { updateZoomUI(); render(); }).observe(canvas);
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
window.addEventListener('pagehide', stop);
document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'A'].includes(e.target.tagName)) return;
    if (e.key === ' ') {
        e.preventDefault();
        play.click();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const cur = position();
        let target;
        if (measures) {
            const idx = Math.max(0, bars.findLastIndex(b => b <= cur + 0.01));
            const next = Math.max(0, Math.min(measures - 1, idx + dir));
            target = bars[next];
        } else {
            target = Math.max(0, Math.min(totalBeats, scoreBeat(scoreSeconds(cur) + dir * 5)));
        }
        change(() => { offset = target; });
    } else if (e.key === '[') {
        e.preventDefault();
        const cur = position();
        const a = measures ? bars[measureIndexAt(cur)] : cur;
        if (loopB !== null && loopB > a) setLoop(a, loopB);
        else { loopA = a; loopB = null; loopActive = false; updateLoopUI(); render(); }
    } else if (e.key === ']') {
        e.preventDefault();
        const cur = position();
        const anchor = loopA !== null ? loopA : 0;
        const [a, b] = snapRangeToMeasures(anchor, cur);
        setLoop(a, b);
    } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        if (loopActive || loopA !== null) clearLoop();
        else if (loopBtn) loopBtn.click();
    } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom(zoom * 1.45);
    } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setZoom(zoom / 1.45);
    } else if (e.key === '0') {
        e.preventDefault();
        setZoom(1);
    }
});
render();

return {
    change,
    stop,
    seekTo: beat => change(() => { offset = beat; }),
    setLoopBeats: (a, b) => setLoop(a, b),
    getState: () => {
        const beat = Math.max(0, position());
        return {beat, seconds: scoreSeconds(beat), loopA, loopB, loopActive, zoom};
    },
    isRunning: () => running,
};
}
