/* Hand-drawn plan studies. Broad floor, narrow bypasses, circular landmarks.
   The main stroke's endpoints anchor the entry and descent. */
(() => {
    'use strict';
    const plans = [];
    function map(name, tag, text, palette, main, bypass, sites, width = 23) {
        plans.push({ name, tag, text, palette, main, bypass, sites, width });
    }

    map('Nautilus Keep', 'Spiral', 'Wind into the shell. Break the ribs to cut back to the outer shore.', 0,
        'M28 186 C34 14 232 -20 307 94 C378 206 132 266 105 144 C83 44 262 42 257 121 Q256 176 185 127',
        'M68 81 L114 115 M172 201 L185 127 M257 121 L307 94',
        [68,81,19, 307,94,24, 172,201,18, 185,127,27]);
    map('The Drowned Harp', 'Braided', 'Each hanging bridge sounds a different note. Cross quietly on the longest string.', 1,
        'M39 53 Q125 244 216 190 Q284 152 323 44',
        'M39 53 Q161 110 323 44 M72 67 Q120 255 312 70 M112 74 Q140 185 289 116 M165 78 Q160 209 250 167 M221 69 L216 190 M270 60 L284 126',
        [39,53,23, 99,154,17, 188,198,21, 323,44,21], 18);
    map('Antler Wood', 'Branching', 'Hunt for the lost bells at the antler tips before climbing the hollow trunk.', 2,
        'M167 210 Q192 182 169 149 Q152 115 192 79 L194 30',
        'M169 149 Q90 134 48 53 M96 113 Q80 68 116 36 M77 91 L30 109 M192 79 L139 55 M169 149 Q252 148 311 63 M257 120 L254 58 M286 94 L327 133 M177 183 L288 181',
        [169,149,29, 48,53,20, 116,36,15, 311,63,20, 254,58,15, 288,181,22], 30);
    map('The Unblinking Eye', 'Arena', 'Walk the eyelids or challenge the watcher in its exposed pupil.', 3,
        'M29 120 Q178 -55 331 120',
        'M29 120 Q178 296 331 120 M58 119 L301 119 M180 33 L180 208 M123 55 Q50 125 123 185 M237 55 Q310 125 237 185',
        [29,120,21, 331,120,21, 180,120,54, 180,33,15, 180,208,15], 28);
    map('Apiary of Ash', 'Honeycomb', 'Find a way through the wax cells as smoke seals their shared edges.', 4,
        'M29 118 L74 118 L102 69 L158 69 L186 118 L242 118 L270 167 L326 167',
        'M74 118 L102 167 L158 167 L186 118 M158 69 L186 21 L242 21 L270 69 L242 118 M270 69 L326 69 L341 118 L326 167 M158 167 L186 216 L242 216 L270 167 M102 69 L71 25 M102 167 L71 211',
        [74,118,18, 186,118,24, 270,69,17, 270,167,20], 18);
    map('Saltwater Switchbacks', 'Traverse', 'Three long cliff shelves. Unfurl ropes to bypass the next exposed bend.', 5,
        'M29 199 C129 220 347 168 307 148 C249 119 31 192 51 131 C74 69 320 124 319 63 Q319 19 59 43',
        'M93 201 L107 151 M249 137 L245 96 M125 42 L143 96',
        [307,148,22, 51,131,24, 319,63,24, 159,37,17], 22);
    map('Moonflower Chapel', 'Radial', 'Follow each petal home to a shared altar. The northern bloom opens last.', 3,
        'M180 211 L180 119 L180 28',
        'M180 119 C-9 125 49 -48 180 119 C278 -45 363 117 180 119 C356 120 284 277 180 119 C91 271 4 122 180 119 M180 119 L28 119 M180 119 L332 119',
        [180,119,33, 85,61,24, 274,61,24, 85,179,24, 274,179,24], 19);
    map('The Cleaver', 'Split', 'Twin fortresses share a single exposed causeway. Lower a second bridge from behind.', 4,
        'M54 204 Q9 104 96 55 Q158 69 125 122 L235 122 Q220 178 286 192 Q346 112 290 34',
        'M54 204 Q103 143 125 122 M235 122 L290 34 M96 55 L222 56 L235 122 M60 87 L91 143 M289 148 L275 104',
        [96,55,37, 54,204,20, 125,122,24, 235,122,22, 286,192,33, 290,34,20], 20);
    map('Driftglass Delta', 'Braided', 'Keep to the river or fan out into the reeds to approach the pier unseen.', 0,
        'M23 131 Q45 185 116 122 T221 122 T334 104',
        'M68 150 C30 48 138 34 164 92 M116 122 Q110 207 194 196 T273 142 M164 92 Q188 9 255 53 T334 104 M221 122 Q255 134 255 53 M68 150 Q124 258 194 196',
        [68,150,21, 106,61,29, 194,196,22, 255,53,26, 273,142,19], 33);
    map('Pendulum Vault', 'Timing', 'Cross the swing of the great weight at the hub or outrun it along the arc.', 1,
        'M32 89 Q168 321 328 89',
        'M32 89 L180 30 L328 89 M180 30 L110 177 M180 30 L250 177 M180 30 L180 205 M80 69 Q183 191 280 69',
        [180,30,20, 180,205,24, 32,89,20, 328,89,20, 180,130,24], 31);
    map('Barrows of the Herd', 'Chain', 'An open burial ground narrows into a procession of increasingly cramped tombs.', 2,
        'M56 134 L119 64 L169 129 L212 188 L250 125 L288 70 L334 119',
        'M56 134 Q64 224 140 185 L169 129 M119 64 Q215 20 250 125',
        [56,134,49, 119,64,41, 169,129,35, 212,188,32, 250,125,26, 288,70,21, 334,119,15], 14);
    map('Coil of the Twins', 'Braided', 'Two serpents cross three times. Swap sides at the crossings to evade pursuit.', 5,
        'M25 55 C89 48 79 200 141 188 S203 35 262 46 Q308 44 332 183',
        'M25 185 C89 192 79 40 141 52 S203 205 262 194 Q308 196 332 57 M25 55 L25 185 M332 57 L332 183',
        [86,122,21, 201,120,26, 315,119,20, 141,188,21, 262,46,22], 25);
    map('The Quivering Web', 'Radial', 'Pull silk spokes to draw the sentry out of the center.', 2,
        'M38 40 L178 116 L316 196',
        'M38 40 Q181 65 199 22 Q236 77 312 50 Q287 135 316 196 Q210 162 171 213 Q125 171 43 190 Q75 106 38 40 M43 190 L312 50 M199 22 L171 213 M107 78 Q182 97 189 64 Q224 103 250 82 Q227 117 248 157 Q190 131 176 166 Q160 137 108 154 Q135 117 107 78',
        [178,116,24, 38,40,21, 316,196,20, 312,50,20, 43,190,19], 19);
    map('Frostbite Fjord', 'Traverse', 'Pick a landing in each inlet. Thin ice links neighboring headlands.', 5,
        'M27 34 L43 164 L85 106 L117 197 L162 45 L211 163 L246 92 L282 192 L327 53',
        'M43 164 L117 197 M85 106 L162 45 M211 163 L282 192 M246 92 L327 53',
        [43,164,24, 117,197,24, 162,45,25, 211,163,16, 282,192,22], 23);
    map('The Brass Lung', 'Split', 'One wing exhales steam while the other clears. Work both valves to vent the spine.', 1,
        'M180 34 L180 115 L180 206',
        'M180 115 C21 -78 -34 225 119 190 Q168 180 126 67 M180 115 C339 -78 394 225 241 190 Q192 180 234 67 M46 115 L135 130 M314 115 L225 130',
        [180,115,20, 79,88,35, 279,88,35, 93,156,34, 267,156,34], 30);
    map('Halo of Embers', 'Ring', 'A ring of kilns surrounds a bottomless pit. The wind carries sparks clockwise.', 4,
        'M180 203 C-18 203 -18 37 180 37 C258 37 323 68 323 120',
        'M323 120 Q323 203 180 203 M37 120 L26 57 M97 53 L80 23 M256 50 L273 22 M257 190 L282 215 M93 188 L70 213',
        [37,120,27, 180,37,26, 323,120,27, 180,203,26], 39);
    map('The Whale Road', 'Branching', 'Slip through the ribs for cover between charges down the spine.', 0,
        'M35 152 Q116 75 268 124 L329 158',
        'M80 123 Q29 98 65 56 M80 123 Q68 165 121 203 M121 109 Q70 68 126 29 M121 109 Q109 168 179 200 M164 106 Q134 54 189 25 M164 106 Q172 174 228 197 M211 110 Q202 54 260 43 M211 110 Q235 176 281 182 M268 124 Q265 82 327 66',
        [35,152,27, 268,124,34, 65,56,18, 228,197,18, 260,43,16], 32);
    map('Crown of Thorns', 'Gauntlet', 'Three duels on high ledges. The lower gallery lets you flank the middle champion.', 3,
        'M34 48 L101 143 L180 32 L259 143 L326 48',
        'M34 48 L74 187 Q180 224 286 187 L326 48 M74 187 L101 143 M286 187 L259 143 M180 32 L180 205',
        [34,48,21, 101,143,25, 180,32,23, 259,143,25, 326,48,21], 22);
    map('Three Sisters', 'Circuit', 'Choose the order of three shrines connected by curving pilgrimage paths.', 0,
        'M52 176 Q76 47 180 60 Q284 47 308 176',
        'M52 176 Q180 225 308 176 M52 176 L180 134 L308 176 M180 134 L180 60',
        [52,176,43, 180,60,45, 308,176,43, 180,134,18], 18);
    map('The Long Fuse', 'Timing', 'Light the powder train, then find a faster route to the sealed gate.', 4,
        'M28 65 L106 33 L76 131 L35 201 L150 163 L180 65 L251 28 L220 133 L191 204 L323 171 L309 84',
        'M28 65 L76 131 L180 65 L220 133 L309 84',
        [106,33,17, 35,201,19, 251,28,18, 191,204,18, 323,171,21], 23);
    map('Acorn Warrens', 'Branching', 'A colony of little dens hides one immense brood chamber.', 2,
        'M33 116 C95 161 151 3 212 101 Q243 172 295 135',
        'M33 116 L77 53 L124 88 M77 53 L159 32 M93 112 L115 164 L65 190 M115 164 L143 207 M212 101 L228 35 L297 50 M212 101 L190 176 L237 202 M190 176 L144 121',
        [33,116,20, 77,53,21, 159,32,18, 115,164,27, 65,190,19, 212,101,27, 228,35,17, 297,50,17, 190,176,20, 295,135,51], 18);
    map('The Sun Dial', 'Timing', 'The moving shadow is the only safe place in the open rotunda.', 1,
        'M27 168 L180 120 L329 72',
        'M37 82 L180 120 L308 187 M109 34 L180 120 L215 212 M224 29 L180 120 L106 208',
        [180,120,74, 27,168,18, 329,72,18, 109,34,17, 308,187,21], 23);
    map('Shepherd’s Crook', 'Spiral', 'Lead the flock into the sheltered curl. Open the fold from inside.', 5,
        'M29 207 C96 123 199 -17 291 60 C372 129 264 239 199 175 C160 134 221 70 249 113',
        'M71 157 L131 192 L199 175 M121 100 L95 48 L231 39 M291 60 L249 113',
        [29,207,20, 131,192,23, 95,48,23, 291,60,26, 249,113,22], 32);
    map('Twin Moons', 'Circuit', 'Mirror chambers share a narrow eclipse. Shift between them to reverse gravity.', 3,
        'M40 185 C-27 11 167 -19 180 120 C193 259 387 229 320 55',
        'M40 185 C131 258 128 157 180 120 C232 83 229 -18 320 55 M28 118 L180 120 L332 122',
        [40,185,22, 180,120,27, 320,55,22, 89,56,22, 271,184,22], 27);
    map('Choir Steps', 'Gauntlet', 'Ascend through four echoing halls with a hidden balcony above the chorus.', 1,
        'M34 193 L118 161 L199 125 L268 81 L326 36','M34 193 L38 73 L199 125 L167 30 L268 81 M38 73 L167 30',
        [34,193,26,118,161,39,199,125,43,268,81,31,326,36,22],16);
    map('Falling Stars', 'Chain', 'Navigate drifting islands by their alignment with the beacon.', 3,
        'M36 126 L102 45 L138 156 L242 61 L285 186 L330 95','M36 126 L79 193 L138 156 M102 45 L242 61 M138 156 L285 186 M242 61 L330 95',
        [36,126,25,102,45,30,138,156,43,242,61,40,285,186,23,330,95,18,79,193,18],13);
    map('Rootfall', 'Branching', 'Descend from a great stump through splitting and rejoining roots.', 2,
        'M178 43 Q162 111 247 143 T324 203','M178 43 Q96 74 30 189 M97 106 L115 199 M178 43 L296 68 L247 143 M181 96 Q122 143 202 209 M181 96 L97 106 M247 143 L202 209',
        [178,43,36,30,189,17,115,199,22,247,143,32,296,68,23],33);
    map('The Hourglass', 'Split', 'Cross the narrow throat before a flood of sand spills into the lower court.', 4,
        'M52 36 Q180 180 308 36 L52 36 L308 205 L52 205 Q180 61 308 205','M52 205 L308 36',
        [52,36,19,308,36,19,52,205,19,308,205,19,180,120,26],20);
    map('The Narrows', 'Traverse', 'A dark fissure dotted with niches to shelter from passing waves.', 0,
        'M32 69 Q84 18 79 105 T166 134 Q218 61 259 126 T326 172','M79 105 L30 142 M128 160 L93 205 M203 102 L171 44 M259 126 L298 67 M283 158 L235 203',
        [30,142,19,93,205,19,171,44,22,298,67,26,235,203,18],42);
    map('Broken Astrolabe', 'Ring', 'Turn the inner and outer arcs until the bridge aligns with the star.', 5,
        'M34 126 C37 -21 321 24 321 110 Q321 196 189 208 L189 161 Q290 157 252 99 Q224 66 139 89',
        'M34 126 Q64 200 140 206 M139 89 Q83 115 113 153 M252 99 L299 61 M113 153 L67 173 M189 161 L189 116',
        [34,126,21,321,110,18,139,89,20,189,161,16],19);
    map('Sparrow Fleet', 'Braided', 'Cross the flotilla by tightrope or fight along the decks.', 1,
        'M31 136 L113 136 L148 75 L251 75 L276 145 L329 145',
        'M31 136 L76 51 L170 51 L148 75 M113 136 L155 192 L250 192 L276 145 M251 75 L296 36 M148 75 L155 192',
        [76,51,19,296,36,21,155,192,20,276,145,24],38);
    map('Shell Game', 'Arena', 'Three connected fighting pits. Lure the burrower toward the smallest.', 4,
        'M29 116 L332 116','M98 116 Q190 298 293 116 M98 116 Q190 -60 293 116',
        [98,116,59,206,116,40,293,116,26],25);
    map('Crescent Orchard', 'Traverse', 'Follow the curved terrace and duck behind fruit trees to lose the sentries.', 2,
        'M28 89 Q187 300 332 89','M28 89 Q187 207 332 89 M86 151 L105 52 M180 194 L180 34 M264 160 L254 52',
        [105,52,29,180,34,22,254,52,29,180,194,24,28,89,20,332,89,20],28);
    map('Glacier Teeth', 'Gauntlet', 'Weave between shards or risk the collapsing ridge.', 5,
        'M35 180 L85 37 L131 199 L178 43 L223 202 L276 38 L324 189','M35 180 L107 108 L153 130 L203 100 L249 130 L324 189',
        [85,37,19,131,199,19,178,43,19,223,202,19,276,38,19],26);
    map('Silent Whirlpool', 'Spiral', 'Fight against the current to enter the quiet center from either shore.', 0,
        'M28 115 C40 -18 337 23 286 139 Q245 221 180 116','M330 112 C324 263 47 221 75 113 Q123 20 180 116',
        [28,115,21,330,112,21,180,116,28,286,139,20,75,113,22],32);
    map('The Glass Kite', 'Circuit', 'Stabilize a floating cathedral by loading the outer corners with ballast.', 3,
        'M35 197 L180 30 L325 197 L35 197 L180 121','M180 30 L180 197 M325 197 L180 121 M102 121 L258 121 M102 121 L180 197 L258 121',
        [35,197,22,180,30,20,325,197,22,180,121,30],21);

    const palettes = [
        ['#09202e','#286577','#68c7bd','#d4f8d1'],
        ['#251c22','#895037','#e2a258','#ffedab'],
        ['#0b2224','#3b7153','#94ba67','#ebf9ae'],
        ['#1f1731','#6a5083','#bc8ecb','#ffd5e3'],
        ['#2b1521','#924044','#f17b56','#ffdd99'],
        ['#0d1b34','#335789','#78b6da','#d2f9ff']
    ];
    if(typeof module!=='undefined'&&module.exports){
        module.exports=plans.map((p,i)=>({...p,id:'layout-'+String(i+1).padStart(2,'0')}));
        return;
    }
    const host=typeof window==="undefined"?globalThis:window;
    host.layoutConcepts = plans.map(({name,tag,text,palette,main,bypass,sites,width}, i) => {
        const [ink,rock,floor,light] = palettes[palette];
        const nums = main.match(/\d+/g).map(Number);
        const [x,y] = nums, [u,v] = nums.slice(-2);
        let road, track, rooms;
        function draw(c,t=0) {
            if (!road) {
                road = new Path2D(main);
                track = new Path2D(bypass);
                rooms = new Path2D();
                for (let j=0;j<sites.length;j+=3) {
                    rooms.moveTo(sites[j]+sites[j+2],sites[j+1]);
                    rooms.arc(sites[j],sites[j+1],sites[j+2],0,Math.PI*2);
                }
            }
            c.save();
            c.lineJoin = c.lineCap = 'round';
            function stroke(p,w,color) {
                c.strokeStyle=color; c.lineWidth=w; c.stroke(p);
            }
            function dot(a,b,r,color) {
                c.beginPath(); c.arc(a,b,r,0,Math.PI*2); c.fillStyle=color; c.fill();
            }
            const sky=c.createRadialGradient(180,105,5,180,112,203);
            sky.addColorStop(0,rock); sky.addColorStop(1,ink);
            c.fillStyle=sky; c.fillRect(0,0,360,240);
            let seed = 357+i;
            const rand = () => (seed = seed*16807%2147483647)/2147483647;
            for (let j=0;j<17;j++) {
                const a=rand()*360,b=rand()*240;
                for (let k=1;k<=4;k++){
                    c.beginPath(); c.ellipse(a,b,k*12,k*6,i+j,0,Math.PI*2);
                    c.strokeStyle=light+'15'; c.lineWidth=.8; c.stroke();
                }
            }
            function layer(w,color) {
                stroke(track,10+w,color); stroke(road,width+w,color);
                if(w) stroke(rooms,w,color);
                c.fillStyle=color; c.fill(rooms);
            }
            c.translate(0,4);
            layer(9,ink);
            c.translate(0,-4);
            layer(10,ink); layer(7,light); layer(5,rock);
            const land=c.createLinearGradient(0,0,75,250);
            land.addColorStop(0,light); land.addColorStop(.6,floor); land.addColorStop(1,rock);
            layer(0,land);
            for(let j=0;j<530;j++) {
                c.fillStyle=j%2?light+'44':ink+'36';
                c.fillRect(rand()*360,rand()*240,rand()*3+.6,1.2);
            }
            c.setLineDash([1,5]); stroke(track,1.6,ink+'aa');
            c.lineDashOffset=-t*6; stroke(road,2.3,ink+'ae');
            c.setLineDash([]); c.lineDashOffset=0;
            for(let j=0;j<sites.length;j+=3){
                const a=sites[j],b=sites[j+1],r=sites[j+2];
                if (Math.min(Math.hypot(x-a,y-b),Math.hypot(u-a,v-b))<21) continue;
                c.beginPath(); c.arc(a,b,r*.73,0,Math.PI*2);
                c.strokeStyle=ink+'50'; c.lineWidth=1; c.stroke();
                dot(a,b,7,ink);
                c.beginPath();
                for(let k=0;k<8;k++){
                    const s=k%2?2:6;
                    c.lineTo(a+s*Math.cos(k*Math.PI/4),b+s*Math.sin(k*Math.PI/4));
                }
                c.closePath(); c.fillStyle=light; c.fill();
            }
            dot(x,y,12,ink); dot(x,y,8,'#80ffda'); dot(x,y,4,ink);
            c.translate(u,v); c.rotate(Math.PI/4);
            c.fillStyle=ink; c.fillRect(-10,-10,20,20);
            c.fillStyle='#ffce60'; c.fillRect(-7,-7,14,14);
            c.fillStyle=ink; c.fillRect(-3,-3,6,6);
            c.restore();
        }
        return { id:'layout-'+String(i+1).padStart(2,'0'), name, tag, description:text, draw, main, bypass, sites, width };
    });
})();

