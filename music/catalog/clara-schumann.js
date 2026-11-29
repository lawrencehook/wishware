// See ../catalog.js for the format.
module.exports = {
    name: 'Clara Schumann',
    years: '1819–1896',
    about:
        'Clara Schumann (née Wieck, 1819–1896) was a German composer and one of the most influential concert pianists of the nineteenth century. ' +
        'A prodigy trained by her father Friedrich Wieck, she published her Quatre Polonaises, Op. 1 at the age of eleven and went on to compose a piano concerto, a celebrated Piano Trio, songs, scherzos and character pieces. ' +
        'Over a sixty-year performing career she helped establish the modern memorized solo recital and championed the works of Robert Schumann, Brahms, Chopin and Beethoven.',
    wikipedia: 'https://en.wikipedia.org/wiki/Clara_Schumann',
    sources: require('./sources/clara-schumann.json'),
    featured: [
        ['clara-schumann-polonaises-op-1', 0, 'Quatre Polonaises, Op. 1 · E-flat major', 'Polonaise No. 1', 'Op. 1 No. 1'],
        ['clara-schumann-polonaises-op-1', 2, 'Quatre Polonaises, Op. 1 · D major', 'Polonaise No. 3', 'Op. 1 No. 3'],
        ['clara-schumann-polonaises-op-1', 3, 'Quatre Polonaises, Op. 1 · C major', 'Polonaise No. 4', 'Op. 1 No. 4'],
    ],
    sections: [
        {
            title: 'Quatre Polonaises, Op. 1',
            count: '4 pieces',
            piece: 'Polonaise',
            from: 'clara-schumann-polonaises-op-1',
            rows: [
                ['E-flat major', 'Op. 1 No. 1'],
                ['C major', 'Op. 1 No. 2'],
                ['D major', 'Op. 1 No. 3'],
                ['C major', 'Op. 1 No. 4'],
            ],
        },
    ],
};
