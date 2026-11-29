# Music Ideas

Living backlog of not-yet-implemented features and catalog improvements for the Wishware music catalog (964 timed, multi-voice scores, 335 synced engraved editions, and offline sampled playback across 36 composers; repertoire gaps tracked in [catalog-gaps.md](catalog-gaps.md)).

## Up Next (Active Queue)

### 1. “Drop the Needle” Listening Quiz
- **Status:** Queued
- **Idea:** A static listening quiz (`music/quiz.html`) using `popularity.js` for *Famous / Standard / Deep Cuts* difficulty tiers. Plays an 8–12 second sampled excerpt while drawing an anonymized animated piano roll and asks the player to guess the composer or piece. On reveal, shows the piece's brief and a direct link into `piece.html` at that exact beat.

### 2. Transposition-Invariant Melodic Motif Search
- **Status:** Queued
- **Idea:** Pre-index upper-voice semitone-interval sequences across all 964 works in `music/build.js` into a compact static search index. Let listeners tap a few notes on a small on-screen keyboard (or pick famous seeds like `B–A–C–H`, *Dies Irae*, or Beethoven's Fifth) to find matching melodic contours across composers regardless of key, and jump straight to the matching measure in `piece.html`.

### 3. Sheet Music Coverage on the Top 25 & New Additions
- **Status:** Queued
- **Idea:** 16 of the Top 25 works currently lack synchronized sheet music (including *Canon in D*, *Clair de lune*, *Rondo alla turca*, *La campanella*, *Liebestraum No. 3*, and *The Entertainer*), along with newly added cornerstones (*Goldberg Variations*, *WTC Book II*, and the 28 new Chopin First Editions). Run `engrave.py` against Mutopia PDFs and `typeset.py` (Verovio) against Humdrum `.krn` sources to close the highest-visibility engraving gaps.

### 4. Remaining Repertoire Gaps
- **Status:** Queued (details in [catalog-gaps.md](catalog-gaps.md))
- **Idea:** Add missing key composers (Clara Schumann, Fanny Mendelssohn, solo-piano Gabriel Fauré, Henry Purcell, Antonio Vivaldi, Camille Saint-Saëns) and remaining solo cornerstones (Beethoven *Diabelli* / *Eroica* Variations, Schubert D. 958 & D. 959, Mendelssohn *Variations sérieuses*, Schumann *Carnaval* & *Fantasie Op. 17*, Debussy *Images* & *L'Isle joyeuse*, Rachmaninoff *Moments musicaux*).

## Later / Parking Lot

### Continuous Playback, Radio Mode & Atlas Sampled Previews
- **Status:** Idea
- **Idea:** Optional auto-advance through multi-movement works in `piece.html`, shuffle/radio mode through filtered lists in `works.html`, and upgrading `atlas.html` Sound Map previews from the 4-second synth to the shared 10-second sampled instrument engine.

### Web MIDI & Computer Keyboard Play-Along
- **Status:** Idea
- **Idea:** Connect Web MIDI input (or computer keyboard keys) to the 88-key lens in `lens.js` and the Salamander grand piano samples so listeners can play along with a slowed-down A–B loop or test harmonies live.

---

## Recently Implemented (Archive)

- **Piano roll zoom & hover inspection** (`player.js`, `piece.html`) — Trackpad/touch pinch, `Ctrl`/`Alt`+scroll, `+`/`-`/`0` shortcuts, floating `− 1× +` zoom pill, key-signature-aware note pitch/voice/measure hover pill, subtle vertical crosshair, and hovered-note highlight ring.
- **Native vector optical-glass piano roll & 2× supersampling** (`player.js`, `piece.html`) — Translucent opacity-driven shine, tapering sustain ribbons, nearest-pitch chord transitions, `C` octave labels, speed-up options (`0.5×`–`2×`), and Pointer Lock infinite drag-scrubbing.
- **Clickable piano roll, clickable sheet music & A–B practice loop** (`player.js`, `piece.html`).
- **Automatic piano voicing & Top-50 score upgrades** (`voicing.js`, Haydn *Surprise* & *Emperor's Hymn*, Handel *Hallelujah Chorus*, Holst *Thaxted*).
- **All Works ordered by popularity with live 10s sampled audio & piano rolls** (`works.html`, `catalog/popularity.js`, `composers/rolls.js`).
- **Global search & unified sticky header** (`search.js`).
- **Composer timeline & 964-piece 2D Sound Map** (`atlas.html`).
- **Live 88-key keyboard & Circle of Fifths harmony lens** (`lens.js`).
