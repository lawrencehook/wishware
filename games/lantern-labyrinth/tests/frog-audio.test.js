const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function load(ok=true){
    const clips=[],wav=fs.readFileSync(require.resolve('../assets/fen.wav'));
    const calls=fs.readFileSync(require.resolve('../assets/frog-calls.wav'));
    let fetches=0;
    const env={window:{},URL,document:{currentScript:{src:'https://localhost/frog-audio.js'}},
        fetch:async url=>{
            assert.match(url,/^https:\/\/localhost\/assets\/(fen|frog-calls)\.wav$/);
            fetches++;
            return {ok,arrayBuffer:()=>url.endsWith("fen.wav")?wav:calls};
        }
    };
    vm.runInNewContext(fs.readFileSync(require.resolve('../frog-recordings.js'),'utf8'),env);
    vm.runInNewContext(fs.readFileSync(require.resolve('../frog-audio.js'),'utf8'),env);
    const duration=wav.readUInt32LE(40)/wav.readUInt32LE(28);
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    assert.equal(wav.length-44,wav.readUInt32LE(40));
    assert.equal(duration,9.96);
    const context={
        state:'running',currentTime:0,destination:{},
        decodeAudioData:async bytes=>({duration:bytes.readUInt32LE(40)/bytes.readUInt32LE(28),calls:bytes===calls}),
        createBufferSource:()=>({
            playbackRate:{value:1},connect(){},disconnect(){},
            stop(){this.stopped=true},
            start(time,offset,length){clips.push({time,offset,length,source:this})}
        }),
        createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}})
    };
    return {context,recordings:env.window.frogRecordings,audio:env.window.FrogAudio.create(context),clips,fetches:()=>fetches};
}
test('frog sample cues stay within locally decoded sprites and bound concurrent voices',async()=>{
    const {audio,clips,fetches,context}=load();
    assert.equal(fetches(),0);
    await Promise.all([audio.unlock(),audio.unlock()]);
    assert.equal(fetches(),2);
    assert.equal(audio.status,'ready');
    for(let rank=1;rank<=5;rank++)for(const cue of ['croak','short A','phrase B','choir','splash','tongue','hit','hop','ambient','knockout']){
        context.currentTime+=5;
        const previous=clips.length;
        audio.play(cue,rank);
        assert.ok(clips.length>previous);
        for(const {offset,length,source} of clips.slice(previous)){
            assert.ok(offset>=0&&length>0&&offset+length<=source.buffer.duration);
            assert.ok(source.playbackRate.value>0);
            source.onended();
        }
    }
    const before=clips.length;
    for(let i=0;i<50;i++)audio.play('hop',5);
    assert.equal(clips.length-before,12);
    audio.stop();
    assert.ok(clips.slice(before).every(c=>c.source.stopped));
    audio.dispose();
    assert.equal(await audio.unlock(),false);
});
test('missing recordings and stopping pending requests leave the soundscape silent',async()=>{
    const bad=load(false);
    assert.equal(await bad.audio.unlock(),false);
    assert.equal(bad.audio.status,'unavailable');
    const {audio,clips}=load();
    audio.play('croak');
    audio.stop();
    await audio.unlock();
    assert.equal(clips.length,0);
});
test('dungeon frog gives one call per tell and stops it on pause',()=>{
    const events=[],env={FrogAudio:{create:()=>({play:(...args)=>events.push(args),stop:()=>events.push('end')})}};
    vm.runInNewContext(fs.readFileSync(require.resolve('../enemy-audio.js'),'utf8'),env);
    const a=new env.EnemyAudio({sampleRate:8000,createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)})});
    const enemy={model:6,id:1,rank:4,tier:'wanderer',health:5,x:4,z:0,tell:{word:'choir'}};
    const run={enemies:[enemy],clearLine:()=>true},listener={x:0,z:0};
    for(let i=0;i<10;i++)a.update(.03,run,listener,0);
    enemy.tell={word:'tongue'};
    a.update(.03,run,listener,0);a.silence();
    assert.deepEqual(events.map(e=>typeof e==='string'?e:e[0]),['choir','tongue','end']);
    assert.equal(events[0][3],1);
});

test('approved calls vary, preserve chorus identity and limit crowds',async()=>{
    const {audio,clips,context,recordings}=load();
    await audio.unlock();
    for(const [cue,group] of [['short A','A'],['phrase B','B'],['choir','D']]){
        let previous;
        for(let i=0;i<10;i++){
            context.currentTime+=5;
            audio.play(cue);
            const {offset,length,source}=clips.at(-1);
            assert.ok(source.buffer.calls);
            const clip=recordings.find(c=>c.offset===offset&&c.length===length);
            assert.equal(clip.code[0],group);
            if(group!=='D')assert.notEqual(clip,previous);
            previous=clip;
            source.onended();
        }
    }
    const before=clips.length;
    for(let i=0;i<50;i++){context.currentTime+=.02;audio.play('croak')}
    assert.equal(clips.length-before,2);
    audio.stop();
    audio.play('choir');
    assert.equal(clips.at(-1).offset,recordings[8].offset);
});
