// See ../catalog.js for the format.
module.exports = {
    name: 'Camille Saint-Saëns',
    years: '1835–1921',
    about:
        'Camille Saint-Saëns (1835–1921) was a French composer, organist and virtuoso pianist whose career bridged Mendelssohn and Ravel. ' +
        'A lifelong champion of Classical clarity and French instrumental music, he co-founded the Société Nationale de Musique and taught Gabriel Fauré at the École Niedermeyer. ' +
        'His best-known works include the “Organ” Symphony, the symphonic poem Danse macabre, five piano concertos, and the witty chamber suite The Carnival of the Animals, whose sole movement he allowed to be published in his lifetime was The Swan.',
    wikipedia: 'https://en.wikipedia.org/wiki/Camille_Saint-Sa%C3%ABns',
    sources: require('./sources/saint-saens.json'),
    featured: [
        ['saint-saens-the-swan', 0, 'The Carnival of the Animals · G major', 'The Swan (Le Cygne)', 'R. 125 · No. 13'],
        ['saint-saens-danse-macabre', 0, 'Symphonic Poem · G minor', 'Danse macabre', 'Op. 40 · piano theme'],
        ['saint-saens-romance-op-36', 0, 'Chamber · F major', 'Romance in F major', 'Op. 36'],
    ],
    sections: [
        {
            title: 'Chamber and piano works',
            rows: [
                ['saint-saens-the-swan', 'The Swan (Le Cygne)', 'The Carnival of the Animals · cello and piano'],
                ['saint-saens-romance-op-36', 'Romance in F major', 'Op. 36 · solo and piano'],
                ['saint-saens-danse-macabre', 'Danse macabre (piano theme)', 'Op. 40 · G minor'],
            ],
        },
    ],
};
