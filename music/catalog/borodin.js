// See ../catalog.js for the format.
module.exports = {
    name: "Alexander Borodin",
    years: "1833–1887",
    about: "Alexander Borodin (1833–1887) was a Russian Romantic composer and distinguished organic chemist who called himself a “Sunday composer,” writing music in the margins of his academic work in St Petersburg. A member of The Five alongside Mussorgsky and Rimsky-Korsakov, he left behind an extraordinarily lyrical legacy crowned by the Polovtsian Dances from Prince Igor and his lush String Quartet No. 2.",
    wikipedia: "https://en.wikipedia.org/wiki/Alexander_Borodin",
    sources: require('./sources/borodin.json'),
    featured: [
        [
            "borodin-string-quartet-no-2",
            2,
            "String Quartet No. 2 · A major",
            "III. Notturno: Andante",
            "string quartet"
        ],
        [
            "borodin-string-quartet-no-2",
            0,
            "String Quartet No. 2 · D major",
            "I. Allegro moderato",
            "string quartet"
        ],
        [
            "borodin-polovtsian-dances",
            0,
            "Prince Igor · A major",
            "Polovtsian Dances",
            "piano arrangement"
        ]
    ],
    sections: [
        {
            "title": "String Quartet No. 2 in D major",
            "count": "4 movements",
            "from": "borodin-string-quartet-no-2",
            "rows": [
                ["I. Allegro moderato", "D major · string quartet"],
                ["II. Scherzo: Allegro", "F major · string quartet"],
                ["III. Notturno: Andante", "A major · string quartet"],
                ["IV. Finale: Andante – Vivace", "D major · string quartet"]
            ]
        },
        {
            "title": "Stage works",
            "rows": [
                [
                    "borodin-polovtsian-dances",
                    "Prince Igor: Polovtsian Dances",
                    "Act II · piano arrangement"
                ]
            ]
        }
    ],
};
