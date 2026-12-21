/* Bellwick residents. Positions and sizes are in world units. */
(function (root) {
    'use strict';
    const residents = [
        { id: 'guide', x: 23.85, z: 27.2, yaw: -1.17, scale: 1, coat: 0x128d87, trim: 0xffb72c, hair: 0x8c3521, skin: 0xf4aa78 },
        { id: 'smith', x: 17.4, z: 15.8, yaw: 0.75, scale: 1.08, coat: 0x52414c, trim: 0xeb692e, hair: 0x43211a, skin: 0xb86b46 },
        { id: 'keeper', x: 19.1, z: 30.9, yaw: -0.64, scale: 0.95, coat: 0xb33448, trim: 0xffdc99, hair: 0xe8d6bf, skin: 0xe59770 },
        { id: 'rowan', x: 25.6, z: 9.6, yaw: -0.83, at: 5, scale: 1.02, coat: 0x374797, trim: 0xffc754, hair: 0xa64120, skin: 0xe3a576 },
        { x: 27.8, z: 21.3, yaw: -0.6, at: 10, scale: 0.96, coat: 0x566c36, trim: 0x84dad0, hair: 0x372838, skin: 0xad684a },
        { x: 26.6, z: 22.8, yaw: 2.46, at: 15, scale: 1.05, coat: 0x833f61, trim: 0xf9954f, hair: 0xe4ad52, skin: 0xffc896 }
    ];

    // These lanes leave room at doors, lanterns and project viewpoints.
    // A trip runs in reverse after the stop. Even a
    // half-finished town uses these same lanes, so building never strands an NPC.
    const hill = [[18.9,32.15],[19.1,33.7],[21,36.5],[27.2,39.8],[31,43],[34.6,46.4]];
    const loom = [[18.8,12.18],[22,11.65],[25.7,11.48]];
    const arch = [[26.8,28.43],[30.9,28.32],[33.2,26.4],[35.4,23.85],[39.65,23.45]];
    const river = [[27.1,8.67],[32,8.67],[40.5,10.13],[49.4,13.48],[49.82,17.2],[48.94,19.42]];
    // Keys are the saved project codes (floor index * 2 + choice).
    // Outbound and return lines describe the job you can actually see.
    const jobs = [
        {
            guide: {
                path:[[21.5,26.48],[19.98,25.79]], face:-2.15,
                out:'Tansy drew a blue cup on my map. I’m checking the path to the cistern.',
                back:'A cup for every tap. Even Tansy’s smallest guest can find water now.'
            },
            keeper: {
                path:[[18.35,28.32],[17.5,26.78]], face:-3.09,
                out:'Kit walks the new water route without breakfast. This loaf’s for her.',
                back:'The cistern fills my jug in six heartbeats. I used to lose a morning.'
            }
        }, {
            guide: {
                // Check the flour run from the bank, beside the wheel.
                // Standing in front would hide the miner from the tour.
                path:[[21.41,26.86],[20.46,25.9]], face:-2.01,
                out:'Tansy wants the shortest flour run. I’ll time it from the wheel.',
                back:'Six fewer steps to Tansy’s door. That matters with flour on your back.'
            },
            keeper: {
                path:[[18.48,28.53],[17.65,27.03]], face:-3.05,
                out:'Those two miners took the dawn shift. I’ll trade them hot bread for the first sack.',
                back:'Warm flour in my basket. Kit says my footprints go all the way home.'
            }
        }, {
            keeper: {
                path:[...hill,[35.82,46.4]], face:2.44,
                out:'A hot loaf for the hands tending Bram’s screw. They’ve kept our barley green.',
                back:'Look at those fat grains. I promised Bram’s smallest apprentice the first bun.'
            }
        }, {
            keeper: {
                path:[...hill,[38.97,46.4]], face:-2.77,
                out:'The traders want all the best pears. I’ve brought lunch to bargain with.',
                back:'Little pears for the inn. Kit saves the pips to plant.'
            }
        }, {
            smith: {
                path:[...loom,[27.06,11.04]], face:1.71,
                out:'The weavers want their own stamp. I cut this one from a piece of the old loom.',
                back:'It takes a clean mark. Even Tansy’s oven cloths will say who made them.'
            }
        }, {
            smith: {
                path:[...loom,[26.91,11.57]], face:1.91,
                out:'Kit says a guild needs a seal. I’ll let the youngest apprentice strike it.',
                back:'A crooked seal? That’s my apprentice’s first hammer blow. I kept it.'
            }
        }, {
            guide: {
                path:[...arch,[42.32,26.36],[46,26.36]], face:.08,
                out:'Children are racing across the new bridge. I’ll mark the safe way home.',
                back:'I drew a star at the far rail. The children can race to it and back.'
            }
        }, {
            guide: {
                path:[...arch,[41.85,25.8]], face:.45,
                out:'Tansy’s milk cart can’t afford the toll. I’ll find her a wagon to share.',
                back:'One cart for cream and eggs. Two farmers keep their change.'
            }
        }, {
            rowan: {
                path:[...river,[46.69,19.68]], face:-2.58,
                out:'Mum wrote a bell tune in the margin of a book. I promised Kit I’d find it.',
                back:'Just two notes. The reader says our family rang them for every homecoming.'
            }
        }, {
            rowan: {
                path:[...river,[47.41,19.94]], face:-2.91,
                out:'Six new neighbors. I promised to teach them the two bells for home.',
                back:'One child rang my bell so softly I bent down to hear it. She asked me to stay.'
            }
        }
    ];

    // Milestone visits have their own keys. Project codes 10 and up
    // already belong to the later district surveys in saved villages.
    const pastCrumb=[[26.13,26.49],[26.81,25.6]];
    const visits={
        market:{guide:{path:[...pastCrumb,[26.78,24.73],[25.93,23.35],[25.91,20.1],[26.33,18.65]],face:2.81}},
        refuge:{guide:{path:[...pastCrumb,[27.1,24.73]],face:2.11}}
    };

    // The meadow is baked before any work may be commissioned. Leave a
    // boot-width track through the flower beds for each possible delivery.
    const lanes = [];
    for (const round of [...jobs,...Object.values(visits)]) for (const [id,{path}] of Object.entries(round)) {
        let {x,z} = residents.find(p=>p.id===id);
        for (const [u,v] of path) {
            const dx=u-x, dz=v-z;
            lanes.push({x,z,dx,dz,length2:dx*dx+dz*dz, minX:Math.min(x,u)-.42,maxX:Math.max(x,u)+.42});
            x=u; z=v;
        }
    }
    function onPath(x,z) {
        for (const lane of lanes) {
            if (x<lane.minX || x>lane.maxX) continue;
            const u=x-lane.x,v=z-lane.z;
            const t=Math.max(0,Math.min(1,(u*lane.dx+v*lane.dz)/lane.length2));
            if ((u-t*lane.dx)**2+(v-t*lane.dz)**2 < .42**2) return true;
        }
        return false;
    }

    // Bake the model's little details into a single vertex-colored mesh for each
    // moving part. Only these final buffers go to the renderer and clearWorld.
    function sculptor(T) {
        const material = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
        const cube = new T.BoxGeometry(), oval = new T.SphereGeometry(1, 10, 7);
        const detail = new T.SphereGeometry(1, 10, 5);
        const point = new T.Vector3(), rgb = new T.Color(), rotation = new T.Euler();
        let xyz = [], colors = [], indices = [];
        function add(shape, color, x, y, z, w, h, d, tilt = 0, pitch = 0) {
            const offset = xyz.length / 3;
            rgb.setHex(color).convertSRGBToLinear();
            rotation.set(pitch, 0, tilt);
            for (let i = 0; i < shape.attributes.position.count; i++) {
                point.fromBufferAttribute(shape.attributes.position, i);
                point.set(point.x * w, point.y * h, point.z * d).applyEuler(rotation);
                xyz.push(point.x + x, point.y + y, point.z + z);
                colors.push(rgb.r, rgb.g, rgb.b);
            }
            for (const i of shape.index.array) indices.push(i + offset);
        }
        function finish(parent, x = 0, y = 0, z = 0) {
            const geo = new T.BufferGeometry();
            geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
            geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
            geo.setIndex(indices); geo.computeVertexNormals();
            const mesh = new T.Mesh(geo, material);
            mesh.position.set(x, y, z); mesh.castShadow = true;
            parent.add(mesh);
            xyz = []; colors = []; indices = [];
            return mesh;
        }
        // The quilt follows Kit on the road. One draw range can remove the
        // bedroll from the coat as soon as she has a room of her own.
        function bedroll() {
            const count = indices.length;
            const roll = new T.CylinderGeometry(1,1,1,10,1,true);
            const end = new T.CylinderGeometry(1,1,1,10);
            const band=(color,x,w,r,cap=false)=>add(cap?end:roll,color,x,.278,-.278,r,w,r,Math.PI/2);
            band(0xe69761,0,.658,.145);
            // The river ward's quilt pattern, wrapped over the back.
            for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
                const a=j*.597, color=i===1&&j===-1 ? 0x613435 : (i+j)%2 ? 0xffe7be : 0xbe473b;
                add(cube,color,i*.092,.278+.145*Math.sin(a),-.278-.145*Math.cos(a),.087,.082,.008,0,a);
            }
            for(const side of [-1,1]){
                band(0xffe3a7,side*.286,.069,.148);
                band(0xb43938,side*.258,.024,.15);
                band(0x6b342c,side*.182,.041,.154);
                band(0x993938,side*.326,.027,.147,true);
                band(0xffd39e,side*.34,.01,.118,true);
                band(0xb43938,side*.349,.011,.075,true);
                band(0x6b342c,side*.355,.009,.033,true);
                add(cube,0xffbf5e,side*.182,.263,-.43,.056,.069,.016);
                add(cube,0x763839,side*.182,.263,-.442,.029,.032,.01);
            }
            roll.dispose(); end.dispose();
            return count;
        }
        // Keep the features at the end of the head buffer. Only a new
        // expression uploads those vertices. Blinks leave the smile intact.
        function portrait(parent, brow, iris) {
            const first=xyz.length,base=indices.length;
            const spot=(...a)=>add(detail,...a);
            // Tapered paint strokes follow the same ellipsoid as the face,
            // so a broad smile still reads from a three-quarter view.
            function stroke(ink,x,y,w,h,slope,curve){
                rgb.setHex(ink).convertSRGBToLinear();
                for(let i=0;i<=8;i++){
                    const u=i/4-1,a=x+u*w,k=xyz.length/3;
                    for(const side of [-1,1]){
                        const b=y+slope*u*w+curve*(u*u-.35)+side*h*(1-.68*u**4);
                        const z=.038+.214*Math.sqrt(1-(a/.233)**2-((b+.012)/.244)**2);
                        xyz.push(a,b,z);
                        colors.push(rgb.r,rgb.g,rgb.b);
                    }
                    if(i)indices.push(k-2,k,k-1,k-1,k,k+1);
                }
            }
            function pose(open,arch,slant,smile) {
                xyz.length=colors.length=first;
                indices.length=base;
                for(const side of [-1,1]) {
                    const x=.089*side, lid=.006+.043*open;
                    spot(0x352234,x,0,.227,.048,lid,.022,-side*.06);
                    spot(0xffeed5,x,-.002,.212+.026*open,.041,.041*open,.022);
                    spot(iris,x*.944,-.003,.212+.039*open,.03,.039*open,.017);
                    spot(0x241928,x*.944,-.004,.212+.048*open,.021,.03*open,.014);
                    spot(0xfff5d2,x*.944-.008,.011*open,.213+.06*open,.01,.013*open,.005);
                }
                if(open>=.6){
                    for(const side of [-1,1])stroke(brow,side*.094,arch,.047,.011,side*slant,-.008);
                    stroke(0x792f2e,0,-.104,.055,.008,0,smile);
                }
                return new Float32Array(xyz.slice(first));
            }
            const blink=pose(.05,0,0,0),half=pose(.51,0,0,0);
            const moods={
                worried:pose(.84,.073,-.32,-.016),
                expectant:pose(1,.077,-.13,.006),
                glad:pose(.86,.073,.01,.025),
                busy:pose(.85,.065,.08,.007)
            };
            const head=finish(parent,0,.711),p=head.geometry.attributes.position;
            p.setUsage(T.DynamicDrawUsage);
            let last=moods.busy,cover=null;
            function express(mood,lid) {
                const eye=lid===2?blink:lid===1?half:null;
                const state=moods[mood];
                if(last===state&&cover===eye)return;
                last=state;cover=eye;
                p.array.set(state,first);
                if(eye)p.array.set(eye,first);
                p.updateRange.offset=first;p.updateRange.count=state.length;
                p.needsUpdate=true;
            }
            return {head,express};
        }
        return {
            box: (...a) => add(cube, ...a),
            ball: (...a) => add(oval, ...a),
            flare: (color, y, top, bottom, h, depth = 0.78) =>
                add(new T.CylinderGeometry(top, bottom, h, 12), color, 0, y, 0, 1, 1, depth),
            finish, bedroll, portrait
        };
    }

    // Tansy brings bread and trades it for local produce. The basket and
    // its load share one draw. Hidden loads remain in the disposable tree.
    function baskets(art, torso) {
        const { box, ball, flare, finish } = art;
        const items = [];
        for (const name of ['Fresh loaves','Cistern jug','Sack of flour','Ripe barley','Orchard pears']) {
            flare(0x87412b, 0, 0.225, 0.16, 0.14);
            flare(0xeaa65c, 0.06, 0.235, 0.235, 0.03);
            if (name === 'Fresh loaves') {
                for (const side of [-1, 1]) {
                    ball(0xd5853b, side * 0.087, 0.087, 0, 0.081, 0.079, 0.146);
                    for (let i = -1; i <= 1; i++) box(0xffd48d, side * 0.087, 0.156, i * 0.049, 0.073, 0.011, 0.015);
                }
            } else if (name === 'Cistern jug') {
                ball(0x1d918e,0,.154,0,.139,.154,.129);
                flare(0x2ac9c5,.291,.063,.086,.082,1);
                flare(0xffdc92,.34,.08,.074,.031,1);
                ball(0x298383,.124,.231,0,.063,.089,.031);
            } else if (name === 'Sack of flour') {
                ball(0xffedc5,0,.153,0,.178,.155,.13);
                flare(0x9a4e35,.293,.055,.076,.034);
                flare(0xffedc5,.337,.098,.042,.061);
            } else if (name === 'Ripe barley') {
                for (let i=-2;i<=2;i++) {
                    box(0xc29c45,i*.064,.183,0,.016,.316,.02,-i*.135);
                    ball(0xffcb54,i*.09,.301-(i%2)*.04,0,.044,.099,.054,-i*.135);
                }
            } else {
                for (const [x,z] of [[-.118,0],[0,.076],[0,-.076],[.118,0]]) {
                    ball(0xc6d948,x,.124,z,.078,.084,.078);
                    ball(0xe2df72,x,.184,z,.053,.081,.053);
                    ball(0x577d39,x+.024,.253,z,.046,.02,.024,.55);
                }
            }
            const item = finish(torso,0,.18,.416);
            item.name = name;
            item.visible = !items.length;
            items.push(item);
        }
        return items;
    }

    function workpiece(art, torso, id) {
        const { box, ball, flare, finish } = art;
        if (id === 'guide') {
            box(0xffedbf, 0, 0, 0, 0.42, 0.016, 0.24);
            for (const side of [-1, 1]) box(0xe7b775, side * 0.205, 0, 0, 0.031, 0.034, 0.26);
            for (let i = -2; i <= 2; i++) box(0x327c77, i * 0.055, 0.01, Math.sin(i) * 0.046, 0.043, 0.007, 0.024);
            ball(0xc34929, 0.14, 0.013, 0.056, 0.026, 0.01, 0.026);
        } else if (id === 'smith') {
            flare(0xc07035, 0, 0.145, 0.154, 0.052, 1);
            flare(0xffcb61, 0.036, 0.128, 0.144, 0.027, 1);
            ball(0x25767b, 0, 0.05, 0, 0.076, 0.032, 0.076);
        } else if (id === 'rowan') {
            flare(0xcb7832, 0.049, 0.079, 0.132, 0.139, 1);
            flare(0xffda70, -0.018, 0.135, 0.147, 0.031, 1);
            ball(0xffda70, 0, 0.14, 0, 0.034, 0.055, 0.034);
            ball(0x7a3824, 0, -0.041, 0, 0.036, 0.036, 0.036);
        } else return null;
        const item = finish(torso, 0, 0.18, 0.416);
        item.name = { guide: 'Route map', smith: 'Brass medallion', rowan: 'Handbell' }[id];
        return item;
    }

    function model(T, world, art, person) {
        const { box, ball, flare, finish } = art;
        const { id, x, z, yaw, scale, skin, hair, coat, trim } = person;
        const smith = id === 'smith', guide = id === 'guide', keeper = id === 'keeper', rowan = id === 'rowan';
        const boot = 0x402530, leather = 0x83462b, gold = 0xffc558, ivory = 0xffedd4;
        const group = new T.Group();
        group.position.set(x, 0.018, z);
        group.rotation.y = yaw;
        group.scale.set(scale * (smith ? 1.24 : 1), scale, scale);
        group.name = id || 'traveler';
        world.add(group);
        const legs = [];
        for (const side of [-1, 1]) {
            const leg = side * 0.126;
            ball(boot, leg, 0.093, 0.05, 0.108, 0.096, 0.18);
            box(boot, leg, 0.15, 0, 0.16, 0.24, 0.18);
            box(leather, leg, 0.265, 0, 0.18, 0.075, 0.195);
            box(0x283049, leg, 0.46, 0, 0.168, 0.41, 0.185);
            if (id) {
                const hip = finish(group,0,.65);
                hip.geometry.translate(0,-.65,0);
                legs.push(hip);
            }
        }
        const hem = keeper || rowan ? 0.16 : 0.55, skirt = keeper || rowan ? 0.36 : 0.286;
        const waist = id ? .813 : 0;
        flare(coat, (hem + 0.86) / 2 - waist, 0.2, skirt, 0.86 - hem);
        flare(trim, hem + 0.024 - waist, skirt, skirt + 0.006, 0.045);
        if (!id) finish(group);

        // The waist is the breathing pivot. Belts and straps move with it.
        flare(coat, 0.21, 0.28, 0.215, 0.45);
        flare(boot, 0.02, 0.234, 0.234, 0.087);
        box(gold, 0, 0.02, 0.183, 0.108, 0.068, 0.018);
        if (keeper || smith) {
            const apron = keeper ? ivory : leather;
            box(apron, 0, 0.22, 0.192, 0.32, 0.36, 0.037, 0, 0.095);
            box(apron, 0, -0.122, 0.226, 0.4, 0.32, 0.032, 0, -0.19);
            box(trim, 0, -0.249, 0.272, 0.392, 0.026, 0.022);
            for (const side of [-1, 1]) {
                box(apron, side * 0.148, 0.37, 0.181, 0.044, 0.16, 0.036, -side * 0.28);
                ball(gold, side * 0.14, 0.312, 0.225, 0.02, 0.02, 0.014);
            }
            if (smith) {
                box(boot, 0.11, 0.085, 0.229, 0.086, 0.12, 0.024);
                for (const dx of [-0.02, 0.02]) box(gold, 0.11 + dx, 0.167, 0.233, 0.015, 0.07, 0.013);
            }
        } else {
            // A cross-body satchel with a brass clasp.
            box(boot, 0, 0.22, 0.2, 0.061, 0.602, 0.033, 0.77);
            box(leather, 0.187, -0.017, 0.194, 0.206, 0.205, 0.1, 0.1);
            box(0xb56337, 0.185, 0.018, 0.24, 0.209, 0.121, 0.045, 0.1);
            ball(gold, 0.187, -0.026, 0.263, 0.026, 0.026, 0.015);
        }
        ball(trim, 0, 0.458, 0, 0.285, 0.095, 0.22);
        if (guide || !id) box(trim, -0.129, 0.29, 0.235, 0.102, 0.34, 0.036, -0.26);
        if (rowan) {
            // A small bell brooch echoes the Waygate.
            ball(gold, 0, 0.34, 0.242, 0.047, 0.066, 0.042);
            box(gold, 0, 0.302, 0.241, 0.122, 0.026, 0.103);
            ball(gold, 0, 0.28, 0.241, 0.022, 0.025, 0.018);
        }
        const unpacked = guide && art.bedroll();
        const torso = finish(group, 0, 0.813);

        ball(hair, 0, 0.035, -0.051, 0.25, 0.265, 0.224);
        ball(skin, 0, -0.012, 0.034, 0.233, 0.244, 0.214);
        for (const side of [-1, 1]) {
            ball(skin, side * 0.226, -0.012, 0.023, 0.045, 0.064, 0.04);
            if (keeper || rowan) ball(gold, side * 0.241, -0.072, 0.039, 0.026, 0.044, 0.02);
            ball(hair, side * 0.197, 0.088, 0.105, 0.052, 0.124, 0.067, side * 0.2);
        }
        ball(skin, 0, -0.041, 0.246, 0.031, 0.036, 0.035);
        if (smith) {
            ball(hair, 0, -0.197, 0.057, 0.221, 0.169, 0.183);
            for (const side of [-1, 1]) {
                ball(hair, side * 0.159, -0.123, 0.123, 0.062, 0.127, 0.081, -side * 0.37);
                ball(hair, side * 0.059, -0.082, 0.235, 0.067, 0.025, 0.027, -side * 0.38);
                ball(gold, side * 0.093, 0.184, 0.179, 0.087, 0.087, 0.044);
                ball(0x275666, side * 0.093, 0.184, 0.195, 0.065, 0.065, 0.04);
            }
            flare(boot, 0.18, 0.238, 0.252, 0.07, 0.9);
        } else {
            ball(hair, -0.073, 0.178, 0.123, 0.166, 0.078, 0.107, 0.37);
            ball(hair, 0.133, 0.168, 0.115, 0.108, 0.074, 0.101, -0.59);
            if (keeper) {
                ball(hair, 0, 0.25, -0.19, 0.151, 0.147, 0.143);
                ball(coat, 0.158, 0.165, 0.174, 0.054, 0.055, 0.037);
                ball(gold, 0.158, 0.165, 0.204, 0.025, 0.025, 0.014);
            } else if (rowan) {
                ball(hair, 0, -0.086, -0.146, 0.266, 0.335, 0.154);
                flare(gold, 0.148, 0.259, 0.268, 0.04, 0.92);
                box(0x47e3d2, 0, 0.148, 0.248, 0.06, 0.06, 0.025, Math.PI / 4);
            } else {
                flare(coat, 0.207, 0.327, 0.332, 0.04, 0.918);
                flare(coat, 0.32, 0.044, 0.272, 0.211, 0.91);
                flare(trim, 0.248, 0.24, 0.272, 0.04, 0.917);
                if (guide) {
                    ball(ivory, 0.241, 0.376, 0.101, 0.055, 0.173, 0.023, -0.497);
                    box(gold, 0.237, 0.369, 0.128, 0.012, 0.267, 0.012, -0.497);
                    ball(gold, 0.177, 0.248, 0.168, 0.045, 0.045, 0.021);
                }
            }
        }
        const {head,express} = art.portrait(torso,keeper?0x775347:hair,guide?0x236864:rowan?0x496c92:0x774029);
        const arms = [];
        for (const side of [-1, 1]) {
            ball(coat, 0, -0.091, 0, 0.105, 0.163, 0.105);
            flare(trim, -0.218, 0.091, 0.086, 0.051, 1);
            const shoulder = finish(torso, side * 0.273, 0.361);
            flare(smith ? skin : coat, -0.124, 0.081, 0.064, 0.257, 1);
            flare(smith ? boot : trim, -0.245, 0.077, 0.075, 0.061, 1);
            ball(skin, 0, -0.325, 0, 0.068, 0.089, 0.06);
            ball(skin, -side * 0.043, -0.311, 0.036, 0.034, 0.049, 0.028);
            if(person.seller && side===1){
                ball(0xd33427,0,-.425,-.035,.107,.105,.109);
                box(0x774228,0,-.535,-.035,.024,.062,.026);
                ball(0x7dbf45,-.054,-.553,-.035,.075,.027,.063,.38);
            }
            const elbow = finish(shoulder, 0, -0.244);
            arms.push({ shoulder, elbow, side });
        }
        const loads = keeper && baskets(art,torso);
        const item = loads ? loads[0] : workpiece(art, torso, id);
        const height = new T.Box3().setFromObject(group).max.y;
        return { ...person, group, height, torso, head, arms, legs, item, loads, express, unpacked, near: false, focus: 0,
            home:[x,z], heading:yaw, errand:'', trip:null, step:0, gait:0, waiting:0, awaitingPickup:false };
    }

    const pace = {
        guide: { depart:1.3, speed:1.85, rest:9 },
        keeper: { depart:.7, speed:1.42, rest:10 },
        smith: { depart:2.6, speed:1.59, rest:15 },
        rowan: { depart:4.2, speed:1.7, rest:18 }
    };
    const stop = 7;
    function carry(p, load) {
        if (!p.loads) return;
        p.item.visible = false;
        p.item = p.loads[load];
        p.item.visible = true;
    }

    // No per-frame pathfinder or new save state. A commission joins the
    // next round while someone who's already out finishes the current job.
    function walk(p, dt) {
        const timing = pace[p.id];
        if (!p.trip) {
            if (p.awaitingPickup || (p.waiting -= dt) > 0) return false;
            const code = p.jobs[p.next];
            p.next = (p.next + 1) % p.jobs.length;
            const job = p.visit?.id===code ? p.visit : jobs[code][p.id];
            p.trip = { code, job, index:0, returning:false, working:0 };
            p.errand = job.out;
        }
        const trip = p.trip;
        if (trip.working > 0) {
            trip.working = Math.max(0,trip.working - dt);
            if (!trip.returning && trip.working <= 2.5) {
                trip.returning = true;
                p.errand = trip.job.back;
                carry(p,trip.code+1);
                trip.index--;
            }
            return false;
        }
        const [x,z] = trip.index < 0 ? p.home : trip.job.path[trip.index];
        const dx = x-p.x, dz = z-p.z;
        p.heading = Math.atan2(dx,dz);
        // Turn the feet toward a new leg before taking a step.
        if (Math.cos(p.heading-p.group.rotation.y) < .83) return false;
        const d = Math.hypot(dx,dz), step = timing.speed * dt;
        p.step += Math.min(step,d) * 5.77 / p.scale;
        if (d > step) {
            p.x += dx * step/d;
            p.z += dz * step/d;
        } else {
            p.x = x; p.z = z;
            if (trip.index < 0) {
                p.trip = null; p.errand = p.homeLine;
                p.heading = p.yaw; p.waiting = timing.rest;
                carry(p,0);
            } else if (!trip.returning && trip.index === trip.job.path.length-1) {
                trip.working = stop;
                p.heading = trip.job.face;
            } else trip.index += trip.returning ? -1 : 1;
        }
        // The bridge planks rest just above the grass.
        const deck = (trip.code >> 1) === 3 && p.x > 41.25;
        p.group.position.set(p.x,deck ? .096 : .018,p.z);
        return true;
    }

    // The town sun is cached. Keep walking people out of its snapshot
    // and give them one shared, feathered contact shadow that travels.
    function contactShadows(T,world,people) {
        const shape = new T.CircleGeometry(.56,16);
        shape.rotateX(-Math.PI/2);
        const rgba = new T.Float32BufferAttribute(new Float32Array(shape.attributes.position.count*4),4);
        rgba.setXYZW(0,.017,.009,.027,.64);
        shape.setAttribute('color',rgba);
        const material = new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
        const batch = new T.InstancedMesh(shape,material,people.length);
        const matrix = new T.Matrix4();
        batch.name = 'Bellwick · moving shadows';
        world.add(batch);
        return function update() {
            batch.count = 0;
            for (const p of people) if (p.jobs.length) {
                matrix.makeScale(p.group.scale.x,1,.87);
                matrix.setPosition(p.x,p.group.position.y+.014,p.z);
                batch.setMatrixAt(batch.count++,matrix);
            }
            batch.instanceMatrix.needsUpdate = true;
        };
    }

    // Both miners work inside the mill's existing footprint. The hatch
    // looks over the two sacks. The other miner oils the exposed axle.
    // Keep the crew with the villagers so a later council vote can replace
    // the project meshes without throwing away their geometry or poses.
    function millCrew(T,world,plot) {
        const sites=typeof module==='object' && module.exports ? require('./heritage-town') : root.HeritageTown;
        const group=new T.Group();
        group.name='Mill · dawn shift';
        group.position.copy(plot.position);
        group.rotation.copy(plot.rotation);
        world.add(group);
        const a=sites.brush(T,new T.MeshLambertMaterial({vertexColors:true}));
        const {box,round,dab,strut}=a;
        const ink=0x292138,walnut=0x673a34,oak=0x9c5634,brass=0xffb841,glow=0xffdf79,
            clay=0x974535,pearl=0xffe3ad,teal=0x236d71,flour=0xfff5d8,tan=0xc57647,rose=0xf0a06c;
        const sides=[-1,1];
        const disk=new T.CircleGeometry(.5,10);
        function helmet(x,y,z,yaw,skin,hair,hat) {
            const c=Math.cos(yaw),s=Math.sin(yaw);
            const detail=(form,color,u,v,d,w,h,r,roll=0)=>
                dab(form,color,x+c*u+s*d,y+v,z+c*d-s*u,w,h,r,0,yaw,roll);
            detail('orb',hair,0,.012,-.046,.38,.39,.32);
            detail('orb',skin,0,-.008,.022,.362,.369,.319);
            for(const side of sides) {
                detail('bud',skin,side*.17,-.017,0,.076,.106,.079);
                detail('bud',ink,side*.067,-.025,.168,.084,.089,.039);
                detail(disk,pearl,side*.067,-.025,.186,.061,.065,1);
                detail(disk,ink,side*.064,-.032,.188,.048,.053,1);
                detail(disk,flour,side*.064-.01,-.022,.19,.016,.018,1);
                detail('box',hair,side*.073,.024,.163,.063,.014,.018,-side*.18);
                detail('box',walnut,side*.021,-.102,.155,.047,.012,.014,side*.26);
            }
            detail('bud',skin,0,-.058,.173,.06,.064,.059);
            detail('orb',hat,0,.121,-.026,.424,.223,.376);
            detail('pole',hat,0,.074,.012,.452,.046,.417);
            detail('box',ink,0,.128,.163,.13,.122,.042);
            detail('box',brass,0,.134,.194,.102,.102,.033,Math.PI/4);
            detail('bud',glow,0,.134,.216,.084,.084,.055);
        }
        // The open hatch, floured apron and step are one static batch.
        box(ink,-.865,1.854,.602,.604,.847,.112);
        box(oak,-.865,1.405,.846,.598,.074,.453);
        box(pearl,-.865,1.433,1.075,.586,.026,.028);
        dab('orb',teal,-.865,1.602,.805,.476,.543,.327);
        box(flour,-.865,1.581,.963,.283,.273,.04);
        round(clay,-.865,1.811,.818,.187,.085);
        a.panel(clay,[-.999,1.799,.963],[-.905,1.782,1.001],[-.938,1.658,.999]);
        helmet(-.865,1.994,.831,.102,tan,ink,brass);
        box(walnut,1.05,.102,1.41,.556,.204,.456);
        box(oak,1.05,.213,1.41,.576,.044,.489);
        for(const side of sides){
            const z=1.41+side*.115;
            dab('orb',walnut,.988,.30,z,.324,.176,.167);
            round(ink,1.06,.556,z,.099,.557);
            round(walnut,1.06,.412,z,.105,.067);
        }
        a.cast(group,'Mill · hatch and step');

        // The sieve rocks between two hands. Its shoulder seams stay
        // inside the tunic throughout the stroke.
        round(oak,0,0,0,.176,.113);
        round(brass,0,.051,0,.182,.024);
        round(flour,0,.067,0,.153,.019);
        for(const side of sides){
            dab('bud',pearl,side*.055,.083,0,.104,.063,.133);
            strut(teal,side*.157,.154,-.221,side*.208,-.048,-.139,.112,'pole');
            strut(pearl,side*.208,-.048,-.139,side*.187,0,-.013,.082,'pole');
            dab('bud',tan,side*.184,.012,0,.095,.121,.114);
        }
        const sieve=a.cast(group,'Mill · sifting flour',-.865,1.556,1.041,true);

        // This miner leans from the hips to tip a long-spouted oilcan
        // over the bronze bearing, in front of the turning paddles.
        round(0x395073,0,.186,0,.197,.41);
        round(walnut,0,.029,0,.208,.073);
        round(brass,0,.408,0,.176,.094);
        box(brass,-.206,.03,0,.026,.061,.088);
        strut(oak,-.071,.043,.187,.082,.398,.169,.044);
        box(brass,.026,.264,.195,.069,.057,.029,0,0,-.402);
        box(walnut,.098,.051,.166,.127,.096,.084,0,.485,0);
        a.panel(brass,[.091,.43,.138],[.171,.405,.052],[.196,.244,.071],[.143,.297,.117]);
        helmet(-.035,.604,0,-1.46,rose,walnut,clay);
        for(const side of sides) {
            strut(0x395073,-.03,.337,side*.157,-.139,.169,side*.194,.129,'pole');
            strut(teal,-.14,.17,side*.194,-.264,.249,side*.062,.094,'pole');
            dab('bud',rose,-.264,.25,side*.062,.098,.124,.093);
        }
        dab('orb',clay,-.304,.317,-.029,.232,.258,.207);
        round(brass,-.304,.424,-.029,.08,.063);
        strut(brass,-.317,.421,-.029,-.414,.859,-.165,.049,'pole');
        strut(brass,-.414,.859,-.165,-.463,.81,-.225,.047,'pole');
        const oiler=a.cast(group,'Mill · oiling the axle',1.05,.835,1.41,true);
        a.finish();
        return function update(time,player,reduced,exchange) {
            const far=(player.x-group.position.x)**2+(player.z-group.position.z)**2>22**2;
            if (far&&!reduced) return;
            // At the same instant that Tansy lifts her basket and trades
            // the bread, the miller stops shaking and raises the sieve.
            const sift=reduced?0:(1-exchange)*Math.sin(time*6.1);
            sieve.position.x=-.865+.024*sift;
            sieve.rotation.x=-.23*exchange;
            sieve.rotation.z=.106*sift;
            sieve.position.y=1.556+.018*sift*sift+.055*exchange;
            sieve.position.z=1.041+.029*exchange;
            oiler.rotation.z=reduced?0:-.091*(1-Math.cos(time*1.68));
        };
    }

    // Kit's first favor. The matching gold scarves read all the way down
    // the gate road. Look closer for the shoes the children ran out of.
    const familyView=Object.freeze({x:20.045,z:12.21,angle:.18,pitch:-.216});
    function safePassage(T,world) {
        const sites=typeof module==='object' && module.exports ? require('./heritage-town') : root.HeritageTown;
        const a=sites.brush(T,new T.MeshLambertMaterial({vertexColors:true}));
        const {dab,box,round,strut}=a,group=new T.Group();
        group.name='Safe passage · Together again';
        group.position.set(19.42,.012,9.14);
        group.rotation.y=.235;
        world.add(group);
        const ink=0x231930,boot=0x4d2b28,clay=0x984733,leather=0xc07037,hair=0x492424,
            skin=0xca7750,peach=0xf4a171,gold=0xffbd31,cream=0xffefcd,sea=0x206569,
            berry=0xa93145,rose=0xea5057,sky=0x3b72aa,navy=0x303253;
        const disk=new T.CircleGeometry(.5,10);
        const sides=[-1,1];
        function face(x,y,z,k,yaw,tone,hat) {
            const c=Math.cos(yaw),s=Math.sin(yaw);
            const add=(form,color,u,v,d,w,h,r,tilt=0)=>
                dab(form,color,x+k*(u*c+d*s),y+k*v,z+k*(d*c-u*s),k*w,k*h,k*r,0,yaw,tilt);
            add('orb',hair,0,.02,-.045,.485,.51,.436);
            add('orb',tone,0,-.022,.03,.45,.451,.392);
            // The father's beard frames the grin. His youngest has a
            // knitted hood and the older child has two ribboned braids.
            if(!hat)add('orb',boot,0,-.159,.061,.419,.264,.371);
            for(const side of sides) {
                add('bud',tone,side*.213,-.027,.013,.095,.133,.119);
                add('orb',hair,side*.185,.067,.111,.086,.211,.12,side*.3);
                add('bud',ink,side*.082,-.019,.206,.112,.119,.045);
                add(disk,cream,side*.082,-.019,.228,.086,.09,1);
                add(disk,ink,side*.084-.004,-.027,.23,.06,.068,1);
                add(disk,cream,side*.084-.016,-.013,.232,.023,.024,1);
                add('box',hair,side*.086,.043,.198,.087,.018,.016,-side*.195);
                add('box',hat?clay:cream,side*.029,-.119,hat?.219:.243,.066,.017,.015,side*.34);
                if(hat===sky){
                    add('bud',hair,side*.223,-.111,-.018,.158,.238,.19,side*.5);
                    add('bud',rose,side*.25,-.174,.034,.097,.086,.096);
                }
            }
            add('bud',tone,0,-.063,.233,.069,.075,.076);
            add('orb',hat||hair,.01,.141,-.031,.52,.264,.476);
            if(hat) {
                add('pole',hat===sky?navy:rose,0,.092,.008,.523,.074,.484,.07);
                add('bud',gold,-.056,.272,-.016,.135,.142,.137);
                add('box',gold,.119,.107,.227,.075,.075,.027,.78);
            }else add('orb',clay,-.095,.139,.128,.296,.109,.164,.23);
        }
        // A blue travel coat and an old pack, still strapped on.
        box(boot,-.178,1.073,-.247,.587,.661,.259);
        dab('pole',leather,-.18,1.391,-.287,.217,.697,.217,0,0,Math.PI/2);
        for(const side of sides) {
            const x=-.093+side*.157;
            dab(disk,0x6b5051,x,.004,.047,.35,.45,1,-Math.PI/2);
            dab('orb',boot,x,.106,.068,.242,.217,.35);
            round(boot,x,.233,.006,.107,.241);
            round(leather,x,.324,.006,.114,.055);
            round(navy,x,.506,.006,.091,.347);
        }
        dab(new T.CylinderGeometry(.54,.48,1,10),sea,-.091,.934,0,.556,.71,.452);
        dab('pole',0x319590,-.091,.594,0,.566,.055,.455);
        dab('pole',boot,-.091,.786,0,.582,.092,.487);
        strut(leather,.074,1.285,.186,-.247,.812,.222,.072);
        box(gold,-.09,.795,.252,.108,.07,.018);
        dab('pole',gold,-.091,1.267,.011,.484,.141,.444);
        box(gold,.014,1.133,.22,.126,.252,.03,0,0,.25);
        face(-.072,1.576,.015,1,-.25,skin,0);

        // The little one is on Dad's arm already, clutching his scarf.
        dab('orb',berry,-.459,1.068,.156,.394,.486,.34);
        round(gold,-.46,1.213,.156,.181,.072);
        face(-.505,1.413,.174,.795,.812,peach,berry);
        for(const side of sides){
            const x=-.463+side*.089;
            strut(navy,x,.963,.186,x,.843,.355,.109,'pole');
            strut(cream,x,.858,.343,x,.711,.334,.089,'pole');
            dab('bud',cream,x,.714,.383,.11,.105,.193);
        }
        strut(rose,-.571,1.108,.224,-.461,1.046,.373,.111,'pole');
        strut(berry,-.471,1.042,.368,-.201,1.179,.251,.097,'pole');
        dab('bud',peach,-.194,1.188,.252,.117,.12,.117);
        strut(sea,-.296,1.171,-.046,-.623,.87,.045,.187,'pole');
        strut(sea,-.617,.864,.043,-.365,.949,.381,.162,'pole');
        dab('bud',skin,-.322,.956,.39,.168,.132,.118);

        // The other child has Dad by the hand and one hand free to wave.
        for(const side of sides){
            const x=.553+side*.086;
            dab(disk,0x715252,x,.004,.15,.207,.279,1,-Math.PI/2);
            dab('orb',cream,x,.055,.18,.133,.109,.224);
            round(cream,x,.172,.133,.057,.196);
            round(navy,x,.319,.133,.072,.189);
        }
        dab(new T.CylinderGeometry(.46,.525,1,9),sky,.551,.532,.134,.397,.393,.334);
        dab('pole',navy,.551,.363,.134,.406,.044,.354);
        round(gold,.551,.719,.135,.182,.095);
        box(gold,.52,.598,.313,.076,.17,.025,0,0,-.334);
        face(.548,.922,.16,.852,-.147,peach,sky);
        strut(sea,.105,1.197,0,.245,.919,.074,.164,'pole');
        strut(sea,.24,.938,.074,.227,.719,.173,.131,'pole');
        strut(sky,.415,.667,.138,.341,.568,.184,.119,'pole');
        strut(navy,.348,.563,.186,.256,.682,.184,.095,'pole');
        dab('orb',skin,.232,.689,.178,.123,.149,.123);
        dab('bud',peach,.261,.682,.218,.098,.082,.073);
        strut(sky,.695,.672,.154,.833,.617,.192,.123,'pole');
        for(const side of sides){
            const x=side<0?-.748:-.323,z=side<0?.21:.578;
            for(const i of sides){
                const u=x+i*.113,v=z+i*.053;
                dab(disk,0x644844,u,.003,v,.196,.259,1,-Math.PI/2,0,i*.39);
                dab('orb',side<0?berry:navy,u,.064,v,.154,.126,.222,0,i*.39);
                round(leather,u,.12,v-.031,.074,.04);
                dab(disk,ink,u,.141,v-.031,.102,.102,1,-Math.PI/2);
            }
        }
        a.cast(group,'Safe passage · Two pairs of shoes');
        round(sky,0,.076,0,.055,.18);
        round(navy,0,.168,0,.06,.048);
        dab('orb',peach,0,.245,0,.127,.158,.073);
        dab('bud',peach,-.058,.226,0,.076,.096,.057);
        const arm=a.cast(group,'Safe passage · A wave',.83,.62,.197,true);
        a.finish();
        let armed=true,since=-Infinity;
        return function greet(time,player,reduced,outside) {
            const d2=(player.x-group.position.x)**2+(player.z-group.position.z)**2;
            group.visible=d2<32**2;
            if(!outside||d2>10**2)armed=true;
            if(armed&&outside&&d2<6**2){armed=false;since=time}
            const t=time-since;
            const lift=reduced||t>2.6?0:Math.min(1,t*3,(2.6-t)*3);
            arm.rotation.z=reduced?-.64:lift>0?-2.85+lift*(2.4+.359*Math.sin(t*10.3)):-2.85;
        };
    }

    function create(THREE, world, highestDepth = 1, works = [], awaitingPump = false) {
        const art = sculptor(THREE);
        const story=highestDepth>=10 && (typeof module==='object' && module.exports ?
            require('./shelter-story') : root.ShelterStory)?.create(THREE,world,highestDepth);
        // Put one existing traveler behind the counter and the other
        // to bed. A standalone character sheet still has both rigs.
        const cast=[];
        for(const resident of residents){
            if((resident.at && highestDepth<resident.at) || (story?.id==='refuge' && resident.at===15))continue;
            const p=story && resident.at===10 ?
                {...resident,x:27.72,z:15.68,scale:1.12,yaw:0,seller:true}:resident;
            cast.push(model(THREE,world,art,p));
        }
        const rowan=cast.find(p=>p.id==='rowan');
        const people = cast.filter(p => p.id);
        const guide = people[0], keeper = people[2];
        let shadows, shift, family, mapRevision = 0, nextMap = 0, mapDirty = false, dry;
        function reunite() {
            if(!family)family=safePassage(THREE,world);
        }
        function setWorks(order) {
            dry = !order.includes(0) && !order.includes(1);
            if (!dry) awaitingPump = false;
            if(!shift && order.includes(1)){
                const mill=world.getObjectByName('Mill wheel');
                if(mill)shift=millCrew(THREE,world,mill);
            }
            // The mill keeps the dawn shift employed. Kit still carries
            // her bedding until the river ward or floor 15 refuge opens.
            const housed = order.includes(0) || order.includes(9) || highestDepth >= 15;
            guide.torso.geometry.setDrawRange(0,housed ? guide.unpacked : Infinity);
            if(story){
                const job=story.setWorks(order);
                guide.visit={...visits[job.id].guide,...job};
                if(guide.trip?.code===job.id){
                    guide.trip.job=guide.visit;
                    guide.errand=guide.trip.returning ? job.back : job.out;
                }
            }
            for (const p of people) {
                p.homeLine = !awaitingPump ? '' :
                    p===guide && housed ? 'I’ve got a bed now. Fill the cistern and the next family off the road can stay too.' :
                    p===guide ? 'My quilt’s ready for the last cart out. Fill the cistern and I can unpack it upstairs.' :
                    p===keeper ? 'Two miners asked for bread for the road. Turn that wheel and I’ll set two more places for breakfast.' : '';
                if (!p.trip) p.errand = p.homeLine;
                const list = order.filter(code => jobs[code]?.[p.id]).reverse();
                if(p.visit&&!awaitingPump){
                    // Give later projects their usual turn first. Keep
                    // invitations separate from Kit's pump hand-in.
                    if(highestDepth>15)list.push(p.visit.id);
                    else {
                        list.unshift(p.visit.id);
                        if(!p.trip && !p.jobs)p.errand=p.visit.home;
                    }
                }
                if (p.jobs?.[0] !== list[0]) {
                    p.waiting = pace[p.id].depart;
                    p.next = 0;
                }
                p.jobs = list;
                if (list.length) {
                    p.group.traverse(part => { part.castShadow = false; });
                    if (!shadows) shadows = contactShadows(THREE,world,people);
                }
            }
            shadows?.();
        }
        setWorks(works);
        // Two bells mean a safe return. Others pause their work to answer
        // after the sound travels across the square. Dialogue takes priority.
        let time=0, nextCall=8, call=-Infinity;
        const envelope=(t,d)=>t>0 && t<d ? Math.sin(Math.PI*t/d)**2 : 0;
        function update(dt, position, reducedMotion, outside = true) {
            let ring=false, moved=false, flour=0, offer=0;
            if (!reducedMotion) time += dt;
            if (rowan && outside && time>=nextCall && Math.hypot(rowan.x-position.x,rowan.z-position.z)>3.4) {
                call=time;
                nextCall=time+(highestDepth>=15?47:63);
                ring=true;
            }
            cast.forEach((p, i) => {
                const dx = position.x - p.x, dz = position.z - p.z, distance = Math.hypot(dx, dz);
                // A little hysteresis prevents repeated turns at the edge of earshot.
                p.near = !!p.id && outside && distance < (p.near ? 3.4 : 3.1);
                const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
                p.focus += (Number(p.near) - p.focus) * ease;
                const t = reducedMotion ? 0 : time + i * 2;
                const telling=p.visit && p.trip?.code===p.visit.id && p.trip.working>0;
                const answering=rowan && p!==rowan && !telling && !p.seller && !reducedMotion ?
                    envelope(time-call-.23-i*.13,3.4)*(1-p.focus):0;
                // Never stop in the spawn-to-gate lane to greet a player
                // coming straight down it. Give them room while turning.
                const yieldLane = p.trip && p.near && p.z < 32 && !reducedMotion &&
                    Math.abs(position.x-22.4) < .45 && Math.abs(p.x-22.4) < 1.1;
                let walking = false;
                if (yieldLane) {
                    const step = (dx < 0 ? 1 : -1)*pace[p.id].speed*dt;
                    p.group.position.x = p.x += step;
                    p.step += Math.abs(step)*5.77/p.scale;
                    walking = true;
                } else if (p.jobs?.length && !reducedMotion && !p.near && !answering &&
                        (p !== rowan || time-call > 1.4)) {
                    walking = walk(p,dt);
                }
                if (walking) moved = true;
                const work = p.trip?.working || 0;
                // Kit and Tansy compare the route and exchange their goods
                // when both arrive. Each can still finish alone.
                const partner = p === guide ? keeper : guide;
                const meeting = work && p.trip.code < 2 && partner.trip?.working &&
                    partner.trip.code === p.trip.code && !partner.near && !reducedMotion ?
                    envelope(stop-work-1,4.6) : 0;
                // Before the first repair, Kit checks the well against her
                // map. Once the pump comes home, Kit and Tansy compare
                // plans across the lane. A visitor takes priority.
                const neighbors = p===guide || p===keeper;
                const waiting = neighbors && dry && !p.trip && !reducedMotion && !answering;
                const compare = waiting && awaitingPump && !partner.near && !partner.trip ?
                    envelope(time-(p===keeper ? .44 : .1),4.8)*(1-p.focus) : 0;
                const check = waiting && !awaitingPump && !rowan && p===guide ?
                    envelope(time%17-1,4.38)*(1-p.focus) : 0;
                const facing = answering ? rowan : partner;
                const greet = answering || meeting || compare || check;
                const turn = !greet ? 0 : (check ? Math.atan2(18.56-p.x,20.48-p.z) :
                    Math.atan2(facing.x-p.x,facing.z-p.z))-p.heading;
                const yaw=p.near && distance>.2?Math.atan2(dx,dz):
                    p.heading+greet*Math.atan2(Math.sin(turn),Math.cos(turn));
                const delta = yaw - p.group.rotation.y;
                p.group.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * ease;
                p.gait += ((walking ? 1 : 0)-p.gait)*Math.min(1,ease*2);
                const stride = p.gait * Math.sin(p.step);
                if (p.legs.length) {
                    p.legs[0].rotation.x = .43*stride;
                    p.legs[1].rotation.x = -.43*stride;
                }
                p.torso.position.y = 0.813 + 0.009 * Math.sin(t * 2.4) - .036*stride*stride;
                p.torso.rotation.z = Math.sin(t * 1.3) * 0.019 + .048*stride;
                p.torso.rotation.y = -.104*stride;
                const busy = 1 - p.focus;
                const reading = p.id === 'guide', polishing = p.id === 'smith', inspecting = p.id === 'rowan';
                const lift=inspecting&&!reducedMotion?busy*(envelope(time-call,.66)+envelope(time-call-.72,.66)):0;
                const pause=p.trip?0:busy*envelope(t%(17+i)-9,3+i*.25);
                const nod = p.near && !reducedMotion ? busy*p.focus*4 : 0;
                const showing = p.near && !reducedMotion && (p.homeLine || p.trip?.returning) ? p.focus : 0;
                if(telling && !reducedMotion)offer=busy*envelope(stop-work-.48,5.91);
                // Unroll the map over the counter, then at the opposite
                // bedside. Kit tilts the sheet to trace the river.
                const tilt=telling?(p.trip.code==='market'?.54:-.54)*offer:0;
                const exchange = telling ? offer : work && !reducedMotion ? busy*envelope(work-1.5,2) : 0;
                if (p===keeper && p.trip?.code===1) flour=exchange;
                const trade = exchange + .46*showing + .52*compare + .35*answering;
                const attention=busy*(1-pause)*(1-p.gait)*(1-greet);
                const stroke=attention*Math.sin(t*(polishing?4.2:reading?1.5:2.1));
                p.head.rotation.x = Math.sin(t * 1.9) * 0.036 + (p.item ? attention * .57 : 0) + .106*nod
                    + (p.seller ? .184+.081*stroke : telling ? -.414*offer : 0);
                p.head.rotation.y = (reading ? 0.24 : 0.11) * stroke + pause*(i%2?.55:-.55)+(p.seller ? .203 : 0);
                p.head.rotation.z = inspecting ? stroke * 0.16 : compare*(reading ? .14 : -.12);
                // Far faces stay still. F always catches an open-eyed portrait.
                const phase = !reducedMotion && distance<10 && distance>2.3 ?
                    Math.abs((time+i*.91)%(3.94+i*.203)-1.27) : 1;
                const lid = phase<.048 ? 2 : phase<.097 ? 1 : 0;
                const mood = p.homeLine ? 'expectant' :
                    ((neighbors && dry) || (polishing && !rowan)) && !p.trip ? 'worried' :
                    p.near || greet>.18 || telling || p.trip?.returning || lift ? 'glad' : 'busy';
                p.express(mood,lid);
                if (p.item) {
                    p.item.rotation.x = reading ? -.32 + .47*(showing+compare)+.79*offer : inspecting ? -0.2 * stroke : 0;
                    p.item.rotation.z = inspecting ? -0.32 * stroke + lift*.72 : tilt;
                    if(reading)p.item.scale.x=1+.45*offer;
                    p.item.position.y = 0.175 + (inspecting ? 0.065 * busy : 0) + lift*.28 + (polishing?.13:0)*pause + trade*.125 + (telling?.045*offer:0);
                    p.item.position.z = .416 + trade*.105;
                }
                for (const { shoulder, elbow, side } of p.arms) {
                    if(p.seller){
                        const inspect=side===1;
                        shoulder.rotation.x=inspect?-.888-.203*stroke:-.68;
                        elbow.rotation.x=inspect?-1.84-.181*stroke:-.83;
                        elbow.rotation.z=inspect?-.102:.216;
                        continue;
                    }
                    if (!p.item) {
                        // The two travelers are absorbed in a conversation of their own.
                        shoulder.rotation.z = side * 0.17;
                        shoulder.rotation.x = -0.14;
                        elbow.rotation.x = side === 1 ? -0.8 - 0.62 * stroke : -0.3;
                        continue;
                    }
                    const active = side === 1 && (polishing || reading);
                    shoulder.rotation.x = -0.48 - (inspecting ? busy * 0.17 : 0) - lift*.58 - (polishing?.25:0)*pause - trade*.36 - side*.32*tilt;
                    elbow.rotation.x = -1.27 - (active ? busy * (polishing ? 0.37 : 0.19) : 0);
                    const grip = polishing || inspecting ? 0.43 : 0.22;
                    elbow.rotation.z = -side * grip - (active ? busy * 0.34 + stroke * 0.29 : 0);
                }
            });
            shift?.(time,position,reducedMotion,flour);
            if(story)story.update(time,reducedMotion,offer);
            family?.(time,position,reducedMotion,outside);
            if (moved) {
                shadows();
                mapDirty = true;
            }
            if (mapDirty && time >= nextMap) {
                mapRevision++; mapDirty = false;
                nextMap = time+.5;
            }
            return ring;
        }
        return { people, setWorks, update, reunite, get mapRevision() { return mapRevision; } };
    }
    const api = { create, onPath, familyView };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.Villagers = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
