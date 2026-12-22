"""Cut engraved piano scores into pages the player can follow measure by measure.

For each movement of pieces/<folder>/ that catalog.js gives a PDF edition (see `sources`
there), this renders the PDF, finds every staff system and barline, and writes

    s3://lawrencehook-public/music/notation/<folder>/<movement index>-<page>.webp   the rendered pages (uploaded to S3)
    music/notation/<folder>/<movement index>.js                                      ENGRAVING = {width, pdf, pickup, systems, bars, play}

systems are {file, imageHeight, y, h} and bars are [system, x, width] in print order, all in
pixels. play lists what is heard, in order: [beat (quarter notes), index into bars], so a
repeated passage points at the same printed measures twice.

A movement is skipped, with a message, when the printed measures cannot be matched to the
measures in measures.js (one literal repeat is understood; anything else is not). Nothing is
written for it and its page shows no sheet music. --debug saves each page with the detected
systems and barlines drawn on it, next to the downloaded PDF.

The repeat signs and first and second endings of the print are read too. For a movement
imported by tools/midi.py that plays once through, --repeats writes the passages to play, in
order, to that movement's entry in tools/imports.json; run midi.py again to unfold the notes,
then this script again to match the unfolded measures to the print.

Needs: Ghostscript (gs), cwebp (or Pillow WebP), AWS CLI (unless --no-upload), and Python with numpy and pillow.
Usage: python music/engrave.py --work <scratch dir for downloads> [--no-upload] <folder> [<folder> ...]
"""
import argparse
import json
import shutil
import subprocess
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent

# Where measures.js and the print disagree, keyed by (folder, movement index).
# LONG: a printed measure (index in print order, a pickup counting as 0) that measures.js
# splits into several, as it does with an unmeasured cadenza.
LONG = {
    ('chopin-three-nocturnes-op-9', 1): {32: 4},
    ('chopin-three-nocturnes-op-9', 2): {155: 8},
}
# PICKUP: quarter notes before the first barline, where measures.js starts measure 1 at the
# pickup and so draws every barline early.
PICKUP = {
    ('chopin-24-preludes-op-28', 6): 1,
}
PIECES = HERE / 'pieces'
DPI = 150
S3_BUCKET = 'lawrencehook-public'
S3_CACHE_CONTROL = 'public, max-age=31536000, immutable'


def upload_to_s3(local_path, s3_key, content_type='image/webp', bucket=S3_BUCKET):
    """Upload a rendered engraving asset to S3 with immutable caching."""
    aws_bin = shutil.which('aws') or 'aws.cmd'
    subprocess.run([
        aws_bin, 's3', 'cp', str(local_path), f's3://{bucket}/{s3_key}',
        '--content-type', content_type,
        '--cache-control', S3_CACHE_CONTROL,
    ], check=True)


def runs(flags):
    """[start, end) of each run of True values."""
    edges = np.flatnonzero(np.diff(np.concatenate(([0], flags.astype(np.int8), [0]))))
    return list(zip(edges[::2], edges[1::2]))


