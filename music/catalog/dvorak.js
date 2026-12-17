// See ../catalog.js for the format.
module.exports = {
    name: 'Antonín Dvořák',
    years: '1841–1904',
    about:
        'Antonín Dvořák (1841–1904) was the foremost Czech composer of the Romantic era, weaving Bohemian and Moravian folk rhythms into Classical symphonic and chamber architecture. ' +
        'Championing his work from Prague to Vienna, London and New York — where he directed the National Conservatory and wrote the “New World” Symphony and the “American” String Quartet — he also wrote warm, idiomatic keyboard miniatures including the Slavonic Dances, Silhouettes, Poetic Tone Pictures and the beloved Humoresque in G-flat major.',
    wikipedia: 'https://en.wikipedia.org/wiki/Anton%C3%ADn_Dvo%C5%99%C3%A1k',
    sources: require('./sources/dvorak.json'),
    featured: [
        ['dvorak-string-quartet-no-12-op-96', 0, 'String Quartet No. 12 “American” · F major', 'I. Allegro ma non troppo', 'Op. 96'],
        ['dvorak-string-quartet-no-12-op-96', 1, 'String Quartet No. 12 “American” · D minor', 'II. Lento', 'Op. 96'],
        ['dvorak-8-humoresques-op-101', 0, 'Eight Humoresques, Op. 101 · G-flat major', 'Humoresque No. 7', 'Op. 101 No. 7'],
        ['dvorak-silhouettes-op-8', 0, 'Silhouettes, Op. 8 · C-sharp minor', 'Silhouette No. 1', 'Op. 8 No. 1'],
    ],
    sections: [
        {
            title: 'String Quartet No. 12 in F major, Op. 96 “American”',
            count: '4 movements',
            from: 'dvorak-string-quartet-no-12-op-96',
            rows: [
                ['I. Allegro ma non troppo', 'Op. 96 · F major'],
                ['II. Lento', 'Op. 96 · D minor'],
                ['III. Molto vivace', 'Op. 96 · F major'],
                ['IV. Finale: Vivace ma non troppo', 'Op. 96 · F major'],
            ],
        },
        {
            title: 'Eight Humoresques, Op. 101',
            count: '1 of 8',
            rows: [
                ['dvorak-8-humoresques-op-101', 'Humoresque No. 7', 'Op. 101 No. 7 · G-flat major'],
            ],
        },
        {
            title: 'Silhouettes, Op. 8',
            count: '12 works',
            from: 'dvorak-silhouettes-op-8',
            rows: [
                ['Allegro feroce', 'No. 1 · C-sharp minor'],
                ['Andantino', 'No. 2 · D-flat major'],
                ['Allegretto', 'No. 3 · D-flat major'],
                ['Vivace', 'No. 4 · F-sharp minor'],
                ['Presto', 'No. 5 · F-sharp minor'],
                ['Poco sostenuto', 'No. 6 · B-flat major'],
                ['Allegro', 'No. 7 · B minor'],
                ['Allegretto', 'No. 8 · B minor'],
                ['Allegro', 'No. 9 · B major'],
                ['Allegretto grazioso', 'No. 10 · E minor'],
                ['Allegro moderato', 'No. 11 · A major'],
                ['Allegro feroce', 'No. 12 · C-sharp minor'],
            ],
        },
    ],
};
