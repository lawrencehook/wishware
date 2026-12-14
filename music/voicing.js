// Musical voicing and gentle phrasing for flat-velocity solo piano AND string/ensemble scores.
// Scores that already contain dynamic velocity variation (e.g. expressive MIDI,
// ASAP performances, or dynamics-rich string quartets) are left untouched.
const VOICING_BOWED = new Set(['violin', 'viola', 'cello', 'soloViolin', 'contrabass']);

function computeDownbeatSets(movement) {
    const downbeats = new Set();
    const halfbeats = new Set();
    const bars = movement.notation?.bars;
    const tempo = movement.notation?.tempo;
    const barSecs = [];
    if (bars && bars.length && tempo && tempo.length) {
        const beatToSec = (beat) => {
            let seg = tempo[0];
            for (let k = tempo.length - 1; k >= 0; k--) {
                if (tempo[k][1] <= beat) { seg = tempo[k]; break; }
            }
            return seg[0] + (beat - seg[1]) * (60 / seg[2]);
        };
        for (let i = 0; i < bars.length; i++) {
            const s = beatToSec(bars[i][0]);
            barSecs.push(s);
            downbeats.add(Math.round(s * 25)); // 40ms tolerance
            if (i + 1 < bars.length) {
                const sNext = beatToSec(bars[i + 1][0]);
                halfbeats.add(Math.round(((s + sNext) * 0.5) * 25));
            }
        }
    }
    return { downbeats, halfbeats, barSecs };
}

