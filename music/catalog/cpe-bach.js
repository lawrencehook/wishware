// See ../catalog.js for the format.
module.exports = {
    name: 'Carl Philipp Emanuel Bach',
    years: '1714–1788',
    about:
        'Carl Philipp Emanuel Bach (1714–1788), second surviving son of Johann Sebastian Bach, was the chief architect of the expressive “empfindsamer Stil” that bridged the late Baroque and the Classical era. ' +
        'Serving Frederick the Great in Berlin before succeeding Telemann in Hamburg, he wrote hundreds of keyboard sonatas, rondos and fantasias filled with sudden pauses, rhetorical turns and sharp harmonic surprises. ' +
        'Haydn, Mozart and Beethoven all acknowledged him as a formative model.',
    wikipedia: 'https://en.wikipedia.org/wiki/Carl_Philipp_Emanuel_Bach',
    sources: require('./sources/cpe-bach.json'),
    featured: [
        ['cpe-bach-rondo-in-e-flat', 0, 'Rondo · E-flat major', 'Rondo in E-flat major', 'Wq. 61/1 · H. 288'],
    ],
    sections: [
        {
            title: 'Keyboard works',
            rows: [
                ['cpe-bach-rondo-in-e-flat', 'Rondo in E-flat major', 'Wq. 61/1 · H. 288'],
            ],
        },
    ],
};
