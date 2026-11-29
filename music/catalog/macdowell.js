// See ../catalog.js for the format.
module.exports = {
    name: 'Edward MacDowell',
    years: '1860–1908',
    about:
        'Edward MacDowell (1860–1908) was one of the first American composers to gain wide European recognition. ' +
        'Trained in Paris and Frankfurt — where Liszt championed his early works — he returned to the United States to teach, perform and become the first professor of music at Columbia University. ' +
        'His ten Woodland Sketches, Op. 51, opened by the miniature To a Wild Rose, bring Grieg-like lyricism to New England landscapes.',
    wikipedia: 'https://en.wikipedia.org/wiki/Edward_MacDowell',
    sources: require('./sources/macdowell.json'),
    featured: [
        ['macdowell-10-woodland-sketches-op-51', 0, 'Woodland Sketches · A major', 'To a Wild Rose', 'Op. 51 No. 1'],
    ],
    sections: [
        {
            title: 'Woodland Sketches, Op. 51',
            count: '1 of 10',
            rows: [
                ['macdowell-10-woodland-sketches-op-51', 'To a Wild Rose', 'Op. 51 No. 1 · A major'],
            ],
        },
    ],
};
