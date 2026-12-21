// See ../catalog.js for the format.
module.exports = {
    name: 'Alexander Mosolov',
    years: '1900–1973',
    era: 'Late Romantic & Modern',
    about:
        'Alexander Mosolov (1900–1973) was a Russian Soviet avant-garde composer whose explosive 1920s modernism made him an international emblem of Constructivist “machine music.” ' +
        'Trained at the Moscow Conservatory under Nikolai Myaskovsky and Reinhold Glière, he became world-famous overnight with The Iron Foundry (Zavod, Op. 19), a relentless, clanking orchestral dynamo originally written for the ballet Steel and famous for its shaken metal sheet. ' +
        'Alongside his industrial showpiece, his 1920s catalog spans darkly expressionist piano sonatas, nocturnes, and hypnotic folk-inspired cycles like Turkmenian Nights before Stalinist cultural crackdowns drove him into obscurity and forced a shift toward traditional folk idioms.',
    wikipedia: 'https://en.wikipedia.org/wiki/Alexander_Mosolov',
    sources: require('./sources/mosolov.json'),
    featured: [
        ['mosolov-iron-foundry', 0, 'Steel · Op. 19 · Full Orchestra', 'The Iron Foundry (Zavod)', '1926–27 · machine music'],
        ['mosolov-turkmenian-nights', 0, 'Turkmenian Nights · Solo Piano', 'II. Lento', '1928 · Turkmen folk suite'],
    ],
    sections: [
        {
            title: 'Orchestral machine music',
            rows: [
                ['mosolov-iron-foundry', 'The Iron Foundry (Zavod)', 'Op. 19 · 1926–27 · full orchestra'],
            ],
        },
        {
            title: 'Turkmenian Nights',
            rows: [
                ['mosolov-turkmenian-nights', 'II. Lento', '1928 · solo piano'],
            ],
        },
    ],
};
