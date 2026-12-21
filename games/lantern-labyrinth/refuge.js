/* Build once on arrival in Bellwick, before the static architecture is batched. */
(function (root) {
    'use strict';
    function build(THREE, world, townWorld, highestDepth, surfaces) {
        if (!Number.isSafeInteger(highestDepth) || highestDepth < 2) return;

        const cube = new THREE.BoxGeometry(1, 1, 1);
        const material = color => new THREE.Color(color);
        const wood = material(0x573522), oak = material(0xaf7140), iron = material(0x2d3542);
        const brass = material(0xe3a042), light = material(0xffc35c);
        const solids = [], lights = [], apples = [];
        // Shape one dimpled apple for the whole stall. Keep the original
        // eight segments and the shelf contact at the south pole.
        function appleShape() {
            const apple = new THREE.SphereGeometry(0.145, 8, 6);
            const p = apple.attributes.position;
            for (let i = 0; i < p.count; i++) {
                const y = p.getY(i) / 0.145;
                const width = 1 + 0.09 * y;
                const dimple = 0.044 * Math.max(0, y) ** 18;
                p.setXYZ(i, p.getX(i) * width, 0.145 * y - dimple, p.getZ(i) * width);
            }
            apple.computeVertexNormals();
            return apple;
        }
        function box(parent, finish, x, y, z, w, h, d) {
            const part = new THREE.Object3D();
            part.position.set(x, y, z).add(parent.position);
            part.scale.set(w, h, d);
            (finish === light ? lights : solids).push({ part, finish });
            return part;
        }
        // All projects are static. Preserve individual tints and the separate
        // shadow flags for timber, lamp glass and fruit in three draws.
        function bake(parts, shape, surface, cast, receive) {
            const batch = new THREE.InstancedMesh(shape, surface, parts.length);
            batch.castShadow = cast;
            batch.receiveShadow = receive;
            parts.forEach(({ part, finish }, index) => {
                part.updateMatrix();
                batch.setMatrixAt(index, part.matrix);
                batch.setColorAt(index, finish);
            });
            batch.name = 'Bellwick · refuge projects';
            world.add(batch);
        }
        function finishProjects() {
            const painted = new THREE.MeshStandardMaterial({ roughness: 0.9 });
            bake(solids, cube, painted, true, true);
            bake(lights, cube, new THREE.MeshBasicMaterial({ toneMapped: false }), false, true);
            if (apples.length) bake(apples, appleShape(), painted, false, false);
        }
        function place(name, x, z) {
            const group = new THREE.Group();
            group.name = name;
            group.position.set(x, 0, z);
            world.add(group);
            return group;
        }
        // Only solid footprints block movement. Leave the space beneath eaves open.
        function solid(x, z, w, h, d) {
            townWorld.boxes.push({ kind: 'refuge', x, y: h / 2, z, w, h, d });
        }
        function lamp(parent, x, y, z) {
            box(parent, light, x, y, z, 0.4, 0.56, 0.4);
            for (const sign of [-1, 1]) {
                box(parent, brass, x, y + sign * 0.31, z, 0.51, 0.07, 0.51);
                for (const side of [-1, 1]) {
                    box(parent, iron, x + sign * 0.2, y, z + side * 0.2, 0.045, 0.56, 0.045);
                }
            }
            box(parent, iron, x, y + 0.4, z, 0.42, 0.12, 0.42);
            box(parent, brass, x, y + 0.49, z, 0.14, 0.13, 0.14).rotation.y = Math.PI / 4;
        }
        for (const x of [20.4, 24.4]) for (const z of [13.8, 18.4, 24.8]) {
            const post = place('Square lantern', x, z);
            box(post, iron, 0, 0.18, 0, 0.42, 0.36, 0.42);
            box(post, wood, 0, 1.1, 0, 0.19, 2, 0.19);
            for (const y of [0.36, 1.95]) box(post, brass, 0, y, 0, 0.27, 0.09, 0.27);
            lamp(post, 0, 2.44, 0);
            solid(x, z, 0.42, 3, 0.42);
        }
        if (highestDepth < 5) return finishProjects();

        const forge = place('Bram’s forge', 16.6, 10);
        solid(16.6, 10, 2.2, 2.4, 1.35);
        const brick = material(0x31191a), clinker=material(0x130d13), band=material(0x191621);
        const tile=[0x904333,0x71332a,0x883329,0x673028,0x974534].map(material);
        box(forge, brick, 0, 0.46, 0, 2.2, 0.92, 1.35);
        box(forge, iron, 0, 0.98, 0, 2.32, 0.12, 1.45);
        box(forge, iron, 0, 1.53, -0.52, 2, 1.06, 0.26);
        // Stagger the joints. These are part of the existing instance
        // batch, including the soot-dark brickwork inside the firebox.
        function course(y,z,width,count,offset){
            const span=width/count;
            for(let j=0;j<count+offset;j++){
                const edge=offset&&(j===0||j===count);
                const x=edge?(j===0?-1:1)*(width/2-span*.25):span*(j+.5-offset*.5-count*.5);
                const shade=tile[(j+Math.round(y*17))%tile.length];
                box(forge,shade,x,y,z,(edge ? .5 : 1)*span-.015,.192,.032);
            }
        }
        for(let row=0;row<4;row++)course(.133+row*.219,.68,2.2,5,row%2);
        for (const side of [-1, 1]) {
            box(forge, brick, side * 0.9, 1.55, -0.06, 0.35, 1.06, 1.2);
            for(let i=0;i<5;i++){
                const y=1.144+i*.203;
                box(forge,tile[(i*2+side+2)%5],side*.898,y,.551,.342,.183,.066);
                box(forge,tile[(i*3+side+2)%5],side*1.077,y,-.06,.042,.183,1.18);
                box(forge,i%2?tile[1]:tile[3],side*.72,y,.094,.038,.186,.906);
            }
            for(const y of [1.104,1.972]){
                box(forge,band,side*.904,y,.582,.389,.09,.08);
                for(const x of [.79,1.009])box(forge,brass,side*x,y,.634,.039,.039,.03).rotation.z=.785;
            }
            box(forge, wood, side * 0.26, 1.18, 0.12, 0.95, 0.14, 0.18).rotation.y = side * 0.36;
        }
        const inn=typeof module==='object'&&module.exports?require('./inn'):root.BellwickInn;
        if(inn?.forgeFire)forge.add(inn.forgeFire(THREE,surfaces?.clock));
        box(forge,clinker,0,1.578,-.369,1.41,.96,.054);
        box(forge,clinker,0,1.078,.192,1.452,.053,.97);
        for(let j=-4;j<=4;j++){
            box(forge,j%2?clinker:band,j*.149,1.154,.339,.172,.131,.33).rotation.y=j*.28;
            if(j%2===0)box(forge,light,j*.15,1.179,.481,.073,.022,.041).rotation.z=-j*.122;
        }
        for (const side of [-1,1]){
            box(forge,band,side*.572,1.206,.522,.073,.405,.068);
            box(forge,brass,side*.572,1.394,.522,.096,.096,.096).rotation.z=.785;
        }
        for(const y of [1.117,1.26])box(forge,band,0,y,.544,1.24,.048,.047);
        box(forge,band,0,2.092,-.045,2.33,.155,1.391);
        box(forge,brass,0,2.133,.656,2.31,.027,.026);
        for(let j=-5;j<=5;j++)box(forge,j?iron:brass,j*.202,2.066,.654,.059,.059,.04).rotation.z=.785;
        for (let i = 0; i < 5; i++) {
            box(forge, i ? tile[i] : iron, 0, 2.196 + i * 0.18, -0.07, 2.3 - i * 0.37, 0.19, 1.35 - i * 0.14);
        }
        box(forge, tile[3], 0, 3.67, -0.07, 0.7, 1.45, 0.7);
        for(const y of [3.116,4.251])box(forge,band,0,y,-.07,.748,.075,.748);
        box(forge, iron, 0, 4.41, -0.07, 0.9, 0.18, 0.9);
        if (highestDepth < 10) return finishProjects();

        const teal = material(0x287870), linen = material(0xffdfaa);
        const stall = place('Apple market', 27.6, 17);
        solid(27.6, 17, 3.62, 1.22, 1.48);
        box(stall, wood, 0, 0.47, 0, 3.55, 0.94, 1.46);
        for (let i = -4; i <= 4; i++) {
            const cloth = i % 2 ? linen : teal;
            box(stall, oak, i * 0.39, 0.46, 0.74, 0.37, 0.88, 0.05);
            box(stall, cloth, i * 0.45, 2.56, 0, 0.45, 0.08, 2.45).rotation.x = 0.21;
            box(stall, cloth, i * 0.45, 2.19, 1.18, 0.45, 0.26, 0.07);
        }
        for (const side of [-1, 1]) {
            const x = side * 1.71;
            box(stall, wood, x, 1.39, -0.53, 0.16, 2.78, 0.16);
            solid(27.6 + x, 16.47, 0.16, 2.78, 0.16);
            box(stall, oak, x, 2.15, 0.02, 0.11, 1.48, 0.11).rotation.x = 0.86;
        }
        box(stall, oak, 0, 0.99, 0, 3.68, 0.11, 1.6);
        box(stall, wood, 0, 1.12, 0.69, 3.54, 0.14, 0.08);
        const red = material(0xc63a2a);
        const skins = [0xd73327, 0xf64a32, 0xce2434, 0xffb738, 0xee7e2a, 0xff9536]
            .map(color => material(color).convertSRGBToLinear());
        const stems = stall.userData.stems = [];
        // Keep the gap in front of Ada clear when she offers her apple.
        const leafy = [-5, -3, 0, 2, 5];
        for (let i = -5; i <= 5; i++) for (let j = 0; j < 3; j++) {
            const fruit = new THREE.Object3D();
            const phase = i * 2.37 + j * 1.89;
            const top = j === 2, tilt = Math.sin(phase);
            fruit.scale.set(0.91 + 0.037 * tilt, 0.93 + 0.055 * Math.cos(phase), 0.927 - 0.031 * tilt);
            fruit.rotation.set(tilt * 0.129, phase, 0.186 * Math.cos(phase));
            fruit.position.set(i * 0.28 + (top ? 0.066 : 0) + 0.009 * tilt,
                (top ? 1.254 : 1.045) + 0.145 * fruit.scale.y,
                [0.1, 0.38, 0.246][j] + 0.009 * Math.cos(phase));
            // Pass local crown points to the stall painter. The stems
            // and leaves can share that mesh instead of another batch.
            if (top && leafy.includes(i)) {
                fruit.updateMatrix();
                stems.push(new THREE.Vector3(0, 0.088, 0).applyMatrix4(fruit.matrix));
            }
            fruit.position.add(stall.position);
            const tint = (i < 1 ? 0 : 3) + (i + 5 + j * 2) % 3;
            apples.push({ part: fruit, finish: skins[tint] });
        }
        if (highestDepth < 15) return finishProjects();

        // Open timber shelter. The aisle runs west to the square between two cots.
        const start = solids.length;
        const shelter = place('The refuge', 28.8, 24.9);
        const stain = hex => material(hex).convertSRGBToLinear().multiplyScalar(1.38);
        const plaster = stain(0xf5d4aa), pine = stain(0x244b53), cedar = stain(0x89503c);
        const post = stain(0x6e4140), trim = stain(0xab6d48), verdigris = stain(0x246361), clay = stain(0xb26046);
        box(shelter, plaster, 1.45, 1.14, 0, 0.14, 2.28, 4.6);
        solid(30.25, 24.9, 0.14, 2.28, 4.6);
        // The far wall faces the Yard. Tuck the ends of its boards under
        // the two pitched rafters. The porch stays open above Kit's map.
        for (let i = 0; i < 8; i++) {
            box(shelter, i % 2 ? trim : cedar, 1.45, 2.39 + i * 0.13, 0, 0.14, 0.132, 4.48 - i * 0.55);
        }
        for (const side of [-1, 1]) {
            const x = side * 1.44;
            box(shelter, post, x, 2.31, 0, 0.24, 0.17, 4.82);
            box(shelter, post, x, 2.86, 0, 0.17, 1.10, 0.16);
            box(shelter, brass, x, 2.48, 0, 0.20, 0.08, 0.19);
            for (const edge of [-1, 1]) {
                box(shelter, post, x, 2.84, edge * 1.14, 0.23, 0.18, 2.58).rotation.x = edge * 0.43;
            }
        }
        // Two warm lights over the two beds. Each pane reaches through
        // the plaster, leaving room for the river tapestry between them.
        for (const z of [-1.43, 1.43]) {
            box(shelter, post, 1.45, 1.43, z, 0.168, 1.07, 0.99);
            box(shelter, light, 1.45, 1.44, z, 0.183, 0.86, 0.80);
            box(shelter, post, 1.45, 1.44, z, 0.20, 0.93, 0.057);
            box(shelter, post, 1.45, 1.57, z, 0.21, 0.06, 0.91);
            box(shelter, pine, 1.55, 1.96, z, 0.14, 0.12, 1.13);
            box(shelter, trim, 1.55, 0.94, z, 0.17, 0.12, 1.12);
            for (const edge of [-1, 1]) {
                box(shelter, clay, 1.552, 1.44, z + edge * 0.503, 0.09, 0.9, 0.16);
                box(shelter, brass, 1.56, 1.29, z + edge * 0.503, 0.10, 0.08, 0.17);
            }
        }
        for (let i = -5; i <= 5; i++) box(shelter, i % 2 ? pine : verdigris, 1.54, 0.425, i * 0.398, 0.06, 0.58, 0.392);
        box(shelter, post, 1.54, 0.12, 0, 0.12, 0.24, 4.61);
        box(shelter, trim, 1.54, 0.726, 0, 0.09, 0.095, 4.58);
        // Ada's little paper boat, painted on the sign between the panes.
        box(shelter, brass, 1.54, 1.47, 0, 0.064, 0.934, 0.934).rotation.x = Math.PI / 4;
        box(shelter, pine, 1.563, 1.47, 0, 0.048, 0.841, 0.841).rotation.x = Math.PI / 4;
        box(shelter, linen, 1.597, 1.376, 0, 0.033, 0.122, 0.41);
        box(shelter, light, 1.60, 1.533, 0, 0.043, 0.225, 0.225).rotation.x = Math.PI / 4;
        box(shelter, verdigris, 1.60, 1.235, 0.024, 0.042, 0.032, 0.49);
        box(shelter, verdigris, 1.60, 1.167, -0.047, 0.042, 0.024, 0.26);
        for (const side of [-1, 1]) {
            const z = side * 2.2;
            box(shelter, linen, 1.602, 1.444, side * 0.259, 0.039, 0.108, 0.24).rotation.x = -side * 0.68;
            box(shelter, post, 1.45, 1.18, z, 0.245, 2.36, 0.19);
            box(shelter, post, 1.54, 1.142, side * 0.754, 0.126, 2.283, 0.116);
            box(shelter, brass, 1.54, 2.063, side * 0.754, 0.143, 0.082, 0.124);
            box(shelter, post, 0, 0.16, z, 2.86, 0.235, 0.112);
            box(shelter, trim, 0, 0.73, z, 2.83, 0.102, 0.099);
            // A strip cut from the same teal quilt as the bed beneath it.
            box(shelter, verdigris, 0, 1.694, side * 2.245, 0.67, 1.29, 0.052);
            box(shelter, verdigris, 0, 1.064, side * 2.243, 0.47, 0.47, 0.046).rotation.z = Math.PI / 4;
            box(shelter, brass, 0, 1.59, side * 2.267, 0.334, 0.334, 0.037).rotation.z = Math.PI / 4;
            box(shelter, pine, 0, 1.59, side * 2.289, 0.18, 0.18, 0.031).rotation.z = Math.PI / 4;
            for (const y of [1.204, 2.047]) box(shelter, linen, 0, y, side * 2.27, 0.667, 0.041, 0.027);
            for (const end of [-1, 1]) {
                box(shelter, post, end * 0.978, 1.867, z, 0.108, 1.203, 0.111).rotation.z = end * 0.8;
            }
            box(shelter, wood, -1.4, 1.24, z, 0.18, 2.48, 0.18);
            solid(27.4, 24.9 + z, 0.18, 2.48, 0.18);
            box(shelter, plaster, 0, 1.16, z, 2.8, 2.32, 0.06);
            solid(28.8, 24.9 + z, 2.8, 2.32, 0.06);
            box(shelter, teal, 0, 2.87, side * 1.23, 3.65, 0.12, 2.75).rotation.x = side * 0.43;
            box(shelter, wood, 0, 2.34, z, 3.54, 0.18, 0.18);
            box(shelter, oak, -1.8, 2.85, side * 1.23, 0.12, 0.19, 2.79).rotation.x = side * 0.43;
            box(shelter, cedar, 1.8, 2.85, side * 1.23, 0.12, 0.19, 2.79).rotation.x = side * 0.43;
            box(shelter, brass, 1.87, 2.86, side * 1.23, 0.03, 0.05, 2.77).rotation.x = side * 0.43;
            const cot = side * 1.34;
            box(shelter, wood, 0, 0.28, cot, 2.35, 0.56, 1.12);
            box(shelter, linen, 0, 0.61, cot, 2.3, 0.13, 1.08);
            box(shelter, red, -0.4, 0.65, cot, 1.53, 0.1, 1.13);
            box(shelter, linen, 0.79, 0.73, cot, 0.46, 0.15, 0.9);
            solid(28.8, 24.9 + cot, 2.35, 0.8, 1.12);
        }
        box(shelter, wood, 0, 3.44, 0, 3.84, 0.15, 0.17);
        lamp(shelter, -1.72, 2.89, 0);
        if (surfaces) {
            // Read the town's existing textures. Only the new frame and
            // plaster share these two batches. Keep lamps and cloth flat.
            const wall = [], frame = [];
            const stains = new Set([wood, oak, post, trim, pine, cedar, clay, verdigris]);
            for (const item of solids.splice(start)) {
                if (item.finish === plaster) wall.push(item);
                else if (stains.has(item.finish)) {
                    // Run the grain along the member without moving its ends.
                    const { part } = item, { x, y, z } = part.scale;
                    if (x > y && x >= z) {
                        part.rotateZ(Math.PI / 2);
                        part.scale.set(y, x, z);
                    } else if (z > y) {
                        part.rotateX(Math.PI / 2);
                        part.scale.set(x, z, y);
                    }
                    frame.push(item);
                } else solids.push(item);
            }
            const timber = new THREE.BoxGeometry(1, 1, 1);
            const uv = timber.attributes.uv;
            // The oak map contains eight planks. Each beam gets one.
            for (let i = 0; i < uv.count; i++) {
                uv.setXY(i, 0.014 + 0.102 * uv.getX(i), 0.29 + 0.46 * uv.getY(i));
            }
            const oiledWood = new THREE.MeshStandardMaterial({ roughness: 0.94, map: surfaces.woodTexture });
            bake(frame, timber, oiledWood, true, true);
            // Cool the plaster beneath the projecting eaves, even with
            // dynamic shadows off. The lamps retain their own warm glass.
            const panel = new THREE.BoxGeometry(1, 1, 1, 1, 5, 1);
            const pos = panel.attributes.position, wash = [];
            for (let i = 0; i < pos.count; i++) {
                const shade = Math.max(0, (pos.getY(i) - 0.21) / 0.29);
                wash.push(1 - 0.62 * shade, 1 - 0.54 * shade, 1 - 0.34 * shade);
            }
            panel.setAttribute('color', new THREE.Float32BufferAttribute(wash, 3));
            const lime = new THREE.MeshStandardMaterial({ roughness: 0.95, map: surfaces.plasterTexture, vertexColors: true });
            bake(wall, panel, surfaces.townWash(lime), true, true);
        }
        finishProjects();
    }
    const api = { build };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.Refuge = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
