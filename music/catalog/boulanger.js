// See ../catalog.js for the format.
module.exports = {
    name: "Lili Boulanger",
    years: "1893–1918",
    about: "Lili Boulanger (1893–1918) was a French composer and the first woman to win the Prix de Rome for composition, taking the prize at nineteen in 1913. Despite chronic illness that ended her life at twenty-four, she left a striking body of choral, chamber and piano works marked by modal color, luminous harmony and emotional intensity. D’un vieux jardin, the opening piece of her Trois morceaux pour piano (1914), evokes a weathered garden in shifting harmonies worthy of Debussy and Fauré.",
    wikipedia: "https://en.wikipedia.org/wiki/Lili_Boulanger",
    sources: require('./sources/boulanger.json'),
    featured: [
        [
            "boulanger-3-morceaux",
            0,
            "Trois morceaux pour piano · 1914",
            "D’un vieux jardin",
            "No. 1"
        ],
        [
            "boulanger-au-pied-de-mon-lit",
            0,
            "Clairières dans le ciel · 1914",
            "Au pied de mon lit",
            "No. 6 · melody and piano"
        ],
        [
            "boulanger-attente",
            0,
            "Mélodie · 1910",
            "Attente",
            "melody and piano"
        ]
    ],
    sections: [
        {
            "title": "Piano works",
            "rows": [
                [
                    "boulanger-3-morceaux",
                    "D’un vieux jardin",
                    "Trois morceaux pour piano, No. 1 · 1914"
                ]
            ]
        },
        {
            "title": "Mélodies (melody and piano)",
            "rows": [
                [
                    "boulanger-attente",
                    "Attente",
                    "poem by Maurice Maeterlinck · 1910"
                ],
                [
                    "boulanger-reflets",
                    "Reflets",
                    "poem by Maurice Maeterlinck · 1911"
                ],
                [
                    "boulanger-au-pied-de-mon-lit",
                    "Clairières dans le ciel: VI. Au pied de mon lit",
                    "poem by Francis Jammes · 1914"
                ]
            ]
        }
    ],
};
