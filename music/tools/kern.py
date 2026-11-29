"""Read a Humdrum **kern score for midi.py: its notes as MIDI, and what MIDI cannot carry.

read(text) returns (MIDI bytes of the score played once through, options), where options may
hold the "pickup", "tempo" and "order" that midi.py takes for a movement (see its notes): the
length of an opening partial measure, the tempo of the first *MM mark, and the passages to
play as the score's own expansion list (*>[A,A,B,B]) directs.

Needs: Python with music21.
"""
import base64
import io
import re
import tempfile
import xml.etree.ElementTree as ET
import zipfile
from fractions import Fraction
from pathlib import Path


def duration(token):
    """Quarter notes that one kern note or rest lasts; 0 for a grace note or anything else."""
    longest = Fraction(0)
    for note in token.split(' '):
        match = re.search(r'(\d+)(?:%(\d+))?(\.*)', note)
        if not match or 'q' in note.lower():
            continue
        length = Fraction(8) if match[1] == '00' else Fraction(4) * 2 if match[1] == '0' else Fraction(4 * int(match[2] or 1), int(match[1]))
        longest = max(longest, length * (2 - Fraction(1, 2 ** len(match[3]))))
    return longest


def timeline(text):
    """(quarter note at which each line of the file stands, total length)."""
    times, now, left = [], Fraction(0), None
    for line in text.split('\n'):
        times.append(now)
        tokens = line.split('\t')
        if not line or line.startswith('!') or line.startswith('='):
            continue
        if line.startswith('*'):
            if left is None:
                left = [Fraction(0)] * len(tokens)
            elif any(token in ('*^', '*v', '*-', '*+', '*x') for token in tokens):
                # Spines split and join; a voice carries on what it was holding.
                after, i = [], 0
                while i < len(tokens):
                    if tokens[i] == '*^':
                        after += [left[i], left[i]]
                    elif tokens[i] == '*v':
                        j = i
                        while j + 1 < len(tokens) and tokens[j + 1] == '*v':
                            j += 1
                        after.append(max(left[i:j + 1]))
                        i = j
                    elif tokens[i] != '*-':
                        after.append(left[i])
                    i += 1
                left = after
            continue
        # A line of grace notes alone takes no time.
        lengths = [None if token == '.' else duration(token) for token in tokens]
        if not any(lengths):
            continue
        for i, length in enumerate(lengths):
            if length and i < len(left):
                left[i] = length
        step = min((value for value in left if value > 0), default=Fraction(0))
        left = [max(Fraction(0), value - step) for value in left]
        now += step
    return times, now


def _only_kern_spines(text):
    """Drop non-**kern spines (e.g. **dynam, **fing) when music21's dynamic attachment fails."""
    keep, out = None, []
    for line in text.split('\n'):
        if not line or line.startswith('!!'):
            out.append(line)
            continue
        tokens = line.split('\t')
        if keep is None and tokens[0].startswith('**'):
            keep = [t == '**kern' for t in tokens]
            out.append('\t'.join(t for t, k in zip(tokens, keep) if k))
            continue
        if keep is None:
            out.append(line)
            continue
        if line.startswith('*') and any(t in ('*^', '*v', '*-', '*+') for t in tokens):
            filtered = [t for t, k in zip(tokens, keep) if k]
            if filtered:
                out.append('\t'.join(filtered))
            nxt, i = [], 0
            while i < len(tokens):
                k = keep[i] if i < len(keep) else False
                if tokens[i] == '*^':
                    nxt += [k, k]
                elif tokens[i] == '*v':
                    j = i
                    while j + 1 < len(tokens) and tokens[j + 1] == '*v':
                        j += 1
                    nxt.append(any(keep[i:j + 1]))
                    i = j
                elif tokens[i] == '*+':
                    nxt += [k, False]
                elif tokens[i] != '*-':
                    nxt.append(k)
                i += 1
            keep = nxt
            continue
        filtered = [t for t, k in zip(tokens, keep) if k]
        if filtered:
            out.append('\t'.join(filtered))
    return '\n'.join(out)


def _verovio_midi(text):
    import verovio
    tk = verovio.toolkit()
    tk.setOptions({'expand': 'expansion-none'})
    tk.loadData(text)
    return base64.b64decode(tk.renderToMIDI())


def _unzip_mxl(data):
    if data[:2] != b'PK':
        return data.decode('utf-8', 'replace')
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        rootfile = None
        if 'META-INF/container.xml' in zf.namelist():
            container = ET.fromstring(zf.read('META-INF/container.xml'))
            for rf in container.iter():
                if rf.tag.endswith('rootfile') and rf.attrib.get('full-path'):
                    rootfile = rf.attrib['full-path']
                    break
        if not rootfile:
            rootfile = next(n for n in zf.namelist() if n.endswith(('.xml', '.musicxml')) and not n.startswith('META-INF/'))
        return zf.read(rootfile).decode('utf-8', 'replace')