def find_systems(dark):
    """Pairs of five-line staves on one page: [(top line, bottom line, rows of all ten lines), ...]."""
    height, width = dark.shape
    ink = dark.sum(axis=1)
    # Staff lines are by far the longest runs of ink; busy rows of ledger lines reach about half.
    lines = [(a + b - 1) / 2 for a, b in runs(ink > max(width * 0.4, ink.max() * 0.7))]
    # Keep only runs of five evenly spaced lines; long beams and hairpins are not staves.
    gaps = sorted(lines[i + 1] - lines[i] for i in range(len(lines) - 1))
    space = gaps[len(gaps) // 3] if gaps else 0
    staves, i = [], 0
    while i + 4 < len(lines):
        steps = [lines[i + k + 1] - lines[i + k] for k in range(4)]
        if all(abs(step - space) <= space * 0.25 for step in steps):
            staves.append(lines[i:i + 5])
            i += 5
        else:
            i += 1
    if len(staves) % 2:
        raise ValueError('expected two staves per system, found %d staves' % len(staves))
    return [(int(staves[i][0]), int(round(staves[i + 1][4])) + 1, staves[i] + staves[i + 1])
            for i in range(0, len(staves), 2)]


def find_barlines(dark, top, bottom, lines, accepted=(), openers=()):
    """Columns inked from the top staff line to the bottom one; close pairs (double bars) merge.

    Returns the positions, the right end of the staff, whether the last barline closes the
    system (a long measure, such as a cadenza, can run on into the next system), the
    doubtful columns as [(column, score)], and which of the positions are double barlines. Text can interrupt a barline, so a column inked for
    most of the height may be one; but so may two stems that happen to line up. The lower the
    score, the less ink touches the column. A doubtful column counts only if listed in `accepted`.
    """
    band = dark[top:bottom]
    height = bottom - top
    inked = band.sum(axis=0)
    space = height / 30  # roughly one staff space
    between = np.ones(height, dtype=bool)
    for line in lines:
        between[max(0, int(line) - top - 2):int(line) - top + 3] = False
    left, right = np.flatnonzero(dark[top])[[0, -1]]
    marks, doubtful = [], []
    for a, b in runs(inked >= height * 0.86):
        if inked[a:b].max() < height * 0.97:
            beside = np.concatenate((band[between, max(0, a - 4):max(0, a - 1)], band[between, b + 1:b + 4]), axis=1)
            # Nothing but the system's own lines stands at either end of the staff.
            if a - left > space * 2 and right - b > space * 2 and int(a) not in accepted:
                doubtful.append((int(a), float(beside.mean())))
                continue
        if marks and a - marks[-1][1] < space * 2:
            marks[-1][1] = b
        elif len(marks) == 1 and marks[0][0] - left < space * 3 and (
                a - marks[0][1] < space * (20 if any(first <= b and a <= last for first, last in openers) else 12)):
            continue  # a repeat sign after the clef (`openers`) opens the first measure; it does not end one
        else:
            marks.append([a, b])
    if not marks:
        marks = [[left, left + 1]]
    # A change of key or clef announced after the last barline is not the start of a measure.
    wide = [b - a >= space for a, b in marks]  # a double or repeat barline
    return [int((a + b) // 2) for a, b in marks], right, right - marks[-1][1] < space * 10, doubtful, wide


def find_repeats(dark, top, bottom, lines):
    """Repeat signs and volta brackets of one system.

    Returns the signs as [(left, right, ends a repeat, begins one)] and the brackets as
    [(left, right)]. A sign is a double barline with a thick stroke and dots in the middle
    spaces of both staves; a bracket is a long thin line above the staff with a hook at its left.
    """
    space = (lines[4] - lines[0]) / 4
    band = dark[top:bottom]
    inked = band.sum(axis=0)

    def dots(x0, x1):
        count = 0
        for staff in (lines[:5], lines[5:]):
            for k in (1, 2):
                box = dark[int(round(staff[k] + space * .2)):int(round(staff[k + 1] - space * .2)) + 1, max(0, x0):x1]
                columns = np.flatnonzero(box.sum(axis=0))
                if 4 <= box.sum() <= space * space * .7 and columns[-1] - columns[0] <= space * .75:
                    count += 1
        return count >= 3

    groups = []
    for a, b in runs(inked >= (bottom - top) * 0.86):
        if groups and a - groups[-1][1] < space * 1.2:
            groups[-1][1:] = [int(b), max(groups[-1][2], b - a)]
        else:
            groups.append([int(a), int(b), b - a])
    signs = []
    for a, b, thick in groups:
        if thick >= space * .45:
            ends, begins = dots(int(a - space * 1.5), a - 1), dots(b + 1, int(b + space * 1.5))
            if ends or begins:
                signs.append((a, b, ends, begins))
    y0 = max(0, int(top - space * 9))
    above = dark[y0:int(top - space * 1.2)]
    brackets = []
    for row in range(above.shape[0]):
        for a, b in runs(above[row]):
            if b - a < space * 5 or above[max(0, row - 3):row + 4, a + 4:b - 4].any(axis=1).sum() > max(2, space * .3):
                continue
            hook = dark[y0 + row:y0 + row + int(space * 1.5), a:a + 3].any(axis=1).mean() > .9
            if hook and not any(abs(a - left) < space for left, _ in brackets):
                brackets.append((int(a), int(b)))
    return signs, brackets


def repeat_plan(bars, widths, split, ends, begins, voltas):
    """The passages to play, in order, as [[from, to]] in quarter notes (to is None at the end),
    for a movement whose notes run once through the print; or None if it has no repeats.

    `ends` and `begins` hold, for each repeat sign, the number of printed measures before it;
    `voltas` lists the printed measures under each bracket. A sign inside a measure (see `split`)
    is taken to stand one upbeat before that measure's end, unless what precedes it is only
    the sliver between an indented system's edge and its opening sign. `widths` are those of
    the printed measures.
    """
    printed = len(widths)
    if not ends or (ends == {printed} and not begins and not voltas):
        return None  # a lone sign at the very end is more likely a misread final barline
    whole = [i for i in range(printed) if i not in split]
    linear = lambda index: sum(1 for i in whole if i <= index) - 1
    length = lambda k: bars[k + 1][0] - bars[k][0] if k + 1 < len(bars) else bars[k][0] - bars[k - 1][0]
    upbeat = bars[1][0] - bars[0][0] if bars[0][1] == 0 else None

    def beat(boundary):
        if boundary >= printed:
            return None
        if boundary in split:
            if widths[boundary - 1] < widths[boundary] * .35:
                return bars[linear(boundary - 1)][0]
            if upbeat is None:
                raise ValueError('a repeat sign stands inside a measure of a piece with no upbeat')
            k = linear(boundary - 1)
            return bars[k][0] + length(k) - upbeat
        return bars[linear(boundary)][0]

    plan, cursor, previous = [], 0, 0
    for end in sorted(ends):
        to = beat(end)
        back = max([b for b in begins if previous <= b < end], default=previous)
        first = next((under for under in voltas if max(under) == end - 1), None)
        plan.append([cursor, to])
        plan.append([beat(back) if back else 0, beat(min(first)) if first else to])
        cursor, previous = to, end
    if cursor is not None:
        plan.append([cursor, None])
    return plan


def played_measures(plan, starts, total):
    """The measure of the edition (an index into `starts`, where each begins) that every measure
    heard falls in, when the passages of `plan` are played in order. Measures heard begin
    wherever the first passage's do, and keep their length across a repeat."""
    spans, moved = [], 0
    for begin, finish in plan:
        finish = total if finish is None else finish
        if finish > begin:
            spans.append((begin, finish, moved))
            moved += finish - begin
    out, k = [], 0
    while True:
        at = starts[k] if k < 2 else out_at + length
        if at >= moved - 1e-6:
            return out
        if k == 1:
            length = starts[2] - starts[1] if len(starts) > 2 else total - starts[1]
        begin, _, shift = next(span for span in reversed(spans) if span[2] <= at + 1e-6)
        place = at - shift + begin
        out.append(max(i for i, start in enumerate(starts) if start <= place + 1e-6))
        out_at, k = at, k + 1


def signatures(notes, tempo, bars):
    """What sounds in each measure, for spotting a repeat: a set of (position, pitch)."""
    def beat(seconds):
        at = [anchor for anchor in tempo if anchor[0] <= seconds][-1]
        return at[1] + (seconds - at[0]) * at[2] / 60
    starts = [bar[0] for bar in bars]
    found = [set() for _ in bars]
    for seconds, pitch, *_ in notes:
        position = beat(seconds)
        index = max(0, int(np.searchsorted(starts, position + 0.01)) - 1)
        found[index].add((round((position - starts[index]) * 12), pitch))
    return [frozenset(notes) for notes in found]


def unfold(heard, printed, long, split=()):
    """Printed measure for each measure heard.

    `long` maps a printed measure to the number of heard measures it spans, and `split` lists
    printed measures that only finish the one before. Beyond that, one literal repeat is
    understood, with or without a first ending.
    """
    spans = [index for index in range(printed) if index not in split for _ in range(long.get(index, 1))]
    printed -= len(split)
    count = len(heard)
    if count == len(spans):
        return spans
    length = count - printed
    if length >= 4 and not long:  # a shorter match is more likely a missed barline than a repeat
        for gap in range(length, count - length + 1):
            for a in range(count - gap - length + 1):
                if heard[a:a + length] == heard[a + gap:a + gap + length] and all(heard[a:a + length]):
                    again = a + gap
                    return [i if i < again else a + i - again if i < again + length else i - length
                            for i in range(count)]
    raise ValueError('found %d printed measures for the %d heard' % (printed, count))


def engrave(folder, index, url, notes, notation, work, debug, upload=True):
    pdf = work / folder / (str(index) + '.pdf')
    pdf.parent.mkdir(parents=True, exist_ok=True)
    if not pdf.exists():
        request = urllib.request.Request(url.partition('#')[0], headers={'User-Agent': 'Mozilla/5.0'})
        pdf.write_bytes(urllib.request.urlopen(request).read())
    for old in pdf.parent.glob('%d-*.png' % index):
        old.unlink()
    # "<url>#<first>-<last>" keeps only those pages, for an edition that prints several movements together.
    first, _, last = url.partition('#')[2].partition('-')
    if shutil.which('gs'):
        subprocess.run(['gs', '-q', '-dSAFER', '-dNOPAUSE', '-dBATCH', '-sDEVICE=pnggray', '-r%d' % DPI,
                        *(['-dFirstPage=' + first, '-dLastPage=' + last] if last else []),
                        '-dTextAlphaBits=4', '-dGraphicsAlphaBits=4',
                        '-sOutputFile=' + str(pdf.parent / ('%d-%%d.png' % index)), str(pdf)], check=True)
    else:
        import pypdfium2 as pdfium
        doc = pdfium.PdfDocument(str(pdf))
        p_start = int(first) - 1 if last else 0
        p_end = min(len(doc), int(last)) if last else len(doc)
        for out_idx, p_idx in enumerate(range(p_start, p_end), 1):
            bitmap = doc[p_idx].render(scale=DPI / 72.0)
            bitmap.to_pil().convert('L').save(pdf.parent / ('%d-%d.png' % (index, out_idx)))
        doc.close()
    pages = sorted(pdf.parent.glob('%d-*.png' % index), key=lambda p: int(p.stem.split('-')[1]))

    long = LONG.get((folder, index), {})
    if (folder, index) in PICKUP:
        # Redraw the barlines of measures.js one pickup later.
        old = notation['bars']
        pickup, length = PICKUP[(folder, index)], old[1][0] - old[0][0]
        starts = np.arange(pickup, old[-1][0] + length - 0.001, length)
        notation = dict(notation, bars=[[0.0, 0] + old[0][2:]] + [[float(start), k + 1] + old[0][2:]
                                                                 for k, start in enumerate(starts)])
    # notation.linear, written by tools/midi.py when it unfolds repeats, gives for each measure
    # heard its place in the edition played once through; that is what the print must match.
    linear = notation.get('linear')
    heard = max(linear) + 1 if linear else len(notation['bars']) - sum(count - 1 for count in long.values())
    accepted = {}  # (page, top of system) -> doubtful columns to count as barlines
    for attempt in range(2):
        systems, bars, images, doubtful, double = [], [], [], [], []
        ends, begins, voltas = set(), set(), []
        open_measure = False
        for page_number, page in enumerate(pages, 1):
            image = Image.open(page).convert('L')
            dark = np.asarray(image) < 150
            faint = np.asarray(image) < 215  # a hairline barline can fall between two pixel columns
            found = find_systems(dark)
            if not found:
                continue
            gaps = [found[i + 1][0] - found[i][1] for i in range(len(found) - 1)]
            margin = int(0.55 * (min(gaps) if gaps else found[0][1] - found[0][0]))
            # Cut between systems along the emptiest row, as near the middle of the gap as possible.
            ink = dark.sum(axis=1)
            cuts = []
            for (_, above, _), (below, _, _) in zip(found, found[1:]):
                rows = np.arange(above, below)
                cuts.append(int(rows[np.lexsort((np.abs(rows - (above + below) / 2), ink[above:below]))[0]]))
            sketch = image.convert('RGB') if debug else None
            for i, (top, bottom, lines) in enumerate(found):
                y0 = cuts[i - 1] if i else max(0, top - int(margin * 1.8))  # room for a tempo marking
                y1 = cuts[i] if i + 1 < len(found) else min(image.height, bottom + margin)
                key = (page_number, top)
                signs, brackets = find_repeats(dark, top, bottom, lines)
                x, end, closed, maybe, wide = find_barlines(faint, top, bottom, lines, accepted.get(key, ()),
                                                            [(a, b) for a, b, closes, opens in signs if opens])
                doubtful += [(score, key, column) for column, score in maybe]
                edges = x if closed else x + [int(end)]
                # Printed measure k of this system is number base + k; barline k has base + k measures before it.
                base, space = len(bars) - open_measure, (lines[4] - lines[0]) / 4
                for a, b, closes, opens in signs:
                    k = int(np.argmin([abs(position - (a + b) / 2) for position in x]))
                    if abs(x[k] - (a + b) / 2) > space * 3:
                        k = 0  # the sign that opens a system, after its clef
                    if closes and k:
                        ends.add(base + k)
                    if opens:
                        begins.add(base + k)
                for a, b in brackets:
                    under = [base + k for k in range(len(edges) - 1)
                             if min(b, edges[k + 1]) - max(a, edges[k]) > (edges[k + 1] - edges[k]) / 2]
                    if under:
                        voltas.append(under)
                for k in range(len(edges) - 1):
                    # The rest of a measure left open by the previous system is not a new measure.
                    if not (k == 0 and open_measure):
                        bars.append([len(systems), edges[k], edges[k + 1] - edges[k]])
                        if k + 1 < len(wide) and wide[k + 1]:
                            double.append(len(bars))  # the measure that follows a double barline
                open_measure = not closed
                systems.append({'file': '%s/%d-%d.webp' % (folder, index, page_number),
                                'imageHeight': image.height, 'y': int(y0), 'h': int(y1 - y0)})
                if sketch:
                    from PIL import ImageDraw
                    draw = ImageDraw.Draw(sketch)
                    draw.rectangle([2, y0, image.width - 3, y1], outline=(0, 140, 255))
                    for position in x:
                        draw.line([position, top - 12, position, bottom + 12], fill=(255, 0, 0), width=3)
            if sketch:
                sketch.save(page.with_name('debug-' + page.name))
            images.append((page_number, page, image.width))
        # Fewer barlines than measures heard: the cleanest doubtful columns make up the difference.
        missing = heard - len(bars)
        best = sorted(doubtful)[:max(0, missing)]
        if attempt or missing <= 0 or len(best) < missing or best[-1][0] > 0.12:
            break
        for _, key, column in best:
            accepted.setdefault(key, set()).add(column)

    # A repeat sign inside a measure, as where each half of a dance opens with an upbeat, prints
    # that measure in two parts. If the double barlines, or just those that are repeat signs,
    # account exactly for the surplus of printed measures, take each as such a division.
    double = [index for index in double if index < len(bars)]
    if debug:
        print('      printed %d, heard %d, double barlines before %s, repeat ends %s, begins %s, voltas %s, doubtful %s' % (
            len(bars), heard, double, sorted(ends), sorted(begins), voltas, [round(d[0], 2) for d in sorted(doubtful)[:6]]))
    signed = [index for index in double if index in ends or index in begins]
    surplus = len(bars) - heard
    split = double if double and len(double) == surplus else signed if signed and len(signed) == surplus else ()
    if not split and 0 < surplus < len(double) <= 12 and not long:
        # Some of the double barlines divide a measure and some do not. A measure with more notes
        # is printed wider, so take the choice whose merged widths best follow the notes heard.
        from itertools import combinations
        busy = np.log1p([len(notes_in) for notes_in in signatures(notes, notation['tempo'], notation['bars'])][:heard])
        best = None
        for chosen in combinations(double, surplus):
            widths = []
            for i, (_, _, width) in enumerate(bars):
                if i in chosen:
                    widths[-1] += width
                else:
                    widths.append(width)
            score = np.corrcoef(busy, widths)[0, 1]
            if best is None or score > best[0]:
                best = (score, chosen)
        split = list(best[1])
    plan = None
    order = None
    if not linear and heard > len(bars) and ends and not long:
        # The notes already play the repeats. Read them off the print, and see which reading of
        # its double barlines makes the measures come out as many as are heard.
        first = notation['bars']
        upbeat = (first[1][0] - first[0][0]) / (first[2][0] - first[1][0]) if first[0][1] == 0 and len(first) > 2 else 0
        for attempt in (signed, double, []):
            whole = [i for i in range(len(bars)) if i not in attempt]
            starts = [0.0] + [upbeat + k for k in range(len(whole) - 1)] if upbeat else [float(k) for k in range(len(whole))]
            total = starts[-1] + 1
            try:
                passages = repeat_plan([[start, k if upbeat else k + 1] for k, start in enumerate(starts)],
                                       [width for _, _, width in bars], set(attempt), ends, begins, voltas)
            except ValueError:
                continue
            if passages:
                through = played_measures(passages, starts, total)
                if len(through) == heard:
                    order = [whole[k] for k in through]
                    break
    if order:
        pass
    elif linear:
        whole = [i for i in range(len(bars)) if i not in split]
        if len(whole) != heard:
            raise ValueError('found %d printed measures for the %d of the edition' % (len(whole), heard))
        order = [whole[k] for k in linear]
    else:
        order = unfold(signatures(notes, notation['tempo'], notation['bars']), len(bars), long, split)
        if len(set(order)) == len(order):  # played once through: the print says what to repeat
            try:
                plan = repeat_plan(notation['bars'], [width for _, _, width in bars], set(split), ends, begins, voltas)
            except ValueError:
                pass  # the sheet music still follows; the repeats stay unplayed
    play = [[bar[0], printed] for bar, printed in zip(notation['bars'], order)]

    out = HERE / 'notation' / folder
    out.mkdir(parents=True, exist_ok=True)
    has_cwebp = shutil.which('cwebp') is not None
    for page_number, page, _ in images:
        rel_name = '%d-%d.webp' % (index, page_number)
        target_webp = (work / ('%s-%s' % (folder, rel_name))) if upload else (out / rel_name)
        if has_cwebp:
            subprocess.run(['cwebp', '-quiet', '-lossless', str(page), '-o', str(target_webp)], check=True)
        else:
            Image.open(page).convert('L').save(target_webp, 'WEBP', lossless=True, quality=100)
        if upload:
            upload_to_s3(target_webp, f'music/notation/{folder}/{rel_name}')
            target_webp.unlink(missing_ok=True)
    data = {'width': images[0][2], 'pdf': url, 'pickup': notation['bars'][0][1] == 0,
            'systems': systems, 'bars': bars, 'play': play}
    (out / ('%d.js' % index)).write_text(
        '// Generated by music/engrave.py from the edition at `pdf`. Do not edit.\n'
        'const ENGRAVING = ' + json.dumps(data, separators=(',', ':')) + ';\n', encoding='utf-8')
    return len(bars), len(images), len(play) - len(bars), plan


def movements(folder):
    """[(name, notes, notation)] from notes.js and measures.js, read with node."""
    script = ('const fs=require("fs");const d=process.argv[1]+"/";'
              'const m=fs.existsSync(d+"measures.js")?fs.readFileSync(d+"measures.js","utf8"):"";'
              'const score=new Function(fs.readFileSync(d+"notes.js","utf8")+";"+m+";return score")();'
              'console.log(JSON.stringify(score.movements.map(p=>[p.name,p.notes,p.notation??null])))')
    return json.loads(subprocess.run(['node', '-e', script, str(PIECES / folder)],
                                     check=True, capture_output=True, text=True).stdout)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--work', required=True, type=Path)
    parser.add_argument('--debug', action='store_true')
    parser.add_argument('--repeats', action='store_true')
    parser.add_argument('--no-upload', action='store_true', help='Write .webp pages locally instead of uploading to S3')
    parser.add_argument('folders', nargs='+')
    args = parser.parse_args()
    # {folder: {movement index: PDF}} from the score entries of catalog.js.
    script = ('const out={};for(const c of Object.values(require(process.argv[1])))'
              'for(const [f,s] of Object.entries(c.sources??{})){out[f]={};'
              '(Array.isArray(s.score[0])?s.score:[s.score]).forEach((e,i,a)=>{if(e[3])out[f][i]=e[3]});'
              'if(!Array.isArray(s.score[0])&&s.score[3])out[f].all=s.score[3]}'
              'console.log(JSON.stringify(out))')
    found = json.loads(subprocess.run(['node', '-e', script, str(HERE / 'catalog.js')],
                                      check=True, capture_output=True, text=True).stdout)
    pdfs = {folder: {int(k): v for k, v in entry.items() if k != 'all'} | (
        {0: entry['all']} if 'all' in entry else {}) for folder, entry in found.items()}
    listing = HERE / 'tools' / 'imports.json'
    imports = json.loads(listing.read_text(encoding='utf-8'))
    for folder in args.folders:
        parts = movements(folder)
        for index, (name, notes, notation) in enumerate(parts):
            url = pdfs.get(folder, {}).get(index)
            label = '%s %d (%s)' % (folder, index, name)
            if not url or not notation:
                print('skip  ' + label + ': ' + ('no measure data' if url else 'no PDF edition in catalog.js'))
                continue
            try:
                found, count, repeated, plan = engrave(folder, index, url, notes, notation, args.work, args.debug, upload=not args.no_upload)
                print('ok    %s: %d measures on %d pages%s%s' % (
                    label, found, count, ', %d more heard than printed' % repeated if repeated else '',
                    ', repeats ' + json.dumps(plan) if plan else ''))
                if plan and args.repeats and folder in imports:
                    imports[folder][index]['order'] = plan
            except (ValueError, Exception) as error:
                print('FAIL  ' + label + ': ' + str(error))
    if args.repeats:
        listing.write_text(json.dumps(imports, indent=1, ensure_ascii=False), encoding='utf-8')


main()
