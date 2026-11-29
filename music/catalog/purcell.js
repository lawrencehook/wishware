// See ../catalog.js for the format.
module.exports = {
    name: 'Henry Purcell',
    years: '1659–1695',
    about:
        'Henry Purcell (1659–1695) was the foremost English Baroque composer, organist of Westminster Abbey and composer to the Chapel Royal. ' +
        'Blending English polyphonic traditions with Italian expressiveness and French dance rhythms, he wrote anthems, instrumental fantasias, the chamber opera Dido and Aeneas, and semi-operas such as King Arthur and The Fairy-Queen. ' +
        'Though he died at 36, his ground-bass laments, theatrical airs, and the stark brass-and-drum Music for the Funeral of Queen Mary left an indelible mark on English music.',
    wikipedia: 'https://en.wikipedia.org/wiki/Henry_Purcell',
    sources: require('./sources/purcell.json'),
    featured: [
        ['purcell-funeral-march', 0, 'Funeral Music · C minor', 'Music for the Funeral of Queen Mary: March', 'Z. 860'],
        ['purcell-cold-song', 0, 'King Arthur · C minor', 'The Cold Song (“What Power art thou”)', 'Z. 628'],
        ['purcell-fairest-isle', 0, 'King Arthur · B-flat major', 'Fairest Isle', 'Z. 628'],
    ],
    sections: [
        {
            title: 'Stage and ceremonial works',
            rows: [
                ['purcell-funeral-march', 'Music for the Funeral of Queen Mary: March', 'Z. 860 · C minor · piano arrangement'],
                ['purcell-cold-song', 'The Cold Song (“What Power art thou”)', 'King Arthur, Z. 628 · Cold Genius and harpsichord'],
                ['purcell-fairest-isle', 'Fairest Isle', 'King Arthur, Z. 628 · four-part arrangement'],
            ],
        },
    ],
};
