#!/usr/bin/env python3
"""Generate static, individually linkable reference pages. Run: python3 notes/build.py"""
import hashlib
import html
import json
import re
import unicodedata
from pathlib import Path
from content import EXAMPLES, FIELDS, SOURCES, TOPICS
from equations import DISPLAY_LATEX, FORMULA_NOTES, WORKED_LATEX, equation_digest
from fit_lesson import FITTING_TOPIC, fitting_lesson
from prediction_lesson import PREDICTION_TOPIC, prediction_lesson
from guidance import (
    COMPARISONS, FIGURES, LEAN_EXAMPLES, NOTATION, OPENING_EXAMPLES, PAPER_PROOFS,
    PATH_ENTRY_HINTS, PATH_PRACTICE, PROOF_SKETCHES, TOPIC_READING,
)
ROOT = Path(__file__).resolve().parent
LOOKUP = {f"{t['field']}/{t['slug']}": t for t in TOPICS}
e = html.escape
MARK = '<meta name="generator" content="notes/build.py">'
VERSION = {}
MATHML = {}
LESSONS = {
    FITTING_TOPIC: ('fitting-lesson', 'Try the fit', fitting_lesson, 'fit-lesson.js'),
    PREDICTION_TOPIC: ('prediction-lesson', 'Run the simulation', prediction_lesson, 'prediction-lesson.js'),
}
SECTIONS = (
    ('definitions', 'Definitions'),
    ('theorems', 'Key theorems'),
    ('applications', 'Notable applications'),
)

def asset(base, name):
    return f'{base}{name}?v={VERSION[name]}'

def prune(base, keep):
    """Remove pages this script generated earlier for topics that no longer exist."""
    for page in sorted(base.rglob('index.html')):
        if page.relative_to(base) in keep: continue
        with page.open(encoding='utf-8', errors='replace') as f:
            if MARK not in f.read(400): continue
        page.unlink()
        folder = page.parent
        while folder != base and not any(folder.iterdir()):
            folder.rmdir(); folder = folder.parent

def link(key, base):
    return f'<a href="{base}{key}/index.html">{e(LOOKUP[key]["title"])}</a>'

def entry_id(section, name):
    normalized = unicodedata.normalize('NFKD', name.casefold())
    slug = re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in normalized if not unicodedata.combining(c))).strip('-')
    return f'{section}-{slug}'

def ordered_steps(steps):
    return '<ol>' + ''.join(f'<li>{e(step)}</li>' for step in steps) + '</ol>'

def math_display(rows, label, note=None):
    panel = f'<div class="formula"><div class="formula-scroll" tabindex="0" role="region" aria-label="{label}">{"".join(rows)}</div>'
    if note:
        panel += f'<p class="formula-note">{e(note)}</p>'
    return panel + '</div>'

def comparison(key):
    title, headings, rows = COMPARISONS[key]
    header = ''.join(f'<th scope="col" role="columnheader">{e(heading)}</th>' for heading in headings)
    body = []
    for label, test, result in rows:
        cells = ''.join(
            f'<td role="cell"><span class="comparison-label" aria-hidden="true">{e(heading)}</span>{e(value)}</td>'
            for heading, value in zip(headings[1:], (test, result))
        )
        body.append(f'<tr role="row"><th scope="row" role="rowheader">{e(label)}</th>{cells}</tr>')
    return (
        '<section id="compare" class="content-section comparison" aria-labelledby="comparison-title">'
        f'<h2 id="comparison-title">{e(title)}</h2>'
        '<table role="table" aria-labelledby="comparison-title">'
        f'<thead role="rowgroup"><tr role="row">{header}</tr></thead>'
        f'<tbody role="rowgroup">{"".join(body)}</tbody></table></section>'
    )

