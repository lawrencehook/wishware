// See ../catalog.js for the format.
module.exports = {
    name: "Georges Bizet",
    years: "1838–1875",
    about: "Georges Bizet (1838–1875) was a French Romantic composer and brilliant pianist who won the Prix de Rome at eighteen. Though he died at thirty-six just three months after Carmen’s cool Parisian premiere, the opera swiftly became one of the most popular stage works in history — famed for its electric Prelude and the sultry Habanera.",
    wikipedia: "https://en.wikipedia.org/wiki/Georges_Bizet",
    sources: require('./sources/bizet.json'),
    featured: [
        [
            "bizet-carmen-habanera",
            0,
            "Carmen · D minor",
            "Habanera",
            "Act I · piano arrangement"
        ],
        [
            "bizet-carmen-prelude",
            0,
            "Carmen · A major",
            "Carmen: Prelude",
            "four-hand piano score"
        ],
        [
            "bizet-carmen-act-ii",
            0,
            "Carmen · D minor",
            "Entr’acte to Act II",
            "Les Dragons d’Alcala · piano"
        ]
    ],
    sections: [
        {
            "title": "Carmen (arranged for piano)",
            "rows": [
                [
                    "bizet-carmen-prelude",
                    "Carmen: Prelude",
                    "opening toreador march and fate motif"
                ],
                [
                    "bizet-carmen-habanera",
                    "Carmen: Habanera",
                    "“L’amour est un oiseau rebelle”"
                ],
                [
                    "bizet-carmen-act-ii",
                    "Carmen: Entr’acte to Act II",
                    "Les Dragons d’Alcala · piano reduction"
                ]
            ]
        }
    ],
};
