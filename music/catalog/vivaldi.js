// See ../catalog.js for the format.
module.exports = {
    name: 'Antonio Vivaldi',
    years: '1678–1741',
    about:
        'Antonio Vivaldi (1678–1741) was an Italian Baroque composer, virtuoso violinist and priest who spent most of his career teaching and composing for the girls’ orchestra of the Ospedale della Pietà in Venice. ' +
        'He wrote more than five hundred concertos, shaping the three-movement fast–slow–fast ritornello form that Bach studied and transcribed. ' +
        'The Four Seasons — four violin concertos published in 1725, each paired with a descriptive sonnet — are among the most vivid and universally recognized works in Western music.',
    wikipedia: 'https://en.wikipedia.org/wiki/Antonio_Vivaldi',
    sources: require('./sources/vivaldi.json'),
    featured: [
        ['vivaldi-spring', 0, 'The Four Seasons · E major', 'Spring: I. Allegro', 'RV 269 · Op. 8 No. 1'],
        ['vivaldi-winter', 0, 'The Four Seasons · F minor', 'Winter: I. Allegro non molto', 'RV 297 · Op. 8 No. 4'],
        ['vivaldi-summer', 2, 'The Four Seasons · G minor', 'Summer: III. Presto', 'RV 315 · Op. 8 No. 2'],
        ['vivaldi-winter', 1, 'The Four Seasons · E-flat major', 'Winter: II. Largo', 'RV 297 · Op. 8 No. 4'],
        ['vivaldi-autumn', 0, 'The Four Seasons · F major', 'Autumn: I. Allegro', 'RV 293 · Op. 8 No. 3'],
    ],
    sections: [
        {
            title: 'The Four Seasons: Spring (La primavera), Op. 8 No. 1 · RV 269',
            count: '3 movements',
            from: 'vivaldi-spring',
            rows: [
                ['Spring: I. Allegro', 'E major · solo violin and strings'],
                ['Spring: II. Largo e pianissimo sempre', 'C-sharp minor · sleeping goatherd and barking dog'],
                ['Spring: III. Allegro pastorale', 'E major · rustic dance in 12/8'],
            ],
        },
        {
            title: 'The Four Seasons: Summer (L’estate), Op. 8 No. 2 · RV 315',
            count: '3 movements',
            from: 'vivaldi-summer',
            rows: [
                ['Summer: I. Allegro non molto', 'G minor · languid heat and gathering winds'],
                ['Summer: II. Adagio e piano – Presto e forte', 'G minor · distant thunder'],
                ['Summer: III. Presto', 'G minor · summer storm'],
            ],
        },
        {
            title: 'The Four Seasons: Autumn (L’autunno), Op. 8 No. 3 · RV 293',
            count: '3 movements',
            from: 'vivaldi-autumn',
            rows: [
                ['Autumn: I. Allegro', 'F major · peasant harvest dance'],
                ['Autumn: II. Adagio molto', 'D minor · drunken slumber'],
                ['Autumn: III. Allegro', 'F major · the hunt'],
            ],
        },
        {
            title: 'The Four Seasons: Winter (L’inverno), Op. 8 No. 4 · RV 297',
            count: '3 movements',
            from: 'vivaldi-winter',
            rows: [
                ['Winter: I. Allegro non molto', 'F minor · shivering in icy wind'],
                ['Winter: II. Largo', 'E-flat major · quiet fireside and pizzicato rain'],
                ['Winter: III. Allegro', 'F minor · walking on ice and biting winds'],
            ],
        },
    ],
};
