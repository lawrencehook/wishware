# Music Ideas

Living backlog of not-yet-implemented features and catalog improvements for the Wishware music catalog (1,001 timed, multi-voice scores, 457 synced engraved editions, and offline sampled playback across 41 composers; repertoire gaps tracked in [catalog-gaps.md](catalog-gaps.md)).

## Up Next (Active Queue)

### 1. Remaining Top-25 Sheet Music Gaps (11 remaining)
- **Status:** Partially complete (14/25 covered; 457/1,001 catalog-wide)
- **Idea:** Close the remaining 11 Top-25 works that need non-standard engraving (multi-staff ensemble scores like *Spring*, *Winter*, *Canon in D*, and *Eine kleine Nachtmusik*, DCML/ASAP/PDMX editions without PDFs like *Clair de lune*, *Alla turca*, *La campanella*, and *Liebestraum No. 3*, and repeat/barline edge cases on *Symphony No. 5*, *In the Hall of the Mountain King*, and *Morning Mood*).

### 2. Future Repertoire Depth (Beyond 1,001 Works)
- **Status:** Ongoing (details in [catalog-gaps.md](catalog-gaps.md))
- **Idea:** Add further keyboard composers when clean public-domain MusicXML/Humdrum editions become available (Fanny Mendelssohn *Das Jahr*, Amy Beach solo piano, William Byrd, Enrique Granados *Danzas españolas*, Leoš Janáček *On an Overgrown Path*) and remaining solo cornerstones (Beethoven *Diabelli* / *Eroica* Variations, Schubert D. 958 & D. 959, Mendelssohn *Variations sérieuses*, Schumann *Carnaval* & *Fantasie Op. 17*, Debussy *Images* & *L’Isle joyeuse*, Rachmaninoff *Moments musicaux*).

## Later / Parking Lot

### Continuous Playback, Radio Mode & Atlas Sampled Previews
- **Status:** Idea
- **Idea:** Optional auto-advance through multi-movement works in `piece.html`, shuffle/radio mode through filtered lists in `works.html`, and upgrading `atlas.html` Sound Map previews from the 4-second synth to the shared 10-second sampled instrument engine.

### Web MIDI & Computer Keyboard Play-Along
- **Status:** Idea
- **Idea:** Connect Web MIDI input (or computer keyboard keys) to the 88-key lens in `lens.js` and the Salamander grand piano samples so listeners can play along with a slowed-down A–B loop or test harmonies live.

### Harmonic & Key-Modulation Ribbon in `piece.html`
- **Status:** Idea
- **Idea:** Render a slim color-coded tonal ribbon along the scrubber bar showing local key centers, modulations, and harmonic tension across the entire piece (computed client-side with Krumhansl–Schmuckler key-finding windows — especially illuminating for sonata developments, Bach fugues, and late Romantic chromaticism).

### "Similar Works" Rail via Sound Map Vectors
- **Status:** Idea
- **Idea:** Use the existing musical feature vectors in `composers/atlas.js` (tempo, note density, pitch range, chromaticism, era) to surface a compact "Similar texture & mood" / "Listen next" shelf at the bottom of `piece.html`, letting listeners jump across composers by musical kinship rather than just alphabetical lists.

### Shareable Recital Queues / Custom Playlists
- **Status:** Idea
- **Idea:** Lightweight URL-encoded concert programs (`queue.html` or a collapsible queue drawer) so listeners can assemble, reorder, play straight through, and share a custom recital from any works in the 1,001-piece catalog with zero backend required.

---

## Recently Implemented (Archive)

