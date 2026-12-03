// See ../catalog.js for the format.
module.exports = {
    name: "Jelly Roll Morton",
    years: "1890–1941",
    era: "Jazz, Ragtime & Blues",
    about: "Ferdinand Joseph LaMothe — known as Jelly Roll Morton (1890–1941) — was a New Orleans pianist, bandleader and jazz’s first great composer and arranger. Bridging ragtime, blues, French quadrilles and what he called the “Spanish tinge,” his published piano stomps and Red Hot Peppers recordings laid the architectural blueprint for both small-group jazz and the swing era.",
    wikipedia: "https://en.wikipedia.org/wiki/Jelly_Roll_Morton",
    sources: require('./sources/morton.json'),
    featured: [
        [
            "morton-king-porter-stomp",
            0,
            "Early Jazz Stomp · A-flat major",
            "King Porter Stomp",
            "1924"
        ],
        [
            "morton-black-bottom-stomp",
            0,
            "New Orleans Jazz · B-flat major",
            "Black Bottom Stomp",
            "1926"
        ],
        [
            "morton-jelly-roll-blues",
            0,
            "First Published Jazz · B-flat major",
            "Original Jelly Roll Blues",
            "1915"
        ]
    ],
    sections: [
        {
            "title": "Piano stomps and blues",
            "rows": [
                [
                    "morton-jelly-roll-blues",
                    "Original Jelly Roll Blues",
                    "B-flat major · 1915"
                ],
                [
                    "morton-grandpas-spells",
                    "Grandpa’s Spells",
                    "F major · 1923"
                ],
                [
                    "morton-king-porter-stomp",
                    "King Porter Stomp",
                    "A-flat major · pub. 1924"
                ],
                [
                    "morton-black-bottom-stomp",
                    "Black Bottom Stomp",
                    "B-flat major · 1926"
                ]
            ]
        }
    ],
};
