const {test}=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fs=require('node:fs');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');

test('listening sheet has distinct, credited, nonempty waveforms and no overlapping playback',async t=>{
    const {window:w}=new JSDOM(read('calls.html'),{runScripts:'outside-only'});
    t.after(()=>w.close());
    const wav=fs.readFileSync(require.resolve('../assets/frog-calls.wav'));
    const rate=wav.readUInt32LE(24);
    assert.equal(wav.readUInt32LE(40)+44,wav.length);
    const events=[];
    w.fetch=async()=>({ok:true,arrayBuffer:()=>wav});
    w.requestAnimationFrame=()=>{};
    w.AudioContext=class {
        async resume(){}
        async decodeAudioData(data){return data}
        createGain(){return {gain:{},connect(){},disconnect(){}}}
        createBufferSource(){return {
            start(_,offset,length){events.push([offset,length])},
            stop(){events.push('stop')},connect(){},disconnect(){}
        }}
    };
    w.eval(read('frog-recordings.js'));w.eval(read('calls.js'));
    const clips=w.frogRecordings;
    assert.equal(clips.length,9);
    assert.equal(new Set(clips.map(c=>c.id)).size,4);
    const cards=w.document.querySelectorAll('.clip');
    assert.equal(cards.length,9);
    assert.deepEqual(Array.from(cards,c=>c.getAttribute('aria-label').split(' ')[0]),['A1','A2','A3','A4','B1','B2','B3','B4','D2']);
    for(const [i,c] of clips.entries()){
        assert.ok(c.length>0&&c.offset>=0&&c.license&&c.author);
        assert.ok(c.offset+c.length<=(wav.length-44)/2/rate);
        assert.ok(w.document.querySelector('#sources a[href*="/sounds/'+c.id+'/"]'));
        const start=Math.round(c.offset*rate),end=start+Math.round(c.length*rate);
        let peak=0;
        for(let j=start;j<end;j++)peak=Math.max(peak,Math.abs(wav.readInt16LE(44+j*2)));
        assert.equal(peak,24000);
        cards[i].click();
        await new Promise(resolve=>setImmediate(resolve));
        assert.deepEqual(events.at(-1),[c.offset,c.length]);
        if(i)assert.equal(events.at(-2),'stop');
    }
    w.document.getElementById('stop').click();
    assert.equal(events.at(-1),'stop');
});
