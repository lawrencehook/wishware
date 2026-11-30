// See ../catalog.js for the format.
module.exports = {
    name: 'Scott Joplin',
    years: '1868–1917',
    era: 'Jazz, Ragtime & Blues',
    about:
        'Scott Joplin (1868–1917) was an African-American composer and pianist known as the “King of Ragtime.” ' +
        'Working in Sedalia, St. Louis and New York, he treated ragtime as a serious classical form with careful counterpoint, balanced sixteen-bar strains and strict tempo markings — repeatedly warning pianists never to play his rags fast. ' +
        'Maple Leaf Rag (1899) became the first million-selling sheet-music hit in American history, while works like Bethena, Solace, Euphonic Sounds and Magnetic Rag expand the idiom into concert waltzes, habaneras and bold late harmonies.',
    wikipedia: 'https://en.wikipedia.org/wiki/Scott_Joplin',
    sources: require('./sources/joplin.json'),
    featured: [
        ['joplin-maple-leaf-rag', 0, 'Ragtime · A-flat major', 'Maple Leaf Rag', '1899'],
        ['joplin-the-entertainer', 0, 'A Rag Time Two Step · C major', 'The Entertainer', '1902'],
        ['joplin-magnetic-rag', 0, 'Late Masterwork · B-flat major', 'Magnetic Rag', '1914'],
        ['joplin-solace', 0, 'A Mexican Serenade · C major', 'Solace', '1909'],
    ],
    sections: [
        {
            title: 'Rags, waltzes and serenades',
            rows: [
                ['joplin-maple-leaf-rag', 'Maple Leaf Rag', '1899 · A-flat major'],
                ['joplin-the-easy-winners', 'The Easy Winners', '1901 · A-flat major'],
                ['joplin-the-entertainer', 'The Entertainer', '1902 · A Rag Time Two Step'],
                ['joplin-elite-syncopations', 'Elite Syncopations', '1902 · F major'],
                ['joplin-bethena', 'Bethena', '1905 · A Concert Waltz'],
                ['joplin-pine-apple-rag', 'Pine Apple Rag', '1908 · B-flat major'],
                ['joplin-solace', 'Solace', '1909 · A Mexican Serenade'],
                ['joplin-euphonic-sounds', 'Euphonic Sounds', '1909 · B-flat major'],
                ['joplin-stoptime-rag', 'Stoptime Rag', '1910 · C major'],
                ['joplin-magnetic-rag', 'Magnetic Rag', '1914 · B-flat major'],
            ],
        },
    ],
};