def worked_example(key, base):
    code = ''
    if key in LEAN_EXAMPLES:
        filename, title, steps = LEAN_EXAMPLES[key]
        source = (ROOT/'examples'/filename).read_text(encoding='utf-8').rstrip()
        code = (
            f'<pre tabindex="0" aria-label="Lean example"><code>{e(source)}</code></pre>'
            f'<p class="example-actions"><a href="https://live.lean-lang.org/">Open Lean playground ↗</a>'
            f'<a href="{base}examples/{e(filename, quote=True)}" download>Download {e(filename)}</a></p>'
        )
        if key in PAPER_PROOFS:
            code = (
                '<div class="parallel-proof"><div><h4>Paper proof</h4>'
                f'{ordered_steps(PAPER_PROOFS[key])}</div><div><h4>Lean proof</h4>{code}</div></div>'
            )
    else:
        title, steps = EXAMPLES[key]
    equations = math_display(MATHML['worked'][key], 'Worked equations') if key in WORKED_LATEX else ''
    return (
        '<section id="worked-example" class="content-section worked-example" tabindex="-1"><h2>Worked example</h2>'
        f'<h3>{e(title)}</h3>{code}{ordered_steps(steps)}{equations}</section>'
    )

def topic_figure(key, base):
    name, title, alt, caption = FIGURES[key]
    images = ''.join(
        f'<img class="plot-{theme}" src="{base}figures/{name}-{theme}.png" alt="{e(alt, quote=True)}" '
        f'width="1280" height="760" loading="lazy">'
        for theme in ('light', 'dark')
    )
    return f'<figure id="figure" class="topic-figure">{images}<figcaption><strong>{e(title)}</strong> {e(caption)}</figcaption></figure>'

def tree(base, current):
    out = []
    for field, (name, _) in FIELDS.items():
        topics = [t for t in TOPICS if t['field'] == field]
        opened = ' open' if current.startswith(field) else ''
        rows = []
        for t in topics:
            key = field + '/' + t['slug']
            active = ' aria-current="page"' if key == current else ''
            rows.append(f'<li><a href="{base}{key}/index.html"{active}>{e(t["title"])}</a></li>')
        out.append(f'<details{opened}><summary>{e(name)} <span>{len(topics)}</span></summary><a class="branch-link" href="{base}{field}/index.html">Branch overview →</a><ul>{"".join(rows)}</ul></details>')
    return ''.join(out)

def shell(title, body, base='', current='', description='A personal reference for mathematics, computer science, and theory of computation.'):
    lesson_script = ''
    if current in LESSONS:
        lesson_script = ''.join(
            f'<script src="{asset(base, name)}" defer></script>'
            for name in ('lesson-plot.js', LESSONS[current][3])
        )
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">{MARK}<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} · Notes</title><script src="{base}../site-theme.js"></script><meta name="description" content="{e(description, quote=True)}">
<link rel="icon" href="{base}../favicons/favicon.ico"><link rel="stylesheet" href="{asset(base,"style.css")}">
<script src="{asset(base,"search-index.js")}" defer></script><script src="{asset(base,"app.js")}" defer></script>{lesson_script}</head>
<body data-base="{base}"><a class="skip" href="#main">Skip to content</a>
<header class="masthead"><a class="brand" href="{base}index.html">Notes</a><nav aria-label="Site sections"><a href="{base}../index.html">Apps</a><a href="{base}../games/index.html">Games</a><a aria-current="page" href="{base}index.html">Notes</a><a href="{base}../music/index.html">Music</a><a href="{base}../sandbox/index.html">Sandbox</a></nav><button id="tree-toggle" type="button" aria-expanded="false" aria-controls="sidebar">Topics</button></header>
<div class="layout"><aside id="sidebar"><a class="all-topics" href="{base}index.html">All topics <span>↗</span></a><form role="search" id="search-form"><label for="topic-search">Find a concept</label><div class="search-box"><input id="topic-search" type="search" placeholder="e.g. eigenvalues" autocomplete="off"><kbd>/</kbd></div><p id="search-status" class="search-status" role="status"></p></form><nav aria-label="Topic tree" class="tree">{tree(base,current)}</nav><p class="sidebar-note">Undergraduate → early graduate<br>{len(TOPICS)} sheets · {sum(len(t["exercises"]) for t in TOPICS)} exercises</p></aside>
<main id="main" tabindex="-1"><section id="search-results" hidden aria-label="Search results"><h1>Find a concept</h1><div id="result-list"></div></section><div id="page-content">{body}</div></main></div>
<footer><a href="{base}index.html">Topic index ↑</a></footer></body></html>'''

def topic_body(t, base):
    field = t['field']; key = field + '/' + t['slug']
    if key in DISPLAY_LATEX:
        formula = math_display(MATHML['display'][key], 'Reference equation', FORMULA_NOTES.get(key))
    else:
        formula = f'<div class="formula">{e(t["formula"])}</div>'
    prereq = ', '.join(link(k, base) for k in t['prerequisites']) or 'No prerequisites beyond basic mathematical notation.'
    example_link = '<a href="#worked-example">Worked example</a>'
    early_example = example_link if key in LEAN_EXAMPLES else ''
    later_example = example_link if key in EXAMPLES else ''
    compare_link = '<a href="#compare">Compare</a>' if key in COMPARISONS else ''
    lesson_link = lesson_body = ''
    if key in LESSONS:
        section, label, render, _ = LESSONS[key]
        lesson_link = f'<a href="#{section}">{e(label)}</a>'
        lesson_body = render()
    figure_link = '<a href="#figure">Figure</a>' if key in FIGURES else ''
    opening = ''
    if key in OPENING_EXAMPLES:
        title, text = OPENING_EXAMPLES[key]
        opening = f'<section class="opening-example" id="opening-example" tabindex="-1"><h2>{e(title)}</h2><p>{e(text)}</p></section>'
    notation = ''
    if key in NOTATION:
        terms = ''.join(f'<div><dt>{e(symbol)}</dt><dd>{e(meaning)}</dd></div>' for symbol, meaning in NOTATION[key])
        notation = f'<details class="notation"><summary>Notation used on this sheet</summary><dl>{terms}</dl></details>'
    body = f'''<article class="topic-sheet">
