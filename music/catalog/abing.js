// See ../catalog.js for the format.
module.exports = {
    name: 'Abing (Hua Yanjun)',
    years: '1893–1950',
    era: 'Folk & Traditional',
    about:
        'Abing (born Hua Yanjun, 阿炳 / 华彦钧, 1893–1950) was a blind Daoist-trained street musician from Wuxi whose haunting erhu and pipa improvisations became landmarks of twentieth-century Chinese music. ' +
        'Having lost his sight in his thirties and spent decades busking around Wuxi’s Huishan hills, he never wrote down a single note of his repertoire. ' +
        'In September 1950 — just three months before his death — musicologists Yang Yinliu and Cao Anhe recorded six of his pieces onto a magnetic wire recorder, preserving Erquan Yingyue (The Moon Reflected on the Second Spring), the most celebrated work ever composed for the erhu.',
    wikipedia: 'https://en.wikipedia.org/wiki/Abing',
    sources: require('./sources/abing.json'),
    featured: [
        ['abing-erquan-yingyue', 0, '二泉映月 · Solo Erhu', 'Erquan Yingyue (The Moon Reflected on the Second Spring)', '1950 · low-tuned erhu'],
    ],
    sections: [
        {
            title: 'Solo erhu',
            rows: [
                ['abing-erquan-yingyue', 'Erquan Yingyue (The Moon Reflected on the Second Spring)', '二泉映月 · 1950 · solo erhu'],
            ],
        },
    ],
};
