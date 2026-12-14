// Public-domain NPS excerpts. See voices.html for credits and processing notes.
(() => {
    'use strict';
    const clips=[
        {"model":4,"family":"Rushwick","code":"A1","name":"Bristle","source":"ground-squirrel","start":2.04,"duration":0.53,"offset":0,"rate":1.05,"url":"https://www.nps.gov/subjects/sound/sounds-ground-squirrel.htm"},
        {"model":4,"family":"Rushwick","code":"A2","name":"Pack yip","source":"coyote-chase","start":4.27,"duration":0.63,"offset":0.53,"rate":1.17,"url":"https://www.nps.gov/subjects/sound/sounds-coyote-chase.htm"},
        {"model":4,"family":"Rushwick","code":"A3","name":"Scramble","source":"grasshopper","start":0.78,"duration":0.23,"offset":1.16,"rate":0.73,"url":"https://www.nps.gov/subjects/sound/sounds-grasshopper.htm"},
        {"model":9,"family":"Ribbon Eel","code":"B1","name":"Slipstream","source":"otter","start":6.9,"duration":0.57,"offset":1.39,"rate":0.69,"url":"https://www.nps.gov/subjects/sound/sounds-otter.htm"},
        {"model":9,"family":"Ribbon Eel","code":"B2","name":"Crest","source":"ocean","start":1.76,"duration":0.68,"offset":1.96,"rate":1.12,"url":"https://www.nps.gov/subjects/sound/sounds-ocean.htm"},
        {"model":9,"family":"Ribbon Eel","code":"B3","name":"Wake","source":"otter","start":11.05,"duration":0.31,"offset":2.64,"rate":1.13,"url":"https://www.nps.gov/subjects/sound/sounds-otter.htm"},
        {"model":12,"family":"Thornhart","code":"C1","name":"Bugle","source":"elk","start":8.56,"duration":1.03,"offset":2.95,"rate":1.05,"url":"https://www.nps.gov/subjects/sound/sounds-elk.htm"},
        {"model":12,"family":"Thornhart","code":"C2","name":"Low grunt","source":"bison","start":3.26,"duration":0.66,"offset":3.98,"rate":0.94,"url":"https://www.nps.gov/subjects/sound/sounds-bison.htm"},
        {"model":12,"family":"Thornhart","code":"C3","name":"Hoofbeat","source":"bighorn-ram","start":5.22,"duration":0.26,"offset":4.64,"rate":1.21,"url":"https://www.nps.gov/subjects/sound/sounds-bighorn-ram.htm"},
        {"model":17,"family":"Bog Stilts","code":"D1","name":"Marsh rattle","source":"sandhill-crane","start":0.15,"duration":0.69,"offset":4.9,"rate":1.14,"url":"https://www.nps.gov/subjects/sound/sounds-sandhill-crane.htm"},
        {"model":17,"family":"Bog Stilts","code":"D2","name":"Reed whistle","source":"killdeer","start":0.49,"duration":0.81,"offset":5.59,"rate":0.87,"url":"https://www.nps.gov/subjects/sound/sounds-killdeer.htm"},
        {"model":17,"family":"Bog Stilts","code":"D3","name":"Wade","source":"otter","start":11.1,"duration":0.36,"offset":6.4,"rate":0.84,"url":"https://www.nps.gov/subjects/sound/sounds-otter.htm"},
        {"model":18,"family":"Mourning Fan","code":"E1","name":"Two notes","source":"spotted-owl","start":1.83,"duration":0.96,"offset":6.76,"rate":1.03,"url":"https://www.nps.gov/subjects/sound/sounds-spotted-owl.htm"},
        {"model":18,"family":"Mourning Fan","code":"E2","name":"Night watch","source":"spotted-owl","start":3.81,"duration":0.67,"offset":7.72,"rate":0.89,"url":"https://www.nps.gov/subjects/sound/sounds-spotted-owl.htm"},
        {"model":18,"family":"Mourning Fan","code":"E3","name":"Feather rush","source":"ocean","start":4.8,"duration":0.35,"offset":8.39,"rate":1.4,"url":"https://www.nps.gov/subjects/sound/sounds-ocean.htm"},
        {"model":20,"family":"Tin Procession","code":"F1","name":"Drum roll","source":"bighorn-ram","start":5.22,"duration":0.58,"offset":8.74,"rate":1.32,"url":"https://www.nps.gov/subjects/sound/sounds-bighorn-ram.htm"},
        {"model":20,"family":"Tin Procession","code":"F2","name":"Copper knock","source":"bighorn-ram","start":5.22,"duration":0.55,"offset":9.32,"rate":0.98,"url":"https://www.nps.gov/subjects/sound/sounds-bighorn-ram.htm"},
        {"model":20,"family":"Tin Procession","code":"F3","name":"Ratchet step","source":"grasshopper","start":0.87,"duration":0.28,"offset":9.87,"rate":1.1,"url":"https://www.nps.gov/subjects/sound/sounds-grasshopper.htm"},
        {"model":23,"family":"Rust Kite","code":"G1","name":"Wire cry","source":"osprey","start":1.09,"duration":0.68,"offset":10.15,"rate":0.79,"url":"https://www.nps.gov/subjects/sound/sounds-osprey.htm"},
        {"model":23,"family":"Rust Kite","code":"G2","name":"Rasp","source":"common-raven","start":4.55,"duration":0.65,"offset":10.83,"rate":1.21,"url":"https://www.nps.gov/subjects/sound/sounds-common-raven.htm"},
        {"model":23,"family":"Rust Kite","code":"G3","name":"Sail snap","source":"grasshopper","start":0.9,"duration":0.3,"offset":11.48,"rate":0.57,"url":"https://www.nps.gov/subjects/sound/sounds-grasshopper.htm"},
        {"model":31,"family":"Hearth Bat","code":"H1","name":"Echolocation","source":"spotted-bat","start":4.94,"duration":0.77,"offset":11.78,"rate":0.97,"url":"https://www.nps.gov/subjects/sound/sounds-spotted-bat.htm"},
        {"model":31,"family":"Hearth Bat","code":"H2","name":"Spark chirp","source":"spotted-bat","start":6.05,"duration":0.67,"offset":12.55,"rate":1.19,"url":"https://www.nps.gov/subjects/sound/sounds-spotted-bat.htm"},
        {"model":31,"family":"Hearth Bat","code":"H3","name":"Downstroke","source":"ocean","start":5.55,"duration":0.32,"offset":13.22,"rate":1.5,"url":"https://www.nps.gov/subjects/sound/sounds-ocean.htm"},
        {"model":35,"family":"Sentinel","code":"I1","name":"Shifting stone","source":"rockfall","start":4.97,"duration":0.77,"offset":13.54,"rate":0.81,"url":"https://www.nps.gov/subjects/sound/rockfall.htm"},
        {"model":35,"family":"Sentinel","code":"I2","name":"Shell clash","source":"bighorn-ram","start":5.2,"duration":0.67,"offset":14.31,"rate":0.63,"url":"https://www.nps.gov/subjects/sound/sounds-bighorn-ram.htm"},
        {"model":35,"family":"Sentinel","code":"I3","name":"Gravel step","source":"rockfall","start":6.37,"duration":0.31,"offset":14.98,"rate":1.03,"url":"https://www.nps.gov/subjects/sound/rockfall.htm"}
    ];
    const banks=new WeakMap();
    function load(context){
        if(!banks.has(context)){
            const bank=fetch('assets/monster-calls.wav').then(response=>{
                if(!response.ok)throw Error('Monster recordings unavailable');
                return response.arrayBuffer();
            }).then(data=>context.decodeAudioData(data)).catch(error=>{
                banks.delete(context);
                throw error;
            });
            banks.set(context,bank);
        }
        return banks.get(context);
    }
    window.MonsterRecordings={clips,load};
})();
