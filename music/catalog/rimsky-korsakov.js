// See ../catalog.js for the format.
module.exports = {
    name: "Nikolai Rimsky-Korsakov",
    years: "1844–1908",
    about: "Nikolai Rimsky-Korsakov (1844–1908) was a Russian composer, naval officer and master orchestrator who taught Igor Stravinsky and Sergei Prokofiev at the St Petersburg Conservatory. A cornerstone of The Five, he fused Russian folklore and exotic fairy-tale color in works like Scheherazade and the breakneck Flight of the Bumblebee.",
    wikipedia: "https://en.wikipedia.org/wiki/Nikolai_Rimsky-Korsakov",
    sources: require('./sources/rimsky-korsakov.json'),
    featured: [
        [
                "rimsky-korsakov-flight-of-the-bumblebee",
                0,
                "The Tale of Tsar Saltan · A minor",
                "Flight of the Bumblebee",
                "piano transcription"
        ],
        [
                "rimsky-korsakov-scheherazade",
                0,
                "Symphonic Suite · E minor",
                "Scheherazade",
                "Op. 35 · piano score"
        ]
],
    sections: [
        {
                "title": "Orchestral works arranged for piano",
                "rows": [
                        [
                                "rimsky-korsakov-flight-of-the-bumblebee",
                                "Flight of the Bumblebee",
                                "The Tale of Tsar Saltan · Act III"
                        ],
                        [
                                "rimsky-korsakov-scheherazade",
                                "Scheherazade, Op. 35",
                                "The Sea and Sinbad’s Ship · piano reduction"
                        ]
                ]
        }
],
};
