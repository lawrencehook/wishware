/* First-person dungeon prototype. Local assets; a fog-of-war minimap, no automatic route hints. */
(function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const CELL = 3.2, WALL_HEIGHT = 6, PLAYER_RADIUS = 0.32, CAMERA_RADIUS = 0.24, SIZE = 31, MOVE_SPEED = 4.4;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const position = { x: 0, z: 0 };
    const params = new URLSearchParams(location.search), warehouse = params.has('warehouse');
    let training, warehouseDoor, previewHall;
    const keys = new Set();
    let safeGraphics = false;
    let scene, renderer, camera, world, avatar, light, hemisphere, sunlight, leftLeg, rightLeg, leftArm, rightArm, walls;
    let depth = 0, deepest = 1, shopService = 'bowyer';
    const services = [
        { id: 'bowyer', name: 'Workshop', x: 3, z: 4, color: 0x87613a },
        { id: 'outfitter', name: 'Outfitter', x: 11, z: 4, color: 0x5c7758 },
        { id: 'inn', name: 'Inn', x: 3, z: 11, doorX: 5.5, color: 0x9d804e },
        { id: 'waygate', name: 'Waygate', x: 7, z: 2, doorX: 7, color: 0x577d8f }
    ];
    let saveSession = null, staleSave = false;
    let savedSignature = "", failedSignature = null, saveRetryAt = 0, lastRender = -Infinity, exploredCell = "", minimapClock = 0, nextRevealAt = 0;
    const floors = new Map();
    let maze, phase = 'ready', yaw = 0, pitch = 0, walked = 0, frameId = 0, lastTime = 0, disposed = false;
    let stick = { x: 0, y: 0 }, joystickPointer = null, orbitPointer = null, sweepTap = null, orbitX = 0, orbitY = 0;
    let wasLocked = false, lockReleasedAt = -Infinity, lockLookReadyAt = 0, lockPointerAnchor = null;
    let weaponRig, artEffects, shieldArt;
    let shotClock = -1, bowRig, bowString, nockedArrow, mantleMesh;
    let strideBlend = 0, landing = 0;
    let firePointer = null, fireX = 0, fireY = 0;
    let combat, bow, shootHeld = false, hitTime = 0, hurtTime = 0;
    let stairSeal=null, releaseSeal=null, gateNote='', lesson=null, guide=null, carving=null;
    let doorObjects = [], chestObjects = [], townDoors = [];
    let enemyObjects = new Map(), arrowObjects = new Map();
    let updateSigns=null, updateToll=null, pumpCovers=null;
    const bridgeClue = 'Claw marks circle the brass cover. The scarabs still guard the old pump line.';
    const seenCovers = new WeakSet();
    const touchDevice = window.matchMedia?.('(pointer: coarse)').matches || false;
    let wallTextures, floorTexture, roofTexture, paintTexture, paintMaterial, paintGeometry, vaultRibs;
    let marks = new Map(), paintFeedback = 0;
    // Seconds of simulation time. A queued press expires before a normal jump can land.
    const LEDGE_GRACE = .09, JUMP_BUFFER = .12;
    let ledgeTime = 0, queuedJump = 0;
    let jumpHeight = 0, verticalSpeed = 0, groundHeight = 0, townWorld = null;
    let enemyAudio = null, coach;
    let audio = null, score = null, lastStep = 0;

    function fail(message) {
        probe?.stop(message);
        phase = 'error'; clearInput(); releaseMouse(); cancelAnimationFrame(frameId);
        $('errorText').textContent = message; $('error').classList.remove('hidden');
        $('menu').classList.add('hidden'); $('pause').classList.add('hidden'); $('spray').classList.add('hidden'); $('touchControls').classList.add('hidden');
    }
    function randomSeed() {
        return window.crypto?.getRandomValues ? crypto.getRandomValues(new Uint32Array(1))[0].toString(36) : Date.now().toString(36);
    }
    function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
        const object = new THREE.Mesh(geometry, material);
        object.position.set(x, y, z); object.castShadow = true; object.receiveShadow = true;
        parent.add(object); return object;
    }
    // A single simulation clock drives the sky, pennants, light spill and motes.
    // The frame loop advances it only during active play without reduced motion.
    const breeze = { value: 0 };
    function animateEnvironment(dt) {
        breeze.value += dt;
    }
    function scatterMotes() {
        if (reducedMotion) return;
        const town = depth === 0, rng = MazeWorld.random(maze.seed + '-motes');
        const coords = [], phases = [];
        function mote(x, y, z) {
            coords.push(x, y, z);
            phases.push(rng() * Math.PI * 2);
        }
        if (town) {
            // Gold flecks gather at hedges and water, away from the sight line.
            for (const [x, z, radius] of [[18.56, 20.48, 2], [17, 26.2, 3], [26.8, 29.3, 2],
                [27, 12, 2.6], [20, 11, 1.2], [23, 7.7, 2.6], [26, 20, 1.7], [20, 38, 1.7], [50, 24, 4], [25, 48, 4], [47, 45, 5], [53, 13, 3], [33, 54, 3]]) {
                for (let i = 0; i < 12; i++) {
                    const a = rng() * 6.283, r = radius * Math.sqrt(rng());
                    mote(x + r * Math.sin(a), 0.39 + rng() * 1.7, z + r * Math.cos(a));
                }
            }
        } else {
            // Dust stays on walkable tiles. A fragment's depth test prevents
            // adjacent rooms from bleeding through the walls.
            for (const room of maze.rooms) {
                for (const [x, z] of room.cells) {
                    for (let i = 0; i < 2; i++) {
                        mote(x * CELL + rng() * 2 - 1, 0.65 + rng() * 4, z * CELL + rng() * 2 - 1);
                    }
                }
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
        geometry.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1));
        const material = new THREE.ShaderMaterial({
            uniforms: { clockTime: breeze, garden: { value: town ? 1 : 0 } },
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            vertexShader: `uniform float clockTime, garden;
                attribute float phase;
                varying float strength;
                void main() {
                    float t = clockTime * (.62 + .16 * sin(phase)) + phase;
                    vec3 p = position + vec3(.35*sin(t), .25*sin(1.33*t), .23*cos(.81*t));
                    vec4 eye = modelViewMatrix * vec4(p,1.);
                    float d = max(.1,-eye.z);
                    float pulse = .55 + .45 * sin(t*2.4 + phase);
                    strength = smoothstep(.55,1.75,d) * (1. - smoothstep(8.,19.,d)) *
                        mix(.34, .9, garden) * pulse;
                    gl_PointSize = clamp(mix(17.,46.,garden)/d, 1.5, 13.);
                    gl_Position = projectionMatrix * eye;
                }`,
            fragmentShader: `uniform float garden;
                varying float strength;
                void main() {
                    float r = length(gl_PointCoord - .5) * 2.;
                    float glow = .33 * (1. - smoothstep(.0,1.,r)) + .67 * (1. - smoothstep(.1,.42,r));
                    gl_FragColor = vec4(mix(vec3(.89,.81,.65),vec3(1.,.77,.24),garden),strength * glow);
                }`
        });
        const motes = new THREE.Points(geometry, material);
        motes.name = town ? 'Orchard fireflies' : 'Drifting dust';
        world.add(motes);
    }
    // Both gate pennants share the same cloth, with independent gust phases
    // supplied by their positions. Their stitched tops stay fixed to the bar.
    function hangPennants(exit) {
        const material = new THREE.ShaderMaterial({
            uniforms: { clockTime: breeze }, side: THREE.DoubleSide,
            vertexShader: `uniform float clockTime;
                varying vec2 v;
                varying float fold;
                void main() {
                    v = uv;
                    float freeEnd = 1. - v.y;
                    float t = clockTime * 2.2 + position.x * 3.5;
                    fold = sin(freeEnd * 7. - t + v.x);
                    vec3 p = position;
                    p.z += freeEnd * (.125 * fold + .035 * sin(12.*v.x + clockTime));
                    p.x += freeEnd * .085 * sin(t*.45 - freeEnd*2.);
                    p.y += .28 * max(0.,1.-abs(v.x-.5)*2.) * max(0.,1.-v.y*6.);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
                }`,
            fragmentShader: `varying vec2 v;
                varying float fold;
                void main() {
                    float edge = min(v.x, 1.-v.x);
                    vec2 glyph = abs((v - vec2(.5,.57)) * vec2(1.,3.95));
                    float diamond = glyph.x + glyph.y;
                    bool border = (edge > .045 && edge < .086) || (v.y < .055 && v.y > .025);
                    vec3 col = vec3(.62,.15,.14) + vec3(.13,.052,.024) * fold;
                    if (border || (diamond > .18 && diamond < .31)) col = vec3(1.,.72,.31);
                    if (diamond < .125) col = vec3(.52,1.,.88);
                    gl_FragColor = vec4(col * (.93 + .07 * fold),1.);
                }`
        });
        for (const side of [-1, 1]) {
            const cloth = new THREE.PlaneGeometry(0.66, 2.43, 8, 16);
            cloth.translate(side * 2.67, 4.44, 0.01);
            const object = mesh(cloth, material, exit);
            object.name = 'Bellwick pennant';
            object.userData.noBatch = true;
            object.castShadow = false;
        }
    }
    // Bake fixed details before adding chests and actors. Hinges keep their own
    // transforms and the stone batches keep their original spray instance IDs.
    function batchArchitecture(parent = world) {
        const hinges = new Set([...doorObjects, ...townDoors].map(d => d.hinge));
        const solid = new Set(walls), batches = new Map();
        function collect(object) {
            if (hinges.has(object) && object !== parent) return;
            if (object.isGroup) return object.children.forEach(collect);
            if (!object.isMesh || object.isInstancedMesh || object.userData.noBatch) return;
            // Additive halos and identical flat-tinted glazing need no sorting
            // against other copies of the same material.
            if (object.material.transparent && object.material.blending !== THREE.AdditiveBlending &&
                !object.material.userData.glazing) return;
            const geometry = object.geometry, box = geometry.type === 'BoxGeometry';
            if (!box && !['SphereGeometry', 'ConeGeometry', 'CylinderGeometry', 'PlaneGeometry', 'TorusGeometry'].includes(geometry.type)) return;
            const shape = box ? 'box' : geometry.type + JSON.stringify(geometry.parameters);
            const key = [object.material.id, shape, solid.has(object), object.castShadow].join(':');
            if (!batches.has(key)) batches.set(key, []);
            batches.get(key).push(object);
        }
        if (parent === world) world.updateMatrixWorld(true);
        collect(parent);
        // Keep hardware in hinge space so a door still swings as a unit.
        const inverse = new THREE.Matrix4().copy(parent.matrixWorld).invert();
        const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
        for (const objects of batches.values()) {
            if (objects.length < 2) continue;
            const first = objects[0], box = first.geometry.type === 'BoxGeometry';
            const batch = new THREE.InstancedMesh(box ? new THREE.BoxGeometry() : first.geometry, first.material, objects.length);
            batch.castShadow = first.castShadow; batch.receiveShadow = first.receiveShadow;
            objects.forEach((object, i) => {
                matrix.multiplyMatrices(inverse, object.matrixWorld);
                if (box) {
                    const { width, height, depth } = object.geometry.parameters;
                    matrix.scale(scale.set(width, height, depth));
                }
                batch.setMatrixAt(i, matrix);
                object.parent.remove(object);
                solid.delete(object);
            });
            if (walls.includes(first)) solid.add(batch);
            parent.add(batch);
        }
        walls = [...solid];
        if (parent === world) for (const door of townDoors) batchArchitecture(door.hinge);
    }
    let woodTexture, plasterTexture, turfTexture;
    // One atlas tile per finish, shared across visits. The seams, beveled edges,
    // pigment and timber grain are baked on the CPU once rather than per frame.
    // Tapered scumbles follow the mineral grain. Wrap individual dabs
    // around the edges of the tile so the washes have no visible border.
    function glazeMasonry(data,size,rng) {
        for (let i=0; i<860; i++) {
            const x = Math.floor(rng()*size), y = Math.floor(rng()*size);
            const width = 3+Math.floor(rng()*18), height=1+Math.floor(rng()*3);
            const angle = 0.23*Math.sin(y*0.126)+rng()*0.29-0.15;
            const pigment = rng()<.54 ? [32,21,4] : [-31,-17,-5];
            const lift = rng()*22-11;
            const streak = Math.floor(height*rng());
            for(let u=-width;u<=width;u++) {
                const taper = 1-u*u/(width*width);
                const v0 = y+Math.round(angle*u);
                for(let v=-height;v<=height;v++) {
                    if(Math.abs(v)>taper*height+0.4) continue;
                    const at=3*(((v0+v+size)%size)*size+(x+u+size)%size);
                    const pressure = taper * (v===streak ? 0.45 : 0.23) * (0.78+rng()*0.22);
                    for(let c=0;c<3;c++) data[at+c]+=(pigment[c]+lift)*pressure;
                }
            }
        }
    }
    function finishTexture(kind, variant = 0) {
        const size = 256, data = new Uint8ClampedArray(size * size * 3);
        const rng = MazeWorld.random(kind + variant), grain = Array.from({ length: 256 }, () => rng() - 0.5);
        const wood = kind === 'oak', tile = kind === 'shingle', floor = kind === 'flagstone';
        const stone = floor || kind === 'masonry';
        const rows = floor ? 4 : tile ? 8 : [6, 7, 5][variant], cols = floor ? 4 : tile ? 6 : variant === 1 ? 3 : 2;
        const h = size / rows, w = size / cols;
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
            const cloud = Math.sin(x * 0.049 + Math.sin(y * 0.074) * 2) * Math.cos(y * 0.098);
            // Smooth variations in grain direction avoid pixel-sized flecks
            // shimmering across the stone as the camera moves past a wall.
            const noise = stone ? 0.32 * Math.sin(x * 0.17 + cloud * 3) * Math.cos(y * 0.24) : rng() - 0.5;
            let shade = 189 + noise * (stone ? 12 : 29) + cloud * 12, moss = 0;
            if (wood) {
                const u = x + Math.sin(y * 0.049) * 1.1 + Math.sin(y * 0.098 + x * 0.08) * 1.6;
                shade += grain[Math.round(u) & 255] * 56 + Math.sin(u * 1.2) * 14;
                shade += (x % 32 < 2 ? -117 : x % 32 < 4 ? 31 : grain[x >> 5] * 36);
            } else if (kind === 'grass') {
                shade += noise * 49 + 21 * Math.cos(x * 0.12 + y * 0.17);
            } else if (kind !== 'plaster') {
                const row = Math.floor(y / h);
                const offset = size + x + (row % 2) * w * 0.5 + (tile ? 0 : grain[row] * w * 0.22 + cloud * 1.4);
                const col = Math.floor(offset / w) % cols;
                const u = offset % w, v = y % h;
                const edge = Math.min(u, w - u, v, h - v) + noise * 1.7;
                const seam = tile ? 1 : 1.6;
                const chip = Math.min(u, w - u) + Math.min(v, h - v) < 6 + noise * 4;
                const block = grain[row * cols + col];
                shade += block * (tile ? 94 : 72);
                if (!tile) {
                    // Mineral strata and hairline fractures in the diffuse map.
                    const strata = v + u * block * 0.43 + cloud * 4 + noise * 1.4;
                    shade += Math.sin(strata * 0.28) * 5;
                    const split = Math.abs(u - w * (0.5 + block * 0.6) + cloud * 5 + Math.sin(v * 0.56) + noise);
                    if (block < 0.07 && v < h * (0.47 - block)) {
                        shade *= 0.59 + 0.41 * Math.min(1, split / 1.7);
                    }
                    shade -= Math.max(0, 7 - edge) * 3;
                }
                if (edge < seam || chip) shade *= tile ? 0.31 : 0.54;
                else if (edge < seam + 2) shade += (u < 4 || v < 4 ? 35 : -41) * (tile ? 1 : 0.51);
                if (tile) shade *= 0.58 + 0.56 * v / h;
                if (kind === 'masonry') {
                    const seep = Math.sin(x * 0.15) * 7 + noise * 8 + cloud * 27;
                    moss = Math.max(0, (variant === 2 ? 49 : 24) - y * 0.34 + seep);
                    shade -= moss * 0.38;
                }
            }
            const i = (y * size + x) * 3;
            data[i] = shade - moss; data[i + 1] = shade - moss * 0.24; data[i + 2] = shade - moss * 0.65;
        }
        if (kind === 'masonry') glazeMasonry(data,size,rng);
        const texture = new THREE.DataTexture(new Uint8Array(data.buffer), size, size, THREE.RGBFormat);
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipMapLinearFilter;
        texture.generateMipmaps = true; texture.anisotropy = 4; texture.needsUpdate = true;
        return texture;
    }
    function init() {
        if (!window.GroundWarnings || !window.TollBell || (homeRun && !window.HomecomingRun) || (detourRun && !window.DetourRun) || !window.TreasureChest || !window.DiscoveryModel || !window.CombatCoach || !window.VillageLedger || !window.VillagePanel || !window.DistrictBook || !window.DeepRoutes || !window.HeritageTown || !window.KingdomStory || !window.Warehouse || !window.FieldModels || !window.DungeonPatterns || !window.Arts || !window.Interiors || !window.Requests || !window.Trail || !window.THREE || !window.MazeWorld || !window.TownWorld || !window.DungeonCombat || !window.DungeonProgress || !window.EnemyAudio || !window.Campaign || !window.Villagers || !window.Refuge) return fail('Game files could not load. Reload to try again.');
        coach = CombatCoach.create($('threatCue'));
        $('testMode').classList.toggle('hidden', !playtest);
        if (visit) $('testMode').innerHTML='First visit '+visit+' · Milestone times saved locally for 30 minutes · <a href="design/#test">View results</a>';
        $('resetProgress').classList.toggle('hidden', playtest || warehouse);
        if (!reducedMotion) for (let i = 0; i < 28; i++) {
            const mote = document.createElement('i');
            mote.style.cssText = 'left:' + (12 + Math.random()*85) + '%;top:' + (25 + Math.random()*75) +
                '%;animation-delay:-' + Math.random()*14 + 's;animation-duration:' + (6 + Math.random()*10) + 's';
            document.querySelector('.fireflies').appendChild(mote);
        }
        try {
            try { $('lightGraphics').checked = localStorage.getItem('bellwick-performance') === 'on'; } catch (_) {}
            renderer = new THREE.WebGLRenderer({ canvas: $('world'), antialias: !$('lightGraphics').checked, powerPreference: 'high-performance' });
            try { $('painting').checked = localStorage.getItem('bellwick-paint') !== 'off'; } catch (_) {}
            renderer.outputEncoding = THREE.sRGBEncoding;
            renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
            scene = new THREE.Scene(); scene.background = new THREE.Color(0x687173);
            scene.fog = new THREE.Fog(0x687173, 10, 36);
            camera = new THREE.PerspectiveCamera(68, 1, 0.06, 80);
            hemisphere = new THREE.HemisphereLight(0xc2c6c8, 0x50504d, 0.68); scene.add(hemisphere);
            sunlight = new THREE.DirectionalLight(0xc6c9c8, 0.55); sunlight.position.set(3, 12, 5); scene.add(sunlight); scene.add(sunlight.target);
            if (renderer.shadowMap) { renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
            sunlight.shadow.mapSize.set(2048, 2048); sunlight.shadow.camera.left = -35; sunlight.shadow.camera.right = 35;
            sunlight.shadow.camera.top = 35; sunlight.shadow.camera.bottom = -35; sunlight.shadow.camera.far = 140;
            sunlight.shadow.bias = -0.0003; sunlight.shadow.normalBias = 0.035;
            // A single moving pool of light keeps nearby faces readable.
            light = new THREE.PointLight(0xffbe7d, 0.6, 10, 1.2); scene.add(light);
            wallTextures = [0, 1, 2].map(i => finishTexture('masonry', i));
            floorTexture = finishTexture('flagstone');
            roofTexture = finishTexture('shingle'); roofTexture.repeat.set(3, 2);
            plasterTexture = finishTexture('plaster');
            woodTexture = finishTexture('oak'); turfTexture = finishTexture('grass');
            createPaint();
            createPlayer(); createBow();
            weaponRig = new THREE.Group(); weaponRig.position.y = -1.6;
            scene.add(camera); camera.add(weaponRig); artEffects = Arts.visuals(camera,scene);
            weaponRig.add(leftArm, rightArm, bow); avatar.visible = false;
            // A first-person rig moves with the camera and has no world-space shadow.
            weaponRig.traverse(part => { part.castShadow = false; });
            if (warehouse) buildWarehouse();
            else {
                if (takeover)depth=takeover.run.depth;
                else if (fieldPreview)depth=fieldPreview.depth;
                else if (openingFloor || surveyFloor) depth = openingFloor || surveyFloor;
                const practice = createMaze(SIZE, takeover?.run.maze.seed||randomSeed());
                if(takeover){
                    const t=takeover,sec=Math.floor(t.time);
                    $('menu').classList.remove('titleScene');
                    $('menu').classList.add('takeScene');
                    $('menuTitle').textContent='Floor '+depth+' · '+maze.layout;
                    $('menuCopy').textContent=t.action+(t.target?' · '+t.target:'')+' · '+combat.health+' / '+combat.maxHealth+' HP · '+
                        DungeonCombat.BOWS[combat.bowStyle].name+' +'+combat.bowLevel;
                    const back=document.createElement('a');
                    back.href=t.viewer;back.textContent='Watch approach';
                    const lab=document.createElement('a');
                    lab.href='overview.html';lab.target='_top';lab.textContent='Overview';
                    $('testMode').replaceChildren('Seed '+t.seed+' · Trip '+t.trip+' · '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+' · Temporary run · ',back,' · ',lab);
                    $('play').textContent='Take over';
                    if(params.get('approach')==='den'){
                        $('menuTitle').textContent='Floor 8 · The listening den';
                        $('menuCopy').textContent=touchDevice
                            ? 'Step forward and tap Open door. When the ears glow, tap Use fan and drag down on Fire to aim at the lead mouse.'
                            : 'Step forward and press F. When the ears glow, press X for a fan. Aim low at the lead mouse.';
                        $('play').textContent='Approach the den';
                    }
                    drill?.ready();
                    prepareMirror();
                }
                if (fieldPreview) {
                    const note=fieldPreview.retry?' · Reroll '+fieldPreview.retry:'';
                    $('testMode').innerHTML='Temporary Ranger · <a href="campaign-trials.html">← Campaign trials</a>';
                    $('menuCopy').textContent='Seed '+fieldPreview.seed+note+' · '+DungeonCombat.BOWS[combat.bowStyle].name+' +'+combat.bowLevel+
                        ' · '+combat.health+' / '+combat.maxHealth+' HP. Start at the stairs with the Ranger’s equipment and injuries. Enemies and chests reset.';
                    $('play').textContent='Play floor '+depth;
                }
                if(villageCopy){
                    $('villagePanel').classList.add('villageCopy');
                    $('testMode').innerHTML='Temporary copy · <a href="overview.html">← Overview</a>';
                    $('play').textContent='Open the ledger';
                    const town=VillageLedger.settle(combat.heritage);
                    const summary=town.day?'Day '+town.day+' · '+town.population+' residents · '+town.gdp.toFixed(1)+' GDP/day. ':
                        'No projects built yet. ';
                    $('menuCopy').textContent=summary+'Try changes in this copy of Bellwick. Your saved village will stay as it is.';
                }
                if (districtPreview || surveyFloor) {
                    $('testMode').innerHTML='Temporary hero · <a href="jumps.html">← Playtest shortcuts</a>';
                    $('play').textContent=surveyFloor?'Survey floor '+surveyFloor:'Visit the council';
                    if(returningPreview)$('testMode').firstChild.textContent='Balanced · Seed 16 · Rested after floor 15 · ';
                    const task=districtTask();
                    writeLabel('menuCopy',surveyFloor?'Collect two pages on different floors. Open a chest or defeat a guardian for each page. H for a trail.':
                        task.goal+' · '+task.hint);
                }
                if (roomPreview()) {
                    const bakery=combat.heritage.council[0]==='0';
                    $('play').textContent=bakery?'Visit the bakery':'Visit the sawmill';
                    $('menuCopy').textContent='One room above your shop. Spend '+BellwickEconomy.roomCost+' private gold on a '+
                        (bakery?'brick oven':'seasoning kiln')+' or give Wren’s family a home.';
                    $('testMode').querySelector('a').href='jumps.html#room';
                    const study=document.createElement('a');
                    study.href='economy.html?study=room&built='+VillageLedger.choices(combat.heritage).join('')+'&yard='+(bakery?'bakery':'mill');
                    study.textContent='Compare 100 villages';
                    $('testMode').append(' · ',study);
                } else if (ferryPreview) {
                    $('play').textContent='Help Rowan';
                    $('menuCopy').textContent='The late ferry · Six travelers are stranded. Choose who goes out to help before dawn.';
                    if(roomTrial){
                        const back=$('testMode').querySelector('a');
                        back.href=roomTrial.study;
                        back.textContent='← Compare 100 villages';
                        $('menuCopy').textContent=roomTrial.name+' on day 180. Two months later, bread stores decide who can join you at the late ferry.';
                    }
                } else if (ticketVillage && !wellPreview) {
                    $('play').textContent='Visit the Square';
                    $('menuCopy').textContent=squareInvitation;
                }
                if (workshopPreview) {
                    $('testMode').innerHTML='Temporary Ranger · <a href="jumps.html">← Playtest shortcuts</a>';
                    $('menuCopy').textContent='Rested at floor 15 with '+combat.coins.toLocaleString('en-US')+' coins. Preview damage and health together before you buy.';
                    $('play').textContent='Plan workshop upgrades';
                }
                if (homecoming) {
                    $('testMode').textContent = 'Temporary village · Your save is untouched';
                    $('menuCopy').textContent = VillageLedger.pending(combat.heritage) >= 0
                        ? 'You’re back from the buried city. Decide how Bellwick will use what you found.'
                        : 'Explore your rebuilt village. Press H to visit a project.';
                    $('play').textContent = 'Enter Bellwick';
                }
                if (innPreview) {
                    $('play').textContent = innPreview==='loft'?'Visit the loft':innPreview==='door'?'Walk inside':'Rest by the fire';
                    $('testMode').innerHTML='Temporary village · <a href="jumps.html#inn">← Playtest shortcuts</a>';
                    $('menuCopy').textContent=innPreview==='hearth'?'Tansy saved you a place by the fire. Rest here to heal for free.':
                        innPreview==='loft'?'The steps down to the hearth are at the far end of the loft.':'Step inside. Look for the hearth on the right and the stairs at the back.';
                }
                if(familyPreview){
                    $('play').textContent='Meet the family';
                    $('testMode').innerHTML='Temporary village · <a href="jumps.html">← Playtest shortcuts</a>';
                    $('menuCopy').textContent='The road is clear. Two children ran out of their shoes when they saw who stepped through the Waygate.';
                }
                if(shelterPreview){
                    $('play').textContent=marksPreview?'Choose a keepsake':shelterPreview==='market'?'Visit the apple stall':'Visit the refuge';
                    $('testMode').innerHTML='Temporary village · <a href="jumps.html">← Playtest shortcuts</a>';
                    $('menuCopy').textContent=marksPreview?
                        'Floor 13 · Choose what Ada will hang at the apple stall. At the forge, Kit and Tansy have plans for your dawn ticket.':
                        shelterPreview==='market'?
                        'The trader’s girl offered Kit an apple for a map. Watch for the green coat and the red cap.':
                        'There are beds for everyone tonight. The girl from the apple stall has something to show Kit.';
                }
                if(wellPreview){
                    const side=VillageLedger.choices(combat.heritage)[0];
                    $('play').textContent='Visit the well';
                    $('testMode').innerHTML='Temporary village · <a href="jumps.html#well">← Compare the well</a>';
                    $('menuCopy').textContent=birdStory.rescued?'The bird you freed has found the well. Whistle to Pip and listen for an answer.':
                        ticketVillage?'Eight works finished. Read the last ticket at the well. Both futures are yours to revisit.':
                        side===0?'The cistern is full. Kit can unpack.':
                        side===1?'The wheel is turning again. Two miners take the dawn shift.':
                        homecoming?'You brought the pump home. Hear Kit and Tansy out, then press H to put the pump to work.':
                        'The well ran dry. Take the teal Waygate to floor 1 and find the brass pump.';
                }
                if (openingFloor) {
                    $('play').textContent = 'Enter floor ' + depth;
                    $('menuCopy').textContent = MazeWorld.theme(depth).name + ' · ' + maze.layout + ' · ' + Campaign.journal(depth);
                    if (bridgePreview) {
                        $('play').textContent = 'Cross the west bridge';
                        $('menuCopy').textContent = 'The pump line runs under the bridge. A lookout can call the patrolling scarab. Take cover or step to the side when the stone cracks.';
                    }
                    if (bellPreview) {
                        $('play').textContent = 'Face Bronze Toll';
                        $('menuCopy').textContent = 'The bell marks the ground at your feet. Step out of the ring, shoot the keeper in the head or press R to send the sound back.';
                    }
                    if (liftPreview && lift) {
                        $('play').textContent = 'Find the old freight lift';
                        $('menuCopy').textContent = 'Follow the lamplight. Read the brass plate, then take the lift back to the arrival stairs.';
                    }
                    if (findPreview) {
                        $('play').textContent = 'Inspect the chest';
                        $('menuCopy').textContent = 'Floor ' + depth + ' · F to claim the ' + VillagePanel.names[depth-1].toLowerCase() + ', H to trace the way home. Enemies are active.';
                    }
                    $('testMode').innerHTML = params.get('boss')==='off'
                        ? 'No guardian · <a href="dungeon-trials.html?boss=off">← Dungeon trials</a>'
                        : 'Temporary hero · <a href="opening.html">← Opening storyboard</a>';
                    if(carvingPreview){
                        const count=RoofCarving.record(combat.heritage).count;
                        $('play').textContent='See the hundred roofs';
                        $('menuCopy').textContent=count+' lit windows · '+(restoredCity?'Every house in the carving shines. Bellwick has finished all eight projects.':
                            repaired?'The cistern runs again. Eleven more lights answer from across the river.':
                            'Only twelve windows glow. The brass pipe beneath the bell runs further into the vaults.');
                        $('testMode').innerHTML='Temporary hero · <a href="lighting.html?study=stone'+(repaired?'&amp;restored=1':'')+'#mural">← Waterworks</a>';
                    }
                    if(depth===1 && params.get('moment')==='kingfisher' && fisher){
                        $('play').textContent='Visit the spillway';
                        $('menuCopy').textContent='A flash of blue behind the grate. A call from the far end of the pipe.';
                        $('testMode').innerHTML='Temporary hero · <a href="jumps.html#kingfisher">← The kingfisher</a>';
                    }
                    if(stationPreview){
                        $('play').textContent=repaired?'Inspect the repairs':'Visit the waterworks';
                        $('menuCopy').textContent=repaired?'The public cistern is full. Follow the water from the valves to the chest fittings.':
                            'The pipes ran dry. Find the brass pump in a chest and lead the water back to Bellwick.';
                        if(params.get('moment')==='drum'){
                            const pressure=millPreview?'The mill wheel turns.':repaired?'Cistern water fills the gauge.':'The needle sits at empty.';
                            $('menuCopy').textContent=pressure+' Take either bank. The brass drum can shield you from the guardian’s echo.';
                        }
                        $('testMode').innerHTML='Temporary hero · <a href="lighting.html?study=stone'+(repaired?'&amp;restored=1':'')+'#'+params.get('moment')+'">← Waterworks</a>';
                    }
                    if (params.get('moment')==='door' && depth<=3 && maze.doors.length) {
                        $('play').textContent='Visit the gallery';
                        $('menuCopy').textContent=touchDevice?'Walk to the carved door and tap Open door.':'Walk to the carved door. Press F by the latch to open or close it.';
                        $('testMode').innerHTML='Temporary hero · <a href="lighting.html?study=stone#door'+depth+'">Compare gallery doors</a>';
                    }
                    if(lesson?.id==='seal'&&combat.gate){
                        $('play').textContent=combat.gate.kind==='sweep'?'Cut the thorn knot':'Ring the silent bell';
                        $('menuCopy').textContent=combat.gate.hint+'. Once the way opens, use F to descend.';
                        $('testMode').innerHTML='Temporary hero · <a href="jumps.html">← Playtest shortcuts</a>';
                    }else if(lesson?.id==='return'){
                        $('play').textContent='Find the way home';
                        $('menuCopy').textContent='Follow the pale stripes. Use F at the return stairs to go back to Bellwick.';
                    }
                    if (practice) {
                        $('play').textContent = practice.title;
                        $('menuCopy').textContent = practice.hint;
                        $('testMode').innerHTML = 'Floor ' + depth + ' · Temporary hero · ' + (lesson.id==='fan'
                            ? '<a href="decisions.html#arrow-study">← Arrow modes</a>' : '<a href="tells.html?rank=1">← Attack tells</a>');
                    }
                }
            }
            if (touchDevice) writeLabel('menuCopy',$('menuCopy').textContent);
            resize();
            if (lightStudy?.sheet) {
                // Same opening charge, 0.4 seconds into the encounter. The
                // playable link always starts before the warning.
                if (bridgePreview && params.get('tell')==='charge') {
                    for (let i=0;i<12;i++) combat.update(1/30,position);
                    syncCombat();
                }
                lightStudy.capture(drawWorld,style=>{
                    combat.bowStyle=style;
                    shotClock=params.get('draw')==='aim'?.16:-1;
                    poseBow(shotClock<0?0:Math.sin(shotClock/.18*Math.PI/2),shotClock>=0);
                });
                return;
            }
            bindControls();
            $('play').disabled=false;
            if (probe) {
                document.body.classList.add('benchmark');
                document.addEventListener('visibilitychange',()=>{ if (document.hidden) probe.stop('Tab hidden. Repeat the run in the foreground.'); });
                if (probe.key==='market') {
                    moveToSite({x:24.4,z:35.2}); yaw=Math.PI/2; pitch=0;
                    start();
                } else $('pilotRate').value='4';
            }
            if(pilotMode)watchTrial();
            lastTime = performance.now(); frameId = requestAnimationFrame(frame);
        } catch (error) {
            console.error('Maze initialization failed:', error);
            fail('WebGL is required. Enable hardware acceleration in your browser, then reload.');
        }
    }
    function createPlayer() {
        avatar = new THREE.Group(); avatar.name = 'Weathered ranger'; scene.add(avatar);
        const cloth = new THREE.MeshStandardMaterial({ color: 0x53594c, roughness: 1 });
        const edging = new THREE.MeshStandardMaterial({ color: 0x777767, roughness: 1 });
        const dark = new THREE.MeshStandardMaterial({ color: 0x292d29, roughness: 1 });
        const leather = new THREE.MeshStandardMaterial({ color: 0x493c30, roughness: 0.94 });
        const skin = new THREE.MeshStandardMaterial({ color: 0x998577, roughness: 1 });
        const iron = new THREE.MeshStandardMaterial({ color: 0x79776b, roughness: 0.68, metalness: 0.45 });
        function ellipsoid(parent, material, x, y, z, sx, sy, sz) {
            const part = mesh(new THREE.SphereGeometry(1, 12, 10), material, parent, x, y, z);
            part.scale.set(sx, sy, sz); return part;
        }
        function segment(parent, material, from, to, top, bottom) {
            const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to), delta = end.clone().sub(start);
            const part = mesh(new THREE.CylinderGeometry(top, bottom, delta.length(), 10), material, parent);
            part.position.copy(start.add(end).multiplyScalar(0.5));
            part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
            return part;
        }
        // Tapered layers give the torso shoulders and a waist without a box silhouette.
        const tunic = mesh(new THREE.CylinderGeometry(0.255, 0.19, 0.51, 12), cloth, avatar, 0, 1.09, 0);
        tunic.scale.z = 0.64;
        ellipsoid(avatar, dark, 0, 0.76, 0, 0.19, 0.15, 0.135);
        const hem = mesh(new THREE.CylinderGeometry(0.19, 0.245, 0.23, 12, 1, true), cloth, avatar, 0, 0.76, 0);
        hem.scale.z = 0.7;
        const belt = mesh(new THREE.CylinderGeometry(0.199, 0.203, 0.065, 12), leather, avatar, 0, 0.91, 0);
        belt.scale.z = 0.7;
        mesh(new THREE.BoxGeometry(0.07, 0.055, 0.025), iron, avatar, 0, 0.91, -0.145);
        ellipsoid(avatar, leather, -0.205, 0.83, 0.025, 0.075, 0.1, 0.065);
        mesh(new THREE.BoxGeometry(0.115, 0.045, 0.11), leather, avatar, -0.205, 0.91, 0.025);

        // A close hood frames a recessed face; the back remains recognizable in third person.
        ellipsoid(avatar, skin, 0, 1.53, -0.035, 0.117, 0.155, 0.112);
        const hood = mesh(new THREE.SphereGeometry(1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.77), cloth, avatar, 0, 1.56, 0.008);
        hood.scale.set(0.17, 0.2, 0.16); hood.rotation.x = Math.PI / 2;
        ellipsoid(avatar, dark, 0, 1.565, -0.139, 0.107, 0.1, 0.015);
        ellipsoid(avatar, skin, 0, 1.495, -0.133, 0.078, 0.066, 0.032);
        ellipsoid(avatar, skin, 0, 1.535, -0.163, 0.024, 0.034, 0.028);
        const collar = mesh(new THREE.TorusGeometry(0.105, 0.044, 6, 16), dark, avatar, 0, 1.37, 0);
        collar.rotation.x = Math.PI / 2;
        // Short, irregular shoulder mantle with an open front and a weathered hem.
        const mantleGeometry = new THREE.CylinderGeometry(0.12, 0.325, 0.32, 16, 3, true, 0.48, Math.PI * 2 - 0.96);
        const vertices = mantleGeometry.attributes.position;
        for (let i = 0; i < vertices.count; i++) {
            vertices.setZ(i, vertices.getZ(i) * 0.66);
            if (vertices.getY(i) < -0.15) vertices.setY(i, vertices.getY(i) + Math.sin(i * 2.7) * 0.018);
        }
        mantleGeometry.computeVertexNormals();
        const mantleMaterial = cloth.clone(); mantleMaterial.side = THREE.DoubleSide;
        const mantle = mesh(mantleGeometry, mantleMaterial, avatar, 0, 1.22, 0.018); mantle.rotation.y = Math.PI; mantleMesh = mantle;
        mesh(new THREE.SphereGeometry(0.024, 8, 6), iron, avatar, -0.12, 1.31, -0.13);

        function leg(x) {
            const joint = new THREE.Group(); joint.position.set(x, 0.73, 0); avatar.add(joint);
            segment(joint, dark, [0, -0.02, 0], [0, -0.32, 0.015], 0.073, 0.087);
            const knee = new THREE.Group(); knee.position.set(0, -0.32, 0.015); joint.add(knee); joint.userData.knee = knee;
            ellipsoid(knee, leather, 0, 0, -0.045, 0.074, 0.077, 0.056);
            segment(knee, leather, [0, -0.03, 0], [0, -0.3, -0.015], 0.064, 0.079);
            ellipsoid(knee, leather, 0, -0.345, -0.057, 0.079, 0.065, 0.135);
            mesh(new THREE.BoxGeometry(0.15, 0.025, 0.245), dark, knee, 0, -0.4, -0.055);
            for (const y of [-0.09, -0.23]) {
                const strap = mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.026, 10), edging, knee, 0, y, 0);
                strap.scale.z = 0.92;
            }
            return joint;
        }
        leftLeg = leg(-0.105); rightLeg = leg(0.105);
        function arm(x, bowHand) {
            const joint = new THREE.Group(); joint.position.set(x, 1.3, 0); avatar.add(joint);
            const elbow = [0, -0.23, bowHand ? -0.06 : 0.015];
            const hand = [bowHand ? -Math.sign(x) * 0.095 : Math.sign(x) * 0.025, bowHand ? -0.27 : -0.46, bowHand ? -0.335 : -0.085];
            ellipsoid(joint, cloth, 0, -0.045, 0, 0.088, 0.11, 0.09);
            joint.userData.upper = segment(joint, cloth, [0, -0.06, 0], elbow, 0.064, 0.077);
            const glove=BowCraft.glove(THREE,bowHand);
            joint.add(glove.sleeve,glove.hand);
            joint.userData.lower=glove.sleeve;
            joint.userData.hand=glove.hand;
            glove.hand.position.set(...hand);
            joint.userData.restHand = new THREE.Vector3(...hand);
            joint.userData.restElbow = new THREE.Vector3(...elbow);
            return joint;
        }
        leftArm = arm(-0.28, true); rightArm = arm(0.28, false);
        // Diagonal back strap and a real bundle of arrows are visible from the chase camera.
        const backStrap = mesh(new THREE.BoxGeometry(0.055, 0.57, 0.018), leather, avatar, 0, 1.14, 0.165);
        backStrap.rotation.z = -Math.PI / 4;
        const quiver = new THREE.Group(); avatar.add(quiver); quiver.position.set(-0.09, 1.08, 0.205); quiver.rotation.z = -0.28;
        mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.4, 10), leather, quiver);
        const rim = mesh(new THREE.TorusGeometry(0.074, 0.012, 5, 10), edging, quiver, 0, 0.2, 0); rim.rotation.x = Math.PI / 2;
        for (let i = 0; i < 5; i++) {
            const x = Math.cos(i * 2.4) * 0.043, z = Math.sin(i * 2.4) * 0.043, y = 0.29 + i % 3 * 0.028;
            mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.31, 5), edging, quiver, x, y, z);
            for (let j = 0; j < 2; j++) {
                const feather = mesh(new THREE.BoxGeometry(0.04, 0.068, 0.004), dark, quiver, x, y + 0.105, z);
                feather.rotation.y = j * Math.PI / 2;
            }
        }
    }
    // Allocate the loaned equipment while the fight is stopped. The
    // first Guard input needs to land within a fraction of a second.
    function prepareMirror(){
        if((drill?.exercise.id!=='mirror'&&!combat?.mirror)||!window.MirrorShield||shieldArt)return;
        shieldArt=MirrorShield.create(THREE,camera);
        shieldArt.compile?.(renderer);
    }
    function releaseMirror(){
        if(shieldArt){
            shieldArt.dispose();
            shieldArt=null;
            weaponRig.visible=true;
        }
        if(combat?.mirror)delete combat.mirror;
    }
    function updateMirror(){
        const m=combat.mirror;
        if(!m||!window.MirrorShield)return;
        const elapsed=combat.time-m.raised;
        if(elapsed>.95){
            shieldArt?.hide();
            weaponRig.visible=true;
            return;
        }
        shieldArt??=MirrorShield.create(THREE,camera);
        const flash=m.deflected>=m.raised?combat.time-m.deflected:null;
        weaponRig.visible=flash!==null?flash>=.015:elapsed>FieldWarden.duration;
        shieldArt.update(elapsed,flash,reducedMotion);
    }
    function clearWorld() {
        releaseMirror();
        updateSigns=null; updateToll=null; pumpCovers=null; recovery=null; lift=null; fisher=null; creatureShadows=null; carving=null; villageSpring=null; releaseSeal=null;
        projects3D?.dispose(); projects3D=null; visiting=null; floorGuide?.detach();
        if (!world) return;
        groves.length = 0; vaultRibs = null;
        drawMap.terrain = drawMap.paths = null;
        spareArrows[0].length=spareArrows[1].length=spareEnemies.length=0;
        arrowTemplate[0]=arrowTemplate[1]=null;
        fanSight?.hide();
        scene.remove(world);
        const geometries = new Set(), materials = new Set();
        world.traverse(object => {
            if (object.isInstancedMesh) object.dispose();
            object.skeleton?.dispose?.();
            object.userData.disposableTexture?.dispose();
            if (object.geometry) geometries.add(object.geometry);
            if (object.material) materials.add(object.material);
        });
        geometries.forEach(g => { if (g !== paintGeometry) g.dispose(); });
        materials.forEach(m => { if (m !== paintMaterial) m.dispose(); });
    }
    function buildWarehouse() {
        depth=1;
        maze=Warehouse.map();
        combat=new DungeonCombat.Run(maze,1);
        combat.stillPoses=!pilotMode&&(reducedMotion||renderer.capabilities?.floatVertexTextures===false);
        world=new THREE.Group();scene.add(world);
        training=createTraining(params,world,enterHall);
        walls=Warehouse.build(THREE,world,maze);
        scene.background.setHex(0x372c4d);scene.fog.color.copy(scene.background);
        scene.fog.near=30;scene.fog.far=100;
        camera.far=125;camera.updateProjectionMatrix();
        sunlight.position.set(6,20,8);light.intensity=1.4;
        applyLighting();
        $('menu').classList.add('hidden');
        $('menu').classList.remove('titleScene');
        $('warehouseLink').href='./';
        writeLabel('warehouseLink','Return to Bellwick');
        $('labRun').onclick=e=>{e.preventDefault();resetBench();setPlaying()};
        $('benchForm').onsubmit=e=>{e.preventDefault();resetBench();setPlaying()};
        $('labResume').onclick=setPlaying;
        $('benchOpen').onclick=showRoster;
        resetBench();
        if(params.has('model'))enterHall(true,false);
        else showRoster();
    }
    function visitStation(stop) {
        if (!warehouse || phase!=='map') return;
        if (combat.duel) training.shortcut('KeyG',combat);
        if (stop==='pad') return enterHall(true);
        const site=Warehouse.stations[stop];
        if (!site) return;
        moveToSite(site);
        yaw=0;
        pitch=site.pitch;
        setPlaying();
        syncCombat();
    }
    function showRoster(){
        if(combat.duel)training.shortcut('KeyG',combat);
        phase='roster';clearInput();quietSound();releaseMouse();setCombatHud(false);
        for(const id of ['pause','spray','touchControls','menu','bench','mapPanel'])$(id).classList.add('hidden');
        $('roster').classList.remove('hidden');
        $('walkHall').focus({preventScroll:true});
    }
    function enterHall(visit,lock=true){
        $('roster').classList.add('hidden');
        if(visit){
            const pad=training.point(maze);
            if(!combat.enemies.some(e=>e.patrol===pad))resetBench();
            const target=combat.enemies.find(e=>e.patrol===pad);
            position.x=pad[0]*CELL;position.z=pad[1]*CELL+3.25;
            ledgeTime=queuedJump=groundHeight=jumpHeight=verticalSpeed=0;
            yaw=0;pitch=Math.atan2((target?.height||1.6)*.58-1.6,3.25);
        }
        setPlaying(lock);
        syncCombat();
    }
    function resetBench(){
        clearInput();artEffects.clear();enemyAudio?.silence();
        // Reset the simulation without rebuilding an unchanged specimen's GPU resources.
        const reusable=new Map(combat.enemies.map(e=>[e.model+':'+e.rank,[e.id,enemyObjects.get(e.id)]]));
        training.reset(combat);
        for(const e of combat.enemies){
            const [oldId,rig]=reusable.get(e.model+':'+e.rank)||[];
            if(!rig)continue;
            enemyObjects.delete(oldId);enemyObjects.set(e.id,rig);
            rig.userData.strikeTarget=e;
            rig.userData.stride=rig.userData.nextPose=0;
            rig.userData.motion=null;
        }
        position.x=maze.start[0]*CELL;position.z=maze.start[1]*CELL;
        yaw=0;pitch=-.13;
        ledgeTime=queuedJump=groundHeight=jumpHeight=verticalSpeed=hitTime=hurtTime=0;
        shotClock=-1;poseBow(0,false);
        incoming=null;favorUntil=0;
        previousXP=0;previousBonus=0;
        updateCamera(0);syncCombat();updateHud();lastRender=-Infinity;
    }
    function openBench(){
        $('labResume').hidden=phase==='ready' || combat.health<=0;
        phase='bench';clearInput();quietSound();releaseMouse();setCombatHud(false);
        for(const id of ['pause','spray','touchControls','menu','mapPanel'])$(id).classList.add('hidden');
        $('bench').classList.remove('hidden');
        $('labRun').focus({preventScroll:true});
    }
    function atWarehouse(){
        return warehouseDoor && Math.hypot(position.x-warehouseDoor.x,position.z-warehouseDoor.z)<3;
    }
    const stoneTint = { hall: 0x9dd7ff, chapel: 0xd1b8ff, cistern: 0x76efd9, foundry: 0xffb497,
        barracks: 0xf3d6b9, gallery: 0xf4dcb4, mine: 0xabc6c2, descent: 0x95dccc };
    // Keep only changes in slope of the eight-band contact gradient.
    const wallBands = [0, 1, 2, 4, 5, 8];
    const contactShade = y => Math.min(1, 0.32 + y * 0.76, 0.24 + (WALL_HEIGHT - y) * 0.32);

    // Extrude the collision boundary. The walkable side of each oriented
    // edge is its right side in plan view, including the holes around pillars.
    function contourWalls(theme, rng) {
        const batches = wallTextures.map(() => ({ position: [], normal: [], uv: [], color: [], indices: [], arcs: [] }));
        const bands = wallBands.length, regions = new Map();
        function column(batch, p, u, pier) {
            const first = batch.position.length / 3;
            for (const row of wallBands) {
                const y = row * WALL_HEIGHT / 8, light = contactShade(y);
                batch.position.push(p.x, y, p.z);
                batch.normal.push(p.nx, 0, p.nz);
                batch.uv.push(u, pier ? .25 + row * (.75 / 8) : row / 8);
                batch.color.push(p.tint.r * light, p.tint.g * light, p.tint.b * light);
            }
            return first;
        }
        maze.grid.contours.forEach((loop, id) => {
            // Elide collinear subdivision points without cutting across bends.
            const path = loop.filter(([x,z], i) => {
                const [a,b] = loop[(i+loop.length-1)%loop.length], [c,d] = loop[(i+1)%loop.length];
                return Math.abs((x-a)*(d-z)-(z-b)*(c-x)) > 1e-10;
            }).map(([x,z]) => ({ x:x*CELL, z:z*CELL }));
            let length = 0;
            for (let i=0; i<path.length; i++) {
                const p = path[i], q = path[(i+1)%path.length];
                p.start = length;
                p.length = Math.hypot(q.x-p.x, q.z-p.z);
                length += p.length;
                p.dx = (q.x-p.x)/p.length;
                p.dz = (q.z-p.z)/p.length;
            }
            // Scale UVs by arc length. An integer repeat count closes the
            // texture seam and shared corner normals hide material boundaries.
            const repeats = Math.max(1,Math.round(length/CELL));
            // A narrow isolated support is cut stone, with no waist-high
            // frieze stretched around it.
            const pier=depth>0&&length<5.6;
            for (let i=0; i<path.length; i++) {
                const p = path[i], prev = path[(i+path.length-1)%path.length];
                const norm = Math.hypot(prev.dx+p.dx, prev.dz+p.dz) || 1;
                p.nx = -(prev.dz+p.dz)/norm;
                p.nz = (prev.dx+p.dx)/norm;
                const x = Math.round(p.x/CELL+p.nx*.35), z = Math.round(p.z/CELL+p.nz*.35);
                const room = maze.roomGrid?.[z]?.[x];
                p.tint = new THREE.Color(stoneTint[room?.kind] || 0xffffff).multiplyScalar(.84+rng()*.16);
            }
            let previous, end;
            for (let i=0; i<path.length; i++) {
                const p = path[i], q = path[(i+1)%path.length];
                const key = Math.floor(p.x/CELL/4)+'-'+Math.floor(p.z/CELL/4);
                if (!regions.has(key)) {
                    const random = MazeWorld.random(maze.seed+'-stone-'+key);
                    regions.set(key,batches[Math.floor(random()*batches.length)]);
                }
                const batch = regions.get(key);
                const start = batch===previous ? end : column(batch,p,repeats*p.start/length,pier);
                end = column(batch,q,q===path[0] ? repeats : repeats*q.start/length,pier);
                previous = batch;
                for (let j=0; j<bands-1; j++) {
                    const a = start+j, b = end+j;
                    batch.indices.push(a,b,a+1,b,b+1,a+1);
                }
                batch.arcs.push({ id, path, i });
            }
        });
        return batches.map((b,i) => {
            const geometry = new THREE.BufferGeometry();
            for (const key of ['position','normal','uv','color'])
                geometry.setAttribute(key,new THREE.Float32BufferAttribute(b[key],key==='uv'?2:3));
            geometry.setIndex(b.indices);
            geometry.computeBoundingBox();
            const material = new THREE.MeshStandardMaterial({ color:theme.stone, roughness:1, vertexColors:true, map:wallTextures[i] });
            const wall = new THREE.Mesh(geometry,material);
            wall.name = 'Curved masonry';
            wall.userData.arcs = b.arcs;
            world.add(wall);
            return wall;
        }).filter(w => w.userData.arcs.length);
    }

    // Resolve once at floor build time. Sample the very same segments as the
    // wall mesh, including bends and the closing seam of a pillar or cavern.
    function wallSurface(x,z,nx,nz,extent=.7) {
        const norm=Math.hypot(nx,nz);
        nx/=norm;nz/=norm;
        x*=CELL;z*=CELL;
        let arc,at,best=Infinity;
        if(maze.grid.contours){
            for(const wall of walls)for(const a of wall.userData.arcs||[]){
                const p=a.path[a.i];
                if(-nx*p.dz+nz*p.dx<.4)continue;
                const t=Math.max(0,Math.min(p.length,(x-p.x)*p.dx+(z-p.z)*p.dz));
                const d=(p.x+p.dx*t-x)**2+(p.z+p.dz*t-z)**2;
                if(d>=best)continue;
                best=d;arc=a;at=t;
            }
            if(!arc||best>CELL*CELL)return null;
        }
        function sample(u=0,lift=0){
            if(!arc)return {x:x+u*nz+lift*nx,z:z-u*nx+lift*nz,nx,nz};
            const {path}=arc;
            let i=arc.i,t=at+u;
            while(t<0){i=(i+path.length-1)%path.length;t+=path[i].length}
            while(t>path[i].length){t-=path[i].length;i=(i+1)%path.length}
            const p=path[i],q=path[(i+1)%path.length],f=t/p.length;
            return {x:p.x+t*p.dx+lift*(p.nx+(q.nx-p.nx)*f),
                z:p.z+t*p.dz+lift*(p.nz+(q.nz-p.nz)*f),nx:-p.dz,nz:p.dx};
        }
        // Divide decals into strips at the exact vertices crossed by the motif.
        const cuts=[];
        if(arc){
            const {path,i}=arc;
            let j=i;
            for(let u=-at;u>-extent;u-=path[j].length){
                cuts.unshift(u);
                j=(j+path.length-1)%path.length;
            }
            j=i;
            for(let u=path[j].length-at;u<extent;u+=path[j].length){
                cuts.push(u);
                j=(j+1)%path.length;
            }
        }
        return {sample,cuts};
    }
    function mountWall(object,x,z,nx,nz){
        const surface=wallSurface(x,z,nx,nz);
        if(!surface)return false;
        const p=surface.sample();
        object.position.set(p.x,0,p.z);
        object.rotation.y=Math.atan2(p.nx,p.nz);
        return true;
    }

    function blockWalls(size, theme, rng) {
        const groups = [[], [], []];
        for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (maze.grid[z][x]) {
            // Fully buried cells cannot be seen or hit from the playing area.
            if (depth > 0 && maze.grid[z - 1]?.[x] !== 0 && maze.grid[z + 1]?.[x] !== 0 &&
                maze.grid[z][x - 1] !== 0 && maze.grid[z][x + 1] !== 0) continue;
            if (depth === 0 && maze.buildings.some(b => b.cells.some(c => c[0] === x && c[1] === z))) continue;
            // Related courses in each small area, with distinct stone shapes and weathering.
            const region = MazeWorld.random(`${maze.seed}-stone-${Math.floor(x / 4)}-${Math.floor(z / 4)}`);
            groups[Math.floor(region() * groups.length)].push([x, z]);
        }
        // Keep only the bends of the original eight-band contact gradient.
        // The intervening colors and UVs already interpolate linearly.
        const rows = depth ? wallBands : [0, 8];
        const geometry = new THREE.BoxGeometry(CELL, WALL_HEIGHT, CELL, 1, rows.length - 1, 1);
        const { position: vertices, uv, normal } = geometry.attributes;
        const shades = [];
        for (let i = 0; i < vertices.count; i++) {
            const row = Math.round((vertices.getY(i) / WALL_HEIGHT + 0.5) * (rows.length - 1));
            const y = WALL_HEIGHT * rows[row] / 8;
            vertices.setY(i, y - WALL_HEIGHT / 2);
            if (!normal.getY(i)) uv.setY(i, y / WALL_HEIGHT);
            const value = depth ? contactShade(y) : 1;
            shades.push(value, value, value);
        }
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
        return groups.map((cells, variant) => {
            const wallMaterial = new THREE.MeshStandardMaterial({ color: depth === 0 ? 0xaaa693 : theme.stone, roughness: 1, vertexColors: true,
                map: wallTextures[variant], bumpMap: depth ? null : wallTextures[variant], bumpScale: 0.018 });
            const batch = new THREE.InstancedMesh(geometry, wallMaterial, cells.length);
            const matrix = new THREE.Matrix4(), color = new THREE.Color();
            cells.forEach(([x, z], index) => {
                const building = maze.buildings?.find(b => b.cells.some(c => c[0] === x && c[1] === z));
                const height = depth === 0 ? (building ? (building.id === 'inn' && z < 10 ? 3.6 : building.height) : 1.1) : WALL_HEIGHT;
                matrix.makeScale(1, height / WALL_HEIGHT, 1); matrix.setPosition(x * CELL, height / 2, z * CELL); batch.setMatrixAt(index, matrix);
                const room = depth && (maze.roomGrid?.[z][x - 1] || maze.roomGrid?.[z][x + 1] || maze.roomGrid?.[z - 1]?.[x] || maze.roomGrid?.[z + 1]?.[x]);
                color.setHex(stoneTint[room?.kind] || 0xffffff);
                color.multiplyScalar(0.84 + rng() * 0.16); batch.setColorAt(index, color);
            });
            batch.instanceMatrix.needsUpdate = true;
            if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
            batch.userData.cells = cells; world.add(batch); return batch;
        });
    }

    function createMaze(size, seed) {
        if(drill&&!takeover)leaveDrill();
        if (depth && !combat?.depth) coach.depart();
        enemyAudio?.silence();
        clearWorld(); stairSeal=lesson=guide=null; marks = new Map(); paintFeedback = 0; resetPaintButton();
        artEffects?.clear();
        const hero = combat ? { heritage: combat.heritage, relic: combat.relic, relics: combat.relics, talents: combat.talents, requests: combat.requests, archeryXP: combat.archeryXP, coins: combat.coins, singleShot:combat.singleShot, multishotLevel: combat.multishotLevel, vitalityLevel: combat.vitalityLevel, highestDepth: combat.highestDepth, bowStyle: combat.bowStyle, bowUnlocks: [...combat.bowUnlocks], bowLevel: combat.bowLevel, speedLevel: combat.speedLevel, health: combat.health } : null;
        if (!hero && fieldPreview) seed=fieldPreview.mapSeed;
        if (surveyFloor && depth===surveyFloor) seed=DeepRoutes.surveySeed(depth);
        if (openingFloor && depth > 0 && depth <= 5) seed = DungeonPilot.seed(depth,pilotTrial);
        const resuming=!hero && takeover;
        const saved = resuming ? {combat:takeover.run,maze:takeover.run.maze} : floors.get(depth);
        if (homeTrail || chestTrail) trailOn = homeTrail = chestTrail = false;
        jogHome = null;
        seekingDiscovery = false;
        maze = depth === 0 ? MazeWorld.town() : saved ? saved.maze : DeepRoutes.create(seed,depth) || CampaignFloor.create(seed, depth);
        size = maze.size; townWorld = depth === 0 ? TownWorld.build(maze) : null;
        combat = depth > 0 && saved ? saved.combat : new DungeonCombat.Run(maze, depth);
        combat.stillPoses=!pilotMode&&(reducedMotion||renderer.capabilities?.floatVertexTextures===false);
        combat.recordBlows = depth > 0 && !pilotMode;
        if (openingFloor && !homeRun && depth && params.get('boss')==='off') combat.omitGuardian();
        if (hero) Object.assign(combat, hero);
        else if (!playtest) {
            try { saveSession = DungeonProgress.session(localStorage); Object.assign(combat, saveSession.initial); } catch (_) {}
        } else if(villageCopy) {
            try{Object.assign(combat,DungeonProgress.read(localStorage))}catch(_){}
        }
        exploredCell = ''; nextRevealAt = 0;
        // Two kills and Kit's hand-in. Only the isolated family study starts here.
        combat.requests = Requests.read(!hero && familyPreview ? 3 : combat.requests);
        if (!customKit && (!combat.talents || Arts.points(combat) < 0)) combat.talents = 0;
        if (kitPreview && !hero) window.JumpKit?.apply(combat, params);
        incoming = null; favorUntil = 0;
        const priorMax = combat.maxHealth;
        combat.highestDepth = Math.max(combat.highestDepth || 1, depth);
        if(!resuming)combat.health = hero ? combat.health + combat.maxHealth - priorMax : combat.maxHealth;
        if (!hero && fieldPreview && !CampaignEntry.apply(combat,fieldPreview))
            throw Error('This floor no longer matches the replay. Open a new run from Campaign trials.');
        if (!hero && repaired) combat.heritage=VillageLedger.preview(1,millPreview?'1':'0');
        if (!hero && restoredCity) {
            combat.highestDepth=30;
            combat.health=combat.maxHealth;
            combat.heritage=DistrictBook.preview(3,'01011','010');
        }
        if (!hero && (districtPreview || surveyFloor)) {
            const count=districtPreview||VillageLedger.districtFor(surveyFloor)-5;
            const plan=params.get('built'), council=params.get('council');
            combat.highestDepth=surveyFloor||15+5*count;
            combat.heritage=count
                ?DistrictBook.preview(count,plan,districtPreview||/^[01]{1,3}$/.test(council)?council:'0'.repeat(count))
                :VillageLedger.preview(5,/^[01]{5}$/.test(plan)?plan:'01011');
            roomTrial=ferryPreview && /^[01]{5}$/.test(plan) && params.has('room') && Backroom.ferryTrial(combat.heritage,params.get('room'));
            if(roomTrial)combat.heritage=roomTrial.record;
            const charted=Number(params.get('charted'));
            if (surveyFloor && charted<surveyFloor && VillageLedger.districtFor(charted)===VillageLedger.districtFor(surveyFloor)) {
                combat.heritage=VillageLedger.survey(combat.heritage,charted,{type:'treasure'});
            }
            const kit=customKit?params:new URLSearchParams('kit=1&power=8&speed=3&vitality=6&mastery=20&multi=1&archery=2&magic=2&melee=2');
            if(returningPreview)JumpKit.returning(combat);
            else JumpKit.apply(combat,kit);
            combat.health=combat.maxHealth;
        }
        if (!hero && shelterPreview) {
            combat.highestDepth=marksPreview?13:shelterPreview==='market'?10:15;
            combat.heritage=VillageLedger.preview(5,params.get('built')||'01011');
            combat.health=combat.maxHealth;
        }
        if (!hero && workshopPreview) {
            // Seed 16, balanced route. Keep the older survey reference
            // separate so the same map and equipment remain reproducible.
            combat.highestDepth=15;
            JumpKit.returning(combat);
            combat.archeryXP=34098; combat.coins=6847;
            combat.health=combat.maxHealth;
            combat.heritage=VillageLedger.preview(5,'01011');
        }
        if (!hero && homecoming) {
            combat.highestDepth = homecoming;
            combat.health = combat.maxHealth;
            combat.heritage = VillageLedger.preview(homecoming, params.get('built') || '');
        }
        deepest = combat.highestDepth;
        combat.heritage = DungeonProgress.heritage(combat.heritage ?? (playtest && !villageCopy ? {} : undefined), deepest);
        // Combat-only trials need the local find reconstructed. A village
        // campaign already has its council record and this step is idempotent.
        if (resuming && (combat.seals || !combat.sealed)) {
            const find=combat.seals ? {type:'treasure'} : {type:'kill',tier:'guardian'};
            combat.heritage = depth <= 5
                ? VillageLedger.discover(combat.heritage,depth-1,find)
                : VillageLedger.survey(combat.heritage,depth,find);
        }
        const homePending = VillageLedger.pending(combat.heritage);
        if (!depth && phase==='playing' && homePending >= 0 && homePending < 5 && moments.homecoming===undefined) {
            if (returnFloor) recordMoment('walkHome');
            recordMoment('homecoming');
        }
        const unlocked = hero && depth > hero.highestDepth && Campaign.projects.find(p => p.floor === depth);
        if (phase === 'ready') {
            const pending = VillageLedger.pending(combat.heritage);
            const survey = districtTask();
            const copy = !depth && window.LastTicket?.ready(combat.heritage) ? squareInvitation+' Press H in Bellwick.'
                : survey ? survey.goal+' · '+survey.hint : pending >= 0 && pending < 5 ? 'The ' + VillagePanel.names[pending].toLowerCase() + ' is safe. Press H in Bellwick to decide how to use it.'
                : combat.heritage.works.length ? 'You’ve built ' + combat.heritage.works.length + ' of 5 discoveries into Bellwick. ' + milestoneGoal() + '.'
                : deepest > 1 ? Campaign.journal(deepest) + ' ' + Campaign.status(deepest).goal + '.' : Campaign.intro;
            writeLabel('menuCopy', copy);
        }
        if (depth === 1) recordMoment('gate');
        if (depth === 2) recordMoment('floor2');
        if (!depth && moments.gate !== undefined && phase === 'playing') recordMoment('return');
        if (depth > 0) DungeonProgress.cacheFloor(floors, depth, { maze, combat });
        if(!resuming){combat.arrows = []; combat.cooldown = 0; combat.hitGraceUntil = 0}
        const theme = MazeWorld.theme(depth);
        light.intensity = depth === 0 ? 0.4 : 1.4;
        sunlight.position.set(3, depth === 0 ? 28 : 12, depth === 0 ? -12 : 5);
        sunlight.target.position.set(depth === 0 ? 22 : 0, 0, depth === 0 ? 22 : 0);
        scene.background.setHex(depth === 0 ? 0xc6c3b9 : theme.sky);
        scene.fog.color.copy(scene.background); scene.fog.near = depth === 0 ? 30 : 6; scene.fog.far = depth === 0 ? 175 : 31;
        applyLighting();
        fireMarker=null; impactPool=null; impactCursor=0;
        camera.far = depth === 0 ? 400 : 80; camera.updateProjectionMatrix(); enemyObjects = new Map(); arrowObjects = new Map(); hitTime = 0; hurtTime = 0;
        strideBlend = 0; landing = 0; shotClock = -1; if (bow) poseBow(0, false);
        walked = 0; lastStep = 0; groundHeight = 0; jumpHeight = 0; verticalSpeed = 0; ledgeTime = queuedJump = 0;
        world = new THREE.Group(); scene.add(world);
        position.x = maze.start[0] * CELL; position.z = maze.start[1] * CELL;
        const rng = MazeWorld.random(maze.seed + '-surface');
        const relief=window.VaultCraft&&!(openingFloor&&params.get('lining')==='plain');
        if(relief)VaultCraft.surfaces(wallTextures,floorTexture,depth);
        walls = maze.grid.contours ? contourWalls(theme, rng) : blockWalls(size, theme, rng);
        doorObjects = []; townDoors = [];
        const timber = new THREE.MeshStandardMaterial({ color: 0x854326, roughness: 0.94, map: woodTexture, bumpMap: woodTexture, bumpScale: 0.053 });
        const metal = new THREE.MeshStandardMaterial({ color: 0x343933, roughness: 0.65, metalness: 0.5 });
        const trim = new THREE.MeshStandardMaterial({ color: 0x242e46, roughness: 1, map: wallTextures[2] });
        const brass = new THREE.MeshStandardMaterial({ color: 0xda9850, roughness: 0.55, metalness: 0.36, emissive: 0x341b08 });
        const amber = new THREE.MeshBasicMaterial({ color: 0xff952a, toneMapped: false });
        const teal = new THREE.MeshBasicMaterial({ color: 0x75ffe3, toneMapped: false });
        // Bake the soft spill into transparent quads instead of adding a
        // separate real-time light to every door in every chamber.
        const halo = new THREE.ShaderMaterial({
            uniforms: { clockTime: breeze },
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
            vertexShader: `uniform float clockTime; varying vec2 coord; varying float fade;
                void main() {
                    coord = uv * 2. - 1.;
                    vec4 p = vec4(position,1.);
                    #ifdef USE_INSTANCING
                        p = instanceMatrix * p;
                    #endif
                    float cycle = dot(p.xz,vec2(.8,.35)) + clockTime * 3.1;
                    p = modelViewMatrix * p;
                    float pulse = .94 + .06*sin(cycle) + .03*sin(cycle*2.45);
                    fade = (1. - smoothstep(15.,30.,-p.z)) * pulse;
                    gl_Position = projectionMatrix * p;
                }`,
            fragmentShader: `varying vec2 coord; varying float fade;
                void main() {
                    float t = max(0., 1. - length(coord));
                    gl_FragColor = vec4(1.,.49,.12,t*t*fade*.6);
                }`
        });
        const lining=openingFloor&&params.get('lining');
        const fittings=lining!=='plain' && window.VaultDoors?.build(THREE,world,maze,depth,timber,metal,lining==='sheet',combat.enemies);
        if(lining==='patina')fittings?.select('patina');
        // At the last arch of the Eye the open door would hide one
        // of the two casters. Swing it back into the approach instead.
        const eyeArch=depth===12&&maze.layoutId==='layout-04'&&combat.entryRoute.findLast(
            ([x,z])=>maze.doors.some(d=>d.x===x&&d.z===z));
        for (const door of maze.doors || []) {
            const frameGroup = new THREE.Group(); world.add(frameGroup); frameGroup.position.set(door.x * CELL, 0, door.z * CELL);
            frameGroup.rotation.y = door.axis === 'x' ? Math.PI / 2 : 0;
            if(eyeArch&&eyeArch[0]===door.x&&eyeArch[1]===door.z&&
                (door.axis==='x'?door.x<maze.exit[0]:door.z<maze.exit[1]))frameGroup.rotation.y+=Math.PI;
            for (const x of [-1.46, 1.46]) mesh(new THREE.BoxGeometry(0.28, 3.5, 0.5), trim, frameGroup, x, 1.75, 0);
            mesh(new THREE.BoxGeometry(3.2, 0.3, 0.5), trim, frameGroup, 0, 3.5, 0);
            for (const side of [-1, 1]) {
                // Paired beacons are visible from either approach to a door.
                mesh(new THREE.BoxGeometry(2.65, 0.065, 0.07), brass, frameGroup, 0, 3.35, side * 0.26);
                mesh(new THREE.BoxGeometry(0.34, 0.34, 0.12), brass, frameGroup, 0, 3.55, side * 0.34).rotation.z = Math.PI / 4;
                mesh(new THREE.BoxGeometry(0.21, 0.21, 0.13), amber, frameGroup, 0, 3.55, side * 0.37).rotation.z = Math.PI / 4;
                const glow = mesh(new THREE.PlaneGeometry(2.4, 2.4), halo, frameGroup, 0, 3.55, side * 0.46);
                glow.castShadow = false;
            }
            for (const x of [-1.46, 1.46]) {
                mesh(new THREE.BoxGeometry(0.15, 0.62, 0.64), amber, frameGroup, x, 2.32, 0);
                for (const y of [1.96, 2.68]) mesh(new THREE.BoxGeometry(0.3, 0.1, 0.68), brass, frameGroup, x, y, 0);
            }
            const spill = mesh(new THREE.PlaneGeometry(5, 6.8), halo, frameGroup, 0, 0.012, 0);
            spill.rotation.x = -Math.PI / 2; spill.castShadow = false;
            const hinge = new THREE.Group(); frameGroup.add(hinge); hinge.position.x = -1.32;
            const leaf = mesh(new THREE.BoxGeometry(2.64, 3.25, 0.17), timber, hinge, 1.32, 1.625, 0);
            if(fittings)fittings.mount(leaf,hinge,door);
            else{
                for (const y of [0.5, 2.7]) mesh(new THREE.BoxGeometry(2.62, 0.12, 0.21), metal, hinge, 1.32, y, 0);
                mesh(new THREE.SphereGeometry(0.065, 8, 6), metal, hinge, 2.38, 1.45, 0.16);
            }
            doorObjects.push({ door, hinge, leaf });
            if (!door.open) walls.push(leaf);
            hinge.rotation.y = door.open ? -Math.PI / 2 : 0;
        }
        const decorated = new Set();
        spring = null;
        if (depth) dressRooms({ timber, brass, trim, metal, amber, teal, halo, decorated });
        for (const room of maze.rooms || []) {
            // Follow the actual cavern edge. The relief stays inside the
            // player's collision margin and never crosses a passage.
            for (const [x, z] of room.cells) {
                if ((x + 2 * z) % 4 || decorated.has(z * maze.size + x)) continue;
                const face = [[0, 1], [1, 0], [0, -1], [-1, 0]].find(([dx, dz]) => maze.grid[z - dz][x - dx]);
                if (!face) continue;
                const [dx, dz] = face;
                const pier = new THREE.Group();
                if(!mountWall(pier,x-dx/2,z-dz/2,dx,dz))continue;
                world.add(pier);
                mesh(new THREE.BoxGeometry(0.56, WALL_HEIGHT, 0.16), trim, pier, 0, WALL_HEIGHT / 2, 0.06);
                for (const y of [0.3, WALL_HEIGHT - 0.3]) mesh(new THREE.BoxGeometry(0.96, 0.6, 0.24), trim, pier, 0, y);
                mesh(new THREE.BoxGeometry(0.26, 0.62, 0.13), amber, pier, 0, 2.64, 0.17);
                for (const y of [2.30, 2.98]) mesh(new THREE.BoxGeometry(0.43, 0.10, 0.24), brass, pier, 0, y, 0.18);
                for (const side of [-1, 1]) mesh(new THREE.BoxGeometry(0.04, 0.6, 0.06), metal, pier, side * 0.092, 2.64, 0.244);
                mesh(new THREE.BoxGeometry(0.28, 0.28, 0.18), brass, pier, 0, 3.04, 0.15).rotation.z = Math.PI / 4;
                mesh(new THREE.PlaneGeometry(4.8, 5.3), halo, pier, 0, 2.66, 0.32).castShadow = false;
                const pool = mesh(new THREE.PlaneGeometry(4.6, 5.6), halo, pier, 0, 0.014, 0.2);
                pool.rotation.x = -Math.PI / 2; pool.castShadow = false;
            }
        }
        const extent = size * CELL, center = (size - 1) * CELL / 2;
        if (depth > 0) mesh(new THREE.BoxGeometry(extent, 0.2, extent), new THREE.MeshStandardMaterial({ color: 0x27374d, roughness: 1, map: floorTexture }), world, center, WALL_HEIGHT + 0.1, center);
        if (depth === 0) createTownLandscape(center);
        floorTexture.repeat.set(size, size);
        const pavement = new THREE.MeshStandardMaterial({ color: depth ? theme.floor : 0xa18a68, roughness: 1, map: floorTexture, bumpMap: floorTexture, bumpScale: depth ? 0.012 : 0.075 });
        mesh(new THREE.BoxGeometry(extent, 0.2, extent), depth ? pavement : townWash(pavement), world, center, -0.1, center);
        const exit = new THREE.Group(); exit.position.set(maze.exit[0] * CELL, 0, maze.exit[1] * CELL); world.add(exit);
        if (maze.outward[0]) exit.rotation.y = Math.PI / 2;
        if (!depth) {
            const stone=new THREE.MeshStandardMaterial({color:0x34465b,roughness:.95,map:wallTextures[1]});
            createSquare(exit,stone,brass,teal);
        } else if (combat.gate && !combat.gate.open) {
            buildSeal(exit);
        }
        Waygate.build(THREE,exit,depth,breeze,!!combat.bronzeToll);
        if (depth > 0) {
            const entry = new THREE.Group(); world.add(entry); entry.position.set(maze.start[0] * CELL, 0, maze.start[1] * CELL);
            if (maze.approach) entry.rotation.y = Math.atan2(maze.approach[0], maze.approach[1]);
            if (depth % 5 === 0) {
                const rune = new THREE.MeshStandardMaterial({ color: 0x6aa9ac, emissive: 0x315b65, emissiveIntensity: 0.7 });
                const ring = mesh(new THREE.TorusGeometry(1.35, 0.06, 6, 40), rune, entry, 0, 0.05, 0); ring.rotation.x = Math.PI / 2;
                for (const x of [-1.45, 1.45]) mesh(new THREE.BoxGeometry(0.15, 2.6, 0.15), rune, entry, x, 1.3, -0.8);
            }

            Waygate.arrival(THREE,entry,depth);
        } else {
            const timberTown = new THREE.MeshStandardMaterial({ color: 0x432318, map: woodTexture, roughness: 1 });
            const buildingMaterials = new Map();
            for (const b of townWorld.boxes) {
                if (b.kind === 'fountain') continue;
                const color = b.kind === 'wall' ? { workshop: 0xc99562, inn: 0xb96e52, cottage: 0x739889, house: 0x7d91ae, tower: 0xc1b489 }[b.building] : b.kind === 'furniture' ? 0x664931 : 0x847157;
                if (!buildingMaterials.has(color)) buildingMaterials.set(color,
                    new THREE.MeshStandardMaterial({ color, roughness: 0.95, map: b.kind === 'wall' ? plasterTexture : woodTexture }));
                const material = buildingMaterials.get(color);
                if (b.kind === 'wall' && !material.userData.wash) { townWash(material); material.userData.wash = true; }
                const object = mesh(new THREE.BoxGeometry(b.w, b.h, b.d), material, world, b.x, b.y, b.z); walls.push(object);
            }
            const glass = hearthGlass();
            const gold = new THREE.MeshStandardMaterial({ color: 0xb69455, metalness: 0.45, roughness: 0.5 });
            const pale = new THREE.MeshStandardMaterial({ color: 0xd5c29a, roughness: 0.9 });
            const lanternMetal = new THREE.MeshStandardMaterial({ color: 0x383d36, metalness: 0.5, roughness: 0.6 });
            const lanternGlow = new THREE.MeshStandardMaterial({ color: 0xf4c273, emissive: 0xff9928, emissiveIntensity: 1.6 });
            const planter = new THREE.MeshStandardMaterial({ color: 0x85523d, roughness: 1 });
            const leaves = new THREE.MeshStandardMaterial({ color: 0x435e3b, roughness: 1 });
            const blossoms = [0xdf819e, 0xf7ad42].map(color => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
            for (const building of maze.buildings) {
                const cx = building.x * CELL, cz = building.z * CELL;
                const halfW = building.width * CELL / 2, halfD = building.length * CELL / 2;
                const stories = Math.max(1, Math.floor((building.height - 0.3) / 2.8));
                for (let level = 0; level < stories; level++) {
                    const y = level * 2.8 + 1.6;
                    for (const side of [-1, 1]) {
                        const front = side === (building.x < 7 ? 1 : -1);
                        for (const offset of front ? [-1.9, 1.9] : [0]) {
                            const pane = mesh(new THREE.PlaneGeometry(0.95, 1.09), glass, world, cx + side * halfW, y, cz + offset);
                            pane.rotation.y = Math.PI / 2; pane.castShadow = false;
                        }
                        mesh(new THREE.PlaneGeometry(0.95, 1.09), glass, world, cx, y, cz + side * halfD).castShadow = false;
                    }
                }
            }
            for (const building of maze.buildings) {
                const { x, z, width, length, height } = building;
                const roof = new THREE.MeshStandardMaterial({ color: building.roof, roughness: 0.85, map: roofTexture, bumpMap: roofTexture, bumpScale: 0.08 });
                if (building.id === 'tower') {
                    const top = mesh(new THREE.ConeGeometry(1, 3.8, 4), roof, world, x * CELL, height + 1.9, z * CELL);
                    top.geometry.rotateY(Math.PI / 4);
                    top.scale.set((width * CELL + 0.9) / Math.SQRT2, 1, (length * CELL + 0.9) / Math.SQRT2);
                }
                const inward = x < 7 ? 1 : -1, faceX = (x + inward * width / 2) * CELL + inward * 0.04;

                const accent = new THREE.MeshStandardMaterial({ color: { workshop: 0x386b65, inn: 0x6b3440, cottage: 0x496638, house: 0x364e70, tower: 0x387d80 }[building.id], roughness: 0.85 });
                // Match the timber cladding on all four elevations.
                const facade = new THREE.Group(); facade.position.set(faceX + inward * 0.07, 0, z * CELL); facade.rotation.y = inward * Math.PI / 2; world.add(facade);
                frameHouse(building, roof, timberTown, pale, brass, accent);
                // Shallow facade relief stays within the building's collision margin.
                for (const side of [-1, 1]) {
                    mesh(new THREE.BoxGeometry(0.18, height, 0.13), timberTown, facade, side * (length * CELL / 2 - 0.16), height / 2, 0);
                    mesh(new THREE.BoxGeometry(0.16, 2.4, 0.18), pale, facade, side * 0.75, 1.2, 0.03);
                }
                mesh(new THREE.TorusGeometry(0.75, 0.1, 6, 18, Math.PI), pale, facade, 0, 2.35, 0.05);
                mesh(new THREE.BoxGeometry(1.4, 0.16, 0.18), pale, facade, 0, 2.25, 0.03);
                const doorHinge = new THREE.Group(); facade.add(doorHinge); doorHinge.position.set(-0.67, 0, -0.1);
                const doorWood = new THREE.MeshStandardMaterial({ color: building.id === 'inn' ? 0x8a4430 : 0x31554a, map: woodTexture, roughness: 0.9 });
                mesh(new THREE.BoxGeometry(1.32, 2.24, 0.12), doorWood, doorHinge, 0.66, 1.12, 0);
                for (let plank = 1; plank < 6; plank++) mesh(new THREE.BoxGeometry(0.018, 2.17, 0.014), timberTown, doorHinge, plank * 0.22, 1.12, 0.066);
                for (const y of [0.35, 1.9]) {
                    mesh(new THREE.BoxGeometry(1.15, 0.09, 0.04), gold, doorHinge, 0.65, y, 0.08);
                    for (const x of [0.13, 1.17]) mesh(new THREE.SphereGeometry(0.035, 6, 4), gold, doorHinge, x, y, 0.11);
                }
                for (const side of [-1, 1]) mesh(new THREE.TorusGeometry(0.11, 0.025, 5, 12), gold, doorHinge, 1.07, 1.1, side * 0.1);
                townDoors.push({ hinge: doorHinge, x: faceX, z: z * CELL });
                for (let y = 1.6; y < Math.floor((height - 0.3) / 2.8) * 2.8; y += 2.8) for (const offset of [-1.9, 1.9]) {
                    for (const side of [-1, 1]) {
                        mesh(new THREE.BoxGeometry(0.3, 1.12, 0.16), accent, facade, offset + side * 0.57, y, 0.04);
                        for (let slat = -2; slat <= 2; slat++) mesh(new THREE.BoxGeometry(0.28, 0.035, 0.04), timberTown, facade, offset + side * 0.57, y + slat * 0.19, 0.14);
                    }
                    mesh(new THREE.BoxGeometry(0.055, 1.02, 0.16), pale, facade, offset, y, 0.03);
                    mesh(new THREE.BoxGeometry(0.86, 0.06, 0.16), pale, facade, offset, y, 0.03);
                    mesh(new THREE.BoxGeometry(1.05, 0.12, 0.24), pale, facade, offset, y - 0.56, 0.06);
                    if (y > 4) {
                        const brace = mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), timberTown, facade, offset, y - 1.45, 0);
                        brace.rotation.z = offset < 0 ? 0.65 : -0.65;
                    }
                }
                // Lantern cage on the latch side of each door.
                mesh(new THREE.BoxGeometry(0.08, 0.4, 0.35), lanternMetal, facade, 1.05, 2.65, 0.13);
                mesh(new THREE.PlaneGeometry(2.3,2.3),halo,facade,1.05,2.32,0.37).castShadow=false;
                mesh(new THREE.BoxGeometry(0.24, 0.38, 0.2), lanternGlow, facade, 1.05, 2.32, 0.24);
                for (const y of [2.1, 2.55]) mesh(new THREE.BoxGeometry(0.34, 0.07, 0.3), lanternMetal, facade, 1.05, y, 0.24);
                for (const side of [-1, 1]) mesh(new THREE.BoxGeometry(0.035, 0.42, 0.24), lanternMetal, facade, 1.05 + side * 0.13, 2.32, 0.24);
                const petals = blossoms[building.id === 'inn' ? 0 : 1];
                for (const side of [-1, 1]) {
                    mesh(new THREE.BoxGeometry(0.94, 0.25, 0.27), planter, facade, side * 1.9, 0.78, 0.09);
                    for (let n = 0; n < 5; n++) {
                        mesh(new THREE.SphereGeometry(0.13, 6, 5), leaves, facade, side * 1.9 - 0.35 + n * 0.17, 0.96 + (n % 2) * 0.05, 0.13);
                        mesh(new THREE.SphereGeometry(0.055, 5, 4), petals, facade, side * 1.9 - 0.35 + n * 0.17, 1.08 + (n % 2) * 0.05, 0.15);
                    }
                }
                // Alternating carved brackets beneath the eaves.
                for (let offset = -length * CELL / 2 + 0.5; offset < length * CELL / 2; offset += 0.65) {
                    mesh(new THREE.BoxGeometry(0.16, 0.3, 0.25), pale, facade, offset, height - 0.14, 0.06);
                }
                if (building.id === 'tower') {
                    mesh(new THREE.SphereGeometry(0.22, 10, 8), gold, world, x * CELL, height + 3.95, z * CELL);
                    mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6), gold, world, x * CELL, height + 4.5, z * CELL);
                    mesh(new THREE.BoxGeometry(1.1, 0.42, 0.04), accent, world, x * CELL + 0.55, height + 4.9, z * CELL);
                    mesh(new THREE.TorusGeometry(0.58, 0.09, 6, 24), gold, facade, 0, 7.9, 0.08);
                    for (const rotation of [0, Math.PI / 2]) { const spoke = mesh(new THREE.BoxGeometry(0.055, 0.9, 0.08), gold, facade, 0, 7.9, 0.08); spoke.rotation.z = rotation; }
                }
                if (building.id !== 'tower') {
                    mesh(new THREE.BoxGeometry(0.75, 3.9, 0.85), trim, world, x * CELL + 1, height + 1.85, z * CELL - 1);
                    for (const h of [3.4, 3.8]) mesh(new THREE.BoxGeometry(0.9, 0.13, 1), pale, world, x * CELL + 1, height + h, z * CELL - 1);
                }
            }
            // Swags between the inn and house, with a second string over the gate road.
            function lanternString(ax,ay,az,bx,by,bz,sag) {
                const point = t => new THREE.Vector3(ax+(bx-ax)*t,ay+(by-ay)*t-4*t*(1-t)*sag,az+(bz-az)*t);
                const cable = new THREE.CatmullRomCurve3(Array.from({length:13},(_,i)=>point(i/12)));
                mesh(new THREE.TubeGeometry(cable,30,0.018,4,false),timberTown,world);
                for(let i=1;i<12;i++) {
                    const p=point(i/12), drop=i%2 ? 0.22 : 0.43;
                    mesh(new THREE.CylinderGeometry(0.012,0.012,drop,5),timberTown,world,p.x,p.y-drop/2,p.z);
                    const y=p.y-drop;
                    mesh(new THREE.SphereGeometry(0.115,8,6),lanternGlow,world,p.x,y,p.z).scale.y=1.5;
                    for(const side of [-1,1]) mesh(new THREE.CylinderGeometry(0.098,0.098,0.05,8),brass,world,p.x,y+side*0.14,p.z);
                    mesh(new THREE.PlaneGeometry(1.65,1.65),halo,world,p.x,y,p.z).castShadow=false;
                }
            }
            lanternString(17.7,6.1,31.6,30.3,5.9,31.6,1.65);
            lanternString(14.4,4.92,14.8,30.4,5.65,6.1,1.23);
            // The kitchen wing is an open covered porch.
            mesh(new THREE.BoxGeometry(2 * CELL + 0.3, 0.25, 2 * CELL + 0.3), timberTown, world, 1.5 * CELL, 3.72, 8.5 * CELL);
            for (const x of [1.96,7.64]) {
                for (const h of [0.27,3.38]) mesh(new THREE.BoxGeometry(0.4,0.48,0.4),timberTown,world,x,h,24.36);
                const brace = mesh(new THREE.BoxGeometry(0.14,1.24,0.15),timberTown,world,x,3.13,24.81);
                brace.rotation.x = 0.78;
            }
            lanternString(1.96,3.55,24.36,7.64,3.55,24.36,0.39);
            for (const service of services.filter(s => s.id === 'bowyer' || s.id === 'inn')) {
                const { x, z } = service;
                const inward = 1, faceX = (service.doorX ?? x + 1.5) * CELL + 0.05;
                const awning = mesh(new THREE.BoxGeometry(1.5, 0.12, 2.4), new THREE.MeshStandardMaterial({ color: service.color, roughness: 1 }), world, faceX + 0.65, 2.7, z * CELL); awning.rotation.z = -0.15;
                const signCanvas = document.createElement('canvas'); signCanvas.width = 256; signCanvas.height = 64;
                const ctx = signCanvas.getContext('2d');
                if (ctx) {
                    ctx.fillStyle = '#102531'; ctx.fillRect(0, 0, 256, 64);
                    ctx.fillStyle = '#f1bc69'; ctx.fillRect(3, 3, 250, 58);
                    ctx.fillStyle = '#102531'; ctx.fillRect(5, 5, 246, 54);
                    ctx.fillStyle = '#ffe8b8'; ctx.font = 'bold 36px Georgia,serif';
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(service.name, 128, 32);
                    const texture = new THREE.CanvasTexture(signCanvas); texture.encoding = THREE.sRGBEncoding;
                    // Mount the signs on the front lip of the awning, clear of
                    // the plaster, lintel and eaves, even beside the doorstep.
                    const sign = mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }), world, faceX + inward * 1.46, 3.02, z * CELL);
                    mesh(new THREE.BoxGeometry(0.14, 0.82, 2.94), gold, world, faceX + inward * 1.37, 3.02, z * CELL);
                    sign.rotation.y = inward * Math.PI / 2; sign.userData.disposableTexture = texture;
                }
            }
            createMeadows();
            createFountain(brass);
            Interiors.furnish(THREE, world, maze, townWorld, CELL, breeze);
        }
        if (!depth) Refuge.build(THREE, world, townWorld, deepest, { woodTexture, plasterTexture, townWash, clock:breeze });
        warehouseDoor = !depth ? Warehouse.entrance(THREE,world,maze,townWorld) : null;
        if (warehouseDoor) walls.push(...warehouseDoor.walls);
        if (depth) minersMarks();
        if (relief&&depth>0&&depth<=5&&!warehouse&&!(openingFloor&&params.get('lining')==='patina'))
            vaultRibs=VaultCraft.install(THREE,world,maze,depth);
        batchArchitecture();
        if (!depth) shadeTown();
        if (depth && depth <= 3 && !warehouse && !pilotMode) {
            lift = window.MinersLift?.build(THREE,world,combat,reducedMotion);
        }
        if (combat.bronzeToll) updateToll=installToll(exit);
        pumpCovers=depth===1 && window.BridgeMarks?.build(THREE,world,combat);
        if (!depth) rebuildVillage();
        if (!depth) window.Keepsakes?.paint(THREE,world,combat);
        if (depth) registerDungeonDetails();
        if (depth) updateSigns=DungeonSigns.build(THREE,world,combat,MazeWorld,CELL,WALL_HEIGHT);
        buildVillage();
        if(!hero && wellPreview && params.get('bird')==='1') birdStory.rescued=true;
        if(!warehouse && !pilotMode && !drill && depth<=1)
            fisher=Kingfisher.build(THREE,world,combat,birdStory);
        scatterMotes();
        const mains=depth===1&&!warehouse?PumpMains.plan(combat,walls,world):null;
        const stations=[];
        if(maze.drum && relief && !(openingFloor && params.get('lining')==='patina')){
            stations.push(PressureDrum.build(THREE,world,maze.drum,combat.heritage));
        }
        const mural=depth===1&&!warehouse&&window.RoofCarving?.surface(combat,wallSurface);
        if(mural&&relief&&!(openingFloor&&params.get('lining')==='patina')){
            const windows=RoofCarving.record(combat.heritage);
            stations.push(RoofCarving.install(THREE,world,mural,windows));
            if(!pilotMode)carving=RoofCarving.plate(mural,windows);
        }
        chestObjects = [];
        for (const chest of combat.chests) {
            const group = new THREE.Group(); world.add(group); group.position.set(chest.x, 0, chest.z);
            const {lid,wood} = TreasureChest.build(THREE,group,chest.guarded);
            if(depth===1 && !warehouse && relief && !(openingFloor && params.get('lining')==='patina')){
                const station=PumpStations.build(THREE,group,chest,combat.heritage,mains?.get(chest));
                if(station)stations.push(station);
            }
            // A small unclaimed relic floats above the lid. No dynamic lights.
            let gem;
            const item = DungeonCombat.RELICS[chest.relic];
            if (item && chest.state !== 'open' && !(item.bit & combat.relics)) {
                const tint = {ember:0xff9960, thorn:0xa3e66d, lens:0x92d8ff}[chest.relic];
                gem = mesh(new THREE.OctahedronGeometry(.14),
                    new THREE.MeshStandardMaterial({color:tint, emissive:tint, emissiveIntensity:.65, flatShading:true}),
                    group,0,1,0);
                gem.scale.set(.85,1.35,.85);
                gem.castShadow=gem.receiveShadow=false;
                gem.name=item.name;
            }
            chestObjects.push({ chest, lid, wood, gem });
        }
        const [sx, sz] = maze.start;
        // Face the first passage, even when the entrance chamber opens south or east.
        const [tx, tz] = depth ? combat.entryRoute[4] : maze.exit;
        yaw = Math.atan2(sx - tx, sz - tz); pitch = depth ? -0.025 : 0;
        if(resuming){
            position.x=takeover.x;position.z=takeover.z;
            yaw=takeover.yaw;pitch=Math.max(-1.35,Math.min(1.35,takeover.pitch));
        }
        if (playtest && !hero && !pilotMode && !surveyFloor && !districtPreview && !homecoming) {
            const view=Waygate.view(combat,params.get('moment'));
            if(view){
                enterPreview(view,view.pitch);
                lesson={id:params.get('moment'),x:view.x,z:view.z};
            }
        }
        if (!hero && innPreview && !depth && world.userData.inn) {
            const view = world.userData.inn.views[innPreview];
            position.x=view.x; position.z=view.z; groundHeight=position.y=view.feet;
            yaw=view.angle; pitch=view.pitch;
            if (innPreview==='hearth') combat.health = combat.maxHealth - 35;
        }
        if(!hero && familyPreview)enterPreview(Villagers.familyView,Villagers.familyView.pitch);
        if(!hero && shelterPreview){
            const view=ShelterStory.view(shelterPreview);
            enterPreview(view,view.pitch);
        }
        if(!hero && wellPreview){
            if (birdStory.rescued && !ticketVillage) enterPreview({...wellView,angle:.338},-.19);
            else enterPreview(wellView,ticketVillage?-.265:wellView.pitch);
        }
        if (lift && liftPreview && !hero) enterPreview(lift.view,lift.view.pitch);
        if(!hero&&openingFloor&&!pilotMode&&params.get('moment')==='rib'){
            const view=window.VaultCraft?.view(maze,combat);
            if(view)enterPreview(view,.105);
        }
        if(!hero&&openingFloor&&depth<=3&&!pilotMode&&params.get('moment')==='door'){
            const view=window.VaultDoors?.view(combat);
            if(view)enterPreview(view,view.pitch);
        }
        const stationView=!hero && openingFloor===1 && !pilotMode &&
            (carvingPreview ? RoofCarving.view(combat,mural) : fisher?.view(params.get('moment')) ||
                PressureDrum.view(combat,params.get('moment')) ||
                PumpStations.view(combat,params.get('moment')) || PumpMains.view(combat,mains,params.get('moment')));
        if(stationView)enterPreview(stationView,stationView.pitch);
        if (findPreview && !hero) previewTreasure();
        if (bellPreview && !hero) previewBell();
        const practice = openingFloor && !pilotMode && !hero &&
            window.JumpKit?.warning?.(combat,params.get('moment'),CELL,PLAYER_RADIUS);
        if (practice) {
            enterPreview(practice,practice.pitch);
            lesson={id:params.get('moment'),x:practice.x,z:practice.z};
        }
        if (bridgePreview && !hero && pumpCovers) {
            seenCovers.add(maze);
            const cap=pumpCovers.children[0].position, x=cap.x-10.5, z=cap.z+.24;
            if (combat.canStand(x,z,PLAYER_RADIUS)) enterPreview({x,z,angle:Math.atan2(x-cap.x,-1.45)},-.12);
        }
        avatar.position.set(position.x, 0, position.z); avatar.rotation.y = yaw;
        // Keep the way back available without making it the apparent next
        // objective. Once the Ranger leaves these steps, promote it again.
        onLanding = !!(depth && !resuming && !warehouse && !pilotMode && !lesson && near(maze.start));
        landingOffer = onLanding && !saved && hero && depth>hero.highestDepth ? priceLanding() : null;
        const entry = depth === deepest && depth <= 15 && !saved ? Campaign.journal(depth) : '';
        const challenge = DungeonCombat.trials[depth];
        const arrival = combat.gate&&!combat.gate.open ? combat.gate.hint : challenge ? challenge.kind+' · '+challenge.hint : depth > 1 && !saved ? theme.name + ' · ' + maze.rooms[1].name + ' ahead' : '';
        nextShotHint = 0; lastShotHint = null;
        quietAfter = 0;
        revelationUntil = combat.time + 10;
        // On the first landing the player already has a choice to make.
        // Save the full key instructions for the knot at the far stairs.
        const celebration = unlocked && depth === 2 && combat.gate?.kind === 'sweep'
            ? 'Square lit · ' + unlocked.benefit + ' · Sweep cuts roots'
            : unlocked && unlocked.name + ' ✓ ' + unlocked.benefit + ' · ' + (combat.gate ? arrival : entry);
        writeLabel('revelation', resuming||stationView||lesson?.id==='seal'||lesson?.id==='return'?'':practice ? practice.hint : bridgePreview && !hero ? bridgeClue : celebration || arrival || entry);
        gateNote=combat.gate&&!combat.gate.open&&!practice?$('revelation').textContent:'';
        $('revelation').classList.remove('inscription');
        $('revelation').classList.toggle('hidden', !depth);
        updateCamera(0); syncCombat(); updateHud();
        if (lightStudy) lightStudy.surfaces({depth,world,wallTextures,floorTexture,stations,fittings});
        if (safeGraphics || $('lightGraphics').checked) setSurfaceDetail(false);
        return practice;
    }
    let spring = null;
    function dressSpring(room, brass, stone, beam) {
        // Leave room for a chest at the center. The pool is flush with the
        // floor so movement, enemy paths and sightlines stay uninterrupted.
        const [dx,dz] = [[1,1],[1,0],[0,1],[-1,0],[0,-1],[-1,1],[1,-1],[-1,-1]].find(([u,v])=>
            maze.grid[room.cz+v][room.cx+u]===0 && MazeWorld.canStand(maze.grid,room.cx+u,room.cz+v,1,.38)) || [1,0];
        const x=(room.cx+dx)*CELL, z=(room.cz+dz)*CELL;
        const pool = new THREE.Group();
        pool.name = 'Healing spring';
        pool.position.set(x, 0, z); world.add(pool);
        const water = new THREE.MeshBasicMaterial({ color: maze.springUsed ? 0x304557 : 0x1faea9, toneMapped: false });
        const glow = new THREE.MeshBasicMaterial({ color: maze.springUsed ? 0x466071 : 0xabffde, toneMapped: false });
        mesh(new THREE.CylinderGeometry(1.23, 1.28, 0.08, 24), stone, pool, 0, 0.04, 0);
        mesh(new THREE.CylinderGeometry(1.04, 1.04, 0.03, 24), water, pool, 0, 0.09, 0);
        for (const r of [0.48, 0.81, 1.11]) {
            const rim = mesh(new THREE.TorusGeometry(r, r > 1 ? 0.052 : 0.018, 5, 32), r > 1 ? brass : glow, pool, 0, 0.11, 0);
            rim.rotation.x = Math.PI / 2;
        }
        // A luminous cross is readable from any approach. Shared material
        // keeps all of the drops and cross pieces in one static batch.
        for (const scale of [[0.16, 0.68, 0.16], [0.66, 0.15, 0.15], [0.14, 0.14, 0.66]]) {
            beam(pool, glow, 0, 1.14, 0, ...scale);
        }
        for (let i = 0; i < 9; i++) {
            beam(pool, glow, Math.sin(i * 2.4) * 0.52, 0.2 + i * 0.064, Math.cos(i * 2.4) * 0.52,
                0.053, 0.094, 0.053, Math.PI / 4);
        }
        spring = { x, z, water, glow };
    }
    function registerDungeonDetails() {
        // Use the same frustum compaction as the village trees. The many
        // plain boxes are cheaper to submit than to test and repack every
        // turn. Never move raycast targets or per-instance stone colors.
        lastView.identity();
        for (const batch of world.children) {
            if (!batch.isInstancedMesh || batch.instanceColor || walls.includes(batch) ||
                batch.geometry.type === 'BoxGeometry') continue;
            batch.geometry.computeBoundingSphere();
            const instances = [];
            for (let slot = 0; slot < batch.count; slot++) {
                const matrix = new THREE.Matrix4();
                batch.getMatrixAt(slot, matrix);
                const bounds = batch.geometry.boundingSphere.clone().applyMatrix4(matrix);
                instances.push({ matrix, bounds, slot });
            }
            groves.push({ grove: batch, trees: instances });
        }
    }
    // Bake colored facets into double-sided layers. All stems start on
    // solid cell boundaries, leaving the center of each passage unobstructed.
    function cavernGarden(theme) {
        const random = MazeWorld.random(maze.seed + ':garden:' + depth);
        const district = (depth - 1) % 5;
        const [shadow, middle, tip, highlight] = [
            [0x0c2636, 0x27645b, 0x86b46e, 0xffd482], // jasmine
            [0x092d39, 0x167373, 0x8acfb1, 0xabffef], // kelp
            [0x371937, 0x964031, 0xf29047, 0xffdf74], // embers
            [0x241732, 0x753980, 0xcf73c2, 0xfadfff], // amethyst
            [0x172039, 0x495491, 0xb0aee2, 0xffcb6b]  // night lilies
        ][district].map(c => new THREE.Color(c).convertSRGBToLinear());
        const positions = [], colors = [], indices = [];
        function point(x,y,z,c,k) {
            positions.push(x,y,z);
            colors.push(c.r*k,c.g*k,c.b*k);
        }
        // A hooked, folded leaf, or a straight-sided prism in the mines.
        function frond(x,y,z, angle, sweep, length, width, mineral, bloom) {
            const vx = Math.cos(angle), vz = Math.sin(angle);
            const k = 0.65 + random()*0.44, i = positions.length / 3;
            const a = sweep * (mineral ? 0.76 : 0.34), h = length * (mineral ? 0.7 : 0.64);
            const pigment = bloom ? highlight : tip;
            point(x,y,z,shadow,0.8);
            point(x + vx*a - vz*width, y+h, z + vz*a + vx*width, middle,k*0.85);
            point(x + vx*a, y+h+width*0.61, z + vz*a, bloom ? tip : middle,k*1.21);
            point(x + vx*a + vz*width, y+h, z + vz*a - vx*width, bloom ? pigment : middle,k);
            point(x+vx*sweep, y+length, z+vz*sweep, pigment,k);
            indices.push(i,i+1,i+2, i,i+2,i+3, i+1,i+2,i+4, i+2,i+3,i+4);
        }
        // Separate room bounds let Three reject whole gardens outside the
        // camera frustum without changing a single frond or its random seed.
        const mat = new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,toneMapped:false});
        for (const room of maze.rooms) {
            positions.length = colors.length = indices.length = 0;
            const mineral = room.kind === 'foundry' || room.kind === 'mine' || district === 2 || district === 3;
            const wet = district === 1 || room.kind === 'cistern';
            for (const [x,z] of room.cells) {
                for (const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]) {
                    if (!maze.grid[z+dz][x+dx]) continue;
                    const entry = room.kind === 'arrival';
                    if (!entry && random() > (wet ? 0.68 : 0.41)) continue;
                    const edge = 0.94 * (random()<0.5 ? -1 : 1);
                    const surface=wallSurface(x+dx/2,z+dz/2,-dx,-dz);
                    if(!surface)continue;
                    const size = (entry ? 1.18 : 0.74) * (0.46 + random()*0.69);
                    for (let j=0; j<15; j++) {
                        const u = random()*2-1;
                        const h = size * (1-Math.abs(u)*0.72) * (0.28+random());
                        const root=surface.sample(-edge-u*.67,.11);
                        frond(root.x,0,root.z,Math.atan2(root.nz,root.nx)+u*1.5,
                            (mineral?0.26:0.49)*random()+0.12,h,0.05+random()*0.115,mineral,j%5===0);
                    }
                    // Trails of foliage hang unevenly below the vault.
                    if (mineral && !entry) continue;
                    for (let j=0; j<4; j++) {
                        const u = random()*1.6-0.8, n = Math.floor(random()*(wet?12:7))+4;
                        for (let l=0; l<n; l++) {
                            const b = u+0.13*Math.sin(l*0.74+j);
                            const root=surface.sample(-edge-b,.025);
                            frond(root.x,5.97-l*0.16,root.z,Math.atan2(root.nz,root.nx)+1.11*(l%2?1:-1),
                                0.22+random()*0.23,-0.29-random()*0.19,0.084+random()*0.07,false,l===n-1);
                        }
                    }
                }
            }
            if (!indices.length) continue;
            const foliage = new THREE.BufferGeometry();
            foliage.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
            foliage.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
            foliage.setIndex(indices);
            const growth = mesh(foliage,mat,world);
            growth.name = 'Understory · ' + theme.name;
            growth.castShadow = false;
        }
    }
    // Enamel skylights and tilted fans of colored light. Each room has
    // a single source and spill. Rays fade as the player crosses them.
    function vaultLight(theme, brass) {
        const common = {
            uniforms: { sun: { value: new THREE.Color(theme.accent) }, clockTime:breeze },
            transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending,
            vertexShader:`varying vec2 v; varying float fade;
                void main() {
                    v = uv;
                    vec4 p = vec4(position,1.);
                    #ifdef USE_INSTANCING
                        p = instanceMatrix * p;
                    #endif
                    p = modelViewMatrix * p;
                    fade = smoothstep(.38,1.8,-p.z)*(1.-smoothstep(14.,26.,-p.z));
                    gl_Position = projectionMatrix * p;
                }`
        };
        const glass = new THREE.ShaderMaterial({ ...common, fragmentShader:`
            varying vec2 v; varying float fade;
            uniform vec3 sun;
            void main() {
                vec2 p = v*2.-1.;
                float r = length(p);
                float a = atan(p.y,p.x+.0001);
                float petal = cos(8.*a);
                float tracery = abs(r - (.48+.195*petal));
                float ring = min(abs(r-.76),abs(r-.83));
                float rays = smoothstep(.1,.3,abs(sin(a*8.)));
                float ink = .18+.28*rays+.4*smoothstep(.08,.14,abs(petal));
                float seams = 1.-smoothstep(.009,.03,min(ring,tracery));
                float core = 1.-smoothstep(.02,.36,r);
                vec3 pigment = mix(sun,vec3(1.,.75,.34),seams);
                float edge = 1.-smoothstep(.77,.96,r);
                gl_FragColor=vec4(pigment+core,fade*(edge*ink+seams*.52+core));
            }` });
        const shaft = new THREE.ShaderMaterial({ ...common, fragmentShader:`
            varying vec2 v; varying float fade;
            uniform vec3 sun; uniform float clockTime;
            void main() {
                float x = (v.x-.5)*2. + (v.y-.5)*.54;
                float u = x/(1.1-.49*v.y);
                float veil = 1.-smoothstep(.16,.94,abs(u));
                float lines = sin(26.*u + sin(19.*u + clockTime*.15));
                float glint = pow(max(0.,lines),6.);
                float strength = veil*fade*(.038+.095*v.y+.062*glint);
                gl_FragColor = vec4(sun, strength);
            }` });
        const pool = new THREE.ShaderMaterial({ ...common, fragmentShader:`
            varying vec2 v; varying float fade; uniform vec3 sun;
            void main() {
                vec2 p=v*2.-1.;
                float intensity=1.-smoothstep(.0,.96,length(p));
                gl_FragColor=vec4(sun,.22*fade*intensity);
            }` });
        const panel = new THREE.PlaneGeometry(1,1);
        function plane(parent, material, x,y,z,w,h,horizontal) {
            const m = mesh(panel,material,parent,x,y,z);
            m.scale.set(w,h,1); m.castShadow=false;
            if(horizontal) m.rotation.x=-Math.PI/2;
        }
        return (group,room)=>{
            const landing = room.kind === 'arrival';
            const placement = new THREE.Group();
            group.add(placement);
            if (landing) {
                const [dx,dz]=maze.approach;
                placement.rotation.y=Math.atan2(dx,dz);
                placement.translateZ(Math.min(6,(room.x2-room.x1)*CELL*.33));
            } else {
                placement.rotation.y=room.cx*0.72;
                placement.position.x = (room.kind==='foundry'||room.kind==='chapel'||room.kind==='cistern') ? 3.2 : 0;
            }
            const crown = mesh(new THREE.TorusGeometry(1.94,.088,6,32),brass,placement,0,5.87,0);
            crown.rotation.x=Math.PI/2;
            plane(placement,glass,0,5.88,0,4.7,4.7,true);
            plane(placement,pool,1.32,.021,0,7.8,5.7,true);
            plane(placement,shaft,.66,2.97,0,5.1,5.86,false);
            const cross = new THREE.Group(); placement.add(cross);
            cross.rotation.y=Math.PI/2;
            plane(cross,shaft,.59,2.97,.66,4.6,5.86,false);
        };
    }
    function dressRooms({ timber, brass, trim, metal, amber, teal, halo, decorated }) {
        const unit = new THREE.BoxGeometry();
        const theme = MazeWorld.theme(depth);
        cavernGarden(theme);
        const skylight = vaultLight(theme, brass);
        const stone = new THREE.MeshStandardMaterial({ color: theme.stone, map: wallTextures[0], roughness: 1 });
        const enamel = new THREE.MeshBasicMaterial({ color: theme.accent, toneMapped: false });
        const wine = new THREE.MeshStandardMaterial({ color: 0x7c2632, map: plasterTexture });
        const jade = new THREE.MeshStandardMaterial({ color: 0x105355, map: plasterTexture });
        const beam = (parent, mat, x, y, z, w, h, d, tilt = 0) => {
            const m = mesh(unit, mat, parent, x, y, z);
            m.scale.set(w, h, d);
            m.rotation.z = tilt;
            return m;
        };
        for (const room of maze.rooms) {
            const { kind, cx, cz } = room;
            const group = new THREE.Group();
            group.position.set(cx * CELL, 0, cz * CELL);
            world.add(group);
            skylight(group,room);
            const hot = kind === 'foundry', wet = kind === 'cistern';
            const mine = kind === 'mine' || kind === 'gallery';
            // Chamfer deep corners with stepped diagonal corbels. The wider
            // courses sit above the camera, the foot stays within wall clearance.
            for (const [x, z] of room.cells) {
                const sx = Math.sign(x - cx), sz = Math.sign(z - cz);
                if (!sx || !sz || !maze.grid[z][x + sx] || !maze.grid[z + sz][x]) continue;
                const corbel = new THREE.Group();
                if(!mountWall(corbel,x+sx/2,z+sz/2,-sx,-sz))continue;
                world.add(corbel);
                beam(corbel, mine ? timber : stone, 0, 2.3, 0.13, 0.78, 4.6, 0.39);
                beam(corbel, trim, 0, 4.35, 0.39, 1.65, 0.68, 0.62);
                beam(corbel, mine ? timber : stone, 0, 5.36, 0.7, 3.3, 1.34, 1.35);
                beam(corbel, hot ? amber : brass, 0, 4.73, 1.38, 2.78, 0.08, 0.06);
            }
            // Trim, rivets and braces stay within 0.2m of a solid column.
            for (const [x, z] of room.pillars || []) {
                const px = x * CELL, pz = z * CELL;
                if (maze.grid.contours) {
                    // A column joined to a curved wall has no independent
                    // footprint. Wrap only free-standing pillars in collars.
                    const attached = maze.grid.contours.some(loop =>
                        loop.some(([u,v]) => (u-x)**2+(v-z)**2 < .25));
                    if (!attached) {
                        for (const y of [.22,5.78])
                            mesh(new THREE.CylinderGeometry(1.79,1.79,.44,16), hot ? metal : trim, world, px,y,pz);
                        for (const y of [.48,4.12,5.53])
                            mesh(new THREE.CylinderGeometry(1.76,1.76,.082,16), hot ? amber : brass, world, px,y,pz);
                    }
                    continue;
                }
                for (const y of [0.22, 5.78]) beam(world, hot ? metal : trim, px, y, pz, 3.55, 0.44, 3.55);
                for (const y of [0.48, 4.12, 5.53]) beam(world, hot ? amber : brass, px, y, pz, 3.45, 0.082, 3.45);
                for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
                    beam(world, hot ? metal : stone, px + sx * 1.52, 3, pz + sz * 1.52, 0.32, 5.24, 0.32);
                }
            }
            // High overhead structures distinguish chambers without narrowing
            // a passage or intersecting a line of fire at character height.
            if (mine || hot || kind === 'barracks') {
                const cross=[];
                for (const z of [-CELL, 0, CELL]) {
                    const span=VaultCraft.beamSpan(maze,room,false,z);
                    if(!span)continue;
                    cross.push({z,span});
                    beam(group,hot?metal:timber,span.middle,5.69,z,span.length,.52,.42);
                    for(const x of [span.left+.4,span.right-.4]){
                        beam(group,metal,x,5.69,z,.28,.68,.48);
                        beam(group,brass,x,5.37,z,.38,.08,.56);
                    }
                }
                if(mine)for(const x of [-1.24,1.24]){
                    const span=VaultCraft.beamSpan(maze,room,true,x);
                    if(!span)continue;
                    beam(group,timber,x,5.22,span.middle,.16,.23,span.length);
                    for(const z of [span.left+.37,span.right-.37])
                        beam(group,metal,x,5.55,z,.21,.95,.18);
                    for(const {z,span:tie} of cross){
                        if(x>tie.left&&x<tie.right&&z>span.left&&z<span.right)
                            beam(group,brass,x,5.4,z,.21,.28,.22);
                    }
                    for(let z=span.left+.84;z<span.right-.35;z+=1.51)
                        beam(group,metal,x,5.07,z,.21,.09,.15);
                }
            }
            if (kind === 'arrival' || kind === 'descent' || kind === 'chapel') {
                const rail = new THREE.Group(); group.add(rail);
                if (kind === 'arrival' && maze.approach) rail.rotation.y = Math.atan2(maze.approach[0], maze.approach[1]);
                const length = Math.min(8, Math.min(room.x2 - room.x1, room.z2 - room.z1) * CELL * 0.5);
                const z = kind === 'arrival' ? length / 2 : 0;
                if (kind === 'arrival') {
                    // A keyed arch frames the first door from the landing.
                    const mouth = (room.x2 - room.x1 + 1) * CELL / 2;
                    for (const side of [-1, 1]) {
                        // Raking pools of lamplight on the stepped walls either
                        // side of the landing. Only these two sconces cast light.
                        const [dx, dz] = maze.approach;
                        const x = cx + 2 * (dx + side * dz), z = cz + 2 * (dz - side * dx);
                        const lamp = new THREE.Group();
                        if (maze.grid[z]?.[x] === 0 && maze.grid[z + dz]?.[x + dx] &&
                            mountWall(lamp,x+dx/2,z+dz/2,-dx,-dz)) {
                            decorated.add(z * maze.size + x);
                            lamp.position.y=2.36;
                            lamp.rotation.y+=Math.PI; // The lamp projects along local −Z.
                            world.add(lamp);
                            beam(lamp, trim, 0, 0, -0.05, 0.82, 2.06, 0.15);
                            beam(lamp, amber, 0, 0, -0.16, 0.48, 0.95, 0.16);
                            for (const s of [-1, 1]) {
                                beam(lamp, brass, 0, s * 0.53, -0.14, 0.72, 0.13, 0.28);
                                beam(lamp, metal, s * 0.15, 0, -0.25, 0.036, 0.97, 0.05);
                            }
                            mesh(new THREE.PlaneGeometry(5, 5), halo, lamp, 0, 0, -0.31).castShadow = false;
                            const flame = new THREE.PointLight(0xff9444, 2.1, 6.8, 1.6);
                            flame.position.set(-side * 0.56, 0, -1.18);
                            lamp.add(flame);
                        }
                        // Suspended gilt lanterns lead the eye into the arch.
                        // Their lower finials clear the full player jump.
                        for (const j of [0,1]) {
                            const x = side*(2.63+j*1.29), y = 3.94+j*0.45+side*0.17;
                            const hook = new THREE.Group();
                            rail.add(hook);
                            hook.position.set(x,y,mouth*(j?0.46:0.71));
                            const drop = WALL_HEIGHT-y;
                            beam(hook,metal,0,drop/2,0,.032,drop,.032);
                            mesh(new THREE.SphereGeometry(.24,8,6),j ? enamel : amber,hook).scale.y=1.45;
                            for (const sign of [-1,1]) {
                                mesh(new THREE.CylinderGeometry(.16,.16,.09,8),brass,hook,0,sign*.31,0);
                                beam(hook,brass,.164*sign,0,-.166,.034,.54,.04);
                            }
                            beam(hook,brass,0,-.42,0,.12,.12,.12,Math.PI/4);
                            mesh(new THREE.PlaneGeometry(2.4,2.4),halo,hook,0,0,-.26).castShadow=false;
                        }
                        beam(rail, trim, side * 1.88, 1.58, mouth, 0.74, 3.16, 0.45);
                        beam(rail, brass, side * 1.88, 3.12, mouth, 1, 0.17, 0.52);
                        beam(rail, enamel, side * 1.88, 1.83, mouth - 0.23, 0.07, 1.68, 0.03);
                    }
                    DeepLandmarks.build(THREE,rail,depth,mouth);
                    // Carry the first rescue story into the landing itself.
                    // These stay above or beside the walkable arch opening.
                    if (depth === 2) {
                        for (const side of [-1,1]) for (let i=0; i<3; i++) {
                            const x = side * (2.2 + i*.48);
                            beam(rail, metal, x, 4.68, mouth-.5, .045, 2.64, .045);
                            mesh(new THREE.TorusGeometry(.125,.035,5,12,Math.PI*1.6), brass,
                                rail, x, 3.24, mouth-.5).rotation.z = 1.6;
                        }
                    }
                    if (depth === 3) {
                        const scarf = new THREE.MeshStandardMaterial({ color: 0xffcf43, roughness: 1 });
                        beam(rail, scarf, 1.88, 2.86, mouth-.29, .8, .29, .12, .08);
                        for (const sign of [-1,1]) {
                            const len = sign < 0 ? 1.6 : 1.03;
                            beam(rail, scarf, 1.88+sign*.15, 2.85-len/2, mouth-.37, .23, len, .06, sign*.15);
                            beam(rail, wine, 1.88+sign*.22, 3-len, mouth-.41, .23, .06, .02, sign*.15);
                        }
                        beam(rail, scarf, 1.88, 2.81, mouth-.43, .34, .34, .16, .72);
                    }
                    if (depth === 4 || depth === 5) {
                        // Six miners' tags flank Rowan's central mark.
                        for (const side of [-1,1]) for (let j=0;j<3;j++) {
                            const x = side*(.5+j*.42), y = 4.36-j*.22;
                            beam(rail, brass, x, y+.36, mouth-.28, .024, .76, .04);
                            beam(rail, depth===4 ? brass : amber, x, y, mouth-.3, .23, .23, .065, Math.PI/4);
                        }
                    }
                    for (let i = -6; i <= 6; i++) {
                        const a = i * Math.PI / 13, y = 3.19 + Math.cos(a) * 1.88;
                        const x = Math.sin(a) * 1.88;
                        beam(rail, i === 0 ? brass : i % 2 ? trim : stone, x, y, mouth, 0.51, i ? 0.76 : 1.12, 0.46, -a);
                        beam(rail, enamel, x, y, mouth - 0.24, i ? 0.39 : 0.25, i ? 0.05 : 0.25, 0.04, i ? -a : Math.PI / 4);
                    }
                }
                beam(rail, kind === 'descent' ? jade : wine, 0, 0.002, z, 2.58, 0.005, length);
                for (const side of [-1, 1]) {
                    beam(rail, brass, side * 1.16, 0.006, z, 0.055, 0.005, length);
                    for (let j = 1; j < length; j++) {
                        const knot = beam(rail, brass, side * 1.16, 0.008, z + j - length / 2, 0.17, 0.003, 0.17);
                        knot.rotation.y = Math.PI / 4;
                    }
                }
            }
            const fixtures = landmarkWalls(room, decorated);
            if (hot) dressFoundry(group, fixtures, beam, { brass, metal, trim, amber, halo });
            else if (kind === 'chapel') dressChapel(group, fixtures, beam, { brass, timber, trim, teal });
            else for (const frame of fixtures) {
                if (mine) {
                    // Exposed crystals with raking timber shoring.
                    for (const side of [-1, 1]) beam(frame, timber, side * 1.08, 2.6, 0.09, 0.22, 4.1, 0.18, side * 0.15);
                    beam(frame, timber, 0, 4.62, 0.09, 2.78, 0.23, 0.2);
                    for (let i = -2; i <= 2; i++) {
                        const h = 1.34 - Math.abs(i) * 0.35;
                        beam(frame, brass, i * 0.32, 1.36 + h / 2, 0.09, 0.28, h, 0.14, -i * 0.34);
                        beam(frame, enamel, i * 0.32, 1.36 + h / 2, 0.18, 0.15, h * 0.84, 0.06, -i * 0.34);
                    }
                } else if (wet) {
                    // Recessed sluice grilles with luminous water behind them.
                    beam(frame, trim, 0, 1.5, 0.04, 2.34, 3, 0.08);
                    beam(frame, teal, 0, 0.48, 0.1, 1.94, 0.87, 0.04);
                    for (let i = -3; i <= 3; i++) beam(frame, metal, i * 0.31, 1.46, 0.17, 0.11, 2.92, 0.1);
                    for (const y of [1.08, 2.82]) beam(frame, brass, 0, y, 0.2, 2.34, 0.1, 0.09);
                } else if (kind === 'barracks') {
                    // Twin bunks with folded blankets under a wooden canopy.
                    frame.name='Barracks bunks';
                    for (const side of [-1, 1]) beam(frame, timber, side * 1.26, 1.63, 0.1, 0.16, 3.26, 0.2);
                    for (const y of [0.42, 1.74]) {
                        beam(frame, timber, 0, y, 0.11, 2.58, 0.19, 0.22);
                        beam(frame, wine, -0.36, y + 0.19, 0.13, 1.61, 0.23, 0.23);
                        beam(frame, jade, 0.83, y + 0.21, 0.13, 0.66, 0.24, 0.22, 0.12);
                    }
                    beam(frame, timber, 0, 3.23, 0.1, 2.89, 0.18, 0.21);
                } else {
                    // Swallowtail standards bearing the lantern guild's diamond.
                    const cloth = kind === 'arrival' ? wine : jade;
                    beam(frame, brass, 0, 4.77, 0.12, 2.04, 0.09, 0.15);
                    beam(frame, cloth, 0, 3.36, 0.07, 1.52, 2.8, 0.1);
                    for (const side of [-1, 1]) {
                        beam(frame, cloth, side * 0.44, 1.93, 0.07, 0.62, 0.62, 0.08, Math.PI / 4);
                        beam(frame, brass, side * 0.66, 3.29, 0.13, 0.04, 2.88, 0.04);
                    }
                    beam(frame, brass, 0, 3.3, 0.14, 0.74, 0.74, 0.05, Math.PI / 4);
                    beam(frame, cloth, 0, 3.3, 0.17, 0.59, 0.59, 0.04, Math.PI / 4);
                    beam(frame, enamel, 0, 3.3, 0.2, 0.23, 0.23, 0.04, Math.PI / 4);
                }
            }
            if (wet) dressSpring(room, brass, stone, beam);
            if (kind === 'chapel' || wet || hot) {
                const rim = wet ? teal : hot ? amber : brass;
                for (let i = 0; i < 16; i++) {
                    const a = i * Math.PI / 8;
                    const x = Math.sin(a) * 2.4, z = Math.cos(a) * 2.4;
                    beam(group, rim, x, 0.01, z, 0.98, 0.007, 0.085).rotation.y = a;
                    beam(group, metal, x, 4.78, z, 0.98, 0.18, 0.14).rotation.y = a;
                    if (i % 2) continue;
                    beam(group, brass, x, 5.36, z, 0.054, 1.28, 0.054);
                    beam(group, rim, x, 4.55, z, 0.16, 0.38, 0.16);
                    if (!wet) mesh(new THREE.PlaneGeometry(2.4, 2.4), halo, group, x, 4.55, z).castShadow = false;
                }
            }
        }
    }
    // A wide fitting needs a whole stretch of masonry. A centre point on
    // a turn may be valid even when one end reaches across an open doorway.
    function landmarkWalls(room, decorated) {
        const fixtures = [];
        const wide=['barracks','chapel','foundry','mine','gallery'].includes(room.kind);
        const half=wide?1.48:1.17;
        for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
            const candidates=[];
            for (const [x, z] of room.cells) {
                if (!maze.grid[z - dz][x - dx] || decorated.has(z * maze.size + x)) continue;
                const across = Math.abs((x - room.cx) * dz - (z - room.cz) * dx);
                const along = (room.cx - x) * dx + (room.cz - z) * dz;
                if (along <= 0 || across > along) continue;
                if (wide && maze.doors?.some(door=>(door.x-x)**2+(door.z-z)**2<=5)) continue;
                candidates.push({x,z,score:across * maze.size - along});
            }
            candidates.sort((a,b)=>a.score-b.score);
            for(const {x,z} of candidates) {
                const wall=wallSurface(x-dx/2,z-dz/2,dx,dz,half);
                if(!wall)continue;
                const p=wall.sample();
                // Measure the gap at both edges and every bend, including
                // the closing seam. Try the next wall if this one curls away.
                const unsupported=u=>{
                    const q=wall.sample(u);
                    return Math.abs((q.x-p.x)*p.nx+(q.z-p.z)*p.nz)>.14;
                };
                if(unsupported(-half)||unsupported(half)||wall.cuts.some(unsupported))continue;
                decorated.add(z * maze.size + x);
                const frame = new THREE.Group();
                frame.position.set(p.x,0,p.z);
                frame.rotation.y=Math.atan2(p.nx,p.nz);
                world.add(frame);
                fixtures.push(frame);
                break;
            }
        }
        return fixtures;
    }
    function dressChapel(group, fixtures, beam, { brass, timber, trim, teal }) {
        hangBell(group, brass, 5.53);
        beam(group, timber, 0, 5.72, 0, 12, 0.43, 0.51);
        const violet = new THREE.MeshBasicMaterial({ color: 0x9251df, toneMapped: false });
        for (const wall of fixtures) {
            wall.name = 'Chapel rose window';
            // Eight luminous lancets repeat the gate diamond as a leaded rose.
            const disc = mesh(new THREE.CylinderGeometry(1.41, 1.41, 0.10, 24), trim, wall, 0, 3.06, 0.055);
            disc.rotation.x = Math.PI / 2;
            mesh(new THREE.TorusGeometry(1.37, 0.052, 5, 32), brass, wall, 0, 3.06, 0.117);
            for (let i = 0; i < 8; i++) {
                const ray = new THREE.Group(); wall.add(ray);
                ray.position.y = 3.06; ray.rotation.z = i * Math.PI / 4;
                beam(ray, brass, 0, 0.75, 0.123, 0.53, 0.53, 0.031, Math.PI / 4);
                beam(ray, i % 2 ? violet : teal, 0, 0.75, 0.149, 0.42, 0.42, 0.032, Math.PI / 4);
                beam(ray, violet, 0, 1.20, 0.136, 0.10, 0.10, 0.04, Math.PI / 4);
            }
            beam(wall, brass, 0, 3.06, 0.137, 0.53, 0.53, 0.06, Math.PI / 4);
            beam(wall, teal, 0, 3.06, 0.18, 0.36, 0.36, 0.05, Math.PI / 4);
            beam(wall, brass, 0, 1.53, 0.1, 2.81, 0.09, 0.25);
            for (const side of [-1, 1]) {
                beam(wall, trim, side * 1.47, 2.94, 0.08, 0.16, 3.02, 0.18);
                beam(wall, brass, side * 0.74, 4.88, 0.12, 0.085, 1.79, 0.08, side * 1.02);
            }
        }
    }
    function dressFoundry(group, fixtures, beam, { brass, metal, trim, amber, halo }) {
        const ember = new THREE.MeshBasicMaterial({ color: 0xfb2f0b, toneMapped: false });
        // A suspended casting ladle with a hot lip and twin iron hangers.
        const pot = new THREE.Group(); group.add(pot);
        pot.name = 'Casting ladle';
        pot.position.y = 4.48; pot.rotation.z = -0.14;
        mesh(new THREE.CylinderGeometry(1.16, 0.81, 1.21, 12), metal, pot);
        mesh(new THREE.CylinderGeometry(1.18, 1.12, 0.155, 12), amber, pot, 0, 0.57);
        for (const side of [-1, 1]) {
            beam(group, metal, side * 1.09, 5.08, 0, 0.14, 1.88, 0.23);
            beam(pot, brass, side * 1.035, -0.06, 0, 0.26, 0.4, 0.43);
        }
        mesh(new THREE.CylinderGeometry(0.89, 0.84, 0.12, 12), brass, pot, 0, -0.54);
        for (const wall of fixtures) {
            wall.name = 'Foundry furnace';
            beam(wall, trim, 0, 2.3, 0.065, 2.95, 4.58, 0.13);
            beam(wall, ember, 0, 1.47, 0.137, 2.38, 1.93, 0.035);
            for (let i = -4; i <= 4; i++) {
                const height = 0.79 + 0.45 * Math.sin(i * 4);
                beam(wall, amber, i * 0.253, 0.57 + height / 2, 0.166, 0.275, height, 0.031);
                beam(wall, metal, i * 0.253, 1.47, 0.207, 0.079, 2.04, 0.075);
            }
            for (const y of [0.46, 2.48, 4.53]) beam(wall, metal, 0, y, 0.18, 2.94, 0.15, 0.18);
            for (const side of [-1, 1]) {
                beam(wall, brass, side * 1.27, 1.46, 0.167, 0.13, 1.92, 0.093);
                beam(wall, brass, 0, 3.49, 0.182, 0.11, 1.44, 0.086, side * 0.79);
            }
            mesh(new THREE.PlaneGeometry(4.8, 5.3), halo, wall, 0, 1.45, 0.306).castShadow = false;
            const spill = mesh(new THREE.PlaneGeometry(5.6, 6), halo, wall, 0, 0.012, 0.97);
            spill.rotation.x = -Math.PI / 2; spill.castShadow = false;
        }
    }
    function shadeTown() {
        // For standard surfaces the direct term is proportional to max(N·L, 0).
        // Skip its BRDF on the unlit side, including 16 soft-shadow taps for the
        // sun. Keep indirect light, emission and the existing surface shaders.
        const point = 'getPointDirectLightIrradiance( pointLight, geometry, directLight );';
        const sun = 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );';
        const facing = '\n directLight.visible = directLight.visible && dot(geometry.normal, directLight.direction) > 0.;';
        const lights = THREE.ShaderChunk.lights_fragment_begin
            .replace(point, point + facing)
            .replace(sun, sun + facing)
            .replaceAll('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,');
        const seen = new Set();
        world.traverse(({material}) => {
            if (!material?.isMeshStandardMaterial || material.isMeshPhysicalMaterial || seen.has(material)) return;
            seen.add(material);
            const prepare = material.onBeforeCompile, key = material.customProgramCacheKey();
            material.customProgramCacheKey = () => key + '|town-light';
            material.onBeforeCompile = function (shader, context) {
                prepare.call(this, shader, context);
                shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', lights);
            };
        });
    }
    // Break the long, flat runs of stone and plaster into warm and cool washes.
    // World coordinates keep brush marks continuous over separately batched faces.
    function townWash(material) {
        material.onBeforeCompile = shader => {
            shader.vertexShader = 'varying vec3 washPosition;\n' + shader.vertexShader.replace('#include <project_vertex>', `
                vec4 washPoint = vec4(transformed, 1.);
                #ifdef USE_INSTANCING
                    washPoint = instanceMatrix * washPoint;
                #endif
                washPosition = (modelMatrix * washPoint).xyz;
                #include <project_vertex>`);
            shader.fragmentShader = `varying vec3 washPosition;
                float dab(vec2 p) {
                    vec2 i = floor(p), t = fract(p);
                    t = smoothstep(.17,.83,t);
                    vec4 m = fract(vec4(i.x,i.x+1.,i.x,i.x+1.) * .1031 +
                                   vec4(i.y,i.y,i.y+1.,i.y+1.) * .2197);
                    m = fract(m*(m+18.23)*(m+4.91));
                    return mix(mix(m.x,m.y,t.x),mix(m.z,m.w,t.x),t.y);
                }
            ` + shader.fragmentShader.replace('#include <map_fragment>', `
                #include <map_fragment>
                vec3 v = washPosition;
                bool path = v.y < .06;
                float field = 0.;
                vec2 paper = path ? v.xz : vec2(v.x+v.z,v.y);
                float wash = dab(paper*.48);
                float stroke = dab(vec2(paper.x*2.2,(paper.y+paper.x*.23)*7.)+wash*2.);
                float grain = dab(paper*vec2(6.,21.)+stroke*1.6);
                float stain = smoothstep(.25,.78,wash*.64+stroke*.27+grain*.09);
                vec3 paint = mix(vec3(.55,.58,.77),vec3(1.04,.91,.81),stain);
                if (path) {
                    float runoff = smoothstep(.05,.68,dab(v.xz*.19)*.76+wash*.24);
                    paint *= mix(vec3(.41,.57,.73),vec3(1.02,.93,.88),runoff);
                    field = smoothstep(37.,45.,max(v.x,v.z)+4.*(wash-.5));
                    vec3 meadow = mix(vec3(.026,.084,.078),vec3(.32,.42,.095),runoff*stain+.18*grain);
                    diffuseColor.rgb = mix(diffuseColor.rgb, meadow, field);
                } else {
                    paint *= mix(vec3(.35,.42,.51),vec3(1.),smoothstep(.03,1.35,v.y+stroke*.4));
                    paint *= 1. - .28*smoothstep(0.,1.,fract((v.y+wash*.04)/2.8));
                }
                diffuseColor.rgb *= paint*(.91+.18*grain);
            `);
            // Tint and relief follow the same grass boundary. Preserve the
            // derivatives on both sides, including at a tile's edge.
            if(material.bumpMap)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
                THREE.ShaderChunk.normal_fragment_maps.replace('dHdxy_fwd()', 'dHdxy_fwd() * (1. - field)'));
        };
        return material;
    }
    function hearthGlass() {
        const bounds=townWorld.bounds.find(b=>b.building==='inn');
        const inn=bounds ? new THREE.Vector4(bounds.x1,bounds.z1,bounds.x2,bounds.z2) : new THREE.Vector4(0,0,0,0);
        const material = new THREE.ShaderMaterial({
            transparent:true, depthWrite:false, side:THREE.DoubleSide, uniforms:{clockTime:breeze,inn:{value:inn}},
            vertexShader:`uniform vec4 inn; varying vec2 pane; varying float lamp; varying float distanceToPane;
                void main() {
                    pane = uv;
                    vec4 p = vec4(position,1.);
                    vec4 center = vec4(0.,0.,0.,1.);
                    #ifdef USE_INSTANCING
                        p = instanceMatrix * p;
                        center = instanceMatrix * center;
                    #endif
                    vec3 windowCenter = (modelMatrix*center).xyz;
                    lamp = fract(dot(windowCenter,vec3(.14,.33,.51)));
                    // Viewed from inside, only the high pane facing Bellwick's
                    // northern sun catches it. Other panes show the sky.
                    if (all(greaterThan(cameraPosition.xz,inn.xy)) && all(lessThan(cameraPosition.xz,inn.zw)) &&
                        all(greaterThanEqual(windowCenter.xz,inn.xy-.02)) && all(lessThanEqual(windowCenter.xz,inn.zw+.02))) {
                        lamp = windowCenter.z < inn.y+.02 && windowCenter.y > 2.8 ? .38 : 0.;
                    }
                    vec4 eye = modelViewMatrix*p;
                    distanceToPane = length(eye.xyz);
                    gl_Position=projectionMatrix*eye;
                }`,
            fragmentShader:`varying vec2 pane; varying float lamp; varying float distanceToPane; uniform float clockTime;
                void main() {
                    vec2 p = pane-.5;
                    float hot = 1.-smoothstep(.03,.67,length(p+vec2(.17*sin(lamp*17.),.15)));
                    float lit = smoothstep(.06,.32,lamp)*smoothstep(1.,7.,distanceToPane);
                    vec3 cool = mix(vec3(.19,.26,.40),vec3(.73,.69,.81),pane.y);
                    vec3 warm = mix(vec3(.89,.29,.11),vec3(1.,.93,.59),hot);
                    float flicker = 1.+.043*sin(clockTime*2.+lamp*12.)+.017*sin(clockTime*6.);
                    gl_FragColor = vec4(mix(cool,warm*flicker,lit), .23+.62*lit);
                }`
        });
        material.userData.glazing = true;
        return material;
    }
    function frameHouse(building, roof, timber, plaster, brass, shutters) {
        const { width, length, height, x, z } = building;
        const w = width * CELL, d = length * CELL;
        const unit = new THREE.BoxGeometry();
        function add(parent, mat, px, py, pz, sx, sy, sz, roll = 0) {
            const block = mesh(unit, mat, parent, px, py, pz);
            block.scale.set(sx, sy, sz); block.rotation.z = roll;
            return block;
        }
        for (let side = 0; side < 4; side++) {
            const sideWall = side % 2, span = sideWall ? d : w;
            const group = new THREE.Group();
            group.position.set(x * CELL, 0, z * CELL);
            group.rotation.y = side * Math.PI / 2;
            group.translateZ((sideWall ? w : d) / 2 + 0.123);
            world.add(group);
            const entrance = side === (x < 7 ? 1 : 3);
            for (const h of [height - 0.13, ...[2.8, 5.6, 8.4].filter(v => v < height - 0.3)]) {
                add(group, timber, 0, h, 0.04, span + 0.35, 0.18, 0.17);
            }
            for (const s of [-1, 1]) {
                const edge = (span / 2 - 0.05) * s;
                add(group, timber, s * (span / 4 + (entrance ? 0.38 : 0)), 0.28, 0, span / 2 - (entrance ? 0.76 : 0), 0.56, 0.15);
                add(group, timber, edge, height / 2, 0, 0.22, height, 0.21);
                if (span >= 8) add(group, timber, s * 2.86, height / 2, 0, 0.146, height, 0.14);
                if (span >= 8) {
                    for (let h = 1.38; h < height - 0.7; h += 2.8) {
                        const run = span / 2 - 3.05;
                        add(group, timber, s * (2.87 + run / 2), h, 0, 0.136, Math.hypot(run, 2.6), 0.12, -s * Math.atan2(run, 2.6));
                    }
                }
            }
            if (!entrance) {
                for (let level = 0; level < Math.floor((height - 0.3) / 2.8); level++) {
                    const y = 1.6 + 2.8 * level;
                    for (const s of [-1, 1]) {
                        add(group, shutters, s * 0.694, y, 0, 0.368, 1.19, 0.13);
                        add(group, plaster, 0, y + s * 0.563, 0, 1.18, 0.09, 0.26);
                    }
                    add(group, timber, 0, y, 0, 0.06, 1.04, 0.09);
                    add(group, timber, 0, y, 0, 1.02, 0.067, 0.09);
                }
            }
        }
        if (building.id === 'tower') return;
        const roofGroup = new THREE.Group(); world.add(roofGroup);
        roofGroup.position.set(x * CELL, height, z * CELL);
        roofGroup.rotation.y = Math.PI / 2;
        const rise = d * 0.32, half = d / 2 + 0.59;
        const pitch = Math.atan2(rise, half), slope = Math.hypot(half, rise);
        add(roofGroup, timber, 0, rise, 0, 0.31, 0.31, w + 1.42);
        for (const side of [-1, 1]) {
            add(roofGroup, roof, side * half / 2, rise / 2, 0, slope, 0.22, w + 1.14, -side * pitch);
            add(roofGroup, timber, side * half, 0, 0, 0.17, 0.23, w + 1.23);
            const end = new THREE.Group(); roofGroup.add(end); end.position.z = side * (w / 2 + 0.1);
            end.rotation.y = side > 0 ? 0 : Math.PI;
            for (let i = 0; i < 12; i++) add(end, plaster, 0, (i + 0.5) * rise / 12, 0, 2 * half * (1 - i / 12), rise / 12, 0.11);
            for (const s of [-1, 1]) {
                add(end, timber, s * half / 2, rise / 2, 0.49, slope + 0.18, 0.27, 0.16, -s * pitch);
                add(end, timber, s * half / 4, rise / 4, 0.09, 0.15, slope / 2, 0.093, s * (Math.PI / 2 - pitch));
            }
            add(end, timber, 0, rise / 2, 0.082, 0.162, rise, 0.09);
            add(end, brass, 0, rise * 0.47, 0.17, 0.693, 0.693, 0.12, Math.PI / 4);
            add(end, shutters, 0, rise * 0.47, 0.23, 0.5, 0.5, 0.12, Math.PI / 4);
        }
    }
    function laneOffset(distance) {
        return Math.sin((distance - 2) * Math.PI / 11.8) * 0.78;
    }
    function createSquare(exit, stone, bronze, rune) {
        const rng = MazeWorld.random('bellwick-paving');
        const canopy = new THREE.MeshStandardMaterial({ color: 0x17625b, map: roofTexture, roughness: 0.9 });
        hangPennants(exit);
        const slabs = [0xbd9669, 0xd4a172, 0xa68478].map(color => townWash(new THREE.MeshStandardMaterial({ color, map: plasterTexture })));
        const block = new THREE.BoxGeometry();
        const piece = (material, x, y, z, w, h, d) => {
            const m = mesh(block, material, exit, x, y, z);
            m.scale.set(w, h, d);
            return m;
        };
        for (const side of [-1, 1]) {
            // Flared eaves frame the hanging bell. Two tails on each banner
            // carry the same diamond motif as the path and the descent.
            piece(canopy, side * 1.49, 6.62, 0, 3.38, 0.24, 2.27).rotation.z = -side * 0.4;
            piece(bronze, side * 1.49, 6.63, 1.16, 3.38, 0.098, 0.1).rotation.z = -side * 0.4;
            piece(bronze, side * 2.51, 5.66, 0, 1.17, 0.08, 0.08);
        }
        piece(bronze, 0, 7.32, 0, 0.22, 0.19, 2.52);
        mesh(new THREE.SphereGeometry(0.21, 8, 6), rune, exit, 0, 7.67, 0);
        for (let i = 0; i < 39; i++) {
            const z = 2.4 + i * 0.66, center = laneOffset(z);
            for (let j = -1; j <= 1; j++) {
                const slab = piece(slabs[Math.floor(rng() * 3)], center + j * 0.91, 0.006, z, 0.89, 0.012 + rng() * 0.008, 0.64);
                slab.rotation.y = (rng() - 0.5) * 0.045;
            }
            for (const side of [-1, 1]) {
                const x = center + side * 1.53;
                piece(stone, x, 0.015, z, 0.26, 0.032, 0.62).rotation.y = Math.atan((laneOffset(z + 0.66) - center) / 0.66);
                if (i % 4 === 0) {
                    piece(bronze, x, 0.036, z, 0.23, 0.015, 0.23).rotation.y = Math.PI / 4;
                    piece(rune, x, 0.047, z, 0.14, 0.015, 0.14).rotation.y = Math.PI / 4;
                }
            }
        }
    }
    function createFountain(brass) {
        const basin = new THREE.Group();
        basin.name = 'Bellwick spring';
        basin.position.set(5.8 * CELL, 0, 6.4 * CELL);
        world.add(basin);
        const stone = new THREE.MeshStandardMaterial({ color: 0x767d7d, map: wallTextures[0], roughness: 0.84 });
        const enamel = new THREE.MeshStandardMaterial({ color: 0x1e726a, roughness: 0.2, metalness: 0.28 });
        const band = (r, h, width, mat) => {
            mesh(new THREE.TorusGeometry(r, width, 6, 32), mat, basin, 0, h).rotation.x = Math.PI / 2;
        };
        band(1.04, 0.73, 0.15, stone);
        band(1.112, 0.564, 0.027, brass);
        band(1.155, 0.105, 0.034, brass);
        mesh(new THREE.CylinderGeometry(1.1, 1.18, 0.8, 32), stone, basin, 0, 0.27);
        const gem = new THREE.BoxGeometry(0.216, 0.216, 0.051);
        for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6, plaque = new THREE.Group();
            plaque.rotation.y = a;
            basin.add(plaque);
            mesh(gem, brass, plaque, 0, 0.344, 1.142).rotation.z = Math.PI / 4;
            const inset = mesh(gem, enamel, plaque, 0, 0.344, 1.165);
            inset.rotation.z = Math.PI / 4; inset.scale.set(0.76, 0.76, 0.62);
        }
        mesh(new THREE.CylinderGeometry(0.14, 0.265, 0.7, 12), stone, basin, 0, 0.94);
        mesh(new THREE.CylinderGeometry(0.209, 0.21, 0.12, 12), brass, basin, 0, 1.255);
        mesh(new THREE.SphereGeometry(0.144, 12, 8), enamel, basin, 0, 1.414);
        band(0.147, 1.414, 0.013, brass);

        const water = new THREE.ShaderMaterial({
            uniforms: { clockTime: breeze, mill: { value:false } },
            vertexShader: `varying vec3 basinPoint, eye;
                void main() {
                    basinPoint = position;
                    vec4 pos = modelMatrix * vec4(position,1.);
                    eye = cameraPosition - pos.xyz;
                    gl_Position = projectionMatrix * viewMatrix * pos;
                }`,
            fragmentShader: `uniform float clockTime;
                uniform bool mill;
                varying vec3 basinPoint, eye;
                void main() {
                    vec2 p = basinPoint.xz, q = abs(p);
                    float t = clockTime;
                    float d = mill ? length(vec2(q.x-.69,q.y)) : length(vec2(max(q.x,q.y)-.69,min(q.x,q.y)));
                    float waves = sin(d*46. - t*4.5 + sin(p.y*19. + t)*.26);
                    float rings = smoothstep(.41,.92,waves) * (1. - smoothstep(.04,.37,d));
                    float foam = 1. - smoothstep(.025,.11,d);
                    vec2 ripples = vec2(sin(p.x*25. + t), cos(p.y*29. - t*.8));
                    float caustic = ripples.x * ripples.y;
                    vec3 n = normalize(vec3(.108*ripples.x, 1., .13*ripples.y));
                    vec3 reflection = reflect(-normalize(eye), n);
                    vec3 c = mix(vec3(.035,.28,.31),vec3(.22,.63,.61),.52+.44*caustic);
                    float shine = 1.-smoothstep(.0,.73,reflection.y);
                    c += vec3(.21,.23,.26) * shine + vec3(.23,.28,.27)*rings + .46*foam;
                    c += .33*pow(max(0.,dot(reflection,normalize(vec3(-.45,.68,-.57)))),62.);
                    c *= 1.-.46*smoothstep(.79,.921,length(q));
                    gl_FragColor = vec4(c,1.);
                }`
        });
        const pool=mesh(new THREE.CylinderGeometry(0.925, 0.925, 0.04, 32), water, basin, 0, 0.69);
        pool.castShadow=false;

        // Circular sections stay perpendicular to each jet. Its radius narrows
        // as gravity increases the flow speed toward the pool.
        const positions = [], indices = [], uv = [], segments = 20, sides = 8;
        for (const [dx, dz] of [[1,0], [-1,0], [0,1], [0,-1]]) {
            for (let i = 0; i <= segments; i++) {
                const t = i / segments, r = 0.18 + 0.52*t, y = 1.26 + 0.43*t - t*t;
                const dy = 0.43 - 2*t, speed = Math.hypot(0.52, dy), width = 0.033 / Math.sqrt(speed);
                for (let j = 0; j < sides; j++) {
                    const a = j * Math.PI * 2 / sides;
                    const offset = width * Math.cos(a), lift = width * Math.sin(a) / speed;
                    const radius = r - dy*lift;
                    const k = positions.length / 3;
                    positions.push(dx*radius + dz*offset, y + 0.52*lift, dz*radius - dx*offset);
                    uv.push(t, Math.cos(a));
                    if (i) {
                        const next = j === sides - 1 ? k + 1 - sides : k + 1;
                        indices.push(k-sides, next-sides, k, k, next-sides, next);
                    }
                }
            }
        }
        const jets = new THREE.BufferGeometry();
        jets.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        jets.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        jets.setIndex(indices);
        const current = new THREE.ShaderMaterial({
            uniforms: { clockTime: breeze }, side: THREE.DoubleSide,
            vertexShader: `varying vec2 flow;
                void main() {
                    flow = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
                }`,
            fragmentShader: `varying vec2 flow;
                uniform float clockTime;
                void main() {
                    float gleam = .5 + .5*sin(flow.x*22. - clockTime*8. + flow.y*3.);
                    vec3 c = mix(vec3(.15,.53,.58),vec3(.75,.99,.94),.18 + .66*abs(flow.y));
                    gl_FragColor = vec4(c+.22*gleam*gleam,1.);
                }`
        });
        const streams=mesh(jets,current,basin);
        streams.castShadow=false;
        villageSpring=window.VillageSpring?.build(THREE,basin,pool,streams,combat.heritage);
    }
    // Cull foliage in patches. Bounds include all vertices, even where a
    // leaf or bed overhangs its patch, to avoid popping at the view edges.
    function foliagePatches() {
        const patches = new Map();
        function at(x, z) {
            const key = Math.floor(x / 18) + ',' + Math.floor(z / 18);
            if (!patches.has(key)) patches.set(key, { xyz: [], rgb: [] });
            return patches.get(key);
        }
        function finish(name, material, lit) {
            for (const { xyz, rgb } of patches.values()) {
                const geometry = new THREE.BufferGeometry();
                geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
                geometry.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
                if (lit) geometry.computeVertexNormals();
                geometry.computeBoundingSphere();
                const patch = mesh(geometry, material, world);
                patch.name = name;
                patch.castShadow = false;
                patch.receiveShadow = lit;
            }
        }
        return { at, finish };
    }
    function paintGardens(onTrail) {
        // Paint the side of each leaf facing the sun in a lighter wash.
        const rng = MazeWorld.random('autumn-after-rain'), patches = foliagePatches();
        const palette = values => values.map(hex => new THREE.Color(hex).convertSRGBToLinear());
        const vine = palette([0x172e36,0x244838,0x3b6751,0x839044,0xbcaa42]);
        const shrub = palette([0x172741,0x295151,0x2c665d,0x4e895f,0x8baf56]);
        const petals = palette([0x542d56,0x893957,0xb04972,0xe87983,0xffad8e]);
        const autumn = palette([0x733e36,0x9b5136,0xc97733,0xec9c42,0xffcb6c]);
        function dab(x,y,z,dx,dy,dz,width,wx,wz,paint,tone) {
            if (y < .05 && HeritageTown.onFoundation(x,z)) return;
            const { xyz, rgb } = patches.at(x, z);
            const c = Math.max(0, Math.min(3, Math.floor(tone)));
            const base = paint[c], light = paint[c+1];
            const vertex = (s,t,color) => {
                xyz.push(x+s*dx+t*width*wx,y+s*dy,z+s*dz+t*width*wz);
                rgb.push(color.r,color.g,color.b);
            };
            vertex(0,0,base); vertex(.49,1,light); vertex(1,0,light);
            vertex(0,0,base); vertex(.49,-1,base); vertex(1,0,light);
        }
        for (const b of maze.buildings) {
            const distance = b.width*CELL/2, span = b.length*CELL/2;
            const dir = b.x < 7 ? 1 : -1;
            const x = b.x*CELL+dir*(distance+.21), z = b.z*CELL;
            // Climbing stems grow from the outside corners, away from the door.
            for (const side of [-1,1]) {
                const high = Math.min(6.2,b.height-.18);
                for (let strand=0;strand<4;strand++) {
                    const reach = (strand===0?1:.2+rng()*.75)*high;
                    const margin = .16+rng()*.4;
                    for (let y=0;y<reach;y+=.045) {
                        const w = margin+.13*Math.sin(y*3+strand)+rng()*.24;
                        const px = x+dir*(rng()*.15);
                        const pz = z+side*(span-w);
                        const hue = y/reach*1.8+rng()*2;
                        dab(px,y,pz,dir*(.05+rng()*.094),-.06-rng()*.18,.4*(rng()-.5),.095,0,1,vine,hue);
                    }
                }
                // Eaves carry draping vines in asymmetrical, tapering clusters.
                const length = span*(.44+rng()*.47);
                for (let j=0;j<length;j+=.055) {
                    const h = high - .19*Math.sin(j*1.5), pz = z+side*(span-j);
                    const drop = .21+.39*Math.max(0,Math.sin(j*3))+.53*rng()**3;
                    const flowers = rng()<.16;
                    for (let k=0;k<drop;k+=.085) {
                        const px = x+dir*(.1+rng()*.1);
                        const size = .095*(1.18-.64*k/drop);
                        dab(px,h-k,pz,dir*rng()*.14,-size*2,.23*(rng()-.5),size,0,1,flowers?petals:vine,1.7+rng()*2.1-k);
                    }
                }
                // Wrap the exposed stone foundation on both sides of the square.
                for(let i=0;i<200;i++) {
                    const t = rng(), a = rng()*6.283, r = rng();
                    const px = b.x*CELL+dir*(distance-.4-t*Math.max(.1,distance-1.45));
                    // Allow for the full width of the leaf along the plaster.
                    const pz = z+side*(span+Math.max(.22,.26+side*.33*r*Math.cos(a)));
                    const h = (.42+.13*Math.cos(t*8))*(1-t*.65);
                    const y = h*Math.sqrt(1-r*r);
                    dab(px+.63*r*Math.sin(a),y,pz,
                        .26*Math.sin(a),.06+rng()*.21,.16*Math.cos(a),.115,Math.cos(a),-Math.sin(a),
                        rng()<.12?petals:shrub,y*4+rng()*1.9);
                }
            }
        }
        // Plant only the outer stone banks. Roots stay on the wall, so the
        // path around the village and the space beside each house remain open.
        const bells = palette([0x423463,0x784d87,0xc877a8,0xffac93,0xffecaa]);
        const bank = MazeWorld.random('bellwick-wild-banks'), skip = () => {};
        for(let z=1;z<maze.size-1;z++) for(let x=1;x<maze.size-1;x++) {
            if (townWorld.exterior[z][x]) continue;
            for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
                if (!townWorld.exterior[z+dz][x+dx]) continue;
                const edgeX=(x+dx*.5)*CELL, edgeZ=(z+dz*.5)*CELL;
                const tall=bank()<.44;
                for(let i=0;i<34;i++) {
                    const u=(i/34-.5)*CELL, inward=bank()*.14;
                    const px=edgeX+dz*u-dx*inward, pz=edgeZ-dx*u-dz*inward;
                    // The next tile can be a room. Allow for hanging stems
                    // around corners, preserving the seed stream outdoors.
                    const nearRoom = townWorld.bounds.some(b => px>b.x1-.75 && px<b.x2+.75 && pz>b.z1-.75 && pz<b.z2+.75);
                    const leaf = nearRoom ? skip : dab;
                    const h=1.14+.2*Math.sin(u*3+z+x)+bank()*.16;
                    leaf(px,h,pz,-dx*.16,-.2-bank()**2*.75,-dz*.16,.16,dz,-dx,shrub,bank()*2.7);
                    leaf(px,1.08,pz,dx*.26,h-.89,dz*.26,.18,dz,-dx,vine,bank()*3);
                    if (!tall || i%4) continue;
                    const reach=.4+1.3*bank();
                    const bend=.55*Math.sin(z*4+x+u);
                    leaf(px,1,pz,dz*bend,reach,-dx*bend,.036,dz,-dx,vine,2);
                    for(let j=0;j<6;j++) {
                        const t=.5+.09*j, s=j%2?1:-1;
                        leaf(px+dz*t*bend,1+t*reach,pz-dx*t*bend,dz*.16*s-dx*.08,-.15,-dx*.16*s-dz*.08,
                            .08,dz,-dx,bells,j*.58);
                    }
                }
            }
        }
        // Sparse tufts follow washes of color rather than a uniform lawn.
        for(let n=0;n<95;n++) {
            const cx=5+bank()*55, cz=6+bank()*53;
            if(Math.max(cx,cz)<42 || townWorld.exterior[Math.round(cz/CELL)]?.[Math.round(cx/CELL)]!==0) continue;
            for(let j=0;j<13;j++) {
                const a=bank()*6.283, r=bank()*1.9, x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
                const h=.107+bank()*.207,c=Math.floor(bank()*3);
                // Leave the warehouse's eight loading planks clear.
                if(Math.abs(x-25.6)<2.56 && z>49.27 && z<53.6)continue;
                if(onTrail(x,z)||HeritageTown.onFoundation(x,z))continue;
                const {xyz,rgb}=patches.at(x,z),palette=j===0?bells:vine;
                const bottom=palette[c],tip=palette[c+1];
                for(const side of [-1,1]){
                    const u=Math.cos(a+side*.51),v=Math.sin(a+side*.51);
                    xyz.push(x-u*.052,0,z-v*.052,x+u*.052,0,z+v*.052,x+.116*side*v,h,z-.116*side*u);
                    rgb.push(bottom.r,bottom.g,bottom.b,bottom.r,bottom.g,bottom.b,tip.r,tip.g,tip.b);
                }
            }
        }
        // Wind curls small drifts of fallen leaves along the edges of the lane.
        for (let i=0;i<34;i++) {
            const t = 3.6+rng()*23, side = rng()<.5 ? -1 : 1;
            for(let j=0;j<10;j++) {
                const dz = t+(rng()-.5)*1.45;
                const x = maze.exit[0]*CELL+laneOffset(dz)+side*(1.61+(rng()-.41)*1.28);
                const z = maze.exit[1]*CELL+dz, a = rng()*Math.PI*2, r = .08+.105*rng();
                dab(x,.031+rng()*.013,z,Math.sin(a)*r,.016,Math.cos(a)*r,.047,Math.cos(a),-Math.sin(a),autumn,rng()*4);
            }
        }
        const paint = new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide, toneMapped:false});
        patches.finish('Bellwick · climbing roses and autumn brush', paint, false);
    }
    // Follow the same path on the journal map and underfoot. The spur passes
    // through the gap between the cottage and the southern house.
    const meadowLoop = [[22.4,24.5],[22.4,21.7],[31,21.7],[40,25],[46,23],[50,24],[52,32],
        [47,40],[43,46],[35,49],[25,48],[23,41],[22.4,32]];
    // A single layer of enamel inlays, fitted against exposed corridor stone.
    // No extra lights, textures, per-frame objects or collision surfaces.
    function minersMarks() {
        const xyz=[], rgb=[], random=MazeWorld.random(maze.seed+'-enamel');
        const colors=[0x284255,0xf0bd71,0x71c6bb,0xffefd2,0xa26c49,0x1a1626].map(v=>new THREE.Color(v).convertSRGBToLinear());
        const sites=[];
        for(let z=1;z<maze.size-1;z++) for(let x=1;x<maze.size-1;x++) {
            if(maze.grid[z][x] || maze.roomGrid?.[z][x] || maze.grid.blocked.has(x+','+z)) continue;
            const options=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>maze.grid[z+b][x+a]);
            if(options.length) sites.push([x,z,...options[Math.floor(random()*options.length)]]);
        }
        for(let i=0;sites.length && i<16;i++) {
            const [x,z,dx,dz]=sites.splice(Math.floor(random()*sites.length),1)[0];
            const surface=wallSurface(x+dx*.5,z+dz*.5,-dx,-dz);
            if(!surface)continue;
            const height=1.48+random()*.42;
            function diamond(u,v,w,h,tint,layer=1) {
                const color=colors[tint],offset=.007+layer*.004;
                const xs=[u-w,u,u+w,...surface.cuts.filter(s=>s>u-w&&s<u+w)].sort((a,b)=>a-b);
                const vertex=(p,y)=>{
                    xyz.push(p.x,height+v+y,p.z);
                    // A narrow glint above the cut and a cool shadow at
                    // the base tie even the palest glass to the wall.
                    const light=.68+.36*y/h;
                    rgb.push(color.r*light,color.g*light,color.b*(.12+.89*light));
                };
                for(let j=1;j<xs.length;j++){
                    const a=xs[j-1],b=xs[j];
                    if(b-a<1e-8)continue;
                    const l=surface.sample(a,offset),r=surface.sample(b,offset);
                    const ha=h*(1-Math.abs(a-u)/w),hb=h*(1-Math.abs(b-u)/w);
                    if(a>u-w){vertex(l,ha);vertex(l,-ha);vertex(r,hb)}
                    if(b<u+w){vertex(l,-ha);vertex(r,-hb);vertex(r,hb)}
                }
            }
            const motif=(i+depth)%4;
            // Hammered bronze rim behind each inset panel.
            const w=motif===3?.46:.65,h=motif===3?.47:.39;
            diamond(0,-.02,w+.025,h+.025,5,-1);
            diamond(0,0,w,h,4,0);
            diamond(0,0,w-.046,h-.04,5,.5);
            for(const edge of [-1,1])diamond(edge*(w-.06),0,.018,.024,3,2);
            if(motif===0) { // A procession of tiny lit windows
                for(let j=-3;j<=3;j++){
                    const h=.15+random()*.2;
                    diamond(j*.17,0,.102,h,0);
                    diamond(j*.17,h*.22,.04,.062,1,2);
                }
            } else if(motif===1) { // Wings
                for(const sign of [-1,1]) for(let j=0;j<5;j++)
                    diamond(sign*(.09+j*.082),.035*j,.04,.29-.042*j,j%2?1:2);
                diamond(0,0,.055,.2,3);
            } else if(motif===2) { // The two bells
                for(const sign of [-1,1]){
                    diamond(.18*sign,0,.17,.32,1);
                    diamond(.18*sign,0,.13,.24,0,2);
                    diamond(.18*sign,-.05,.055,.13,3,3);
                }
            } else { // Compass rose
                diamond(0,0,.32,.37,0);
                diamond(0,0,.066,.52,2,2); diamond(0,0,.53,.064,1,2);
                diamond(0,0,.11,.13,3,3);
            }
        }
        if (!xyz.length) return;
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
        geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
        const marks=mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),world);
        marks.name='Miners’ enamel inlays'; marks.castShadow=marks.receiveShadow=false;
    }
    function createMeadows() {
        // Keep clear of the inn, workshop, walking lane, and refuge foundations.
        const rng = MazeWorld.random('bellwick-gardens'), patches = foliagePatches();
        const blades = [0x285848, 0x739045, 0x9baf57, 0x43815a].map(c => new THREE.Color(c).convertSRGBToLinear());
        const petals = [0xffb22d, 0xf5502d, 0xffeebb, 0xa18aec].map(c => new THREE.Color(c).convertSRGBToLinear());
        const background = new THREE.Color(0x224039).convertSRGBToLinear();
        const beds = [[9.7, 22.1, 5.4, 3.8], [35.8, 25.1, 4.25, 3.75], [15.4, 4.7, 4.2, 2.6],
            [27.2, 5.3, 1.5, 3.2, 2.5], [16.3, 26.2, 3.15, 2.75], [15.2, 19.7, 1.55, 1.4],
            [27.2, 12, 2.2, 2.9], [26.8, 29.3, 2, 1.4], [20, 37.9, 1.55, 1.8], [29, 39, 1.1, 3],
            [25.9, 19.6, 1.37, 1.52], [28, 32.4, 1.9, 1.7], [20, 11, 1.15, 1.87],
            [51, 20, 3, 1.9], [46, 27, 2.2, 1.4], [55, 28, 2.6, 2.5], [45, 12, 2, 3],
            [20, 50, 3, 2], [30.65, 51.4, 2.1, 1.6], [36, 46, 1.7, 2], [43, 51, 3, 1.7],
            [50, 40, 2.1, 3], [53, 9, 1.5, 2], [32, 57, 3, 1.6], [15, 46, 2.1, 3]];
        const onTrail=MeadowPath.create(THREE,world,meadowLoop,plasterTexture,MazeWorld.random('hare-hollow'),beds);
        paintGardens(onTrail);
        // Keep the tower's seed count while narrowing its bed by the door.
        for (const [cx, cz, rx, rz, densityWidth=rx] of beds) {
            const { xyz, rgb } = patches.at(cx, cz);
            const vertex = (x, y, z, color) => {
                xyz.push(x, y, z);
                rgb.push(color.r, color.g, color.b);
            };
            const edge = a => 0.93 + 0.06 * Math.sin(5 * a) + 0.095 * Math.sin(3 * a);
            // The meadow already has a painted turf base. Flower soil
            // belongs on stone, away from the through route.
            if(Math.max(cx,cz)<33)for (let i = 0; i < 36; i++) {
                vertex(cx, 0.028, cz, background);
                for (const a of [(i + 1) * Math.PI / 18, i * Math.PI / 18]) {
                    vertex(cx + Math.cos(a) * edge(a) * rx, 0.009, cz + Math.sin(a) * edge(a) * rz, background);
                }
            }
            for (let i = 0; i < densityWidth * rz * (Math.max(cx,cz)>41 ? 18 : 44); i++) {
                const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * edge(a);
                const x = cx + Math.cos(a) * r * rx, z = cz + Math.sin(a) * r * rz;
                if (HeritageTown.onFoundation(x,z) || Villagers.onPath?.(x,z)) continue;
                const h = 0.09 + rng() * 0.29, tip = blades[Math.floor(rng() * blades.length)];
                const path=onTrail(x,z);
                if(!path)for (let j = -1; j <= 1; j++) {
                    vertex(x - 0.052, 0, z + j * 0.04, background);
                    vertex(x + 0.052, 0, z - j * 0.04, background);
                    vertex(x + j * 0.13, h * (1 - Math.abs(j) * 0.21), z + 0.025, tip);
                }
                if (rng() > 0.2) continue;
                const hue = petals[Math.floor(rng() * petals.length)];
                if(path)continue;
                // In the open meadow the dark soil no longer hides the
                // stems. Join each bloom to the ground with a spray of
                // two leaves, keeping the original planting sequence.
                if(Math.max(cx,cz)>=33) {
                    vertex(x-.019,0,z-.013,background);
                    vertex(x+.019,0,z+.013,background);
                    vertex(x,h,z,tip);
                    for(const sign of [-1,1]){
                        vertex(x,h*.27,z,background);
                        vertex(x+.043*sign,h*.58,z+.065,tip);
                        vertex(x+.138*sign,h*.87,z-.029,blades[2]);
                    }
                }
                for (let j = 0; j < 5; j++) {
                    vertex(x, h, z, petals[0]);
                    for (const angle of [j * 1.257, (j + 1) * 1.257]) {
                        vertex(x + Math.cos(angle) * 0.083, h + 0.078, z + Math.sin(angle) * 0.083, hue);
                    }
                }
            }
        }
        const grass = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
        patches.finish('Bellwick · wildflower beds', grass, true);
    }
    function buildSeal(exit){
        const group=stairSeal=new THREE.Group();
        exit.add(group);
        Waygate.seal(THREE,group,combat.gate.kind==='sweep');
    }
    function gatePrompt(){
        const gate=combat.gate;
        const wait=Math.max(combat.actionWait||0,combat[gate.kind+'Wait']||0);
        if(wait>0)return gate.name+' · '+(gate.kind==='pulse'?'Chime':'Sweep')+' ready in '+wait.toFixed(1)+'s';
        return gate.kind==='sweep'?'Face the knot · Right click or V to cut':'Silent bell · Press R to ring Chime';
    }
    function hangBell(parent, material, y) {
        const profile = [[0, 0], [0.2, 0], [0.21, -0.16], [0.43, -0.3], [0.48, -0.46],
            [0.56, -0.96], [0.72, -1.14], [0.73, -1.22], [0.62, -1.22], [0.32, -0.42], [0, -0.42]];
        mesh(new THREE.LatheGeometry(profile.reverse().map(([r, h]) => new THREE.Vector2(r, h)), 20), material, parent, 0, y, 0);
        mesh(new THREE.SphereGeometry(0.16, 12, 8), material, parent, 0, y - 1.23, 0);
        mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8), material, parent, 0, y - 0.8, 0);
    }
    // Three r128 submits every instance in a grove, including trees behind
    // the camera. Compact visible matrices only when their membership changes.
    const groves = [], groveFrustum = new THREE.Frustum(), viewProjection = new THREE.Matrix4();
    const lastView = new THREE.Matrix4();
    function updateGroves() {
        if (!groves.length && !vaultRibs) return;
        camera.updateMatrixWorld();
        viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        if (lastView.equals(viewProjection)) return;
        lastView.copy(viewProjection);
        groveFrustum.setFromProjectionMatrix(viewProjection);
        if(vaultRibs)vaultRibs.userData.select(groveFrustum,camera.position,scene.fog.far);
        for (const {grove,trees} of groves) {
            let count = 0, firstChanged = Infinity;
            for (const tree of trees) {
                if (!groveFrustum.intersectsSphere(tree.bounds)) {
                    tree.slot = -1;
                    continue;
                }
                if (tree.slot !== count) {
                    tree.slot = count;
                    grove.setMatrixAt(count,tree.matrix);
                    firstChanged = Math.min(firstChanged, count);
                }
                count++;
            }
            grove.count = count;
            grove.visible = count > 0;
            if (firstChanged < count) {
                grove.instanceMatrix.updateRange.offset = firstChanged * 16;
                grove.instanceMatrix.updateRange.count = (count - firstChanged) * 16;
                grove.instanceMatrix.needsUpdate = true;
            }
        }
    }
    function createTownLandscape(center) {
        lastView.identity();
        const skyMaterial = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { clockTime: breeze },
            vertexShader: `varying vec3 direction; void main() { direction = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }`,
            fragmentShader: `uniform float clockTime; varying vec3 direction;
                float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
                float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
                    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
                void main() {
                    vec3 d = normalize(direction); float h = max(0., d.y);
                    vec3 color = mix(vec3(1.,.81,.53), vec3(.95,.54,.45), smoothstep(.13,.40,h));
                    color = mix(color, vec3(.19,.22,.43), smoothstep(.31,.77,h));
                    vec2 p = d.xz / max(.16, d.y + .24) * vec2(2.1,5.3) + clockTime * vec2(.013,.004);
                    float drift = noise(p*2.1);
                    float bristle = noise(p*vec2(6.,15.)+2.*drift);
                    float cloud = noise(p+vec2(.05,.23)*drift)*.55 + drift*.23 + noise(p*4.3)*.14 + bristle*.08;
                    color += vec3(.053,.038,.021)*(bristle-.5);
                    vec3 edge = mix(vec3(1.,.84,.66),vec3(.36,.27,.48),smoothstep(.52,.76,cloud));
                    color = mix(color, edge, smoothstep(.43,.54,cloud)*smoothstep(.08,.26,h)*.72);
                    float sun = max(0.,dot(d,normalize(vec3(-.19,.376,-.90))));
                    color += vec3(.24,.22,.13)*pow(sun,21.) + vec3(.28,.30,.22)*pow(sun,115.) +
                             vec3(.66,.82,.69)*smoothstep(.9991,.99965,sun);
                    gl_FragColor = vec4(color,1.);
                }`
        });
        const sky = mesh(new THREE.SphereGeometry(180, 40, 24), skyMaterial, world, center, 0, center); sky.frustumCulled = false; sky.renderOrder = 999; sky.castShadow = false; sky.receiveShadow = false;
        // A flock above the north pass echoes the title painting. One draw
        // for all the banked silhouettes, with stationary glides in reduced motion.
        const wings = [], wingRng = MazeWorld.random('last-swifts');
        for (let i=0;i<12;i++) {
            const phase = wingRng()*6.283;
            for (const s of [-1,1]) {
                const tip = [s,0.17,phase], mid = [s*.46,.36,phase], hind = [s*.44,.19,phase];
                const body = [0,0,phase], breast = [0,-.21,phase];
                for (const v of [tip,mid,hind,hind,mid,body,hind,body,breast]) wings.push(...v);
            }
        }
        const flock = new THREE.BufferGeometry();
        flock.setAttribute('position',new THREE.Float32BufferAttribute(wings,3));
        const ink = new THREE.ShaderMaterial({
            side:THREE.DoubleSide, uniforms:{clockTime:breeze},
            vertexShader:`uniform float clockTime;
                void main(){
                    float p=position.z, a=clockTime*.041+.12*sin(p*10.)-.16;
                    float sail=sin(clockTime*6.+p*3.);
                    float lift=position.y+abs(position.x)*(.31*sail+.23*sin(p)*position.x);
                    vec3 place=vec3(76.*sin(a),32.+2.1*sin(3.*p)+sin(clockTime*.55+p),-76.*cos(a));
                    place+=vec3(cos(a)*position.x,lift,sin(a)*position.x)*(.53+.24*cos(p));
                    gl_Position=projectionMatrix*modelViewMatrix*vec4(place,1.);
                }`,
            fragmentShader:`void main(){gl_FragColor=vec4(.18,.14,.24,1.);}`
        });
        const swifts=mesh(flock,ink,world,center,0,center);
        swifts.frustumCulled=swifts.castShadow=swifts.receiveShadow=false;
        turfTexture.repeat.set(82, 82);
        const grass = new THREE.MeshStandardMaterial({ color: 0x425532, roughness: 1, map: turfTexture });
        // Keep the distant grass outside the playable town. A solid cap
        // created a fan of 210m triangles converging on the spawn camera
        // plane, which could cover the near street in software WebGL.
        mesh(new THREE.RingGeometry(30, 210, 64, 6).rotateX(-Math.PI/2), grass, world, center, -0.15, center);
        const rng = MazeWorld.random('highlands-at-sundown');
        // Pigment is baked onto the mountain facets. Keep distant ridges out
        // of the scene fog so the pink haze fades to snow instead of grey.
        const pigment = hex => new THREE.Color(hex).convertSRGBToLinear();
        const backdrop = new THREE.MeshBasicMaterial({
            vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false
        });
        const ridges = [
            [78, 10, 0x593f63, 0x313959, 0x81708b],
            [116, 25, 0xb57880, 0x514569, 0xc48782],
            [167, 49, 0xe9a183, 0x806080, 0xf6c593]
        ];
        for (const [layer, [radius, high, mist, shade, light]] of ridges.entries()) {
            const positions = [], colors = [], count = 256;
            const peaks = Array.from({ length: count }, (_, i) => {
                const a = i * 2 * Math.PI / count;
                const wave = 0.23*Math.sin(6*a+layer) + 0.10*Math.cos(17*a+layer) + 0.045*Math.sin(36*a);
                const notch = Math.max(0, Math.cos(a + 1.78)) ** 48;
                const h = high * (1 + wave + 0.15*rng() - 0.33*notch);
                const distance = radius + rng()*9;
                function at(r, y, theta) { return [Math.cos(theta)*r, y, Math.sin(theta)*r]; }
                return {
                    summit: at(distance, h, a),
                    spur: at(distance-7, h*(0.64+rng()*0.24), a+0.023),
                    foot: at(distance-12, -2, a+0.048)
                };
            });
            function vertex(p, c) {
                positions.push(...p);
                colors.push(c.r,c.g,c.b);
            }
            for (let i = 0; i < count; i++) {
                const a = peaks[i], b = peaks[(i+1)%count];
                const sunward = a.summit[1] < b.summit[1];
                const tint = pigment(shade).lerp(pigment(light), (sunward ? 0.27 : 0.12) + rng()*0.15);
                const low = pigment(mist), edge = tint.clone().lerp(low,0.29);
                const snow = layer === 2 && Math.max(a.summit[1], b.summit[1]) > 47;
                const cap = snow ? pigment(sunward ? 0xffdbac : 0xb296b4) : tint;
                vertex(a.foot,low); vertex(b.foot,low); vertex(a.spur,edge);
                vertex(a.spur,edge); vertex(b.spur,edge); vertex(b.foot,low);
                vertex(a.spur,tint); vertex(b.spur,tint); vertex(a.summit,cap);
                vertex(b.spur,snow ? cap : edge); vertex(a.summit,cap); vertex(b.summit,cap);
                if (layer !== 2) {
                    // Short dashes melt into violet haze on the more distant treeline.
                    const needled = tint.clone().lerp(low,layer ? .52 : .18);
                    for(let j=0;j<7;j++){
                        const t=j/7, h=1.1+rng()*3.8;
                        const [x,y,z] = a.summit.map((p,k)=>p+(b.summit[k]-p)*t);
                        const dx=z/radius*.16*h, dz=-x/radius*.16*h;
                        vertex([x+dx,y-.75,z+dz],cap); vertex([x-dx,y-.75,z-dz],cap);
                        vertex([x,y+h,z],needled);
                    }
                }
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
            geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
            const ridge = mesh(geo, backdrop, world, center, 0, center);
            ridge.castShadow = ridge.receiveShadow = false;
        }
        // Sculpt six silhouettes once. Pines have irregular fans of sweeping
        // boughs, orchard trees carry clumps of leaves on forked limbs.
        const material = new THREE.MeshBasicMaterial({
            vertexColors: true, toneMapped: false, side: THREE.DoubleSide
        });
        const clump = new THREE.IcosahedronGeometry(1,0).attributes.position;
        const trees = new THREE.Object3D();
        const species = [
            [0x123638,0x477b60], [0x172c37,0x356455], [0x1a3841,0x739067],
            [0x2d4542,0x899641], [0x84402f,0xee983d], [0x36464e,0x9a8748]
        ];
        for (const [kind, [base, tip]] of species.entries()) {
            const broad = kind >= 3, positions = [], colors = [];
            const bark = pigment(0x3b2430), root = pigment(base), crown = pigment(tip);
            function vertex(p, c) {
                positions.push(...p);
                colors.push(c.r,c.g,c.b);
            }
            function branch(a,b,r) {
                const cross = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]).normalize();
                const lateral = new THREE.Vector3().crossVectors(cross,new THREE.Vector3(1,0,0)).normalize();
                const front = new THREE.Vector3().crossVectors(cross,lateral);
                function ring(p, i, w) {
                    return new THREE.Vector3(...p).addScaledVector(lateral,Math.cos(i*Math.PI/2)*w)
                        .addScaledVector(front,Math.sin(i*Math.PI/2)*w).toArray();
                }
                for (let i=0; i<4; i++) {
                    const tint = bark.clone().multiplyScalar(1 + i*0.15);
                    const p = ring(a,i,r), q = ring(a,i+1,r), s = ring(b,i,r*0.38), t = ring(b,i+1,r*0.38);
                    for (const v of [p,q,s,q,t,s]) vertex(v,tint);
                }
            }
            const lean = (rng()-0.5)*0.14;
            branch([0,-0.03,0],[lean*0.73,0.73,0],broad ? 0.047 : 0.024);
            if (broad) {
                for (let j=0; j<7; j++) {
                    const angle = j*2.4, r = j === 6 ? 0 : 0.20+rng()*0.13;
                    const x = Math.sin(angle)*r + lean, y = 0.86-r*0.8+rng()*0.10, z = Math.cos(angle)*r;
                    branch([lean*0.28,0.27+j*0.04,0],[x,y,z],0.025);
                    const size = 0.17 + rng()*0.09;
                    const tint = root.clone().lerp(crown,0.22 + rng()*0.45);
                    // Rim dabs give the crowns a ragged, sunlit edge.
                    for(let i=0;i<46;i++){
                        const a = i*2.4, h = rng()*1.87-.87, r=size*Math.sqrt(1-h*h);
                        const xx=x+Math.cos(a)*r, yy=y+h*size*.86, zz=z+Math.sin(a)*r;
                        const light = root.clone().lerp(crown,.25+.33*h+rng()*.35);
                        vertex([xx-.038,yy-.035,zz-.027],tint);
                        vertex([xx+.042,yy-.027,zz+.025],light);
                        vertex([xx+.028,yy+.047,zz-.04],light);
                    }
                    for (let i=0; i<clump.count; i++) {
                        const h = clump.getY(i);
                        if (i%3 === 0) tint.multiplyScalar(0.94+rng()*0.13);
                        vertex([x+clump.getX(i)*size,y+h*size*0.91,z+clump.getZ(i)*size],
                            tint.clone().lerp(h>0 ? crown : root,Math.abs(h)*0.83));
                    }
                }
            } else {
                for (let j=0; j<36; j++) {
                    const t = j/36, a = j*2.399, x = Math.sin(a), z = Math.cos(a);
                    const y = 0.18 + t*0.78, r = (0.23+kind*0.041)*(1-t*0.9)*(0.71+0.45*rng());
                    const tint = root.clone().lerp(crown, t*0.57+rng()*0.19);
                    const apex = [lean*y,Math.min(1.035,y+r*1.13),0];
                    const point = [lean*y+x*r,y-r*0.18,z*r];
                    const elbow = [lean*y+x*r*0.67,y+r*0.27,z*r*0.67];
                    for (const side of [-1,1]) {
                        const wing = [lean*y+x*r*0.5+side*z*r*0.48,y-r*0.16,z*r*0.5-side*x*r*0.48];
                        vertex(apex,tint); vertex(wing,root); vertex(elbow,tint);
                        vertex(elbow,tint); vertex(wing,root); vertex(point,tint.clone().lerp(crown,0.34));
                        for(let k=1;k<4;k++) {
                            const t=k*.22, q=t+rng()*.17;
                            const tuft=[wing[0]*(1-t)+point[0]*t+x*.042,wing[1]-.019*rng(),wing[2]*(1-t)+point[2]*t+z*.042];
                            vertex(elbow,tint); vertex(tuft,root);
                            vertex([wing[0]*(1-q)+point[0]*q,wing[1],wing[2]*(1-q)+point[2]*q],crown);
                        }
                    }
                }
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
            geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
            const count = broad ? 16 : 34;
            const grove = new THREE.InstancedMesh(geo, material, count);
            geo.computeBoundingSphere();
            const instances = [];
            groves.push({grove,trees:instances});
            grove.name = broad ? 'Autumn canopy' : 'Highland firs';
            for (let i=0; i<count; i++) {
                const a = i/count*Math.PI*2+rng()*0.27, r = broad ? 44+rng()*18 : 45+rng()*34;
                const h = broad ? 5+rng()*6 : 6+rng()*12;
                trees.position.set(center+Math.cos(a)*r, -0.06, center+Math.sin(a)*r);
                trees.scale.set(h*(0.8+0.4*rng()),h,h);
                trees.rotation.y = rng()*Math.PI*2; trees.updateMatrix();
                const matrix = trees.matrix.clone();
                instances.push({matrix, bounds:geo.boundingSphere.clone().applyMatrix4(matrix), slot:i});
                grove.setMatrixAt(i,matrix);
            }
            world.add(grove);
        }
    }
    function createBow() {
        bowRig=BowCraft.build(THREE);
        bow=bowRig.bow; bowString=bowRig.string; nockedArrow=bowRig.arrow;
        avatar.add(bow);
        bow.position.set(-.32,1.03,-.28); bow.scale.setScalar(.85); bow.rotation.z=.18;
    }
    function disposeObject(object) {
        const geometries = new Set(), materials = new Set();
        object.traverse(child => { child.skeleton?.dispose?.(); if (child.geometry) geometries.add(child.geometry); if (child.material) materials.add(child.material); });
        geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); object.parent?.remove(object);
    }
    // Each rigid part is a single vertex-colored mesh. Shapes use normalized
    // body height. Detailed forms use the measured faces in combat.js.
    // Keep at most three already uploaded bodies on this floor. Reset the
    // animation clocks and target before reusing a fallen creature's rig.
    const spareEnemies = [];
    let creatureShadows=null;
    function sameForm(a,b) {
        return a.model===b.model && a.rank===b.rank && a.tier===b.tier &&
            a.height===b.height && a.radius===b.radius && !!a.caster===!!b.caster && !!a.ward===!!b.ward;
    }
    function enemyMesh(enemy) {
        if (!warehouse) {
            const i=spareEnemies.findIndex(group=>sameForm(group.userData.strikeTarget,enemy));
            if (i>=0) {
                const group=spareEnemies.splice(i,1)[0],rig=group.userData;
                group.position.set(enemy.x,0,enemy.z);
                group.visible=true;
                rig.strikeTarget=enemy;
                rig.motion=null; rig.heldWarning=undefined; rig.lash=rig.range=rig.stride=rig.nextPose=0;
                rig.body.rotation.set(0,0,0);
                rig.body.scale.setScalar(enemy.height);
                return group;
            }
        }
        probe?.enemy();
        const detailed = enemy.model && (enemy.model<=32 || enemy.model===35 || enemy.rank>1);
        const canPose=!reducedMotion || !warehouse && (enemy.model===6 || FieldModels.expressive.has(enemy.model));
        const group = detailed ? FieldModels.create(enemy,canPose && renderer.capabilities?.floatVertexTextures!==false)
            : window.makeDungeonEnemy(THREE, mesh, enemy, DungeonCombat);
        group.userData.strikeTarget=enemy;
        world.add(group);
        return group;
    }
    function animateEnemy(object, enemy) {
        const rig = object.userData;
        if (enemy.tell || rig.area) FieldModels.warn(object,enemy,reducedMotion);
        // A lookout raises a gold signal. A scarab sights down a straight
        // lane. Both reuse their geometry until the corresponding foe dies.
        if(enemy.signal&&!rig.beacon){
            rig.beacon=mesh(new THREE.RingGeometry(.77,1,24),new THREE.MeshBasicMaterial({
                color:0xffd05f,transparent:true,side:THREE.DoubleSide,depthWrite:false
            }),object,0,enemy.height+.32,0);
            rig.beacon.castShadow=rig.beacon.receiveShadow=false;
        }
        if(rig.beacon){
            rig.beacon.visible=!!enemy.signal;
            if(enemy.signal){
                const t=1-Math.max(0,enemy.signal-combat.time)/.95;
                rig.beacon.rotation.y=yaw-enemy.heading;
                rig.beacon.scale.setScalar(reducedMotion?.25:.12+.28*t);
                rig.beacon.material.opacity=.5+.5*t;
            }
        }
        if(enemy.chargePhase==='windup'&&!rig.rushLane){
            // A charge travels along the rig's -Z axis.
            rig.rushLane=FieldModels.warningLane();
            rig.rushLane.rotation.z=Math.PI;
            rig.rushLane.position.set(0,.047,-7.65/2);
            rig.rushLane.scale.set(2*(enemy.radius+.5),7.65,1);
            rig.rushLane.material.color.setHex(0xff633b).convertSRGBToLinear();
            object.add(rig.rushLane);
        }
        if(rig.rushLane){
            rig.rushLane.visible=enemy.chargePhase==='windup';
            rig.rushLane.material.opacity=.98-.29*enemy.chargeClock/.75;
        }
        if (enemy.ward && !rig.ward) {
            rig.ward=mesh(new THREE.OctahedronGeometry(.22),new THREE.MeshBasicMaterial({color:0xffce62}),rig.body,0,.48,-.33);
            rig.ward.scale.set(.86,1,.28);
        }
        if (rig.ward) rig.ward.visible = enemy.ward;
        const { body, warning, sweep, sparks, stone } = rig;
        const travel = Math.hypot(enemy.x - object.position.x, enemy.z - object.position.z);
        const moving = travel > 0.00001;
        const clock = combat.time + enemy.id * 1.57;
        const charging = enemy.chargePhase === 'windup';
        const lane=combat.fire;
        const laneCast=lane?.initial && lane.length && lane.id===enemy.id && (lane.kind==='Fissure'||lane.kind==='Volley')
            ?Math.min(1,Math.max(0,1-(lane.next-combat.time)/DungeonCombat.MARK_DELAY)):0;
        const winding = enemy.tell ? 1-enemy.tell.remaining/enemy.tell.duration : enemy.echoClock > 0 ? 1 - enemy.echoClock / DungeonCombat.ECHO_DELAY : enemy.markClock > 0 ? 1 - enemy.markClock / DungeonCombat.MARK_DELAY : charging ? 1 - enemy.chargeClock / 0.75 :
            enemy.bellClock > 0 ? 1 - enemy.bellClock / DungeonCombat.BELL_DELAY : 0;
        const rush = enemy.chargePhase === 'rush';
        const stagger = enemy.staggerDuration ? enemy.stagger / enemy.staggerDuration : 0;
        const strike = Math.max(0, (enemy.attack - 1) * 4);
        object.position.set(enemy.x, 0, enemy.z);
        object.rotation.y = enemy.heading;
        // A paused practice frame may coincide with an impact. Keep the
        // silhouette and markings readable. The actual hit timer still runs
        // from the captured instant once the Ranger takes control.
        const flash=drill&&phase==='ready'?0:enemy.flash;
        stone.emissive.setHex(flash>0 ? 0xff903d : enemy.caster ? 0xb12dff : 0xff380d);
        stone.emissiveIntensity = flash>0 ? flash/.18*(reducedMotion?.2:.53) :
            winding||laneCast ? .17+(winding||laneCast)*.53 : 0;
        if (warning) {
            warning.visible = winding > 0 || enemy.markClock > 0 || enemy.echoClock > 0;
            warning.material.opacity = 0.58 + 0.42 * winding;
            if (sparks) {
                sparks.visible = warning.visible;
                if (warning.visible) {
                    // Ground echoes stay fixed. The close bell follows the guardian.
                    const dx = enemy.caster ? enemy.markX-enemy.x : enemy.echoClock>0 ? enemy.echoX-enemy.x : 0;
                    const dz = enemy.caster ? enemy.markZ-enemy.z : enemy.echoClock>0 ? enemy.echoZ-enemy.z : 0;
                    const c = Math.cos(enemy.heading), s = Math.sin(enemy.heading);
                    warning.position.set(dx * c - dz * s, 0.035, dx * s + dz * c);
                    sweep.position.copy(warning.position);
                    sparks.position.copy(warning.position);
                    sparks.rotation.y = -enemy.heading;
                }
            }
            if (sweep) {
                sweep.visible = !reducedMotion && warning.visible;
                sweep.scale.setScalar(winding);
            }
        }
        if(rig.ears)FieldModels.listen?.(rig,enemy,combat.time);
        if (reducedMotion) {
            FieldModels.holdWarning(rig,enemy,combat);
            body.position.y=(enemy.attackLift||0)+(rig.heldLift||0);
            return;
        }
        if (rig.step && combat.time>=rig.nextPose) {
            if(enemy.model===6)FieldModels.poseFrog(rig,enemy,clock);
            else if(FieldModels.expressive.has(enemy.model))
                FieldModels.poseCreature(rig,enemy,clock+enemy.id*.71,position,laneCast,combat);
            else rig.step(clock);
            rig.nextPose=combat.time+(Math.hypot(position.x-enemy.x,position.z-enemy.z)<14?1/30:1/12);
        }
        rig.stride += (enemy.tier === 'sentinel' ? 13 : 7) * travel / enemy.height;
        const swing = moving ? Math.sin(rig.stride) : 0;
        const floating = enemy.tier === 'hunter' || enemy.tier === 'wanderer';
        body.position.y = (enemy.attackLift||0) + (floating ? 0.025 * Math.sin(clock * 3.6) : 0.02 * Math.abs(swing));
        body.rotation.x = 0.11 * stagger - (rush ? 0.12 : 0.055 * strike) + laneCast*.13;
        body.scale.y = enemy.height * (charging ? 1 - 0.065 * winding : 1 - laneCast*.09);
        rig.poseNative?.(enemy, clock, swing, winding, strike, stagger, moving, rush, laneCast, combat.time, lane);
    }
    // A second pool distinguishes redirected side arrows. The world
    // retains idle meshes so clearWorld disposes their shared resources once.
    const spareArrows = [[],[]], arrowTemplate = [null,null];
    const arrowUp = new THREE.Vector3(0,1,0), arrowDirection = new THREE.Vector3();
    function arrowMesh(forked) {
        const type=forked?1:0,pool=spareArrows[type];
        if (pool.length) {
            const recycled = pool.pop();
            recycled.visible = true;
            return recycled;
        }
        if (!arrowTemplate[type]) {
            const part = arrowTemplate[type] = new THREE.Group();
            part.name='Flying arrow';
            part.userData.pool=type;
            part.add(BowCraft.broadhead(THREE,false,forked));
        }
        const group=arrowTemplate[type].clone();
        world.add(group);
        return group;
    }
    let fireMarker;
    function showFire() {
        if(!fireMarker&&!combat.fire)return;
        fireMarker??=GroundWarnings.build(THREE,world,reducedMotion);
        fireMarker.update(combat.fire,combat.time,DungeonCombat.MARK_DELAY);
    }
    // One transient draw per hit, shared across volleys. A fresh camera or
    // floor never retains the previous room's sparks.
    let impactPool, impactCursor=0;
    function hitSparks(enemy,critical){
        if(reducedMotion || !enemy)return;
        const slot=impactCursor++%4;
        impactPool??=[];
        let burst=impactPool[slot];
        if(!burst){
            const shape=new THREE.BufferGeometry();
            shape.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(12*6),3));
            burst=new THREE.LineSegments(shape,new THREE.LineBasicMaterial({
                transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
            }));
            burst.name='Strike sparks';burst.frustumCulled=false;
            impactPool[slot]=burst;world.add(burst);
        }
        const d=Math.hypot(position.x-enemy.x,position.z-enemy.z)||1;
        const mark=critical&&combat.aimPoint(enemy,true);
        if(mark)burst.position.set(mark.x,mark.y,mark.z);
        else burst.position.set(enemy.x+enemy.radius*(position.x-enemy.x)/d,
            enemy.height*(critical?.85:.52)+(enemy.attackLift||0),
            enemy.z+enemy.radius*(position.z-enemy.z)/d);
        burst.material.color.setHex(critical?0xffbd57:0xaaffed);
        burst.userData.born=combat.time;
        burst.userData.size=critical?.66:.44;
        burst.visible=true;
    }
    function updateSparks(){
        if(!impactPool)return;
        for(const burst of impactPool){
            if(!burst.visible)continue;
            const t=(combat.time-burst.userData.born)/.23;
            if(t>=1||reducedMotion){burst.visible=false;continue}
            const points=burst.geometry.attributes.position;
            for(let i=0;i<12;i++){
                const a=i*2.399+burst.userData.born;
                const r=burst.userData.size*(.68+.28*Math.sin(i*3.49));
                for(let j=0;j<2;j++){
                    const f=r*(.08+t*(1.55-.7*t)+j*.37*(1-t));
                    points.setXYZ(2*i+j,Math.sin(a)*f,(.36+Math.cos(i*7.7))*f-t*t*.19,Math.cos(a)*f);
                }
            }
            burst.material.opacity=1-t*t;
            points.needsUpdate=true;
        }
    }
    // Mark existing scene objects in place. The stamps avoid rebuilding arrays,
    // sets and map entry pairs for every frame of a long expedition.
    let combatFrame=0;
    const enemyFrustum=new THREE.Frustum(),enemyProjection=new THREE.Matrix4();
    const enemyBounds=new THREE.Sphere();
    function removeDepartedEnemy(object,id){
        if(object.userData.seenFrame===combatFrame)return;
        const old=object.userData.strikeTarget;
        if (!warehouse && spareEnemies.length<3 && combat.enemies.some(e=>!enemyObjects.has(e.id) && sameForm(old,e))) {
            object.visible=false;
            spareEnemies.push(object);
        } else disposeObject(object);
        enemyObjects.delete(id);
    }
    function recycleSpentArrow(object,id){
        if(object.userData.seenFrame===combatFrame)return;
        object.visible=false;
        spareArrows[object.userData.pool].push(object);
        arrowObjects.delete(id);
    }
    // This shortcut uses the real chest, loot, AI, combat and return route.
    // Choose a clear viewing spot without moving the chest or any occupant.
    // The guardian uses a sculpted rig. Keep its floor warning in world
    // space so an advancing guardian cannot drag the strike onto the player.
    function installToll(exit) {
        const ring = TollBell.build(THREE,exit), r = DungeonCombat.BELL_RADIUS;
        const marker = new THREE.Group();
        marker.name = 'Bronze Toll · echo';
        marker.visible = false;
        world.add(marker);
        function rim(geometry, color) {
            const m = mesh(geometry, new THREE.MeshBasicMaterial({
                color, side: THREE.DoubleSide, transparent:true, depthWrite:false, toneMapped:false
            }),marker);
            m.castShadow = m.receiveShadow = false;
            return m;
        }
        const boundary = rim(new THREE.RingGeometry(r-.16,r,64),0xff492b);
        boundary.rotation.x = -Math.PI/2;
        // A narrow raised edge stays in the first-person field of view.
        const lip = rim(new THREE.CylinderGeometry(r,r,.12,64,1,true),0xff9049);
        let previous = combat.bellStage;
        return function() {
            const stage = combat.bellStage, enemy = combat.bronzeToll;
            const left = stage===1 && enemy.echoClock>0 ? enemy.echoClock : 0;
            ring(combat.time,left,stage>=2,reducedMotion);
            marker.visible = left>0;
            if (left) {
                const t = 1-left/DungeonCombat.ECHO_DELAY;
                marker.position.set(enemy.echoX,.055,enemy.echoZ);
                lip.position.y = reducedMotion ? .6 : .44 + .46*t;
                lip.material.opacity = .52 + .46*t;
            }
            if (stage===previous) return;
            const opened = previous<2 && stage>=2;
            previous = stage;
            if (stage===1 || opened) {
                const line = stage===1 ? 'Six tags. A single bell answers from home.'
                    : stage===3 ? 'Six lights on the arch · The stairs are open. The guardian still fights.'
                    : 'Six lights on the arch. The bell falls silent.';
                writeLabel('revelation',line);
                revelationUntil=combat.time+4.5;
            }
        };
    }
    function previewBell() {
        const enemy = combat.bronzeToll;
        if (!enemy) return;
        // Approach along a clear side of the lintel, with space to sidestep.
        let best = -Infinity, view;
        for (const d of [8,6,4]) for (let j=0;j<16;j++) {
            const angle = j*Math.PI/8, sx = Math.sin(angle), sz = Math.cos(angle);
            const x = enemy.x+d*sx, z = enemy.z+d*sz;
            if (!combat.canStand(x,z,PLAYER_RADIUS) || !combat.clearLine({x,z},enemy)) continue;
            let score = d + 4*(sx*maze.outward[0] + sz*maze.outward[1]);
            for (const side of [-2.8,2.8]) {
                if (combat.canStand(x+sz*side,z-sx*side,PLAYER_RADIUS)) score+=2;
            }
            if (score>best) { best=score; view={x,z,angle}; }
        }
        if (view) enterPreview(view,-.036);
    }
    function previewTreasure() {
        let best = -1, view;
        for (const chest of combat.chests) {
            if (chest.guarded) continue;
            for (let j=0;j<16;j++) {
                const angle = j * Math.PI / 8;
                const x = chest.x + 2.08*Math.sin(angle), z = chest.z + 2.08*Math.cos(angle);
                if (!combat.canStand(x,z,PLAYER_RADIUS) || !combat.clearLine({x,z},chest)) continue;
                let distance = 32;
                for (const e of combat.enemies) distance = Math.min(distance,Math.hypot(x-e.x,z-e.z));
                // Prefer an approach from the foot of the hinged chest.
                const score = Math.min(distance,12) + Math.cos(angle)*2;
                if (score > best) { best = score; view = {x,z,angle}; }
            }
        }
        if (view) enterPreview(view,-.32);
    }
    function enterPreview(view,elevation) {
        position.x = view.x; position.z = view.z; yaw = view.angle; pitch = elevation;
        // This jump starts halfway through a trip. Give the guide the same
        // connected approach a player walking from the stairs would have.
        const target=[Math.round(view.x/CELL),Math.round(view.z/CELL)];
        const walked=maze.grid.contours && maze.grid[target[1]]?.[target[0]]!==0
            ? Trail.fromPosition(maze.grid,[view.x/CELL,view.z/CELL],[maze.start])
            : MazeWorld.route(maze.grid,maze.start,target);
        maze.visited=new Set(walked.map(cell=>cell.join(',')));
        maze.visited.add(target.join(','));
    }
    let recovery = null, lift = null, fisher = null;
    const birdStory = {rescued:false};
    function revealDiscovery(event) {
        if (!window.DiscoveryModel || !Number.isFinite(event.x) || !Number.isFinite(event.z)) return;
        const item = DiscoveryModel.build(THREE,depth-1);
        item.position.set(event.x,1.35,event.z);
        item.rotation.y = Math.atan2(position.x-event.x,position.z-event.z);
        item.castShadow = item.receiveShadow = false;
        world.add(item);
        recovery = {item,start:combat.time,angle:item.rotation.y};
        updateDiscovery();
    }
    function updateDiscovery() {
        const {item,start,angle} = recovery;
        const age = combat.time-start;
        if (age >= 4.5) {
            disposeObject(item); recovery = null; return;
        }
        if (reducedMotion) return;
        const rise = 1-Math.pow(1-Math.min(1,age/.65),3);
        const end = Math.max(0,(age-4)/.5);
        item.position.y = .72 + .68*rise + .047*Math.sin(age*3) + .17*end;
        item.rotation.y = angle + .42*Math.sin(age*2) - .7*(1-rise);
        if (depth === 4) {
            const t = Math.min(1, Math.max(0,(age-1.25)/2.5));
            item.rotation.y += Math.PI*2*t*t*(3-2*t);
        }
        item.scale.setScalar((.32 + .68*rise)*(1-end*end));
    }
    function syncCombat() {
        lift?.update(position);
        if (recovery) updateDiscovery();
        updateSigns?.();
        updateToll?.();
        if (stairSeal?.visible) Waygate.cutaway(stairSeal,camera.position);
        if (releaseSeal && !releaseSeal(combat.time)) releaseSeal=null;
        showFire();
        for (const { chest, lid, wood, gem } of chestObjects) {
            if (gem) {
                gem.visible = chest.state !== 'open' && !(combat.relics & DungeonCombat.RELICS[chest.relic].bit);
                if (gem.visible && !reducedMotion) {
                    gem.rotation.y=combat.time;
                    gem.position.y=1+.06*Math.sin(combat.time*2+chest.id);
                }
            }
            lid.rotation.x = chest.state === 'open' ? -1.4 : 0;
            wood.emissive.setHex(chest.state === 'guarded' ? 0x441d37 : 0x000000);
        }
        for (const { door, hinge, leaf } of doorObjects) {
            hinge.rotation.y = door.open ? -Math.PI / 2 : 0;
            const index = walls.indexOf(leaf);
            if (door.open && index !== -1) walls.splice(index, 1);
            else if (!door.open && index === -1) walls.push(leaf);
        }
        if(!reducedMotion)for(const event of combat.events){
            if(event.type==='hit')hitSparks(enemyObjects.get(event.id)?.userData.strikeTarget ||
                combat.enemies.find(e=>e.id===event.id),event.headshot);
        }
        updateSparks();
        combatFrame++;
        const dungeon=depth>0&&!warehouse;
        const groundShade=depth>0 && !safeGraphics && !$('lightGraphics').checked;
        if(dungeon&&combat.enemies.length){
            // Refresh after look input, before the renderer visits the scene.
            camera.updateWorldMatrix(true,false);
            enemyProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
            enemyFrustum.setFromProjectionMatrix(enemyProjection);
        }
        let budget=2;
        for (const enemy of combat.enemies) {
            const d2=(enemy.x-position.x)**2+(enemy.z-position.z)**2;
            let object=enemyObjects.get(enemy.id);
            if(object)object.userData.seenFrame=combatFrame;
            if(warehouse && enemy!==combat.duel){
                if(d2>144 && object){disposeObject(object);enemyObjects.delete(enemy.id)}
                if(d2>(object?.visible?72:56) || (!object && budget--<=0)){
                    if(object)object.visible=false;
                    continue;
                }
            }
            // Warnings can extend into view from an unseen caster. Keep those
            // live, along with every nearby enemy and the warehouse gallery.
            const warning=enemy.tell||enemy.markClock>0||enemy.echoClock>0||enemy.bellClock>0||
                enemy.signal||enemy.chargePhase==='windup';
            if(dungeon&&d2>100&&!warning){
                const padding=Math.max(4,enemy.height*2.5);
                if(d2>(31+padding)**2){
                    if(object)object.visible=false;
                    continue;
                }
                enemyBounds.center.set(enemy.x,enemy.height*.5+(enemy.attackLift||0),enemy.z);
                enemyBounds.radius=padding;
                if(!enemyFrustum.intersectsSphere(enemyBounds)){
                    if(object)object.visible=false;
                    continue;
                }
            }
            if(!object){
                object=enemyMesh(enemy);
                object.userData.seenFrame=combatFrame;
                enemyObjects.set(enemy.id,object);
            }else if(!object.visible){
                // Off-camera travel is not a one-frame stride or a sharp turn.
                object.position.set(enemy.x,0,enemy.z);
                object.userData.motion=null;
                object.userData.nextPose=0;
                object.visible=true;
            }
            animateEnemy(object, enemy);
            if(groundShade && d2<625){
                creatureShadows??=FieldModels.footprints(world,DungeonPatterns.families);
                creatureShadows.add(enemy,d2);
            }
        }
        creatureShadows?.flush();
        enemyObjects.forEach(removeDepartedEnemy);
        if(warehouse)training.gallery(combat.enemies,enemyObjects,yaw);
        if(arrowObjects.size){
            for(const arrow of combat.arrows){
                const object=arrowObjects.get(arrow.id);
                if(object)object.userData.seenFrame=combatFrame;
            }
            arrowObjects.forEach(recycleSpentArrow);
        }
        for (const arrow of combat.arrows) {
            if (!arrowObjects.has(arrow.id)) arrowObjects.set(arrow.id, arrowMesh(arrow.forked));
            const object = arrowObjects.get(arrow.id); object.position.set(arrow.x, arrow.y, arrow.z);
            object.quaternion.setFromUnitVectors(arrowUp, arrowDirection.set(arrow.vx, arrow.vy, arrow.vz).normalize());
        }
        // Combine simultaneous multishot hits so a volley produces one legible cue.
        let damage = 0, critical = false, coins = 0, kills = 0;
        for (const event of combat.drainEvents()) {
            training?.record(event);
            drillAttempt?.observe(event);
            if(event.type==='deflect')score?.cue('deflect');
            if (depth && depth <= 5 && !warehouse && (!pilotMode || homeRun) && (event.type === 'treasure' || event.type === 'kill')) {
                const next = VillageLedger.discover(combat.heritage, depth - 1, event);
                if (next !== combat.heritage) {
                    combat.heritage = next;
                    if (seekingDiscovery) {
                        seekingDiscovery = chestTrail = trailOn = false; floorGuide?.update(null);
                    }
                    revealDiscovery(event);
                    recordMoment('discovery');
                    writeLabel('revelation', KingdomStory.beats[depth - 1].question);
                    revelationUntil = combat.time + 6;
                    score?.cue('homeBell');
                    persistProgress();
                }
            }
            if (!warehouse && !pilotMode && depth>=16 && depth<=30 && (event.type==='treasure'||event.type==='kill')) {
                const record=VillageLedger.survey(combat.heritage,depth,event);
                if (record!==combat.heritage) {
                    combat.heritage=record;
                    if(seekingDiscovery){
                        seekingDiscovery=chestTrail=trailOn=false;
                        floorGuide?.update(null);
                    }
                    const i=VillageLedger.districtFor(depth);
                    const title=DistrictBook.book(i).name;
                    const n=VillageLedger.pages(record,i), ready=VillageLedger.ready(record,i);
                    writeLabel('revelation',title+(n===2?(ready?' · 2/2 pages · Return home':' · 2/2 pages · Earlier works first'):' · 1/2 pages'));
                    revelationUntil=combat.time+6;
                    if(ready||n<2)score?.cue('homeBell');
                    persistProgress();
                }
            }
            if (Requests.record(combat, event)) {
                const task = Requests.status(combat);
                writeLabel('favorAlert', task.ready ? task.label : task.name + ' · ' + task.label);
                favorUntil = combat.time + (task.ready ? 6 : 3);
                if (task.ready) recordMoment('favor');
            }
            if (event.type === 'levelUp') score?.cue('level');
            if(event.type==='unseal'){
                if(stairSeal?.visible){
                    stairSeal.visible=false;
                    if(!reducedMotion)releaseSeal=Waygate.release(THREE,stairSeal,combat.time);
                }
                if(gateNote&&$('revelation').textContent===gateNote){
                    writeLabel('revelation','');revelationUntil=combat.time;
                }
                score?.cue(event.kind==='sweep'?'snapRoots':'homeBell');
                writeLabel('favorAlert',(event.kind==='sweep'?'Thorn knot severed':'The bell answers')+(combat.sealed?' · Guardian seal remains':' · Stairs open'));
                favorUntil=combat.time+2.8;
            }
            if(event.type==='pack'||event.type==='rally'){
                const counter=!combat.multishotLevel?'Break sight or Sweep':combat.singleShot?
                    (touchDevice?'Tap Use fan':'X to spread your shots'):'Green brackets mark a side shot';
                const closing=depth===8&&event.type==='pack'&&combat.enemies.some(e=>
                    e.pack&&e.health>0&&e.alert>0&&combat.clearLine(e,position));
                const aim=!combat.multishotLevel?'Aim low or Sweep':!combat.singleShot?'Aim low':
                    touchDevice?'Aim low · Tap Use fan':'Aim low · X for fan';
                const cue=event.type==='rally'?'A Sentinel heard the lookout':closing?'Mice closing · '+aim:
                    depth===8?'The mice are searching · '+counter:'Pack call · Watch the gatekeeper';
                writeLabel('favorAlert',cue);
                favorUntil=combat.time+(event.type==='pack'?2.8:2);
            }
            if(event.type==='dispel'||event.type==='interrupt'){
                writeLabel('favorAlert',event.kind+(event.type==='dispel'?' dispelled':' interrupted'));
                favorUntil=combat.time+1.5;
            }
            if (event.type === 'ward') {
                score?.cue('ward');
                writeLabel('favorAlert','Ward broken · Strike again');
                favorUntil = combat.time + 1.5;
            }
            if (event.type === 'hit') {
                damage += event.amount; critical ||= event.headshot;
                if(lesson?.volley && event.amount>0 && lesson.volley.confirm(event.id)){
                    lesson.volley=null;
                    lesson.splitUntil=combat.time+3;
                    writeLabel('revelation','');
                }
            }
            if (event.type === 'kill') { kills++; coins += event.coins; }
            if (event.type === 'treasure') {
                coins += event.coins; recordMoment('treasure');
                if (event.relic) {
                    const name = DungeonCombat.RELICS[event.relic].name;
                    const effect = touchDevice ? 'Tap Skills for effects' : 'P for effects';
                    const cost = relicTrade[event.relic][1];
                    writeLabel('favorAlert', name + (combat.relic === event.relic
                        ? ' equipped · ' + cost + '\n' + effect
                        : ' found · Equip for free at the Workshop'));
                    favorUntil = combat.time + 6;
                }
            }
            if (event.type === 'damage') {
                if (!warehouse && !pilotMode) coach.hit(combat,event,position,yaw);
                combat.riposte = 2; hurtTime = 0.4; score?.cue('down');
                if (Number.isFinite(event.x) && Number.isFinite(event.z)) {
                    incoming = { x: event.x, z: event.z, until: combat.time + 0.85 };
                }
                recordMoment('hurt');
            }
            if (event.type === 'shot' && audio && audio.state === 'running' && $('sound').checked) bowReleaseSound();
        }
        if(lesson?.volley?.expired)lesson.volley=null;
        const site=combat.encounterSite;
        if(site&&!site.reported&&(site.triggered||site.ended)&&site.kind!=='junction'){
            site.reported=true;
            if(site.triggered||site.kind==='spiral'){
                writeLabel('favorAlert',site.kind==='alcove'?'Firelight drew a sentry from the side tunnel':
                    site.triggered?'The den heard the call':'The pup’s call was cut short');
                favorUntil=combat.time+2;
            }
        }
        if (damage || coins) showCombatResult(damage, critical, coins, kills);
    }
    function showCombatResult(damage, critical, coins, kills) {
        const sight = $('crosshair');
        if (damage) {
            hitTime = critical ? 0.28 : 0.15;
            sight.classList.toggle('headshot', critical);
        }
        let feed = sight.querySelector('.combat-results');
        if (!feed) {
            feed = document.createElement('div');
            feed.className = 'combat-results';
            sight.append(feed);
        }
        const row = document.createElement('div');
        row.className = critical ? 'combat-result critical' : 'combat-result';
        if (damage) row.textContent = critical ? damage + ' HEADSHOT' : String(damage);
        if (coins) {
            const reward = document.createElement('span');
            reward.textContent = (kills ? (kills > 1 ? kills + ' kills' : 'Kill') + ' · ' : '') + '+' + coins + ' coins';
            row.append(reward);
        }
        if (feed.childElementCount >= 2) feed.firstElementChild.remove();
        feed.append(row);
        row.addEventListener('animationend', () => row.remove(), { once: true });
        row.addEventListener('animationcancel', () => row.remove(), { once: true });
        impactSound(damage, critical, coins);
    }
    let bowScratch;
    function smoothDraw(value) {
        const t = Math.max(0, Math.min(1, value));
        return t * t * (3 - 2 * t);
    }
    function poseBow(draw, active, releasing=false) {
        // Shoulder targets are copied onto the rig before the other arm reuses them.
        bowScratch ??= {
            target: new THREE.Vector3(), hand: new THREE.Vector3(), elbow: new THREE.Vector3(),
            inverse: new THREE.Matrix4(), delta: new THREE.Vector3(),
            up: new THREE.Vector3(0, 1, 0), shoulder: new THREE.Vector3(0, -0.06, 0)
        };
        const stance = active ? (shotClock < 0.18 ? smoothDraw(shotClock / 0.09) : 1 - smoothDraw((shotClock - 0.28) / 0.2)) : 0;
        const pull = draw * 0.24;
        // Tilt the stave into portrait view. The release point on its Z
        // axis and the raised grip stay identical across aspect ratios.
        const portrait=Math.min(1,Math.max(0,(1.5-camera.aspect)/1.05));
        bow.position.set(-.27+.05*stance, 1.03+.25*stance, -.55-.08*stance);
        bow.rotation.z=.14-.09*stance-(.51-.24*stance)*portrait;
        // Brief vibration after the nock lets go. Neutral at release so
        // ballistics and the actual frame of impact never depend on it.
        if(active && !releasing && shotClock>.18 && !reducedMotion){
            const age=shotClock-.18, kick=Math.sin(age*63)*Math.exp(-age*18);
            bow.rotation.z+=.047*kick;
            bow.position.y+=.018*kick;
            bow.position.z+=.025*kick;
        }
        bowRig.pose(combat?.bowStyle, draw);
        nockedArrow.visible = active && shotClock < 0.18;
        bow.updateMatrix();
        // All targets are in avatar space before conversion into each shoulder's space.
        // The draw ends beside the right cheek; only the elbow travels behind the shoulder.
        const follow = active && shotClock >= 0.18 ? smoothDraw((shotClock - 0.18) / 0.08) * 0.035 : 0;
        const handPull = active && shotClock >= 0.18 ? 0.24 : pull;
        const target = bowScratch.target.set(0, 0, 0.12 + handPull).applyMatrix4(bow.matrix);
        target.x += follow; target.z += follow;
        target.sub(rightArm.position);
        const hand = bowScratch.hand.copy(rightArm.userData.restHand).lerp(target, stance);
        const elbow = bowScratch.elbow.copy(rightArm.userData.restElbow).lerp(bowScratch.target.set(0.42, 1.4, 0.04).sub(rightArm.position), stance);
        // Blend locomotion out before posing, rather than rotating solved hand targets afterward.
        rightArm.rotation.x *= 1 - stance; rightArm.rotation.z *= 1 - stance;
        rightArm.updateMatrix();
        const inverseRight = bowScratch.inverse.copy(rightArm.matrix).invert();
        if(artEffects.grip && !active){
            // Convert the blade grip from camera space to shoulder space.
            hand.copy(artEffects.grip).sub(weaponRig.position).sub(rightArm.position);
            elbow.set(.36+.23*hand.x,1.13+.15*hand.y,-.19).sub(rightArm.position);
        }
        poseArm(rightArm, elbow.add(rightArm.position).applyMatrix4(inverseRight), hand.add(rightArm.position).applyMatrix4(inverseRight));
        const grip = bowScratch.hand.copy(bowRig.grip).applyMatrix4(bow.matrix).sub(leftArm.position);
        const leftElbow = bowScratch.elbow.copy(leftArm.userData.restElbow).lerp(bowScratch.target.set(-.321, 1.175, -.29).sub(leftArm.position), stance);
        poseArm(leftArm, leftElbow, grip);
        leftArm.userData.hand.rotation.z=bow.rotation.z;
    }
    function connectArm(part, from, to) {
        const delta = bowScratch.delta.subVectors(to, from);
        part.position.copy(from).add(to).multiplyScalar(0.5);
        part.scale.y = delta.length() / part.geometry.parameters.height;
        part.quaternion.setFromUnitVectors(bowScratch.up, delta.normalize());
    }
    function poseArm(arm, elbow, hand) {
        connectArm(arm.userData.upper, bowScratch.shoulder, elbow);
        connectArm(arm.userData.lower, elbow, hand);
        arm.userData.hand.position.copy(hand);
    }
    function animateBow(dt) {
        if (phase !== 'playing') return;
        if (shotClock < 0) { poseBow(0, false); return; }
        const before = shotClock; shotClock += dt;
        if (before < 0.18 && shotClock >= 0.18) { poseBow(1, true, true); releaseShot(); }
        if (shotClock >= (Arts.rank(combat,0) ? 0.41 : 0.48)) {
            shotClock = -1; poseBow(0, false); rightArm.rotation.x = 0; return;
        }
        const draw = shotClock < 0.18 ? Math.sin(shotClock / 0.18 * Math.PI / 2) : Math.exp(-(shotClock - 0.18) * 28);
        poseBow(draw, true);
    }
    function shoot() {
        if (combat.actionWait > 0 || depth === 0 || phase !== 'playing' || shotClock >= 0 || combat.cooldown > 0 || combat.health <= 0) return false;
        // The Warden releases a single quick return. Aim, arrow flight and damage stay manual.
        shotClock = combat.mirror?.primed(combat) ? .14 : 0; poseBow(0, true); return true;
    }
    function releaseShot() {
        if (phase !== 'playing') return false;
        updateCamera(0); world.updateMatrixWorld(true);
        const direction = camera.getWorldDirection(new THREE.Vector3()), ray = new THREE.Raycaster(camera.position, direction, 0.02, 65);
        let distance = ray.intersectObjects(walls, false)[0]?.distance || 65;
        const end = camera.position.clone().addScaledVector(direction, 65);
        for (const enemy of combat.enemies) {
            const t = DungeonCombat.enemyHit(camera.position, end, enemy, combat)?.t ?? null;
            if (t !== null) distance = Math.min(distance, t * 65);
        }
        const aim = camera.position.clone().addScaledVector(direction, distance);
        // Spawn at the visible arrow rest, not an unrelated point above the weapon.
        camera.updateMatrixWorld(true);
        const origin = bow.localToWorld(new THREE.Vector3(0, 0, -0.13));
        if (!MazeWorld.canStand(maze.grid, origin.x, origin.z, CELL, 0.06) ||
            !combat.clearLine(position, origin)) return false;
        const start = combat.arrows.length;
        if (!combat.shoot(origin, aim.sub(origin).normalize())) return false;
        firedBow = true;
        Arts.volley(combat,start);
        if(combat.arrows.length>start+1){
            if(lesson?.id==='fan' && !lesson.splitUntil)
                lesson.volley=FanSight.follow(combat.arrows.slice(start));
            if(drill?.exercise.id==='den')
                drillAttempt?.volley(FanSight.follow(combat.arrows.slice(start)));
        }
        recordMoment('shoot'); return true;
    }
    function setCombatHud(visible) {
        $('benchOpen').classList.toggle('hidden',!visible || !warehouse);
        if (!visible) lastRender = -Infinity;
        $('minimap').classList.toggle('hidden', !visible);
        $('combatHud').classList.toggle('hidden', !visible); $('crosshair').classList.toggle('hidden', !visible);
        if (!visible) { fanSight?.hide(); describeTarget(null); $('travel').classList.add('hidden'); }
    }
    function conflictingSave() {
        if (staleSave) return true;
        try {
            if (!saveSession?.stale()) return false;
        } catch (_) { return false; }
        staleSave = true;
        $('resetProgress').disabled = true;
        $('saveConflict').hidden = false;
        const confirmation=$('commission');
        if (confirmation) confirmation.textContent='Build for this session';
        writeLabel('saveStatus','Progress here is temporary. Reload to resume the latest save.');
        return true;
    }
    function persistProgress() {
        if (!combat || playtest || warehouse || staleSave) return;
        const record = combat.heritage;
        if (record !== lastRecord) {
            lastRecord = record;
            villageStamp = [record.found,record.works.join(''),record.credit,record.pack,record.pages,record.council,record.room,record.roomAt,record.keepsakes].join('/');
        }
        const signature = `${villageStamp},${combat.relics},${combat.relic},${combat.talents},${combat.requests},${combat.archeryXP},${combat.multishotLevel},${combat.highestDepth},${combat.vitalityLevel},${combat.bowLevel},${combat.speedLevel},${combat.coins},${combat.bowStyle},${combat.bowUnlocks.join()}`;
        if (signature === savedSignature || (signature === failedSignature && performance.now() < saveRetryAt)) return;
        let saved = false;
        try {
            if (saveSession) {
                saved = saveSession.save(combat);
                if (!saved && conflictingSave()) return;
            }
        } catch (_) {}
        if (saved) {
            if (failedSignature) $('saveStatus').textContent = 'Normal play saves XP, coins, upgrades and projects automatically.';
            savedSignature = signature; failedSignature = null;
        }
        else { failedSignature = signature; saveRetryAt = performance.now() + 5000; $('saveStatus').textContent = 'Saving is unavailable in this browser.'; }
    }
    // The Overview's exact link opens an isolated copy of this browser's
    // Ranger. Ordinary lab jumps always start fresh. A copy never signs up
    // for save writes or contributes times to the first-visit study.
    const playtest = !warehouse && window.location.hash === '#playtest';
    const villageCopy=playtest&&location.search==='?tour=mine';
    const fieldPreview=playtest && params.has('field') ? CampaignEntry.parse(params) : null;
    const openingFloor = playtest && /^[1-5]$/.test(params.get('opening')) ? Number(params.get('opening')) : 0;
    const homecoming = playtest && !openingFloor && /^[1-5]$/.test(params.get('homecoming')) ? Number(params.get('homecoming')) : 0;
    const districtLaunch=playtest && !openingFloor && !homecoming;
    const districtPreview=districtLaunch && /^[1-3]$/.test(params.get('district')) ? Number(params.get('district')) : 0;
    const surveyFloor=districtLaunch && !districtPreview && /^(?:1[6-9]|2[0-9]|30)$/.test(params.get('survey')) ? Number(params.get('survey')) : 0;
    let projects3D = null, visiting = null, showVillage, lastRecord, villageStamp, revelationUntil = 10, quietAfter = 0, returnFloor = 0;
    let pilotMode=openingFloor&&['spam','ranger'].includes(params.get('pilot'))?params.get('pilot'):null;
    const lightStudy = openingFloor && !pilotMode && !params.has('bench') && window.VaultLighting?.open(params.get('lighting'),params.get('lining'));
    const homeRun = openingFloor === 1 && !!pilotMode && params.get('mission') === 'home';
    const jogTrial = homeRun && params.get('pace')==='jog';
    const detourRun = openingFloor === 1 && !!pilotMode && params.get('mission') === 'detour';
    const kitPreview = openingFloor && !homeRun && !detourRun;
    const customKit = !!(kitPreview || surveyFloor || districtPreview) && params.get('kit')==='1';
    const returningPreview = !!surveyFloor && !customKit && params.get('build')==='returning';
    const stationPreview=openingFloor===1 && !pilotMode && /^(?:drum|(?:main-)?(?:mine|chapel|cistern))$/.test(params.get('moment'));
    const carvingPreview=openingFloor===1 && !pilotMode && params.get('moment')==='mural';
    const restoredCity=carvingPreview && params.get('restored')==='all';
    const millPreview=stationPreview && params.get('moment')==='drum' && params.get('restored')==='mill';
    const repaired=millPreview || (stationPreview||carvingPreview) && params.get('restored')==='1';
    const bridgePreview = openingFloor===1 && !pilotMode && params.get('moment')==='bridge';
    const bellPreview = openingFloor===5 && !pilotMode && params.get('moment')==='bell' && params.get('boss')!=='off';
    const liftPreview = openingFloor && openingFloor <= 3 && !pilotMode && params.get('moment') === 'lift';
    const findPreview = openingFloor && !pilotMode && params.get('moment') === 'treasure';
    const innPreview=playtest && /^\?inn=(hearth|loft|door)$/.test(location.search) ? params.get('inn') : '';
    const gatePreview=playtest&&params.get('moment')==='gate';
    const marksPreview=playtest && location.search==='?moment=market&marks=1';
    const shelterPreview=marksPreview?'market':playtest && /^\?moment=(market|refuge)(?:&built=[01]{5})?$/.test(location.search)
        ? params.get('moment') : '';
    const familyPreview=playtest&&location.search==='?moment=family';
    const workshopPreview=districtLaunch&&!gatePreview&&!districtPreview&&!surveyFloor&&params.get('workshop')==='15';
    const wellView={x:20,z:23.23,angle:.48238,pitch:-.095};
    const ticketVillage=districtPreview===3 && /^[01]{3}$/.test(params.get('council'));
    const squareInvitation='Eight projects built. Help Rowan welcome the late ferry or visit the well to read the last ticket.';
    function roomPreview(){return districtPreview && combat.heritage.council && params.get('moment')==='room'}
    const ferryPreview=ticketVillage && params.get('moment')==='ferry';
    let roomTrial;
    const wellPreview=playtest&&!openingFloor&&(!districtPreview||ticketVillage)&&!surveyFloor&&!workshopPreview&&homecoming<=1&&params.get('moment')==='well';
    const visit = playtest && !wellPreview && !gatePreview && !workshopPreview && !openingFloor && !homecoming && !districtPreview && !surveyFloor && /^[1-5]$/.test(params.get('observe')) ? Number(params.get('observe')) : 0;
    let visitSnapshot;
    const trialRange=openingFloor===1 && params.get('mission')==='detour' ? /^(?:\d{1,2}|1\d\d)$/ : /^\d{1,2}$/;
    const probeKey = playtest && params.has('bench') && window.BellwickFrames?.sceneFor(location.search+location.hash);
    const probe = probeKey ? BellwickFrames.create(probeKey, result => {
        if (result.stats) {
            const detail=safeGraphics?'Fallback':$('lightGraphics').checked?'Light':'Full';
            result.graphics=detail+($('painting').checked?' · Painted':' · Natural')+(reducedMotion?' · Reduced motion':'');
        }
        if (window.parent !== window) window.parent.postMessage({bellwickFrames:result},location.origin==='null'?'*':location.origin);
        if (result.error || result.stats) {
            const s = result.stats;
            $('frameStats').hidden=false;
            writeLabel('frameStats',result.error || (s.interval.p95.toFixed(1)+' ms p95 · '+s.long+' frames over 50 ms · '+result.dimensions));
        }
    }) : null;
    const pilotTrial=trialRange.test(params.get('trial'))?Number(params.get('trial')):0;
    let pilot, pilotTime=0;
    const moments = {};
    let jogHome = null;
    let trailOn = false, homeTrail = false, chestTrail = false, seekingDiscovery = false, floorGuide = null;
    let onLanding = false, landingOffer = null;
    // Only quote a first descent. The same stairs remain usable without
    // the extra line if the player returns, takes a hit or starts exploring.
    function priceLanding(){
        const {health,maxHealth,coins}=combat,missing=maxHealth-health;
        const milestone=depth===2||depth%5===0,price=combat.cost('bow');
        let benefit;
        if(health<=maxHealth/2||milestone&&missing>=25)benefit='Inn · +'+missing+' HP free';
        else if(milestone&&coins>=price){
            const gain=combat.damageAtRank(combat.bowLevel+1)-combat.damage;
            benefit='Workshop · +'+gain+' damage for '+price+' coins';
        }else return null;
        return {health,coins,label:'F · Return to town · Resume here\n'+benefit,
            note:'The Waygate keeps floor '+depth+' as you left it for this expedition.'};
    }
    let elapsed = 0, talkingTo = '', waterAppeal = false, village = null, villageSpring = null, wildlife = null;
    function recordMoment(key) {
        if (!playtest || villageCopy || params.has('field') || params.has('take') || params.has('drill') || params.has('approach') || gatePreview || familyPreview || shelterPreview || innPreview || wellPreview || workshopPreview || openingFloor || homecoming || districtPreview || surveyFloor || moments[key] !== undefined) return;
        if (visit && elapsed>1800) return;
        moments[key] = Math.round(elapsed);
        try {
            const storageKey=visit ? 'bellwick-visit-v1-'+visit : 'bellwick-test-v1';
            if (visit && visitSnapshot!==undefined && localStorage.getItem(storageKey)!==visitSnapshot) return;
            visitSnapshot=JSON.stringify(moments);
            localStorage.setItem(storageKey,visitSnapshot);
        }
        catch (_) { $('testMode').textContent = 'Temporary hero · Timing storage unavailable'; }
    }
    function buildVillage() {
        townStop = null;
        $('nameplates').replaceChildren();
        wildlife = depth ? null : window.Critters?.create(THREE, world, deepest, combat.heritage.works);
        village = depth ? null : Villagers.create(THREE, world, deepest, combat.heritage.works, VillageLedger.ready(combat.heritage,0));
        if (!village) return;
        if (Requests.memory(combat,'guide')) village.reunite();
        for (const person of village.people) {
            const label = document.createElement('span');
            label.hidden=true;
            const line = Campaign.dialogue(person.id, deepest);
            label.textContent = line.name;
            const request = Requests.status(combat);
            person.awaitingPickup = !!request?.ready && request.npc === person.id;
            label.classList.toggle('ready', person.awaitingPickup);
            person.label = label;
            person.name = line.name;
            person.anchor = new THREE.Vector3();
            $('nameplates').appendChild(label);
        }

    }
    function setHidden(element, hide) {
        if (element.hidden !== hide) element.hidden = hide;
    }
    function positionLabels() {
        camera.updateMatrixWorld();
        for (const p of village.people) {
            if (groundHeight > 0.5 || (p.x - position.x) ** 2 + (p.z - position.z) ** 2 >= 81) {
                setHidden(p.label, true);
                continue;
            }
            const point = p.anchor.set(p.x, p.height + 0.26, p.z).project(camera);
            setHidden(p.label, point.z > 1 || point.z < -1 || Math.abs(point.x) > 0.94 ||
                Math.abs(point.y) > 0.8);
            if (!p.label.hidden && (point.x !== p.labelX || point.y !== p.labelY)) {
                p.labelX = point.x; p.labelY = point.y;
                p.label.style.transform = 'translate(' + (point.x + 1) * 50 + 'vw,' + (1 - point.y) * 50 + 'vh) translate(-50%,-100%)';
            }
        }
    }
    function inVillageSquare() {
        return groundHeight <= 0.5 && !townWorld.bounds.some(b =>
            position.x > b.x1 && position.x < b.x2 && position.z > b.z1 && position.z < b.z2);
    }
    function nearbyVillager() {
        if (!village || !inVillageSquare()) return null;
        let best = null, distance = nearbyService() ? 1.8 : 2.1;
        for (const person of village.people) {
            const d = Math.hypot(position.x - person.x, position.z - person.z);
            if (d < distance) { best = person; distance = d; }
        }
        return best;
    }
    function talk(person) {
        if(townStop?.id===person.id)unpinStop();
        const line = Campaign.dialogue(person.id, deepest);
        const paid = Requests.claim(combat, person.id);
        const task = Requests.status(combat);
        if (paid) {
            const crossing=paid.id==='crossing';
            if (crossing) village.reunite();
            showFavor('favorTalk', paid, '“' + paid.thanks + (crossing?' Look left of the Waygate.':'') + '”  +' + paid.coins + ' coins');
            person.awaitingPickup = false;
            person.label.classList.remove('ready');
            persistProgress(); recordMoment('reward');
        } else if (task?.npc === person.id) {
            showFavor('favorTalk', task, task.text + ' ' + task.label + ' · ' + task.coins + ' coins');
        } else showFavor('favorTalk', null, Requests.memory(combat, person.id));
        talkingTo = person.id;
        waterAppeal=!!person.homeLine && VillageLedger.ready(combat.heritage,0);
        const dx = position.x - person.x, dz = position.z - person.z;
        const distance = Math.hypot(dx, dz);
        person.group.rotation.y = Math.atan2(dx, dz);
        person.head.rotation.set(0, 0, 0);
        // Keep very close conversations at portrait distance. Stop before crossing scenery.
        let framing = distance;
        if (distance > 0.01) {
            for (let r = distance + 0.1; r < 2.4; r += 0.1) {
                const x = person.x + dx * r / distance, z = person.z + dz * r / distance;
                if (!TownWorld.canStand(maze, townWorld, x, z, 0, 0.2)) break;
                camera.position.set(x, 1.6, z); framing = r;
            }
        }
        camera.lookAt(person.x, person.scale * 1.47 - framing * 0.24, person.z);
        lastRender = -Infinity;
        phase = 'dialogue'; clearInput(); releaseMouse(); quietSound(); setCombatHud(false);
        for (const id of ['pause', 'spray', 'touchControls']) $(id).classList.add('hidden');
        writeLabel('speaker', line.name); writeLabel('role', line.role + ' · Bellwick');
        const response = DistrictBook.latestLine(combat.heritage,person.id) || KingdomStory.response(person.id, VillageLedger.choices(combat.heritage),combat.heritage.works);
        writeLabel('speech', '“' + (person.errand || response || line.text) + '”'); writeLabel('advice', waterAppeal ? (touchDevice?'Compare the two projects before you choose.':'H · Decide where the water should go.') :
            deepest === 1 && person.id === 'guide' && combat.heritage.found
            ? VillageLedger.pending(combat.heritage) >= 0 ? 'Use H to decide where the water should go.' : 'Open the far stairs on floor 1 to light the lanterns on floor 2.'
            : districtTask()?.hint || line.hint);
        setHidden($('talkInn'),!waterAppeal||person.id!=='keeper');
        writeLabel('talkAction', waterAppeal?'Compare water projects':({ guide: 'View projects', keeper: 'Visit Inn', smith: 'Visit Workshop', rowan: 'View projects' })[person.id]);
        $('dialogue').classList.remove('hidden');
        $('talkAction').focus();
        recordMoment('talk'); score?.cue(paid ? 'purchase' : 'talk');
    }
    function talkAction(inn=false) {
        if(phase!=='dialogue')return;
        $('dialogue').classList.add('hidden');
        phase = 'playing';
        if (waterAppeal&&!inn)openVillage({index:0});
        else if (talkingTo === 'smith') openShop('bowyer');
        else if (talkingTo === 'keeper') openShop('inn');
        else openMap();
    }
    function rebuildVillage() {
        visiting=null;
        projects3D?.dispose();
        projects3D = combat.heritage.works.length
            ? HeritageTown.build(THREE,world,townWorld,VillageLedger.sites(combat.heritage),combat.heritage.room) : null;
        if (projects3D) {
            const safe = projects3D.safePoint(position.x,position.z,PLAYER_RADIUS);
            if (safe.x !== position.x || safe.z !== position.z) moveToSite(safe);
        }
        if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
        lastRender = -Infinity;
    }
    function moveToSite(point) {
        unpinStop();
        clearInput(); shotClock = -1; poseBow(0,false);
        groundHeight = jumpHeight = verticalSpeed = landing = 0;
        position.x = point.x; position.z = point.z; position.y = 0;
        avatar.position.set(position.x,0,position.z);
        exploredCell = ''; nextRevealAt = minimapClock = 0;
    }
    function hasTreasureRoute() {
        if(!depth||warehouse||pilotMode)return false;
        const needed=depth<=5?!VillageLedger.found(combat.heritage,depth-1):DistrictBook.canSurvey(combat.heritage,depth);
        return needed && combat.chests.some(c => c.state !== 'open');
    }
    function openVillage(site) {
        if (warehouse || pilotMode || (phase !== 'playing' && phase !== 'map')) return;
        phase = 'village'; clearInput(); releaseMouse(); quietSound(); setCombatHud(false);
        for (const id of ['mapPanel','pause','spray','touchControls']) $(id).classList.add('hidden');
        showVillage(combat,depth,site?.index);
    }
    function canJogHome() {
        return depth>0 && !warehouse && !pilotMode && window.ReturnJog && VillageLedger.pending(combat.heritage)>=0;
    }
    function traceDiscovery(home,jog=false) {
        seekingDiscovery = !home;
        jogHome = home && jog && canJogHome() ? ReturnJog.create() : null;
        homeTrail = home; chestTrail = !home && (combat.sealed || hasTreasureRoute()); trailOn = true;
        recordMoment(home ? 'homeTrail' : 'trail');
        updateTrailControls();
    }
    // Pins exist only while walking around this village. A villager's target
    // follows their errands. A building's target is its service entrance.
    let townStop=null;
    function unpinStop(){
        townStop=townCompass=null;
    }
    const doorX=s=>(s.doorX ?? s.x+(s.x<7?1.5:-1.5))*CELL;
    function markTownStop(id){
        if(depth||pilotMode||warehouse||!village||!['playing','map','village','arts','dialogue'].includes(phase))return false;
        if(id===null)unpinStop();
        else{
            const service=services.find(s=>s.id===id&&s.id!=='outfitter');
            const target=service?{x:doorX(service),z:service.z*CELL,name:service.name}:village.people.find(p=>p.id===id);
            if(!target)return false;
            townCompass=visiting=null;
            townStop={id,target,left:40,hint:target.name+' pinned · '+(touchDevice?'Tap Map':'M')+' for stops'};
        }
        setPlaying();
        return true;
    }
    const villageActions = {
        departure(){
            if(!depth&&!warehouse&&!pilotMode)return VillagePanel.departure(combat,
                returnFloor&&floors.get(returnFloor)?.combat,deepest,townStop?.id,markTownStop);
        },
        close() { setPlaying(); },
        get ferryTrial(){return roomTrial && roomTrial.record.room===combat.heritage.room ? roomTrial : null},
        saved() { return !!saveSession && !staleSave && !failedSignature; },
        get temporary() { return !this.saved(); },
        route(home, jog=false) {
            if (phase !== 'village' || !depth) return;
            traceDiscovery(home,jog); setPlaying();
        },
        ferry(mask) {
            if (phase!=='village' || depth || !LateFerry.ready(combat.heritage)) return;
            const lit=LateFerry.signal(THREE,world,combat.heritage,mask);
            if (lit) lastRender=-Infinity;
            return lit;
        },
        well() {
            if (phase!=='village' || depth || !LastTicket.ready(combat.heritage)) return;
            visiting=null;
            moveToSite(projects3D.safePoint(wellView.x,wellView.z,PLAYER_RADIUS));
            yaw=wellView.angle; pitch=-.265;
            setPlaying();
        },
        visit(index) {
            if (phase !== 'village' || depth) return;
            const site = typeof index==='string'?Keepsakes.site(world,combat,index):projects3D?.landmarks.find(p => p.index === index);
            if (!site) return;
            moveToSite(projects3D?.safePoint(site.view.x,site.view.z,PLAYER_RADIUS) || site.view);
            yaw = Math.atan2(position.x-site.x,position.z-site.z);
            pitch = Math.atan2(site.height - 1.6,Math.hypot(site.x-position.x,site.z-position.z));
            const line = site.line || VillagePanel.memory(index,VillageLedger.sites(combat.heritage)[index],combat);
            visiting = {site,x:position.x,z:position.z,yaw,pitch,line};
            setPlaying();
        },
        keep(id,pick) {
            if (phase !== 'village' || depth) return false;
            const next = Keepsakes.choose(combat,id,pick);
            if (!next) return false;
            combat.heritage = next;
            Keepsakes.paint(THREE,world,combat);
            lastRender = -Infinity;
            persistProgress();
            score?.cue('homeBell');
            return true;
        },
        build(index,side) {
            if (phase !== 'village' || depth) return false;
            const next = VillageLedger.build(combat.heritage,index,side);
            if (next === combat.heritage) return false;
            combat.heritage = next;
            rebuildVillage();
            village?.setWorks?.(combat.heritage.works);
            wildlife?.setWorks?.(combat.heritage.works);
            villageSpring?.setWorks(combat.heritage.works,combat.heritage);
            persistProgress(); recordMoment('invest'); score?.cue('homeBell');
            return true;
        },
        room(key) {
            if (phase !== 'village' || depth) return false;
            const next=VillageLedger.furnish(combat.heritage,key);
            if (next===combat.heritage) return false;
            combat.heritage=next;
            rebuildVillage();
            villageSpring?.setWorks(next.works,next);
            persistProgress();
            score?.cue('homeBell');
            return true;
        },
        pack(id) {
            if (phase !== 'village' || depth || !VillageLedger.pack(combat,id)) return false;
            persistProgress(); recordMoment('provision'); score?.prepareProvisions();
            return true;
        }
    };
    function returnToArrival() {
        const [x,z] = maze.start, [tx,tz] = combat.entryRoute[4];
        moveToSite({x:x*CELL,z:z*CELL});
        yaw = Math.atan2(x-tx,z-tz); pitch = -.025;
        homeTrail = chestTrail = trailOn = false;
        jogHome = null;
        updateCamera(0); revealMap(); drawMap($('minimap'),true);
    }
    function useProvision() {
        if (phase !== 'playing' || !depth || warehouse || pilotMode) return;
        const before = combat.heritage.pack;
        const message = VillageLedger.use(combat,near(maze.start));
        if (!message) return;
        if (before === 'thread' && !combat.heritage.pack) returnToArrival();
        if (!combat.heritage.pack) score?.cue(before);
        writeLabel('favorAlert', before==='thread' && !combat.heritage.pack && touchDevice ?
            'At the stairs · Tap Return to town' : message);
        favorUntil = combat.time + 3.5;
        updateHud(); $('world').focus({preventScroll:true});
    }
    function showProjects() {
        const list = $('projects');
        list.replaceChildren();
        const heading=document.createElement('h3');
        heading.textContent='Automatic floor rewards';
        list.append(heading);
        for (const project of Campaign.projects) {
            const item = document.createElement('div');
            const done = deepest >= project.floor;
            item.className = done ? 'done' : project.floor === Campaign.status(deepest).target ? 'current' : '';
            const benefit = document.createElement('small');
            benefit.textContent = project.benefit;
            item.append((done ? '✓ ' : '') + 'Floor ' + project.floor + ' · ' + project.name, benefit);
            list.appendChild(item);
        }
    }
    function journalVillage(story) {
        const button=$('journalVillage');
        if(button.hidden)return story;
        // Reconstruct the same ledger as H only when the journal opens.
        const record=combat.heritage,town=VillageLedger.settle(record);
        const square=!depth && LateFerry.ready(record);
        const action=depth?'Discoveries & trails':square?'Ferry & well':
            VillageLedger.pending(record)>=0?'Choose a project':'Village plans';
        const ledger=document.createElement('small');
        ledger.textContent='Bellwick · '+town.population+' residents'+(town.day?' · '+town.gdp.toFixed(1)+' GDP/day':'');
        button.replaceChildren(action+(touchDevice?' ':' · H '),ledger);
        if(!square)return story;
        const bakers=LateFerry.hands(town.foodDays)-1;
        return (bakers?'Your bread stores free '+bakers+(bakers===1?' baker':' bakers')+' for Rowan’s late ferry.':
            'Bread is low. The bakers can’t join you at Rowan’s late ferry.')+' The last ticket waits at the well.';
    }
    let incoming = null, favorUntil = 0;
    function showFavor(id, task, text) {
        const panel = $(id);
        panel.hidden = !task && !text;
        panel.replaceChildren();
        if (!task) { panel.textContent = text || ''; return; }
        const name = document.createElement('strong'), detail = document.createElement('span');
        name.textContent = task.title + ' · ' + task.name;
        detail.textContent = text;
        panel.append(name, detail);
    }
    let previousXP = 0, previousBonus = 0, noticeUntil = 0;
    const touchHints = new Set(['step','travel','goal','advice','revelation','journalGoal','journalHint','menuCopy','serviceInfo','mapLegend']);
    const lastTouchHint = new Map();
    function touchHint(text, ledger) {
        // Story and combat rules are shared with the keyboard build. The
        // hint must name the control that is actually present on this HUD.
        return text.replace('H traces treasure','Finds traces treasure').replace('X to alternate','the shot button to alternate')
            .replace('H for a trail home','Open Finds for a route home')
            .replace('H for a trail','Finds shows the route')
            .replace('Right click or V to Sweep','Tap Sweep').replace('Right click or V to cut','Tap Sweep to cut')
            .replace('V / right click','Sweep').replace('Press R to ring Chime','Tap Chime')
            .replace('R to ring Chime','Tap Chime').replace('press R to','tap Chime to')
            .replace(/\bR · (?:Chime )?/g,'Chime · ').replace(/\bR to /g,'Chime to ')
            .replace('Use F at','Tap the prompt at').replace('use F to descend','tap Descend').replace('F at the pale stairs','Tap Return at the pale stairs')
            .replace(/^F · /,'').replace(/\bF to /g,'Tap to ')
            .replace('Press H','Tap '+ledger).replace(/\bH\b/g,ledger)
            .replace(/\bM · /g,'Map · ');
    }
    function writeLabel(id, value) {
        if (touchDevice && !warehouse && value && touchHints.has(id)) {
            const ledger=!depth && combat && VillageLedger.pending(combat.heritage)>=0?'Build':'Finds';
            let hint=lastTouchHint.get(id);
            if (hint?.original!==value || hint.ledger!==ledger) {
                hint={original:value,ledger,label:touchHint(value,ledger)};
                lastTouchHint.set(id,hint);
            }
            value=hint.label;
        }
        const element = $(id);
        if (element.textContent !== value) element.textContent = value;
    }
    let bookRecord,bookDepth,bookTask;
    function districtTask() {
        if (deepest<15 || warehouse || pilotMode) return null;
        // Records are immutable. Keep the task text stable between HUD frames.
        if(bookRecord!==combat.heritage||bookDepth!==depth){
            bookRecord=combat.heritage; bookDepth=depth;
            bookTask=DistrictBook.task(bookRecord,depth,deepest);
        }
        return bookTask;
    }
    // A nearby seal replaces the exploration reminder only when the player
    // can work on it. A guardian, combat warning or chosen trail still leads.
    function nearbyLesson(){
        if(pilotMode||warehouse||homeTrail||chestTrail||!depth)return;
        const gate=combat.gate;
        if(gate&&!gate.open){
            const d=Math.hypot(position.x-gate.x,position.z-gate.z);
            if(d<7.5&&!combat.sealed&&combat.clearLine(position,gate)){
                const sweep=gate.kind==='sweep',reach=Arts.profile(combat,gate.kind).radius+.35;
                const title=sweep?'Cut the thorn knot':'Ring the silent bell';
                const key=sweep?'Right click or V to cut':'Press R to ring Chime';
                return {title,step:d<=reach?gatePrompt():'Move closer · '+key,seal:true};
            }
        }
        if(!lesson)return;
        if(lesson.id==='seal'){
            if(gate?.open&&!combat.sealed&&Math.hypot(position.x-gate.x,position.z-gate.z)<8)
                return {title:'Stairs open',step:'F to descend to floor '+(depth+1),seal:true};
            return;
        }
        if(lesson.id==='return'&&Math.hypot(position.x-lesson.x,position.z-lesson.z)<7)
            return {title:'Return to Bellwick',step:'F at the pale stairs to go home',seal:true};
        if(combat.time>18||Math.hypot(position.x-lesson.x,position.z-lesson.z)>9)return;
        if(lesson.id==='fan'){
            if(lesson.splitUntil>combat.time)
                return {title:'Two targets hit',step:combat.singleShot?'Single arrow · Full power':touchDevice?'Tap Use single for one target':'X for a single full-power arrow'};
            if(!lesson.splitUntil && !combat.archeryXP)
                return {title:'Catch both guards',step:combat.singleShot?(touchDevice?'Tap Use fan':'X to switch to a fan'):'Green brackets mark a side shot'};
        }
        if(lesson.id==='guardian'&&combat.sealed)
            return {title:'Face the guardian',step:'Leave the ring or hit its head'};
        if(lesson.id==='fissure'&&combat.intro&&!combat.fire&&combat.time<6)
            return {title:'Cross the bridge',step:combat.pastOpening?'Fire again, then sidestep':'Shoot the Wanderer'};
        if(lesson.id==='lookout'&&!combat.archeryXP)return {title:'Stop the lookout',step:'Shoot before the signal'};
        if(lesson.id==='embers'&&!combat.archeryXP)return {title:'Face the Cinder Moth',step:'Move off the embers or press R to reflect'};
    }
    // Lighting the square happens on arrival. Once the pump is installed,
    // there is no second pickup on floor 1 or Mastery requirement to leave.
    function milestoneGoal() {
        return deepest===1 && combat.heritage.works.length ? 'Reach floor 2 to light the square' : Campaign.status(deepest).goal;
    }
    function firstExitTip(run) {
        return !run.sealed ? 'Stairs open · Descend to floor 2'
            : run.seals ? 'Open 1 more chest or defeat the guardian' : 'Open 2 chests or defeat the guardian';
    }
    const ticketPrompt='F · Read the last ticket';
    function currentGoal(prompt) {
        if (prompt===ticketPrompt) return 'The last ticket';
        if(guide)return guide.title;
        if (visiting) return visiting.site.name;
        if (warehouse) return combat.duel?.name || 'Monster gallery';
        if (detourRun) {
            const s=pilot?.stats;
            if (s?.done) return s.clear ? 'Two chests · Floor cleared' : s.timeout ? 'Timed out' : 'Defeated · ' + s.pickups.length + '/2 chests';
            return s?.leg==='exit' ? 'Reach the far stairs' : s?.leg==='ambush' ? 'Clear the ambush' : s?.leg==='second' ? 'Find the second chest' : 'Find the first chest';
        }
        if (homeRun && pilotMode) {
            if (pilot?.stats.outcome) return tripLabels[pilot.stats.outcome];
            return pilot?.stats.found ? 'Return to the arrival stairs' : 'Find the brass pump';
        }
        if (!pilotMode && depth <= 5) {
            const s = combat.heritage;
            if (!depth) {
                const pending = VillageLedger.pending(s);
                if (pending >= 0 && pending < 5) return 'Put your discovery to work';
                if (deepest === 1 && !s.found) return 'Recover the brass pump';
                if (pending < 5 && s.works.length && !s.pack && s.credit) return 'Pack a free provision';
            } else {
                const i = depth-1;
                if (!VillageLedger.found(s,i)) return 'Find the ' + VillagePanel.names[i].toLowerCase();
                if (VillageLedger.ready(s,i)) return VillagePanel.names[i] + ' secured';
            }
        }
        return districtTask()?.goal || milestoneGoal();
    }
    // Keep aiming advice stable through small reticle movements. This only
    // recommends a switch. X is always the player's decision.
    let nextShotHint = 0, lastShotHint = null, firedBow = false;
    function switchShot() {
        if (phase!=='playing'||!depth||pilotMode||!combat.multishotLevel)return;
        combat.singleShot=!combat.singleShot;
        nextShotHint=0;
        score?.cue('talk');
        writeLabel('favorAlert',combat.singleShot?'Single arrow · Full impact':'Fan · '+(1+2*combat.multishotLevel)+' arrows');
        favorUntil=combat.time+2;
        updateHud();
    }
    function shotHint() {
        const mode = combat.singleShot ? 'Single arrow' : 'Fan ×' + (1+2*combat.multishotLevel);
        if (fanSight?.bracketed || (lesson?.id==='fan'&&!combat.singleShot))
            return mode + ' · X for a single arrow';
        if (combat.time >= nextShotHint) {
            nextShotHint = combat.time + .22;
            lastShotHint = DungeonPilot.recommendShot(combat, position, -Math.sin(yaw), -Math.cos(yaw));
        }
        const target = lastShotHint === 'single' && !combat.singleShot ? 'X for precision'
            : lastShotHint === 'spread' && combat.singleShot ? 'X for spread' : 'X to switch';
        return mode + ' · ' + target;
    }
    // Keep both sides of a first, automatic equip visible while the
    // player can still decide whether to open the chest.
    const relicTrade = {
        ember: ['Half fire damage', '−25% coins from kills'],
        thorn: ['Sweep heals 12', '−20% arrow damage'],
        lens: ['Headshot stun +0.4 s', '−20% Chime damage']
    };
    function objective(prompt, chest) {
        if (prompt===ticketPrompt) return 'Choose a memory for the crossing';
        if (visiting) return visiting.line;
        if (!depth) {
            if(townStop)return phase==='map'?'The coral ring marks '+townStop.target.name+'. Select that stop again to clear the pin.':townStop.hint;
            const task = Requests.status(combat);
            if (VillageLedger.pending(combat.heritage) >= 0) return 'H · Choose a village project';
            if (combat.heritage.credit && !combat.heritage.pack) return 'H · Choose healing or a way back to the stairs';
            if((combat.heritage.works.length||returnFloor)&&!districtTask()){
                if(phase==='map')return 'Go straight to the Waygate or mark an optional stop first.';
                const trip=returnFloor&&floors.has(returnFloor)?'Resume floor '+returnFloor:
                    deepest>=5?'Checkpoint '+Math.floor(deepest/5)*5:'Enter floor 1';
                return 'Waygate · '+trip+' · '+(touchDevice?'Map':'M')+' for stops';
            }
            if (task?.ready) return task.label;
            if (combat.health < combat.maxHealth) return 'Rest for free at the Inn';
            if (!combat.bowLevel && combat.coins >= combat.cost('bow')) return 'Upgrade damage at the Workshop';
            if (districtTask()) return districtTask().hint;
            if (returnFloor && floors.has(returnFloor)) return 'Resume floor ' + returnFloor + ' at the Waygate';
            if (!combat.heritage.found && deepest===1) return touchDevice?'Walk to the Waygate · Tap Open Waygate':window.innerWidth<480?'F at the Waygate · Floor 1':'Press F at the Waygate · Choose floor 1';
            return deepest >= 5 ? 'Choose a checkpoint at the Waygate' : 'Enter the teal Waygate';
        }
        if (combat.fire?.length) {
            const lane=CombatCoach.laneHint(combat,position);
            if (lane) return lane;
        }
        if(combat.fire?.kind==='Refrain'){
            const call=CombatCoach.refrainHint(combat,position);
            if(call)return call;
        }
        if(combat.fire?.hint&&combat.inFire(position)){
            const f=combat.fire;
            const wait=Math.max(combat.actionWait||0,(f.kind==='Briars'?combat.sweepWait:combat.pulseWait)||0);
            let tip=f.hint;
            if(f.kind==='Briars')tip=wait?'Briars · Sweep in '+wait.toFixed(1)+'s':'V / RMB · Sweep briars';
            if(f.kind==='Soulfire')tip=combat.mirror?(f.attached?'Soulfire · No Chime':'Soulfire · Leave circle'):wait?(f.attached?'Soulfire':'Leave circle')+' · Chime '+wait.toFixed(1)+'s':
                f.attached?'Soulfire · R to clear':'Soulfire · R · Chime';
            return tip+' · '+Math.max(0,f.next-combat.time).toFixed(1)+'s';
        }
        if (!combat.mirror && combat.bronzeToll?.echoClock>0 && !combat.pulseWait && !combat.actionWait && Arts.canDispel(combat,position))
            return 'Bell echo · R to reflect';
        if(!combat.mirror&&!combat.pulseWait&&!combat.actionWait&&Arts.canDispel(combat,position))
            return (combat.fire&&combat.inFire(position)?combat.fire.kind:'Spell')+' · R · Chime';
        if(combat.fire?.kind==='Undertow'&&combat.inFire(position))
            return 'Undertow · Longbow or leave ring';
        if(combat.inFire(position))return combat.fire.kind+' · '+(combat.fire.length?'Dodge sideways':'Leave circle')+' ×'+combat.fire.pulses;
        const echo = combat.enemies.find(e => e.echoClock > 0);
        if (echo) return Math.hypot(position.x-echo.echoX,position.z-echo.echoZ) <= DungeonCombat.BELL_RADIUS
            ? (echo.aftershock?'Second peal · Leave circle':'Bell echo · Leave circle')
            : '';
        if (combat.enemies.some(e => e.markClock > 0)) return 'Cinder mark · Move or hit moth';
        if (combat.enemies.some(e => e.bellClock > 0)) return 'Bell strike · Leave circle';
        if (combat.enemies.some(e => e.chargePhase === 'windup')) return 'Charge · Dodge sideways';
        if(combat.encounterSite?.warning&&!combat.encounterSite.ended)return 'Pup fleeing · Stop it';
        if (combat.intro&&combat.enemies.some(e=>e.health>0&&e.signal))return 'Lookout calling · Interrupt';
        if (combat.enemies.some(e => e.ward && e.alert > 0 && combat.clearLine(position,e))) return combat.mirror?'Gold ward · Headshot or Sweep':'Gold ward · Headshot, Sweep or Chime';
        if(drillAttempt){
            if(drill.exercise.id==='den' && !combat.singleShot)return 'Green brackets mark side shots';
            return touchDevice?drill.exercise.tap:drill.exercise.keys;
        }
        if(guide)return guide.step;
        if (detourRun) return pilot?.stats.done ? '' : pilot?.stats.leg==='exit' ? 'Stairs open · Survive the crossing' : 'Treasure · ' + (pilot?.stats.pickups.length || 0) + '/2';
        if (homeRun && pilotMode) {
            const s=pilot?.stats;
            if (s?.done) return '';
            if (s?.leg==='ambush') return 'Defeat the chest guards';
            if (s?.jogging) return 'Jogging on a clear stretch';
            return s?.found ? 'Bring the pump home alive' : 'Recover it from treasure or the guardian';
        }
        if (chest && !combat.relics && relicTrade[chest.relic] && prompt.startsWith('F · Claim '))
            return relicTrade[chest.relic].join(' · ');
        const turn = floorGuide?.turn(position,yaw,Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)) || '';
        if (homeTrail && jogHome) return turn + (jogHome.active ? 'Jogging home' : 'Hold forward to jog');
        if (homeTrail) return turn + 'Follow teal trail';
        if (chestTrail) return turn + 'Follow rose trail';
        if(onLanding&&rackStatus()===''&&shotClock<0)
            return combat.mirror?(touchDevice?'Mirror equipped · Guard throw, then Fire':'Mirror equipped · R to guard'):
                (touchDevice?'Skills':'P · Skills')+' · Borrow mirror shield';
        // The favor badge can announce Kit's reward without sending the
        // player straight back to town before they find the invention.
        if (depth>5 && combat.time < favorUntil) {
            const task=Requests.status(combat);
            if(task?.ready && $('favorAlert').textContent===task.label)return 'M · Trail home';
        }
        if (districtTask()) return districtTask().hint;
        if (depth<=5 && VillageLedger.ready(combat.heritage,depth-1)) return 'H · Trail home';
        if (hasTreasureRoute()) return 'Open a chest or defeat the guardian · H for a trail';
        if (depth===1 && VillageLedger.found(combat.heritage,0)) {
            if (trailOn) return turn + (combat.sealed ? 'Follow gold to guardian' : 'Follow gold to far stairs');
            return firstExitTip(combat) + ' · H for a trail';
        }
        if (depth===1&&combat.intro&&combat.time<16)return 'Silence lookout · Dodge red lane';
        if(combat.gate&&!combat.gate.open&&!combat.sealed)return combat.gate.hint;
        if (combat.sealed) return 'Defeat the guardian or open 2 chests · ' + combat.seals + '/2';
        return 'Find the far stairs to floor ' + (depth + 1);
    }
    let aimDirection, aimEnd, healthRatio, xpRatio, exhibit, fanSight;
    function updateHud() {
        if (!combat) return;
        if (chestTrail && !combat.sealed && !hasTreasureRoute()) chestTrail = false;
        persistProgress();
        if (depth && combat.time > revelationUntil && $('revelation').textContent) {
            writeLabel('revelation', '');
            $('revelation').classList.remove('inscription');
        }
        guide=nearbyLesson();
        const chest = depth && !warehouse ? nearbyChest() : null;
        const service = nearbyService(), prompt = travelLabel(chest);
        if(onLanding && (!depth || homeTrail || !near(maze.start)))onLanding=false;
        const arriving = onLanding && prompt === 'F · Return to town';
        const pumpChoice = arriving && depth === 2 && !guide && !chestTrail &&
            VillageLedger.ready(combat.heritage, 0) && !VillageLedger.found(combat.heritage, 1);
        const room = depth && MazeWorld.roomAt(maze, position.x / CELL, position.z / CELL);
        writeLabel('location', warehouse ? (combat.passive?'Warehouse · Passive':'Warehouse · Live') : depth ? (depth % 5 ? 'Floor ' : 'Checkpoint ') + depth + (room ? ' · ' + room.name : '') : 'Bellwick');
        writeLabel('goal', drillAttempt?.goal||currentGoal(prompt));
        const warning=!combat.inFire(position)&&combat.enemies.find(e=>e.tell && combat.clearLine(position,e) &&
            (!e.tell.seal||DungeonPatterns.inside(e.tell,position)) &&
            Math.hypot(position.x-e.x,position.z-e.z)<(e.tell.counter?20:15))?.tell;
        // A named low attack can wind up for twice the length of a jump.
        // Leave the command to the sight cue. Duels have no coach.
        const jumpNow=warehouse&&warning?.low&&warning.remaining<=.48&&warning.remaining>=.095&&
            !position.y&&DungeonPatterns.inside(warning,position);
        const attack=warning?.low&&!jumpNow?warning.label.replace(/ · Jump(?: the ripple)?$/,' · Low strike'):warning?.label;
        writeLabel('step', warning ? attack+(warning.counter?' · Sidestep or headshot':warning.inner&&!warning.label.includes('Hold center')?' · Hold center':'') :
            warehouse?'B · All monsters   G · Duel   H · Reset':
            pumpChoice?'Pump secured · Build a mill or cistern in town':objective(prompt,chest)); showArts();
        setHidden($('favorAlert'), !depth || combat.time >= favorUntil);
        const cue=coach.update(depth && !warehouse && !pilotMode ? combat : null,position,yaw);
        // Keep the sight clear through a windup. Leave enough quiet time to
        // finish reading an inscription that was interrupted by the attack.
        if(cue){
            quietAfter=combat.time+.7;
            if($('revelation').textContent)revelationUntil=Math.max(revelationUntil,quietAfter+3.5);
        }
        setHidden($('revelation'),!!(depth && combat.time<quietAfter));
        setHidden($('step'),!!cue && !combat.fire?.length || !!guide?.seal && guide.step===prompt && !warning);
        const marker = $('damageDirection');
        setHidden(marker, !incoming || combat.time > incoming.until);
        if (!marker.hidden) {
            const bearing = Math.atan2(incoming.x - position.x, position.z - incoming.z) + yaw;
            marker.style.transform = 'translate(-50%, -50%) rotate(' + bearing + 'rad)';
        }
        if (playtest && phase === 'playing') {
            if (combat.archeryXP > 0) recordMoment('kill');
            if (combat.archeryLevel >= 2) recordMoment('level');
        }
        $('lookHint').classList.toggle('hidden', !dragLook || keyboardAim);
        if (phase==='playing') updateAim();
        const quietAction=guide?.seal || (prompt&&fisher&&prompt===fisher.prompt(position)) ||
            (depth && (cue || warning || drillAttempt || (arriving && depth > 1)));
        writeLabel('actionHint', quietAction?'':depth && combat.multishotLevel && !pilotMode && !touchDevice ? shotHint() : touchDevice ? 'Drag to look' : keyboardAim
            ? 'Q/E turn · I/K tilt · Shift fine aim' + (depth ? ' · J fire' : '')
            : arriving && depth===1 && window.innerWidth>=1060 ? 'WASD to move · Hold left click or J to shoot'
            : depth ? (firedBow ? '' : 'Hold left click or J to shoot') : 'WASD to move');
        $('openShop').classList.toggle('hidden', !service);
        writeLabel('openShop', service?.name || 'Service');
        if(landingOffer&&(!arriving||warning||cue||guide||combat.fire||
            combat.health!==landingOffer.health||combat.coins!==landingOffer.coins))landingOffer=null;
        writeLabel('travel', landingOffer?.label || prompt);
        const blockedDoor=prompt===doorOccupied || prompt===doorGuarded;
        if ($('travel').disabled!==blockedDoor) $('travel').disabled=blockedDoor;
        $('travel').classList.toggle('arrival',arriving);
        $('travel').classList.toggle('hidden', phase !== 'playing' || !prompt);
        writeLabel('health', combat.health + ' / ' + combat.maxHealth);
        writeLabel('coins', String(combat.coins));
        writeLabel('level', 'Mastery ' + combat.archeryLevel);
        writeLabel('xp', combat.levelXP + ' / ' + combat.nextLevelXP + ' XP');
        const hp = Math.max(0, combat.health / combat.maxHealth), xp = combat.levelXP / combat.nextLevelXP;
        if (hp !== healthRatio) { healthRatio = hp; $('hpFill').style.transform = 'scaleX(' + hp + ')'; }
        if (xp !== xpRatio) { xpRatio = xp; $('xpFill').style.transform = 'scaleX(' + xp + ')'; }
        if (combat.archeryXP > previousXP && phase === 'playing') {
            const bonus = combat.archeryBonus - previousBonus;
            writeLabel('xpGain', bonus ? 'Mastery ' + combat.archeryLevel + '  ·  +' + bonus + ' base damage' : '+' + (combat.archeryXP - previousXP) + ' Mastery XP');
            noticeUntil = performance.now() + (bonus ? 3600 : 1700);
        }
        previousXP = combat.archeryXP; previousBonus = combat.archeryBonus;
        if (performance.now() >= noticeUntil) writeLabel('xpGain', '');
    }
    // Line of sight, distance and the ray through the sight decide what
    // can be shown. Never hold on to the position of an enemy behind cover.
    let previousTarget, targetHP, targetMax, targetAction;
    function describeTarget(e){
        const plate=$('targetInfo');
        if(!e){
            if(plate.textContent)plate.textContent='';
            previousTarget=null;
            return;
        }
        const action=e.stagger>0?'Stunned':e.signal>combat.time?'Calling':e.alert?'Alert':e.search?'Searching':'Unaware';
        if(e===previousTarget && e.health===targetHP && e.maxHealth===targetMax && action===targetAction && plate.textContent)return;
        previousTarget=e;
        targetHP=e.health;
        targetMax=e.maxHealth;
        targetAction=action;
        const hp=Math.max(0,e.health);
        const rank=e.rank?' · Rank '+e.rank:'';
        plate.textContent=e.name+rank+' · '+hp+'/'+e.maxHealth+' · '+action;
        plate.style.setProperty('--health',String(Math.min(1,hp/Math.max(1,e.maxHealth))));
        plate.dataset.state=action;
    }
    function updateAim(){
        if (!combat.enemies.length) { fanSight?.hide(); exhibit=null; describeTarget(null); return; }
        aimDirection ??= new THREE.Vector3();
        aimEnd ??= new THREE.Vector3();
        const direction = camera.getWorldDirection(aimDirection), from = camera.position, to = aimEnd.copy(from).addScaledVector(direction, warehouse?35:watchingRanger()?20:16);
        let aimed = null, nearest = Infinity;
        for (const enemy of combat.enemies) {
            if (warehouse && (enemy.x-position.x)**2+(enemy.z-position.z)**2>144)continue;
            const hit = DungeonCombat.enemyHit(from, to, enemy, combat)?.t ?? null;
            if (hit !== null && hit < nearest && combat.clearLine(position, enemy)) { nearest = hit; aimed = enemy; }
        }
        if(warehouse)exhibit=aimed;
        if(aimed && combat.multishotLevel && !combat.singleShot && !pilotMode){
            fanSight??=FanSight.create(THREE,$('crosshair'));
            fanSight.update(combat,aimed,camera,from,direction,nearest*(warehouse?35:16));
        }else fanSight?.hide();
        describeTarget(aimed);
    }
    function revealMap(force = false) {
        const viewKey = `${position.x.toFixed(1)},${position.z.toFixed(1)},${yaw.toFixed(2)},${pitch.toFixed(2)},${camera.aspect.toFixed(2)},${jumpHeight.toFixed(1)}`;
        if (!force && (viewKey === exploredCell || performance.now() < nextRevealAt)) return;
        exploredCell = viewKey; nextRevealAt = performance.now() + 80;
        DungeonProgress.reveal(maze, position, (a,b) => maze.grid.contours
            ? MapFog.visible(maze.grid,a,b) : DungeonProgress.visible(maze,a,b),
            { yaw, pitch, fov: camera.fov, aspect: camera.aspect, height: camera.position.y, range: depth === 0 ? 60 : 28 });
        // Show the clue once on sight, without interrupting a discovery.
        if (pumpCovers && !seenCovers.has(maze) && combat.time>revelationUntil) {
            for (const cap of pumpCovers.children) {
                const x=cap.position.x-position.x,z=cap.position.z-position.z;
                if (x*x+z*z>169 || -x*Math.sin(yaw)-z*Math.cos(yaw)<.7*Math.hypot(x,z)) continue;
                if (!combat.clearLine(position,cap.position)) continue;
                seenCovers.add(maze);
                writeLabel('revelation',bridgeClue);
                revelationUntil=combat.time+4;
                break;
            }
        }
    }
    // A loan belongs to the current floor only. clearWorld returns the
    // buckler before storing the hero or restoring a previously visited floor.
    function rackStatus(){
        if(!window.FieldWarden||drill||pilotMode||warehouse||depth<4||depth>5)return;
        return FieldWarden.rack(combat,near(maze.start)&&jumpHeight===0);
    }
    function changeArt(){
        if(phase!=='arts'||rackStatus()!==''||shotClock>=0)return;
        if(combat.mirror)releaseMirror();
        else {
            const m=FieldWarden.equip(combat);
            m.face(position,yaw);
            m.touch=touchDevice;
            prepareMirror();
        }
        renderArts();
        $('switchArt').focus({preventScroll:true});
    }
    function openArts() {
        if(warehouse)return openBench();
        if (phase !== 'playing') return;
        phase = 'arts'; clearInput(); releaseMouse(); quietSound(); setCombatHud(false);
        for (const id of ['pause','spray','touchControls']) $(id).classList.add('hidden');
        $('arts').classList.remove('hidden');
        expandRanks(false);
        renderArts(); $('arts').scrollTop = 0;
        (!$('wardenRack').hidden&&!$('switchArt').disabled ? $('switchArt') :
            $('paths').querySelector('button:not(:disabled)') || $('closeArts')).focus({preventScroll:true});
    }
    function expandRanks(all) {
        $('paths').classList.toggle('allRanks', all);
        $('toggleRanks').setAttribute('aria-expanded', String(all));
        writeLabel('toggleRanks', all ? 'Show next ranks' : 'View all ranks');
    }
    function renderArts() {
        const status=rackStatus(),held=!!combat.mirror;
        setHidden($('wardenRack'),status==null);
        if(status!=null){
            writeLabel('rackTitle',held?'Mirror shield equipped':'Warden’s loan · Floor '+depth);
            writeLabel('rackHint',status||(shotClock>=0?'Finish your shot to switch.':
                held?'Active on this floor · Replaces Chime.':'Free for this floor · Replaces Chime.'));
            writeLabel('switchArt',held?'Use Chime':'Borrow mirror');
            $('switchArt').disabled=!!status||shotClock>=0;
        }
        writeLabel('artsTip',held?(touchDevice?'Face throw · Tap Guard, then Fire · Dodge circles.':'Face throw · Press R, then Fire · Dodge circles.'):
            'Chime dispels warnings · Sweep cuts briars.');
        const relic = DungeonCombat.RELICS[combat.relic];
        writeLabel('relicStatus', relic ? relic.name + ' · ' + relic.text + ' Switch or remove it for free at the Workshop.' : combat.relics ?
            'Relic slot empty · Equip at Workshop.' : 'Relics drop from chests.');
        setHidden($('relicStatus'), warehouse);
        setHidden($('markWorkshop'), depth > 0 || warehouse || pilotMode || !combat.relics);
        const budget = Arts.points(combat), available = Math.max(0,budget);
        writeLabel('points', budget < 0 ? 'Temporary build · '+Arts.spent(combat)+' learned · '+(-budget)+' over the usual budget' : available + ' available · ' + Arts.spent(combat) + ' learned · ' +
            (Arts.earned(combat) < 6 ? 'Next point at Mastery ' + (Arts.earned(combat)*2) : 'All six points earned'));
        $('paths').replaceChildren();
        const sweep = Arts.profile(combat,'sweep'), chime = Arts.profile(combat,'pulse');
        const controls = [
            (touchDevice ? 'Drag Fire' : 'Hold J or left click') + ' · ' + combat.damage + ' damage',
            (touchDevice ? 'Sweep' : 'RMB or V') + ' · ' + sweep.radius + ' m arc',
            held?'Chime stored':(touchDevice ? 'Chime' : 'R · Chime') + ' · ' + chime.radius + ' m stun'
        ];
        Arts.paths.forEach(([name,,...nodes],i) => {
            const branch = document.createElement('div'), title = document.createElement('h2'), desc = document.createElement('small');
            title.textContent = name;
            desc.textContent = controls[i];
            branch.setAttribute('role','group');
            branch.setAttribute('aria-label',name);
            branch.append(title,desc);
            const rank = Arts.rank(combat,i);
            nodes.forEach(([name,description],j) => {
                const button = document.createElement('button'), info = document.createElement('small');
                info.textContent = description;
                button.append((j < rank ? '✓ ' : j === rank && available ? '+ ' : (j+1) + ' · ') + name,info);
                button.disabled = j !== rank || !available;
                button.classList.toggle('learned',j<rank);
                button.classList.toggle('currentRank',j===Math.min(rank,nodes.length-1));
                button.setAttribute('aria-label',title.textContent+' · Rank '+(j+1)+' · '+(j<rank?'Learned · ':'')+name+' · '+description);
                button.onclick = () => {
                    if (phase !== 'arts' || !Arts.learn(combat,i)) return;
                    score?.cue('purchase'); recordMoment('skill'); persistProgress(); renderArts();
                    ($('paths').children[i].querySelector('button:not(:disabled)') || $('closeArts')).focus();
                };
                branch.append(button);
            });
            $('paths').append(branch);
        });
        $('respec').disabled = depth !== 0 || !combat.talents;
    }
    function useArt(kind) {
        if (phase !== 'playing' || !depth) return;
        const radius = Arts.perform(combat,kind,position,yaw);
        if (!radius) return;
        shotClock = -1; poseBow(0,false);
        const guarding=kind==='pulse'&&combat.mirror;
        if(guarding)updateMirror();
        else if (!reducedMotion) {
            artEffects.cast(kind,position,radius);
            if (kind==='sweep') poseBow(0,false);
        }
        score?.cue(guarding?'raiseMirror':kind); recordMoment(kind); syncCombat(); updateHud();
    }
    const artLabels = [['sweep',touchDevice?'Sweep':'RMB / V · Sweep'],['pulse',touchDevice?'Chime':'R · Chime']];
    // The striped segment previews exactly what one flask will restore.
    // Keep the slot in place at full health or on the arrival stairs. A
    // second tap must never accidentally trigger another art.
    let lastProvision, lastProvisionHP, lastProvisionMax, lastAtStairs, lastProvisionFloor;
    function provisionHud() {
        const pack=depth && !pilotMode && !warehouse && combat.health>0 ? combat.heritage.pack : '';
        const stairs=pack==='thread'&&near(maze.start);
        const hp=combat.health,max=combat.maxHealth;
        if(lastProvision===pack&&lastProvisionHP===hp&&lastProvisionMax===max&&lastAtStairs===stairs&&lastProvisionFloor===depth)return;
        lastProvision=pack;lastProvisionHP=hp;lastProvisionMax=max;lastAtStairs=stairs;lastProvisionFloor=depth;
        const button=$('useProvision'),reserve=$('hpReserve');
        const heal=pack==='flask'?Math.min(25,max-hp):0;
        setHidden(button,!pack);
        setHidden(reserve,!heal);
        if(!pack)return;
        button.dataset.item=pack;
        if(heal)reserve.style.transform='scaleX('+((hp+heal)/max)+')';
        score?.prepareProvisions();
        const key=touchDevice?'':'C · ';
        const label=pack==='flask'?(heal?'Heal +'+heal:'Flask'):stairs?'At stairs':'To stairs';
        const hint=pack==='flask'?(heal?'Restore '+heal+' HP':'Health full · Flask kept'):
            stairs?'Already at the stairs · Thread kept':'Recall to the arrival stairs on floor '+depth;
        writeLabel('useProvision',key+label);
        button.title=key+VillageLedger.items[pack].name+' · '+hint;
        button.setAttribute('aria-label',button.title);
        button.classList.toggle('readySupply',!!heal||pack==='thread'&&!stairs);
        button.classList.toggle('urgentSupply',hp<=max*.35&&!stairs);
    }
    // Keep the remaining seconds for precision. The narrow charge bar
    // follows the same tenths so a stationary HUD needs no extra paints.
    const lastCharge={sweep:0,pulse:0};
    function recharge(id,wait,mirror){
        const tenths=wait>0?Math.ceil(wait*10):0;
        if(lastCharge[id]!==tenths){
            lastCharge[id]=tenths;
            const button=$(id);
            if(tenths){
                const span=mirror?mirror.cooldown:Arts.profile(combat,id).cooldown;
                button.style.setProperty('--charge',String(Math.max(0,1-tenths/(span*10))));
            }else button.style.removeProperty('--charge');
        }
        return tenths?' '+(tenths/10).toFixed(1):'';
    }
    function showArts() {
        const count = warehouse?0:Math.max(0,Arts.points(combat));
        writeLabel('openArts', (warehouse?'Loadout':'Skills') + (touchDevice?'':' · P') + (count ? ' +' + count : ''));
        if(touchDevice){
            setHidden($('fire'),!depth);
            setHidden($('switchShot'),!depth||!combat.multishotLevel||!!pilotMode);
            if(combat.multishotLevel)writeLabel('switchShot',combat.singleShot?'Use fan':'Use single');
        }
        $('openArts').classList.toggle('available',count>0);
        setHidden($('artsBar'), !depth);
        provisionHud();
        if (!warehouse && !pilotMode) {
            const pending = VillageLedger.pending(combat.heritage) >= 0;
            $('openVillage').classList.toggle('found',pending);
            writeLabel('openVillage',(!depth && pending ? 'Build' : 'Finds') + (touchDevice?'':' · H'));
        }
        if (!depth) return;
        for (const [id,name] of artLabels) {
            const mirror=id==='pulse'&&combat.mirror;
            const label=mirror?(touchDevice?'Guard':'R · Guard'):name;
            const wait = combat[id+'Wait'];
            const ready = !(wait > 0 || combat.actionWait > 0);
            const counter=id==='pulse'?!mirror&&Arts.canDispel(combat,position):combat.fire?.kind==='Briars'&&combat.inFire(position);
            const inRange = ready && (mirror?combat.enemies.some(e=>e.health>0&&mirror.timing(combat,e)&&
                    DungeonPatterns.inside(e.tell,position)&&combat.clearLine(position,e)):
                counter||combat.enemies.some(e => Arts.reaches(combat,id,position,yaw,e)));
            const button=$(id);
            if(button.classList.contains('inRange')!==inRange)button.classList.toggle('inRange',inRange);
            if(id==='pulse'&&button.classList.contains('guard')!==!!mirror)button.classList.toggle('guard',!!mirror);
            const time=recharge(id,wait,mirror);
            const riposte=id==='sweep'&&combat.riposte>0&&Arts.rank(combat,1)>=2;
            const value=label+(time||(riposte?' ×2':''));
            const accessible=value+(time?' seconds':inRange?(mirror?' · Facing the throw':' · Target in range'):'');
            if(button.getAttribute('aria-label')!==accessible)button.setAttribute('aria-label',accessible);
            writeLabel(id,value);
            if(button.disabled===ready)button.disabled=!ready;
        }
    }
    const inscriptions = {
        arrival: 'On the stair rail, a hand has carved two little bells. Rowan always left a trail.',
        hall: '“No one leaves without a partner.” The watch still keeps that promise. The second guard moves when the first one calls.',
        barracks: 'The shift ledger lies open. Two names share every line. The hunters here still answer each other’s calls.',
        chapel: 'Soot fills the bell ropes. Cinder Moths gather where the last wick burned. Move off their violet marks.',
        mine: 'Two sets of tracks split at the pit head, then meet behind you. Watch both flanks.',
        foundry: 'A brass sentinel stands watch over the last pour. When it lowers its horns, step aside.',
        gallery: 'The ore carts stand empty. The sentinels guard the route as if the silver still ran.',
        cistern: 'The keepers saved the last clear water for the miners. Drink once here to restore health.',
        descent: 'The guardian sounds the evacuation bell for a shift that never ended. Leave its circle before the toll.'
    };
    let nearbyMap = false;
    // Keep the user's choice while the floor is cached. Before they choose,
    // zoom into an early arrival instead of showing mostly unexplored space.
    const mapViews = new WeakMap();
    function setMapView(close) {
        nearbyMap = !!(close && depth && !warehouse);
        setHidden($('mapScale'),!depth||warehouse);
        $('localMap').setAttribute('aria-pressed',String(nearbyMap));
        $('fullMap').setAttribute('aria-pressed',String(!nearbyMap));
        drawMap($('exploredMap'));
    }
    function journalTask() {
        if(guide)return guide.step;
        if (!depth) return objective();
        if (hasTreasureRoute()) return 'Open a chest or defeat the guardian. Select Seek treasure to trace a route.';
        if (districtTask()) return districtTask().hint;
        if (depth<=5 && VillageLedger.ready(combat.heritage, depth-1)) return 'Follow Trail home to the arrival stairs. Choose a project in Bellwick.';
        if (depth===1 && VillageLedger.found(combat.heritage,0)) return firstExitTip(combat) +
            (combat.sealed ? '. Use Seek treasure for a chest or Trail to descent for the guardian.' : '. Follow Trail to descent.');
        if (combat.gate && !combat.gate.open) return combat.gate.hint + '.';
        if (combat.sealed) return 'Open two chests or defeat the guardian to unseal the far stairs.';
        return 'Take the far stairs to descend, or follow Trail home to the village.';
    }
    function openMap() {
        if (phase !== 'playing' && phase !== 'village') return;
        $('villagePanel').classList.add('hidden');
        revealMap(true); phase = 'map'; clearInput(); releaseMouse(); quietSound(); setCombatHud(false);
        $('pause').classList.add('hidden'); $('spray').classList.add('hidden'); $('touchControls').classList.add('hidden');
        score?.cue('journal');
        if (warehouse) {
            previewHall??=training.mountPlan(maze,visitStation,showRoster,openBench);
            previewHall();
            $('mapPanel').classList.remove('hidden');
            return showChart();
        }
        writeLabel('mapLegend', depth ? 'Teal stairs · Amber treasure · Gold heading' : 'Teal gate · Ivory villagers · Gold heading' + (projects3D ? ' · Numbers match H projects' : ''));
        $('mapPanel').querySelector('.townStops')?.remove();
        const stops=villageActions.departure();
        if(stops)$('mapLegend').after(stops);
        $('mapPanel').classList.remove('hidden'); $('mapTitle').textContent = depth === 0 ? 'Bellwick' : `Floor ${depth} · ${MazeWorld.theme(depth).name}${maze.layout?" · "+maze.layout:""}`;
        showProjects();
        updateTrailControls();
        const goal=currentGoal(), milestone=milestoneGoal();
        writeLabel('journalGoal',goal);
        writeLabel('journalHint',journalTask());
        const firstVisit = !depth && deepest===1 && !floors.has(1) && !combat.heritage.found && !combat.archeryXP;
        writeLabel('journalStory',journalVillage(firstVisit?Campaign.intro:Campaign.journal(depth || deepest)));
        const next=Campaign.status(deepest).target && milestone!==goal;
        setHidden($('journalNext'), !next);
        writeLabel('journalNext',next?'Next milestone · '+milestone:'');
        const room = depth && MazeWorld.roomAt(maze,position.x/CELL,position.z/CELL);
        const plate = [lift?.journal(),maze.readRoofs&&carving?.text].filter(Boolean).join('  •  ');
        $('roomNote').hidden = !room && !plate;
        const clue = room?.kind === 'arrival' && [
            null, carving && !maze.readRoofs ? 'Two bells on the stair rail. Touch the carving by the brass pipe on the left to trace the water.' : null,
            'Six empty lantern hooks. A wet handprint points toward the old cistern.',
            'A yellow scarf tied to the arch. Rowan taught you to follow the longer tail.',
            'Six brass tags sway above the arch. A voice below counts them twice.',
            'All six tags glow. The miners made it home with Rowan.'
        ][depth];
        writeLabel('roomNote',[room && room.name + ' · ' + (clue || inscriptions[room.kind]), plate,landingOffer?.note].filter(Boolean).join('  •  '));
        const request = Requests.status(combat);
        showFavor('favorJournal', request, request && (request.label + (request.ready ? '' : ' · ' + request.coins + ' coins. ' + request.hint)));
        showChart();
    }
    function showChart() {
        setMapView(mapViews.get(maze) ?? (window.innerWidth<=680 || (maze.visited?.size??0)<180));
        $('mapPanel').scrollTop = 0; $('journalPages').scrollTop = 0;
        $(warehouse&&!touchDevice?'padVisit':'closeMap').focus({ preventScroll: true });
    }
    let townCompass = null;
    function drawMap(canvas, mini = false) {
        if (mini && depth && !warehouse && !pilotMode) {
            if (trailOn) {
                if (!floorGuide) floorGuide = Trail.createGuide(THREE,world,breeze,reducedMotion);
                else floorGuide.attach(world);
                floorGuide.update(Trail.route(maze,position,homeTrail,chestTrail ? combat.chests : null));
            } else floorGuide?.update(null);
        }
        // Active errands update resident markers at the village's map cadence.
        // Resting NPC gestures never invalidate the compass.
        if (mini && !depth) {
            const last = townCompass;
            if (last?.maze === maze && last.x === position.x && last.z === position.z &&
                last.yaw === yaw && last.aspect === camera.aspect && last.revision === village?.mapRevision) return;
            townCompass = {maze,x:position.x,z:position.z,yaw,aspect:camera.aspect,revision:village?.mapRevision};
        } else if (mini) townCompass = null;
        const unit = mini ? (maze.concept ? 22 : 32) : depth ? (maze.concept ? 21 : 28) : 56, extent = maze.size * unit;
        // Moving the viewport never reveals cells. Doors, trail points,
        // inscriptions and actors use the same coordinates at both scales.
        const close = !mini && nearbyMap && depth && !warehouse;
        const size = mini ? 352 : close ? Math.min(extent,19*unit) : extent;
        if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
        const output = canvas.getContext('2d');
        if (!output) return;
        let ctx = output;
        const ink = '#0c142a', sea = '#8ef2d8', gold = '#ffda68';
        const seen = (x, z) => maze.visited?.has(x + ',' + z);
        const at = n => (n + 0.5) * unit;
        const px = at(position.x / CELL), pz = at(position.z / CELL);

        function disc(x, y, r, color) {
            ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
            ctx.fillStyle = color; ctx.fill();
        }
        function line(points, color, width, fill = null) {
            ctx.beginPath(); ctx.moveTo(points[0], points[1]);
            for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
            if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
            ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.stroke();
        }
        function label(text, x, y, fontSize, color) {
            ctx.font = 'bold ' + fontSize + 'px Georgia, serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.strokeStyle = ink; ctx.lineWidth = fontSize * 0.25; ctx.lineJoin = 'round';
            ctx.strokeText?.(text, x, y);
            ctx.fillStyle = color; ctx.fillText(text, x, y);
        }
        function townPlan() {
            const u = unit;
            // Bellwick is fully revealed. Draw its silhouette against a belt of firs.
            const border = maze.outline.map(n => n * u);
            line(border, '#51766e', u * 0.14, '#25464a');
            const rng = MazeWorld.random('cartography');
            for (let i = 0; i < 130; i++) {
                const a = rng() * maze.size, b = rng() * 3.5;
                const x = u * [a,b,a,maze.size - b][i % 4], y = u * [b,a,maze.size - b,a][i % 4];
                if (townWorld.exterior[Math.floor(y/u)]?.[Math.floor(x/u)] === 0) continue;
                const r = u * (0.13 + rng() * 0.23);
                line([x, y - 1.8*r, x + r, y + r, x - r, y + r], ink, 1.8, i % 2 ? '#305d58' : '#417c6d');
                line([x,y - r,x,y + r], '#193947', 2);
            }
            const path = meadowLoop.flatMap(([x,z])=>[at(x/CELL),at(z/CELL)]);
            line(path, '#a69768', u*.42);
            const lane = [];
            for (let n = 0; n <= 40; n++) {
                const d = n * 0.7;
                lane.push(at(7 + laneOffset(d) / CELL), at(2 + d / CELL));
            }
            ctx.lineCap = 'round';
            for (const path of [lane, [3,4, 5,4, 7.2,4, 9,4, 11,5.5, 10.5,1.5].map(at),
                [3,11, 6,11, 7,10.5, 10.5,11, 11,5.5].map(at), [4.7,4, 5.8,6.4, 7,6.7].map(at)]) {
                line(path, '#1b323e', u * 0.79);
                line(path, '#779087', u * 0.6);
                line(path, '#a2ab92', u * 0.41);
            }
            for (const [r, color] of [[0.55, ink], [0.47, '#c9b68a'], [0.36, '#3b93a3'], [0.13, sea]]) {
                disc(at(5.8), at(6.4), u * r, color);
            }
            const roofs = [...maze.buildings, {x:8,z:17.97,width:3.75,length:2.5}, { x: 1.5, z: 8.5, width: 2, length: 2 }];
            if (deepest >= 5) roofs.push({ x: 5.19, z: 3.12, width: 0.74, length: 0.52 });
            if (deepest >= 10) roofs.push({ x: 8.63, z: 5.31, width: 1.28, length: 0.78 });
            if (deepest >= 15) roofs.push({ x: 9, z: 7.78, width: 1.16, length: 1.66 });
            for (const b of roofs) {
                const x = at(b.x), z = at(b.z), w = u * b.width / 2, h = u * b.length / 2;
                const warm = b.id === 'inn' || b.id === 'workshop';
                ctx.fillStyle = '#11192fa8'; ctx.fillRect(x-w+4, z-h+7, w*2, h*2);
                line([x-w,z-h, x+w,z-h, x+w,z+h, x-w,z+h], ink, 4, warm ? '#aa5147' : '#397879');
                line([x-w,z-h, x+w,z-h, x+w*0.52,z, x-w*0.52,z], ink, 2, warm ? '#e28f5c' : '#69b6a4');
                line([x-w,z+h, x-w*0.52,z, x+w*0.52,z, x+w,z+h], ink, 2);
                line([x-w*0.52,z, x+w*0.52,z], '#f1c385', 3);
            }
            if (deepest >= 2) for (const x of [20.4,24.4]) for (const z of [13.8,18.4,24.8]) {
                disc(at(x/CELL), at(z/CELL), u * 0.11, gold);
            }
            for (const [radius, color] of [[0.86, ink], [0.72, sea], [0.58, '#12626e'], [0.31, '#0c293b']]) {
                disc(at(7), at(2), u * radius, color);
            }
            if (!mini) {
                label('Foxglove Meadow', at(15.8), at(7.5), 24, '#ffe6a5');
                label('Warehouse',at(8),at(18),22,sea);
                label('Hare Hollow', at(7.8), at(15.5), 24, '#ffe6a5');
                for (const site of projects3D?.landmarks || []) {
                    disc(at(site.x/CELL),at(site.z/CELL),u*.22,ink);
                    label(String(site.index+1),at(site.x/CELL),at(site.z/CELL),20,gold);
                }
                for (const site of services.filter(s => s.id !== 'outfitter')) {
                    label(site.name, at(site.x), at(site.z - (site.id === 'waygate' ? 1.05 : 0)), 31, '#fff1c9');
                }
            }
        }
        // The wall contours are immutable. The compass and full map use
        // different units, so share one path per scale until the floor changes.
        function dungeonPath(){
            const bank=drawMap.paths;
            if(bank?.maze===maze && bank[unit])return bank[unit];
            const path=typeof Path2D==='function'?new Path2D():ctx;
            if(path===ctx)ctx.beginPath();
            for(const loop of maze.grid.contours){
                path.moveTo(at(loop[0][0]),at(loop[0][1]));
                for(let i=1;i<loop.length;i++)path.lineTo(at(loop[i][0]),at(loop[i][1]));
                path.closePath();
            }
            if(path===ctx)return null;
            if(bank?.maze!==maze)drawMap.paths={maze};
            return drawMap.paths[unit]=path;
        }
        let explored;
        function undercroft(cells) {
            if(maze.grid.contours){
                // Wall contours and the edge of charted territory are two
                // independent boundaries. Reveal the same shape at each scale.
                ctx.save();
                explored=MapFog.mask(maze,cells,unit,local?cx:null,local?cz:null);
                if(explored)ctx.clip(explored);
                else {
                    ctx.beginPath();
                    for(const [x,z] of cells){
                        const r=unit*.72;
                        ctx.moveTo(at(x)+r,at(z));
                        ctx.arc(at(x),at(z),r,0,Math.PI*2);
                    }
                    ctx.clip();
                }
                const path=dungeonPath();
                ctx.fillStyle='#447d81';
                if(path)ctx.fill(path,'evenodd');else ctx.fill('evenodd');
                ctx.strokeStyle='#89c3ba';ctx.lineWidth=2;
                if(path)ctx.stroke(path);else ctx.stroke();
                ctx.restore();
                return;
            }
            // One continuous floor with a pale edge, including around pillars.
            for (const [inset, fill] of [[-2, '#89c3ba'], [0, '#447d81']]) {
                ctx.beginPath();
                for (const [x, z] of cells) {
                    if (!maze.grid[z][x]) ctx.rect(x*unit + inset, z*unit + inset, unit - 2*inset, unit - 2*inset);
                }
                ctx.fillStyle = fill; ctx.fill();
            }
            for (const [x,z] of cells) if (maze.grid[z][x]) {
                ctx.fillStyle = '#24314c'; ctx.fillRect(x*unit + 2, z*unit + 2, unit - 4, unit - 4);
            }
            if(warehouse) Warehouse.plan(ctx,maze,unit,mini);
        }
        // Blitting an entire newly revealed floor can stall Firefox. Draw only
        // explored cells touching the compass, including the .72-cell fringe.
        // The village and warehouse keep their reusable illustrated backdrop.
        const local = mini && depth && !warehouse;
        const cx = Math.floor(px/unit), cz = Math.floor(pz/unit);
        function nearbyCells() {
            const cells = [], radius = Math.ceil(size/(2*unit)) + 1;
            for (let z=cz-radius; z<=cz+radius; z++) for (let x=cx-radius; x<=cx+radius; x++) {
                if (seen(x,z)) cells.push([x,z]);
            }
            return cells;
        }
        const cached = drawMap.terrain;
        const reuse = mini && cached?.maze === maze && cached.cells.length === maze.visited?.size;
        const cells = local ? nearbyCells() : reuse ? cached.cells : Array.from(maze.visited || [], key => key.split(',').map(Number));
        ctx.fillStyle = ink; ctx.fillRect(0, 0, size, size);
        ctx.save();
        if (mini) ctx.translate(size / 2 - px, size / 2 - pz);
        else if(close){
            const offset = p=>Math.max(size-extent,Math.min(0,size/2-p));
            ctx.translate(offset(px),offset(pz));
        }
        if (mini && !local && ctx.drawImage) {
            if (!reuse) {
                const image = cached?.image || document.createElement('canvas');
                if (image.width !== extent || image.height !== extent) image.width = image.height = extent;
                ctx = image.getContext('2d');
                ctx.clearRect(0, 0, extent, extent);
                if (depth) undercroft(cells); else townPlan();
                drawMap.terrain = { maze, cells, image };
                ctx = output;
            }
            ctx.drawImage(drawMap.terrain.image, 0, 0);
        } else if (depth) undercroft(cells); else townPlan();

        const heading = -Math.PI / 2 - yaw;
        const halfFov = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
        ctx.save();
        if (depth) {
            ctx.beginPath();
            if(maze.grid.contours){
                const path=dungeonPath();
                if(path)ctx.clip(path,'evenodd');else ctx.clip('evenodd');
                ctx.beginPath();
            }
            if(explored)ctx.clip(explored);
            else {
                // Only tiles touching the 3.1-cell cone can affect clipping.
                for (let z=cz-4;z<=cz+4;z++) for (let x=cx-4;x<=cx+4;x++) {
                    if(maze.grid[z]?.[x] !== 0 || !seen(x,z))continue;
                    if(maze.grid.contours){
                        ctx.moveTo(at(x)+unit*.72,at(z));
                        ctx.arc(at(x),at(z),unit*.72,0,Math.PI*2);
                    }else ctx.rect(x * unit,z * unit,unit,unit);
                }
                ctx.clip();
            }
        }
        ctx.beginPath(); ctx.moveTo(px, pz);
        ctx.arc(px, pz, unit * (warehouse&&!mini?1.7:3.1), heading - halfFov, heading + halfFov); ctx.closePath();
        ctx.fillStyle = '#ffe88752'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffe89cad'; ctx.stroke();
        ctx.restore();
        if (depth) {
            for (const door of maze.doors) {
                if (!seen(door.x,door.z)) continue;
                ctx.save(); ctx.translate(at(door.x), at(door.z));
                if (door.axis === 'z') ctx.rotate(Math.PI / 2);
                const r = unit * 0.48;
                if (door.open) {
                    for (const edge of [-r, r]) line([0,edge, 0,edge*0.57], sea, 6);
                } else {
                    line([0,-r,0,r], ink, 11);
                    line([0,-r,0,r], '#ee9551', 6);
                }
                ctx.restore();
            }
            const drum=maze.drum;
            if(drum&&seen(Math.round(drum.x),Math.round(drum.z))){
                const x=at(drum.x),y=at(drum.z),wet=PressureDrum.plan(combat.heritage)!=='dry';
                const rim=wet?sea:'#ffd186';
                disc(x,y,14,rim);
                disc(x,y,11,ink);
                line([x,y,x+(wet?6:-6),y+(wet?-7:5)],rim,4);
                disc(x,y,3,rim);
            }
            if (trailOn) Trail.draw(ctx, maze, position, unit, homeTrail, chestTrail ? combat.chests : null, mini ? size : 0);
            for (const chest of combat.chests) {
                if (chest.state === 'open' || !seen(chest.room.cx, chest.room.cz)) continue;
                const x = at(chest.room.cx), z = at(chest.room.cz);
                line([x-16,z+11, x-16,z-6, x-10,z-12, x+10,z-12, x+16,z-6, x+16,z+11], ink, 4, '#ffb449');
                line([x-16,z-2,x+16,z-2], ink, 3);
                disc(x,z,4, chest.guarded ? '#863279' : ink);
            }
            for (const point of (warehouse?[maze.exit]:[maze.start,maze.exit])) {
                if (!seen(...point)) continue;
                const x = at(point[0]), y = at(point[1]), dir = point === maze.start ? 1 : -1;
                disc(x, y, 21, ink);
                line([x-13,y+dir*9, x-5,y+dir*9, x-5,y, x+4,y, x+4,y-dir*9, x+13,y-dir*9], sea, 5);
            }
            if (!mini) for (const room of maze.rooms) {
                if (!seen(room.cx, room.cz)) continue;
                const y = at(room.cz) - (Math.abs(pz - at(room.cz) + 46) < 28 ? -46 : 46);
                label(room.name, at(room.cx), y, 24, '#ecfff3');
            }
        } else for (const person of village?.people || []) {
            const x = at(person.x / CELL), z = at(person.z / CELL);
            disc(x, z, 10, ink); disc(x, z, 6, '#ffddaf');
        }
        const coral='#ffa480', stop=townStop?.target;
        if(stop&&!depth){
            const x=at(stop.x/CELL),z=at(stop.z/CELL);
            ctx.beginPath();ctx.arc(x,z,mini?32:21,0,Math.PI*2);
            ctx.strokeStyle=ink;ctx.lineWidth=13;ctx.stroke();
            ctx.strokeStyle=coral;ctx.lineWidth=7;ctx.stroke();
        }
        ctx.translate(px, pz); ctx.rotate(-yaw);
        const r = mini ? 23 : warehouse ? 16 : 24;
        line([0,-r, r*0.71,r*0.81, 0,r*0.49, -r*0.71,r*0.81], ink, 5, gold);
        ctx.restore();
        if (!mini) label('N', size-(warehouse?15:46),warehouse?15:41,warehouse?22:30,'#fff0bf');
        // The village is known. A temporary pin borrows the gate pointer.
        if (mini && !depth) {
            const dx = at(stop?stop.x/CELL:maze.exit[0])-px, dz = at(stop?stop.z/CELL:maze.exit[1])-pz;
            const color=stop?coral:sea;
            if (Math.hypot(dx, dz) > size / 2-(stop?20:0)) {
                ctx.save(); ctx.translate(size / 2, size / 2);
                ctx.rotate(Math.atan2(dx, -dz)); ctx.translate(0, -size / 2 + 54);
                line([0,-19, 20,8, 0,1, -20,8], ink, 5, color);
                disc(0, 18, 14, ink); disc(0, 18, 10, color); disc(0, 18, 6, stop?'#70333a':'#12626e');
                ctx.restore();
            }
        }
    }
    function resetProgress() {
        if(warehouse || playtest || conflictingSave())return;
        if (!window.confirm('Reset saved Mastery XP, coins, checkpoints, upgrades and all village projects?')) return;
        clearFall();
        coach.depart();
        birdStory.rescued=false;
        combat.heritage = DungeonProgress.heritage({},1);
        combat.relics = 0; combat.relic = 'none';
        combat.bowStyle = 'balanced'; combat.bowUnlocks = ['balanced']; combat.multishotLevel = 0; combat.vitalityLevel = 0; combat.highestDepth = 1;
        combat.talents = 0; combat.requests = 0; combat.archeryXP = 0; combat.coins = 0; combat.bowLevel = 0; combat.speedLevel = 0; combat.health = 100;
        floors.clear(); returnFloor = 0; depth = 0; deepest = 1; savedSignature = ''; failedSignature = null; createMaze(SIZE, randomSeed()); persistProgress();
        $('menuTitle').textContent = 'Progress reset'; $('menuCopy').textContent = Campaign.intro; $('menuCopy').classList.remove('hidden');
    }
    function openShop(service = 'bowyer') {
        if (depth !== 0 || phase !== 'playing') return;
        if(townStop?.id===service)unpinStop();
        shopService = services.some(s => s.id === service) ? service : 'bowyer';
        phase = 'shop'; clearInput(); releaseMouse(); quietSound(); setCombatHud(false);
        $('pause').classList.add('hidden'); $('spray').classList.add('hidden'); $('touchControls').classList.add('hidden');
        $('shop').classList.remove('hidden'); renderShop();
        ($('checkpointChoices').firstElementChild || $('closeShop')).focus({ preventScroll: true });
        $('shop').scrollTop = 0;
    }
    let workshopOrder;
    function buyOrder(hero,order,receipt){
        if(phase!=='shop'||shopService!=='bowyer'||hero!==combat||!WorkshopOrder.commit(combat,order))return false;
        score?.cue('purchase');
        renderShop(receipt);updateHud();
        return true;
    }
    function renderShop(receipt='') {
        if(shopService==='bowyer')workshopOrder??=WorkshopOrder.create(document,buyOrder);
        workshopOrder?.show(shopService==='bowyer'?combat:null,receipt);
        if (playtest && shopService === 'bowyer' && (combat.bowLevel || combat.speedLevel || combat.vitalityLevel || combat.multishotLevel || combat.bowUnlocks.length > 1)) recordMoment('upgrade');
        $('shop').dataset.service = shopService;
        writeLabel('shopEmblem', ({waygate:'Passage to the depths', bowyer:'Bram’s workshop', inn:'Tansy’s hearth', outfitter:'Training'})[shopService]);
        $('shopTitle').textContent = services.find(s => s.id === shopService).name;
        for (const id of ['bow-balanced', 'bow-quick', 'bow-heavy', 'bow-piercing', 'buyBow', 'buyMultishot']) $(id).classList.toggle('hidden', shopService !== 'bowyer');
        for (const id of ['buySpeed', 'buyVitality']) $(id).classList.toggle('hidden', !['outfitter', 'bowyer'].includes(shopService));
        $('buyHeal').classList.toggle('hidden', shopService !== 'inn');
        $('checkpointChoices').classList.toggle('hidden', shopService !== 'waygate');
        const first = shopService==='waygate' && returnFloor===1 && floors.get(1)?.combat;
        const passage = first ? 'This expedition keeps floor 1 as you left it. ' +
            (VillageLedger.found(combat.heritage,0) ? firstExitTip(first) + '.' : 'Open a chest or defeat the guardian to find the pump.')
            : 'Open a chest or defeat the guardian on floors 1–5 to find an invention. H traces treasure or a path home. To descend, defeat the guardian or claim two chests. Every fifth floor unlocks a checkpoint.';
        const fitting = shopService === 'bowyer' && coach.fitting(combat);
        writeLabel('serviceInfo',{ bowyer: fitting?.text || 'Switch owned bows for free. Green brackets mark extra Multishot targets. '+(touchDevice?'Tap Use single for full power.':'Press X for a full-power single arrow.'), outfitter: 'Train vitality for more health, or improve movement.', inn: 'Rest here to restore your health for free.', waygate: passage }[shopService]);
        if (fitting?.control) {
            // Only point to the normal item. A purchase or swap always takes a separate action.
            const show = document.createElement('button');
            show.type = 'button';
            show.textContent = fitting.show;
            show.setAttribute('aria-controls',fitting.control);
            show.onclick = () => {
                const item = $(fitting.control);
                if (!show.isConnected || phase !== 'shop' || shopService !== 'bowyer' || item.disabled) return;
                if (item.closest('details')) $('relicRack').open = true;
                item.focus({preventScroll:true});
                item.scrollIntoView?.({block:'nearest'});
            };
            $('serviceInfo').append(show);
        }
        $('checkpointChoices').replaceChildren();
        // A voluntary retreat preserves this expedition. Saves only grant
        // permanent travel at the regular five-floor checkpoints.
        if (shopService === 'waygate' && returnFloor > 1 && returnFloor%5 && floors.has(returnFloor)) {
            const resume = document.createElement('button');
            resume.textContent = 'Resume floor ' + returnFloor + ' · This expedition';
            resume.addEventListener('click', () => fastTravel(returnFloor));
            $('checkpointChoices').appendChild(resume);
        }
        const last = Math.floor(deepest / 5);
        if (shopService === 'waygate') for (let level = 0; level <= last; level++) {
            if (level === 1 && last > 10) level = last - 4;
            const destination = level === 0 ? 1 : level * 5, button = document.createElement('button');
            button.textContent = destination!==1 ? `Travel to checkpoint ${destination}`
                : first ? 'Resume floor 1 · ' + (first.sealed ? first.seals+'/2 chests' : 'Stairs open') : 'Enter floor 1';
            button.addEventListener('click', () => fastTravel(destination)); $('checkpointChoices').appendChild(button);
        }
        if (shopService === 'waygate' && last > 10) {
            const form = document.createElement('form'), input = document.createElement('input');
            const label = document.createElement('label'), go = document.createElement('button');
            input.type = 'number'; input.min = input.step = '5'; input.max = String(last * 5);
            input.required = true; input.placeholder = '5';
            label.append('Any checkpoint · multiples of 5 ', input);
            go.textContent = 'Travel';
            form.append(label, go);
            form.addEventListener('submit', event => { event.preventDefault(); fastTravel(input.valueAsNumber); });
            $('checkpointChoices').append(form);
        }
        function offer(button, title, detail, price) {
            const label = document.createElement('span'), meta = document.createElement('small'), cost = document.createElement('b');
            meta.textContent = detail;
            label.append(title, meta);
            cost.textContent = price;
            button.replaceChildren(label, cost);
        }
        for (const [style, description] of Object.entries({ balanced: 'Balanced · standard damage and recovery', quick: 'Quickdraw · 20% less damage, faster recovery', heavy: 'Longbow · 60% more damage, slow · break charges, Undertow and Fault on hit', piercing: 'Piercing · 10% less damage, hits up to 3 enemies' })) {
            const button = $('bow-' + style), owned = combat.bowUnlocks.includes(style), equipped = combat.bowStyle === style;
            const [name,...detail] = description.split(' · ');
            const spec=DungeonCombat.BOWS[style];
            const impact=combat.damageAtRank(combat.bowLevel,style);
            offer(button, name,impact+' damage · '+spec.cooldown+'s · '+detail.join(' · '), equipped ? 'Equipped' : owned ? 'Equip' : DungeonCombat.BOWS[style].price + ' coins');
            button.classList.toggle('equipped', equipped);
            button.disabled = equipped || combat.coins < combat.cost(style);
        }
        const rack = $('relicRack');
        rack.classList.toggle('hidden', shopService !== 'bowyer');
        if (shopService === 'bowyer') {
            const list = $('relicChoices'), relics = DungeonCombat.RELICS;
            const count = Object.values(relics).filter(r => combat.relics & r.bit).length;
            writeLabel('relicLabel', 'Relics · ' + count + '/3 · ' + (relics[combat.relic]?.name || 'Empty slot') + ' · Free swaps');
            list.replaceChildren();
            const options = {...relics, none:{name:'Leave slot empty', text:'Remove all relic effects.'}};
            for (const [key,entry] of Object.entries(options)) {
                const button = document.createElement('button');
                const active = key === combat.relic, unlocked = key === 'none' || !!(entry.bit & combat.relics);
                button.id = 'relic-' + key;
                button.disabled = !unlocked || active;
                button.classList.toggle('equipped', active);
                offer(button,entry.name,entry.text,active ? 'Equipped' : !unlocked ? 'In chests' : key === 'none' ? 'Remove' : 'Equip');
                button.onclick = () => {
                    if (phase !== 'shop' || shopService !== 'bowyer' || !combat.equipRelic(key)) return;
                    score?.cue('purchase'); persistProgress(); renderShop();
                    $('relicLabel').focus({preventScroll:true});
                };
                list.append(button);
            }
        }
        $('shopCoins').textContent = combat.coins.toLocaleString('en-US');
        for (const [id, kind, label] of [['buyBow', 'bow', `Damage rank ${combat.bowLevel + 1} · ${combat.damage} → ${combat.damageAtRank(combat.bowLevel + 1)}`], ['buyMultishot', 'multishot', combat.multishotLevel === 0 ? 'Multishot · 3 arrows · 65% damage each' : 'Multishot · 5 arrows · 50% damage each'], ['buySpeed', 'speed', `Movement +0.4 (${combat.speed.toFixed(1)} now)`], ['buyVitality', 'vitality', `Vitality +20 health (${combat.maxHealth} now)`], ['buyHeal', 'heal', 'Rest and restore health']]) {
            const cost = combat.cost(kind), button = $(id);
            const [title, ...detail] = label.replace(' (', ' · ').replace(')', '').split(' · ');
            offer(button, title, detail.join(' · '), cost === null ? (kind === 'heal' ? 'Rested' : 'Max') : cost ? cost + ' coins' : 'Free');
            button.disabled = cost === null || combat.coins < cost;
        }
    }
    function clearFall() {
        $('fall').hidden = $('tryCounter').hidden = true;
        $('lastHits').replaceChildren();
        $('menu').classList.remove('fallScene');
    }
    function showFall(recap) {
        clearFall();
        if (!recap) return;
        $('menu').classList.add('fallScene');
        $('fall').hidden = false;
        for (const {name,side,hp,ago} of recap.hits) {
            const row = document.createElement('li');
            const values = [ago ? '−' + ago.toFixed(1) + ' s' : 'Final', name, side, '−' + hp + ' HP'];
            for (const value of values) {
                const cell = document.createElement('span');
                cell.textContent = value;
                row.append(cell);
            }
            $('lastHits').append(row);
        }
        $('counterMove').textContent = (recap.hits.some(h => h.name !== recap.source) ? recap.source + ' · ' : '') + recap.advice;
        const drill = FieldDrills.all.find(d => d.id === recap.drill);
        if (!drill) return;
        const link = $('tryCounter');
        link.href = FieldDrills.link(drill);
        link.textContent = 'Practice ' + drill.title + ' ↗';
        link.title = 'Open a separate practice run in a new tab. Your save stays here.';
        link.hidden = false;
    }
    function die() {
        if(warehouse)return openBench();
        recordMoment('defeat');
        phase = 'dead'; clearInput(); releaseMouse(); quietSound(); score?.cue('fall'); setCombatHud(false);
        const lost = Math.ceil(combat.coins * 0.25);
        combat.coins -= lost; persistProgress();
        $('menu').classList.remove('hidden'); $('menuTitle').textContent = 'You fell.';
        showFall(coach.recap(combat));
        const finds = VillageLedger.pending(combat.heritage) >= 0 ? ' Your finds are safe · ' + (touchDevice ? 'Tap Build' : 'H') + ' in Bellwick.' : '';
        $('menuCopy').textContent = `Floor ${depth} · ${lost} ${lost === 1 ? 'coin' : 'coins'} lost. Mastery ${combat.archeryLevel}, XP and upgrades kept.` + finds;
        $('menuCopy').classList.remove('hidden');
        $('play').textContent = 'Return to town';
        $('pause').classList.add('hidden'); $('spray').classList.add('hidden'); $('touchControls').classList.add('hidden'); $('play').focus();
    }
    function createPaint() {
        const size = 128, data = new Uint8Array(size * size * 4), rng = MazeWorld.random('yellow-spray');
        for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
            const x = px / (size - 1) * 2 - 1, y = py / (size - 1) * 2 - 1;
            let distance = Math.abs(Math.hypot(x, y) - 0.74);
            distance = Math.min(distance, Math.max(0, Math.hypot((x - 0.24) * 1.15, (y - 0.23) * 0.72) - 0.057));
            distance = Math.min(distance, Math.max(0, Math.hypot((x + 0.24) * 1.15, (y - 0.23) * 0.72) - 0.057));
            if (y < -0.08) distance = Math.min(distance, Math.abs(Math.hypot(x, y + 0.01) - 0.4));
            const coverage = Math.max(0, Math.min(1, (0.045 - distance) / 0.022));
            const speckle = distance < 0.09 && rng() > 0.86 ? 0.16 : 0;
            const i = (py * size + px) * 4;
            data[i] = 255; data[i + 1] = 211; data[i + 2] = 12;
            data[i + 3] = Math.round(255 * Math.max(speckle, coverage * (0.64 + rng() * 0.36)));
        }
        paintTexture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
        paintTexture.magFilter = THREE.LinearFilter; paintTexture.minFilter = THREE.LinearFilter;
        paintTexture.needsUpdate = true; paintTexture.encoding = THREE.sRGBEncoding;
        paintGeometry = new THREE.PlaneGeometry(1.05, 1.05);
        paintMaterial = new THREE.MeshStandardMaterial({ map: paintTexture, transparent: true,
            alphaTest: 0.03, depthTest: true, depthWrite: false, roughness: 1,
            polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    }
    function resetPaintButton() {
        $('spray').textContent = 'Spray'; $('spray').classList.remove('painted');
    }
    // Clip a paint strip against the same arc-length segments as the wall.
    // A mark can span a corner, a material change or the loop's closing seam.
    function sprayContour(hit) {
        const {id,path,i} = hit.object.userData.arcs[Math.floor(hit.faceIndex/(2*(wallBands.length-1)))];
        const edge = path[i], last = path[path.length-1], length = last.start+last.length;
        const at = edge.start+(hit.point.x-edge.x)*edge.dx+(hit.point.z-edge.z)*edge.dz;
        const slots = Math.max(1,Math.round(length/CELL));
        const key = 'arc-'+id+'-'+(Math.round(at*slots/length)%slots);
        if (marks.has(key)) return;
        const decal = new THREE.Mesh(new THREE.BufferGeometry(),paintMaterial);
        const normal = hit.face.normal;
        decal.position.copy(hit.point).addScaledVector(normal,.012);
        decal.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
        const inverse = decal.quaternion.clone().invert();
        const positions = [], uvs = [], indices = [], half = paintGeometry.parameters.width/2;
        function column(p, t, offset) {
            const q = path[(p+1)%path.length], a = path[p];
            const point = new THREE.Vector3(a.x+(q.x-a.x)*t, hit.point.y, a.z+(q.z-a.z)*t);
            point.x += .012*(a.nx+(q.nx-a.nx)*t);
            point.z += .012*(a.nz+(q.nz-a.nz)*t);
            point.sub(decal.position).applyQuaternion(inverse);
            positions.push(point.x,-half,point.z,point.x,half,point.z);
            const u = .5+offset/(2*half);
            uvs.push(u,0,u,1);
        }
        let index = i, start = edge.start-at;
        while (start>-half) {
            index = (index+path.length-1)%path.length;
            start -= path[index].length;
        }
        column(index,(-half-start)/path[index].length,-half);
        while (start<half) {
            const n = positions.length/3;
            const end = Math.min(half,start+path[index].length);
            column(index,(end-start)/path[index].length,end);
            indices.push(n-2,n,n-1,n,n+1,n-1);
            index = (index+1)%path.length;
            start = end;
        }
        decal.geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        decal.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
        decal.geometry.setIndex(indices);
        decal.geometry.computeVertexNormals();
        world.add(decal); marks.set(key,decal);
    }
    function spray() {
        if (phase !== 'playing') return false;
        const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const ray = new THREE.Raycaster(new THREE.Vector3(position.x, 1.4 + groundHeight + jumpHeight, position.z), forward, 0.02, 2.8);
        world.updateMatrixWorld(true);
        const hit = ray.intersectObjects(walls, false)[0];
        paintFeedback = 0.85;
        if (!hit) { $('spray').textContent = 'No wall'; $('paintStatus').textContent = 'Face a nearby wall to spray.'; return false; }
        if (hit.object.userData.arcs) sprayContour(hit);
        else {
            if (!hit.object.userData.cells) { $('paintStatus').textContent = 'Paint a stone wall.'; return false; }
            const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
            const [cx, cz] = hit.object.userData.cells[hit.instanceId];
            const key = `${cx},${cz},${Math.round(normal.x)},${Math.round(normal.z)}`;
            if (!marks.has(key)) {
                const decal = new THREE.Mesh(paintGeometry, paintMaterial);
                const point = hit.point.clone();
                // Keep the entire mark on this face rather than painting across an open corner.
                const margin = CELL / 2 - 0.56;
                if (Math.abs(normal.x) > 0.5) point.z = Math.max(cz * CELL - margin, Math.min(point.z, cz * CELL + margin));
                else point.x = Math.max(cx * CELL - margin, Math.min(point.x, cx * CELL + margin));
                decal.position.copy(point.addScaledVector(normal, 0.012));
                decal.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
                world.add(decal); marks.set(key, decal);
            }
        }
        $('spray').textContent = 'Spray'; $('spray').classList.add('painted'); $('paintStatus').textContent = 'Wall marked.';
        score?.sound(null, 2400, 0.08, 0.22);
        return true;
    }
    function mixSound(save = false) {
        const settings = ['music','ambient','effects'].map(id => Number($(id).value) / 100);
        score?.mix($('sound').checked, ...settings);
        if(combat?.heritage?.pack)score?.prepareProvisions();
        if (save) {
            try { localStorage.setItem('bellwick-mix', JSON.stringify([$('sound').checked, ...settings])); } catch (_) {}
        }
    }
    async function resumeSound() {
        if (!$('sound').checked) return;
        try {
            const Audio = window.AudioContext || window.webkitAudioContext;
            if (!Audio) { $('sound').checked = false; $('sound').disabled = true; return; }
            audio ??= new Audio();
            score ??= new Soundscape(audio);
            enemyAudio ??= new EnemyAudio(audio, score.effects, false, score);
            if (audio.state === 'suspended') await audio.resume();
            mixSound();
            if (phase === 'playing' && $('sound').checked) score.start(depth);
        } catch (_) {
            $('sound').checked = false;
            quietSound();
            $('audioStatus').textContent = 'Audio unavailable';
        }
    }
    function quietSound() {
        enemyAudio?.silence();
        score?.pause();
    }
    function tone(from, to, level, delay, duration) {
        score?.sound(from, to, level, duration, delay);
    }
    function bellSignal() {
        if (audio?.state !== 'running' || !$('sound').checked || !audio.createOscillator) return;
        // Two strikes with slightly inharmonic overtones, like the gate bell.
        for (const delay of [0, 0.54]) {
            tone(392, 392, 0.047, delay, 1.6);
            tone(801, 801, 0.019, delay, 0.8);
            tone(1182, 1182, 0.01, delay, 0.38);
        }
    }
    function impactSound(damage, critical, coins) {
        if (!audio || audio.state !== 'running' || !$('sound').checked) return;
        // Short low knock, high glass accent on precise hits, rising fifth on loot.
        if (damage) {
            const f = 240 + Math.random()*120;
            tone(f, f*0.24, 0.084, 0, 0.15);
            score?.sound(null,critical ? 2800 : f*2,0.09,0.12,0.014);
        }
        if (critical) tone(1760, 1320, 0.024, 0, 0.13);
        if (coins) {
            tone(659, 659, 0.035, 0.05, 0.17);
            tone(988, 988, 0.025, 0.12, 0.24);
        }
    }
    function bowReleaseSound() {
        const pitch = 0.88+Math.random()*0.24;
        score?.sound(290*pitch, 82*pitch, 0.06, 0.19, 0, -0.2, score.effects, 0.004, 'triangle');
        score?.sound(null, 1750*pitch, 0.06, 0.14, 0.015);
        score?.sound(525*pitch,365*pitch,0.018,0.32,0.018,0.12);
    }
    function clearInput() {
        jogHome?.reset();
        ledgeTime = queuedJump = 0;
        if (firePointer !== null && $('fire').hasPointerCapture?.(firePointer)) $('fire').releasePointerCapture(firePointer);
        firePointer = null;
        keys.clear(); shootHeld = false; stick = { x: 0, y: 0 };
        if (joystickPointer !== null && $('joystick').hasPointerCapture?.(joystickPointer)) $('joystick').releasePointerCapture(joystickPointer);
        joystickPointer = null; orbitPointer = null; sweepTap = null; $('stick').style.transform = '';
    }
    function setPlaying(lock=true) {
        $('villagePanel').classList.add('hidden');
        if(pilot)lock=false;
        if (warehouse) $('bench').classList.add('hidden');
        $('dialogue').classList.add('hidden');
        updateCamera(0);
        $('controls').open = false;
        $('arts').classList.add('hidden'); phase = 'playing'; clearInput(); $('menu').classList.add('hidden'); $('shop').classList.add('hidden'); $('mapPanel').classList.add('hidden'); setCombatHud(true);
        $('pause').classList.remove('hidden'); $('spray').classList.remove('hidden'); $('touchControls').classList.remove('hidden');
        updateHud(); revealMap(); drawMap($('minimap'), true);
        $('world').focus({ preventScroll: true }); lastTime = performance.now(); if(lock){resumeSound();captureMouse()}
    }
    function start() {
        if(phase==='drillEnd'){
            const fresh=drill.reset();
            if(!fresh)return;
            takeover=fresh;
            phase='ready';depth=fresh.run.depth;combat=null;
            drillAttempt=null;floors.clear();returnFloor=0;
            $('crosshair').querySelector('.combat-results')?.remove();
            $('hurtFrame').style.opacity='0';
            $('xpGain').textContent='';
            createMaze(SIZE,fresh.run.maze.seed);
            prepareMirror();
        }
        const previewShop=phase==='ready' && workshopPreview;
        const preview = phase === 'ready' && !wellPreview && (marksPreview || villageCopy || districtPreview || homecoming && VillageLedger.pending(combat.heritage)>=0);
        if (phase === 'ready') {
            recordMoment('start');
            // Keep the wallpaper in place through the first shader compilation.
            try {
                resize(); updateCamera(0); drawWorld();
            } catch (error) {
                console.error('Village render failed',error);
                return fail('The 3D view could not start. ' + (error.message || 'WebGL is unavailable.'));
            }
        }
        $('menu').classList.remove('titleScene','takeScene','drillScene');
        if(drill && phase==='ready'){
            drillAttempt=FieldDrills.begin(drill.exercise,combat,position,yaw);
            if(combat.mirror)combat.mirror.touch=touchDevice;
        }
        takeover=null;
        $('drillControl').hidden=true;
        if (phase === 'dead') { clearFall(); combat.health = combat.maxHealth; floors.clear(); returnFloor = 0; depth = 0; createMaze(SIZE, randomSeed()); }
        setPlaying(!preview && !probe && !previewShop);
        if (preview) {
            openVillage(marksPreview ? {index:'marks'} : ferryPreview ? {index:'ferry'} : roomPreview() ? {index:5} : undefined);
        }
        if (previewShop) {
            openShop('bowyer');
            $('trainingOrder').open=true;
            $('order-bow').focus({preventScroll:true});
        }
    }
    function pause() {
        if (phase === 'paused') return setPlaying();
        if (phase !== 'playing') return;
        phase = 'paused'; clearInput(); quietSound(); releaseMouse(); setCombatHud(false);
        $('menu').classList.remove('hidden'); $('pause').classList.add('hidden'); $('spray').classList.add('hidden'); $('touchControls').classList.add('hidden');
        $('menuTitle').textContent = 'Paused'; $('menuCopy').classList.add('hidden');
        $('play').textContent = 'Resume'; $('play').focus();
    }
    function newMaze() {
        firedBow = false;
        depth = 0; createMaze(SIZE, randomSeed()); setPlaying();
    }
    function nearbyService() {
        if (depth !== 0 || groundHeight > 0.5) return null;
        return services.find(s => s.id !== 'outfitter' && Math.hypot(position.x-doorX(s),position.z-s.z*CELL)<3.8);
    }
    function fastTravel(destination) {
        if (phase !== 'shop' || shopService !== 'waygate' || !Number.isInteger(destination) ||
            !(destination === 1 || destination > 0 && destination % 5 === 0 && destination <= deepest || destination === returnFloor && floors.has(returnFloor))) return false;
        returnFloor = 0; depth = destination; createMaze(SIZE, randomSeed()); setPlaying(); bellSignal(); return true;
    }
    function nearbyChest() {
        return combat.chests.find(c => c.state !== 'open' && Math.hypot(position.x - c.x, position.z - c.z) < 2.4 && combat.clearLine(position, c));
    }
    function nearbyDoor() {
        return (maze.doors || []).filter(d => Math.hypot(position.x - d.x * CELL, position.z - d.z * CELL) < 3).sort((a, b) => Math.hypot(position.x - a.x * CELL, position.z - a.z * CELL) - Math.hypot(position.x - b.x * CELL, position.z - b.z * CELL))[0];
    }
    const doorOccupied='Step clear to close the door', doorGuarded='Lure the enemy out of the doorway';
    function doorBlock(door) {
        if (!door.open) return '';
        const x=door.x*CELL, z=door.z*CELL;
        if (Math.hypot(position.x-x,position.z-z)<2.1) return doorOccupied;
        for (const enemy of combat.enemies) {
            if (Math.hypot(enemy.x-x,enemy.z-z)<2.1) return doorGuarded;
        }
        return '';
    }
    function atHearth() {
        const fire=world?.userData.inn?.fire;
        return !depth && fire && groundHeight+jumpHeight < .1 && position.z>=fire.z &&
            Math.hypot(position.x-fire.x,position.z-fire.z)<2.6;
    }
    function nearSpring() {
        return spring && Math.hypot(position.x - spring.x, position.z - spring.z) < 2 && combat.clearLine(position, spring);
    }
    function springHealing() {
        return Math.min(combat.maxHealth - combat.health, Math.ceil(combat.maxHealth * 0.35));
    }
    function near(point){return Math.hypot(position.x - point[0] * CELL, position.z - point[1] * CELL) < 3}
    // H frames a project from further away than its everyday interaction
    // radius. Keep F on that subject until the player moves or looks away.
    function viewingProject() {
        if (!visiting) return false;
        if (Math.hypot(position.x-visiting.x,position.z-visiting.z)>.8 ||
            Math.cos(yaw-visiting.yaw)<.92 || Math.abs(pitch-visiting.pitch)>.45) visiting=null;
        return !!visiting;
    }
    function nearbyProject() {
        if (!projects3D || groundHeight > .5 || !inVillageSquare()) return null;
        // At a crossing you can stand on the site itself. Elsewhere look at
        // the project, so a nearby door or conversation keeps its F action.
        const dx = -Math.sin(yaw), dz = -Math.cos(yaw);
        let best = 4.5, target = null;
        for (const site of projects3D.landmarks) {
            const x = site.x - position.x, z = site.z - position.z;
            const distance = Math.hypot(x,z);
            if (distance < best && (distance < .4 || x*dx+z*dz > .72*distance)) {
                best = distance; target = site;
            }
        }
        return target;
    }
    function atTicket() {
        return !depth && !warehouse && !pilotMode && window.LastTicket?.near(combat.heritage,position,yaw) && inVillageSquare();
    }
    function travelLabel(chest = depth && !warehouse ? nearbyChest() : null) {
        if(warehouse)return near(maze.exit)?'F · Leave warehouse':'';
        if(atWarehouse())return 'F · Developer warehouse';
        if(viewingProject())return 'F · Inspect ' + visiting.site.name;
        const person = nearbyVillager(); if (person) return 'F · Talk to ' + person.name;
        const service = nearbyService(); if (service) return service.id==='waygate'?'F · Open Waygate':`F · ${service.name}`;
        const site = nearbyProject(); if (site) return 'F · Inspect ' + site.name;
        if (atTicket()) return ticketPrompt;
        if (wildlife && inVillageSquare()) { const hint = wildlife.prompt(position,!!fisher); if (hint) return hint; }
        if (nearSpring()) {
            if (maze.springUsed) return combat.time < spring.feedbackUntil ? `+${spring.healed} health · Spring spent` : 'Spring spent';
            const amount = springHealing();
            return amount ? `F · Drink once · +${amount} health` : 'Healing spring · Health full';
        }
        if (chest) {
            if (chest.state === 'guarded' && chest.guards.some(id => combat.enemies.some(e => e.id === id && e.health > 0))) return 'Defeat the chest guards';
            const item = DungeonCombat.RELICS[chest.relic];
            const prize = depth <= 5 && !VillageLedger.found(combat.heritage,depth-1) ? VillagePanel.names[depth-1].toLowerCase() : DistrictBook.canSurvey(combat.heritage,depth) ? 'survey page' : 'treasure';
            const drop = item && !(item.bit & combat.relics) ? ' · ' + item.name + (combat.relics ? '' : ' (auto-equip)') : '';
            return (chest.state === 'closed' && chest.guarded ? 'F · Open sealed chest · ambush' : 'F · Claim ' + prize + ' · ' + chest.reward + ' coins') + drop;
        }
        const door = nearbyDoor();
        if (door) return doorBlock(door) || (door.open ? 'F · Close door' : 'F · Open door');
        if (atHearth()) return combat.health < combat.maxHealth ?
            'F · Rest by the fire · +'+(combat.maxHealth-combat.health)+' health' : 'Warm by the fire · Health full';

        if(carving?.near(position,yaw)){
            if(hasTreasureRoute()&&!chestTrail)return 'F · Trace the pipe to the pump';
            if(VillageLedger.ready(combat.heritage,0)&&!homeTrail)return 'F · Trace the pipe home';
            return 'F · Read the hundred roofs';
        }
        const liftHint = lift?.prompt(position);
        if (liftHint) return liftHint;
        const birdHint=fisher?.prompt(position);
        if (birdHint) return birdHint;
        if (near(maze.exit)&&combat.gate&&!combat.gate.open)return gatePrompt();
        if (near(maze.exit) && combat.sealed) return 'Sealed · Guardian or 2 chests (' + combat.seals + '/2)';
        if (near(maze.exit)) return depth === 0 ? 'F · Enter dungeon 1' : `F · Descend to ${depth + 1}`;
        if (depth > 0 && near(maze.start)) return 'F · Return to town';
        return '';
    }
    function travel() {
        if(phase!=='playing')return;
        if(warehouse){if(near(maze.exit))location.assign('./');else showRoster();return}
        if(atWarehouse()){persistProgress();location.assign('?warehouse');return}
        if(!travelLabel()) return;
        if(visiting) { openVillage(visiting.site); return; }
        const person = nearbyVillager(); if (person) { talk(person); return; }
        const service = nearbyService(); if (service) { openShop(service.id); return; }
        const site = nearbyProject(); if (site) { openVillage(site); return; }
        if (atTicket()) { openVillage({index:'ticket'}); score?.cue('homeBell'); return; }
        if (wildlife && inVillageSquare() && wildlife.interact(position)) {
            fisher?.answer(position,yaw,score);
            updateHud(); return;
        }
        if (nearSpring()) {
            if (maze.springUsed || combat.health <= 0 || combat.health >= combat.maxHealth) return;
            spring.healed = springHealing(); spring.feedbackUntil = combat.time + 2;
            combat.health += spring.healed;
            maze.springUsed = true;
            spring.water.color.setHex(0x304557); spring.glow.color.setHex(0x466071);
            score?.cue('rest'); updateHud();
            return;
        }
        const chest = nearbyChest(); if (chest) { combat.openChest(chest); syncCombat(); updateHud(); return; }
        const door = nearbyDoor();
        if (door) {
            if (doorBlock(door)) return;
            door.open = !door.open; score?.cue('door');
            if (door.open) recordMoment('door');
            if (door.open) maze.grid.blocked.delete(`${door.x},${door.z}`); else maze.grid.blocked.add(`${door.x},${door.z}`);
            exploredCell = ''; nextRevealAt = 0; syncCombat(); updateHud(); return;
        }
        if (atHearth()) {
            if(townStop?.id==='inn')unpinStop();
            if (combat.buy('heal')) { score?.cue('rest'); updateHud(); }
            return;
        }
        if(carving?.near(position,yaw)){
            if(hasTreasureRoute()&&!chestTrail)traceDiscovery(false);
            else if(VillageLedger.ready(combat.heritage,0)&&!homeTrail)traceDiscovery(true);
            maze.readRoofs=true;
            score?.cue('homeBell');
            writeLabel('revelation',carving.text);
            $('revelation').classList.add('inscription');
            revelationUntil=combat.time+7;
            updateHud();return;
        }
        const action = lift?.use(position);
        if (action) {
            if (action.ride) returnToArrival();
            score?.cue(action.ride ? 'homeBell' : 'door');
            writeLabel('revelation', action.text);
            $('revelation').classList.add('inscription');
            revelationUntil = combat.time + 8;
            updateHud(); return;
        }
        if(fisher?.rescue(position,yaw,score)){updateHud();return}
        if (Math.hypot(position.x - maze.exit[0] * CELL, position.z - maze.exit[1] * CELL) < 3) {
            if (combat.exitLocked) return;
            depth = depth === 0 ? 1 : depth + 1; deepest = Math.max(deepest, depth);
        } else { returnFloor = depth; depth = 0; }
        clearInput(); createMaze(SIZE, randomSeed());
        if (depth === 2 || depth > 0 && depth % 5 === 0) bellSignal();
    }
    function jump() {
        if (phase !== 'playing') return false;
        if ((jumpHeight > 0 || verticalSpeed !== 0) && ledgeTime <= 0) {
            if (verticalSpeed < 0) queuedJump = JUMP_BUFFER;
            return false;
        }
        ledgeTime = queuedJump = 0;
        verticalSpeed = 5;
        return true;
    }
    function move(dt) {
        if (phase !== 'playing') return;
        const grounded = jumpHeight === 0 && verticalSpeed === 0;
        ledgeTime = Math.max(0, ledgeTime - dt);
        const previousJump = jumpHeight;
        if (jumpHeight > 0 || verticalSpeed > 0) {
            jumpHeight += verticalSpeed * dt - 8 * dt * dt;
            verticalSpeed -= 16 * dt;
            if (jumpHeight <= 0) { jumpHeight = 0; verticalSpeed = 0; landing = 1; score?.cue('land'); }
        }
        if (townWorld && verticalSpeed > 0 && !TownWorld.canStand(maze, townWorld, position.x, position.z, groundHeight + jumpHeight)) { jumpHeight = previousJump; verticalSpeed = 0; }
        const turnTime = keys.has('ShiftLeft') || keys.has('ShiftRight') ? dt * 0.3 : dt;
        pitch = Math.max(-1.35, Math.min(1.35, pitch + (Number(keys.has('KeyI')) - Number(keys.has('KeyK'))) * turnTime * 0.82));
        yaw -= (Number(keys.has('KeyE')) - Number(keys.has('KeyQ'))) * turnTime * 1.8;
        avatar.rotation.y = yaw;
        let strafe = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + stick.x;
        let forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) - stick.y;
        const magnitude = Math.hypot(strafe, forward);
        if (magnitude > 1) { strafe /= magnitude; forward /= magnitude; }
        let speed = combat ? combat.travelSpeed(position) : MOVE_SPEED;
        if (jogHome && homeTrail) {
            const blocked = !grounded || turnTime!==dt || shootHeld || firePointer!==null || shotClock>=0 ||
                keys.has('KeyJ') || keys.has('KeyV') || keys.has('KeyI') || keys.has('KeyK');
            speed *= jogHome.factor(combat,position,dt,forward,strafe,yaw,Trail.route(maze,position,true),blocked);
            if (jogHome.active && moments.jog===undefined && playtest && !openingFloor) recordMoment('jog');
        }
        let dx = (Math.cos(yaw) * strafe - Math.sin(yaw) * forward) * speed * dt;
        let dz = (-Math.sin(yaw) * strafe - Math.cos(yaw) * forward) * speed * dt;
        if(combat?.tonguePull&&!townWorld&&!combat.passive){
            const pull=combat.tonguePull;
            const share=Math.min(dt,Math.max(0,pull.end-combat.time))/.25;
            dx+=pull.x*share;dz+=pull.z*share;
            if(combat.time+dt>=pull.end)combat.tonguePull=null;
        }
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1)), beforeX = position.x, beforeZ = position.z;
        function tryMove(x, z) {
            if (warehouse) {
                const feet=groundHeight+jumpHeight, support=Warehouse.support(x,z,feet);
                if(!MazeWorld.canStand(maze.grid,x,z,CELL,PLAYER_RADIUS) || !Warehouse.canStand(x,z,Math.max(feet,support),PLAYER_RADIUS))return;
                position.x=x;position.z=z;
                jumpHeight=!jumpHeight && Math.abs(support-groundHeight)<=.32 ? 0 : Math.max(0,feet-support);
                groundHeight=support;
                if(!jumpHeight && verticalSpeed<0)verticalSpeed=0;
                return;
            }
            if (!townWorld) { if (MazeWorld.canStand(maze.grid, x, z, CELL, PLAYER_RADIUS)) { position.x = x; position.z = z; } return; }
            if (groundHeight + jumpHeight < 1.6 && village.people.some(p => Math.hypot(x - p.x, z - p.z) < 0.6)) return;
            const feet = groundHeight + jumpHeight, support = TownWorld.support(townWorld, x, z, feet);
            const nextFeet = Math.max(feet, support);
            if (!TownWorld.canStand(maze, townWorld, x, z, nextFeet)) return;
            position.x = x; position.z = z;
            if (jumpHeight === 0 && Math.abs(support - groundHeight) <= 0.32) groundHeight = support;
            else { groundHeight = support; jumpHeight = Math.max(0, nextFeet - support); }
        }
        for (let i = 0; i < steps; i++) {
            tryMove(position.x + dx / steps, position.z);
            tryMove(position.x, position.z + dz / steps);
        }
        if (grounded && jumpHeight > 0 && verticalSpeed === 0) ledgeTime = LEDGE_GRACE;
        queuedJump = Math.max(0, queuedJump - dt);
        if (jumpHeight === 0 && verticalSpeed <= 0) {
            verticalSpeed = ledgeTime = 0;
            if (queuedJump > 0) jump();
        }
        for (const door of townDoors) {
            const distance = Math.hypot(position.x - door.x, position.z - door.z);
            const target = groundHeight < 1 && distance < 3.4 ? Math.PI / 2 : 0;
            // Fully clear the opening before the player reaches it, including at upgraded speed.
            const angle = door.hinge.rotation.y;
            if (angle === target) continue;
            const next = target && distance < 1.7 ? target : angle + (target-angle)*(1-Math.exp(-dt*10));
            door.hinge.rotation.y = Math.abs(next-target) < .005 ? target : next;
            // The complete village casts into one cached map. Refresh once
            // at each resting pose, including after a mid-swing reversal.
            if (renderer.shadowMap?.enabled && door.hinge.rotation.y === target) renderer.shadowMap.needsUpdate = true;
        }
        const distance = Math.hypot(position.x - beforeX, position.z - beforeZ); walked += distance;
        if (walked - lastStep > 1.58) {
            lastStep = walked + (Math.random()-0.5)*0.16;
            if (!jumpHeight && score) {
                const room = depth && MazeWorld.roomAt(maze, position.x / CELL, position.z / CELL);
                const inside = !depth && townWorld.bounds.some(b => position.x > b.x1 && position.x < b.x2 && position.z > b.z1 && position.z < b.z2);
                const surface = depth ? room?.kind || 'stone' : inside ? 'wood' : 'lane';
                score.footstep(surface, Math.sin(walked * 1.98)*0.18);
            }
        }

        avatar.position.set(position.x, groundHeight + jumpHeight, position.z);
        animatePlayer(dt, distance, forward, strafe);

    }
    function animatePlayer(dt, distance, forward, strafe) {
        const blend = 1 - Math.exp(-dt * 14);
        const moving = distance > 0.001 && jumpHeight === 0 ? Math.min(1, distance / Math.max(0.001, dt * MOVE_SPEED)) : 0;
        strideBlend += (moving - strideBlend) * blend;
        landing = Math.max(0, landing - dt * 5);
        const cycle = walked * 6, stride = Math.sin(cycle) * strideBlend;
        const airborne = jumpHeight > 0;
        const tuck = airborne ? Math.min(1, jumpHeight / 0.35) : 0;
        for (const [leg, sign] of [[leftLeg, 1], [rightLeg, -1]]) {
            const swing = stride * sign;
            const hip = airborne ? -0.38 * tuck + sign * 0.12 : swing * 0.48 * forward - landing * 0.22;
            const side = airborne ? sign * 0.08 : -swing * 0.32 * strafe;
            leg.rotation.x += (hip - leg.rotation.x) * blend;
            leg.rotation.z += (side - leg.rotation.z) * blend;
            const knee = airborne ? 0.85 * tuck : Math.max(0, -Math.cos(cycle + (sign < 0 ? Math.PI : 0))) * strideBlend * 0.6 + landing * 0.45;
            leg.userData.knee.rotation.x += (knee - leg.userData.knee.rotation.x) * blend;
        }
        rightArm.rotation.x = airborne ? -0.35 : stride * 0.28 * forward;
        rightArm.rotation.z = airborne ? 0.18 : -stride * strafe * 0.12;
        leftArm.rotation.x = 0; leftArm.rotation.z = 0;
        // Secondary motion stays on the model, leaving the aiming camera stable.
        avatar.position.y = groundHeight + jumpHeight - (reducedMotion ? 0 : landing * 0.055);
        mantleMesh.rotation.x = reducedMotion ? 0 : strideBlend * 0.06 + Math.sin(cycle - 0.5) * strideBlend * 0.035 + tuck * 0.1;
        mantleMesh.rotation.z = reducedMotion ? 0 : -strafe * strideBlend * 0.035;
    }
    function updateCamera(dt) {
        avatar.rotation.y = yaw;
        camera.position.set(position.x, 1.6 + groundHeight + jumpHeight, position.z);
        camera.rotation.order = 'YXZ'; camera.rotation.set(pitch, yaw, 0);
        light.position.set(position.x, 2.7 + groundHeight + jumpHeight, position.z);
    }
    function look(dx, dy) {
        if (phase !== 'playing') return;
        keyboardAim = false;
        yaw -= (Number.isFinite(dx) ? dx : 0) * 0.0024;
        pitch = Math.max(-1.35, Math.min(1.35, pitch - (Number.isFinite(dy) ? dy : 0) * 0.0024));
        updateCamera(0);
    }
    let dragLook = false, keyboardAim = false;
    function enableDragLook() {
        if (document.pointerLockElement === $('world')) return;
        dragLook = true;
        $('lookHint').classList.remove('hidden');
        $('lookHint').parentElement.classList.add('dragMode');
    }
    function captureMouse() {
        if (touchDevice || dragLook || document.pointerLockElement === $('world')) return;
        if (!$('world').requestPointerLock) return enableDragLook();
        try { $('world').requestPointerLock()?.catch(enableDragLook); }
        catch (_) { enableDragLook(); }
    }
    function releaseMouse() {
        if (document.pointerLockElement === $('world')) document.exitPointerLock?.();
    }

    // Pigment belongs to the surfaces. Only the scene lights and exposure
    // change with the art setting, so moving the camera never drags a texture.
    const surfaceRelief = new WeakMap();
    function setSurfaceDetail(enabled) {
        function apply(material) {
            if (!material) return;
            if (material.bumpMap) surfaceRelief.set(material, material.bumpMap);
            if (!surfaceRelief.has(material)) return;
            const map = enabled ? surfaceRelief.get(material) : null;
            if (map !== material.bumpMap) {
                material.bumpMap = map;
                material.needsUpdate = true;
            }
        }
        world.traverse(({material}) => Array.isArray(material) ? material.forEach(apply) : apply(material));
    }
    function applyLighting() {
        lastRender = -Infinity;
        const town = depth === 0, painted = $('painting').checked;
        hemisphere.color.setHex(town ? (painted ? 0x92bbf5 : 0xc5d2de) : MazeWorld.theme(depth).light);
        hemisphere.groundColor.setHex(town ? (painted ? 0x925965 : 0x776e61) : 0x2e384b);
        hemisphere.intensity = town ? (painted ? 0.67 : 0.73) : 0.42;
        sunlight.color.setHex(town ? (painted ? 0xffbd78 : 0xffedcf) : (painted ? 0x969bdd : 0x809ace));
        sunlight.intensity = town ? (painted ? 1.65 : 1.35) : 0.29;
        if (warehouse) {
            hemisphere.color.setHex(0xd3e3ff);hemisphere.groundColor.setHex(0x957095);
            hemisphere.intensity=.95;sunlight.color.setHex(0xffdcaa);sunlight.intensity=1.12;
        }
        sunlight.castShadow = town && !safeGraphics && !$('lightGraphics').checked;
        if (renderer.shadowMap) {
            renderer.shadowMap.enabled = sunlight.castShadow;
            renderer.shadowMap.needsUpdate = sunlight.castShadow;
        }
        renderer.toneMappingExposure = town ? (painted ? 0.93 : 0.9) : (painted ? 1.23 : 1.15);
        if (lightStudy) lightStudy.lights({depth,scene,renderer,hemisphere,sunlight,light});
    }
    function drawWorld() {
        updateGroves();
        // Draw directly into the browser framebuffer. Pixel reads can return
        // zeros in privacy-protected contexts even when the image is visible.
        try { renderer.render(scene,camera); }
        catch (error) {
            if (safeGraphics || renderer.getContext?.()?.isContextLost?.()) throw error;
            console.warn('Retrying with smaller buffers and no shadow map', error);
            safeGraphics = true;
            setSurfaceDetail(false);
            if (renderer.shadowMap) renderer.shadowMap.enabled = false;
            renderer.setRenderTarget?.(null);
            applyLighting();
            resize();
            renderer.render(scene,camera);
        }
    }
    let sampleStart = 0, sampleFrames = 0, sampleDraws = 0, sampleTriangles = 0;
    function measureFrames(now) {
        if (!$('showStats').checked || phase !== 'playing') {
            if (!$('frameStats').hidden) $('frameStats').hidden = true;
            sampleStart = 0;
            return;
        }
        if (!sampleStart || now - sampleStart > 3000) {
            sampleStart = now;
            sampleFrames = sampleDraws = sampleTriangles = 0;
            return;
        }
        const info = renderer.info?.render;
        sampleFrames++;
        sampleDraws += info?.calls || 0;
        sampleTriangles += info?.triangles || 0;
        if (now - sampleStart < 1000) return;
        const fps = Math.round(sampleFrames * 1000 / (now - sampleStart));
        const surface = $('world');
        $('frameStats').hidden = false;
        writeLabel('frameStats', fps+' FPS · '+surface.width+'×'+surface.height+' · '+Math.round(sampleDraws/sampleFrames)+' draws · '+Math.round(sampleTriangles/sampleFrames/1000)+'k triangles');
        sampleStart = 0;
    }
    const tripLabels={
        noFind:'Fell before finding the pump', safe:'Pump brought home alive',
        retained:'Fell on the way home · Pump kept', timeout:'Time limit reached'
    };
    function takeOverHomecoming() {
        if (!homeRun || phase !== 'finished' || !pilot?.stats.found ||
            !['safe','retained'].includes(pilot.stats.outcome) || !VillageLedger.ready(combat.heritage,0)) return;
        if (pilot.stats.outcome === 'retained') {
            combat.coins -= Math.ceil(combat.coins*.25);
            combat.health = combat.maxHealth;
            floors.clear();
        } else returnFloor = 1;
        // Continue with the exact loot, wounds, XP and discoveries of this
        // run. Keep the spectator's playtest guard throughout the handoff.
        pilot = pilotMode = null;
        $('pilotPanel').hidden = true;
        document.body.classList.remove('spectating');
        $('testMode').innerHTML = 'Temporary hero · <a href="'+$('pilotTrials').getAttribute('href')+'">← Return trials</a>';
        for (const id of ['openVillage','journalVillage']) setHidden($(id),false);
        depth = 0;
        clearInput(); createMaze(SIZE,randomSeed());
        setPlaying(false); openVillage();
    }
    let trialSight;
    function watchTrial(){
        position.y=0;
        const target = params.get('target')==='guarded' ? 'guarded' : homeRun && params.get('target')==='guardian' ? 'guardian' : 'nearest';
        const source = homeRun ? HomecomingRun : detourRun ? DetourRun : DungeonPilot;
        trialSight=!homeRun&&!detourRun&&pilotMode==='ranger'&&openingFloor<=3
            ? window.DungeonSight?.create(combat,params.get('sight')) : null;
        pilot=source.create(combat,pilotMode,homeRun || detourRun ? {target,jog:jogTrial} : {sight:trialSight});
        const back = new URLSearchParams();
        if (params.get('boss')==='off') back.set('boss','off');
        if (detourRun && pilotTrial>=100) back.set('bank','check');
        const trials = homeRun ? 'heritage-trials.html'+(jogTrial?'?pace=jog':'')+'#return-trip' :
            'dungeon-trials.html'+(back.toString()?'?'+back:'')+(detourRun?'#detours':trialSight?'#sight':'');
        const other=pilotMode==='spam'?'ranger':'spam';
        const href=mode=>{
            const next=new URLSearchParams(params);
            if(mode)next.set('pilot',mode);else next.delete('pilot');
            return './?'+next+'#playtest';
        };
        $('pilotName').textContent=(trialSight?DungeonSight.names[trialSight.id]:pilotMode==='spam'?'Arrow spam':'Active Ranger')+' · Seed '+String(pilotTrial).padStart(2,'0')+(!homeRun && params.get('boss')==='off'?' · No guardian':'');
        $('pilotReplay').href=href(pilotMode);
        $('pilotReplay').onclick=e=>{e.preventDefault();window.location.reload()};
        if(trialSight||pilotMode==='ranger'&&params.get('sight')==='reference'&&openingFloor<=3&&!homeRun&&!detourRun){
            const back=new URLSearchParams(params);
            back.set('sight',trialSight?'reference':'wide');
            $('pilotSwap').href='./?'+back+'#playtest';
            $('pilotSwap').textContent=trialSight?'Reference':'Wide view';
        }else{
            $('pilotSwap').href=href(other);
            $('pilotSwap').textContent=other==='spam'?'Bow only':'Ranger';
        }
        $('pilotPlay').href=href(null);
        $('pilotTrials').href=trials;
        if (homeRun || detourRun) {
            $('pilotName').textContent += ' · ' + ({nearest:'Treasure',guarded:'Ambush',guardian:'Guardian'})[target];
            if (jogTrial) $('pilotName').textContent+=' · Jog';
            $('pilotRate').value='2';
        }
        if (homeRun) $('pilotHome').onclick=takeOverHomecoming;
        $('pilotPanel').hidden=false;
        document.body.classList.add('spectating');
        $('testMode').innerHTML='Spectating · <a href="'+trials+'">'+(homeRun?'Return trials':'Dungeon trials')+'</a>';
        start();
    }
    function watchingRanger(){
        return pilotMode==='ranger'&&!homeRun&&!detourRun&&!trialSight;
    }
    function stepTrial(dt){
        const stats=pilot.stats;
        pilotTime+=dt*Number($('pilotRate').value);
        while(pilotTime>=1/30&&!stats.done){
            pilotTime-=1/30;
            const step=pilot.tick(position,1/30);
            // The experimental view already turns at the keyboard rate.
            // Other pilots keep the original smoothed spectator camera.
            if(trialSight){yaw=step.yaw;pitch=step.pitch}
            else {
                // Keep the spectator on the face. The pilot fires from lower
                // down and aims ahead and above it to account for travel.
                const head=step.target&&watchingRanger()&&combat.hitVolumes(step.target).head;
                const dx=head&&position.x-head.x,dz=head&&position.z-head.z;
                const delta=(head?Math.atan2(dx,dz):step.yaw)-yaw;
                const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
                yaw+=turn*(head&&Math.abs(turn)<.1 ? .7 : step.target ? .55 : .21);
                pitch+=((head?Math.atan2(head.y-1.6,Math.hypot(dx,dz)):step.pitch)-pitch)*.4;
            }
            if(step.art&&!reducedMotion)artEffects.cast(step.art,position,step.radius);
            artEffects.step(1/30);
            if(step.draw)shotClock=step.draw*.18;
            poseBow(step.draw||0,!!step.draw&&!artEffects.grip);
            writeLabel('pilotAction',stats.done?(homeRun || detourRun ? '' : stats.clear?'Floor cleared':stats.timeout?'Timed out':'Defeated'):
                step.action+(step.target?' · '+step.target.name:''));
        }
        $('pilotPath').value=stats.progress;
        writeLabel('pilotStats',stats.seconds.toFixed(1)+'s · '+stats.kills+(stats.kills===1?' kill · ':' kills · ')+
            stats.shots+(stats.shots===1?' shot · ':' shots · ')+stats.damage+' damage taken');
    }
    function frame(now) {
        try { advanceFrame(now); }
        catch (error) {
            console.error('Game frame failed', error);
            fail('The game stopped while drawing the world. Reload to return to Bellwick.');
        }
    }
    let wasHit=false,lastHurtOpacity='';
    function advanceFrame(now) {
        if (disposed || phase === 'error') return;
        const elapsedFrame = Math.max(0, (now - lastTime) / 1000);
        const dt = probe ? 1/30 : Math.min(elapsedFrame, 0.05); lastTime = now;
        if (probe) {
            if (document.hidden || phase !== 'playing') {
                probe.stop('Playback interrupted. Keep the test visible and try again.');
                return;
            }
            if (!probe.begin(performance.now(),renderer.domElement?.width || $('world').width,
                renderer.domElement?.height || $('world').height,keys)) {
                phase = 'finished'; clearInput(); quietSound(); return;
            }
        }
        if (phase === 'playing') {
            if (playtest) elapsed += elapsedFrame;
            if(pilot)stepTrial(dt);else move(dt);
            updateCamera(0);
            fisher?.update(dt,position,yaw,reducedMotion,score);
            if (village) {
                if(townStop&&(townStop.left-=dt)<=0)unpinStop();
                const outdoors = inVillageSquare();
                if (village.update(dt, position, reducedMotion, outdoors)) score?.cue('homeBell');
                wildlife?.update(dt, position, reducedMotion, outdoors);
                projects3D?.update(breeze.value, reducedMotion);
                positionLabels();
            }
            if (phase === 'playing') {
                if(!pilot){
                if (depth && keys.has('KeyV') && !(combat.sweepWait > 0) && combat.enemies.some(e=>Arts.reaches(combat,'sweep',position,yaw,e))) useArt('sweep');
                else if (shootHeld || firePointer!==null || keys.has('KeyJ')) shoot();
                Arts.tick(combat,dt); artEffects.step(dt);
                position.y=groundHeight+jumpHeight;
                combat.drawYaw=shotClock>=0&&shotClock<.18?yaw:null;
                combat.mirror?.face(position,yaw);
                combat.update(dt, position); training?.tick(combat); animateBow(dt);
                if(combat.mirror)updateMirror();
                }
                syncCombat(); revealMap(); updateHud();
                score?.update(combat, position, yaw);
                minimapClock -= dt;
                if (minimapClock <= 0) { drawMap($('minimap'), true); minimapClock = 0.08; }
                if ((!warehouse || !combat.passive) && depth > 0 && combat.health > 0 && audio?.state === 'running' && $('sound').checked) enemyAudio?.update(dt, combat, position, yaw);
                if(pilot?.stats.done){
                    phase='finished';quietSound();lastRender=-Infinity;
                    writeLabel('xpGain','');
                    if (homeRun && pilot.stats.found && ['safe','retained'].includes(pilot.stats.outcome)) {
                        $('pilotHome').hidden = false;
                        $('pilotHome').focus({preventScroll:true});
                    }
                    $('pause').classList.add('hidden');
                }else if(drillAttempt?.tick())finishDrill();
                else if (combat.health <= 0) die();
            }
        }
        hitTime = Math.max(0, hitTime - dt); hurtTime = Math.max(0, hurtTime - dt);
        const hit=hitTime>0, opacity=String(hurtTime*1.5);
        if(hit!==wasHit){$('crosshair').classList.toggle('hit',hit);wasHit=hit}
        if(opacity!==lastHurtOpacity){$('hurtFrame').style.opacity=opacity;lastHurtOpacity=opacity}
        if (paintFeedback > 0) { paintFeedback -= dt; if (paintFeedback <= 0) resetPaintButton(); }
        if (phase === 'playing' && !reducedMotion) animateEnvironment(dt);
        if (phase === 'playing' || ((phase !== 'ready' || takeover) && lastRender === -Infinity)) {
            probe?.drawing(performance.now(),renderer.shadowMap?.needsUpdate);
            drawWorld();
            probe?.end(performance.now(),renderer.info?.render);
            lastRender = now;
            measureFrames(now);
        }
        frameId = requestAnimationFrame(frame);
    }
    function resize() {
        if (!renderer) return;
        const w = Math.max(1,window.innerWidth), h = Math.max(1,window.innerHeight);
        const low = safeGraphics || $('lightGraphics').checked;
        const budget = low ? 960000 : 2100000;
        const ratio = Math.min(window.devicePixelRatio || 1, low ? 1 : 1.25, Math.sqrt(budget/(w*h)));
        if (renderer.getPixelRatio?.() !== ratio) renderer.setPixelRatio(ratio);
        renderer.setSize(w,h,false);
        lastRender = -Infinity;
        camera.aspect = w/h;
        camera.fov = window.DungeonSight?.vertical?.(camera.aspect) || 68;
        camera.updateProjectionMatrix();
    }
    const trailControls = ['trailToggle','homeTrail','chestTrail','mapJog'];
    function selectedTrail() {
        if (!trailOn) return '';
        if (homeTrail) return jogHome ? 'mapJog' : 'homeTrail';
        return chestTrail ? 'chestTrail' : 'trailToggle';
    }
    function updateTrailControls() {
        const selected = selectedTrail();
        setHidden($('mapJog'),!canJogHome());
        for (const id of trailControls) {
            $(id).classList.toggle('hidden', !depth || (id === 'chestTrail' && !combat.sealed && !hasTreasureRoute()));
            $(id).setAttribute('aria-pressed', String(id===selected));
        }
        $('trailKey').classList.toggle('hidden', !depth || !trailOn);
        writeLabel('trailKey', chestTrail ? 'Rose dots lead to the nearest unclaimed chest. After two, follow gold to descend.' :
            jogHome ? 'Hold forward on the teal trail. You slow down near enemies, doors and stairs.' :
            homeTrail ? 'Follow teal dots back to the arrival stairs.' : 'Gold dots lead deeper. Amber diamonds mark closed doors.');
    }
    function bindControls() {
        if (saveSession) {
            window.addEventListener('storage',event => {
                if (event.key === null || event.key === DungeonProgress.KEY) conflictingSave();
            });
            window.addEventListener('pageshow',conflictingSave);
        }
        for (const id of ['openVillage','journalVillage']) {
            setHidden($(id),Boolean(warehouse || pilotMode));
            $(id).addEventListener('click',() => openVillage());
        }
        if (!warehouse && (!pilotMode || homeRun)) showVillage = VillagePanel.create(villageActions);
        $('useProvision').addEventListener('click',useProvision);
        $('showStats').checked = params.has('stats');
        $('lightGraphics').addEventListener('change', () => {
            if (world) setSurfaceDetail(!safeGraphics && !$('lightGraphics').checked);
            applyLighting();
            resize();
            try { localStorage.setItem('bellwick-performance', $('lightGraphics').checked ? 'on' : 'off'); } catch (_) {}
        });
        $('painting').addEventListener('change', () => {
            applyLighting();
            try { localStorage.setItem('bellwick-paint', $('painting').checked ? 'on' : 'off'); } catch (_) {}
        });
        for(const id of ['localMap','fullMap'])$(id).onclick=()=>{
            const close=id==='localMap';
            mapViews.set(maze,close);
            setMapView(close);
        };
        for (const id of trailControls) $(id).addEventListener('click', () => {
            const jog = id==='mapJog';
            if (phase!=='map' || !depth || warehouse || jog && !canJogHome()) return;
            seekingDiscovery = false;
            trailOn = id !== selectedTrail();
            jogHome = jog && trailOn ? ReturnJog.create() : null;
            chestTrail = id==='chestTrail' && trailOn;
            homeTrail = (id==='homeTrail' || jog) && trailOn;
            if (trailOn) recordMoment(homeTrail ? 'homeTrail' : 'trail');
            updateTrailControls();
            drawMap($('exploredMap'));
        });
        $('talkAction').addEventListener('click',()=>talkAction());
        $('talkInn').addEventListener('click',()=>talkAction(true));
        $('leave').addEventListener('click', setPlaying);
        try {
            const mix = JSON.parse(localStorage.getItem('bellwick-mix'));
            if (Array.isArray(mix) && mix.length === 4 && mix.slice(1).every(v => Number.isFinite(v) && v >= 0 && v <= 1)) {
                $('sound').checked = !!mix[0];
                ['music','ambient','effects'].forEach((id,i) => $(id).value = mix[i+1] * 100);
            }
        } catch (_) {}
        for (const id of ['music','ambient','effects']) $(id).addEventListener('input', () => mixSound(true));
        $('testEnemySound').addEventListener('click', async () => {
            $('sound').checked = true; await resumeSound();
            if (!enemyAudio || audio?.state !== 'running') { $('audioStatus').textContent = 'Audio could not start.'; return; }
            mixSound(true);
            score.cue('talk');
            score.bed.gain.cancelScheduledValues(audio.currentTime);
            score.bed.gain.setTargetAtTime(1, audio.currentTime, 0.04);
            score.bed.gain.setTargetAtTime(0, audio.currentTime + 2.5, 0.15);
            score.sound(null, 920, 0.08, 1.8, 0, 0.25, score.ambient, 0.3);
            [294, 440, 587, 740].forEach((f,i) => score.sound(f,f,0.07,1.3,i*0.32+0.25,-0.18,score.music,0.015,'triangle'));
            $('audioStatus').textContent = 'Playing a short sample.';
        });
        for (const style of Object.keys(DungeonCombat.BOWS)) $('bow-' + style).addEventListener('click', () => { if (phase === 'shop' && shopService === 'bowyer') { if (combat.buy(style)) score?.cue('purchase'); renderShop(); updateHud(); } });
        $('openArts').onclick = openArts; $('closeArts').onclick = setPlaying;
        $('switchArt').onclick = changeArt;
        $('markWorkshop').onclick = () => markTownStop('bowyer');
        $('toggleRanks').onclick = () => expandRanks(!$('paths').classList.contains('allRanks'));
        $('respec').onclick = () => {
            if (depth || phase !== 'arts') return;
            combat.talents = 0; combat.volley = 0; persistProgress(); renderArts();
            $('paths').querySelector('button').focus();
        };
        for (const id of ['pulse','sweep']) $(id).onclick = () => { useArt(id); $('world').focus({preventScroll:true}); };
        $('openMap').addEventListener('click', openMap);
        $('closeMap').addEventListener('click', setPlaying); $('resetProgress').addEventListener('click', resetProgress);
        if (touchDevice) {
            writeLabel('openMap','Map');
            writeLabel('journalVillage','Discoveries');
            writeLabel('closeVillage','Return');
        }
        $('switchShot').onclick=()=>{
            switchShot();
            $('world').focus({preventScroll:true});
        };
        $('travel').addEventListener('click', () => {
            // A labelled action button should cast the named art. Keyboard
            // interaction is separate. F on its own cannot break a seal.
            if (!pilotMode && combat?.gate && !combat.gate.open && near(maze.exit) && travelLabel()===gatePrompt())
                useArt(combat.gate.kind);
            else travel();
            if (phase === 'playing') $('world').focus({ preventScroll: true });
        });
        $('openShop').addEventListener('click', () => { const service = nearbyService(); if (service) openShop(service.id); }); $('closeShop').addEventListener('click', setPlaying);
        for (const [id, kind] of [['buyBow', 'bow'], ['buyMultishot', 'multishot'], ['buySpeed', 'speed'], ['buyHeal', 'heal'], ['buyVitality', 'vitality']]) $(id).addEventListener('click', () => { if (phase === 'shop' && ((shopService === 'bowyer' && ['bow', 'multishot'].includes(kind)) || (['outfitter', 'bowyer'].includes(shopService) && ['speed', 'vitality'].includes(kind)) || (shopService === 'inn' && kind === 'heal'))) { if (combat.buy(kind)) score?.cue(kind === 'heal' ? 'rest' : 'purchase'); renderShop(); updateHud(); } });
        $('sound').addEventListener('change', () => { mixSound(true); if (!$('sound').checked) quietSound(); else if (phase === 'playing') resumeSound(); });
        $('spray').addEventListener('click', () => { spray(); if (phase === 'playing') $('world').focus({ preventScroll: true }); });
        $('jump').addEventListener('click', () => { jump(); if (phase === 'playing') $('world').focus({ preventScroll: true }); });
        $('play').addEventListener('click', start); $('pause').addEventListener('click', pause);
        const movementKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'KeyI', 'KeyK', 'KeyJ', 'ShiftLeft', 'ShiftRight'];
        document.addEventListener('keydown', e => {
            if(pilot&&phase==='playing'&&!['Escape','KeyM'].includes(e.code))return;
            if(warehouse && phase==='roster'){
                if(!e.repeat && ['KeyB','Escape','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
                    e.preventDefault();enterHall(false);if(movementKeys.includes(e.code))keys.add(e.code);
                }
                return;
            }
            if(warehouse && phase==='bench'){
                if(!e.repeat && (e.code==='Escape'||e.code==='KeyB') && !$('labResume').hidden){e.preventDefault();setPlaying()}
                return;
            }
            if (warehouse && phase==='map' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
                if(e.code==='KeyB'){e.preventDefault();showRoster();return}
                if(e.code==='KeyP'){e.preventDefault();openBench();return}
            }
            if(warehouse && phase==='playing' && !e.repeat){
                if(e.code==='KeyB'){e.preventDefault();showRoster();return}
                const action=training.shortcut(e.code,combat,exhibit);
                if(action){
                    e.preventDefault();
                    if(action==='reset')resetBench();
                    else if(action==='visit')enterHall(true);
                    else if(combat.passive)enemyAudio?.silence();
                    return;
                }
            }
            if (phase === 'village') {
                if (!e.repeat && e.code === 'KeyM') { e.preventDefault(); openMap(); return; }
                if (!e.repeat && ['Escape','KeyH'].includes(e.code)) { e.preventDefault(); setPlaying(); }
                return;
            }
            if (!e.repeat && !warehouse && !pilotMode && !e.ctrlKey && !e.metaKey && !e.altKey) {
                if (e.code === 'KeyH' && phase==='dialogue' && waterAppeal) { e.preventDefault(); talkAction(); return; }
                if (e.code === 'KeyH' && (phase === 'map' || phase === 'playing')) { e.preventDefault(); openVillage(); return; }
                if (e.code === 'KeyC' && phase === 'playing' && combat.heritage.pack) { e.preventDefault(); useProvision(); return; }
            }
            if (phase === 'arts' && ['Escape','KeyP'].includes(e.code) && !e.repeat) { e.preventDefault(); setPlaying(); return; }
            if (phase === 'dialogue' && ['Escape', 'KeyF'].includes(e.code) && !e.repeat) { e.preventDefault(); setPlaying(); return; }
            if (phase === 'map' && ['KeyM', 'Escape'].includes(e.code) && !e.repeat) { e.preventDefault(); setPlaying(); return; }
            if (e.code === 'Escape' && !e.repeat && phase === 'shop') { e.preventDefault(); setPlaying(); return; }
            if (e.code === 'Escape' && !e.repeat && phase === 'paused') { e.preventDefault(); if (performance.now() - lockReleasedAt > 250) pause(); return; }
            if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'SUMMARY', 'A'].includes(e.target.tagName)) return;
            if ((phase === 'ready'||phase==='drillEnd') && !e.repeat && ['Enter','NumpadEnter'].includes(e.code)) { e.preventDefault(); start(); return; }
            if (e.code === 'Escape' && !e.repeat) { e.preventDefault(); pause(); return; }
            if (phase === 'playing' && !e.repeat && ['KeyP','KeyR','KeyV'].includes(e.code)) {
                e.preventDefault();
                if (e.code === 'KeyV' && depth) keys.add('KeyV');
                if (e.code === 'KeyP') openArts(); else useArt(e.code === 'KeyR' ? 'pulse' : 'sweep');
                return;
            }
            if(phase==='playing'&&e.code==='KeyX'&&depth&&!pilotMode&&combat.multishotLevel&&!e.repeat){
                e.preventDefault();
                switchShot();
                return;
            }
            if (phase === 'playing' && e.code === 'KeyM' && !e.repeat) { e.preventDefault(); openMap(); return; }
            if (phase === 'playing' && e.code === 'KeyF' && !e.repeat) { e.preventDefault(); travel(); return; }
            if (phase === 'playing' && e.code === 'KeyB' && !e.repeat) { e.preventDefault(); const service = nearbyService(); if (service) openShop(service.id); return; }
            if (phase === 'playing' && e.code === 'Space') { e.preventDefault(); if (!e.repeat) jump(); return; }
            if (phase === 'playing' && e.code === 'KeyT') { e.preventDefault(); if (!e.repeat) spray(); return; }
            if (phase === 'playing' && movementKeys.includes(e.code)) {
                e.preventDefault(); keys.add(e.code);
                if (['KeyQ', 'KeyE', 'KeyI', 'KeyK', 'KeyJ'].includes(e.code)) keyboardAim = true;
                if (e.code === 'KeyJ' && !e.repeat) shoot();
            }
        });
        document.addEventListener('keyup', e => keys.delete(e.code));
        window.addEventListener('blur', () => { clearInput(); if (phase === 'playing') pause(); });
        document.addEventListener('visibilitychange', () => { if (document.hidden && phase === 'playing') pause(); lastTime = performance.now(); });
        window.addEventListener('resize', resize);
        document.addEventListener('pointerlockchange', () => {
            const locked = document.pointerLockElement === $('world');
            if (wasLocked && !locked) { lockReleasedAt = performance.now(); if (phase === 'playing') pause(); }
            if (locked && !wasLocked) { lockLookReadyAt = performance.now() + 120; lockPointerAnchor = null; }
            wasLocked = locked;
        });
        document.addEventListener('pointerlockerror', enableDragLook);
        document.addEventListener('mousemove', e => {
            if (document.pointerLockElement !== $('world')) return;
            const anchor = { x: e.clientX ?? 0, y: e.clientY ?? 0 };
            const repositioned = !lockPointerAnchor || anchor.x !== lockPointerAnchor.x || anchor.y !== lockPointerAnchor.y;
            lockPointerAnchor = anchor;
            // Locked motion reports relative deltas at a fixed cursor position. A changed
            // absolute position is a browser cursor warp, even when delivered much later.
            if (repositioned || performance.now() < lockLookReadyAt) return;
            look(e.movementX, e.movementY);
        });
        $('world').addEventListener('pointerdown', e => {
            if(pilot)return;
            if (phase !== 'playing') return;
            if (e.button === 2 && e.pointerType !== 'touch' && depth) {
                // In drag-look mode, distinguish a click from a right-drag on release.
                if (!dragLook || document.pointerLockElement === $('world')) {
                    e.preventDefault();
                    useArt('sweep');
                    return;
                }
                if (orbitPointer === null) sweepTap = {x:e.clientX,y:e.clientY};
            }
            if (document.pointerLockElement === $('world')) { if (e.button === 0) { shootHeld = true; shoot(); } return; }
            if (e.pointerType !== 'touch' && !touchDevice) {
                if (!dragLook) return captureMouse();
                if (e.button === 0 && depth > 0) {
                    $('world').setPointerCapture(e.pointerId);
                    shootHeld = true; shoot(); return;
                }
            }
            if (orbitPointer !== null) return;
            $('world').focus({ preventScroll: true }); orbitPointer = e.pointerId; orbitX = e.clientX; orbitY = e.clientY; $('world').setPointerCapture(e.pointerId);
        });
        $('world').addEventListener('pointermove', e => {
            if (document.pointerLockElement !== $('world') && orbitPointer === e.pointerId) {
                if (sweepTap && Math.hypot(e.clientX-sweepTap.x,e.clientY-sweepTap.y)>4) sweepTap=null;
                look((e.clientX - orbitX) * 2.5, (e.clientY - orbitY) * 2.5); orbitX = e.clientX; orbitY = e.clientY;
            }
        });
        const endOrbit = e => {
            if (orbitPointer !== e.pointerId) return;
            const tap = sweepTap && e.type==='pointerup' && e.button===2 &&
                Math.hypot(e.clientX-sweepTap.x,e.clientY-sweepTap.y)<=4;
            orbitPointer=null;
            sweepTap=null;
            if (tap && !pilot) useArt('sweep');
        };
        // Pressing a second mouse button generates no new pointerdown.
        $('world').addEventListener('mousedown', e => {
            if (!pilot && e.button===2 && (e.buttons & 1)) useArt('sweep');
        });
        document.addEventListener('mouseup', e => { if (e.button===0) shootHeld=false; });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(event => $('world').addEventListener(event, endOrbit));
        // These three surfaces consume touch input on pointerdown. End the
        // gesture there too. A drill or defeat can replace the pad with a
        // menu under the thumb before the browser synthesizes its click.
        for(const id of ['joystick','fire','world'])
            $(id).addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
        function stickMove(e) {
            const rect = $('joystick').getBoundingClientRect(), radius = rect.width * 0.31;
            let x = (e.clientX - rect.left - rect.width / 2) / radius, y = (e.clientY - rect.top - rect.height / 2) / radius;
            const magnitude = Math.hypot(x, y); if (magnitude > 1) { x /= magnitude; y /= magnitude; }
            stick = { x: Math.abs(x) < 0.12 ? 0 : x, y: Math.abs(y) < 0.12 ? 0 : y };
            $('stick').style.transform = `translate(${x * radius}px, ${y * radius}px)`;
        }
        $('joystick').addEventListener('pointerdown', e => { if (phase !== 'playing' || joystickPointer !== null) return; e.preventDefault(); joystickPointer = e.pointerId; $('joystick').setPointerCapture(e.pointerId); stickMove(e); });
        $('joystick').addEventListener('pointermove', e => { if (e.pointerId === joystickPointer) { e.preventDefault(); stickMove(e); } });
        const endStick = e => { if (e.pointerId === joystickPointer) { joystickPointer = null; stick = { x: 0, y: 0 }; $('stick').style.transform = ''; } };
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(event => $('joystick').addEventListener(event, endStick));
        // The fire thumb owns its own drag. Lifting the movement or look
        // finger must not release a held shot or redirect the next drag.
        const fire=$('fire');
        fire.addEventListener('pointerdown', e => {
            if (phase!=='playing' || !depth || pilot || firePointer!==null) return;
            e.preventDefault(); fire.setPointerCapture(e.pointerId);
            firePointer=e.pointerId; fireX=e.clientX; fireY=e.clientY;
            shoot();
        });
        fire.addEventListener('pointermove', e => {
            if (firePointer!==e.pointerId) return;
            look((e.clientX-fireX)*2.5,(e.clientY-fireY)*2.5);
            fireX=e.clientX;fireY=e.clientY;
        });
        const endFire=e=>{ if(firePointer===e.pointerId)firePointer=null; };
        for(const type of ['pointerup','pointercancel','lostpointercapture'])fire.addEventListener(type,endFire);
        fire.addEventListener('click',e=>{if(e.detail===0&&!pilot)shoot()});
        document.addEventListener('pointerup', e => { if (e.button === 0) shootHeld = false; });
        $('world').addEventListener('pointercancel', () => { shootHeld = false; });
        $('world').addEventListener('contextmenu', e => { if (phase === 'playing') e.preventDefault(); });
        $('world').addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The 3D view was interrupted. Reload to start a new maze.'); });
        for (const menu of [$('menu'), $('arts'), $('shop'), $('mapPanel'), $('dialogue')]) menu.addEventListener('keydown', e => {
            if (e.key !== 'Tab') return;
            const focusable = Array.from(menu.querySelectorAll('button, summary, a, input, [tabindex="0"]')).filter(el =>
                !el.closest('.hidden, [hidden], .takeScene .back, .takeScene .warehouse-link, .takeScene details') &&
                !el.disabled && (el.tagName === 'SUMMARY' || !el.closest('details:not([open])')));
            const first = focusable[0], last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });
        window.addEventListener('pagehide', () => { disposed = true; clearInput(); quietSound(); releaseMouse(); cancelAnimationFrame(frameId); });
        window.addEventListener('pageshow', e => { if (e.persisted) { disposed = false; lastTime = performance.now(); if (phase === 'playing') pause(); frameId = requestAnimationFrame(frame); } });
    }
    // A replay always runs locally in a fresh, temporary campaign. No
    // combat clock runs between the preview and the player's first input.
    let takeover=null,drill=null,drillAttempt=null;
    function leaveDrill(){
        releaseMirror();
        drill?.dispose();
        drill=drillAttempt=null;
    }
    function keepPlaying(){
        if(phase!=='drillEnd'||!(combat.health>0))return;
        leaveDrill();
        setPlaying();
    }
    function finishDrill(){
        phase='drillEnd';
        lastRender=-Infinity;
        clearInput();releaseMouse();quietSound();setCombatHud(false);
        for(const id of ['pause','spray','touchControls'])$(id).classList.add('hidden');
        drill.finish(drillAttempt.result,combat.health>0);
    }
    function launch(){
        const practice=params.has('drill')||params.has('approach');
        if(!playtest||(!params.has('take')&&!practice))return init();
        const spec=practice?window.FieldDrills?.parse(params):window.CampaignReplay?.parse(params);
        const button=$('play');
        button.disabled=true;
        $('resetProgress').classList.add('hidden');
        $('menuCopy').textContent='Replaying the expedition…';
        function unavailable(){
            $('menuCopy').textContent='This moment no longer matches the campaign. Open the viewer to choose a new one.';
            button.disabled=false;button.textContent=practice?'Practice list':'Campaign trials';
            button.onclick=()=>location.assign(practice?'jumps.html#drills':spec?CampaignReplay.viewer(spec):'campaign-trials.html');
        }
        if(!spec||!window.CampaignReplay)return unavailable();
        const progress=v=>{button.textContent='Floor '+spec.floor+' · '+Math.floor(v*100)+'%'};
        progress(0);
        CampaignReplay.seek(spec,progress,scene=>{
            if(disposed)return;
            if(spec.drill)drill=PracticeCard.create(scene,spec.drill,touchDevice,keepPlaying);
            takeover=drill?drill.reset():scene;
            init();
        },unavailable);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', launch, { once: true });
    else launch();
})();
