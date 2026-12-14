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

    // Bake the model's little details into a single vertex-colored mesh for each
    // moving part. Only these final buffers go to the renderer and clearWorld.
    function sculptor(T) {
        const material = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
        const cube = new T.BoxGeometry(), oval = new T.SphereGeometry(1, 10, 7);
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
        return {
            box: (...a) => add(cube, ...a),
            ball: (...a) => add(oval, ...a),
            flare: (color, y, top, bottom, h, depth = 0.78) =>
                add(new T.CylinderGeometry(top, bottom, h, 12), color, 0, y, 0, 1, 1, depth),
            finish
        };
    }

    // Each resident carries one small prop, baked into a single moving part.
    function workpiece(art, torso, id) {
        const { box, ball, flare, finish } = art;
        if (id === 'guide') {
            box(0xffedbf, 0, 0, 0, 0.42, 0.016, 0.24);
            for (const side of [-1, 1]) box(0xe7b775, side * 0.205, 0, 0, 0.031, 0.034, 0.26);
            for (let i = -2; i <= 2; i++) box(0x327c77, i * 0.055, 0.01, Math.sin(i) * 0.046, 0.043, 0.007, 0.024);
            ball(0xc34929, 0.14, 0.013, 0.056, 0.026, 0.01, 0.026);
        } else if (id === 'keeper') {
            flare(0x87412b, 0, 0.225, 0.16, 0.14);
            flare(0xeaa65c, 0.06, 0.235, 0.235, 0.03);
            for (const side of [-1, 1]) {
                ball(0xd5853b, side * 0.087, 0.087, 0, 0.081, 0.079, 0.146);
                for (let i = -1; i <= 1; i++) box(0xffd48d, side * 0.087, 0.156, i * 0.049, 0.073, 0.011, 0.015);
            }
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
        item.name = { guide: 'Route map', keeper: 'Fresh loaves', smith: 'Brass medallion', rowan: 'Handbell' }[id];
        return item;
    }

    function model(T, world, art, person) {
        const { box, ball, flare, finish } = art;
        const { id, x, z, yaw, scale, skin, hair, coat, trim } = person;
        const smith = id === 'smith', guide = id === 'guide', keeper = id === 'keeper', rowan = id === 'rowan';
        const boot = 0x402530, leather = 0x83462b, gold = 0xffc558, ivory = 0xffedd4, ink = 0x261928;
        const group = new T.Group();
        group.position.set(x, 0.018, z);
        group.rotation.y = yaw;
        group.scale.set(scale * (smith ? 1.24 : 1), scale, scale);
        group.name = id || 'traveler';
        world.add(group);
        for (const side of [-1, 1]) {
            const leg = side * 0.126;
            ball(boot, leg, 0.093, 0.05, 0.108, 0.096, 0.18);
            box(boot, leg, 0.15, 0, 0.16, 0.24, 0.18);
            box(leather, leg, 0.265, 0, 0.18, 0.075, 0.195);
            box(0x283049, leg, 0.46, 0, 0.168, 0.41, 0.185);
        }
        const hem = keeper || rowan ? 0.16 : 0.55, skirt = keeper || rowan ? 0.36 : 0.286;
        flare(coat, (hem + 0.86) / 2, 0.2, skirt, 0.86 - hem);
        flare(trim, hem + 0.024, skirt, skirt + 0.006, 0.045);
        finish(group);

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
        const torso = finish(group, 0, 0.813);

        ball(hair, 0, 0.035, -0.051, 0.25, 0.265, 0.224);
        ball(skin, 0, -0.012, 0.034, 0.233, 0.244, 0.214);
        for (const side of [-1, 1]) {
            ball(skin, side * 0.226, -0.012, 0.023, 0.045, 0.064, 0.04);
            if (keeper || rowan) ball(gold, side * 0.241, -0.072, 0.039, 0.026, 0.044, 0.02);
            ball(ink, side * 0.09, 0, 0.231, 0.025, 0.036, 0.018);
            ball(ivory, side * 0.09 - 0.006, 0.013, 0.246, 0.009, 0.011, 0.006);
            ball(keeper ? 0x775347 : hair, side * 0.094, 0.068, 0.222, 0.048, 0.012, 0.014, -side * 0.16);
            ball(0x812f2e, side * 0.025, -0.102, 0.234, 0.032, 0.008, 0.009, side * 0.29);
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
        const head = finish(torso, 0, 0.711);
        const arms = [];
        for (const side of [-1, 1]) {
            ball(coat, 0, -0.091, 0, 0.105, 0.163, 0.105);
            flare(trim, -0.218, 0.091, 0.086, 0.051, 1);
            const shoulder = finish(torso, side * 0.273, 0.361);
            flare(smith ? skin : coat, -0.124, 0.081, 0.064, 0.257, 1);
            flare(smith ? boot : trim, -0.245, 0.077, 0.075, 0.061, 1);
            ball(skin, 0, -0.325, 0, 0.068, 0.089, 0.06);
            ball(skin, -side * 0.043, -0.311, 0.036, 0.034, 0.049, 0.028);
            const elbow = finish(shoulder, 0, -0.244);
            arms.push({ shoulder, elbow, side });
        }
        const item = workpiece(art, torso, id);
        const height = new T.Box3().setFromObject(group).max.y;
        return { ...person, group, height, torso, head, arms, item, near: false, focus: 0 };
    }

    function create(THREE, world, highestDepth = 1) {
        const art = sculptor(THREE);
        const cast = residents.filter(p => !p.at || highestDepth >= p.at).map(p => model(THREE, world, art, p));
        const rowan=cast.find(p=>p.id==='rowan');
        // Two bells mean a safe return. Others pause their work to answer
        // after the sound travels across the square. Dialogue takes priority.
        let time=0, nextCall=8, call=-Infinity;
        const envelope=(t,d)=>t>0 && t<d ? Math.sin(Math.PI*t/d)**2 : 0;
        function update(dt, position, reducedMotion, outside = true) {
            let ring=false;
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
                const answering=rowan && p!==rowan && !reducedMotion ?
                    envelope(time-call-.23-i*.13,3.4)*(1-p.focus):0;
                const turn=answering?Math.atan2(rowan.x-p.x,rowan.z-p.z)-p.yaw:0;
                const yaw=p.near && distance>.2?Math.atan2(dx,dz):
                    p.yaw+answering*Math.atan2(Math.sin(turn),Math.cos(turn));
                const delta = yaw - p.group.rotation.y;
                p.group.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * ease;
                p.torso.position.y = 0.813 + 0.009 * Math.sin(t * 2.4);
                p.torso.rotation.z = Math.sin(t * 1.3) * 0.019;
                const busy = 1 - p.focus;
                const reading = p.id === 'guide', polishing = p.id === 'smith', inspecting = p.id === 'rowan';
                const lift=inspecting&&!reducedMotion?busy*(envelope(time-call,.66)+envelope(time-call-.72,.66)):0;
                const pause=busy*envelope(t%(17+i)-9,3+i*.25);
                const stroke=busy*(1-pause)*(1-answering)*Math.sin(t*(polishing?4.2:reading?1.5:2.1));
                p.head.rotation.x = Math.sin(t * 1.9) * 0.036 + (p.item ? busy * 0.57*(1-answering)*(1-pause) : 0);
                p.head.rotation.y = (reading ? 0.24 : 0.11) * stroke + pause*(i%2?.55:-.55);
                p.head.rotation.z = inspecting ? stroke * 0.16 : 0;
                if (p.item) {
                    p.item.rotation.x = reading ? -0.32 : inspecting ? -0.2 * stroke : 0;
                    p.item.rotation.z = inspecting ? -0.32 * stroke + lift*.72 : 0;
                    p.item.position.y = 0.175 + (inspecting ? 0.065 * busy : 0) + lift*.28 + (polishing?.13:0)*pause;
                }
                for (const { shoulder, elbow, side } of p.arms) {
                    if (!p.item) {
                        // The two travelers are absorbed in a conversation of their own.
                        shoulder.rotation.z = side * 0.17;
                        shoulder.rotation.x = -0.14;
                        elbow.rotation.x = side === 1 ? -0.8 - 0.62 * stroke : -0.3;
                        continue;
                    }
                    const active = side === 1 && (polishing || reading);
                    shoulder.rotation.x = -0.48 - (inspecting ? busy * 0.17 : 0) - lift*.58 - (polishing?.25:0)*pause;
                    elbow.rotation.x = -1.27 - (active ? busy * (polishing ? 0.37 : 0.19) : 0);
                    const grip = polishing || inspecting ? 0.43 : 0.22;
                    elbow.rotation.z = -side * grip - (active ? busy * 0.34 + stroke * 0.29 : 0);
                }
            });
            return ring;
        }
        return { people: cast.filter(p => p.id), update };
    }
    const api = { create };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.Villagers = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
