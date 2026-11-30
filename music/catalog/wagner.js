// See ../catalog.js for the format.
module.exports = {
    name: "Richard Wagner",
    years: "1813–1883",
    about: "Richard Wagner (1813–1883) was a German composer and theatre director who transformed Western opera into continuous music drama built from recurring leitmotifs. Works such as Lohengrin, Tristan und Isolde, Die Meistersinger and the four-opera Ring cycle stretched chromatic harmony to the threshold of modernism. Franz Liszt and others arranged his most famous orchestral and vocal scenes — above all the incandescent Liebestod — for solo piano.",
    wikipedia: "https://en.wikipedia.org/wiki/Richard_Wagner",
    sources: require('./sources/wagner.json'),
    featured: [
        [
                "wagner-liebestod",
                0,
                "Tristan und Isolde · A-flat major",
                "Liebestod",
                "WWV 90 · piano transcription"
        ],
        [
                "wagner-bridal-chorus",
                0,
                "Lohengrin · B-flat major",
                "Bridal Chorus",
                "WWV 75 · piano arrangement"
        ]
],
    sections: [
        {
                "title": "Opera scenes arranged for piano",
                "rows": [
                        [
                                "wagner-liebestod",
                                "Tristan und Isolde: Liebestod",
                                "WWV 90 · closing transfiguration"
                        ],
                        [
                                "wagner-bridal-chorus",
                                "Lohengrin: Bridal Chorus",
                                "WWV 75 · Act III wedding procession"
                        ]
                ]
        }
],
};
