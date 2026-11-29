// Musical voicing and gentle phrasing for flat-velocity solo piano scores.
// Scores that already contain dynamic velocity variation (e.g. expressive MIDI,
// ASAP performances, or multi-instrument Bach ensemble scores) are left untouched.
function computePianoLevels(movement) {
    const notes = movement?.notes;
    if (!notes || !notes.length) return [];

    // Leave non-piano / custom ensemble mixes (organ, cello, strings, Brandenburg) untouched.
    const insts = movement.voices?.instruments;
    if (insts && insts.some((inst) => inst !== 'piano')) {
        return notes.map((n) => (n[4] ?? 82) / 100);
    }

    // Check whether the score already carries meaningful velocity dynamics.
    let minV = Infinity, maxV = -Infinity, explicitCount = 0;
    for (let i = 0; i < notes.length; i++) {
        const v = notes[i][4];
        if (typeof v === 'number' && Number.isFinite(v)) {
            explicitCount++;
            if (v < minV) minV = v;
            if (v > maxV) maxV = v;
        }
    }
    if (explicitCount >= notes.length * 0.5 && (maxV - minV) >= 6) {
        return notes.map((n) => (n[4] ?? 82) / 100);
    }

    // Determine upper hand (highest mean pitch). For single-hand files, split at middle C (60).
    const handStats = new Map();
    for (let i = 0; i < notes.length; i++) {
        const h = notes[i][3];
        let st = handStats.get(h);
        if (!st) { st = { sum: 0, count: 0 }; handStats.set(h, st); }
        st.sum += notes[i][1];
        st.count++;
    }
    let upperHand = null;
    if (handStats.size >= 2) {
        let bestMean = -Infinity;
        for (const [h, st] of handStats) {
            const m = st.sum / st.count;
            if (m > bestMean) { bestMean = m; upperHand = h; }
        }
    }
    const isUpper = (pitch, hand) => (upperHand !== null ? hand === upperHand : pitch >= 60);

    // Group near-simultaneous onsets (20ms buckets) to distinguish top melody, inner harmony, and bass root.
    const buckets = new Map();
    for (let i = 0; i < notes.length; i++) {
        const [sec, pitch, , hand] = notes[i];
        const b = Math.round(sec * 50);
        let info = buckets.get(b);
        if (!info) {
            info = { topAll: -Infinity, botAll: Infinity, topUpper: -Infinity };
            buckets.set(b, info);
        }
        if (pitch > info.topAll) info.topAll = pitch;
        if (pitch < info.botAll) info.botAll = pitch;
        if (isUpper(pitch, hand) && pitch > info.topUpper) info.topUpper = pitch;
    }

    // Compute median melody pitch for gentle rising-phrase contour bloom.
    const topPitches = [];
    for (const info of buckets.values()) {
        if (info.topUpper > -Infinity) topPitches.push(info.topUpper);
    }
    topPitches.sort((a, b) => a - b);
    const medianTop = topPitches.length ? topPitches[Math.floor(topPitches.length / 2)] : 67;

    // Precompute bar downbeat seconds if measure notation is present.
    const downbeats = new Set();
    const bars = movement.notation?.bars;
    const tempo = movement.notation?.tempo;
    if (bars && bars.length && tempo && tempo.length) {
        const beatToSec = (beat) => {
            let seg = tempo[0];
            for (let k = tempo.length - 1; k >= 0; k--) {
                if (tempo[k][1] <= beat) { seg = tempo[k]; break; }
            }
            return seg[0] + (beat - seg[1]) * (60 / seg[2]);
        };
        for (let i = 0; i < bars.length; i++) {
            downbeats.add(Math.round(beatToSec(bars[i][0]) * 25)); // 40ms tolerance
        }
    }

    // Track immediate pitch repetitions per hand so repeated accompaniment figures ripple instead of hammering.
    const lastSeen = new Map();
    const BASE = 0.76;
    const levels = new Array(notes.length);

    for (let i = 0; i < notes.length; i++) {
        const [sec, pitch, len, hand] = notes[i];
        const info = buckets.get(Math.round(sec * 50));
        const upper = isUpper(pitch, hand);
        const isMelodyTop = upper && pitch === info.topUpper;
        const isBassRoot = !upper && pitch === info.botAll && pitch < 52;

        let v = BASE;
        if (isMelodyTop) {
            v *= 1.08;
            // Subtle phrase bloom on rising melodic peaks
            const contour = Math.max(-0.07, Math.min(0.10, (pitch - medianTop) / 28));
            v *= 1 + contour;
        } else if (upper) {
            // Inner right-hand chord tones cushion the melody without masking it
            v *= 0.80;
        } else if (isBassRoot) {
            // Warm bass foundation
            v *= 0.80;
        } else {
            // Mid-register accompaniment (triplets, Alberti bass, oom-pah chords)
            v *= 0.65;
        }

        // Soften rapid repeated notes in the same hand (e.g. Moonlight triplets, Raindrop A-flats)
        const repKey = hand * 256 + pitch;
        const prevSec = lastSeen.get(repKey);
        if (prevSec !== undefined && (sec - prevSec) > 0.03 && (sec - prevSec) < 0.48) {
            v *= isMelodyTop ? 0.94 : 0.89;
        }
        lastSeen.set(repKey, sec);

        // Gentle metric weight on bar downbeats
        if (downbeats.size && downbeats.has(Math.round(sec * 25))) {
            v *= 1.05;
        } else if (len < 0.14 && !isMelodyTop) {
            v *= 0.93;
        }

        // Subtle deterministic 4-second phrase breath so sustained passages feel alive
        v *= 1 + 0.035 * Math.sin(sec * 0.78 + (pitch % 7) * 0.3);

        levels[i] = Math.round(Math.max(0.34, Math.min(0.94, v)) * 1000) / 1000;
    }

    return levels;
}
