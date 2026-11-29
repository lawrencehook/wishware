// See ../catalog.js for the format.
module.exports = {
    name: 'Isaac Albéniz',
    years: '1860–1909',
    about:
        'Isaac Albéniz (1860–1909) was a Spanish pianist and composer whose keyboard works brought Andalusian guitar idioms, flamenco rhythms and Iberian color into the international concert repertoire. ' +
        'A child prodigy who later studied with Felip Pedrell and absorbed French harmonic refinement in Paris alongside Debussy and Dukas, he crowned his career with Iberia (1905–1909) after winning lasting fame with the Suite española and Rumores de la caleta.',
    wikipedia: 'https://en.wikipedia.org/wiki/Isaac_Alb%C3%A9niz',
    sources: require('./sources/albeniz.json'),
    featured: [
        ['albeniz-suite-espanola-no-1-op-47', 0, 'Suite española, Op. 47 · G minor', 'Asturias (Leyenda)', 'Op. 47 No. 5'],
        ['albeniz-rumores-de-la-caleta-op-71-no-6', 0, 'Recuerdos de viaje, Op. 71 · D minor', 'Rumores de la caleta', 'Op. 71 No. 6'],
        ['albeniz-suite-espanola-selections', 0, 'Suite española, Op. 47 · F major', 'Granada (Serenata)', 'Op. 47 No. 1'],
        ['albeniz-suite-espanola-selections', 2, 'Suite española, Op. 47 · G major', 'Sevilla (Sevillanas)', 'Op. 47 No. 3'],
    ],
    sections: [
        {
            title: 'Suite española No. 1, Op. 47',
            count: '6 of 8',
            from: 'albeniz-suite-espanola-selections',
            rows: [
                ['Granada (Serenata)', 'No. 1 · F major', 1],
                ['Cataluña (Curranda)', 'No. 2 · G minor', 2],
                ['Sevilla (Sevillanas)', 'No. 3 · G major', 3],
                ['Cádiz (Canción)', 'No. 4 · D-flat major', 4],
                [['albeniz-suite-espanola-no-1-op-47', 0], 'Asturias (Leyenda)', 'No. 5 · G minor', 5],
                ['Aragón (Fantasía)', 'No. 6 · F major', 6],
            ],
        },
        {
            title: 'Recuerdos de viaje, Op. 71',
            count: '1 of 7',
            rows: [
                ['albeniz-rumores-de-la-caleta-op-71-no-6', 'Rumores de la caleta', 'Op. 71 No. 6 · Malagueña'],
            ],
        },
    ],
};
