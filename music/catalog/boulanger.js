// See ../catalog.js for the format.
module.exports = {
    name: 'Lili Boulanger',
    years: '1893–1918',
    about:
        'Lili Boulanger (1893–1918) was a French composer and the first woman to win the Prix de Rome for composition, taking the prize at nineteen in 1913. ' +
        'Despite chronic illness that ended her life at twenty-four, she left a striking body of choral, chamber and piano works marked by modal color, luminous harmony and emotional intensity. ' +
        'D’un vieux jardin, the opening piece of her Trois morceaux pour piano (1914), evokes a weathered garden in shifting harmonies worthy of Debussy and Fauré.',
    wikipedia: 'https://en.wikipedia.org/wiki/Lili_Boulanger',
    sources: require('./sources/boulanger.json'),
    featured: [
        ['boulanger-3-morceaux', 0, 'Trois morceaux pour piano · 1914', 'D’un vieux jardin', 'No. 1'],
    ],
    sections: [
        {
            title: 'Trois morceaux pour piano',
            count: '1 of 3',
            rows: [
                ['boulanger-3-morceaux', 'D’un vieux jardin', 'No. 1 · 1914'],
            ],
        },
    ],
};
