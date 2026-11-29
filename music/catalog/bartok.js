// See ../catalog.js for the format.
module.exports = {
    name: 'Béla Bartók',
    years: '1881–1945',
    about:
        'Béla Bartók (1881–1945) was a Hungarian composer, pianist and ethnomusicologist whose field recordings of Central and Eastern European peasant music transformed twentieth-century classical style. ' +
        'Instead of dressing folk tunes in Romantic harmony, he drew new scales, asymmetrical rhythms and percussive keyboard textures directly from them. ' +
        'His solo piano catalog spans folk settings like the Romanian Folk Dances, concert works like the Piano Sonata and Out of Doors, and the progressive six-volume Mikrokosmos.',
    wikipedia: 'https://en.wikipedia.org/wiki/B%C3%A9la_Bart%C3%B3k',
    sources: require('./sources/bartok.json'),
    featured: [
        ['bartok-romanian-folk-dances-sz-56', 0, 'Romanian Folk Dances · Sz. 56', 'Stick Dance (Jocul cu bâtă)', 'Sz. 56 No. 1'],
        ['bartok-mikrokosmos-sz-107', 0, 'Mikrokosmos · Book I', 'Six Unison Melodies', 'Sz. 107 Nos. 1–6'],
    ],
    sections: [
        {
            title: 'Piano works',
            rows: [
                ['bartok-romanian-folk-dances-sz-56', 'Stick Dance (Jocul cu bâtă)', 'Romanian Folk Dances, Sz. 56 No. 1'],
                ['bartok-mikrokosmos-sz-107', 'Six Unison Melodies', 'Mikrokosmos, Sz. 107, Book I Nos. 1–6'],
            ],
        },
    ],
};
