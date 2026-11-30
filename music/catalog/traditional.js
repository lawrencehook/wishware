// See ../catalog.js for the format.
module.exports = {
    name: "Traditional & Folk",
    years: "Traditional",
    era: "Folk & Traditional",
    collection: true,
    about: "Enduring traditional melodies, sea shanties, Celtic dance tunes and classic nineteenth-century popular songs preserved across centuries of oral tradition and public-domain songbooks — from Elizabethan England and County Londonderry to Naples and Russia.",
    wikipedia: "https://en.wikipedia.org/wiki/Folk_music",
    sources: require('./sources/traditional.json'),
    featured: [
        [
            "trad-greensleeves",
            0,
            "English Traditional · A minor",
            "Greensleeves",
            "c. 1580"
        ],
        [
            "trad-danny-boy",
            0,
            "Irish Traditional · E-flat major",
            "Danny Boy (Londonderry Air)",
            "pub. 1855"
        ],
        [
            "trad-kalinka",
            0,
            "Russian Folk Song · A minor",
            "Kalinka",
            "1860"
        ],
        [
            "trad-funiculi-funicula",
            0,
            "Neapolitan Song · E-flat major",
            "Funiculì, Funiculà",
            "1880"
        ]
    ],
    sections: [
        {
            "title": "British Isles & Maritime",
            "rows": [
                [
                    "trad-greensleeves",
                    "Greensleeves",
                    "A minor · English traditional (c. 1580)"
                ],
                [
                    "trad-danny-boy",
                    "Danny Boy (Londonderry Air)",
                    "E-flat major · Irish traditional (pub. 1855)"
                ],
                [
                    "trad-king-of-the-fairies",
                    "King of the Fairies",
                    "E minor · Irish traditional set dance"
                ],
                [
                    "trad-swallowtail-jig",
                    "Swallowtail Jig",
                    "E Dorian · Irish traditional jig"
                ],
                [
                    "trad-drunken-sailor",
                    "Drunken Sailor",
                    "E Dorian · traditional sea shanty (c. 1839)"
                ]
            ]
        },
        {
            "title": "European Folk & Popular Song",
            "rows": [
                [
                    "trad-santa-lucia",
                    "Santa Lucia",
                    "C major · Teodoro Cottrau / Neapolitan barcarolle (1849)"
                ],
                [
                    "trad-funiculi-funicula",
                    "Funiculì, Funiculà",
                    "E-flat major · Luigi Denza / Neapolitan song (1880)"
                ],
                [
                    "trad-kalinka",
                    "Kalinka",
                    "A minor · Ivan Larionov / Russian folk song (1860)"
                ]
            ]
        }
    ],
};
