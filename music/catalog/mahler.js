// See ../catalog.js for the format.
module.exports = {
    name: "Gustav Mahler",
    years: "1860–1911",
    about: "Gustav Mahler (1860–1911) was an Austro-Bohemian late-Romantic composer and one of the foremost conductors of his era, leading the Vienna Court Opera and the New York Philharmonic. His nine completed symphonies and orchestral song cycles bridge nineteenth-century Romanticism and twentieth-century modernism; the intimate Adagietto of Symphony No. 5, scored for strings and harp, was a musical love letter to his wife Alma.",
    wikipedia: "https://en.wikipedia.org/wiki/Gustav_Mahler",
    sources: require('./sources/mahler.json'),
    featured: [
        [
                "mahler-symphony-5-adagietto",
                0,
                "Symphony No. 5 · F major",
                "IV. Adagietto",
                "piano transcription"
        ]
],
    sections: [
        {
                "title": "Symphonic works arranged for piano",
                "rows": [
                        [
                                "mahler-symphony-5-adagietto",
                                "Symphony No. 5: IV. Adagietto",
                                "F major · Sehr langsam"
                        ]
                ]
        }
],
};
