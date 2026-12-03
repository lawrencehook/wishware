// See ../catalog.js for the format.
module.exports = {
    name: "Edward Elgar",
    years: "1857–1934",
    about: "Sir Edward Elgar (1857–1934) was an English late-Romantic composer who brought British symphonic music back to the center of European concert life. Largely self-taught in Worcestershire, he achieved international fame with the Enigma Variations — whose noble ninth variation, Nimrod, is one of the most moving elegies in orchestral literature — and the ceremonial Pomp and Circumstance Marches.",
    wikipedia: "https://en.wikipedia.org/wiki/Edward_Elgar",
    sources: require('./sources/elgar.json'),
    featured: [
        [
            "elgar-nimrod",
            0,
            "Enigma Variations · E-flat major",
            "Nimrod",
            "Op. 36 No. 9 · piano score"
        ],
        [
            "elgar-salut-damour",
            0,
            "Salon Piece · E major",
            "Salut d’Amour",
            "Op. 12 · piano score"
        ],
        [
            "elgar-pomp-and-circumstance-no-1",
            0,
            "Military March · D major",
            "Pomp and Circumstance No. 1",
            "Op. 39 No. 1 · piano arrangement"
        ]
    ],
    sections: [
        {
            "title": "Piano and chamber works",
            "rows": [
                [
                    "elgar-nimrod",
                    "Enigma Variations: IX. Nimrod",
                    "Op. 36 · E-flat major · Adagio"
                ],
                [
                    "elgar-pomp-and-circumstance-no-1",
                    "Pomp and Circumstance March No. 1",
                    "Op. 39 No. 1 · “Land of Hope and Glory”"
                ],
                [
                    "elgar-salut-damour",
                    "Salut d’Amour",
                    "Op. 12 · E major · piano version"
                ],
                [
                    "elgar-string-quartet-op-83",
                    "String Quartet in E minor",
                    "Op. 83 · complete string quartet"
                ]
            ]
        }
    ],
};
