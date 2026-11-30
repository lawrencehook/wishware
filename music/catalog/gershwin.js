// See ../catalog.js for the format.
module.exports = {
    name: "George Gershwin",
    years: "1898–1937",
    era: "Jazz, Ragtime & Blues",
    about: "George Gershwin (1898–1937) was an American composer and pianist who fused Tin Pan Alley songwriting, jazz syncopation and classical concert forms into an unmistakably American voice. His 1924 Rhapsody in Blue — premiered in New York with Gershwin himself at the piano — became one of the defining concert works of the twentieth century, followed by An American in Paris, the Concerto in F and Porgy and Bess.",
    wikipedia: "https://en.wikipedia.org/wiki/George_Gershwin",
    sources: require('./sources/gershwin.json'),
    featured: [
        [
                "gershwin-rhapsody-in-blue",
                0,
                "Concert Rhapsody · B-flat major",
                "Rhapsody in Blue",
                "1924 · complete solo piano score"
        ]
],
    sections: [
        {
                "title": "Concert works",
                "rows": [
                        [
                                "gershwin-rhapsody-in-blue",
                                "Rhapsody in Blue",
                                "1924 · complete solo piano version"
                        ]
                ]
        }
],
};
