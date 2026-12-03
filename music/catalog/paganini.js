// See ../catalog.js for the format.
module.exports = {
    name: "Niccolò Paganini",
    years: "1782–1840",
    about: "Niccolò Paganini (1782–1840) was an Italian violinist, guitarist and composer whose dazzling technique redefined solo virtuosity across nineteenth-century Europe. His 24 Caprices for solo violin (1802–17) pushed string playing to its limits and directly inspired Franz Liszt, Robert Schumann, Johannes Brahms and Sergei Rachmaninoff to invent a new language of keyboard virtuosity. Caprice No. 24 in A minor — a theme with eleven variations and finale — became one of the most borrowed melodies in classical music.",
    wikipedia: "https://en.wikipedia.org/wiki/Niccol%C3%B2_Paganini",
    sources: require('./sources/paganini.json'),
    featured: [
        [
            "paganini-caprice-no-24",
            0,
            "24 Caprices · A minor",
            "Caprice No. 24",
            "Op. 1 No. 24 · solo violin"
        ],
        [
            "paganini-caprice-no-1",
            0,
            "24 Caprices · E major",
            "Caprice No. 1 (“The Arpeggio”)",
            "Op. 1 No. 1 · solo violin"
        ]
    ],
    sections: [
        {
            "title": "24 Caprices for solo violin, Op. 1",
            "count": "5 of 24",
            "rows": [
                [
                    "paganini-caprice-no-1",
                    "Caprice No. 1 in E major",
                    "Op. 1 No. 1 · Andante (“The Arpeggio”)"
                ],
                [
                    "paganini-caprice-no-2",
                    "Caprice No. 2 in B minor",
                    "Op. 1 No. 2 · Moderato"
                ],
                [
                    "paganini-caprice-no-3",
                    "Caprice No. 3 in E minor",
                    "Op. 1 No. 3 · Sostenuto – Presto"
                ],
                [
                    "paganini-caprice-no-23",
                    "Caprice No. 23 in E-flat major",
                    "Op. 1 No. 23 · Posato"
                ],
                [
                    "paganini-caprice-no-24",
                    "Caprice No. 24 in A minor",
                    "Op. 1 No. 24 · theme and eleven variations"
                ]
            ]
        }
    ],
};