- **1,001-work catalog milestone (+5 composers, +37 works, +18 synced sheet music editions)** (`catalog/{vivaldi,purcell,clara-schumann,saint-saens,faure}.js`, `tools/midi.py` multi-voice ensemble support, `tools/kern.py` Verovio MIDI fallback) — Added **Antonio Vivaldi** (complete 12-movement *The Four Seasons* scored for solo violin & string orchestra), **Camille Saint-Saëns** (*The Swan* for cello & piano, *Romance Op. 36*, *Danse macabre*), **Gabriel Fauré** (*Pavane Op. 50*, *Après un rêve*), **Clara Schumann** (complete *Quatre Polonaises, Op. 1*), and **Henry Purcell** (*Music for the Funeral of Queen Mary: March*, *The Cold Song*, *Fairest Isle*), plus flagship works for **Haydn** (complete *Sonata Hob. XVI:52*), **Debussy** (*Pour le piano: Sarabande*, *Ballade*), **Ravel** (*Miroirs II: Oiseaux tristes*, *Ma mère l’Oye*), **Brahms** (*Scherzo Op. 4*), **Beethoven** (*“Emperor” Concerto: II. Adagio*), **Schubert** (*Piano Trio No. 2: II. Andante con moto*), **Prokofiev** (*Visions fugitives* Nos. 2 & 3), and **Rachmaninoff** (*Polka italienne*).
- **+104 synchronized sheet music editions (335 → 439)** (`engrave.py` with `pypdfium2`/Pillow fallback, `tools/typeset.py` with `.mxl` + `resvg_py` + fermata-tolerant alignment) — Added synced notation for 5 Top-25 works (*Ode to Joy*, *Swan Lake*, *Lacrimosa*, *Dance of the Sugar Plum Fairy*, *The Entertainer*), 29 *Goldberg Variations*, 42 *WTC Book II* preludes & fugues, *Handel Sarabande* & *Ombra mai fu*, *Mozart Piano Concerto No. 21 Andante*, *Dance of the Little Swans*, *Nutcracker March* & *Pas de deux*, *Schubert Ständchen*, 13 *Chopin First Editions*, 5 *Rachmaninoff Op. 23 Preludes*, all 3 *Rameau* works, *Joplin Solace* & *Bethena*, *C. P. E. Bach Rondo*, *Scriabin Op. 2/1*, *Brahms Ballade Op. 10/1*, *Ravel Le gibet*, *Holst In the Bleak Midwinter*, and *Grieg Åse's Death*.
- **Transposition-invariant melodic motif search** (`motifs.html`, `build.js` → `composers/motifs.js`) — Playable 2-octave keyboard + computer-keyboard input + 8 famous motif presets (`B–A–C–H`, *Dies Irae*, *Beethoven's 5th*, *Für Elise*, *Ode to Joy*, *Chromatic Lament*, *Canon Descent*, *Twinkle*), exact-interval / ignore-repeats / contour-only search across all 964 works in ~2 ms, inline matched-contour plots, live sampled excerpt auditioning at each occurrence, and direct `?t=` jump links into `piece.html`.
- **“Drop the Needle” listening quiz** (`quiz.html`, `?t=`/`?b=` jump support in `piece.html`) — 12-second sampled audio excerpts with anonymized optical-glass piano roll, *Famous / Standard / Deep Cuts* tiers, *Guess piece* & *Guess composer* modes, *Random needle* vs *Opening* placement, editorial briefs on reveal, and direct jump links into `piece.html` at the exact excerpt moment.
- **Piano roll zoom & hover inspection** (`player.js`, `piece.html`) — Trackpad/touch pinch, `Ctrl`/`Alt`+scroll, `+`/`-`/`0` shortcuts, floating `− 1× +` zoom pill, key-signature-aware note pitch/voice/measure hover pill, subtle vertical crosshair, and hovered-note highlight ring.
- **Native vector optical-glass piano roll & 2× supersampling** (`player.js`, `piece.html`) — Translucent opacity-driven shine, tapering sustain ribbons, nearest-pitch chord transitions, `C` octave labels, speed-up options (`0.5×`–`2×`), and Pointer Lock infinite drag-scrubbing.
- **Clickable piano roll, clickable sheet music & A–B practice loop** (`player.js`, `piece.html`).
- **Automatic piano voicing & Top-50 score upgrades** (`voicing.js`, Haydn *Surprise* & *Emperor's Hymn*, Handel *Hallelujah Chorus*, Holst *Thaxted*).
- **All Works ordered by popularity with live 10s sampled audio & piano rolls** (`works.html`, `catalog/popularity.js`, `composers/rolls.js`).
- **Global search & unified sticky header** (`search.js`).
- **Composer timeline & 964-piece 2D Sound Map** (`atlas.html`).
- **Live 88-key keyboard & Circle of Fifths harmony lens** (`lens.js`).
