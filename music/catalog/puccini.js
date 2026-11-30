// See ../catalog.js for the format.
module.exports = {
    name: "Giacomo Puccini",
    years: "1858–1924",
    about: "Giacomo Puccini (1858–1924) was the last great master of Italian opera, heir to Verdi and creator of La bohème, Tosca, Madama Butterfly, Gianni Schicchi and Turandot. His soaring, bittersweet vocal lines and luminous orchestral colors produced some of the most beloved melodies ever written for the stage, including O mio babbino caro and Nessun dorma.",
    wikipedia: "https://en.wikipedia.org/wiki/Giacomo_Puccini",
    sources: require('./sources/puccini.json'),
    featured: [
        [
                "puccini-nessun-dorma",
                0,
                "Turandot · G major",
                "Nessun dorma",
                "cello and piano"
        ],
        [
                "puccini-o-mio-babbino-caro",
                0,
                "Gianni Schicchi · A-flat major",
                "O mio babbino caro",
                "piano arrangement"
        ]
],
    sections: [
        {
                "title": "Opera arias (chamber and piano)",
                "rows": [
                        [
                                "puccini-nessun-dorma",
                                "Turandot: Nessun dorma",
                                "Act III · cello and piano"
                        ],
                        [
                                "puccini-o-mio-babbino-caro",
                                "Gianni Schicchi: O mio babbino caro",
                                "Lauretta’s aria · piano arrangement"
                        ]
                ]
        }
],
};
