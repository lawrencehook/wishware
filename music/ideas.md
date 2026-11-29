# Music Ideas

Feature ideas and quality roadmap tailored to the Wishware music catalog (964 timed, multi-voice scores, 335 synced engraved editions, and offline sampled playback across 36 composers; repertoire gaps tracked separately in [catalog-gaps.md](catalog-gaps.md)).

## Implemented

### Live Keyboard & Harmony Lens (`piece.html`)
- **Status:** Implemented
- **Idea:** An optional toggleable panel below the piano roll in `piece.html` showing a compact 88-key keyboard (keys lighting up in voice colors as notes strike, with register markers and live chord readout) paired with a live Circle of Fifths pitch-class wheel. Using the key signature from `measures.js`, the wheel highlights the 7 diatonic notes of the current key as a contiguous arc and draws the active harmonic polygon + recent 2-beat trail so modulations, chromaticism, and whole-tone passages become visible in real time (and while scrubbing).

### Composer Timeline & Sound Map (`atlas.html`)
- **Status:** Implemented
- **Idea:** An exploratory overview page pairing two views of the entire catalog:
  1. An interactive **lifespan timeline** (1653–1953) showing all 36 composers, overlapping contemporaries at any scrubbed year, and click-to-filter integration with the map below.
  2. A **964-piece 2D Sound Map** plotted from build-time score metrics (`music/build.js` → `music/composers/atlas.js`): note density, chromaticism, pitch span, mean pitch, duration, and composer birth year—with preset views, search/composer/sheet-music filters, on-demand previews, and direct links into `piece.html`.

### Global Search & Unified Header (`search.js`)
- **Status:** Implemented
- **Idea:** Diacritic-, accidental-, and opus-forgiving search across all 36 composers and 964 works powered by `composers/atlas.js`, embedded inline in the thin sticky topbar on `index.html` and as a centered `/` / `Cmd+K` quick-jump palette on `composer.html`, `piece.html`, `works.html`, and `atlas.html`.

### All Works Ordered by Popularity with Live 10s Piano Rolls (`works.html`)
- **Status:** Implemented
- **Idea:** A single browsable list of all 964 works ordered by subjective popularity (`catalog/popularity.js`), with text filtering, era/composer/sheet-music filters, alternate sorts, real 10-second Salamander/ensemble sampled audio previews, an expanding progress arc in the play circle, and live animated 10-second piano rolls (`composers/rolls.js`).

### Automatic Piano Voicing & Top-50 Score Upgrades (`voicing.js`)
- **Status:** Implemented
- **Idea:** Added `music/voicing.js` (used by both `piece.html` and `works.html`) to normalize flat-velocity solo piano scores (fixing flat-127 hammering in *Moonlight Sonata*, *Ave Maria*, and *Brahms's Lullaby*) with deterministic melody-over-accompaniment voicing, bass warmth, repeated-note softening, and gentle phrasing while preserving authentic dynamics on expressive scores and non-piano ensembles. Upgraded *Haydn's Surprise Symphony* (complete 5:53 movement), *Haydn's Emperor's Hymn* (complete 8:42 Op. 76/3 theme & variations), *Handel's Hallelujah Chorus* (complete 3:08), and *Holst's Thaxted* (full harmonization).

## Backlog

### 1. Sheet Music Coverage on the Top 25 & New Additions
- **Status:** Idea
- **Idea:** 16 of the Top 25 works currently lack synchronized sheet music (including *Canon in D*, *Clair de lune*, *Rondo alla turca*, *La campanella*, *Liebestraum No. 3*, and *The Entertainer*), along with newly added cornerstones (*Goldberg Variations*, *WTC Book II*, and the 28 new Chopin First Editions). Run `engrave.py` against existing Mutopia PDFs and `typeset.py` (Verovio) against Humdrum `.krn` sources to close the highest-visibility engraving gaps.

### 2. Clickable Piano Roll, Clickable Sheet Music & A–B Practice Loop
- **Status:** Idea
- **Idea:** `engrave.py` and `typeset.py` already store the pixel bounds `(x, width, y, h)` and beat starts of every printed measure, and the piano roll already maps time to `x`. Making both the piano roll and engraved measures clickable to seek immediately—and allowing Shift-click or drag selection of two bars to loop a passage at ½× or ¾× speed with an optional metronome click—would turn `piece.html` into a focused practice tool with no data pipeline changes.

### 3. Sampled Previews in Music Atlas & Continuous Playback
- **Status:** Idea
- **Idea:** Upgrade `atlas.html` Sound Map previews from the 4-second triangle-wave synth to the shared 10-second sampled instrument engine used in `works.html`, and add optional continuous / auto-advance playback across multi-movement sonatas or filtered lists.

### 4. “Drop the Needle” Listening Game
- **Status:** Idea
- **Idea:** A static listening quiz (`music/quiz.html` or under `games/`) that uses `popularity.js` for *Famous / Standard / Deep Cuts* difficulty tiers, plays an 8–12 second sampled excerpt while drawing an anonymized animated piano roll, and asks the player to guess the composer or piece. On reveal, show the piece's brief and a direct link into `piece.html` at that exact beat.

### 5. Transposition-Invariant Motif Search
- **Status:** Idea
- **Idea:** Pre-index upper-voice semitone-interval sequences across all works in `music/build.js` into a compact static search index. Let listeners tap a few notes on a small on-screen keyboard (or pick famous seeds like `B–A–C–H` or *Dies Irae*) to find matching melodic contours across composers regardless of key, and jump directly to the matching measure in `piece.html`.

### 6. Remaining Repertoire Gaps
- **Status:** Tracked in [catalog-gaps.md](catalog-gaps.md)
- **Idea:** Add missing key composers (Clara Schumann, Fanny Mendelssohn, solo-piano Gabriel Fauré, Henry Purcell, Antonio Vivaldi, Camille Saint-Saëns) and remaining solo cornerstones (Beethoven *Diabelli* / *Eroica* Variations, Schubert D. 958 & D. 959, Mendelssohn *Variations sérieuses*, Schumann *Carnaval* & *Fantasie Op. 17*, Debussy *Images* & *L'Isle joyeuse*, Rachmaninoff *Moments musicaux*).
