// See ../catalog.js for the format.
module.exports = {
    name: 'Cécile Chaminade',
    years: '1857–1944',
    about:
        'Cécile Chaminade (1857–1944) was a French composer and pianist who achieved international fame across Europe and the United States as both a touring virtuoso and a prolific writer of character pieces and songs. ' +
        'In 1913 she became the first woman composer awarded the Légion d’honneur. ' +
        'Her Six Études de concert, Op. 35 — above all the sweeping, lyrical Automne — pair Romantic salon poise with Lisztian piano sonority.',
    wikipedia: 'https://en.wikipedia.org/wiki/C%C3%A9cile_Chaminade',
    sources: require('./sources/chaminade.json'),
    featured: [
        ['chaminade-6-etudes-de-concert-op-35', 0, 'Six Études de concert · D-flat major', 'Automne', 'Op. 35 No. 2'],
    ],
    sections: [
        {
            title: 'Six Études de concert, Op. 35',
            count: '1 of 6',
            rows: [
                ['chaminade-6-etudes-de-concert-op-35', 'Automne', 'Op. 35 No. 2 · D-flat major'],
            ],
        },
    ],
};
