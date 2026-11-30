// See ../catalog.js for the format.
module.exports = {
    name: "John Philip Sousa",
    years: "1854–1932",
    about: "John Philip Sousa (1854–1932), “The March King,” led the United States Marine Band and later toured the world with his own Sousa Band, shaping the modern concert band tradition. He wrote 136 crisp, buoyant marches — led by The Stars and Stripes Forever, El Capitan and Hands Across the Sea — all originally published in idiomatic piano editions.",
    wikipedia: "https://en.wikipedia.org/wiki/John_Philip_Sousa",
    sources: require('./sources/sousa.json'),
    featured: [
        [
                "sousa-stars-and-stripes-forever",
                0,
                "March · E-flat major",
                "The Stars and Stripes Forever",
                "1896 · piano edition"
        ],
        [
                "sousa-el-capitan",
                0,
                "March · B-flat major",
                "El Capitan",
                "1896 · piano edition"
        ],
        [
                "sousa-hands-across-the-sea",
                0,
                "March · F major",
                "Hands Across the Sea",
                "1899 · piano edition"
        ]
],
    sections: [
        {
                "title": "Marches (piano editions)",
                "rows": [
                        [
                                "sousa-stars-and-stripes-forever",
                                "The Stars and Stripes Forever",
                                "E-flat major · 1896"
                        ],
                        [
                                "sousa-el-capitan",
                                "El Capitan",
                                "B-flat major · 1896"
                        ],
                        [
                                "sousa-hands-across-the-sea",
                                "Hands Across the Sea",
                                "F major · 1899"
                        ]
                ]
        }
],
};
