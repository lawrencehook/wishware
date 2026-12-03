// See ../catalog.js for the format.
module.exports = {
    name: "Edward MacDowell",
    years: "1860–1908",
    about: "Edward MacDowell (1860–1908) was one of the first American composers to gain wide European recognition. Trained in Paris and Frankfurt — where Liszt championed his early works — he returned to the United States to teach, perform and become the first professor of music at Columbia University. His ten Woodland Sketches, Op. 51, opened by the miniature To a Wild Rose, bring Grieg-like lyricism to New England landscapes.",
    wikipedia: "https://en.wikipedia.org/wiki/Edward_MacDowell",
    sources: require('./sources/macdowell.json'),
    featured: [
        [
            "macdowell-10-woodland-sketches-op-51",
            0,
            "Woodland Sketches · A major",
            "To a Wild Rose",
            "Op. 51 No. 1"
        ],
        [
            "macdowell-12-etudes-op-39",
            0,
            "Twelve Etudes · Op. 39",
            "Hunting Song",
            "Op. 39 No. 1"
        ],
        [
            "macdowell-12-etudes-op-39",
            1,
            "Twelve Etudes · Op. 39",
            "Alla Tarantella",
            "Op. 39 No. 2"
        ]
    ],
    sections: [
        {
            "title": "Woodland Sketches, Op. 51",
            "count": "1 of 10",
            "rows": [
                [
                    "macdowell-10-woodland-sketches-op-51",
                    "To a Wild Rose",
                    "Op. 51 No. 1 · A major"
                ]
            ]
        },
        {
            "title": "Twelve Etudes, Op. 39",
            "count": "6 of 12",
            "from": "macdowell-12-etudes-op-39",
            "rows": [
                ["Hunting Song", "Op. 39 No. 1 · F major", 0],
                ["Alla Tarantella", "Op. 39 No. 2 · E minor", 1],
                ["Romanze", "Op. 39 No. 3 · E-flat major", 2],
                ["Arabesque", "Op. 39 No. 4 · A minor", 3],
                ["In the Forest", "Op. 39 No. 5 · E major", 4],
                ["Dance of the Gnomes", "Op. 39 No. 6 · F-sharp minor", 5]
            ]
        }
    ],
};
