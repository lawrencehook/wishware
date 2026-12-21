// See ../catalog.js for the format.
module.exports = {
    name: 'Leoš Janáček',
    years: '1854–1928',
    era: 'Late Romantic & Modern',
    about:
        'Leoš Janáček (1854–1928) was a Moravian-born Czech composer whose jagged, speech-inflected melodies and blazing rhythmic ostinatos forged one of the most original voices of the twentieth century. ' +
        'Working for decades in Brno while collecting Moravian folk songs and jotting down the cadences of everyday Czech speech (“speech melodies”), he burst into late-life international fame after age sixty with operas, the brass-laden Sinfonietta, the volcanic Glagolitic Mass, and two searing string quartets. ' +
        'His instrumental catalog pairs intimate, haunted piano cycles like On an Overgrown Path and In the Mists with electrifying concert showpieces such as the manic solo organ Postludium of the Glagolitic Mass.',
    wikipedia: 'https://en.wikipedia.org/wiki/Leo%C5%A1_Jan%C3%A1%C4%8Dek',
    sources: require('./sources/janacek.json'),
    featured: [
        ['janacek-glagolitic-mass-postludium', 0, 'Glagolitic Mass · JW III/9', 'VII. Postludium (Organ Solo)', '1926 · solo organ'],
        ['janacek-sinfonietta-fanfare', 0, 'Sinfonietta · JW VI/18', 'I. Allegretto (Fanfare)', '1926 · 12 trumpets & timpani'],
        ['janacek-piano-sonata-1905', 0, 'Piano Sonata 1.X.1905 · JW VIII/19', 'I. Foreboding (Předtucha)', '1905 · solo piano'],
        ['janacek-on-an-overgrown-path', 0, 'On an Overgrown Path · Book I', 'I. Our Evenings', 'JW VIII/17 No. 1'],
    ],
    sections: [
        {
            title: 'Organ & orchestral showpieces',
            rows: [
                ['janacek-glagolitic-mass-postludium', 'Glagolitic Mass: VII. Postludium (Organ Solo)', 'JW III/9 · 1926 · solo pipe organ'],
                ['janacek-sinfonietta-fanfare', 'Sinfonietta: I. Allegretto (Fanfare)', 'JW VI/18 · 1926 · brass & timpani'],
            ],
        },
        {
            title: 'Piano Sonata 1.X.1905 “From the Street”',
            count: '2 movements',
            from: 'janacek-piano-sonata-1905',
            rows: [
                ['I. Foreboding (Předtucha)', 'JW VIII/19 · Con moto · E-flat minor'],
                ['II. Death (Smrt)', 'JW VIII/19 · Adagio · E-flat minor'],
            ],
        },
        {
            title: 'On an Overgrown Path, Book I (Po zarostlém chodníčku)',
            count: '10 pieces',
            from: 'janacek-on-an-overgrown-path',
            rows: [
                ['I. Our Evenings (Naše večery)', 'JW VIII/17 No. 1 · Moderato'],
                ['II. A Blown-Away Leaf (Lístek odvanutý)', 'JW VIII/17 No. 2 · Andante'],
                ['III. Come with Us! (Pojďte s námi!)', 'JW VIII/17 No. 3 · Andante'],
                ['IV. The Frýdek Madonna (Frýdecká Panna Maria)', 'JW VIII/17 No. 4 · Grave'],
                ['V. They Chattered Like Swallows (Štěbetaly jak laštovičky)', 'JW VIII/17 No. 5 · Con moto'],
                ['VI. Words Fail! (Nelze domluvit!)', 'JW VIII/17 No. 6 · Andante'],
                ['VII. Good Night! (Dobrou noc!)', 'JW VIII/17 No. 7 · Andante'],
                ['VIII. Unutterable Anguish (Tak neskonale úzko)', 'JW VIII/17 No. 8 · Andante'],
                ['IX. In Tears (V pláči)', 'JW VIII/17 No. 9 · Larghetto'],
                ['X. The Barn Owl Has Not Flown Away! (Sýček neodletěl!)', 'JW VIII/17 No. 10 · Andante'],
            ],
        },
        {
            title: 'On an Overgrown Path, Book II',
            count: '5 pieces',
            from: 'janacek-on-an-overgrown-path-2',
            rows: [
                ['I. Andante', 'JW VIII/17 Book II No. 1'],
                ['II. Allegretto – Presto', 'JW VIII/17 Book II No. 2'],
                ['III. Più mosso', 'JW VIII/17 Book II No. 3'],
                ['IV. Vivo', 'JW VIII/17 Book II No. 4'],
                ['V. Allegro', 'JW VIII/17 Book II No. 5'],
            ],
        },
        {
            title: 'In the Mists (V mlhách)',
            count: '4 movements',
            from: 'janacek-in-the-mists',
            rows: [
                ['I. Andante', 'JW VIII/22 No. 1 · D-flat major'],
                ['II. Molto adagio', 'JW VIII/22 No. 2 · D-flat major'],
                ['III. Andantino', 'JW VIII/22 No. 3 · G-flat major'],
                ['IV. Presto', 'JW VIII/22 No. 4 · D-flat major'],
            ],
        },
        {
            title: 'Violin Sonata',
            count: '4 movements',
            from: 'janacek-violin-sonata',
            rows: [
                ['I. Con moto', 'JW VII/7 · 1914–21 · violin & piano'],
                ['II. Ballada: Con moto', 'JW VII/7 · 1914–21 · violin & piano'],
                ['III. Allegretto', 'JW VII/7 · 1914–21 · violin & piano'],
                ['IV. Adagio', 'JW VII/7 · 1914–21 · violin & piano'],
            ],
        },
        {
            title: 'String Quartet No. 1 “Kreutzer Sonata”',
            count: '4 movements',
            from: 'janacek-string-quartet-no-1',
            rows: [
                ['I. Adagio – Con moto', 'JW VII/8 · 1923'],
                ['II. Con moto', 'JW VII/8 · 1923'],
                ['III. Con moto – Vivo – Andante', 'JW VII/8 · 1923'],
                ['IV. Con moto (Adagio)', 'JW VII/8 · 1923'],
            ],
        },
        {
            title: 'String Quartet No. 2 “Intimate Letters”',
            rows: [
                ['janacek-string-quartet-no-2', 'I. Andante – Con moto', 'JW VII/13 · 1928 · first movement'],
            ],
        },
    ],
};
