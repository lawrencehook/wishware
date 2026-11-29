// See ../catalog.js for the format.
module.exports = {
    name: 'Arnold Schoenberg',
    years: '1874–1951',
    about:
        'Arnold Schoenberg (1874–1951) was an Austrian-born composer and theorist whose work reshaped twentieth-century harmony. ' +
        'Beginning in late-Romantic chromaticism, he broke with traditional key centers around 1908 and later formulated the twelve-tone technique alongside his pupils Alban Berg and Anton Webern. ' +
        'His Six Little Piano Pieces, Op. 19 (1911), distill free atonality into aphoristic miniatures — some lasting barely nine measures — including a quiet elegy written after Gustav Mahler’s funeral.',
    wikipedia: 'https://en.wikipedia.org/wiki/Arnold_Schoenberg',
    sources: require('./sources/schoenberg.json'),
    featured: [
        ['schoenberg-6-little-piano-pieces-op-19', 0, 'Sechs kleine Klavierstücke', 'Six Little Piano Pieces', 'Op. 19'],
    ],
    sections: [
        {
            title: 'Piano works',
            rows: [
                ['schoenberg-6-little-piano-pieces-op-19', 'Six Little Piano Pieces', 'Op. 19 · 1911 · played through'],
            ],
        },
    ],
};