function computeStringEnsembleLevels(movement, notes, insts) {
    const nCount = notes.length;
    const vCount = insts.length;
    const hasPianoOrHarp = insts.some((inst) => inst === 'piano' || inst === 'harpsichord');
    const hasSoloVln = insts.includes('soloViolin');
    const isSoloString = vCount === 1;
    const { downbeats, halfbeats, barSecs } = computeDownbeatSets(movement);

    // Organize note indices per voice sorted by onset time.
    const byVoice = Array.from({ length: vCount }, () => []);
    let maxSec = 0;
    for (let i = 0; i < nCount; i++) {
        const [sec, , len, v] = notes[i];
        if (byVoice[v]) byVoice[v].push(i);
        if (sec + len > maxSec) maxSec = sec + len;
    }
    for (let v = 0; v < vCount; v++) {
        byVoice[v].sort((a, b) => notes[a][0] - notes[b][0] || notes[a][1] - notes[b][1]);
    }

    // Find lead bowed voice (soloViolin if present, else highest-pitched bowed voice).
    let leadVoice = 0;
    let bestLeadScore = -Infinity;
    const voiceMeanPitch = new Array(vCount).fill(60);
    const voiceMedDur = new Array(vCount).fill(0.5);
    for (let v = 0; v < vCount; v++) {
        const list = byVoice[v];
        if (!list.length) continue;
        let pSum = 0;
        const durs = [];
        for (let k = 0; k < list.length; k++) {
            pSum += notes[list[k]][1];
            durs.push(notes[list[k]][2]);
        }
        voiceMeanPitch[v] = pSum / list.length;
        durs.sort((a, b) => a - b);
        voiceMedDur[v] = durs[Math.floor(durs.length / 2)] || 0.5;
        if (VOICING_BOWED.has(insts[v])) {
            const sc = (insts[v] === 'soloViolin' ? 200 : 0) + voiceMeanPitch[v];
            if (sc > bestLeadScore) { bestLeadScore = sc; leadVoice = v; }
        }
    }

    // 1. Macro timeline bins (2-second bins): active voice density & melodic height for natural climax arcs.
    const binSec = 2.0;
    const nBins = Math.max(1, Math.ceil((maxSec + 1) / binSec));
    const binTopPitch = new Float64Array(nBins);
    const binTopCount = new Int32Array(nBins);
    const binVoices = Array.from({ length: nBins }, () => new Set());
    for (let i = 0; i < nCount; i++) {
        const [sec, pitch, len, v] = notes[i];
        const b0 = Math.max(0, Math.min(nBins - 1, Math.floor(sec / binSec)));
        const b1 = Math.max(b0, Math.min(nBins - 1, Math.floor((sec + len) / binSec)));
        for (let b = b0; b <= b1; b++) {
            binVoices[b].add(v);
        }
        if (v === leadVoice || (!hasPianoOrHarp && VOICING_BOWED.has(insts[v]))) {
            binTopPitch[b0] += pitch;
            binTopCount[b0]++;
        }
    }
    const rawHeight = new Float64Array(nBins);
    const validHeights = [];
    for (let b = 0; b < nBins; b++) {
        if (binTopCount[b] > 0) {
            rawHeight[b] = binTopPitch[b] / binTopCount[b];
            validHeights.push(rawHeight[b]);
        } else {
            rawHeight[b] = b > 0 ? rawHeight[b - 1] : voiceMeanPitch[leadVoice];
        }
    }
    validHeights.sort((a, b) => a - b);
    const medHeight = validHeights.length ? validHeights[Math.floor(validHeights.length / 2)] : 67;
    const spanHeight = validHeights.length >= 4
        ? Math.max(4, validHeights[Math.floor(validHeights.length * 0.9)] - validHeights[Math.floor(validHeights.length * 0.1)])
        : 10;

    // Smooth height and voice density over ±2 bins (10s musical phrase horizon).
    const smoothHeight = new Float64Array(nBins);
    const smoothDensity = new Float64Array(nBins);
    for (let b = 0; b < nBins; b++) {
        let hSum = 0, dSum = 0, wSum = 0;
        for (let d = -2; d <= 2; d++) {
            const j = b + d;
            if (j < 0 || j >= nBins) continue;
            const w = d === 0 ? 1.0 : Math.abs(d) === 1 ? 0.65 : 0.35;
            hSum += rawHeight[j] * w;
            dSum += binVoices[j].size * w;
            wSum += w;
        }
        smoothHeight[b] = hSum / wSum;
        smoothDensity[b] = dSum / wSum;
    }

    // 2. Baroque Terraced Echo Detection on the lead voice (detects immediate repeat of a 5+ note melodic phrase).
    const echoWindows = [];
    const leadList = byVoice[leadVoice];
    if (leadList && leadList.length >= 12) {
        // Segment lead voice into measure-aligned or phrase windows (~2-4 bars).
        const segStarts = [0];
        if (barSecs.length >= 8) {
            // Check 2-bar, 3-bar, and 4-bar phrase repeats (covers Vivaldi Spring 3-bar ritornello & 2/4-bar echoes).
            for (const barSpan of [3, 4, 2]) {
                for (let bi = 0; bi + 2 * barSpan <= barSecs.length; bi++) {
                    const sA0 = barSecs[bi], sA1 = barSecs[bi + barSpan];
                    const sB0 = sA1, sB1 = bi + 2 * barSpan < barSecs.length ? barSecs[bi + 2 * barSpan] : maxSec + 1;
                    // Collect pitch sequences in A and B
                    const pA = [], pB = [];
                    for (let k = 0; k < leadList.length; k++) {
                        const n = notes[leadList[k]];
                        if (n[0] >= sA0 - 0.05 && n[0] < sA1 - 0.05) pA.push(n[1]);
                        else if (n[0] >= sB0 - 0.05 && n[0] < sB1 - 0.05) pB.push(n[1]);
                    }
                    if (pA.length < 5 || Math.abs(pA.length - pB.length) > Math.max(2, pA.length * 0.15)) continue;
                    const mLen = Math.min(pA.length, pB.length);
                    let matches = 0;
                    for (let k = 0; k < mLen; k++) if (pA[k] === pB[k]) matches++;
                    if (matches / mLen >= 0.82) {
                        // Avoid duplicating overlapping echo windows
                        if (!echoWindows.some(([e0, e1]) => sB0 < e1 - 0.1 && sB1 > e0 + 0.1)) {
                            echoWindows.push([sB0, sB1]);
                            bi += barSpan - 1;
                        }
                    }
                }
            }
        } else {
            // Fallback phrase-gap echo detection when measure grid is absent
            for (let k = 1; k < leadList.length; k++) {
                const prev = notes[leadList[k - 1]], cur = notes[leadList[k]];
                if (cur[0] - (prev[0] + prev[2]) > 0.25) segStarts.push(k);
            }
            segStarts.push(leadList.length);
            for (let s = 0; s + 2 < segStarts.length; s++) {
                const a0 = segStarts[s], a1 = segStarts[s + 1], b0 = a1, b1 = segStarts[s + 2];
                const lenA = a1 - a0, lenB = b1 - b0;
                if (lenA >= 5 && Math.abs(lenA - lenB) <= 2) {
                    const mLen = Math.min(lenA, lenB);
                    let matches = 0;
                    for (let k = 0; k < mLen; k++) if (notes[leadList[a0 + k]][1] === notes[leadList[b0 + k]][1]) matches++;
                    if (matches / mLen >= 0.85) {
                        const t0 = notes[leadList[b0]][0];
                        const lastB = notes[leadList[b1 - 1]];
                        echoWindows.push([t0, lastB[0] + lastB[2]]);
                        s++;
                    }
                }
            }
        }
    }

    const isEchoAt = (sec) => {
        for (let i = 0; i < echoWindows.length; i++) {
            if (sec >= echoWindows[i][0] - 0.04 && sec < echoWindows[i][1] - 0.04) return true;
        }
        return false;
    };

    // 3. Per-voice phrase context (entrance after rest, phrase-end taper, melodic leap accent, repeated-note softening).
    const entranceBoost = new Float32Array(nCount);
    const phraseTaper = new Float32Array(nCount);
    const leapAccent = new Float32Array(nCount);
    const repeatSoften = new Float32Array(nCount);
    entranceBoost.fill(1.0);
    phraseTaper.fill(1.0);
    leapAccent.fill(1.0);
    repeatSoften.fill(1.0);

    for (let v = 0; v < vCount; v++) {
        const list = byVoice[v];
        const medD = voiceMedDur[v];
        const restThresh = Math.max(0.22, medD * 0.75);
        for (let k = 0; k < list.length; k++) {
            const idx = list[k];
            const [sec, pitch, len] = notes[idx];
            const prev = k > 0 ? notes[list[k - 1]] : null;
            const next = k + 1 < list.length ? notes[list[k + 1]] : null;
            const prevGap = prev ? (sec - (prev[0] + prev[2])) : 99;
            const nextGap = next ? (next[0] - (sec + len)) : 99;

            // Polyphonic imitative entrance bloom (voices entering after a rest shine through).
            if (vCount >= 3 && VOICING_BOWED.has(insts[v]) && prevGap > 0.45) {
                entranceBoost[idx] = 1.13;
                if (k + 1 < list.length) entranceBoost[list[k + 1]] = Math.max(entranceBoost[list[k + 1]], 1.07);
            }
            // Phrase-end gentle taper before rests or long cadential releases.
            if (nextGap > restThresh || !next) {
                phraseTaper[idx] = 0.85;
                if (k > 0) phraseTaper[list[k - 1]] = Math.min(phraseTaper[list[k - 1]], 0.93);
            }
            // Expressive weight on sustained ascending leaps or chromatic sigh shifts.
            if (prev && prevGap < 0.15) {
                const dp = pitch - prev[1];
                if (len >= 0.35 && dp >= 4) {
                    leapAccent[idx] = 1.08;
                } else if (len >= 0.55 && Math.abs(dp) === 1) {
                    leapAccent[idx] = 1.05;
                } else if (dp === 0 && (sec - prev[0]) < 0.42) {
                    // Soften rapid repeated eighth/sixteenth accompaniment notes so they groove instead of hammering.
                    repeatSoften[idx] = (v === leadVoice) ? 0.94 : 0.88;
                }
            }
        }
    }

    // 4. Combine role hierarchy, macro arc, terraced echoes, metric groove, and phrase shaping.
    const levels = new Array(nCount);
    for (let i = 0; i < nCount; i++) {
        const [sec, pitch, len, v] = notes[i];
        const inst = insts[v];
        const isBowed = VOICING_BOWED.has(inst);

        // Role baseline
        let base;
        if (isSoloString) {
            base = 0.74;
        } else if (hasPianoOrHarp) {
            if (isBowed) {
                base = 0.80;
            } else {
                // Cushion piano/harpsichord accompaniment underneath solo cello/violin.
                const isBass = pitch < 52;
                const isTop = pitch >= 67;
                base = isBass ? 0.57 : isTop ? 0.56 : 0.48;
            }
        } else if (hasSoloVln) {
            base = inst === 'soloViolin' ? 0.80 : inst === 'violin' ? 0.69 : inst === 'viola' ? 0.62 : 0.68;
        } else {
            // Quartet / Baroque strings / Renaissance polyphonic consort
            const isBass = inst === 'cello' || inst === 'contrabass';
            base = v === leadVoice ? 0.78 : isBass ? 0.71 : 0.64;
        }

        // Macro register & texture arc (drives real multi-bar crescendos & hushes)
        const b = Math.max(0, Math.min(nBins - 1, Math.floor(sec / binSec)));
        const normH = Math.max(-1.25, Math.min(1.35, (smoothHeight[b] - medHeight) / (spanHeight * 0.50)));
        const macroPitchMult = 1 + normH * (isSoloString || hasPianoOrHarp ? 0.25 : 0.19);

        // Ensemble tutti vs. thin-texture intimacy
        let densityMult = 1.0;
        if (vCount >= 3 && !hasPianoOrHarp) {
            const ratio = smoothDensity[b] / vCount; // ~0.25 (solo) to 1.0 (tutti)
            densityMult = 0.72 + 0.40 * Math.max(0, Math.min(1, (ratio - 0.22) / 0.78));
        }

        // Local melodic contour within voice
        const localContour = isBowed
            ? 1 + Math.max(-0.12, Math.min(0.15, (pitch - voiceMeanPitch[v]) / 26))
            : 1.0;

        // Metric groove (downbeats lean forward, fast off-beats flow lightly)
        let metricMult = 1.0;
        const tBucket = Math.round(sec * 25);
        if (downbeats.size) {
            if (downbeats.has(tBucket)) metricMult = 1.11;
            else if (halfbeats.has(tBucket)) metricMult = 1.03;
            else if (len < 0.26) metricMult = 0.87;
        } else if (len < 0.22) {
            metricMult = 0.91;
        }

        // Slow organic phrase breath (adds natural living ebb & flow across 12-25s sections)
        const slowWave = 1 + 0.13 * Math.sin(sec * 0.42 + 0.4) + 0.08 * Math.sin(sec * 0.17 - 0.9);

        // Baroque terraced piano echo (-4.7 dB on repeated phrases)
        const echoMult = isEchoAt(sec) ? 0.58 : 1.0;

        let val = base * macroPitchMult * densityMult * localContour * metricMult * slowWave * echoMult
            * entranceBoost[i] * phraseTaper[i] * leapAccent[i] * repeatSoften[i];

        levels[i] = Math.round(Math.max(0.24, Math.min(0.98, val)) * 1000) / 1000;
    }

    return levels;
}

function computePianoLevels(movement) {
    const notes = movement?.notes;
    if (!notes || !notes.length) return [];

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

    const insts = movement.voices?.instruments;
    if (insts && insts.some((inst) => inst !== 'piano')) {
        // Apply musical phrasing to flat-velocity bowed string / mixed ensembles; leave organ/harpsichord-only works flat.
        if (insts.some((inst) => VOICING_BOWED.has(inst))) {
            return computeStringEnsembleLevels(movement, notes, insts);
        }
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
    const { downbeats } = computeDownbeatSets(movement);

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
