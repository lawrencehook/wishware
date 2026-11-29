// See ../catalog.js for the format.
module.exports = {
    name: 'Alexander Scriabin',
    years: '1872–1915',
    about:
        'Alexander Scriabin (1872–1915) was a Russian composer and pianist whose music charts one of the boldest harmonic journeys in Western music. ' +
        'Starting out in the lyrical world of Chopin — writing exquisitely crafted preludes and études like Op. 2 No. 1, Op. 8 and Op. 11 — he gradually dissolved functional tonality into his own luminous, hovering “mystic chord” harmonies across the middle and late sonatas and late miniatures such as Op. 59.',
    wikipedia: 'https://en.wikipedia.org/wiki/Alexander_Scriabin',
    sources: require('./sources/scriabin.json'),
    featured: [
        ['scriabin-etude-op-2-no-1', 0, 'Three Pieces, Op. 2 · C-sharp minor', 'Étude in C-sharp minor', 'Op. 2 No. 1'],
        ['scriabin-piano-sonata-no-5', 0, 'Piano Sonata · F-sharp major', 'Piano Sonata No. 5', 'Op. 53'],
        ['scriabin-24-preludes-op-11', 0, '24 Preludes, Op. 11 · C major', 'Prelude in C major', 'Op. 11 No. 1'],
        ['scriabin-etude-op-8-no-11', 0, 'Twelve Études, Op. 8 · B-flat minor', 'Étude in B-flat minor', 'Op. 8 No. 11'],
    ],
    sections: [
        {
            title: 'Sonatas',
            rows: [
                ['scriabin-piano-sonata-no-5', 'Piano Sonata No. 5', 'Op. 53 · 1907 · single movement'],
            ],
        },
        {
            title: 'Études',
            rows: [
                ['scriabin-etude-op-2-no-1', 'Étude in C-sharp minor', 'Op. 2 No. 1 · 1887'],
                ['scriabin-etude-op-8-no-11', 'Étude in B-flat minor', 'Op. 8 No. 11 · 1894'],
            ],
        },
        {
            title: 'Preludes',
            from: 'scriabin-preludes-op-16',
            rows: [
                [['scriabin-24-preludes-op-11', 0], 'Prelude in C major', 'Op. 11 No. 1 · 1895', 1],
                ['Prelude in B major', 'Op. 16 No. 1 · 1894', 2],
                ['Prelude in G-sharp minor', 'Op. 16 No. 2 · 1894', 3],
                ['Prelude in G-flat major', 'Op. 16 No. 3 · 1895', 4],
                ['Prelude in F-sharp major', 'Op. 16 No. 5 · 1894', 5],
                [['scriabin-prelude-op-59-no-1', 0], 'Prelude, Op. 59 No. 1', 'Op. 59 No. 1 · 1910', 6],
            ],
        },
    ],
};
