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
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),play=document.querySelector('#play'),seek=document.querySelector('#seek'),speed=document.querySelector('#speed'),bar=document.querySelector('#bar');
seek.max = totalBeats;

function scoreSeconds(beat) {
    const segment = tempoMap.findLast(entry => entry.beat <= beat) ?? tempoMap[0];
    return segment.seconds + (beat - segment.beat) * segment.secondsPerBeat;
}
function scoreBeat(seconds) {
    const segment = tempoMap.findLast(entry => entry.seconds <= seconds) ?? tempoMap[0];
    return segment.beat + (seconds - segment.seconds) / segment.secondsPerBeat;
}

let audio, master, clock, outputs;
function connectOutputs(context) {
    // Soft limiting prevents dense multi-voice chords from clipping.
    const limiter = context.createDynamicsCompressor();
    limiter.connect(context.destination);
    master = context.createGain();
    master.gain.value = piece.gain;
    master.connect(limiter);
    if (!piece.seating) return;
    // Keep the players distinct on headphones.
    outputs = {};
    for (const [instrument, pan] of Object.entries(piece.seating)) {
        const seat = context.createStereoPanner();
        seat.pan.value = pan;
        seat.connect(master);
        outputs[instrument] = seat;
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
let prepPromise = null;

async function prepareInstrument() {
    if (!audio) {
        audio = new AudioContext();
        connectOutputs(audio);
    }
    await audio.resume();
    if (samples.size) return;
    if (prepPromise) return prepPromise;
    prepPromise = (async () => {
        const neededBanks = new Set(instruments.map(instrument => libraryFor[instrument]));
        await Promise.all([...neededBanks].map(loadBank));
        const decoded = new Map();
        const notes = new Map();
        for (const [voice, part] of voices.entries()) {
            const instrument = instruments[voice];
            const bank = banks[libraryFor[instrument]][instrument];
            const roots = Object.keys(bank).map(Number);
            for (const pitch of new Set(part.flatMap(n => n.pitches))) {
                const root = roots.reduce((best, r) => Math.abs(pitch-r) < Math.abs(pitch-best) ? r : best);
                const key = instrument + root;
                const sample = bank[root];
                if (!decoded.has(key)) {
                    const bytes = Uint8Array.from(atob(sample.data || sample), char => char.charCodeAt(0));
                    decoded.set(key, audio.decodeAudioData(bytes.buffer));
                }
                notes.set(instrument + pitch, {key, root, loopStart:sample.loopStart, loopEnd:sample.loopEnd});
            }
        }
        await Promise.all(decoded.values());
        for (const [key, note] of notes) {
            samples.set(key, {...note, buffer: await decoded.get(note.key)});
        }
    })().finally(() => { prepPromise = null; });
    return prepPromise;
}

// Join adjacent pitches of a bowed phrase.
function bowOverlap(left, right, voice) {
    if (!left || !right || !piece.legato?.(voice, right)) return 0;
    if (left.pitches.length !== 1 || right.pitches.length !== 1 ||
        left.pitches[0] === right.pitches[0]) return 0;
    // The MIDI engraving leaves gaps of up to one tick around ornaments.
    if (Math.abs(right.t - left.t - left.length) > .003) return 0;
    const beatsPerSecond = piece.bpm / 60 * playbackSpeed;
    return Math.min(.07, left.length / beatsPerSecond / 3, right.length / beatsPerSecond / 3);
}

function sound(pitch, when, duration, age, instrument, level, fadeIn, fadeOut) {
    const sample = samples.get(instrument + pitch);
    const source = audio.createBufferSource();
    source.buffer = sample.buffer;
    const transpose = 2 ** ((pitch - sample.root) / 12);
    source.playbackRate.value = transpose;
    // A connected bow is already sounding. Enter at the recorded sustain.
    let skip = age * transpose + (fadeIn ? sample.loopStart : 0);
    if (sample.loopEnd > sample.loopStart) {
        source.loop = true;
        source.loopStart = sample.loopStart;
        source.loopEnd = sample.loopEnd;
        if (skip >= source.loopEnd) {
            skip = source.loopStart + (skip - source.loopStart) % (source.loopEnd - source.loopStart);
        }
    } else if (skip >= source.buffer.duration) return;
    const envelope = audio.createGain();
    const end = when + duration;
    const releaseSeconds = fadeOut || (instrument === 'harpsichord' ? .075 : instrument === 'piano' ? .22 : .14);
    const attack = Math.min(duration, fadeIn && age < .001 ? fadeIn : .004);
    envelope.gain.setValueAtTime(0, when);
    if (fadeIn) envelope.gain.linearRampToValueAtTime(level * Math.SQRT1_2, when + attack / 2);
    envelope.gain.linearRampToValueAtTime(level, when + attack);
    envelope.gain.setValueAtTime(level, end);
    if (fadeOut) {
        envelope.gain.linearRampToValueAtTime(level * Math.SQRT1_2, end + releaseSeconds / 2);
        envelope.gain.linearRampToValueAtTime(0, end + releaseSeconds);
    } else {
        envelope.gain.exponentialRampToValueAtTime(.0001, end + releaseSeconds);
    }
    source.connect(envelope).connect(outputs?.[instrument] || master);
    const note = {source, envelope};
    playing.add(note);
    source.onended = () => {
        playing.delete(note);
        source.disconnect();
        envelope.disconnect();
    };
    source.start(when, skip);
    source.stop(end + releaseSeconds + .01);
}

function position() {
    if (scrubbing && scrubMoved) return scrubBeat;
    if (!running) return offset;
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
        if (loopActive) { clearLoop(); return; }
        const cur = position();
        if (loopA === null) {
            loopA = measures ? bars[measureIndexAt(cur)] : cur;
            loopB = null;
            updateLoopUI();
            render();
        } else {
            const [a, b] = snapRangeToMeasures(loopA, cur);
            if (b - a < 0.05) { clearLoop(); return; }
            setLoop(a, b);
            change(() => { offset = loopA; });
        }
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
            const fadeIn = bowOverlap(notes[index - 1], n, voice);
            const fadeOut = bowOverlap(n, notes[index + 1], voice);
            for (let k = 0; k < n.pitches.length; k++) {
                sound(n.pitches[k], when, duration, when - onset, instruments[voice], n.levels?.[k] ?? n.level ?? 1, fadeIn, fadeOut);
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
    playing.forEach(release);
    play.textContent = offset >= totalBeats ? 'Replay' : 'Play';
    render();
}

function schedule() {
    start = audio.currentTime + .025;
    startSeconds = scoreSeconds(offset);
    playbackSpeed = Number(speed.value);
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

play.onclick = async () => {
    if (running) { stop(); return; }
    const id = ++playRequest;
    play.disabled = true;
    play.textContent = 'Loading…';
    try {
        await prepareInstrument();
        if (id !== playRequest) return;
        document.querySelector('#status').textContent = '';
    } catch (error) {
        if (id === playRequest) {
            play.textContent = 'Retry';
            document.querySelector('#status').textContent = 'Instrument samples could not be loaded. Please try again.';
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
seek.oninput=()=>{const target=Number(seek.value);change(()=>offset=target);};speed.onchange=()=>change();
names.forEach((name,v)=>{const b=document.createElement('button'),dot=document.createElement('i');dot.style.background=`light-dark(${lightColors[v % lightColors.length]}, ${colors[v % colors.length]})`;b.append(dot,name);b.setAttribute('aria-pressed','true');b.title='Toggle '+name.toLowerCase()+' voice';b.onclick=()=>change(()=>{enabled[v]=!enabled[v];b.setAttribute('aria-pressed',enabled[v])});document.querySelector('.voices').append(b)});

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

// Pre-rendered translucent Fresnel optical-crystal sprites per voice color (upcoming, active, past).
// Uses layered opacity & smooth glass curves instead of heavy opaque fills so overlapping notes glow airily.
function parseHex(hex) {
    let s = hex.replace('#', '');
    if (s.length === 3) s = s[0]+s[0]+s[1]+s[1]+s[2]+s[2];
    const n = parseInt(s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbaStr(rgb, a = 1) {
    return a >= 1 ? `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` : `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
}
function mixRgb(rgb, target, amt) {
    return [
        Math.round(rgb[0] + (target[0] - rgb[0]) * amt),
        Math.round(rgb[1] + (target[1] - rgb[1]) * amt),
        Math.round(rgb[2] + (target[2] - rgb[2]) * amt),
    ];
}

const jewelCache = new Map();
const JEWEL_BOX = 128;
const JEWEL_R = 36; // high-res analytical glass orb (72px diameter) for silky anti-aliasing at any scale
function getJewelSprite(hex, mode, light) {
    const key = hex + '|' + mode + '|' + (light ? 1 : 0);
    if (jewelCache.has(key)) return jewelCache.get(key);
    const c = document.createElement('canvas');
    c.width = c.height = JEWEL_BOX;
    const g = c.getContext('2d');
    const cx = JEWEL_BOX / 2, cy = JEWEL_BOX / 2, r = JEWEL_R;
    const rgb = parseHex(hex);
    const white = [255, 254, 250];
    const bright = mixRgb(rgb, white, 0.48);
    const deep = mixRgb(rgb, light ? [30, 28, 20] : [6, 10, 12], 0.35);
    const active = mode === 'active';
    const past = mode === 'past';

    // 1. Feather-light ambient aura (no heavy dark drop shadow)
    if (active) {
        const aura = g.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.65);
        aura.addColorStop(0, rgbaStr(bright, light ? 0.36 : 0.46));
        aura.addColorStop(0.55, rgbaStr(rgb, light ? 0.14 : 0.20));
        aura.addColorStop(1, rgbaStr(rgb, 0));
        g.fillStyle = aura;
        g.beginPath();
        g.arc(cx, cy, r * 1.65, 0, Math.PI * 2);
        g.fill();
    } else if (!past) {
        const lift = g.createRadialGradient(cx + r * 0.06, cy + r * 0.12, r * 0.5, cx + r * 0.06, cy + r * 0.12, r * 1.24);
        lift.addColorStop(0, rgbaStr(light ? deep : rgb, light ? 0.16 : 0.18));
        lift.addColorStop(1, rgbaStr(light ? deep : rgb, 0));
        g.fillStyle = lift;
        g.beginPath();
        g.arc(cx + r * 0.06, cy + r * 0.12, r * 1.24, 0, Math.PI * 2);
        g.fill();
    }

    // 2. Clip inside smooth crystal circle for translucent Fresnel optics
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();

    // Fresnel glass body: sheer/transparent in the middle, luminous color concentrating toward the rim
    const body = g.createRadialGradient(cx - r * 0.10, cy - r * 0.10, r * 0.05, cx, cy, r);
    if (active) {
        // Ignites softly from inside with milky-white tinted light
        body.addColorStop(0, rgbaStr(white, light ? 0.84 : 0.90));
        body.addColorStop(0.38, rgbaStr(bright, light ? 0.72 : 0.76));
        body.addColorStop(0.80, rgbaStr(rgb, light ? 0.88 : 0.86));
        body.addColorStop(1, rgbaStr(bright, 0.96));
    } else if (past) {
        // Quiet frosted glass receding softly
        body.addColorStop(0, rgbaStr(rgb, light ? 0.08 : 0.07));
        body.addColorStop(0.68, rgbaStr(rgb, light ? 0.18 : 0.16));
        body.addColorStop(1, rgbaStr(rgb, light ? 0.42 : 0.36));
    } else {
        // Weightless translucent colored crystal (stage breathes right through the center)
        body.addColorStop(0, rgbaStr(bright, light ? 0.18 : 0.14));
        body.addColorStop(0.50, rgbaStr(rgb, light ? 0.34 : 0.28));
        body.addColorStop(0.84, rgbaStr(rgb, light ? 0.72 : 0.66));
        body.addColorStop(1, rgbaStr(light ? deep : bright, light ? 0.84 : 0.86));
    }
    g.fillStyle = body;
    g.fillRect(cx - r - 1, cy - r - 1, r * 2 + 2, r * 2 + 2);

    // 3. Soft internal caustic refraction pooled in the lower-right interior (pure opacity glow)
    if (!past) {
        const caust = g.createRadialGradient(cx + r * 0.30, cy + r * 0.34, 0, cx + r * 0.30, cy + r * 0.34, r * 0.68);
        caust.addColorStop(0, rgbaStr(light ? white : bright, active ? 0.65 : (light ? 0.52 : 0.46)));
        caust.addColorStop(0.55, rgbaStr(bright, active ? 0.25 : 0.16));
        caust.addColorStop(1, rgbaStr(bright, 0));
        g.fillStyle = caust;
        g.beginPath();
        g.arc(cx + r * 0.30, cy + r * 0.34, r * 0.68, 0, Math.PI * 2);
        g.fill();
    }

    // 4. Curved upper-left glass meniscus sheen (pure white opacity — airy, modern optical reflection)
    g.save();
    g.translate(cx - r * 0.18, cy - r * 0.30);
    g.rotate(-Math.PI * 0.20);
    const sheenAlpha = active ? 0.76 : past ? 0.24 : (light ? 0.72 : 0.56);
    const sheen = g.createLinearGradient(0, -r * 0.30, 0, r * 0.26);
    sheen.addColorStop(0, `rgba(255,255,255,${sheenAlpha})`);
    sheen.addColorStop(0.55, `rgba(255,255,255,${(sheenAlpha * 0.26).toFixed(2)})`);
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen;
    g.beginPath();
    g.ellipse(0, 0, r * 0.52, r * 0.27, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // 5. Crisp hairline Fresnel glass rim (pure light opacity, zero heavy dark outline)
    const rim = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rim.addColorStop(0, `rgba(255,255,255,${active ? 0.95 : past ? 0.28 : (light ? 0.85 : 0.78)})`);
    rim.addColorStop(0.45, rgbaStr(rgb, active ? 0.55 : past ? 0.18 : 0.36));
    rim.addColorStop(0.80, rgbaStr(light ? deep : rgb, active ? 0.65 : past ? 0.22 : (light ? 0.48 : 0.45)));
    rim.addColorStop(1, rgbaStr(light ? white : bright, active ? 0.90 : past ? 0.24 : 0.68));
    g.strokeStyle = rim;
    g.lineWidth = active ? 2.4 : 1.9;
    g.beginPath();
    g.arc(cx, cy, r - 1.1, 0, Math.PI * 2);
    g.stroke();

    // Delicate top-left outer specular glint arc hugging the glass rim
    if (!past) {
        const arcGrad = g.createLinearGradient(cx - r * 0.85, cy - r * 0.15, cx + r * 0.15, cy - r * 0.85);
        arcGrad.addColorStop(0, 'rgba(255,255,255,0)');
        arcGrad.addColorStop(0.48, `rgba(255,255,255,${active ? 0.98 : (light ? 0.92 : 0.84)})`);
        arcGrad.addColorStop(1, 'rgba(255,255,255,0)');
        g.strokeStyle = arcGrad;
        g.lineWidth = 2.2;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(cx, cy, r - 1.8, -Math.PI * 0.90, -Math.PI * 0.26);
        g.stroke();
    }

    g.restore(); // end crystal circle clip

    jewelCache.set(key, c);
    return c;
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
 if(document.activeElement!==seek||running||scrubbing)seek.value=t;showMeasure(t);lens?.draw(t,enabled);
 const w=canvas.clientWidth,h=canvas.clientHeight,d=devicePixelRatio||1;if(!w||!h)return;if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 const light=document.documentElement.dataset.theme==='light';
 const palette=light?lightColors:colors;
 const gold=light?'#836b26':'#e9ce80';
 const span=w<600?piece.span/2:piece.span;
 const left=Math.max(0,Math.min(totalBeats-span,t-span*.38));
 viewLeft=left; viewSpan=span; viewW=w;
 const x=b=>12+(b-left)*(w-24)/span,y=p=>h-44-(p-lowest)*(h-80)/(highest-lowest||1);
 const px=x(t);
 const nowSec=scoreSeconds(t);
 const motionOk=!reducedMotion?.matches;

 // Atmospheric stage backdrop (subtle recessed depth gradient + hairline inset rim)
 const stageGrad=ctx.createLinearGradient(0,14,0,h-30);
 if(light){
     stageGrad.addColorStop(0,'rgba(45,44,30,0.045)');
     stageGrad.addColorStop(0.48,'rgba(255,255,255,0.24)');
     stageGrad.addColorStop(1,'rgba(45,44,30,0.055)');
 } else {
     stageGrad.addColorStop(0,'rgba(0,0,0,0.26)');
     stageGrad.addColorStop(0.48,'rgba(36,52,52,0.17)');
     stageGrad.addColorStop(1,'rgba(0,0,0,0.32)');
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

 // Measure barlines & numbers
 ctx.font='11px monospace';
 let lastLabelRight=-Infinity;
 for(let i=0;i<measures;i++){const xx=x(bars[i]);if(xx<0)continue;if(xx>w)break;const lbl=piece.label(i).replace('m. ', '');const lw=ctx.measureText(lbl).width;if(xx+4>=lastLabelRight+6){ctx.fillStyle=light?'#4b5450':'#647371';ctx.fillText(lbl,xx+4,h-12);lastLabelRight=xx+4+lw;}ctx.fillStyle=light?'rgba(30,44,42,.15)':'rgba(255,255,255,.065)';ctx.fillRect(xx,18,1,h-48)}

 // Voices: beveled glass sustain ribbons, smooth phrase curves, 3D lit jewel heads, and strike ripples
 const activeSparks=[];
 voices.forEach((notes,v)=>{
    const group=groups[v];
    const color=palette[group%palette.length];
    const on=enabled[group];
    const spriteUp=getJewelSprite(color,'upcoming',light);
    const spriteAct=getJewelSprite(color,'active',light);
    const spritePast=getJewelSprite(color,'past',light);
    ctx.strokeStyle=ctx.fillStyle=color;
    let prev;
    for(const n of notes){
        const xx=x(n.t);
        if(xx>w+30) break;
        const xEnd=x(n.t+n.length);
        if(xEnd < -30){ prev=n; continue; }
        const active=(running||scrubbing) && t>=n.t && t<n.t+n.length;
        const past=n.t+n.length<=t;
        const dotR=Math.min(piece.dotMax,3.7+Math.sqrt(n.length)*4.1)*piece.dotScale;
        const ribbonH=Math.max(3.2,Math.min(7.5,dotR*.92));
        const ribW=xEnd-xx;
        const ageSec=(running||scrubbing) ? (running ? nowSec-scoreSeconds(n.t) : Math.abs(nowSec-scoreSeconds(n.t))) : -1;

        n.pitches.forEach((pitch,i)=>{
            const yy=y(pitch);
            const lvl=n.levels?.[i] ?? n.level ?? .78;
            const depthBoost=0.86 + Math.min(1.1, lvl) * 0.20;

            // Smooth S-curve connector between adjacent voice notes (spans [prev.t, n.t])
            if(prev && Math.abs(prev.t+prev.length-n.t)<.004){
                const px0=x(prev.t);
                const py0=y(prev.pitches[Math.min(i,prev.pitches.length-1)]);
                const mx=(px0+xx)/2;
                const connPast=n.t<=t;
                const connActive=(running||scrubbing) && t>=prev.t && t<n.t;
                ctx.strokeStyle=color;
                ctx.lineWidth=connActive?2.0:1.3;
                ctx.globalAlpha=on ? (connActive ? .72 : connPast ? .18 : .42) : .07;
                ctx.beginPath();
                ctx.moveTo(px0,py0);
                ctx.bezierCurveTo(mx,py0,mx,yy,xx,yy);
                ctx.stroke();
            }

            // Sheer translucent glass sustain ribbon (airy opacity, no heavy cast bar)
            if(ribW > dotR*1.15){
                const rx0=Math.max(-6,xx);
                const rx1=Math.min(w+6,xEnd);
                const rw=rx1-rx0;
                if(rw>1){
                    const ry=yy-ribbonH/2;
                    // Airy translucent body
                    ctx.fillStyle=color;
                    ctx.globalAlpha=on ? (active ? .26 : past ? .10 : .17) : .04;
                    ctx.beginPath();
                    ctx.roundRect(rx0,ry,rw,ribbonH,ribbonH/2);
                    ctx.fill();
                    // Luminous played segment up to the playhead
                    if(active && on && px>rx0){
                        const litW=Math.min(rx1,px)-rx0;
                        if(litW>1){
                            ctx.globalAlpha=.54;
                            ctx.beginPath();
                            ctx.roundRect(rx0,ry,litW,ribbonH,ribbonH/2);
                            ctx.fill();
                        }
                    }
                    // Whisper-thin top glass highlight & subtle refractive outline
                    if(on && rw>4){
                        ctx.globalAlpha=active ? .50 : past ? .12 : .28;
                        ctx.fillStyle='#ffffff';
                        ctx.fillRect(rx0+ribbonH*0.4,ry+0.5,Math.max(1,rw-ribbonH*0.8),0.9);
                        ctx.strokeStyle=color;
                        ctx.lineWidth=0.75;
                        ctx.globalAlpha=active ? .55 : past ? .14 : .30;
                        ctx.beginPath();
                        ctx.roundRect(rx0+0.35,ry+0.35,rw-0.7,ribbonH-0.7,ribbonH/2);
                        ctx.stroke();
                    }
                }
            }

            // Translucent Fresnel glass note head (scaled subtly by dynamic level for depth)
            const r=(active && on ? dotR*1.18 : dotR)*depthBoost;
            const sprite=active && on ? spriteAct : (past ? spritePast : spriteUp);
            const drawSize=(JEWEL_BOX / JEWEL_R) * r;
            ctx.globalAlpha=on ? (active ? 1 : past ? .52 : (.78 + Math.min(1, lvl) * .22)) : .12;
            ctx.drawImage(sprite, xx - drawSize/2, yy - drawSize/2, drawSize, drawSize);

            if(on && (active || (motionOk && ageSec>=0 && ageSec<0.44))){
                activeSparks.push([xx,yy,r,lvl,color,active,ageSec]);
            }
        });
        prev=n;
    }
 });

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
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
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
    if (shiftLoopDrag) {
        const curBeat = beatFromClientX(e.clientX);
        const [a, b] = snapRangeToMeasures(shiftAnchorBeat, curBeat);
        setLoop(a, b);
        return;
    }
    if (!scrubbing) return;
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
function finishCanvasPointer() {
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
window.addEventListener('blur', finishCanvasPointer);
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
new ResizeObserver(render).observe(canvas);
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
    }
});
render();

return {change, stop, seekTo: beat => change(() => { offset = beat; }), isRunning: () => running};
}
