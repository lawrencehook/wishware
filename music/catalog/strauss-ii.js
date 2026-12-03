// See ../catalog.js for the format.
module.exports = {
    name: "Johann Strauss II",
    years: "1825–1899",
    about: "Johann Strauss II (1825–1899), crowned Europe’s “Waltz King,” elevated Viennese dance music to symphonic polish and earned the outspoken admiration of Brahms, Wagner and Verdi. He composed over 500 waltzes, polkas and quadrilles alongside operettas like Die Fledermaus — none more famous than The Blue Danube, Vienna’s unofficial anthem.",
    wikipedia: "https://en.wikipedia.org/wiki/Johann_Strauss_II",
    sources: require('./sources/strauss-ii.json'),
    featured: [
        [
            "strauss-blue-danube",
            0,
            "Waltz · D major",
            "The Blue Danube",
            "Op. 314 · complete piano score"
        ],
        [
            "strauss-tritsch-tratsch-polka",
            0,
            "Polka · A major",
            "Tritsch-Tratsch-Polka",
            "Op. 214 · piano score"
        ],
        [
            "strauss-thunder-and-lightning",
            0,
            "Polka schnell · G major",
            "Thunder and Lightning Polka",
            "Op. 324 · Unter Donner und Blitz"
        ]
    ],
    sections: [
        {
            "title": "Waltzes and polkas",
            "rows": [
                [
                    "strauss-blue-danube",
                    "The Blue Danube (An der schönen blauen Donau)",
                    "Op. 314 · complete waltz cycle"
                ],
                [
                    "strauss-annen-polka",
                    "Annen-Polka",
                    "Op. 117 · D major"
                ],
                [
                    "strauss-tritsch-tratsch-polka",
                    "Tritsch-Tratsch-Polka",
                    "Op. 214 · Polka schnell"
                ],
                [
                    "strauss-thunder-and-lightning",
                    "Thunder and Lightning Polka (Unter Donner und Blitz)",
                    "Op. 324 · Polka schnell"
                ]
            ]
        }
    ],
};
