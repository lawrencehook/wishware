// See ../catalog.js for the format.
module.exports = {
    name: "James Scott",
    years: "1885–1938",
    era: "Jazz, Ragtime & Blues",
    about: "James Scott (1885–1938) was an American ragtime composer and pianist who, together with Scott Joplin and Joseph Lamb, formed the “Big Three” of classic Missouri ragtime. Published by John Stark after Joplin championed his work, Scott’s rags — inaugurated by the buoyant 1906 Frog Legs Rag — are prized for their bright high-register sparkle, athletic left-hand octaves and exuberant syncopation.",
    wikipedia: "https://en.wikipedia.org/wiki/James_Scott_(composer)",
    sources: require('./sources/james-scott.json'),
    featured: [
        [
            "scott-frog-legs-rag",
            0,
            "Classic Ragtime · D-flat major",
            "Frog Legs Rag",
            "1906"
        ],
        [
            "scott-grace-and-beauty",
            0,
            "Classic Ragtime · B-flat major",
            "Grace and Beauty",
            "1909"
        ],
        [
            "scott-ragtime-oriole",
            0,
            "Classic Ragtime · E-flat major",
            "Ragtime Oriole",
            "1911"
        ]
    ],
    sections: [
        {
            "title": "Piano rags",
            "rows": [
                [
                    "scott-frog-legs-rag",
                    "Frog Legs Rag",
                    "D-flat major · 1906"
                ],
                [
                    "scott-grace-and-beauty",
                    "Grace and Beauty",
                    "A Classy Rag · 1909"
                ],
                [
                    "scott-sunburst-rag",
                    "Sunburst Rag",
                    "1909"
                ],
                [
                    "scott-hilarity-rag",
                    "Hilarity Rag",
                    "1910"
                ],
                [
                    "scott-ragtime-oriole",
                    "Ragtime Oriole",
                    "1911"
                ],
                [
                    "scott-climax-rag",
                    "Climax Rag",
                    "1914"
                ],
                [
                    "scott-kansas-city-rag",
                    "Kansas City Rag",
                    "1920"
                ]
            ]
        }
    ],
};