<header class="topic-header"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="{base}index.html">Notes</a><span aria-hidden="true">/</span><a href="{base}{field}/index.html">{e(FIELDS[field][0])}</a></nav>
<div class="page-heading"><h1>{e(t['title'])}</h1><p class="lead">{e(t['summary'])}</p></div></header>
<div class="topic-reading"><div class="topic-intro">{opening}<p class="prerequisites"><strong>Prerequisites</strong> {prereq}</p>{formula}{notation}</div>
<nav class="section-nav" aria-label="On this page"><p class="section-nav-title" aria-hidden="true">On this page</p>{lesson_link}{early_example}<a href="#definitions">Definitions</a>{compare_link}<a href="#theorems">Theorems</a>{later_example}{figure_link}<a href="#applications">Applications</a><a href="#assumptions">Assumptions</a><a href="#exercises">Exercises <span>{len(t["exercises"])}</span></a></nav>
<div class="sheet-sections">'''
    if early_example:
        body += worked_example(key, base)
    body += lesson_body
    for id_, title in SECTIONS:
        if id_ == 'theorems' and key in COMPARISONS:
            body += comparison(key)
        if id_ == 'applications' and key in EXAMPLES:
            body += worked_example(key, base)
        if id_ == 'applications' and key in FIGURES:
            body += topic_figure(key, base)
        body += f'<section id="{id_}" class="content-section"><h2>{title}</h2>'
        for name, text in t[id_]:
            fragment = entry_id(id_, name)
            body += f'<article id="{fragment}" class="entry {id_}" tabindex="-1"><h3>{e(name)}</h3><p>{e(text)}</p>'
            sketch = PROOF_SKETCHES.get(key, {}).get(name) if id_ == 'theorems' else None
            if sketch:
                body += '<details class="proof-sketch"><summary>Proof sketch</summary>' + ordered_steps(sketch) + '</details>'
            body += '</article>'
        body += '</section>'
    body += '<section id="assumptions" class="pitfalls"><h2>Assumptions &amp; pitfalls</h2><ul>' + ''.join(f'<li>{e(p)}</li>' for p in t['pitfalls']) + '</ul></section>'
    body += '<section id="exercises" class="content-section exercises"><h2>Exercises</h2>'
    for i, (kind, question, hint, solution) in enumerate(t['exercises'], 1):
        body += f'''<article class="exercise" id="exercise-{i}"><p class="eyebrow">{i:02} / {e(kind)}</p><h3>{e(question)}</h3><details class="hint"><summary>Hint</summary><p>{e(hint)}</p></details><details class="solution"><summary>Solution</summary><p>{e(solution)}</p></details></article>'''
    body += '</section><section class="connections"><h2>Connect the ideas</h2><div>' + ''.join(link(k, base) for k in t['related']) + '</div></section>'
    dependents = [k for k, other in LOOKUP.items() if key in other['prerequisites']]
    if dependents:
        body += '<section class="connections"><h2>Build on this</h2><p>These sheets use this topic as a prerequisite.</p><div>' + ''.join(link(k, base) for k in dependents) + '</div></section>'
    sources = TOPIC_READING.get(key, SOURCES[field])
    body += '<section class="reading"><h2>Further reading</h2><ul>' + ''.join(f'<li><a href="{e(url,quote=True)}">{e(name)} ↗</a></li>' for name, url in sources) + '</ul></section>'
    same = [f"{v['field']}/{v['slug']}" for v in TOPICS if v['field'] == field]; index = same.index(key)
    body += '<nav class="page-turn" aria-label="Adjacent sheets">'
    body += '<div>' + ('<small>PREVIOUS</small>' + link(same[index-1], base) if index else '') + '</div>'
    body += '<div>' + ('<small>NEXT</small>' + link(same[index+1], base) if index + 1 < len(same) else f'<small>EXPLORE</small><a href="{base}index.html">Back to the tree →</a>') + '</div></nav>'
    return body + '</div></div></article>'

def reading_path(title, keys, base):
    practice = PATH_PRACTICE.get(title, {})
    entry = f'<p class="path-entry">{e(PATH_ENTRY_HINTS[title])}</p>' if title in PATH_ENTRY_HINTS else ''
    rows = []
    for key in keys:
        step = link(key, base)
        if key in practice:
            exercise, prompt = practice[key]
            assert 1 <= exercise <= len(LOOKUP[key]['exercises']), f'Missing exercise {exercise}: {key}'
            step += f'<a class="path-practice" href="{base}{key}/index.html#exercise-{exercise}">{e(prompt)}</a>'
        rows.append(f'<li>{step}</li>')
    return f'<div class="reading-path"><h3>{e(title)}</h3>{entry}<ol>{"".join(rows)}</ol></div>'

def index_body(field=None, base=''):
    heading = FIELDS[field][0] if field else 'Mathematics & computer science notes'
    description = FIELDS[field][1] if field else 'Look up definitions, check theorem assumptions, and practice with exercises and worked solutions.'
    body = f'<div class="page-heading"><h1>{e(heading)}</h1><p class="lead">{e(description)}</p></div>'
    if not field:
        body += f'''<section class="start-here" aria-labelledby="start-heading"><header><h2 id="start-heading">Where to start</h2><a href="#browse">Browse topics ↓</a></header>
