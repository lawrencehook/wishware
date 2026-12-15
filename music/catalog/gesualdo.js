// See ../catalog.js for the format.
module.exports = {
    name: 'Carlo Gesualdo',
    years: '1566–1613',
    about:
        'Carlo Gesualdo, Prince of Venosa (1566–1613), was an Italian Late Renaissance nobleman and composer renowned for five- and six-voice madrigals and sacred polyphony of astonishing chromatic audacity. ' +
        'Infamous in his own lifetime for murdering his first wife and her lover in 1590, he later spent years in Ferrara absorbing experimental court polyphony before retreating to his castle at Gesualdo. ' +
        'His late Books V and VI of madrigals and 1611 Tenebrae Responsoria twist Renaissance counterpoint through sudden chromatic juxtapositions, jarring pauses, and harmonic shifts that went unequaled until Wagner and the twentieth century.',
    wikipedia: 'https://en.wikipedia.org/wiki/Carlo_Gesualdo',
    sources: require('./sources/gesualdo.json'),
    featured: [
        ['gesualdo-moro-lasso', 0, 'Madrigals · Book VI', 'Moro, lasso, al mio duolo', 'Five voices · 1611'],
        ['gesualdo-belta-poi-che-tassenti', 0, 'Madrigals · Book VI', 'Beltà, poi che t’assenti', 'Five voices · 1611'],
        ['gesualdo-dolcissima-mia-vita', 0, 'Madrigals · Book V', 'Dolcissima mia vita', 'Five voices · 1611'],
        ['gesualdo-o-vos-omnes', 0, 'Sacrae Cantiones', 'O vos omnes', 'Five voices · 1603'],
        ['gesualdo-tenebrae-factae-sunt', 0, 'Tenebrae Responsoria', 'Tenebrae factae sunt', 'Six voices · 1611'],
        ['gesualdo-miserere', 0, 'Tenebrae Responsoria', 'Miserere mei, Deus', 'Six voices · 1611'],
    ],
    sections: [
        {
            title: 'Five-Voice Madrigals (Books V & VI · 1611)',
            count: '6 works',
            rows: [
                ['gesualdo-moro-lasso', 'Moro, lasso, al mio duolo', 'Book VI, No. 17 · five voices (string consort)'],
                ['gesualdo-belta-poi-che-tassenti', 'Beltà, poi che t’assenti', 'Book VI, No. 2 · five voices (string consort)'],
                ['gesualdo-resta-di-darmi-noia', 'Resta di darmi noia', 'Book VI, No. 4 · five voices (string consort)'],
                ['gesualdo-io-parto', '“Io parto” e non più dissi', 'Book VI, No. 6 · five voices (string consort)'],
                ['gesualdo-dolcissima-mia-vita', 'Dolcissima mia vita', 'Book V, No. 4 · five voices (string consort)'],
                ['gesualdo-merce-grido-piangendo', 'Mercè grido piangendo', 'Book V, No. 11 · five voices (string consort)'],
            ],
        },
        {
            title: 'Sacred Polyphony (Sacrae Cantiones & Responsoria)',
            count: '5 works',
            rows: [
                ['gesualdo-in-te-domine-speravi', 'In te, Domine, speravi', 'Sacred motet · four voices (SATB)'],
                ['gesualdo-o-vos-omnes', 'O vos omnes', 'Sacrae Cantiones, Book I (1603) · five voices'],
                ['gesualdo-ave-dulcissima-maria', 'Ave, dulcissima Maria', 'Sacrae Cantiones, Book I (1603) · five voices'],
                ['gesualdo-tenebrae-factae-sunt', 'Tenebrae factae sunt', 'Responsoria (1611) · Good Friday · six voices'],
                ['gesualdo-miserere', 'Miserere mei, Deus', 'Responsoria (1611) · Psalm 51 · six voices (SAATTB)'],
            ],
        },
    ],
};
