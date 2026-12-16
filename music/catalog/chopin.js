// See ../catalog.js for the format.
const mutopia = (path, typesetter, licence) => [
    'Mutopia · ' + typesetter,
    licence,
    'https://github.com/MutopiaProject/MutopiaProject/tree/master/ftp/ChopinFF/' + path,
    'https://www.mutopiaproject.org/ftp/ChopinFF/' + path + '/' + path.split('/').pop() + '-a4.pdf',
];
const asap = (path) => [
    'ASAP dataset · Foscarin et al.',
    'CC BY-NC-SA 4.0',
    'https://github.com/fosfrancesco/asap-dataset/tree/master/Chopin/' + path,
];
const preludeTypesetter = (number) =>
    number === 1 ? ['Donald Axel', 'CC BY-SA 4.0']
    : number === 2 ? ['Donald Axel', 'CC BY-SA 3.0']
    : [4, 6, 7, 15, 20].includes(number) ? ['Magnus Lewis-Smith', 'Public Domain']
    : ['Knute Snortum', 'CC BY-SA 4.0'];

module.exports = {
    name: 'Frédéric Chopin',
    years: '1810–1849',
    about:
        'Frédéric Chopin (1810–1849) was a Polish composer and pianist of the Romantic era who wrote almost entirely for solo piano. ' +
        'Born near Warsaw, he left Poland in 1830 and settled in Paris, where he made his living by teaching, publishing and playing in salons more than in concert halls. ' +
        'His works include nocturnes, études, preludes and ballades, and the mazurkas and polonaises that draw on Polish dance. ' +
        'He died in Paris at 39, most likely of tuberculosis.',
    wikipedia: 'https://en.wikipedia.org/wiki/Fr%C3%A9d%C3%A9ric_Chopin',
    sources: {
        'chopin-polonaise-fantaisie-op-61': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: ["Y-P9ZXXKipg", "Maurizio Pollini"],
        },
        'chopin-scherzo-no-4-op-54': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: ["Pfpin8xygtU", "Maurizio Pollini"],
        },
        'chopin-piano-sonata-no-3-op-58': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: [
                ["ikL1bR01o5c", "Vladimir Ashkenazy"],
                ["gDufrs-p040", "Maurizio Pollini"],
                ["HZ8D1m-ubHA", "Maurizio Pollini"],
                ["CUcOuKvfO_k", "Maurizio Pollini"],
            ],
        },
        'chopin-fantasie-in-f-minor-op-49': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: ["etjdOBLbT3c", "Krystian Zimerman"],
        },
        'chopin-etudes-op-10-more': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: [
                ["7PqeFFLNZZc", "Guillaume Masson"],
                ["9MOA-0XvYfw", "Maurizio Pollini"],
                ["Ry7hbUQkqPg", "Seong"],
            ],
        },
        'chopin-etudes-op-25-more': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: [
                ["JAOePD0mEXs", "Szymon Nehring"],
                ["Kq-zzAczGRE", "Eric Lu"],
                ["zBNkMgpIFKU", "Maurizio Pollini"],
                ["lccVbc05AYA", "Daniel Barenboim"],
            ],
        },
        'chopin-nocturnes-selected': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: [
                ["SFMgSwcgaRE", "Eric Lu"],
                ["QeH1Dkxsahg", "Maurizio Pollini"],
                ["_Vl1IK4ew8w", "Maurizio Pollini"],
            ],
        },
        'chopin-waltzes-selected': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: [
                ["-3AXXAkaxJg", "Vladimir Ashkenazy"],
                ["9GjaiJ6JsWs", "Maurizio Pollini"],
                ["p0viVwgoCFY", "Maurizio Pollini"],
                ["VxwQDnKUcco", "Vladimir Ashkenazy"],
            ],
        },
        'chopin-mazurkas-selected': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: [
                ["-xhpWXe6dw0", "Garrick Ohlsson"],
                ["sbWaAmAqzrc", "Garrick Ohlsson"],
                ["5cpf2kOoTQA", "Maurizio Pollini"],
                ["eeyPd334sh0", "Maurizio Pollini"],
                ["LrhoJzrV7Kc", "Maurizio Pollini"],
                ["_TSin9Kelfk", "Fazioli Pianoforti"],
            ],
        },
        'chopin-military-polonaise-op-40-no-1': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: ["CrTlpMiiHfE", "Pawe\u0142 Wakarecy"],
        },
        'chopin-andante-spianato-op-22': {
            score: ['Chopin First Editions · Fryderyk Chopin Institute · CC BY 4.0', '', 'https://github.com/pl-wnifc/humdrum-chopin-first-editions'],
            recording: ["t3FVhlbX958", "Martha Argerich"],
        },
        'chopin-nocturne-in-c-sharp-minor-op-posth': {
            score: ['janiyaaaaa · via PDMX and Vivace Music · CC0', '', 'https://vivace-music.org/sheets/nocturne-no-20-in-c-sharp-minor-b-49-chopin-piano.html', 'https://vivace-music.org/pdfs/nocturne-no-20-in-c-sharp-minor-b-49-chopin-piano.pdf'],
            recording: ["SreMxXuXjA4", "Claudio Arrau"],
        },
        'chopin-four-ballades': {
            score: asap('Ballades'),
            recording: [0, 560, 1007, 1430].map((start) => ['cV_xvsH_EDk', 'Krystian Zimerman', 'the four Ballades', start]),
        },
        'chopin-scherzos-nos-13': {
            score: asap('Scherzos'),
            recording: [0, 545, 1130].map((start) => ['ET6JYiM8bh8', 'Arthur Rubinstein', 'the four Scherzos', start]),
        },
        'chopin-piano-sonata-no-2-op-35': {
            score: asap('Sonata_2'),
            recording: ['zc9n2SOdksE', 'Seong-Jin Cho', 'the complete sonata'],
        },
        'chopin-three-nocturnes-op-9': {
            score: [
                mutopia('O9/nocturne_in_b-flat_minor', 'Benjamin D. Esham', 'CC BY-SA 2.5'),
                mutopia('O9/chopin_nocturne_op9_n2', 'Renato Biolcati Rinaldi', 'CC BY-SA 3.0'),
                mutopia('O9/chopin_nocturne_op9_n3', 'Glen Larsen', 'CC BY-SA 4.0'),
            ],
            recording: [
                ['EKlonPJnypI', 'Claudio Arrau'],
                ['-PaYq5Pt228', 'Vadim Chaimovich'],
                ['t4zcHuq6WH8', 'Claudio Arrau'],
            ],
        },
        'chopin-etudes-op-10-selections': {
            score: asap('Etudes_op_10'),
            // Étude number and where it starts in Lortie's recording of the set.
            recording: [[1, 7], [2, 131], [3, 222], [4, 506], [5, 639], [7, 1010], [8, 1104], [10, 1396], [12]].map(([number, start]) =>
                number === 12
                    ? ['7VWHBHeNrg4', 'Evgeny Kissin']
                    : ['81ldf-l3-Bg', 'Louis Lortie', 'the twelve Études, Op. 10', start],
            ),
        },
        'chopin-etudes-op-25-selections': {
            score: asap('Etudes_op_25'),
            recording: [[1], [2, 157], [4, 367], [5, 466], [8, 1155], [10, 1289], [11, 1598], [12, 1829]].map(([number, start]) =>
                number === 1
                    ? ['lccVbc05AYA', 'Daniel Barenboim']
                    : ['mUxUBf90PRU', 'Louis Lortie', 'the twelve Études, Op. 25', start],
            ),
        },
        'chopin-24-preludes-op-28': {
            score: Array.from({ length: 24 }, (_, i) =>
                mutopia('O28/Chop-28-' + (i + 1), ...preludeTypesetter(i + 1)),
            ),
            recording: [
                0, 47, 183, 246, 380, 417, 527, 572, 686, 788, 819, 858, 927, 1157, 1194, 1528, 1620, 1827, 1886, 1970, 2077, 2187, 2228, 2284,
            ].map((start) => ['QWFR9joxbpc', 'Seong-Jin Cho', 'the 24 Preludes', start]),
        },
        'chopin-mazurkas': {
            score: ['DCML Chopin mazurkas', 'CC BY-NC-SA 4.0', 'https://github.com/DCMLab/chopin_mazurkas'],
            recording: ['xW-Vb615l7Q', 'Eric Lu'],
        },
        'chopin-heroic-polonaise-op-53': {
            score: asap('Polonaises/53'),
            recording: ['j5ScGtmvSgY', 'Arthur Rubinstein'],
        },
        'chopin-berceuse-op-57': {
            score: asap('Berceuse_op_57'),
            recording: ['FZtBwlxL0Aw', 'Valentina Lisitsa'],
        },
        'chopin-barcarolle-op-60': {
            score: asap('Barcarolle'),
            recording: ['2cv7diE0ZMc', 'Krystian Zimerman'],
        },
        'chopin-minute-waltz-op-64-no-1': {
            score: mutopia('O64/chopin_valse_op64_no1', 'Magnus Lewis-Smith', 'Public Domain'),
            recording: ['OoX6ZTUd3Vo', 'Arthur Rubinstein'],
        },
        'chopin-fantaisie-impromptu-op-66': {
            score: mutopia('O66/chopin_fantaisie-impromptu', 'Guy D. Lederfein', 'Public Domain'),
            recording: ['75x6DncZDgI', 'Arthur Rubinstein'],
        },
    },
    featured: [
        ['chopin-three-nocturnes-op-9', 1, 'Nocturnes, Op. 9 · E-flat major', 'Nocturne in E-flat major', 'Op. 9 No. 2'],
        ['chopin-fantaisie-impromptu-op-66', 0, 'Impromptu · C-sharp minor', 'Fantaisie-Impromptu', 'Op. 66'],
        ['chopin-minute-waltz-op-64-no-1', 0, 'Waltz · D-flat major', '“Minute” Waltz', 'Op. 64 No. 1'],
        ['chopin-etudes-op-10-selections', 8, 'Études, Op. 10 · C minor', '“Revolutionary” Étude', 'Op. 10 No. 12'],
        ['chopin-24-preludes-op-28', 14, '24 Preludes, Op. 28 · D-flat major', '“Raindrop” Prelude', 'Op. 28 No. 15'],
        ['chopin-four-ballades', 0, 'Ballades · G minor', 'Ballade No. 1', 'Op. 23'],
    ],
    sections: [
        {
            title: 'Ballades',
            piece: 'Ballade',
            from: 'chopin-four-ballades',
            rows: [['G minor', 'Op. 23'], ['F major', 'Op. 38'], ['A-flat major', 'Op. 47'], ['F minor', 'Op. 52']],
        },
        {
            title: 'Scherzos',
            piece: 'Scherzo',
            count: '4 works',
            from: 'chopin-scherzos-nos-13',
            rows: [
                ['B minor', 'Op. 20'],
                ['B-flat minor', 'Op. 31'],
                ['C-sharp minor', 'Op. 39'],
                [['chopin-scherzo-no-4-op-54', 0], 'E major', 'Op. 54', 4],
            ],
        },
        {
            title: 'Piano Sonata No. 2 in B-flat minor, Op. 35',
            count: '4 movements',
            from: 'chopin-piano-sonata-no-2-op-35',
            rows: [
                ['Grave – Doppio movimento', 'First movement'],
                ['Scherzo', 'Second movement'],
                ['Marche funèbre', 'Third movement · Lento'],
                ['Finale', 'Fourth movement · Presto'],
            ],
        },
        {
            title: 'Piano Sonata No. 3 in B minor, Op. 58',
            count: '4 movements',
            from: 'chopin-piano-sonata-no-3-op-58',
            rows: [
                ['Allegro maestoso', 'First movement'],
                ['Scherzo: Molto vivace', 'Second movement'],
                ['Largo', 'Third movement'],
                ['Finale: Presto non tanto', 'Fourth movement'],
            ],
        },
        {
            title: 'Nocturnes',
            piece: 'Nocturne',
            count: '7 works',
            from: 'chopin-three-nocturnes-op-9',
            rows: [
                ['B-flat minor', 'Op. 9 No. 1', 1],
                ['E-flat major', 'Op. 9 No. 2', 2],
                ['B major', 'Op. 9 No. 3', 3],
                [['chopin-nocturnes-selected', 0], 'D-flat major', 'Op. 27 No. 2', 4],
                [['chopin-nocturnes-selected', 1], 'C minor', 'Op. 48 No. 1', 5],
                [['chopin-nocturnes-selected', 2], 'F minor', 'Op. 55 No. 1', 6],
                [['chopin-nocturne-in-c-sharp-minor-op-posth', 0], 'C-sharp minor', 'Op. posth. · Lento con gran espressione', 7],
            ],
        },
        {
            title: 'Études, Op. 10',
            piece: 'Étude',
            count: '12 works',
            from: 'chopin-etudes-op-10-selections',
            rows: [
                ['C major', 'Op. 10 No. 1', 1],
                ['A minor', 'Op. 10 No. 2', 2],
                ['E major', 'Op. 10 No. 3 · “Tristesse”', 3],
                ['C-sharp minor', 'Op. 10 No. 4', 4],
                ['G-flat major', 'Op. 10 No. 5 · “Black Key”', 5],
                [['chopin-etudes-op-10-more', 0], 'E-flat minor', 'Op. 10 No. 6', 6],
                ['C major', 'Op. 10 No. 7', 7],
                ['F major', 'Op. 10 No. 8', 8],
                [['chopin-etudes-op-10-more', 1], 'F minor', 'Op. 10 No. 9', 9],
                ['A-flat major', 'Op. 10 No. 10', 10],
                [['chopin-etudes-op-10-more', 2], 'E-flat major', 'Op. 10 No. 11 · “Arpeggio”', 11],
                ['C minor', 'Op. 10 No. 12 · “Revolutionary”', 12],
            ],
        },
        {
            title: 'Études, Op. 25',
            piece: 'Étude',
            count: '12 works',
            from: 'chopin-etudes-op-25-selections',
            rows: [
                ['A-flat major', 'Op. 25 No. 1 · “Aeolian Harp”', 1],
                ['F minor', 'Op. 25 No. 2', 2],
                [['chopin-etudes-op-25-more', 0], 'F major', 'Op. 25 No. 3', 3],
                ['A minor', 'Op. 25 No. 4', 4],
                ['E minor', 'Op. 25 No. 5 · “Wrong Note”', 5],
                [['chopin-etudes-op-25-more', 1], 'G-sharp minor', 'Op. 25 No. 6 · “Thirds”', 6],
                [['chopin-etudes-op-25-more', 2], 'C-sharp minor', 'Op. 25 No. 7 · “Cello”', 7],
                ['D-flat major', 'Op. 25 No. 8', 8],
                [['chopin-etudes-op-25-more', 3], 'G-flat major', 'Op. 25 No. 9 · “Butterfly”', 9],
                ['B minor', 'Op. 25 No. 10 · “Octave”', 10],
                ['A minor', 'Op. 25 No. 11 · “Winter Wind”', 11],
                ['C minor', 'Op. 25 No. 12 · “Ocean”', 12],
            ],
        },
        {
            title: '24 Preludes, Op. 28',
            piece: 'Prelude',
            from: 'chopin-24-preludes-op-28',
            rows: [
                'C major', 'A minor', 'G major', 'E minor', 'D major', 'B minor', 'A major', 'F-sharp minor',
                'E major', 'C-sharp minor', 'B major', 'G-sharp minor', 'F-sharp major', 'E-flat minor',
                'D-flat major', 'B-flat minor', 'A-flat major', 'F minor', 'E-flat major', 'C minor',
                'B-flat major', 'G minor', 'F major', 'D minor',
            ].map((key, i) => [key, 'Op. 28 No. ' + (i + 1) + (i === 14 ? ' · “Raindrop”' : '')]),
        },
        {
            title: 'Waltzes',
            piece: 'Waltz',
            count: '5 works',
            from: 'chopin-waltzes-selected',
            rows: [
                ['E-flat major', 'Op. 18 · “Grande Valse brillante”', 1],
                ['A-flat major', 'Op. 34 No. 1', 2],
                [['chopin-minute-waltz-op-64-no-1', 0], 'D-flat major', 'Op. 64 No. 1 · “Minute” Waltz', 3],
                ['C-sharp minor', 'Op. 64 No. 2', 4],
                ['A-flat major', 'Op. 69 No. 1 · “L’Adieu”', 5],
            ],
        },
        {
            title: 'Mazurkas',
            piece: 'Mazurka',
            count: '7 works',
            from: 'chopin-mazurkas-selected',
            rows: [
                ['B-flat major', 'Op. 7 No. 1', 1],
                [['chopin-mazurkas', 0], 'A minor', 'Op. 17 No. 4', 2],
                ['B-flat minor', 'Op. 24 No. 4', 3],
                ['D major', 'Op. 33 No. 2', 4],
                ['A minor', 'Op. 59 No. 1', 5],
                ['C-sharp minor', 'Op. 63 No. 3', 6],
                ['A minor', 'Op. 68 No. 2', 7],
            ],
        },
        {
            title: 'Other works',
            rows: [
                ['chopin-andante-spianato-op-22', 'Andante spianato et Grande Polonaise brillante', 'Op. 22 · G major / E-flat major'],
                ['chopin-military-polonaise-op-40-no-1', '“Military” Polonaise', 'Op. 40 No. 1 · A major'],
                ['chopin-fantasie-in-f-minor-op-49', 'Fantasie in F minor', 'Op. 49'],
                ['chopin-heroic-polonaise-op-53', '“Heroic” Polonaise', 'Op. 53 · A-flat major'],
                ['chopin-berceuse-op-57', 'Berceuse', 'Op. 57 · D-flat major'],
                ['chopin-barcarolle-op-60', 'Barcarolle', 'Op. 60 · F-sharp major'],
                ['chopin-polonaise-fantaisie-op-61', 'Polonaise-Fantaisie', 'Op. 61 · A-flat major'],
                ['chopin-fantaisie-impromptu-op-66', 'Fantaisie-Impromptu', 'Op. 66 · C-sharp minor'],
            ],
        },
    ],
};
