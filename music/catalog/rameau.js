// See ../catalog.js for the format.
module.exports = {
    name: 'Jean-Philippe Rameau',
    years: '1683–1764',
    about:
        'Jean-Philippe Rameau (1683–1764) was the leading French composer and music theorist of the eighteenth century. ' +
        'His Traité de l’harmonie (1722) laid the foundations of modern functional harmony, while his three books of Pièces de clavecin brought theatrical vitality, crisp rhythms and vivid pictorial character to the Baroque harpsichord. ' +
        'Later in life he turned to opera, reusing keyboard hits like Les Sauvages and Tambourin on the Paris stage.',
    wikipedia: 'https://en.wikipedia.org/wiki/Jean-Philippe_Rameau',
    sources: require('./sources/rameau.json'),
    featured: [
        ['rameau-tambourin', 0, 'Pièces de clavecin · E minor', 'Tambourin', 'RCT 2'],
        ['rameau-les-sauvages', 0, 'Nouvelles Suites · G minor', 'Les Sauvages', 'RCT 6'],
        ['rameau-les-tendres-plaintes', 0, 'Pièces de clavecin · D minor', 'Les Tendres Plaintes', 'RCT 3'],
    ],
    sections: [
        {
            title: 'Pièces de clavecin',
            rows: [
                ['rameau-les-tendres-plaintes', 'Les Tendres Plaintes', 'RCT 3 · D minor · Rondeau'],
                ['rameau-tambourin', 'Tambourin', 'RCT 2 · E minor · Rondeau'],
                ['rameau-les-sauvages', 'Les Sauvages', 'RCT 6 · G minor'],
            ],
        },
    ],
};
