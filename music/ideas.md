# Music Ideas

Living backlog of not-yet-implemented features and catalog improvements for the Wishware music catalog (1,039 timed, multi-voice scores, 491 synced engraved editions, and offline sampled playback across 59 composers plus Traditional & Folk; repertoire gaps tracked in [catalog-gaps.md](catalog-gaps.md)).

## Up Next (Active Queue)

### 1. Remaining Top-25 Sheet Music Gaps (11 remaining)
- **Status:** Partially complete (14/25 covered; 457/1,001 catalog-wide)
- **Idea:** Close the remaining 11 Top-25 works that need non-standard engraving (multi-staff ensemble scores like *Spring*, *Winter*, *Canon in D*, and *Eine kleine Nachtmusik*, DCML/ASAP/PDMX editions without PDFs like *Clair de lune*, *Alla turca*, *La campanella*, and *Liebestraum No. 3*, and repeat/barline edge cases on *Symphony No. 5*, *In the Hall of the Mountain King*, and *Morning Mood*).

### 2. Future Repertoire Depth (Beyond 1,001 Works)
- **Status:** Ongoing (details in [catalog-gaps.md](catalog-gaps.md))
- **Idea:** Add further keyboard composers when clean public-domain MusicXML/Humdrum editions become available (Fanny Mendelssohn *Das Jahr*, Amy Beach solo piano, William Byrd, Enrique Granados *Danzas españolas*, Leoš Janáček *On an Overgrown Path*) and remaining solo cornerstones (Beethoven *Diabelli* / *Eroica* Variations, Schubert D. 958 & D. 959, Mendelssohn *Variations sérieuses*, Schumann *Carnaval* & *Fantasie Op. 17*, Debussy *Images* & *L’Isle joyeuse*, Rachmaninoff *Moments musicaux*).

## Later / Parking Lot

### Continuous Playback & Radio Mode
- **Status:** Deferred
- **Idea:** Optional auto-advance through multi-movement works in `piece.html` and shuffle/radio mode through filtered lists in `works.html`.

### Upgraded Live Harmony Lens with Roman Numerals
- **Status:** Deferred
- **Idea:** Enhance `lens.js` with key-relative Roman numerals alongside chord names (e.g. `ii⁶ → V⁷ → I`) and a short progression trail of recent chords.

### Web MIDI & Computer Keyboard Play-Along
- **Status:** Idea
- **Idea:** Connect Web MIDI input (or computer keyboard keys) to the 88-key lens in `lens.js` and the Salamander grand piano samples so listeners can play along with a slowed-down A–B loop or test harmonies live.

### Shareable Recital Queues / Custom Playlists
- **Status:** Idea
- **Idea:** Lightweight URL-encoded concert programs (`queue.html` or a collapsible queue drawer) so listeners can assemble, reorder, play straight through, and share a custom recital from any works in the catalog with zero backend required.

### Further Non-Classical & Open-Licensed Shelves (Future Expansion)
- **Status:** Partially implemented (Early Jazz/Ragtime/Boogie-Woogie/Tango, Traditional & Folk, non-Western collection links, and the *Icons in Film & Games* tour shipped in Wave 4)
- **Copyright boundary:** Modern film/game scores (OSRS, Pokémon, *Lord of the Rings*, etc.) remain under active copyright; US public domain currently covers works published **≤ 1930**, plus explicitly open-licensed (`CC0` / `CC BY` / `CC BY-SA` / `GPL`) compositions.
- **Remaining candidate collections:**
  1. **Open-Licensed Video Game Soundtracks (`CC0` / `CC BY` / `CC BY-SA` / `GPL`)** — *OpenGameArt.org* (`CC0`/`CC BY` JRPG, medieval/fantasy & chiptune MIDI/tracker scores), *The Battle for Wesnoth* (GPLv2 fantasy orchestral RPG), *0 A.D.* (`CC BY-SA 3.0`), and *Kevin MacLeod / Incompetech* (`CC BY 4.0`).
  2. **More Early Jazz, Blues & Ragtime (≤ 1930, US PD)** — James P. Johnson (*Charleston*), W. C. Handy (*St. Louis Blues*), Joseph Lamb (*American Beauty Rag*), Ernesto Nazareth (*Odeon*).
  3. **Silent Film & Early Cinema Photoplay Scores (1910s–1920s, US PD)** — J. S. Zamecnik's *Sam Fox Moving Picture Music*, Erno Rapée's *Motion Picture Moods* (1924), and Saint-Saëns's *L’Assassinat du duc de Guise* (1908).
  4. **Expanded Traditional Folk & World Melodies (100% PD)** — Full two-hand editions of *Korobeiniki* (1861), *Scarborough Fair*, *Auld Lang Syne*, *Sakura*, and *The Session* Irish/Scottish ABC tune corpus.

---

## Recently Implemented (Archive)

