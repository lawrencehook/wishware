// See ../catalog.js for the format.
module.exports = {
    name: 'Johann Pachelbel',
    years: '1653–1706',
    about:
        'Johann Pachelbel (1653–1706) was a German Baroque composer, organist and teacher based in Nuremberg, Erfurt and Stuttgart. ' +
        'He taught Johann Christoph Bach — who in turn became Johann Sebastian Bach’s first keyboard teacher — making Pachelbel a direct bridge into the high German Baroque. ' +
        'Today he is universally known for his Canon in D, though his legacy rests equally on his chorale preludes, Magnificat fugues and keyboard variations.',
    wikipedia: 'https://en.wikipedia.org/wiki/Johann_Pachelbel',
    sources: require('./sources/pachelbel.json'),
    featured: [
        ['pachelbel-canon-in-d', 0, 'Canon · D major', 'Canon in D', 'PWC 37'],
        ['pachelbel-gigue', 0, 'Canon and Gigue · D major', 'Gigue in D major', 'PWC 37'],
        ['pachelbel-magnificat-fugue', 0, 'Magnificat Fugues · Third Tone', 'Magnificat Fugue III.7', 'PWC 277'],
        ['pachelbel-ein-feste-burg', 0, 'Chorale Prelude · Organ', 'Ein feste Burg ist unser Gott', 'PWC 109'],
    ],
    sections: [
        {
            title: 'Keyboard and ensemble works',
            rows: [
                ['pachelbel-canon-in-d', 'Canon in D', 'PWC 37 · D major · three violins and continuo'],
                ['pachelbel-gigue', 'Gigue in D major', 'PWC 37 · companion to the Canon in D'],
                ['pachelbel-magnificat-fugue', 'Magnificat Fugue III.7', 'PWC 277 · keyboard fugue'],
                ['pachelbel-ein-feste-burg', 'Ein feste Burg ist unser Gott', 'PWC 109 · chorale prelude'],
            ],
        },
    ],
};
