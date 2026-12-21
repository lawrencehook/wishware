/* A playable memory of the eighth vote. The closing ledger supplies the
   kitchen rota. The last signal stays until the ranger leaves town. */
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./last-ticket'));
    else root.LateFerry=factory(root.LastTicket);
})(globalThis,function(Ticket){
    'use strict';
    const ready=record=>!!Ticket?.ready(record);
    // The ferry stops for three nights. One full bread day lets a baker
    // take a night off. The ranger always has a trip of their own.
    function trips(foodDays){
        return Number.isFinite(foodDays)&&foodDays>=0?1+Math.min(Math.floor(foodDays),3):0;
    }
    function landing(record,town){
        const hands=trips(town?.foodDays);
        if(!ready(record)||!hands)return null;
        const [bakery,road,reserve]=[...record.council].map(bit=>bit==='0');
        const days=Math.floor(town.foodDays);
        const errands=[
            {name:'Tansy',label:'Quilts',task:'Bring quilts to the loft',
                request:'Tansy finds a narrow bed under the eaves. Two sisters can just fit.',
                result:'You and Tansy tuck in two sisters. The elder slips out a hand and tucks you in too.',
                help:'A baker carries up two quilts. By dawn both girls have crawled under the same one.',
                wait:'The sisters share Tansy’s shawl by the hearth.'},
            {name:'Bram',label:'Ramp',task:'Lay a ramp for the carts',
                request:'Bram has the planks. He needs someone to hold the far end.',
                result:bakery?'Bram lends you the boards from the bakery table. Three carts roll across before he asks for them back.':
                    'The sawmill boards still smell of sap. You and Bram help a carter wheel her whole house ashore.',
                help:'A baker holds the boards while Bram drives the nails. The first wheel leaves a track in flour.',
                wait:'Bram unloads the last cart one precious bundle at a time.'},
            {name:'Ada',label:'Boat',task:'Float Ada’s paper lantern',
                request:'Ada folds the river map around a wick. “My dad will know it’s mine.”',
                result:'You steady Ada’s boat until the wick catches. A red apple sails back in a little wooden bowl.',
                help:'A baker brings a coal from the oven. Ada’s boat is barely afloat when a bowl carrying an apple drifts back.',
                wait:'Ada saves the paper boat for morning.'},
            {name:'Kit',label:'Path',task:'Light the path from the quay',
                request:'Kit needs a string of lamps from the last post to the inn.',
                result:road?'You hang the final lamp. Kit’s brother recognizes her violet pressed in the glass.':
                    'You light the path to the well. Kit fills a cup and holds it as the first traveler drinks.',
                help:reserve?'A baker hangs lamps on the low branches for the two little girls. Kit walks them home.':
                    'The tea sellers hang their paper lanterns all the way up the hill. The last one lights Kit’s door.',
                wait:'Kit walks the towpath with a single lamp.'},
            {name:'Rowan',label:'Bell',task:'Ring the landing bell',
                request:'Rowan takes one rope and leaves the other in your hands.',
                result:'You ring twice with Rowan. Across the fog two clear notes come back. Your mother taught you those.',
                help:'The youngest baker misses the second note. Rowan stays after the watch to teach him.',
                wait:'Rowan stays at the quiet bell until sunrise.'}
        ];
        const tea=reserve?-1:3;
        const jobs=[];
        const help=days===0?'Less than a day of bread. The bakers need every shift. Only you can go.':
            (days===1?'One full day of bread frees a baker.':days+' full days of bread free '+(hands-1)+' baking shifts.')+
            ' You take the first trip.';
        function assigned(i){return i===tea||jobs.includes(i)}
        function toggle(i){
            if(!Number.isInteger(i)||i<0||i>=errands.length||i===tea)return false;
            if(jobs.includes(i))jobs.splice(jobs.indexOf(i),1);
            else if(jobs.length<hands)jobs.push(i);
            else return false;
            return true;
        }
        function news(i){
            if(jobs.length!==hands||!Number.isInteger(i)||!errands[i])return null;
            return jobs[0]===i?errands[i].result:assigned(i)?errands[i].help:errands[i].wait;
        }
        return {reserve,errands,tea,hands,help,assigned,toggle,news,
            get used(){return jobs.length},
            get first(){return jobs[0]},
            reset(){jobs.length=0}
        };
    }

    // A painted landing, with one transparent HTML button over each
    // fifth. The sky, the five pools of lamplight and the water share
    // this little sheet. Nothing runs while the ranger is back in play.
    function scene(reserve){
        const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
        const lamp=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#quayGlow)"/>`;
        const ripple=(x,y,width,color,n)=>`<g stroke="${color}" stroke-linecap="round" fill="none">
            ${repeat(n,i=>{
                const d=width*(.35+.343*Math.cos(i*4.31));
                return `<path d="M${Math.round(x-d+7*Math.sin(i*3))} ${y+i*5}h${Math.round(d*1.74+2)}" stroke-width="${i%2?2:3}" opacity="${(n-i)/n}"/>`;
            })}</g>`;
        const pine=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-4 2v-9l-16 2 13-17-10 1 13-22-7 3L0-69l12 28-7-1 12 20-10-1L21-6 4-9V2Z"/>`;
        const person=(x,y,s,coat,hair,scarf)=>`<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})">
            <ellipse rx="14" ry="3" fill="#0c1934" opacity=".56"/>
            <path d="M-6 0l1-13H4L8 0" fill="none" stroke="#1c182e" stroke-width="6"/>
            <path d="M-13-8q3-24 12-24 10 1 13 24Z" fill="${coat}"/>
            <path d="M-8-21Q-6-39 2-27l9 9" fill="none" stroke="#23162d" stroke-opacity=".3" stroke-width="6"/>
            <circle cx="12" cy="-17" r="3" fill="#f6aa69"/>
            <circle cx="1" cy="-36" r="9" fill="#efa36e"/>
            <path d="M-8-29q-10-20 5-20 11 0 14 10L1-41l-5 11Z" fill="${hair}"/>
            <path d="M-9-28l16-2-2 4-13 2q-3 7-13 4l6-3-4-4Z" fill="${scarf}"/>
            <circle cx="6" cy="-35" r="1.4" fill="#311d35"/></g>`;
        const bank=reserve?
            '<path fill="#643b3d" d="M392 119V77l18-23 19 23v42m-60 1V88l14-19 12 19v32"/><path fill="#22888b" d="M387 77l23-24 24 24-24-5ZM365 88l18-21 17 22-18-5Z"/>':
            '<path fill="#72294e" d="M373 119V90l24-35 22 35v29Z"/><path fill="#cf6351" d="M367 90q20-8 30-36 7 27 29 36Z"/><path fill="#ffe19c" d="M381 90l16-36 10 36Z"/>';
        return `<svg aria-hidden="true" viewBox="0 0 680 224" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="quaySky" x2="0" y2="1"><stop stop-color="#181f45"/><stop offset=".61" stop-color="#39768b"/><stop offset="1" stop-color="#e79579"/></linearGradient>
            <linearGradient id="quaySun" x2="0" y2="1"><stop stop-color="#675489"/><stop offset=".61" stop-color="#ee9974"/><stop offset="1" stop-color="#ffdb8f"/></linearGradient>
            <linearGradient id="quayBlue" x2="0" y2="1"><stop stop-color="#408996"/><stop offset="1" stop-color="#122942"/></linearGradient>
            <radialGradient id="quayGlow"><stop stop-color="#ffefad" stop-opacity=".88"/><stop offset=".33" stop-color="#ffc44a" stop-opacity=".38"/><stop offset="1" stop-color="#f68636" stop-opacity="0"/></radialGradient>
            <pattern id="quayTiles" width="19" height="9" patternUnits="userSpaceOnUse"><path d="M0 0q10 10 19 0" stroke="#faac77" fill="none" opacity=".4"/></pattern>
          </defs>
          <path d="M0 0H680V164H0Z" fill="url(#quaySky)"/>
          <path class="quayDay" d="M0 0H680V164H0Z" fill="url(#quaySun)"/>
          <g class="quayMoon" fill="#fff1cb">
            ${repeat(29,i=>`<circle cx="${(i*101+17)%680}" cy="${6+i*29%70}" r="${.6+.32*(i%3)}"/>`)}
            ${lamp(286,53,68)}
            <path d="M295 24a27 27 0 1 0 17 40 24 24 0 0 1-17-40Z"/>
          </g>
          <path fill="#62949f" opacity=".64" d="M0 89l73-42 27 25 60-36 64 46 16-4 72 20 26-15 97 13 54-47 22 16 35-42 35 28 21-19 78 53v81H0Z"/>
          <path fill="#325975" d="M0 133V83l72-17 44 22 96-26 107 51 105-19 20 6 75-50 64 28 35-24 62 12v79H0"/>
          <path d="M98 76q68-21 112-4L170 76q82 10 168 5Q190 101 98 76M335 62q44-8 82-3l31 2-22 4h97q-112 11-188-3" fill="#d6eeea" opacity=".22"/>
          <g fill="#234d63">${repeat(22,i=>pine(i*32,110+(i%4)*12,.34+(i%5)*.088))}</g>
          ${bank}
          <path d="M0 138q163-51 247-19l48 15q97-24 152-17l99-11 134 16v102H0Z" fill="url(#quayBlue)"/>
          ${repeat(27,i=>ripple((i*73)%674,136+(i*19)%78,12,'#5cb3b9',2))}
          ${ripple(292,133,43,'#ffcda3',13)}
          <path d="M0 100q43 29 123 33l53 31-54 16L0 210Z" fill="#173146"/>
          <path d="M0 167l127-16 30 7-49 11L0 179Z" fill="#b47350"/>
          <g fill="#15283c">${pine(0,140,1.31)}${pine(134,144,.95)}${pine(537,127,.89)}${pine(672,126,1.21)}</g>
          <!-- Tansy's sloping loft -->
          <path fill="#63384a" d="M16 163V83l46-43 52 41v72Z"/>
          <path fill="#36546c" d="M29 152V80l34-31 39 33v63Z"/>
          <path d="M84 72V37h13v46" fill="#663636"/><path d="M80 37h21" stroke="#d0834c" stroke-width="6"/>
          <path d="M1 97Q36 75 61 26q34 47 75 59l-25 6-50-39-35 45Z" fill="#993e47"/>
          <path d="M1 97Q36 75 61 26q34 47 75 59l-25 6-50-39-35 45Z" fill="url(#quayTiles)"/>
          <path d="M2 96q30-2 59-50 32 46 73 39M19 102l94-9M21 154l91-8" stroke="#c07a4c" stroke-width="5" fill="none"/>
          <path d="M45 96V76q16-17 30 0v19ZM31 137v-23l17-2v23Zm28 16v-37q12-14 23-2v36Z" fill="#142a3b"/>
          <g data-lamp="0">
            ${lamp(63,114,80)}
            <path fill="#ffd288" d="M45 96V76q16-17 30 0v19ZM31 137v-23l17-2v23Zm28 16v-37q12-14 23-2v36Z"/>
            <path d="M60 68v27M45 84h29M39 111v24" stroke="#73483a" stroke-width="3"/>
            ${ripple(74,180,42,'#ffb562',7)}
          </g>
          <!-- Bram's cart, mooring and gangway -->
          <path fill="#172139" d="M146 133q78 20 123-7l-21 31q-70 12-95-6Z"/>
          <path d="M148 136q77 17 121-7" stroke="#be674b" stroke-width="5" fill="none"/>
          <path d="M173 106h45l-5 25h-32Z" fill="#b87a45"/><path d="M176 117h38" stroke="#694338" stroke-width="5"/>
          <circle cx="188" cy="133" r="10" stroke="#e8b668" stroke-width="4" fill="#522f35"/>
          <path d="M232 148V89m-5 0h11" stroke="#543541" stroke-width="7"/>
          <g data-lamp="1">
            <path fill="#ffc381" d="M217 156l-74 26-13-13 66-15Z"/>
            <path d="M137 173l69-17m-41 7 12 9m2-14 10 7" stroke="#985542" stroke-width="3"/>
            ${lamp(232,99,47)}
            <path fill="#ffe2a1" d="M220 94h23l-4 22h-15Z"/>
            ${ripple(221,166,34,'#ffd281',7)}
          </g>
          <!-- Ada's folded map -->
          <path d="M278 156l69-37 44 38-30 20h-62Z" fill="#499596"/>
          <path d="M301 157l34-45 39 43Z" fill="#c18469"/>
          <path d="M270 146l68 14 64-16-31 32h-69Z" fill="#ca9979"/>
          <path d="M302 176l36-16 33 16Z" fill="#eed298"/>
          <g data-lamp="2">
            ${lamp(337,132,74)}
            <path d="M337 101q-20 25 0 32 12-4 5-17l-2 7Z" fill="#fff9ba"/>
            <path d="M270 146l68 14 64-16-31 32h-69Z" fill="#ffbd5b"/>
            <path d="M302 176l36-16 33 16Z" fill="#fff1be"/>
            ${ripple(334,179,49,'#ffcb76',9)}
          </g>
          <!-- Kit's winding path -->
          <path fill="#234357" d="M680 94q-166 0-250 34l-21 16 60 2-19 13 142 17 88 18Z"/>
          <path d="M601 166q-226-26-86-59-42-1-71 3" stroke="#397580" stroke-width="16" fill="none"/>
          ${repeat(5,i=>`<path stroke="#2c293e" stroke-width="4" d="M${425+i*23} ${129+i*8}v-25"/>`)}
          <g data-lamp="3">
            ${repeat(5,i=>lamp(425+i*23,104+i*8,23)+`<circle fill="#ffe9a5" cx="${425+i*23}" cy="${104+i*8}" r="5"/>`)}
            ${ripple(474,167,33,'#efb964',5)}
          </g>
          <!-- Rowan's bell -->
          <path fill="#152744" d="M568 193l8-122h64l9 127Z"/>
          <path d="M586 96l-8 85 55-4-6-82Z" fill="#27536a"/>
          <path fill="#805050" d="M560 81q29-14 48-63 27 53 57 62Z"/>
          <path fill="#378885" d="M549 81q31-8 59-65 17 46 58 62l-35-5-23-30-30 36Z"/>
          <path d="M551 81q43-6 57-44 26 48 60 41M608 20V7" fill="none" stroke="#ffcd79" stroke-width="3"/>
          <path d="M593 154V97q15-31 32 0v57Z" fill="#122339"/>
          <path d="M592 129q6-4 7-19c2-18 18-19 20 0q2 15 9 19Z" fill="#bd7246"/>
          <g data-lamp="4">
            ${lamp(607,119,68)}
            <path d="M592 129q6-4 7-19c2-18 18-19 20 0q2 15 9 19Z" fill="#ffc665"/>
            <path d="M588 131h41m-25 6h9M572 96q-13 13-3 30m75-31q13 13 3 30" stroke="#fff0ad" stroke-width="4" stroke-linecap="round" fill="none"/>
          </g>
          <path d="M539 194q79-35 141-51v81H499ZM0 187l161 37H0Z" fill="#122135"/>
          ${person(103,164,.78,'#c04756','#f6d3ae','#ffc462')}
          ${person(144,157,-.54,'#349689','#74323a','#f4c05d')}
          ${person(249,140,-.78,'#664558','#422438','#f88740')}
          ${person(502,161,-.73,'#178980','#085454','#f4c05d')}
          ${person(575,174,-.89,'#40558d','#bb5933','#ffce62')}
          <path fill="#1c3344" d="M369 204l16-23 42-5 34 19 36-4 24 33H331Z"/>
          ${person(399,187,-.63,'#53804c','#d73930','#64d3bc')}
          <path d="M400 155q-5-8-10-3 1 6 10 3" fill="#96d361"/>
          <g data-lamp="2" class="quayReply">
            <path d="M297 187h29q-13 16-29 0Z" fill="#c47952"/>
            <circle cx="312" cy="182" r="7" fill="#f15936"/>
            <path d="M312 175q3-6 10-4-2 6-10 4" fill="#63bd79"/>
          </g>
          <g fill="#0e1d31">${pine(674,218,.939)}${pine(13,229,1.109)}${pine(529,220,.522)}${pine(48,221,.595)}</g>
        </svg>`;
    }

    // A physical receipt for this visit only. From the project entrance
    // the five boats follow the same left-to-right order as the river map.
    // The strand records this night's work until another dispatch or
    // departure, even if the player furnishes a workroom afterward.
    const signalName='The late ferry · Five paper boats';
    function signal(T,world,record,mask){
        if(!ready(record)||!Number.isInteger(mask)||mask<1||mask>31)return false;
        const sites=typeof module==='object'&&module.exports?require('./heritage-town'):globalThis.HeritageTown;
        const fair=record.council[2]==='1';
        const plot=world.getObjectByName(fair?'Night fair':'Grain reserve');
        if(!plot||!sites?.brush)return false;
        const old=world.getObjectByName(signalName);
        if(old?.userData.lamps===mask)return true;
        const material=old?.material||new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
        const draw=sites.brush(T,material);
        const {strut,dab,panel}=draw;
        const wood=0x684033,gold=0xe6a23c,lit=0xffdf79,off=0x243457;
        const span=fair?.815:.641;
        const node=i=>[i*span,fair?2.63+.022*i*i:2.47+.023*i*i,fair?1.962-.117*i*i:1.31];
        if(!fair)for(const side of [-1,1]){
            const u=side*3*span;
            strut(wood,u,2.667,.534,u,2.667,1.393,.086);
            strut(gold,u,2.39,.551,u,2.667,1.268,.047);
        }
        for(let i=-3;i<3;i++)strut(wood,...node(i),...node(i+1),.029);
        for(let i=-2;i<=2;i++){
            const [x,y,z]=node(i),on=mask&(1<<(i+2));
            const body=on?0xf58241:off,edge=on?lit:0x658291;
            strut(gold,x,y,z,x,y-.352,z,.021);
            dab('bud',gold,x,y-.055,z,.077,.087,.075);
            // The mast and wake carry the color. Unsent boats keep a
            // dark blue hull, even in the fair's warm light.
            for(const d of [-1,1]){
                const tip=[x,y-.079,z],bow=[x+d*.279,y-.256,z];
                panel(edge,tip,[x+d*.144,y-.266,z],[x,y-.239,z+d*.091]);
                panel(body,[x,y-.334,z+.122],[x,y-.408,z],[x+d*.153,y-.408,z],bow);
                panel(body,bow,[x+d*.153,y-.408,z],[x,y-.408,z],[x,y-.334,z-.122]);
                strut(edge,...bow,x,y-.334,z+.122,.023);
            }
            dab('bud',edge,x,y-.449,z,.089,.113,.096);
        }
        const strand=draw.cast(world,signalName,0,0,0,true);
        draw.finish();
        strand.position.copy(plot.position);
        strand.rotation.copy(plot.rotation);
        strand.receiveShadow=false;
        strand.userData.lamps=mask;
        if(old){
            world.remove(old);
            old.geometry.dispose();
        }
        return true;
    }

    function open(panel,record,town,close,back,handlers={}){
        const story=landing(record,town);
        if(!story)return null;
        const doc=panel.ownerDocument,sheet=doc.createElement('section');
        sheet.className='panel';
        sheet.id='ferrySheet';
        sheet.innerHTML=`
          <div class="ferryInset">
            <button id="ferryClose" type="button">Return</button>
            <small>Bellwick · ${story.reserve?'Grain reserve':'Night fair'}</small>
            <h1 id="ferryTitle">The late ferry</h1>
            <p id="ferryIntro"></p><p id="ferryTerms"></p>
          </div>
          <div id="ferryMap">
            ${scene(story.reserve)}
            <div id="ferryJobs" role="group" aria-label="Night errands" aria-describedby="ferryTerms"></div>
          </div>
          <div class="ferryInset">
            <div id="ferryRota">
              <div id="ferryUpdate" aria-live="polite" aria-atomic="true">
                <b id="ferryCount"></b>
                <p id="ferryLine"></p>
              </div>
              <button id="ferrySend" type="button" disabled>Send help</button>
            </div>
            <section id="ferryDawn" hidden tabindex="-1" aria-labelledby="ferryTomorrow">
                <div aria-live="polite" aria-atomic="true"><h2 id="ferryTomorrow"></h2><p id="ferryNews"></p></div>
                <button id="ferryVisitLights" type="button" hidden>See the lanterns</button>
                <button id="ferryAgain" type="button">Try another night</button>
            </section>
            <footer><small>Replay freely. Your stores and progress stay as they are.</small>
                <button type="button" id="ferryBack">Back to Square</button></footer>
          </div>`;
        const trial=handlers.ferryTrial;
        if(trial){
            sheet.querySelector('.ferryInset small').append(' · '+trial.name);
            const compare=sheet.querySelector('footer small');
            compare.textContent='Replay this ferry with a different room';
            compare.append(doc.createElement('br'));
            for(const [label,href] of trial.links){
                const link=doc.createElement('a');
                link.href=href;
                link.textContent=label+' ↗';
                compare.append(link,'  ');
            }
        }
        const $=id=>sheet.querySelector('#ferry'+id);
        const jobs=$('Jobs'),send=$('Send'),dawn=$('Dawn'),lights=[...sheet.querySelectorAll('[data-lamp]')];
        function update(message){
            const full=story.used===story.hands;
            for(const b of jobs.children){
                const i=+b.value,on=story.assigned(i);
                b.disabled=i===story.tea;
                b.setAttribute('aria-label',b.disabled?'Kit’s path is lit by the tea sellers':
                    story.errands[i].name+' · '+story.errands[i].task);
                b.setAttribute('aria-pressed',String(on));
                b.querySelector('em').textContent=i===story.tea?'Tea stall':i===story.first?'You':on?'Baker':'+';
            }
            for(const lamp of lights)lamp.classList.toggle('lit',story.assigned(+lamp.dataset.lamp));
            $('Count').textContent=story.used+' / '+story.hands+(story.hands===1?' trip':' trips')+
                (story.first!==undefined?' · You help '+story.errands[story.first].name:'');
            $('Line').textContent=message||'Pick a job along the river. Choose it again to change your mind.';
            send.disabled=!full;
        }
        function read(i){
            $('Tomorrow').textContent='At first light · '+story.errands[i].name;
            $('News').textContent=story.news(i);
            for(const b of jobs.children)b.setAttribute('aria-pressed',String(+b.value===i));
        }
        for(const [i,e] of story.errands.entries()){
            const b=doc.createElement('button');
            b.type='button';b.value=i;
            b.innerHTML='<em></em><strong>'+e.name+'</strong><span>'+e.label+'</span>';
            b.onclick=()=>{
                if(!dawn.hidden){read(i);return}
                if(!story.toggle(i))update('All hands are busy. Choose a lit place to free someone first.');
                else update(story.assigned(i)?e.request:'Choose another job or put '+e.name+' back on the list.');
            };
            jobs.appendChild(b);
        }
        jobs.onkeydown=e=>{
            const direction=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
            if(!direction || e.target.parentNode!==jobs)return;
            e.preventDefault();
            const active=[...jobs.children].filter(b=>!b.disabled);
            const at=active.indexOf(e.target);
            if(at>=0)active[(at+direction+active.length)%active.length].focus();
        };
        send.onclick=()=>{
            if(story.used!==story.hands)return;
            sheet.classList.add('sunrise');
            $('Intro').textContent='The fog holds. Rowan finds you on the quay with a pot of tea.';
            $('Terms').textContent='Choose a name to hear how the night went.';
            $('Rota').hidden=true;
            for(const b of jobs.children){
                const i=+b.value;
                b.disabled=false;
                if(!story.assigned(i))b.querySelector('em').textContent='Later';
                b.setAttribute('aria-label','Hear from '+story.errands[i].name);
            }
            read(story.first);
            const mask=story.errands.reduce((bits,_,i)=>story.assigned(i)?bits|(1<<i):bits,0);
            $('VisitLights').hidden=!(handlers.visit&&handlers.ferry?.(mask));
            dawn.hidden=false;
            dawn.focus();
        };
        function start(){
            story.reset();
            sheet.classList.remove('sunrise');
            dawn.hidden=true;
            $('Rota').hidden=false;
            $('Intro').textContent='Fog closes the river for three nights. Rowan has brought six travelers ashore. Who will you help first?';
            $('Terms').textContent=story.help+(story.reserve?'':' The tea sellers lit Kit’s path.');
            update();
        }
        $('Again').onclick=()=>{start();jobs.firstElementChild.focus()};
        $('VisitLights').onclick=()=>handlers.visit?.(7);
        $('Close').onclick=close;
        $('Back').onclick=back;
        panel.append(sheet);
        panel.scrollTop=0;
        start();
        $('Close').focus({preventScroll:true});
        return sheet;
    }
    return {ready,hands:trips,landing,open,signal};
});
