// See ../catalog.js for the format.
module.exports = {
    name: "Chiquinha Gonzaga",
    years: "1847–1935",
    era: "Jazz, Ragtime & Blues",
    about: "Francisca “Chiquinha” Gonzaga (1847–1935) was a Brazilian composer, pianist and conductor who pioneered the choro and Brazilian popular piano music. Breaking with nineteenth-century conventions, she became Brazil’s first woman conductor, composed over 70 stage works and hundreds of polkas, maxixes and tangos, and helped found the Brazilian Society of Authors to protect composers’ rights. Atraente (1877) launched her career, and Gaúcho (Corta-jaca) became one of the defining melodies of Rio de Janeiro’s turn-of-the-century dance halls.",
    wikipedia: "https://en.wikipedia.org/wiki/Chiquinha_Gonzaga",
    sources: require('./sources/gonzaga.json'),
    featured: [
        [
            "gonzaga-atraente",
            0,
            "Polca · C major",
            "Atraente",
            "1877"
        ],
        [
            "gonzaga-gaucho",
            0,
            "Maxixe (Corta-jaca)",
            "Gaúcho",
            "1895"
        ],
        [
            "gonzaga-a-mulatinha",
            0,
            "Modinha · Melody & Piano",
            "A Mulatinha",
            "Rio de Janeiro"
        ]
    ],
    sections: [
        {
            "title": "Piano dances and songs",
            "rows": [
                [
                    "gonzaga-atraente",
                    "Atraente",
                    "Polca · 1877"
                ],
                [
                    "gonzaga-gaucho",
                    "Gaúcho (Corta-jaca)",
                    "Maxixe · 1895"
                ],
                [
                    "gonzaga-a-mulatinha",
                    "A Mulatinha",
                    "melody and piano"
                ],
                [
                    "gonzaga-fado-das-tricanas",
                    "Fado das Tricanas de Coimbra",
                    "melody and piano"
                ]
            ]
        }
    ],
};