- **Curated Listening Tours (`tours.html`)** — Added six guided audio journeys (*Icons in Film & Games*, *From Ragtime to Jazz, Boogie & Tango*, *Storms, Seasons & Water*, *The Birth of the Nocturne*, *Women Composers Across Two Centuries*, and *Around the World in Folk & Tradition*) with editorial "what to listen for" notes, inline 12-second multi-instrument sampled previews with live piano rolls, hands-free guided tour auto-advance, URL deep-linking (`?tour=...`), and direct links to the four bundled non-Western collections (`guqin/`, `jeongganbo/`, `carnatic/`, `ottoman/`).
- **Wave 4 — Early Jazz, Ragtime, Boogie-Woogie, Tango & Traditional Folk (+5 composers + Traditional & Folk collection, +14 works, +14 synced scores, +14 verified YouTube recordings)** (`catalog/{botsford,james-scott,morton,matos-rodriguez,pinetop-smith,traditional}.js`, `build.js`, `atlas.js`, `works.html`, `motifs.html`, `quiz.html`, `search.js`, `index.html`) — Grew the catalog to **59 composers + Traditional & Folk** and **1,039 works** (**491 synced sheet music editions**), adding **Jelly Roll Morton** (*King Porter Stomp*, *Black Bottom Stomp*), **James Scott** (*Frog Legs Rag*), **George Botsford** (*Black and White Rag*), **Gerardo Matos Rodríguez** (*La Cumparsita*), **Pinetop Smith** (*Pinetop’s Boogie Woogie* with his 1929 original recording), and a curated **Traditional & Folk** collection (*Greensleeves*, *Danny Boy / Londonderry Air*, *King of the Fairies*, *Swallowtail Jig*, *Drunken Sailor*, *Santa Lucia*, *Funiculì, Funiculà*, *Kalinka*), plus linked all four bundled non-Western collections (`guqin/`, `jeongganbo/`, `carnatic/`, `ottoman/`) from `index.html`.

- **Wave 3 — Opera, Orchestral & American Icons (+13 composers, +24 works, +20 synced scores, +24 YouTube recordings)** (`catalog/{gershwin,strauss-ii,elgar,bizet,rimsky-korsakov,offenbach,paganini,mahler,borodin,verdi,puccini,wagner,sousa}.js`) — Grew the catalog from 41 → **54 composers** and 1,001 → **1,025 works** (477 synced sheet music editions), adding **George Gershwin** (*Rhapsody in Blue*), **Johann Strauss II** (*The Blue Danube*, *Annen-Polka*), **Edward Elgar** (*Nimrod*, *Pomp and Circumstance No. 1*), **Georges Bizet** (*Carmen: Habanera* & *Prelude*), **Nikolai Rimsky-Korsakov** (*Flight of the Bumblebee*, *Scheherazade*), **Jacques Offenbach** (*Can-Can*, *Barcarolle*), **Niccolò Paganini** (*Caprice No. 24* on `soloViolin`), **Gustav Mahler** (*Symphony No. 5: Adagietto*), **Alexander Borodin** (*String Quartet No. 2* on 4-voice strings, *Polovtsian Dances*), **Giuseppe Verdi** (*La donna è mobile*, *Brindisi*), **Giacomo Puccini** (*Nessun dorma* on `cello` + `piano`, *O mio babbino caro*), **Richard Wagner** (*Liebestod*, *Bridal Chorus*), and **John Philip Sousa** (*The Stars and Stripes Forever*, *El Capitan*, *Hands Across the Sea*).
- **Harmonic key-modulation ribbon, Similar Works shelf, per-voice instrument swapper, 10s multi-instrument Atlas previews, and shareable moment/loop links** (`piece.html`, `player.js`, `atlas.html`, `atlas.js`) — Added a clickable Krumhansl–Schmuckler + Viterbi key-modulation strip directly below the piano roll; a cross-composer *"Similar texture & mood"* discovery shelf powered by Atlas vectors; per-voice split pills allowing live instrument swapping across all 9 bundled sample banks (`piano`, `harpsichord`, `organ`, `soloViolin`, `violin`, `viola`, `cello`, `flute`, `contrabass`) with one-click reset; upgraded `atlas.html` Sound Map previews to 10-second multi-instrument sampled audio with expressive voicing; and one-click `Share link` deep-linking for exact timestamp (`?t=`), A–B loop (`?a=&z=`), and custom BPM (`?bpm=`).
- **Zero-shift ±1 BPM tempo stepper & fixed-position zoom pill** (`piece.html`, `player.js`) — Replaced the coarse speed multiplier dropdown with a ±1 BPM stepper (hold-to-repeat, `Shift` ±5, direct typing, always-present `orig` / `↺` reset slot, duration-weighted median BPM + live local BPM readout on multi-tempo pieces) and locked zoom pill button widths so controls never shift horizontally.
- **41 verified YouTube recordings** (`catalog/sources/*.json`) — Attached embeddable performances with exact movement chapter timestamps for all 12 movements of Vivaldi's *Four Seasons* (Voices of Music), all other new additions, and missing Top-60 staples.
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
