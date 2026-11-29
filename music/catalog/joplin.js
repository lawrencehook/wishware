// See ../catalog.js for the format.
module.exports = {
    name: 'Scott Joplin',
    years: '1868–1917',
    about:
        'Scott Joplin (1868–1917) was an African-American composer and pianist known as the “King of Ragtime.” ' +
        'Working in Sedalia, St. Louis and New York, he treated ragtime as a serious classical form with careful counterpoint, balanced sixteen-bar strains and strict tempo markings — repeatedly warning pianists never to play his rags fast. ' +
        'Maple Leaf Rag (1899) became the first million-selling sheet-music hit in American history, while works like Bethena and Solace expand the idiom into concert waltzes and habaneras.',
    wikipedia: 'https://en.wikipedia.org/wiki/Scott_Joplin',
    sources: require('./sources/joplin.json'),
    featured: [
        ['joplin-maple-leaf-rag', 0, 'Ragtime · A-flat major', 'Maple Leaf Rag', '1899'],
        ['joplin-the-entertainer', 0, 'A Rag Time Two Step · C major', 'The Entertainer', '1902'],
        ['joplin-solace', 0, 'A Mexican Serenade · C major', 'Solace', '1909'],
        ['joplin-bethena', 0, 'A Concert Waltz · G major', 'Bethena', '1905'],
    ],
    sections: [
        {
            title: 'Rags, waltzes and serenades',
            rows: [
                ['joplin-maple-leaf-rag', 'Maple Leaf Rag', '1899 · A-flat major'],
                ['joplin-the-entertainer', 'The Entertainer', '1902 · A Rag Time Two Step'],
                ['joplin-bethena', 'Bethena', '1905 · A Concert Waltz'],
                ['joplin-pine-apple-rag', 'Pine Apple Rag', '1908 · B-flat major'],
                ['joplin-solace', 'Solace', '1909 · A Mexican Serenade'],
            ],
        },
    ],
};
