// See ../catalog.js for the format.
module.exports = {
    name: "Giuseppe Verdi",
    years: "1813–1901",
    about: "Giuseppe Verdi (1813–1901) was the towering master of nineteenth-century Italian opera, composing enduring stage dramas from Rigoletto, Il trovatore and La traviata to Aida, Otello and Falstaff. Celebrated for unforgettable vocal melodies, taut theatrical pacing and vivid human psychology, his arias and choruses became household tunes across Europe during his own lifetime.",
    wikipedia: "https://en.wikipedia.org/wiki/Giuseppe_Verdi",
    sources: require('./sources/verdi.json'),
    featured: [
        [
                "verdi-la-donna-e-mobile",
                0,
                "Rigoletto · B major",
                "La donna è mobile",
                "Act III · piano arrangement"
        ],
        [
                "verdi-brindisi",
                0,
                "La traviata · B-flat major",
                "Brindisi (“Libiamo”)",
                "Act I · piano arrangement"
        ]
],
    sections: [
        {
                "title": "Opera highlights arranged for piano",
                "rows": [
                        [
                                "verdi-la-donna-e-mobile",
                                "Rigoletto: La donna è mobile",
                                "Act III · Duke of Mantua’s canzone"
                        ],
                        [
                                "verdi-brindisi",
                                "La traviata: Brindisi (“Libiamo ne’ lieti calici”)",
                                "Act I · drinking song"
                        ]
                ]
        }
],
};
