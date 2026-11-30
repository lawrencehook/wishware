// See ../catalog.js for the format.
module.exports = {
    name: "Tom Turpin",
    years: "1871–1922",
    era: "Jazz, Ragtime & Blues",
    about: "Thomas Million Turpin (1871–1922) was a St. Louis pianist, saloonkeeper and founding father of Missouri ragtime whose Rosebud Cafe served as the hub of the St. Louis ragtime scene. His 1897 Harlem Rag was the very first piano rag published by an African-American composer, followed by earthy, hard-swinging classics like St. Louis Rag (1903).",
    wikipedia: "https://en.wikipedia.org/wiki/Tom_Turpin",
    sources: require('./sources/turpin.json'),
    featured: [
        [
            "turpin-harlem-rag",
            0,
            "Ragtime · C major",
            "Harlem Rag",
            "1897"
        ],
        [
            "turpin-st-louis-rag",
            0,
            "Ragtime · C major",
            "St. Louis Rag",
            "1903"
        ]
    ],
    sections: [
        {
            "title": "Piano rags",
            "rows": [
                [
                    "turpin-harlem-rag",
                    "Harlem Rag",
                    "1897 · first published African-American piano rag"
                ],
                [
                    "turpin-st-louis-rag",
                    "St. Louis Rag",
                    "1903 · C major"
                ]
            ]
        }
    ],
};
