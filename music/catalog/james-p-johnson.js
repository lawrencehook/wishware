// See ../catalog.js for the format.
module.exports = {
    name: "James P. Johnson",
    years: "1894–1955",
    era: "Jazz, Ragtime & Blues",
    about: "James Price Johnson (1894–1955) was the “Father of Stride Piano,” transforming ragtime’s crisp march pulse into the swinging, orchestral Harlem stride style that shaped Fats Waller, Duke Ellington, Count Basie and Thelonious Monk. His 1921 showpiece Carolina Shout became the ultimate rent-party test piece — teenage Ellington famously learned it note for note by slowing down Johnson’s player-piano roll.",
    wikipedia: "https://en.wikipedia.org/wiki/James_P._Johnson",
    sources: require('./sources/james-p-johnson.json'),
    featured: [
        [
            "johnson-carolina-shout",
            0,
            "Harlem Stride · G major",
            "Carolina Shout",
            "1921"
        ],
        [
            "johnson-snowy-morning-blues",
            0,
            "Harlem Stride · E-flat major",
            "Snowy Morning Blues",
            "1927"
        ]
    ],
    sections: [
        {
            "title": "Harlem stride piano",
            "rows": [
                [
                    "johnson-carolina-shout",
                    "Carolina Shout",
                    "G major · 1921"
                ],
                [
                    "johnson-snowy-morning-blues",
                    "Snowy Morning Blues",
                    "E-flat major · 1927"
                ]
            ]
        }
    ],
};
