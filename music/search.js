// Global search across all Wishware composers and works, powered by composers/atlas.js.
// - Inline mode: attaches to #music-search on music/index.html.
// - Palette mode: adds a Search button + "/" & Cmd/Ctrl+K modal dialog on composer.html, piece.html, and atlas.html.
(() => {
    const INITIAL_WORK_LIMIT = 60;
    const PALETTE_WORK_LIMIT = 40;
    const EXAMPLE_QUERIES = ['Moonlight', 'Nocturne', 'Goldberg', 'Canon in D', 'Dvořák', 'Rag'];

    // Fold diacritics, musical accidentals, punctuation, and letter/digit boundaries (e.g. "bwv988" -> "bwv 988").
    function norm(str) {
        if (!str) return '';
        return String(str)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[♯#]/g, ' sharp ')
            .replace(/♭/g, ' flat ')
            .replace(/([a-z])(\d)/g, '$1 $2')
            .replace(/(\d)([a-z])/g, '$1 $2')
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }

    function formatClock(seconds) {
        const s = Math.max(0, Math.round(seconds));
        return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    }

    // Highlight query tokens inside `text` while preserving diacritics and original casing.
    function highlightFragment(text, tokens) {
        const frag = document.createDocumentFragment();
        if (!text) return frag;
        if (!tokens.length) {
            frag.append(document.createTextNode(text));
            return frag;
        }
        // Build folded string alongside original index map.
        let folded = '';
        const origAt = [];
        for (let i = 0; i < text.length; i++) {
            const piece = text[i]
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase();
            for (let k = 0; k < piece.length; k++) {
                folded += piece[k];
                origAt.push(i);
            }
        }
        const ranges = [];
        for (const tok of tokens) {
            if (!tok) continue;
            let pos = 0;
            while ((pos = folded.indexOf(tok, pos)) !== -1) {
                const boundaryOk = tok.length > 1 || pos === 0 || !/[a-z0-9]/.test(folded[pos - 1]);
                if (boundaryOk) {
                    const start = origAt[pos];
                    const end = origAt[pos + tok.length - 1] + 1;
                    ranges.push([start, end]);
                }
                pos += tok.length;
            }
        }
        if (!ranges.length) {
            frag.append(document.createTextNode(text));
            return frag;
        }
        ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
        const merged = [ranges[0]];
        for (let i = 1; i < ranges.length; i++) {
            const prev = merged[merged.length - 1];
            if (ranges[i][0] <= prev[1]) {
                prev[1] = Math.max(prev[1], ranges[i][1]);
            } else {
                merged.push(ranges[i]);
            }
        }
        let cursor = 0;
        for (const [start, end] of merged) {
            if (start > cursor) frag.append(document.createTextNode(text.slice(cursor, start)));
            const mark = document.createElement('mark');
            mark.className = 'ms-hl';
            mark.textContent = text.slice(start, end);
            frag.append(mark);
            cursor = end;
        }
        if (cursor < text.length) frag.append(document.createTextNode(text.slice(cursor)));
        return frag;
    }

    function wordScore(hay, words, tok, exactWeight, prefixWeight, subWeight) {
        if (!hay) return 0;
        for (let i = 0; i < words.length; i++) {
            if (words[i] === tok) return exactWeight;
        }
        for (let i = 0; i < words.length; i++) {
            if (words[i].startsWith(tok)) return prefixWeight;
        }
        return hay.includes(tok) ? subWeight : 0;
    }

    // Lazy loader + pre-normalized search index built from MUSIC_ATLAS.
    let indexPromise = null;
    function loadIndex() {
        if (indexPromise) return indexPromise;
        indexPromise = new Promise((resolve, reject) => {
            const build = () => {
                if (typeof MUSIC_ATLAS === 'undefined') {
                    reject(new Error('Catalog data unavailable'));
                    return;
                }
                const composers = MUSIC_ATLAS.composers.map((c, idx) => {
                    const nameNorm = norm(c.name);
                    const shortNorm = norm(c.short);
                    const eraNorm = norm(c.era);
                    const yearsStr = c.birth != null ? `${c.birth}–${c.death}` : c.era;
                    const allNorm = `${nameNorm} ${shortNorm} ${eraNorm} ${c.birth ?? ''} ${c.death ?? ''} ${norm(c.id)}`;
                    return {
                        idx,
                        id: c.id,
                        name: c.name,
                        short: c.short,
                        years: yearsStr,
                        birth: c.birth,
                        death: c.death,
                        era: c.era,
                        works: c.works,
                        href: 'composer.html?c=' + c.id,
                        nameNorm,
                        nameWords: nameNorm.split(' '),
                        shortNorm,
                        shortWords: shortNorm.split(' '),
                        allNorm,
                    };
                });
                const pieces = MUSIC_ATLAS.pieces.map((p, idx) => {
                    const comp = composers[p[0]];
                    const title = p[1];
                    const sub = p[2] || '';
                    const folder = p[3];
                    const mvt = p[4];
                    const dur = p[5];
                    const hasSheet = !!p[10];
                    const hasSync = !!p[13];
                    const year = p[11];
                    const popRank = p[12] || (idx + 1);
                    const titleNorm = norm(title);
                    const subNorm = norm(sub);
                    const folderNorm = norm(folder);
                    const yearStr = year != null ? String(year) : '';
                    const allNorm = `${titleNorm} ${subNorm} ${comp.nameNorm} ${comp.shortNorm} ${norm(comp.era)} ${yearStr} ${folderNorm}`;
                    return {
                        idx,
                        comp,
                        title,
                        sub,
                        folder,
                        mvt,
                        dur,
                        clock: formatClock(dur),
                        hasSheet,
                        hasSync,
                        year,
                        popRank,
                        href: `piece.html?c=${comp.id}&p=${folder}&m=${mvt}`,
                        titleNorm,
                        titleWords: titleNorm ? titleNorm.split(' ') : [],
                        subNorm,
                        subWords: subNorm ? subNorm.split(' ') : [],
                        folderNorm,
                        allNorm,
                    };
                });
                resolve({ composers, pieces });
            };
            if (typeof MUSIC_ATLAS !== 'undefined') {
                build();
                return;
            }
            const script = document.createElement('script');
            script.src = 'composers/atlas.js';
            script.onload = build;
            script.onerror = () => {
                indexPromise = null;
                reject(new Error('Could not load music catalog'));
            };
            document.head.append(script);
        });
        return indexPromise;
    }

    function runQuery(index, rawQuery, sheetOnly, recOnly) {
        const qNorm = norm(rawQuery);
        const tokens = qNorm ? qNorm.split(' ') : [];

        // Match composers (only when there is text; sheetOnly/recOnly are work-level filters)
        const matchedComposers = [];
        if (tokens.length && !sheetOnly && !recOnly) {
            for (const c of index.composers) {
                let ok = true;
                for (let i = 0; i < tokens.length; i++) {
                    if (!c.allNorm.includes(tokens[i])) {
                        ok = false;
                        break;
                    }
                }
                if (!ok) continue;
                let score = 0;
                if (c.shortNorm === qNorm || c.nameNorm === qNorm || norm(c.id) === qNorm) score += 220;
                else if (c.nameNorm.startsWith(qNorm) || c.shortNorm.startsWith(qNorm)) score += 130;
                for (const tok of tokens) {
                    score += wordScore(c.shortNorm, c.shortWords, tok, 60, 42, 16);
                    score += wordScore(c.nameNorm, c.nameWords, tok, 50, 34, 14);
                }
                matchedComposers.push({ item: c, score });
            }
            matchedComposers.sort((a, b) => b.score - a.score || a.item.idx - b.item.idx);
        }

        // Match works
        const matchedWorks = [];
        if (tokens.length || sheetOnly || recOnly) {
            for (const w of index.pieces) {
                if (sheetOnly && !w.hasSheet) continue;
                if (recOnly && !w.hasSync) continue;
                let ok = true;
                for (let i = 0; i < tokens.length; i++) {
                    if (!w.allNorm.includes(tokens[i])) {
                        ok = false;
                        break;
                    }
                }
                if (!ok) continue;
                let score = 0;
                if (tokens.length) {
                    if (w.titleNorm === qNorm) score += 300;
                    else if (w.titleNorm.startsWith(qNorm)) score += 180;
                    else if (w.titleNorm.includes(qNorm)) score += 110;
                    else if (w.subNorm.includes(qNorm)) score += 80;
                    for (const tok of tokens) {
                        score += wordScore(w.titleNorm, w.titleWords, tok, 42, 28, 16);
                        score += wordScore(w.subNorm, w.subWords, tok, 24, 16, 9);
                        score += wordScore(w.comp.nameNorm, w.comp.nameWords, tok, 20, 14, 7);
                        if (w.folderNorm.includes(tok)) score += 8;
                        if (w.year != null && String(w.year) === tok) score += 14;
                    }
                    if (w.hasSheet) score += 3;
                    score += Math.max(0, 12 - Math.log2(w.popRank));
                }
                matchedWorks.push({ item: w, score });
            }
            if (tokens.length) {
                matchedWorks.sort((a, b) => b.score - a.score || a.item.popRank - b.item.popRank || a.item.idx - b.item.idx);
            } else {
                matchedWorks.sort((a, b) => a.item.popRank - b.item.popRank);
            }
        }

        return {
            tokens,
            composers: matchedComposers.map((x) => x.item),
            works: matchedWorks.map((x) => x.item),
        };
    }

    function searchIconSvg() {
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 20 20');
        svg.setAttribute('width', '16');
        svg.setAttribute('height', '16');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.75');
        svg.setAttribute('aria-hidden', 'true');
        const circle = document.createElementNS(ns, 'circle');
        circle.setAttribute('cx', '8.75');
        circle.setAttribute('cy', '8.75');
        circle.setAttribute('r', '5.75');
        const line = document.createElementNS(ns, 'line');
        line.setAttribute('x1', '13.2');
        line.setAttribute('y1', '13.2');
        line.setAttribute('x2', '17.2');
        line.setAttribute('y2', '17.2');
        line.setAttribute('stroke-linecap', 'round');
        svg.append(circle, line);
        return svg;
    }

    function injectStyles() {
        if (document.getElementById('ms-styles')) return;
        const style = document.createElement('style');
        style.id = 'ms-styles';
        style.textContent = `
[hidden]{display:none!important}
.ms-hl{background:light-dark(rgba(120,92,22,.17),rgba(233,206,128,.22));color:inherit;padding:0 3px;border-radius:2px}

/* Inline directory search */
.ms-bar{display:flex;align-items:center;gap:10px;background:light-dark(#e0e7e7,#131b1a);border:1px solid transparent;border-radius:7px;padding:8px 12px;margin:0 0 22px;transition:border-color .15s,background .15s}
.ms-bar-compact{height:34px;padding:0 11px;margin:0;border-radius:7px;gap:8px;background:light-dark(#dfe6e6,#141d1c);border:1px solid light-dark(rgba(82,91,84,.16),rgba(169,180,172,.14))}
.ms-bar-compact .ms-input{font-size:13.5px;padding:0}
.ms-bar-compact svg{width:14px;height:14px}
.ms-bar-compact .ms-clear{font-size:16px;padding:0 3px}
.ms-bar-compact .ms-kbd{font-size:10.5px;padding:2px 6px}
.ms-bar:focus-within{border-color:var(--gold,light-dark(#785c16,#e9ce80));background:light-dark(#f5f7f7,#111918)}
.ms-bar svg{flex:none;color:var(--muted,light-dark(#525b54,#a9b4ac))}
.ms-input{flex:1;min-width:0;border:0;background:transparent;color:var(--ink,light-dark(#252418,#efede0));font:15.5px/1.35 "Instrument Sans",system-ui,sans-serif;padding:4px 0;outline:none}
.ms-input::placeholder{color:var(--muted,light-dark(#525b54,#a9b4ac));opacity:.85}
.ms-input::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}
.ms-chip{display:inline-flex;align-items:center;gap:6px;flex:none;background:transparent;border:0;border-bottom:1.5px solid transparent;color:var(--muted,light-dark(#525b54,#a9b4ac));font:12.5px/1 "Instrument Sans",system-ui,sans-serif;padding:4px 2px;cursor:pointer;white-space:nowrap;transition:border-color .15s,color .15s}
.ms-chip:hover{color:var(--ink,light-dark(#252418,#efede0))}
.ms-chip[aria-pressed="true"]{border-bottom-color:var(--gold,light-dark(#785c16,#e9ce80));color:var(--gold,light-dark(#785c16,#e9ce80));font-weight:500}
.ms-clear{flex:none;background:none;border:0;color:var(--muted,light-dark(#525b54,#a9b4ac));font:18px/1 system-ui,sans-serif;padding:2px 6px;cursor:pointer}
.ms-clear:hover{color:var(--ink,light-dark(#252418,#efede0))}
.ms-kbd{flex:none;font:11px/1 ui-monospace,monospace;color:light-dark(#444e47,#aebbb2);border:1px solid light-dark(#b0bbb7,#3d4c48);background:light-dark(rgba(255,255,255,.5),rgba(255,255,255,.04));padding:3px 6px;border-radius:4px;user-select:none}
.ms-status{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 16px;margin:0 0 18px;padding-bottom:10px;border-bottom:1px solid var(--rule,light-dark(#cfd7d5,#273230));font-size:13px;color:var(--muted,light-dark(#525b54,#a9b4ac))}
.ms-status-actions{display:inline-flex;align-items:center;gap:14px}
.ms-status-clear{background:none;border:0;padding:0;color:var(--gold,light-dark(#785c16,#e9ce80));font:inherit;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.ms-group-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:22px 0 8px}
.ms-group-head:first-child{margin-top:0}
.ms-group-head h2{font:normal 22px/1.15 Georgia,serif;letter-spacing:-.025em;margin:0}
.ms-group-head span{font:12px/1 ui-monospace,monospace;color:var(--muted,light-dark(#525b54,#a9b4ac))}
.ms-comp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:0 24px;border-top:1px solid var(--rule,light-dark(#cfd7d5,#273230));margin-bottom:24px}
.ms-comp-card{display:flex;flex-direction:column;gap:2px;padding:12px 6px;background:transparent;border:0;border-bottom:1px solid var(--rule,light-dark(#cfd7d5,#273230));transition:background .12s;text-decoration:none;color:inherit}
.ms-comp-card:hover,.ms-comp-card.is-active{background:light-dark(rgba(120,92,22,.055),rgba(233,206,128,.055))}
.ms-comp-card:hover .ms-comp-name,.ms-comp-card.is-active .ms-comp-name{color:var(--gold,light-dark(#785c16,#e9ce80))}
.ms-comp-era{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold,light-dark(#785c16,#e9ce80))}
.ms-comp-name{font:normal 20px/1.18 Georgia,serif;letter-spacing:-.025em}
.ms-comp-meta{font-size:12px;color:var(--muted,light-dark(#525b54,#a9b4ac))}

.ms-work-list{display:flex;flex-direction:column;border-top:1px solid var(--rule,light-dark(#cfd7d5,#273230))}
.ms-work-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:14px;padding:11px 8px;border-bottom:1px solid var(--rule,light-dark(#cfd7d5,#273230));text-decoration:none;color:inherit;transition:background .1s}
.ms-work-row:hover,.ms-work-row.is-active{background:light-dark(rgba(120,92,22,.055),rgba(233,206,128,.055))}
.ms-work-row:hover .ms-work-title,.ms-work-row.is-active .ms-work-title{color:var(--gold,light-dark(#785c16,#e9ce80))}
.ms-work-main{min-width:0}
.ms-work-comp{font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:var(--gold,light-dark(#785c16,#e9ce80));margin-bottom:2px}
.ms-work-title{font:normal 18.5px/1.22 Georgia,serif;letter-spacing:-.02em;color:var(--ink,light-dark(#252418,#efede0))}
.ms-work-sub{font-size:13px;color:var(--muted,light-dark(#525b54,#a9b4ac));margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ms-work-aside{display:flex;align-items:center;gap:10px;flex:none;font:12px/1 ui-monospace,monospace;color:var(--muted,light-dark(#525b54,#a9b4ac));font-variant-numeric:tabular-nums}
.ms-chip-rec:hover{border-color:light-dark(#166a64,#7cd4c8);color:var(--ink,light-dark(#2e2c1c,#efede0))}
.ms-chip-rec[aria-pressed="true"]{border-color:light-dark(#166a64,#7cd4c8);background:light-dark(rgba(22,106,100,.1),rgba(124,212,200,.12));color:light-dark(#166a64,#7cd4c8);font-weight:500}
.ms-badge-sheet{font:10px/1 "Instrument Sans",system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:3px 6px;border:0;border-radius:3px;background:light-dark(rgba(120,92,22,.11),rgba(233,206,128,.13));color:var(--gold,light-dark(#785c16,#e9ce80))}
.ms-badge-rec{font:10px/1 "Instrument Sans",system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:3px 6px;border:0;border-radius:3px;background:light-dark(rgba(22,106,100,.11),rgba(124,212,200,.14));color:light-dark(#166a64,#7cd4c8)}
.ms-more{margin:16px 0 4px;background:transparent;border:1px solid var(--rule,light-dark(#c1c9c6,#36413d));color:var(--ink,light-dark(#2e2c1c,#efede0));font:13.5px "Instrument Sans",system-ui,sans-serif;padding:9px 16px;cursor:pointer;align-self:flex-start}
.ms-more:hover{border-color:var(--gold,light-dark(#836b26,#e9ce80));color:var(--gold,light-dark(#836b26,#e9ce80))}
.ms-empty{padding:28px 20px;background:light-dark(#e3e9e9,#141c1b);border:1px solid var(--rule,light-dark(#c1c9c6,#36413d));text-align:center;color:var(--muted,light-dark(#4c554e,#b4beb6))}
.ms-empty p{margin:0 0 14px}
.ms-examples{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.ms-examples button{background:transparent;border:1px solid var(--rule,light-dark(#c1c9c6,#36413d));color:var(--ink,light-dark(#2e2c1c,#efede0));font:13px "Instrument Sans",system-ui,sans-serif;padding:5px 11px;cursor:pointer}
.ms-examples button:hover{border-color:var(--gold,light-dark(#836b26,#e9ce80));color:var(--gold,light-dark(#836b26,#e9ce80))}

/* Global search trigger button (composer.html, piece.html, atlas.html) */
.ms-trigger{display:inline-flex;align-items:center;gap:7px;background:transparent;border:1px solid light-dark(#b5bdb3,#3a4643);color:light-dark(#4c554e,#b4beb6);font:13px/1 "Instrument Sans",system-ui,sans-serif;padding:6px 10px;border-radius:4px;cursor:pointer;transition:border-color .15s,color .15s;white-space:nowrap}
.ms-trigger:hover{border-color:light-dark(#836b26,#e9ce80);color:light-dark(#2e2c1c,#efede0)}
.ms-trigger svg{width:14px;height:14px;flex:none}
.ms-trigger kbd{font:10.5px/1 ui-monospace,monospace;padding:2px 5px;border:1px solid light-dark(#c1c9c6,#36413d);border-radius:3px;opacity:.85}
nav .ms-trigger{margin-left:auto}
.ms-trigger-bar{width:100%;height:34px;padding:0 11px;border-radius:7px;background:light-dark(#e3e9e9,#141c1b);border-color:light-dark(#b5bdb3,#36413d);justify-content:flex-start;gap:8px;font-size:13.5px}
.ms-trigger-bar span{flex:1;min-width:0;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
nav .ms-trigger-bar{margin-left:0}

/* Command palette dialog */
dialog.ms-dialog{width:min(760px,calc(100vw - 24px));max-height:min(78vh,680px);margin:min(10vh,72px) auto auto;padding:0;border:1px solid light-dark(#b5bdb3,#465043);background:light-dark(#ecf0f2,#0f1516);color:light-dark(#2e2c1c,#efede0);box-shadow:0 24px 64px rgba(0,0,0,.42);overflow:hidden}
dialog.ms-dialog[open]{display:flex;flex-direction:column}
dialog.ms-dialog::backdrop{background:rgba(5,9,10,.62);backdrop-filter:blur(2px)}
.ms-dlg-head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:light-dark(#e3e9e9,#141c1b);border-bottom:1px solid light-dark(#c1c9c6,#313d39)}
.ms-dlg-head svg{flex:none;color:light-dark(#4c554e,#b4beb6)}
.ms-dlg-head .ms-input{font-size:16px}
.ms-dlg-body{overflow-y:auto;padding:14px 16px 18px;flex:1 1 auto;min-height:140px}
.ms-dlg-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:8px 14px;border-top:1px solid light-dark(#c1c9c6,#313d39);background:light-dark(#e3e9e9,#141c1b);font-size:11.5px;color:light-dark(#4c554e,#b4beb6)}
.ms-dlg-foot kbd{font:10.5px/1 ui-monospace,monospace;padding:2px 5px;border:1px solid light-dark(#c1c9c6,#36413d);border-radius:3px}
.ms-dlg-body .ms-comp-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));margin-bottom:16px}
.ms-dlg-body .ms-comp-card{padding:10px 12px}
.ms-dlg-body .ms-comp-name{font-size:18px}
.ms-dlg-body .ms-work-row{padding:10px 8px}
.ms-dlg-body .ms-work-title{font-size:17px}

@media(max-width:600px){
  .ms-kbd,.ms-trigger kbd{display:none}
  .ms-work-row{grid-template-columns:minmax(0,1fr);gap:6px}
  .ms-work-aside{justify-content:flex-start}
}
`;
        document.head.append(style);
    }

    function createSearchView(container, opts) {
        let activeIdx = -1;
        let activeLinks = [];
        let showAll = false;
        const limit = opts.workLimit ?? INITIAL_WORK_LIMIT;

        function setActive(nextIdx, scroll) {
            if (activeIdx >= 0 && activeLinks[activeIdx]) {
                activeLinks[activeIdx].classList.remove('is-active');
            }
            activeIdx = nextIdx;
            if (activeIdx >= 0 && activeLinks[activeIdx]) {
                activeLinks[activeIdx].classList.add('is-active');
                if (scroll) activeLinks[activeIdx].scrollIntoView({ block: 'nearest' });
            }
        }

        function render(index, rawQuery, sheetOnly, recOnly, onPickExample, onClear) {
            container.replaceChildren();
            activeLinks = [];
            activeIdx = -1;

            const trimmed = rawQuery.trim();
            const hasFilter = trimmed.length > 0 || sheetOnly || recOnly;

            if (!hasFilter) {
                if (opts.emptyPrompt) {
                    const box = document.createElement('div');
                    box.className = 'ms-empty';
                    const p = document.createElement('p');
                    p.textContent = `Search across ${index.composers.length} composers and ${index.pieces.length} playable works by title, composer, opus, catalog number, key, or era.`;
                    const ex = document.createElement('div');
                    ex.className = 'ms-examples';
                    for (const sample of EXAMPLE_QUERIES) {
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.textContent = sample;
                        btn.addEventListener('click', () => onPickExample(sample));
                        ex.append(btn);
                    }
                    box.append(p, ex);
                    container.append(box);
                }
                return;
            }

            const res = runQuery(index, trimmed, sheetOnly, recOnly);
            const totalHits = res.composers.length + res.works.length;

            // Status strip
            const status = document.createElement('div');
            status.className = 'ms-status';
            const summary = document.createElement('span');
            const parts = [];
            if (res.composers.length) parts.push(`${res.composers.length} ${res.composers.length === 1 ? 'composer' : 'composers'}`);
            if (res.works.length) parts.push(`${res.works.length} ${res.works.length === 1 ? 'work' : 'works'}`);
            const filterDesc = [sheetOnly && 'synchronized sheet music', recOnly && 'recordings'].filter(Boolean).join(' & ');
            if (!parts.length) {
                summary.textContent = `No matches${trimmed ? ` for “${trimmed}”` : ''}${filterDesc ? ` with ${filterDesc}` : ''}`;
            } else {
                summary.textContent = parts.join(' · ') + (trimmed ? ` matching “${trimmed}”` : '') + (filterDesc ? ` with ${filterDesc}` : '');
            }
            status.append(summary);
            if (opts.statusExtra || onClear) {
                const actions = document.createElement('div');
                actions.className = 'ms-status-actions';
                if (opts.statusExtra) {
                    if (Array.isArray(opts.statusExtra)) actions.append(...opts.statusExtra);
                    else actions.append(opts.statusExtra);
                }
                if (onClear) {
                    const clearBtn = document.createElement('button');
                    clearBtn.type = 'button';
                    clearBtn.className = 'ms-status-clear';
                    clearBtn.textContent = 'Clear search';
                    clearBtn.addEventListener('click', onClear);
                    actions.append(clearBtn);
                }
                status.append(actions);
            }
            container.append(status);

            if (!totalHits) {
                const empty = document.createElement('div');
                empty.className = 'ms-empty';
                const p = document.createElement('p');
                p.textContent = 'Try a composer surname, piece nickname, opus number (Op. 27, BWV 988), key, or era.';
                const ex = document.createElement('div');
                ex.className = 'ms-examples';
                for (const sample of EXAMPLE_QUERIES) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.textContent = sample;
                    btn.addEventListener('click', () => onPickExample(sample));
                    ex.append(btn);
                }
                empty.append(p, ex);
                container.append(empty);
                return;
            }

            // Matching composers
            if (res.composers.length) {
                const head = document.createElement('div');
                head.className = 'ms-group-head';
                const h2 = document.createElement('h2');
                h2.textContent = 'Composers';
                const count = document.createElement('span');
                count.textContent = `${res.composers.length}`;
                head.append(h2, count);
                container.append(head);

                const grid = document.createElement('div');
                grid.className = 'ms-comp-grid';
                for (const c of res.composers) {
                    const card = document.createElement('a');
                    card.className = 'ms-comp-card';
                    card.href = c.href;
                    const era = document.createElement('span');
                    era.className = 'ms-comp-era';
                    era.textContent = `${c.era} · ${c.years}`;
                    const name = document.createElement('span');
                    name.className = 'ms-comp-name';
                    name.append(highlightFragment(c.name, res.tokens));
                    const meta = document.createElement('span');
                    meta.className = 'ms-comp-meta';
                    meta.textContent = `${c.works} ${c.works === 1 ? 'work' : 'works'}`;
                    card.append(era, name, meta);
                    grid.append(card);
                    activeLinks.push(card);
                }
                container.append(grid);
            }

            // Matching works
            if (res.works.length) {
                const head = document.createElement('div');
                head.className = 'ms-group-head';
                const h2 = document.createElement('h2');
                h2.textContent = 'Works';
                const shownCount = showAll ? res.works.length : Math.min(limit, res.works.length);
                const count = document.createElement('span');
                count.textContent = shownCount < res.works.length ? `Showing ${shownCount} of ${res.works.length}` : `${res.works.length}`;
                head.append(h2, count);
                container.append(head);

                const list = document.createElement('div');
                list.className = 'ms-work-list';
                const slice = showAll ? res.works : res.works.slice(0, limit);
                for (const w of slice) {
                    const row = document.createElement('a');
                    row.className = 'ms-work-row';
                    row.href = w.href;

                    const main = document.createElement('div');
                    main.className = 'ms-work-main';
                    const compEl = document.createElement('div');
                    compEl.className = 'ms-work-comp';
                    compEl.append(highlightFragment(w.comp.name, res.tokens));
                    const titleEl = document.createElement('div');
                    titleEl.className = 'ms-work-title';
                    titleEl.append(highlightFragment(w.title, res.tokens));
                    main.append(compEl, titleEl);
                    if (w.sub) {
                        const subEl = document.createElement('div');
                        subEl.className = 'ms-work-sub';
                        subEl.append(highlightFragment(w.sub, res.tokens));
                        main.append(subEl);
                    }

                    const aside = document.createElement('div');
                    aside.className = 'ms-work-aside';
                    if (w.hasSheet) {
                        const badge = document.createElement('span');
                        badge.className = 'ms-badge-sheet';
                        badge.textContent = 'Sheet';
                        badge.title = 'Synchronized engraved sheet music available';
                        aside.append(badge);
                    }
                    if (w.hasSync) {
                        const rec = document.createElement('span');
                        rec.className = 'ms-badge-rec';
                        rec.textContent = 'Recording';
                        rec.title = 'Synchronized audio recording available';
                        aside.append(rec);
                    }
                    if (w.year != null && !(w.sub && w.sub.includes(String(w.year)))) {
                        const yr = document.createElement('span');
                        yr.textContent = String(w.year);
                        aside.append(yr);
                    }
                    const clock = document.createElement('span');
                    clock.textContent = w.clock;
                    aside.append(clock);

                    row.append(main, aside);
                    list.append(row);
                    activeLinks.push(row);
                }
                container.append(list);

                if (!showAll && res.works.length > limit) {
                    const more = document.createElement('button');
                    more.type = 'button';
                    more.className = 'ms-more';
                    more.textContent = `Show all ${res.works.length} matching works`;
                    more.addEventListener('click', () => {
                        showAll = true;
                        render(index, rawQuery, sheetOnly, recOnly, onPickExample, onClear);
                    });
                    container.append(more);
                }
            }
        }

        return {
            render(index, rawQuery, sheetOnly, recOnly, onPickExample, onClear, resetLimit) {
                if (resetLimit) showAll = false;
                render(index, rawQuery, sheetOnly, recOnly, onPickExample, onClear);
            },
            handleNavKey(ev) {
                if (!activeLinks.length) return false;
                if (ev.key === 'ArrowDown') {
                    ev.preventDefault();
                    setActive(activeIdx < activeLinks.length - 1 ? activeIdx + 1 : 0, true);
                    return true;
                }
                if (ev.key === 'ArrowUp') {
                    ev.preventDefault();
                    setActive(activeIdx > 0 ? activeIdx - 1 : activeLinks.length - 1, true);
                    return true;
                }
                if (ev.key === 'Enter') {
                    const target = activeIdx >= 0 ? activeLinks[activeIdx] : activeLinks[0];
                    if (target) {
                        ev.preventDefault();
                        location.href = target.href;
                        return true;
                    }
                }
                return false;
            },
        };
    }

    function isEditableTarget(target) {
        if (!target) return false;
        const tag = target.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    }

    // Mode 1: Inline search on music/index.html (bar in thin topbar, results in main)
    function mountInline(barMount, resultsMount) {
        const composersGrid = document.getElementById('composers');
        const otherCollections = document.getElementById('other-collections');
        const compact = Boolean(resultsMount && resultsMount !== barMount);

        const bar = document.createElement('div');
        bar.className = compact ? 'ms-bar ms-bar-compact' : 'ms-bar';
        bar.setAttribute('role', 'search');

        const input = document.createElement('input');
        input.type = 'search';
        input.className = 'ms-input';
        input.placeholder = compact
            ? 'Search composers and works…'
            : 'Search composers and works… (Moonlight, Nocturne, BWV 988, Dvořák)';
        input.setAttribute('aria-label', 'Search all composers and works');
        input.autocomplete = 'off';
        input.spellcheck = false;

        const sheetBtn = document.createElement('button');
        sheetBtn.type = 'button';
        sheetBtn.className = 'ms-chip';
        sheetBtn.setAttribute('aria-pressed', 'false');
        sheetBtn.textContent = 'Sheet music';
        sheetBtn.title = 'Show only works with synchronized engraved sheet music';

        const recBtn = document.createElement('button');
        recBtn.type = 'button';
        recBtn.className = 'ms-chip ms-chip-rec';
        recBtn.setAttribute('aria-pressed', 'false');
        recBtn.textContent = 'Recordings';
        recBtn.title = 'Show only works with synchronized audio recordings';

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'ms-clear';
        clearBtn.setAttribute('aria-label', 'Clear search');
        clearBtn.textContent = '×';
        clearBtn.hidden = true;

        const kbd = document.createElement('kbd');
        kbd.className = 'ms-kbd';
        kbd.textContent = '/';
        kbd.title = 'Press / to search';

        if (compact) {
            bar.append(searchIconSvg(), input, clearBtn, kbd);
        } else {
            bar.append(searchIconSvg(), input, sheetBtn, recBtn, clearBtn, kbd);
        }

        const results = document.createElement('div');
        results.id = 'search-results';
        results.setAttribute('aria-live', 'polite');
        results.hidden = true;

        if (compact) {
            barMount.append(bar);
            resultsMount.append(results);
        } else {
            barMount.append(bar, results);
        }

        let sheetOnly = false;
        let recOnly = false;
        let cachedIndex = null;
        const view = createSearchView(results, { workLimit: INITIAL_WORK_LIMIT, emptyPrompt: false, statusExtra: compact ? [sheetBtn, recBtn] : null });

        function syncUrl() {
            const url = new URL(location.href);
            const q = input.value.trim();
            if (q) url.searchParams.set('q', q);
            else url.searchParams.delete('q');
            if (sheetOnly) url.searchParams.set('sheet', '1');
            else url.searchParams.delete('sheet');
            if (recOnly) url.searchParams.set('rec', '1');
            else url.searchParams.delete('rec');
            history.replaceState(null, '', url.pathname + url.search + url.hash);
        }

        function clearAll() {
            input.value = '';
            sheetOnly = false;
            recOnly = false;
            sheetBtn.setAttribute('aria-pressed', 'false');
            recBtn.setAttribute('aria-pressed', 'false');
            update(true);
            input.focus();
        }

        function pickExample(q) {
            input.value = q;
            sheetOnly = false;
            recOnly = false;
            sheetBtn.setAttribute('aria-pressed', 'false');
            recBtn.setAttribute('aria-pressed', 'false');
            update(true);
            input.focus();
        }

        function update(resetLimit) {
            const active = input.value.trim().length > 0 || sheetOnly || recOnly;
            clearBtn.hidden = !active;
            kbd.hidden = active || document.activeElement === input;
            syncUrl();

            if (!active) {
                results.hidden = true;
                if (barMount._filterRow) barMount._filterRow.hidden = true;
                if (composersGrid) composersGrid.hidden = false;
                if (otherCollections) otherCollections.hidden = false;
                return;
            }
            if (composersGrid) composersGrid.hidden = true;
            if (otherCollections) otherCollections.hidden = true;
            if (barMount._filterRow) barMount._filterRow.hidden = false;
            results.hidden = false;

            if (!cachedIndex) {
                results.textContent = 'Loading catalog…';
                loadIndex()
                    .then((idx) => {
                        cachedIndex = idx;
                        if (!compact) {
                            input.placeholder = `Search ${idx.composers.length} composers and ${idx.pieces.length} works… (Moonlight, Nocturne, BWV 988, Dvořák)`;
                        }
                        update(true);
                    })
                    .catch((err) => {
                        results.textContent = err.message;
                    });
                return;
            }
            view.render(cachedIndex, input.value, sheetOnly, recOnly, pickExample, clearAll, resetLimit);
        }

        // Preload index quietly once idle so the first keystroke is instant.
        const preload = () => {
            loadIndex()
                .then((idx) => {
                    cachedIndex = idx;
                    if (!compact) {
                        input.placeholder = `Search ${idx.composers.length} composers and ${idx.pieces.length} works… (Moonlight, Nocturne, BWV 988, Dvořák)`;
                    }
                })
                .catch(() => {});
        };
        if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 1200 });
        else setTimeout(preload, 250);

        input.addEventListener('input', () => update(true));
        input.addEventListener('focus', () => {
            kbd.hidden = true;
            preload();
        });
        input.addEventListener('blur', () => {
            kbd.hidden = input.value.trim().length > 0 || sheetOnly || recOnly;
        });
        input.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape') {
                if (input.value || sheetOnly || recOnly) {
                    ev.preventDefault();
                    clearAll();
                } else {
                    input.blur();
                }
                return;
            }
            view.handleNavKey(ev);
        });

        sheetBtn.addEventListener('click', () => {
            sheetOnly = !sheetOnly;
            sheetBtn.setAttribute('aria-pressed', String(sheetOnly));
            update(true);
        });
        recBtn.addEventListener('click', () => {
            recOnly = !recOnly;
            recBtn.setAttribute('aria-pressed', String(recOnly));
            update(true);
        });
        clearBtn.addEventListener('click', clearAll);

        document.addEventListener('keydown', (ev) => {
            if ((ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !isEditableTarget(ev.target)) ||
                ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k')) {
                ev.preventDefault();
                input.focus();
                input.select();
            }
        });

        // Restore ?q=, ?sheet=1, or ?rec=1 if present in URL
        const params = new URLSearchParams(location.search);
        const initQ = params.get('q') || '';
        const initSheet = params.get('sheet') === '1';
        const initRec = params.get('rec') === '1';
        if (initQ || initSheet || initRec) {
            input.value = initQ;
            sheetOnly = initSheet;
            recOnly = initRec;
            sheetBtn.setAttribute('aria-pressed', String(sheetOnly));
            recBtn.setAttribute('aria-pressed', String(recOnly));
            update(true);
        }
    }

    // Mode 2: Global Search Palette on subpages (composer.html, piece.html, atlas.html, works.html)
    function mountPalette() {
        const searchSlot = document.querySelector('[data-music-search-slot]');
        const nav = document.querySelector('main > nav');
        const headerActions = document.querySelector('.header-actions');

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = searchSlot ? 'ms-trigger ms-trigger-bar' : 'ms-trigger';
        trigger.setAttribute('aria-label', 'Search all composers and works');
        const label = document.createElement('span');
        label.textContent = searchSlot ? 'Search composers and works…' : 'Search';
        const kbd = document.createElement('kbd');
        kbd.textContent = '/';
        trigger.append(searchIconSvg(), label, kbd);

        // Place trigger naturally in the page header/nav
        if (searchSlot) {
            searchSlot.append(trigger);
        } else if (nav) {
            nav.append(trigger);
        } else if (headerActions) {
            headerActions.prepend(trigger);
        } else {
            return;
        }

        const dialog = document.createElement('dialog');
        dialog.className = 'ms-dialog';
        dialog.setAttribute('aria-label', 'Search all composers and works');

        const head = document.createElement('div');
        head.className = 'ms-dlg-head';

        const input = document.createElement('input');
        input.type = 'search';
        input.className = 'ms-input';
        input.placeholder = 'Search all composers and works…';
        input.setAttribute('aria-label', 'Search all composers and works');
        input.autocomplete = 'off';
        input.spellcheck = false;

        const sheetBtn = document.createElement('button');
        sheetBtn.type = 'button';
        sheetBtn.className = 'ms-chip';
        sheetBtn.setAttribute('aria-pressed', 'false');
        sheetBtn.textContent = 'Sheet music';

        const recBtn = document.createElement('button');
        recBtn.type = 'button';
        recBtn.className = 'ms-chip ms-chip-rec';
        recBtn.setAttribute('aria-pressed', 'false');
        recBtn.textContent = 'Recordings';

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'ms-clear';
        closeBtn.setAttribute('aria-label', 'Close search');
        closeBtn.textContent = '×';

        head.append(searchIconSvg(), input, sheetBtn, recBtn, closeBtn);

        const body = document.createElement('div');
        body.className = 'ms-dlg-body';

        const foot = document.createElement('div');
        foot.className = 'ms-dlg-foot';
        const hint = document.createElement('span');
        hint.innerHTML = '<kbd>↑</kbd> <kbd>↓</kbd> navigate · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close';
        const links = document.createElement('span');
        links.style.display = 'inline-flex';
        links.style.gap = '14px';
        const worksLink = document.createElement('a');
        worksLink.href = 'works.html';
        worksLink.textContent = 'All works →';
        worksLink.style.textDecoration = 'underline';
        worksLink.style.textUnderlineOffset = '3px';
        const allLink = document.createElement('a');
        allLink.href = 'index.html';
        allLink.textContent = 'All composers →';
        allLink.style.textDecoration = 'underline';
        allLink.style.textUnderlineOffset = '3px';
        links.append(worksLink, allLink);
        foot.append(hint, links);

        dialog.append(head, body, foot);
        document.body.append(dialog);

        let sheetOnly = false;
        let recOnly = false;
        let cachedIndex = null;
        const view = createSearchView(body, { workLimit: PALETTE_WORK_LIMIT, emptyPrompt: true });

        function pickExample(q) {
            input.value = q;
            sheetOnly = false;
            recOnly = false;
            sheetBtn.setAttribute('aria-pressed', 'false');
            recBtn.setAttribute('aria-pressed', 'false');
            renderBody(true);
            input.focus();
        }

        function clearQuery() {
            input.value = '';
            sheetOnly = false;
            recOnly = false;
            sheetBtn.setAttribute('aria-pressed', 'false');
            recBtn.setAttribute('aria-pressed', 'false');
            renderBody(true);
            input.focus();
        }

        function renderBody(resetLimit) {
            if (!cachedIndex) {
                body.textContent = 'Loading catalog…';
                loadIndex()
                    .then((idx) => {
                        cachedIndex = idx;
                        input.placeholder = `Search ${idx.composers.length} composers and ${idx.pieces.length} works…`;
                        renderBody(true);
                    })
                    .catch((err) => {
                        body.textContent = err.message;
                    });
                return;
            }
            const q = input.value.trim();
            allLink.href = q ? 'index.html?q=' + encodeURIComponent(q) : 'index.html';
            view.render(cachedIndex, input.value, sheetOnly, recOnly, pickExample, q || sheetOnly || recOnly ? clearQuery : null, resetLimit);
        }

        function open() {
            if (!dialog.open) dialog.showModal();
            renderBody(false);
            input.focus();
            input.select();
        }

        trigger.addEventListener('click', open);
        closeBtn.addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', (ev) => {
            if (ev.target === dialog) dialog.close();
        });
        dialog.addEventListener('keydown', (ev) => {
            if (ev.key === ' ') ev.stopPropagation();
        });
        input.addEventListener('input', () => renderBody(true));
        input.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape') {
                ev.preventDefault();
                if (input.value || sheetOnly || recOnly) {
                    clearQuery();
                } else {
                    dialog.close();
                }
                return;
            }
            view.handleNavKey(ev);
        });
        sheetBtn.addEventListener('click', () => {
            sheetOnly = !sheetOnly;
            sheetBtn.setAttribute('aria-pressed', String(sheetOnly));
            renderBody(true);
        });
        recBtn.addEventListener('click', () => {
            recOnly = !recOnly;
            recBtn.setAttribute('aria-pressed', String(recOnly));
            renderBody(true);
        });

        document.addEventListener('keydown', (ev) => {
            if ((ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !isEditableTarget(ev.target)) ||
                ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k')) {
                ev.preventDefault();
                open();
            }
        });
    }

    injectStyles();
    const inlineBarMount = document.getElementById('music-search-bar');
    const inlineMount = document.getElementById('music-search');
    if (inlineBarMount) {
        mountInline(inlineBarMount, inlineMount || inlineBarMount);
    } else if (inlineMount) {
        mountInline(inlineMount);
    } else {
        mountPalette();
    }
})();
