// See ../catalog.js for the format.
module.exports = {
    name: "Alexander Borodin",
    years: "1833–1887",
    about: "Alexander Borodin (1833–1887) was a Russian Romantic composer and distinguished organic chemist who called himself a “Sunday composer,” writing music in the margins of his academic work in St Petersburg. A member of The Five alongside Mussorgsky and Rimsky-Korsakov, he left behind an extraordinarily lyrical legacy crowned by the Polovtsian Dances from Prince Igor and his lush String Quartet No. 2.",
    wikipedia: "https://en.wikipedia.org/wiki/Alexander_Borodin",
    sources: require('./sources/borodin.json'),
    featured: [
        [
                "borodin-polovtsian-dances",
                0,
                "Prince Igor · A major",
                "Polovtsian Dances",
                "piano arrangement"
        ],
        [
                "borodin-string-quartet-no-2",
                0,
                "Chamber · D major",
                "String Quartet No. 2",
                "complete string quartet"
        ]
],
    sections: [
        {
                "title": "Chamber and stage works",
                "rows": [
                        [
                                "borodin-string-quartet-no-2",
                                "String Quartet No. 2 in D major (complete)",
                                "four movements · string quartet"
                        ],
                        [
                                "borodin-polovtsian-dances",
                                "Prince Igor: Polovtsian Dances",
                                "Act II · piano arrangement"
                        ]
                ]
        }
],
};