<div class="start-options"><article><h3>{link('foundations/proof', base)}</h3><p>Get comfortable with induction, contradiction, and counterexamples.</p></article>
<article><h3><a href="#reading-paths">Reading paths</a></h3><p>Follow a sequence from familiar ideas to a new subject.</p></article>
<article><h3>{link('foundations/lean-proofs', base)}</h3><p>Try a short proof in Lean, then explore quantifiers and induction.</p></article></div></section>'''
        body += '<nav id="browse" class="branch-directory" aria-label="Jump to a branch">' + ''.join(f'<a href="#{slug}">{e(name)}</a>' for slug, (name, _) in FIELDS.items()) + '</nav>'
        body += f'<div class="intro-strip"><span><b>{len(FIELDS)}</b> branches</span><span><b>{len(TOPICS)}</b> reference sheets</span><span><b>{sum(len(t["exercises"]) for t in TOPICS)}</b> exercises with solutions</span></div>'
    else:
        body += f'<p class="index-guidance"><a href="{base}index.html">← All branches</a> · Each sheet includes definitions, theorems, applications, and exercises with hints and worked solutions.</p>'
    body += '<section class="topic-index" aria-label="Reference sheets">'
    for slug, (name, description) in FIELDS.items():
        if field and slug != field: continue
        topics = [t for t in TOPICS if t['field'] == slug]
        body += f'<section class="branch" id="{slug}">'
        if not field:
            body += f'<header><h2><a href="{base}{slug}/index.html">{e(name)}</a></h2><p>{e(description)}</p></header>'
        body += '<ul>'
        for t in topics:
            body += f'<li><a href="{base}{slug}/{t["slug"]}/index.html"><span>{e(t["title"])}<small>{e(t["summary"])}</small></span><span class="arrow" aria-hidden="true">↗</span></a></li>'
        body += '</ul></section>'
    body += '</section>'
    if not field:
        body += '<section class="paths" id="reading-paths"><h2>Reading paths</h2><div class="path-list">'
        for title, keys in [
            ('From informal proofs to Lean', ['foundations/proof', 'foundations/lean-proofs', 'foundations/lean-quantifiers', 'foundations/lean-induction', 'foundations/lean-sets']),
            ('From symmetry to matrices', ['groups/basics', 'groups/actions', 'representations/basics', 'representations/characters']),
            ('From randomness to inference', ['probability/conditioning', 'probability/random-variables', 'probability/limits', 'statistics/inference']),
            ('From geometry to fitting data', ['linear-algebra/spaces-maps', 'linear-algebra/orthogonality', 'statistics/regression', FITTING_TOPIC]),
            ('From fitting to uncertainty', [FITTING_TOPIC, 'statistics/inference', PREDICTION_TOPIC]),
            ('From exact systems to stable computation', ['linear-algebra/linear-systems', 'linear-algebra/conditioning', 'calculus/optimization']),
            ('From programs to computational limits', ['computer-science/correctness', 'algorithms/asymptotics', 'computation/computability', 'computation/undecidability', 'computation/complexity']),
            ('From limits to integration', ['real-analysis/completeness', 'real-analysis/function-series', 'measure-theory/integration', 'measure-theory/convergence']),
            ('From loops to structure', ['topology/spaces', 'topology/fundamental-group', 'knots-braids/braids', 'category-theory/functors']),
            ('From integration to prediction', ['measure-theory/integration', 'probability/conditional-expectation', 'statistics/regression']),
            ('From conditional probability to prediction', ['probability/conditioning', 'probability/random-variables', 'probability/conditional-expectation']),
            ('From derivatives to residues', ['complex-analysis/holomorphic', 'complex-analysis/contours', 'complex-analysis/residues']),
        ]:
            body += reading_path(title, keys, base)
        body += '</div></section>'
    return body

def build():
    assert len(LOOKUP) == len(TOPICS), 'Duplicate topic URL'
    generated = json.loads((ROOT/'mathml.json').read_text(encoding='utf-8'))
    assert generated['source'] == equation_digest(), 'Regenerate MathML with notes/render-equations.py'
    assert generated['display'].keys() == DISPLAY_LATEX.keys() <= LOOKUP.keys(), 'Invalid display equation keys'
    assert generated['worked'].keys() == WORKED_LATEX.keys() <= EXAMPLES.keys(), 'Invalid worked equation keys'
    MATHML.update(generated)
    assert OPENING_EXAMPLES.keys() <= LOOKUP.keys(), 'Invalid opening example keys'
    assert NOTATION.keys() <= LOOKUP.keys(), 'Invalid notation keys'
    assert PAPER_PROOFS.keys() <= LEAN_EXAMPLES.keys(), 'Paper proofs need a matching Lean example'
    for key, (name, _, _, _) in FIGURES.items():
        assert key in LOOKUP and all((ROOT/'figures'/f'{name}-{theme}.png').is_file() for theme in ('light', 'dark')), f'Missing figure: {key}'
    for key, (title, headings, rows) in COMPARISONS.items():
        assert key in LOOKUP and title and len(headings) == 3 and rows, f'Invalid comparison: {key}'
    for key, (title, steps) in EXAMPLES.items():
        assert key in LOOKUP and title and steps and all(steps), f'Invalid worked example: {key}'
    for key, (filename, title, steps) in LEAN_EXAMPLES.items():
        assert key in LOOKUP and key not in EXAMPLES and title and steps, f'Invalid Lean example: {key}'
        assert (ROOT/'examples'/filename).is_file(), f'Missing Lean example: {filename}'
    for key, sketches in PROOF_SKETCHES.items():
        theorems = dict(LOOKUP[key]['theorems'])
        assert all(name in theorems and steps for name, steps in sketches.items()), f'Invalid proof sketch: {key}'
    def visit(key, trail):
        assert key in LOOKUP, f'Missing prerequisite {key}'
        assert key not in trail, 'Prerequisite cycle: ' + ' → '.join(trail + [key])
        for parent in LOOKUP[key]['prerequisites']: visit(parent, trail + [key])
    for key in LOOKUP: visit(key, [])
    for t in TOPICS:
        for k in t['prerequisites'] + t['related']: assert k in LOOKUP, f'Missing topic {k}'
        assert all(t[k] for k in ('definitions','theorems','applications','exercises'))
    data = []
    for key, topic in LOOKUP.items():
        passages = [
            dict(fragment=entry_id(section, name), name=name, text=f'{name} — {body}')
            for section, _ in SECTIONS for name, body in topic[section]
        ]
        fragments = [p['fragment'] for p in passages]
        assert len(set(fragments)) == len(fragments), f'Duplicate entry anchor: {key}'
        if key in EXAMPLES or key in LEAN_EXAMPLES:
            title, steps = EXAMPLES[key] if key in EXAMPLES else LEAN_EXAMPLES[key][1:]
            passages.extend(dict(fragment='worked-example', text=value) for value in [title, *steps])
        if key in OPENING_EXAMPLES:
            title, opening = OPENING_EXAMPLES[key]
            passages.append(dict(fragment='opening-example', name=title, text=f'{title} — {opening}'))
        text = [topic['formula'], *[p['text'] for p in passages], *topic['pitfalls']]
        text.extend(value for exercise in topic['exercises'] for value in exercise)
        data.append(dict(title=topic['title'], field=FIELDS[topic['field']][0],
                         url=f'{key}/index.html', summary=topic['summary'],
                         passages=passages, text=' '.join(text)))
    (ROOT/'search-index.js').write_text('window.MATH_INDEX = '+json.dumps(data,ensure_ascii=False)+';\n', encoding='utf-8')
    for name in ('style.css', 'search-index.js', 'app.js', 'lesson-plot.js', *(lesson[3] for lesson in LESSONS.values())):
        VERSION[name] = hashlib.sha256((ROOT/name).read_bytes()).hexdigest()[:8]
    pages = [Path('index.html')] + [Path(f, 'index.html') for f in FIELDS] + [Path(t['field'], t['slug'], 'index.html') for t in TOPICS]
    for t in TOPICS:
        folder = ROOT / t['field'] / t['slug']; folder.mkdir(parents=True, exist_ok=True)
        (folder/'index.html').write_text(shell(t['title'],topic_body(t,'../../'),'../../',t['field']+'/'+t['slug'],t['summary']), encoding='utf-8')
    for field in FIELDS:
        (ROOT/field/'index.html').write_text(shell(FIELDS[field][0],index_body(field,'../'),'../',field), encoding='utf-8')
    (ROOT/'index.html').write_text(shell('Index',index_body()), encoding='utf-8')
    # Preserve previously shared math URLs, including exercise anchors.
    for relative in pages:
        old = ROOT.parent / 'math' / relative
        old.parent.mkdir(parents=True, exist_ok=True)
        prefix = '../' * len(relative.parts)
        target = prefix + 'notes/' + relative.as_posix()
        old.write_text('<!doctype html><html lang="en"><head><meta charset="utf-8">'+MARK+'<meta name="viewport" content="width=device-width,initial-scale=1"><title>Moved to Notes</title><script src="'+prefix+'site-theme.js"></script>\n<link rel="icon" href="'+prefix+'favicons/favicon.ico"><link rel="canonical" href="'+target+'"><script>location.replace('+json.dumps(target)+'+location.search+location.hash);</script></head><body><p>This page is now in <a href="'+target+'">Notes</a>.</p></body></html>', encoding='utf-8')
    prune(ROOT, set(pages)); prune(ROOT.parent / 'math', set(pages))
    print(f'Built {len(TOPICS)} sheets, {len(FIELDS)} branches, and the index.')

if __name__ == '__main__': build()
