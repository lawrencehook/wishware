// Builds the small per-composer files that composer.html reads, so a composer page
// does not have to load every full score just to draw its catalog.
// Usage: node music/build.js      Output: music/composers/<id>.js
const fs = require('fs');
const path = require('path');
const HERE = __dirname;

// The opening of a score, reduced to what a portrait draws:
// {span, parts: [[colorIndex, [time, length, ...pitches], ...], ...]}
function portrait(parts, colors, start, span) {
    return {
        span,
        parts: parts
            .map((part, i) => [
                colors[i],
                ...part
                    .filter(([tick]) => tick >= start && tick < start + span)
                    .map(([tick, ...rest]) => [tick - start, ...rest]),
            ])
            .filter((part) => part.length > 1),
    };
}

// Catalog pieces: pieces/<folder>/notes.js holds {movements: [{name, notes: [[seconds, pitch, length, hand], ...]}]}.
const PIECES = path.join(HERE, 'pieces');
const pieces = new Map();
function movement(folder, index) {
    if (!pieces.has(folder)) {
        const source = fs.readFileSync(path.join(PIECES, folder, 'notes.js'), 'utf8');
        pieces.set(folder, new Function(source + '\nreturn score;')().movements);
    }
    const found = pieces.get(folder)[index];
    if (!found) throw new Error(folder + ' has no movement ' + index);
    return found.notes;
}
function clock(notes) {
    let maxEnd = 0;
    for (const [time, , length] of notes) {
        const end = time + length;
        if (end > maxEnd) maxEnd = end;
    }
    const seconds = Math.round(maxEnd);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

// Score metrics for the Sound Map (atlas.html): duration, note density, pitch range,
// mean pitch, and chromaticism (% of notes outside the best-fitting 7-note diatonic scale).
const DIATONIC_MASKS = Array.from({ length: 12 }, (_, root) => {
    let mask = 0;
    for (const step of [0, 2, 4, 5, 7, 9, 11]) mask |= 1 << ((root + step) % 12);
    return mask;
});
function pieceStats(notes) {
    let maxEnd = 0, minP = 127, maxP = 0, sumP = 0;
    const hist = new Array(12).fill(0);
    for (const [time, pitch, length] of notes) {
        const end = time + length;
        if (end > maxEnd) maxEnd = end;
        if (pitch < minP) minP = pitch;
        if (pitch > maxP) maxP = pitch;
        sumP += pitch;
        hist[pitch % 12]++;
    }
    const count = notes.length;
    const dur = Math.max(1, maxEnd);
    let bestInKey = 0;
    for (const mask of DIATONIC_MASKS) {
        let inKey = 0;
        for (let pc = 0; pc < 12; pc++) if (mask & (1 << pc)) inKey += hist[pc];
        if (inKey > bestInKey) bestInKey = inKey;
    }
    return {
        dur: Math.round(dur),
        density: Math.round((count / dur) * 100) / 100,
        span: maxP - minP,
        meanPitch: Math.round((sumP / Math.max(1, count)) * 10) / 10,
        chromaticism: Math.round(((count - bestInKey) / Math.max(1, count)) * 1000) / 10,
    };
}

function composerEra(birth, entry) {
    if (entry?.era) return entry.era;
    if (birth == null || Number.isNaN(birth)) return 'Folk & Traditional';
    if (birth < 1600) return 'Renaissance';
    if (birth < 1710) return 'Baroque';
    if (birth < 1795) return 'Classical';
    if (birth < 1855) return 'Romantic';
    return 'Late Romantic & Modern';
}
// Tempos vary too much for a fixed number of seconds, so the window is the first `onsets` attacks.
function piecePortrait(notes, onsets) {
    const times = [...new Set(notes.map(([time]) => time))].sort((a, b) => a - b);
    const start = times[0];
    const last = times[Math.min(onsets, times.length) - 1];
    const span = Math.max(4, (last - start) * 1.02);
    const hands = [...new Set(notes.map((note) => note[3]))].sort((a, b) => a - b);
    const parts = hands.map((hand) => {
        const chords = new Map();
        for (const [time, pitch, length, group] of notes) {
            if (group !== hand || time < start || time >= start + span) continue;
            const at = Math.round((time - start) * 100) / 100;
            const chord = chords.get(at) ?? [at, 0];
            chord[1] = Math.max(chord[1], Math.round(length * 100) / 100);
            chord.push(pitch);
            chords.set(at, chord);
        }
        return [...chords.values()].sort((a, b) => a[0] - b[0]);
    });
    return portrait(parts, hands.map((_, i) => i), 0, Math.round(span * 100) / 100);
}

// A few sentences about a piece (and optional Wikipedia article title), where catalog/briefs.js has them.
const BRIEFS = require('./catalog/briefs.js');
for (const folder of Object.keys(BRIEFS)) if (!fs.existsSync(path.join(PIECES, folder))) throw new Error('briefs.js: no piece ' + folder);
const wikiUrl = (title) => 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')).replace(/%2F/g, '/').replace(/%2C/g, ',').replace(/%3A/g, ':').replace(/%28/g, '(').replace(/%29/g, ')').replace(/%27/g, "'");
function brief(folder, index) {
    const raw = BRIEFS[folder];
    const entry = (typeof raw === 'string' || Array.isArray(raw)) ? raw : raw?.[index] ?? raw?.all;
    if (!entry) return {};
    if (Array.isArray(entry)) return { brief: entry[0], ...(entry[1] && { wikipedia: wikiUrl(entry[1]) }) };
    return { brief: entry };
}

// Notable film, game, TV, animation and pop-culture appearances, where catalog/media.js has them.
const MEDIA = fs.existsSync(path.join(HERE, 'catalog', 'media.js')) ? require('./catalog/media.js') : {};
for (const folder of Object.keys(MEDIA)) if (!fs.existsSync(path.join(PIECES, folder))) throw new Error('media.js: no piece ' + folder);
function mediaRefs(folder, index) {
    const raw = MEDIA[folder];
    const list = Array.isArray(raw) ? raw : raw?.[index] ?? raw?.all;
    return Array.isArray(list) && list.length ? { media: list } : {};
}

// Composition years, where catalog/years.js has them.
const YEARS = require('./catalog/years.js');
for (const folder of Object.keys(YEARS)) if (!fs.existsSync(path.join(PIECES, folder))) throw new Error('years.js: no piece ' + folder);
const composedYear = (folder, index) => {
    const entry = YEARS[folder];
    if (typeof entry === 'number') return entry;
    if (entry && typeof entry === 'object') return entry[index] ?? entry.all ?? null;
    return null;
};

// Per-movement check for synced real-audio recordings & SyncScore in pieces/<folder>/sync.js.
const syncMovementsCache = new Map();
function syncAudioInfo(folder, index) {
    if (!syncMovementsCache.has(folder)) {
        const p = path.join(PIECES, folder, 'sync.js');
        const map = new Map();
        if (fs.existsSync(p)) {
            const src = fs.readFileSync(p, 'utf8');
            for (const line of src.split(/\r?\n/)) {
                const m = line.match(/score\.movements\[(\d+)\]\.syncedAudio\s*=\s*(\{.*\})/);
                if (!m) continue;
                let score = null;
                const sm = m[2].match(/"syncScore"\s*:\s*([0-9.]+)/);
                if (sm) score = Math.round(Number(sm[1]));
                map.set(Number(m[1]), score);
            }
        }
        syncMovementsCache.set(folder, map);
    }
    const map = syncMovementsCache.get(folder);
    return map.has(index) ? { hasSync: 1, syncScore: map.get(index) } : { hasSync: 0, syncScore: null };
}
function hasSyncAudio(folder, index) {
    return syncAudioInfo(folder, index).hasSync;
}

// Derive readable ensemble / instrumentation category directly from movement voice metadata.
function classifyEnsemble(mov, folder) {
    const v = mov?.voices;
    const insts = (v?.instruments ?? []).map((x) => String(x).toLowerCase());
    const names = (v?.names ?? []).map((x) => String(x));
    const namesJoined = names.join(' | ');
    if (!insts.length || insts.every((x) => x === 'piano' || x === 'harpsichord')) return 'Piano';
    if (insts.every((x) => x === 'organ')) return 'Organ';
    if (/\b(Woodwind|Winds|Brass|Timpani|Oboe|Clarinet|Bassoon|Horn|Trumpet|Trombone|Orchestra)\b/i.test(namesJoined)) return 'Orchestra';
    if (folder.includes('overture') || folder.includes('symphony') || (insts.includes('flute') && insts.includes('violin') && insts.includes('cello'))) return 'Orchestra';
    if (folder.includes('string-quartet') || (names.length === 4 && /Violin\s*I/i.test(names[0]) && /Violin\s*II/i.test(names[1]) && /Viola/i.test(names[2]) && /Cello|Violoncello/i.test(names[3]))) return 'String Quartet';
    if (/\b(Soprano|Alto|Tenor|Bass|Cantus|Altus|Quintus|Sextus|Bassus|Cold Genius|Choir|Voice)\b/i.test(namesJoined)) return 'Choral & Vocal';
    if (names.length === 2 && names[0] === 'Melody' && names[1] === 'Piano') return 'Choral & Vocal';
    if (insts.some((x) => ['violin', 'soloviolin', 'viola', 'cello', 'contrabass', 'flute'].includes(x))) return 'Strings & Chamber';
    return 'Piano';
}

const composers = {};
const catalogEntries = require('./catalog.js');
for (const [id, entry] of Object.entries(catalogEntries)) {
    // piece.html looks its own heading up by this link, so keep the parameter order.
    const link = (folder, index) => 'piece.html?c=' + id + '&p=' + folder + '&m=' + index;
    // One source entry serves the whole folder unless there is a list with one per movement.
    const pick = (value, index) => (Array.isArray(value[0]) || value[0] === null ? value[index] : value);
    const credits = (source, index) => {
        const [credit, licence, edition] = pick(source.score, index);
        // A recording is optional; the piece page leaves the section out without one.
        // `start` is where this piece begins, in seconds, in a video that holds a whole set.
        const [video, performer, holds, start] = (source.recording && pick(source.recording, index)) ?? [];
        return {
            score: { text: 'Score · ' + credit + (licence ? ' · ' + licence : ''), href: edition },
            ...(video && { recording: { video, start, text: performer + (holds ? ' · ' + holds : '') } }),
        };
    };
    // What a piece page needs to know about the piece a catalog entry leads to.
    const work = (folder, index, heading, sub, onsets) => {
        const notes = movement(folder, index);
        const sheet = fs.existsSync(path.join(HERE, 'notation', folder, index + '.js')) ? 1 : 0;
        const sync = hasSyncAudio(folder, index);
        return { notes, time: clock(notes), href: link(folder, index), heading, sub, sheet, ...(sync && { sync }), ...brief(folder, index), ...mediaRefs(folder, index), ...credits(entry.sources[folder], index), portrait: piecePortrait(notes, onsets) };
    };
    composers[id] = () => ({
        name: entry.name,
        years: entry.years,
        about: entry.about,
        wikipedia: entry.wikipedia,
        featured: [
            ...entry.featured.map(([folder, index, eyebrow, title, number]) => {
                const notes = movement(folder, index);
                const sheet = fs.existsSync(path.join(HERE, 'notation', folder, index + '.js')) ? 1 : 0;
                const sync = hasSyncAudio(folder, index);
                return {
                    eyebrow,
                    title,
                    meta: number + ' · ' + clock(notes),
                    href: link(folder, index),
                    ...(sheet && { sheet }),
                    ...(sync && { sync }),
                    portrait: piecePortrait(notes, 56),
                };
            }),
        ],
        sections: entry.sections.map((section) => {
            const count = section.count ?? section.rows.length + (section.rows.length === 1 ? ' work' : ' works');
            // `pairs` names the two movements that each row of the section holds, as in a book of preludes and fugues.
            if (section.pairs) {
                return {
                    title: section.title,
                    count,
                    pairs: section.rows.map(([title, meta], i) => ({
                        title: i + 1 + '. ' + title,
                        meta,
                        links: section.pairs.map((label, k) => {
                            const { notes, time, ...rest } = work(section.from, 2 * i + k, label + ' in ' + title, section.title + ' · ' + meta, 48);
                            // Written voices that share a staff line count once.
                            const groups = pieces.get(section.from)[2 * i + k].voices?.groups;
                            const voices = new Set(notes.map((note) => (groups ? groups[note[3]] : note[3]))).size;
                            return { label, detail: (k ? voices + ' voices · ' : '') + time, aria: label + ' in ' + title + ', ' + meta, ...rest };
                        }),
                    })),
                };
            }
            let next = 0;
            return {
                title: section.title,
                count,
                works: section.rows.map((row) => {
                    // A row that opens with [folder, index] comes from there; the rest of a `from` section follows that folder's movements in order.
                    const own = Array.isArray(row[0]);
                    const [folder, index, title, meta, number] = own ? [...row[0], ...row.slice(1)] : section.from ? [section.from, next++, ...row] : [row[0], 0, row[1], row[2]];
                    const { notes, ...rest } = work(folder, index, section.piece ? section.piece + ' in ' + title : title, (section.from || own ? section.title + ' · ' : '') + meta, 48);
                    return { number, title, meta, label: section.title + ': ' + title + ', ' + meta, ...rest };
                }),
            };
        }),
        credits: entry.credits ?? [{ text: 'Editions, recordings and instrument samples are credited on each piece’s page' }],
    });
}

fs.mkdirSync(path.join(HERE, 'composers'), { recursive: true });
const directory = [];
const builtComposers = new Map();
for (const [id, build] of Object.entries(composers)) {
    const composer = build();
    builtComposers.set(id, composer);
    const file = path.join(HERE, 'composers', id + '.js');
    fs.writeFileSync(
        file,
        '// Generated by music/build.js. Do not edit.\n(window.COMPOSERS ??= {})[' +
            JSON.stringify(id) +
            '] = ' +
            JSON.stringify(composer) +
            ';\n'
    );
    const works = composer.sections.reduce((sum, section) => sum + (section.works?.length ?? 2 * section.pairs.length), 0);
    directory.push({ id, name: composer.name, years: composer.years, works, portrait: composer.featured[0].portrait });
    console.log(path.relative(process.cwd(), file), Math.round(fs.statSync(file).size / 1024) + ' KB', works + ' works');
}
// The directory page lists every composer, oldest first, with collections at the end.
directory.sort((a, b) => {
    const ay = parseInt(a.years, 10), by = parseInt(b.years, 10);
    if (Number.isNaN(ay) && Number.isNaN(by)) return a.name.localeCompare(b.name);
    if (Number.isNaN(ay)) return 1;
    if (Number.isNaN(by)) return -1;
    return ay - by;
});
fs.writeFileSync(
    path.join(HERE, 'composers', 'index.js'),
    '// Generated by music/build.js. Do not edit.\nconst COMPOSER_INDEX = ' + JSON.stringify(directory) + ';\n'
);

// Timeline & Sound Map dataset (music/atlas.html) + popularity ranking (music/works.html).
const { TOP_WORKS, COMPOSER_VIEWS } = require('./catalog/popularity.js');
const topWorkRank = new Map();
TOP_WORKS.forEach((key, i) => {
    if (topWorkRank.has(key)) throw new Error('popularity.js: duplicate TOP_WORKS entry ' + key);
    topWorkRank.set(key, i + 1);
});
const NOTATION = path.join(HERE, 'notation');
const SHORT_NAMES = {
    bach: 'J. S. Bach',
    'cpe-bach': 'C. P. E. Bach',
    schumann: 'R. Schumann',
    'clara-schumann': 'C. Schumann',
    'strauss-ii': 'J. Strauss II',
    'rimsky-korsakov': 'Rimsky-Korsakov',
    'james-scott': 'James Scott',
    'matos-rodriguez': 'Matos Rodríguez',
    'pinetop-smith': 'Pinetop Smith',
    'james-p-johnson': 'J. P. Johnson',
    'meade-lux-lewis': 'M. Lux Lewis',
    'eubie-blake': 'Eubie Blake',
    'joseph-lamb': 'Joseph Lamb',
    'spencer-williams': 'S. Williams',
    traditional: 'Traditional',
};
const atlasComposers = directory.map((d) => {
    const entry = catalogEntries[d.id];
    const isCol = !!entry?.collection;
    const raw = isCol ? [null, null] : d.years.split(/[–-]/).map(Number);
    const birth = Number.isFinite(raw[0]) ? raw[0] : null;
    const death = Number.isFinite(raw[1]) ? raw[1] : null;
    const parts = d.name.split(' ');
    return { id: d.id, name: d.name, short: SHORT_NAMES[d.id] ?? parts[parts.length - 1], birth, death, era: composerEra(birth, entry), works: d.works, ...(isCol && { collection: true }) };
});
const atlasPieces = [];
const atlasPreviews = [];
const atlasRolls = [];
const atlasMotifs = [];
const popMeta = [];

// Transposition-invariant upper-voice melodic motif index (composers/motifs.js).
// Encodes semitone intervals in [-31..+31] as single ASCII chars in MOTIF_ALPHA (center index 31 = 'f' = 0).
// Inserts '_' on long melody rests (>2.0s silence or >5.0s onset gap) or leaps >31 so motifs never bridge across rests.
// Anchors are stored as [noteIdx, sec, pitch, ...] every 16 notes AND right after every '_' break.
const MOTIF_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+';
const MOTIF_ZERO = 31;
const MOTIF_ANCHOR_STEP = 16;
const MOTIF_MAX_NOTES = 720;
function extractMotifTrack(notes) {
    if (!notes || notes.length < 2) return [60, '', [0, 0, 60]];
    // Pick the highest-mean-pitch hand so left-hand Alberti accompaniment never interleaves with the melody.
    const handStats = new Map();
    for (const n of notes) {
        const h = n[3];
        const st = handStats.get(h) ?? { sum: 0, count: 0 };
        st.sum += n[1];
        st.count++;
        handStats.set(h, st);
    }
    let topHand = notes[0][3], bestMean = -1;
    for (const [h, st] of handStats) {
        const mean = st.sum / st.count;
        if (mean > bestMean) { bestMean = mean; topHand = h; }
    }
    const upper = notes.filter(n => n[3] === topHand).sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    // Collapse simultaneous chord attacks (within 30ms) to the top soprano pitch.
    const melody = [];
    for (const [time, pitch, dur] of upper) {
        const prev = melody[melody.length - 1];
        if (prev && Math.abs(time - prev[0]) < 0.03) {
            if (pitch > prev[1]) { prev[1] = pitch; prev[2] = dur; }
        } else {
            melody.push([time, pitch, dur]);
            if (melody.length >= MOTIF_MAX_NOTES) break;
        }
    }
    if (melody.length < 2) return [melody[0]?.[1] ?? 60, '', [0, 0, melody[0]?.[1] ?? 60]];
    let intervals = '';
    const anchors = [];
    let lastAnchorIdx = -1;
    const pushAnchor = (idx) => {
        if (idx === lastAnchorIdx) return;
        anchors.push(idx, Math.round(melody[idx][0] * 10) / 10, melody[idx][1]);
        lastAnchorIdx = idx;
    };
    pushAnchor(0);
    for (let i = 1; i < melody.length; i++) {
        const prev = melody[i - 1], cur = melody[i];
        const silence = cur[0] - (prev[0] + prev[2]);
        const dt = cur[0] - prev[0];
        const diff = cur[1] - prev[1];
        const isBreak = silence > 2.0 || dt > 5.0 || diff < -MOTIF_ZERO || diff > MOTIF_ZERO;
        if (isBreak) {
            pushAnchor(i - 1);
            intervals += '_';
            pushAnchor(i);
        } else {
            intervals += MOTIF_ALPHA[diff + MOTIF_ZERO];
            if (i % MOTIF_ANCHOR_STEP === 0) pushAnchor(i);
        }
    }
    pushAnchor(melody.length - 1);
    return [melody[0][1], intervals, anchors];
}
let datedCount = 0;
const seenPopKeys = new Set();
atlasComposers.forEach((comp, ci) => {
    const data = builtComposers.get(comp.id);
    const featuredPos = new Map();
    (data.featured ?? []).forEach((f, fi) => {
        if (!f.href.startsWith('piece.html?')) return;
        const fp = new URLSearchParams(f.href.split('?')[1]);
        featuredPos.set(fp.get('p') + ':' + Number(fp.get('m')), fi);
    });
    const compScore = Math.log10(Math.max(1000, COMPOSER_VIEWS[comp.id] ?? 10000)) * 10;
    const items = data.sections.flatMap((s) => s.works ?? s.pairs.flatMap((p) => p.links));
    for (const item of items) {
        const params = new URLSearchParams(item.href.split('?')[1]);
        const folder = params.get('p');
        const m = Number(params.get('m'));
        const notes = movement(folder, m);
        const st = pieceStats(notes);
        const hasSheet = fs.existsSync(path.join(NOTATION, folder, m + '.js')) ? 1 : 0;
        const { hasSync, syncScore } = syncAudioInfo(folder, m);
        const ensemble = classifyEnsemble(pieces.get(folder)[m], folder);
        const year = composedYear(folder, m);
        if (year !== null) {
            if (comp.birth != null && (year < comp.birth || year > comp.death)) {
                throw new Error(`years.js: ${folder} #${m} year ${year} outside ${comp.name} (${comp.birth}-${comp.death})`);
            }
            datedCount++;
        }
        const key = folder + ':' + m;
        seenPopKeys.add(key);
        const explicitRank = topWorkRank.get(key) ?? null;
        const featIdx = featuredPos.has(key) ? featuredPos.get(key) : -1;
        const hasBrief = item.brief ? 1 : 0;
        const hasWiki = item.wikipedia ? 1 : 0;
        const fallbackScore =
            compScore +
            (featIdx >= 0 ? Math.max(18, 36 - featIdx * 3) : 0) +
            (hasBrief ? 9 : 0) +
            (hasWiki ? 6 : 0) +
            (m === 0 ? 5 : Math.max(0, 3 - m * 0.4)) +
            (hasSheet ? 3 : 0);
        popMeta.push({ idx: atlasPieces.length, explicitRank, fallbackScore });
        // [composerIndex, heading, sub, folder, movementIndex, durSec, density, span, meanPitch, chromaticism, hasSheet, year, popRank, hasSync, ensemble, syncScore]
        atlasPieces.push([ci, item.heading, item.sub, folder, m, st.dur, st.density, st.span, st.meanPitch, st.chromaticism, hasSheet, year, 0, hasSync, ensemble, syncScore]);
        // Short 4-second audio preview snippet (first <=48 notes from initial onset) for offline-safe auditioning.
        const t0 = notes.length ? notes.reduce((min, n) => (n[0] < min ? n[0] : min), notes[0][0]) : 0;
        const snippet = [];
        for (const [time, pitch, length] of notes) {
            const rel = time - t0;
            if (rel < 0 || rel >= 4) continue;
            snippet.push([
                Math.round(rel * 100) / 100,
                pitch,
                Math.round(Math.min(2.2, Math.max(0.08, length)) * 100) / 100,
            ]);
            if (snippet.length >= 48) break;
        }
        snippet.sort((a, b) => a[0] - b[0]);
        atlasPreviews.push(snippet);

        // Compact 10-second multi-voice piano-roll preview: [span20, t20, pitch, d20, voice, ...].
        const rollRaw = [];
        const voiceOrder = [...new Set(notes.map((n) => n[3]))].sort((a, b) => a - b);
        const voiceIdxMap = new Map(voiceOrder.map((h, vi) => [h, vi]));
        let rollMaxEnd = 0;
        for (const [time, pitch, length, hand] of notes) {
            const rel = time - t0;
            if (rel < 0 || rel >= 10) continue;
            const d = Math.min(length, 10 - rel);
            if (rel + d > rollMaxEnd) rollMaxEnd = rel + d;
            rollRaw.push([rel, pitch, d, voiceIdxMap.get(hand) ?? 0]);
        }
        rollRaw.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const ROLL_CAP = 160;
        const picked =
            rollRaw.length <= ROLL_CAP
                ? rollRaw
                : Array.from({ length: ROLL_CAP }, (_, k) => rollRaw[Math.floor((k * rollRaw.length) / ROLL_CAP)]);
        const span20 = Math.min(200, Math.max(24, Math.round(rollMaxEnd * 20)));
        const flatRoll = [span20];
        for (const [rel, pitch, d, vi] of picked) {
            flatRoll.push(Math.round(rel * 20), pitch, Math.max(1, Math.round(d * 20)), vi);
        }
        atlasRolls.push(flatRoll);
        atlasMotifs.push(extractMotifTrack(notes));
    }
});
for (const key of topWorkRank.keys()) {
    if (!seenPopKeys.has(key)) throw new Error('popularity.js: unknown piece ' + key);
}
popMeta.sort((a, b) => {
    if (a.explicitRank !== null && b.explicitRank !== null) return a.explicitRank - b.explicitRank;
    if (a.explicitRank !== null) return -1;
    if (b.explicitRank !== null) return 1;
    return b.fallbackScore - a.fallbackScore || a.idx - b.idx;
});
popMeta.forEach((m, rank) => {
    atlasPieces[m.idx][12] = rank + 1;
});
fs.writeFileSync(
    path.join(HERE, 'composers', 'atlas.js'),
    '// Generated by music/build.js. Do not edit.\nconst MUSIC_ATLAS = ' +
        JSON.stringify({ composers: atlasComposers, pieces: atlasPieces }) +
        ';\n'
);
fs.writeFileSync(
    path.join(HERE, 'composers', 'previews.js'),
    '// Generated by music/build.js. Do not edit.\nconst MUSIC_PREVIEWS = ' +
        JSON.stringify(atlasPreviews) +
        ';\n'
);
fs.writeFileSync(
    path.join(HERE, 'composers', 'rolls.js'),
    '// Generated by music/build.js. Do not edit.\nconst MUSIC_ROLLS = ' +
        JSON.stringify(atlasRolls) +
        ';\n'
);
fs.writeFileSync(
    path.join(HERE, 'composers', 'motifs.js'),
    '// Generated by music/build.js. Do not edit.\nconst MUSIC_MOTIFS = ' +
        JSON.stringify({ alpha: MOTIF_ALPHA, zero: MOTIF_ZERO, step: MOTIF_ANCHOR_STEP, tracks: atlasMotifs }) +
        ';\n'
);
console.log(path.relative(process.cwd(), path.join(HERE, 'composers', 'atlas.js')), Math.round(fs.statSync(path.join(HERE, 'composers', 'atlas.js')).size / 1024) + ' KB', atlasPieces.length + ' pieces (' + datedCount + ' dated)');
console.log(path.relative(process.cwd(), path.join(HERE, 'composers', 'previews.js')), Math.round(fs.statSync(path.join(HERE, 'composers', 'previews.js')).size / 1024) + ' KB', atlasPreviews.length + ' previews');
console.log(path.relative(process.cwd(), path.join(HERE, 'composers', 'rolls.js')), Math.round(fs.statSync(path.join(HERE, 'composers', 'rolls.js')).size / 1024) + ' KB', atlasRolls.length + ' 10s rolls');
console.log(path.relative(process.cwd(), path.join(HERE, 'composers', 'motifs.js')), Math.round(fs.statSync(path.join(HERE, 'composers', 'motifs.js')).size / 1024) + ' KB', atlasMotifs.length + ' motif tracks');
