// See ../catalog.js for the format.
module.exports = {
    name: "Gustav Mahler",
    years: "1860–1911",
    about: "Gustav Mahler (1860–1911) was an Austro-Bohemian late-Romantic composer and one of the foremost conductors of his era, leading the Vienna Court Opera and the New York Philharmonic. His nine completed symphonies and orchestral song cycles bridge nineteenth-century Romanticism and twentieth-century modernism; the intimate Adagietto of Symphony No. 5, scored for strings and harp, was a musical love letter to his wife Alma.",
    wikipedia: "https://en.wikipedia.org/wiki/Gustav_Mahler",
    sources: require('./sources/mahler.json'),
    featured: [
        [
            "mahler-symphony-5-adagietto",
            0,
            "Symphony No. 5 · F major",
            "IV. Adagietto",
            "piano transcription"
        ],
        [
            "mahler-rheinlegendchen",
            0,
            "Des Knaben Wunderhorn · A major",
            "Rheinlegendchen",
            "melody and piano"
        ],
        [
            "mahler-wenn-dein-mutterlein",
            0,
            "Kindertotenlieder · C minor",
            "Wenn dein Mütterlein",
            "No. 3 · melody and piano"
        ]
    ],
    sections: [
        {
            "title": "Symphonic works and Lieder",
            "rows": [
                [
                    "mahler-symphony-5-adagietto",
                    "Symphony No. 5: IV. Adagietto",
                    "F major · Sehr langsam"
                ],
                [
                    "mahler-rheinlegendchen",
                    "Des Knaben Wunderhorn: Rheinlegendchen",
                    "melody and piano"
                ],
                [
                    "mahler-wenn-dein-mutterlein",
                    "Kindertotenlieder: III. Wenn dein Mütterlein",
                    "melody and piano"
                ]
            ]
        }
    ],
};
