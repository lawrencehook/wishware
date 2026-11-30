(() => {
    'use strict';
    const input = document.getElementById('topic-search');
    const results = document.getElementById('search-results');
    const list = document.getElementById('result-list');
    const content = document.getElementById('page-content');
    const status = document.getElementById('search-status');
    const toggle = document.getElementById('tree-toggle');
    const base = document.body.dataset.base;
    const normalize = text => text.normalize('NFKD').toLowerCase()
        .replace(/[–−—]/g, '-').replace(/[‘’]/g, "'").replace(/\p{M}/gu, '');
    const index = (window.MATH_INDEX || []).map(topic => ({
        topic,
        title: normalize(topic.title),
        summary: normalize(topic.summary),
        text: normalize([topic.title, topic.field, topic.summary, topic.text].join(' ')),
        passages: topic.passages.map(passage => ({
            ...passage,
            heading: normalize(passage.name || ''),
            normalized: normalize(passage.text),
        })),
    }));
    const search = () => {
        const query = input.value.trim();
        results.hidden = !query; content.hidden = !!query;
        list.replaceChildren();
        if (!query) { status.textContent = ''; return; }
        const phrase = normalize(query).replace(/\s+/g, ' ');
        const words = phrase.split(' ');
        const matches = [];
        for (const entry of index) {
            if (!words.every(word => entry.text.includes(word))) continue;
            const titleMatch = entry.title.includes(phrase);
            const passage = titleMatch || entry.summary.includes(phrase) ? null : (
                entry.passages.find(p => p.heading.includes(phrase))
                || entry.passages.find(p => p.normalized.includes(phrase))
                || entry.passages.find(p => words.every(word => p.normalized.includes(word)))
            );
            const score = titleMatch ? 3 : passage?.heading.includes(phrase) ? 2 : passage ? 1 : 0;
            matches.push({ topic: entry.topic, passage, score });
        }
        matches.sort((a, b) => b.score - a.score);
        status.textContent = `${matches.length} ${matches.length === 1 ? 'sheet' : 'sheets'} found`;
        if (!matches.length) { const p = document.createElement('p'); p.textContent = 'No matching sheets yet. Try a broader term such as “variance”, “group”, or “derivative”.'; list.append(p); }
        for (const { topic: t, passage } of matches) {
            const article = document.createElement('article'), label = document.createElement('small'), h2 = document.createElement('h2'), a = document.createElement('a'), p = document.createElement('p');
            label.textContent = t.field; a.textContent = t.title; p.textContent = t.summary;
            a.href = base + t.url + (passage ? '#' + passage.fragment : '');
            if (passage) {
                const excerpt = document.createElement('p');
                excerpt.className = 'search-excerpt'; excerpt.textContent = passage.text;
                article.append(excerpt);
            }
            h2.append(a); article.prepend(label,h2,p); list.append(article);
        }
    };
    input.addEventListener('input', search);
    list.addEventListener('click', e => {
        const link = e.target.closest('a[href]');
        if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        if (link.pathname !== location.pathname || !link.hash) return;
        e.preventDefault();
        input.value = '';
        search();
        document.body.classList.remove('tree-open');
        toggle.setAttribute('aria-expanded', 'false');
        location.hash = link.hash;
        const target = document.getElementById(link.hash.slice(1));
        target?.focus({ preventScroll: true });
        target?.scrollIntoView?.();
    });
    document.getElementById('search-form').addEventListener('submit', e => {
        e.preventDefault(); search();
        if (input.value.trim()) {
            document.body.classList.remove('tree-open'); toggle.setAttribute('aria-expanded','false');
            document.getElementById('main').focus();
        }
    });
    toggle.addEventListener('click', () => { const open = document.body.classList.toggle('tree-open'); toggle.setAttribute('aria-expanded',String(open)); });
    document.addEventListener('keydown', e => {
        if (e.key === '/' && !e.ctrlKey && !e.metaKey && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) {
            e.preventDefault(); document.body.classList.add('tree-open'); toggle.setAttribute('aria-expanded','true'); input.focus();
        }
        if (e.key === 'Escape' && document.activeElement === input) { input.value=''; search(); input.blur(); }
    });
    document.documentElement.classList.add('js');
})();