def _mxl_pickup(xml_text):
    root = ET.fromstring(xml_text)
    part = root.find('.//{*}part') or root.find('part')
    if part is None:
        return 0
    m1 = part.find('{*}measure') or part.find('measure')
    if m1 is None:
        return 0
    divs, beats, btype = 1, 4, 4
    attr = m1.find('{*}attributes') or m1.find('attributes')
    if attr is not None:
        d = attr.find('{*}divisions') or attr.find('divisions')
        if d is not None and d.text:
            divs = int(d.text)
        t = attr.find('{*}time') or attr.find('time')
        if t is not None:
            b = t.find('{*}beats') or t.find('beats')
            bt = t.find('{*}beat-type') or t.find('beat-type')
            if b is not None and bt is not None:
                beats, btype = int(b.text), int(bt.text)
    bar_q = beats * 4 / btype
    cur, max_pos = 0, 0
    for ch in m1:
        tag = ch.tag.split('}')[-1]
        if tag == 'note':
            if ch.find('{*}chord') is not None or ch.find('chord') is not None:
                continue
            dur = ch.find('{*}duration') if ch.find('{*}duration') is not None else ch.find('duration')
            if dur is not None and dur.text:
                cur += int(dur.text)
                max_pos = max(max_pos, cur)
        elif tag == 'backup':
            dur = ch.find('{*}duration') if ch.find('{*}duration') is not None else ch.find('duration')
            if dur is not None and dur.text:
                cur = max(0, cur - int(dur.text))
        elif tag == 'forward':
            dur = ch.find('{*}duration') if ch.find('{*}duration') is not None else ch.find('duration')
            if dur is not None and dur.text:
                cur += int(dur.text)
                max_pos = max(max_pos, cur)
    q = max_pos / divs
    return round(q, 4) if 0 < q < bar_q - 1e-4 else 0


def read(text):
    lines = text.split('\n')
    times, total = timeline(text)
    options = {}
    first = next((i for i, line in enumerate(lines) if re.match(r'=\d', line)), None)
    if first is not None and 0 < times[first] and re.match(r'=1\b', lines[first]):
        options['pickup'] = float(times[first])
    tempo = re.search(r'^\*MM(\d+(?:\.\d+)?)', text, re.M)
    if tempo:
        options['tempo'] = {'0': float(tempo[1])}

    # Sections (*>A) and the order to play them in (*>[A,A,B,B]); a bare list wins over a named one.
    labels = [(i, match[1]) for i, line in enumerate(lines) if (match := re.match(r'\*>([^\[\]\t]+)(\t|$)', line))]
    listing = re.search(r'^\*>\[([^\]]*)\]', text, re.M)
    if labels and listing:
        spans = {}
        for k, (i, name) in enumerate(labels):
            end = times[labels[k + 1][0]] if k + 1 < len(labels) else None
            spans.setdefault(name, [float(times[i]), None if end is None else float(end)])
        order = [spans[name] for name in listing[1].split(',') if name in spans]
        if len(order) > len(spans):
            options['order'] = order

    # MIDI of the score as written, once through: music21 would otherwise expand what repeats it understands.
    try:
        from music21 import bar, converter
    except ImportError:
        return _verovio_midi(text), options
    try:
        score = converter.parseData(text, format='humdrum')
    except AttributeError:
        score = converter.parseData(_only_kern_spines(text), format='humdrum')
    for measure in score.recurse().getElementsByClass('Measure'):
        for side in ('leftBarline', 'rightBarline'):
            if isinstance(getattr(measure, side), bar.Repeat):
                setattr(measure, side, None)
    with tempfile.TemporaryDirectory() as folder:
        file = Path(folder) / 'score.mid'
        score.write('midi', fp=str(file))
        return file.read_bytes(), options


def read_musicxml(data):
    """The same for a MusicXML file (.mxl or .musicxml, as bytes): (MIDI bytes, options).
    The tempo comes through in the MIDI; only an opening partial measure is reported."""
    try:
        from music21 import bar, converter
    except ImportError:
        xml_text = _unzip_mxl(data)
        options = {}
        pickup = _mxl_pickup(xml_text)
        if pickup:
            options['pickup'] = pickup
        return _verovio_midi(xml_text), options

    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / ('score.mxl' if data[:2] == b'PK' else 'score.musicxml')
        source.write_bytes(data)
        score = converter.parse(str(source))
        options = {}
        first = score.parts[0].getElementsByClass('Measure')[0]
        if 0 < first.duration.quarterLength < first.barDuration.quarterLength:
            options['pickup'] = float(first.duration.quarterLength)
        for measure in score.recurse().getElementsByClass('Measure'):
            for side in ('leftBarline', 'rightBarline'):
                if isinstance(getattr(measure, side), bar.Repeat):
                    setattr(measure, side, None)
        file = Path(folder) / 'score.mid'
        score.write('midi', fp=str(file))
        return file.read_bytes(), options
