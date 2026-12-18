// See ../catalog.js for the format.
module.exports = {
    name: 'Johannes Brahms',
    years: '1833–1897',
    about:
        'Johannes Brahms (1833–1897) was a German composer and pianist who spent most of his career in Vienna. ' +
        'Robert Schumann hailed him as a genius when he was 20, and he remained close to Clara Schumann for the rest of his life. ' +
        'He wrote four symphonies, two piano concertos, a violin concerto, A German Requiem and a large body of chamber music, holding to Classical forms in a Romantic age. ' +
        'His last piano works, the short intermezzos and other pieces of Opp. 116 to 119, are among his most intimate.',
    wikipedia: 'https://en.wikipedia.org/wiki/Johannes_Brahms',
    sources: require('./sources/brahms.json'),
    featured: [
        ['brahms-symphony-no-3-poco-allegretto', 0, 'Symphony No. 3 · C minor · Full Orchestra', 'III. Poco allegretto', 'Op. 90'],
        ['brahms-hungarian-dance-no-5', 0, 'Hungarian Dances', 'Hungarian Dance No. 5', 'WoO 1 No. 5'],
        ['brahms-intermezzo-in-a-op-118-no-2', 0, 'Six Pieces, Op. 118 · A major', 'Intermezzo in A major', 'Op. 118 No. 2'],
        ['brahms-wiegenlied-op-49-no-4', 0, 'Five Songs, Op. 49 · Lullaby', 'Wiegenlied', 'Op. 49 No. 4'],
    ],
    sections: [
        {
            title: 'Symphony No. 3 in F major, Op. 90',
            count: '1 of 4 movements',
            rows: [
                ['brahms-symphony-no-3-poco-allegretto', 'III. Poco allegretto', 'Op. 90 · C minor · full orchestra'],
            ],
        },
        {
            title: 'Six Pieces, Op. 118',
            count: '6 works',
            rows: [
                [['brahms-six-pieces-op-118', 0], 'Intermezzo in A minor', 'Op. 118 No. 1 · Allegro non assai, ma molto appassionato', 1],
                [['brahms-intermezzo-in-a-op-118-no-2', 0], 'Intermezzo in A major', 'Op. 118 No. 2 · Andante teneramente', 2],
                [['brahms-six-pieces-op-118', 2], 'Ballade in G minor', 'Op. 118 No. 3 · Allegro energico', 3],
                [['brahms-six-pieces-op-118', 3], 'Intermezzo in F minor', 'Op. 118 No. 4 · Allegretto un poco agitato', 4],
                [['brahms-six-pieces-op-118', 4], 'Romanze in F major', 'Op. 118 No. 5 · Andante', 5],
                [['brahms-six-pieces-op-118', 5], 'Intermezzo in E-flat minor', 'Op. 118 No. 6 · Andante, largo e mesto', 6],
            ],
        },
        {
            title: 'Sixteen Waltzes, Op. 39',
            count: '2 of 16',
            piece: 'Waltz',
            from: 'brahms-waltzes-op-39',
            rows: [['G major', 'Op. 39 No. 10', 10], ['A-flat major', 'Op. 39 No. 15', 15]],
        },
        {
            title: 'Songs',
            rows: [['brahms-wiegenlied-op-49-no-4', 'Wiegenlied (Lullaby)', 'Op. 49 No. 4 · voice and piano, one verse']],
        },
        {
            title: 'Hungarian Dances',
            rows: [
                ['brahms-hungarian-dance-no-1', 'Hungarian Dance No. 1', 'WoO 1 No. 1'],
                ['brahms-hungarian-dance-no-5', 'Hungarian Dance No. 5', 'WoO 1 No. 5'],
            ],
        },
        {
            title: 'Piano Sonata No. 1 in C major, Op. 1',
            count: '4 movements',
            from: 'brahms-piano-sonata-no-1',
            rows: [
                ['Allegro', 'First movement'],
                ['Andante', 'Second movement'],
                ['Scherzo: Allegro molto e con fuoco', 'Third movement'],
                ['Finale: Allegro con fuoco', 'Fourth movement'],
            ],
        },
        {
            title: 'Other works',
            rows: [
                ['brahms-scherzo-op-4', 'Scherzo in E-flat minor', 'Op. 4'],
                ['brahms-rhapsody-op-119-no-4', 'Rhapsody in E-flat major', 'Op. 119 No. 4'],
                ['brahms-ballade-op-10-no-1', 'Ballade in D minor', 'Op. 10 No. 1 · “Edward”'],
                ['brahms-rhapsody-op-79-no-1', 'Rhapsody in B minor', 'Op. 79 No. 1'],
            ],
        },
        {
            title: 'Three Intermezzi, Op. 117',
            rows: [
                ['brahms-intermezzo-op-117-no-2', 'Intermezzo in B-flat minor', 'Op. 117 No. 2'],
                ['brahms-intermezzo-op-117-no-1', 'Intermezzo in E-flat major', 'Op. 117 No. 1'],
            ],
        },
        {
            title: 'Seven Fantasies, Op. 116',
            rows: [
                ['brahms-intermezzo-op-116-no-6', 'Intermezzo in E major', 'Op. 116 No. 6'],
                ['brahms-intermezzo-op-116-no-5', 'Intermezzo in E minor', 'Op. 116 No. 5'],
                ['brahms-intermezzo-op-116-no-2', 'Intermezzo in A minor', 'Op. 116 No. 2'],
            ],
        },
    ],
};
