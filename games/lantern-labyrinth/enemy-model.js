// Shared by the dungeon and the field guide. Only gameplay needs attack markers.
(() => {
    'use strict';
    let creatureForms;
    window.makeDungeonEnemy = function(THREE, mesh, enemy, DungeonCombat) {
        if (!creatureForms) {
            creatureForms = {
                shell: new THREE.IcosahedronGeometry(1),
                gem: new THREE.OctahedronGeometry(1),
                horn: new THREE.ConeGeometry(1, 1, 5).toNonIndexed(),
                band: new THREE.CylinderGeometry(1, 1, 1, 8).toNonIndexed(),
                flare: new THREE.CylinderGeometry(0.56, 1, 1, 8).toNonIndexed(),
                block: new THREE.BoxGeometry().toNonIndexed()
            };
        }
        const group = new THREE.Group(), { tier, height } = enemy;
        const body = new THREE.Group();
        group.add(body);
        body.scale.setScalar(height);
        const stone = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.72 });
        const light = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
        const ink = 0x10122b, blue = 0x353669, glass = 0x68ffe1, brass = 0xe6a34d, amber = 0xffd07b;
        const garnet = 0x941e44, ivory = 0xffe0a2, coal = 0x251732;
        const sides = [-1, 1], limbs = [];
        const transform = new THREE.Object3D(), vertex = new THREE.Vector3(), color = new THREE.Color();
        function part(x, y, z, paint, material = stone) {
            const xyz = [], rgb = [];
            function stamp(shape, tint, dx, dy, dz, sx, sy, sz, roll = 0, pitch = 0) {
                const points = creatureForms[shape].attributes.position;
                transform.position.set(dx, dy, dz);
                transform.rotation.set(pitch, 0, roll);
                transform.scale.set(sx, sy, sz);
                transform.updateMatrix();
                color.setHex(tint).convertSRGBToLinear();
                for (let i = 0; i < points.count; i++) {
                    vertex.fromBufferAttribute(points, i).applyMatrix4(transform.matrix);
                    xyz.push(vertex.x, vertex.y, vertex.z);
                    rgb.push(color.r, color.g, color.b);
                }
            }
            paint(stamp);
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
            geometry.computeVertexNormals();
            return mesh(geometry, material, body, x, y, z);
        }
        if (tier === 'wanderer') {
            // A drowned lamplighter. Split cloak, brass hood and a suspended wick.
            part(0, 0, 0, add => {
                add('flare', 0x13515d, 0, 0.43, 0, 0.212, 0.45, 0.16);
                add('flare', 0x22817b, 0, 0.65, 0, 0.24, 0.19, 0.17);
                add('band', brass, 0, 0.57, 0, 0.24, 0.025, 0.17);
                add('shell', ink, 0, 0.84, 0, 0.164, 0.168, 0.16);
                add('flare', 0x194b5b, 0, 0.945, 0, 0.19, 0.115, 0.18);
                add('band', brass, 0, 0.89, 0, 0.19, 0.023, 0.18);
                add('gem', ivory, 0, 1.022, 0, 0.032, 0.056, 0.032);
                add('gem', brass, 0, 0.51, -0.148, 0.089, 0.135, 0.041);
                for (let i = 0; i < 7; i++) {
                    const angle = i * 2 * Math.PI / 7;
                    add('horn', i % 2 ? 0x136565 : 0x11354a, 0.14 * Math.cos(angle), 0.167,
                        0.095 * Math.sin(angle), 0.095, 0.18 + (i % 3) * 0.053, 0.085, Math.PI);
                }
            });
            part(0, 0, 0, add => {
                for (const s of sides) add('gem', glass, s * 0.05, 0.838, -0.14, 0.023, 0.048, 0.022, -s * 0.14);
                add('gem', glass, 0, 0.51, -0.175, 0.055, 0.092, 0.022);
            }, light);
            for (const side of sides) {
                const arm = part(side * 0.185, 0.64, 0, add => {
                    add('flare', 0x216c74, 0, -0.13, 0, 0.076, 0.26, 0.075);
                    add('band', brass, 0, -0.25, 0, 0.08, 0.027, 0.078);
                    add('gem', glass, 0, -0.29, 0, 0.055, 0.08, 0.05);
                });
                limbs.push({ side, arm });
            }
        } else if (tier === 'hunter') {
            // Lantern moth. Twin eyespots and forked hindwings sweep back on approach.
            const glow = enemy.caster ? 0xffacf5 : amber;
            part(0, 0, 0, add => {
                add('shell', coal, 0, 0.42, 0, 0.155, 0.36, 0.138);
                add('shell', enemy.caster ? 0x8d33c6 : 0xbc512b, 0, 0.635, 0, 0.183, 0.17, 0.17);
                add('shell', ink, 0, 0.85, 0, 0.165, 0.16, 0.15);
                for (const s of sides) {
                    add('horn', brass, s * 0.117, 1.01, 0, 0.029, 0.235, 0.026, -s * 0.54);
                    add('gem', brass, s * 0.15, 0.46, -0.117, 0.03, 0.16, 0.025, s * 0.32);
                }
            });
            part(0, 0, 0, add => {
                for (const s of sides) add('shell', glow, s * 0.083, 0.863, -0.107, 0.055, 0.069, 0.044);
                for (let i = 0; i < 3; i++) add('gem', glow, 0, 0.54 - i * 0.105, -0.126, 0.065 - i * 0.012, 0.043, 0.03);
                if (enemy.caster) add('gem', glow, 0, 1.095, -0.03, 0.063, 0.099, 0.038);
            }, light);
            for (const side of sides) {
                const arm = part(side * 0.1, 0.64, 0.035, add => {
                    const tilt = -side * 0.78;
                    add('gem', ink, side * 0.212, 0.106, 0, 0.235, 0.392, 0.046, tilt);
                    add('gem', enemy.caster ? 0xd95cfa : 0xed7a32, side * 0.207, 0.11, -0.023, 0.198, 0.34, 0.04, tilt);
                    add('gem', enemy.caster ? 0x6733bf : garnet, side * 0.16, -0.185, 0, 0.159, 0.232, 0.045, side * 0.46);
                    add('horn', brass, side * 0.255, -0.415, 0, 0.05, 0.276, 0.03, Math.PI + side * 0.2);
                    add('band', ink, side * 0.27, 0.17, -0.065, 0.096, 0.02, 0.096, 0, Math.PI / 2);
                    add('gem', ivory, side * 0.27, 0.17, -0.084, 0.047, 0.068, 0.025);
                    add('gem', glow, side * 0.177, -0.2, -0.037, 0.082, 0.129, 0.024, side * 0.46);
                });
                limbs.push({ side, arm });
            }
        } else if (tier === 'sentinel') {
            // Six-legged scarab. The paired tusks close up before a charge.
            part(0, 0, 0, add => {
                add('shell', ink, 0, 0.49, 0.02, 0.268, 0.34, 0.245);
                add('shell', blue, 0, 0.85, 0, 0.17, 0.16, 0.17);
                add('horn', ivory, 0, 0.985, -0.16, 0.06, 0.26, 0.053, 0, -0.48);
                for (const s of sides) {
                    add('shell', 0x5d4d91, s * 0.132, 0.495, -0.06, 0.139, 0.266, 0.163, -s * 0.16);
                    add('gem', brass, s * 0.17, 0.5, -0.18, 0.04, 0.177, 0.032, -s * 0.2);
                }
            });
            part(0, 0, 0, add => {
                for (const s of sides) add('gem', 0xff7857, s * 0.073, 0.85, -0.135, 0.062, 0.028, 0.023, s * 0.34);
                add('gem', 0xff7857, 0, 0.52, -0.215, 0.032, 0.18, 0.032);
            }, light);
            for (const side of sides) {
                const arm = part(side * 0.17, 0.67, -0.09, add => {
                    add('gem', brass, side * 0.093, 0.034, 0, 0.078, 0.165, 0.071, -side * 1.12);
                    add('horn', ivory, side * 0.2, 0.196, -0.045, 0.075, 0.307, 0.064, side * 0.2, -0.42);
                });
                const leg = part(0, 0.44, 0, add => {
                    for (let i = -1; i <= 1; i++) {
                        const s = i === 0 ? -side : side;
                        add('gem', blue, s * 0.281, -0.035, i * 0.173, 0.071, 0.178, 0.058, s * 1.3);
                        add('horn', 0x7465ae, s * 0.407, -0.231, i * 0.173, 0.066, 0.418, 0.066, Math.PI + s * 0.12);
                    }
                });
                limbs.push({ side, arm, leg });
            }
        } else {
            // A walking bell, its clapper visible below the flared skirt.
            part(0, 0, 0, add => {
                add('flare', garnet, 0, 0.49, 0, 0.263, 0.44, 0.22);
                add('band', brass, 0, 0.28, 0, 0.277, 0.06, 0.232);
                add('band', brass, 0, 0.65, 0, 0.174, 0.032, 0.17);
                add('shell', brass, 0, 0.216, 0, 0.069, 0.085, 0.069);
                add('shell', coal, 0, 0.85, 0, 0.154, 0.165, 0.148);
                add('band', brass, 0, 0.95, 0, 0.172, 0.041, 0.166);
                add('gem', brass, 0, 0.506, -0.183, 0.097, 0.14, 0.04);
                for (const s of [-1, 0, 1]) add('horn', ivory, s * 0.126, 1.021, -0.058, 0.052, s ? 0.152 : 0.232, 0.043, -s * 0.28);
            });
            part(0, 0, 0, add => {
                add('gem', 0xff7953, 0, 0.51, -0.214, 0.055, 0.098, 0.033);
                add('gem', amber, 0, 0.85, -0.143, 0.11, 0.035, 0.023);
                add('gem', ivory, 0, 0.85, -0.15, 0.031, 0.076, 0.028);
            }, light);
            for (const side of sides) {
                const arm = part(side * 0.235, 0.655, 0, add => {
                    add('block', ink, 0, -0.196, 0, 0.112, 0.375, 0.118);
                    add('shell', garnet, 0, 0, 0, 0.139, 0.142, 0.145);
                    add('band', brass, 0, -0.06, 0, 0.132, 0.039, 0.132);
                    add('block', brass, 0, -0.30, 0, 0.18, 0.21, 0.18);
                    add('block', coal, 0, -0.34, 0, 0.19, 0.085, 0.19);
                });
                const leg = part(side * 0.125, 0.29, 0, add => {
                    add('block', ink, 0, -0.143, 0, 0.143, 0.286, 0.142);
                    add('block', brass, 0, -0.224, -0.031, 0.165, 0.129, 0.203);
                });
                limbs.push({ side, arm, leg });
            }
        }
        let warning, sweep, sparks;
        if (DungeonCombat && (tier === 'guardian' || tier === 'sentinel' || enemy.caster)) {
            const mark = new THREE.MeshBasicMaterial({ color: enemy.caster ? 0xff82f4 : 0xff673f, toneMapped: false, transparent: true, depthWrite: false });
            if (tier === 'guardian' || enemy.caster) {
                const r = enemy.caster ? DungeonCombat.MARK_RADIUS : DungeonCombat.BELL_RADIUS;
                warning = mesh(new THREE.RingGeometry(r - 0.095, r, 48), mark, group, 0, 0.035, 0);
                sweep = mesh(new THREE.RingGeometry(r - 0.04, r, 48), mark, group, 0, 0.04, 0);
                warning.rotation.x = sweep.rotation.x = -Math.PI / 2;
                {
                    // The floor directly under the player is outside the default
                    // field of view. Raise a crown of shards along its perimeter.
                    const points = [];
                    for (let i = 0; i < 20; i++) {
                        const a = i * Math.PI / 10;
                        const point = (angle, y) => points.push(r * Math.sin(angle), y, r * Math.cos(angle));
                        point(a - 0.042, 0); point(a + 0.042, 0); point(a, i % 2 ? 0.89 : 1.12);
                    }
                    const geometry = new THREE.BufferGeometry();
                    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
                    mark.side = THREE.DoubleSide;
                    sparks = mesh(geometry, mark, group);
                }
            } else {
                warning = mesh(new THREE.PlaneGeometry(0.115, 3.2), mark, group, 0, 0.035, -2);
                warning.rotation.x = -Math.PI / 2;
            }
        }
        group.position.set(enemy.x, 0, enemy.z);
        if (enemy.ward) {
            group.userData.ward = part(0,0.46,-0.245,add=>{
                add('gem',brass,0,0,0,0.246,0.28,0.039);
                add('gem',ink,0,0,-0.02,0.21,0.244,0.036);
                add('gem',amber,0,0,-0.049,0.069,0.162,0.034);
                for (const side of sides) add('gem',amber,0.128*side,0,-0.038,0.029,0.059,0.025);
            },light);
        }
        Object.assign(group.userData, { stone, body, warning, sweep, sparks, limbs, stride: 0 });
        return group;
    };
})();
