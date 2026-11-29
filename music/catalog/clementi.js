// See ../catalog.js for the format.
module.exports = {
    name: 'Muzio Clementi',
    years: '1752–1832',
    about:
        'Muzio Clementi (1752–1832) was an Italian-born English composer, pianist, pedagogue and publisher who helped shape the modern piano sonata. ' +
        'Settling in England as a teenager, he toured Europe as a virtuoso — including a famous 1781 keyboard contest with Mozart before Emperor Joseph II — and later ran a major London music publishing and piano-making house. ' +
        'Beethoven admired his sonatas deeply, and generations of pianists have grown up on his Six Sonatinas, Op. 36, and the Gradus ad Parnassum.',
    wikipedia: 'https://en.wikipedia.org/wiki/Muzio_Clementi',
    sources: require('./sources/clementi.json'),
    featured: [
        ['clementi-sonatina-in-c-op-36-no-1', 0, 'Sonatina, Op. 36 No. 1 · C major', 'Allegro', 'Op. 36 No. 1'],
        ['clementi-sonatina-in-c-op-36-no-1', 1, 'Sonatina, Op. 36 No. 1 · F major', 'Andante', 'Op. 36 No. 1'],
        ['clementi-sonatina-in-c-op-36-no-1', 2, 'Sonatina, Op. 36 No. 1 · C major', 'Vivace', 'Op. 36 No. 1'],
    ],
    sections: [
        {
            title: 'Sonatina in C major, Op. 36 No. 1',
            count: '3 movements',
            from: 'clementi-sonatina-in-c-op-36-no-1',
            rows: [
                ['Allegro', 'First movement'],
                ['Andante', 'Second movement'],
                ['Vivace', 'Third movement'],
            ],
        },
    ],
};
