// See ../catalog.js for the format.
module.exports = {
    name: "Jacques Offenbach",
    years: "1819–1880",
    about: "Jacques Offenbach (1819–1880) was a German-born French composer and cellist who defined the Parisian operetta of the Second Empire. His satirical Orpheus in the Underworld gave the world the irrepressible “Can-Can” (Infernal Galop), while his swan song — the fantastical grand opera The Tales of Hoffmann — left behind the nocturnal Venetian Barcarolle.",
    wikipedia: "https://en.wikipedia.org/wiki/Jacques_Offenbach",
    sources: require('./sources/offenbach.json'),
    featured: [
        [
                "offenbach-can-can",
                0,
                "Orpheus in the Underworld · D major",
                "Infernal Galop (Can-Can)",
                "Act II · piano arrangement"
        ],
        [
                "offenbach-barcarolle",
                0,
                "The Tales of Hoffmann · D major",
                "Barcarolle",
                "Act III · piano arrangement"
        ]
],
    sections: [
        {
                "title": "Stage works arranged for piano",
                "rows": [
                        [
                                "offenbach-can-can",
                                "Orpheus in the Underworld: Infernal Galop (Can-Can)",
                                "Act II finale"
                        ],
                        [
                                "offenbach-barcarolle",
                                "The Tales of Hoffmann: Barcarolle",
                                "“Belle nuit, ô nuit d’amour”"
                        ]
                ]
        }
],
};
