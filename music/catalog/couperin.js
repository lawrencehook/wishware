// See ../catalog.js for the format.
module.exports = {
    name: 'François Couperin',
    years: '1668–1733',
    about:
        'François Couperin (1668–1733), called “le Grand,” was the foremost French harpsichord composer of the Baroque era and organist to Louis XIV at Versailles. ' +
        'His four books of Pièces de clavecin transformed keyboard music into poetic character portraits rich with delicate ornamentation, while his 1716 treatise L’Art de toucher le clavecin codified French fingering, touch and phrasing — influencing J. S. Bach directly.',
    wikipedia: 'https://en.wikipedia.org/wiki/Fran%C3%A7ois_Couperin',
    sources: require('./sources/couperin.json'),
    featured: [
        ['couperin-l-art-de-toucher-le-clavecin', 0, 'L’Art de toucher le clavecin · D minor', 'Allemande', '1716'],
        ['couperin-l-art-de-toucher-le-clavecin', 1, 'L’Art de toucher le clavecin · C major', 'Premier Prélude', '1716'],
        ['couperin-l-art-de-toucher-le-clavecin', 3, 'L’Art de toucher le clavecin · G minor', 'Troisième Prélude', '1716'],
        ['couperin-l-art-de-toucher-le-clavecin', 5, 'L’Art de toucher le clavecin · A major', 'Cinquième Prélude', '1716'],
    ],
    sections: [
        {
            title: 'L’Art de toucher le clavecin',
            count: '9 pieces',
            from: 'couperin-l-art-de-toucher-le-clavecin',
            rows: [
                ['Allemande', 'D minor'],
                ['Premier Prélude', 'C major', 1],
                ['Second Prélude', 'D minor', 2],
                ['Troisième Prélude', 'G minor', 3],
                ['Quatrième Prélude', 'F major', 4],
                ['Cinquième Prélude', 'A major', 5],
                ['Sixième Prélude', 'B minor', 6],
                ['Septième Prélude', 'B-flat major', 7],
                ['Huitième Prélude', 'E minor', 8],
            ],
        },
    ],
};
