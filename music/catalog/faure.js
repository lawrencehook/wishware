// See ../catalog.js for the format.
module.exports = {
    name: 'Gabriel Fauré',
    years: '1845–1924',
    about:
        'Gabriel Fauré (1845–1924) was a French composer, organist and pedagogue who directed the Paris Conservatoire and taught Maurice Ravel and Nadia Boulanger. ' +
        'His music links the lyricism of Chopin and Saint-Saëns to the harmonic subtlety of twentieth-century French modernism through modal inflections, gliding bass lines and understated elegance. ' +
        'He is best known for his Requiem, his thirteen piano Nocturnes and Barcarolles, the Pavane, Op. 50, and art songs such as Après un rêve.',
    wikipedia: 'https://en.wikipedia.org/wiki/Gabriel_Faur%C3%A9',
    sources: require('./sources/faure.json'),
    featured: [
        ['faure-pavane-op-50', 0, 'Pavane · F-sharp minor', 'Pavane', 'Op. 50'],
        ['faure-apres-un-reve', 0, 'Trois mélodies · C minor', 'Après un rêve', 'Op. 7 No. 1'],
    ],
    sections: [
        {
            title: 'Piano and chamber works',
            rows: [
                ['faure-pavane-op-50', 'Pavane', 'Op. 50 · F-sharp minor · piano version'],
                ['faure-apres-un-reve', 'Après un rêve', 'Op. 7 No. 1 · C minor · melody and piano'],
            ],
        },
    ],
};
