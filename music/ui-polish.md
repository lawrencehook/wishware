# Music UI Polish Plan

Page-by-page UI fine-tuning tracker for the Wishware Music app (`music/`). Each entry covers one distinct page template ("genre" of page), reviewing **visual hierarchy, alignment, spacing, organization, light/dark color contrast, interactive states, and mobile layout**.

## Design Principles & Guidelines
1. **Hairlines and whitespace over boxes:** Avoid wrapping every item in bordered cards; separate entries with fine `1px` rules, consistent alignment, and subtle hover/active washes.
2. **Aligned columnar lists over bulky grids:** Favor compact, scannable rows with dedicated fixed columns and `tabular-nums` right-aligned stats (`—` for zero/absent values).
3. **Explicit typographic and tonal hierarchy:** Lead with high-contrast serif names and primary metrics; step secondary copy/stats back into muted tones; keep structural labels quiet (`10px` tracked uppercase).
4. **Restrained headings and zero redundant chrome:** Keep titles proportionate; strip redundant kickers, decorative arrows, and repeated buttons when an existing element can carry the action.
5. **Direct interaction on musical visuals:** Let musical elements (such as piano rolls) act directly as playback controls, staying calm at rest and revealing subtle cues on hover/focus.
6. **One clear progress signal:** Prefer a single honest indicator (like a sweeping vertical playhead + quiet row highlight) over competing animations or rings.
7. **Crisp micro-visualizations:** Render previews as fine `1.5px` horizontal piano-roll note bars scaled to device pixel ratio rather than oversized dots.
8. **Structural breathing room between controls and data:** Give filter tabs, sort/status controls, and table headers distinct bands, vertical separation, and generous column gutters so right-aligned clusters never crowd each other.
9. **Sticky context for long lists:** Pin table column headers flush beneath the sticky top bar (`top: var(--topbar-h)`) with a frosted surface while scrolling.
10. **Disambiguate metadata and back density with catalog depth:** Expand ambiguous short titles (`Prelude` → `BWV 1007: Prelude`), avoid duplicate stats, and enrich thin entries rather than hiding them.

---

## 0. Shared Design System & Chrome
*Touches every core catalog page.*

- **Files:** `composer.css`, `search.js`, `../site-theme.js`
- **Scope:** Shared color tokens (light & dark), typography scale, sticky `.topbar` alignment across all pages, global search bar & modal palette, shared buttons/pills/chips/links, footer consistency, focus-visible rings, `prefers-reduced-motion`.
- **Status:** `[x] Done`

---

## Core Catalog Page Types (8 Templates)

### 1. Directory / Music Home
- **File:** `music/index.html`
- **Representative URL:** `/music/index.html`
- **What's on the page:** Topbar with site nav + centered search, restrained "Composers" header + borderless explore links, era filter tabs, count/audio-status/sort subbar, sticky columnar composer list (Years · Composer & highlights · Era · clickable 10s piano-roll preview · Works · Sheets · Time), hairline 2-column "Beyond Western Staff Notation" section, archive footer.
- **Status:** `[x] Done`

### 2. Composer Page
- **File:** `music/composer.html`
- **Representative URLs:** `?c=chopin` (large catalog + sections), `?c=bach` (prelude/fugue pair rows), `?c=pinetop-smith` (single-work composer), `?c=traditional` (collection)
- **What's on the page:** Back nav + search topbar, composer name/years/bio/Wikipedia link, Featured cards grid with mini portraits, catalog sections (single-row works and paired prelude/fugue rows), credits footer.
- **Status:** `[~] Preliminary pass done`

### 3. Song / Piece Player
- **File:** `music/piece.html` (+ `player.js`, `lens.js`)
- **Representative URLs:** `?c=chopin&p=chopin-three-nocturnes-op-9&m=1` (2-voice piano + synced sheet + recording), `?c=vivaldi&p=vivaldi-spring&m=0` (5-voice ensemble + instrument swapper), `?c=pinetop-smith&p=smith-pinetops-boogie-woogie&m=0` (synced boogie-woogie)
- **What's on the page:** Compact 2-column header (title/sub left, brief/Wikipedia right), sticky top command bar (`top: 56px`: Play, seek, measure readout, ±1 BPM stepper, Loop A–B, expandable `Voices (N) ▾` tray with live dot indicators), borderless view tabs (`Roll + Sheet` / `Sheet only` / `Keyboard & Harmony` / `Recording` + `Full score (PDF)` & `Share link`), compact piano roll + modulation ribbon + synced sheet music fitting above the fold, single-row Prev/Next + credits, balanced 4-column "Similar texture & mood" shelf.
- **Status:** `[x] Done`

