// Read processed Firefox Profiler exports locally. Never print URLs or stack contents.
const fs = require('node:fs');
const zlib = require('node:zlib');
const bytes = fs.readFileSync(process.argv[2]);
const profile = JSON.parse(bytes[0] === 0x1f ? zlib.gunzipSync(bytes) : bytes);
const {threads, shared, pages} = profile;
if (!shared?.stackTable?.prefixOffset) throw Error('Expected a processed Firefox export with shared stack tables.');
const windows = new Set(pages.filter(p => p.url.includes('/games/lantern-labyrinth/')).map(p => p.innerWindowID));
const parent = threads.find(t => t.isMainThread && t.processType === 'default');
const {stackTable, frameTable, funcTable, stringArray} = shared;
const matches = new Map();
function bulkFetch(index) {
    if (matches.has(index)) return matches.get(index);
    const offset = stackTable.prefixOffset[index];
    const name = stringArray[funcTable.name[frameTable.func[stackTable.frame[index]]]];
    const found = name.includes('Incoming_BulkFetch') || Boolean(offset && bulkFetch(index-offset));
    matches.set(index, found);
    return found;
}
if (!parent || !windows.size) throw Error('Include the Firefox parent process and the game tab in the export.');
let time = 0;
const runs = [];
for (const [i, delta] of parent.samples.timeDeltas.entries()) {
    time += delta;
    const stack = parent.samples.stack[i];
    if (stack == null || !bulkFetch(stack)) continue;
    // Bridge short sampling gaps in the same request.
    if (!runs.length || time - runs.at(-1).end > 8) runs.push({start:time, end:time});
    runs.at(-1).end = time;
}
const stalls = runs.filter(r => r.end - r.start > 50);
function range(values) {
    if (!values.length) return 'none';
    values.sort((a,b) => a-b);
    return [values[0], values[Math.floor(values.length/2)], values.at(-1)].map(n=>n.toFixed(1)).join(' / ');
}
console.log('Browser bulk fetches over 50 ms:', stalls.length, 'min / median / max (ms):', range(stalls.map(r => r.end-r.start)));
for (const {markers:m, isMainThread} of threads) {
    if (!isMainThread) continue;
    const frames = [], mouse = [];
    for (let i=0; i<m.length; i++) {
        const d = m.data[i];
        if (m.phase[i] !== 2 || !windows.has(d?.innerWindowID)) continue;
        if (stringArray[m.name[i]] === 'requestAnimationFrame callbacks') frames.push(m.startTime[i]);
        if (d.eventType === 'mousemove' && d.latency > 30) mouse.push(m.startTime[i]);
    }
    if (!frames.length) continue;
    const gaps = frames.slice(1).flatMap((t,i) =>
        stalls.some(r => frames[i] >= r.start && t <= r.end) ? [t-frames[i]] : []);
    console.log('Frame callback intervals during stalls, min / median / max (ms):', range(gaps));
    const delayed = mouse.filter(t => stalls.some(r => t >= r.end && t <= r.end+15));
    console.log('Mouse events delayed >30 ms arriving within 15 ms after a stall:', delayed.length, 'of', mouse.length);
}