### 4. All Works Directory
- **File:** `music/works.html`
- **Representative URL:** `/music/works.html`
- **What's on the page:** Title header + hub link, filter/control row (text search, sort select, era select, composer select, Sheet music chip, Reset), status/audio bar, popularity-ranked work rows (rank, circular progress play button, composer/title/subtitle, inline 10s animated piano roll, sheet badge/year/duration), pagination, footer.
- **Status:** `[~] Preliminary pass done`

### 5. Listening Tours
- **File:** `music/tours.html`
- **Representative URLs:** `?tour=cinema`, `?tour=jazz-ragtime`, `?tour=folk-world`
- **What's on the page:** Header + hub links, 6-tour selector tab grid, active tour hero (eyebrow, title, description, "Play tour from stop 1" CTA), numbered vertical-rail stop cards (circular play button, composer/context/sheet badge, title, "what to listen for" note, 12s animated mini piano roll, Open full score link), "Beyond Western Staff Notation" 4-card shelf, footer.
- **Status:** `[~] Preliminary pass done`

### 6. Timeline & Sound Map (Atlas)
- **File:** `music/atlas.html` (+ `atlas.js`)
- **Representative URL:** `/music/atlas.html`
- **What's on the page:** Header, era legend filter chips, interactive Composer Lifespan Timeline canvas + hover-year readout ("alive in year X"), Sound Map preset buttons + X/Y/Color selects + search/sheet filters, 2D scatter plot canvas, Inspector side panel (badges, composer/year, 4 metric boxes, 10s Preview / Open piece / Surprise me buttons), footer.
- **Status:** `[~] Preliminary pass done`

### 7. Drop the Needle (Listening Quiz)
- **File:** `music/quiz.html`
- **Representative URL:** `/music/quiz.html`
- **What's on the page:** Compact header + score/streak readout, difficulty/mode/needle selector row, anonymized optical-glass excerpt player + playback controls + hint/reveal buttons, 4-choice answer grid, post-guess reveal card (verdict, brief, Open in player, Next round), 10-round summary card, keyboard shortcuts bar, footer.
- **Status:** `[~] Preliminary pass done`

### 8. Motif Search
- **File:** `music/motifs.html`
- **Representative URL:** `/music/motifs.html`
- **What's on the page:** Header, famous motif preset chips, playable 2-octave on-screen piano keyboard + entered-note pill strip + Play/Undo/Clear buttons, matching mode segmented control (Exact / Ignore repeats / Contour) + era/sort filters, match result cards with inline contour plots, occurrence jump/audition pills, pagination, footer.
- **Status:** `[~] Preliminary pass done`

---

## Standalone Specialty & Non-Western Collections (Optional Second Pass)
*Self-contained pages with their own inline CSS; worth checking for shared theme polish, nav consistency, and contrast after the core 8 templates.*

- `[ ]` **Guqin · Shenqi Mipu** — `music/guqin/index.html` (interactive string diagram, woodblock folio, filterable 64-title handbook)
- `[ ]` **Jeongganbo** — `music/jeongganbo/index.html` (Korean court-grid notation viewer + manuscript cursor)
- `[ ]` **Carnatic · The Five Elements** — `music/carnatic/index.html` (5 temple kṛtis with rāga metadata + phrase-synced playback)
- `[ ]` **Ottoman Saz Semâîsi** — `music/ottoman/index.html` (39 scores across 29 makams with 53-TET playback + cycle SVG)
- `[ ]` **Change Ringing & Archive** — `music/change-ringing/index.html`, `music/archive/index.html`

---

## Suggested Review Order
1. **Shared Design System (`composer.css` + `search.js`)** — establish clean tokens & header rules first, or refine alongside page #1.
2. **Music Home (`index.html`)** — the front door and navigation hub.
3. **Song / Piece Player (`piece.html`)** — the centerpiece experience (highest density of controls and visual elements).
4. **Composer Page (`composer.html`)** — bridge between Home and Song.
5. **All Works (`works.html`)** & **Listening Tours (`tours.html`)** — browsing/discovery lists.
6. **Atlas (`atlas.html`)**, **Drop the Needle (`quiz.html`)**, **Motif Search (`motifs.html`)** — interactive tools.
7. **Standalone non-Western / specialty pages** (optional polish pass for visual harmony with the core app).
