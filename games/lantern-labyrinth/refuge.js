/* Build once on arrival in Bellwick, before the static architecture is batched. */
(function (root) {
    'use strict';
    function build(THREE, world, townWorld, highestDepth) {
        if (!Number.isSafeInteger(highestDepth) || highestDepth < 2) return;

        const cube = new THREE.BoxGeometry(1, 1, 1);
        const material = color => new THREE.Color(color);
        const wood = material(0x573522), oak = material(0xaf7140), iron = material(0x2d3542);
        const brass = material(0xe3a042), light = material(0xffc35c);
        const solids = [], lights = [], apples = [];
        const apple = new THREE.SphereGeometry(0.145, 8, 6);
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
            if (apples.length) bake(apples, apple, painted, false, false);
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
        const brick = material(0x944f39);
        box(forge, brick, 0, 0.46, 0, 2.2, 0.92, 1.35);
        box(forge, iron, 0, 0.98, 0, 2.32, 0.12, 1.45);
        box(forge, iron, 0, 1.53, -0.52, 2, 1.06, 0.26);
        for (const side of [-1, 1]) {
            box(forge, brick, side * 0.9, 1.55, -0.06, 0.35, 1.06, 1.2);
            box(forge, wood, side * 0.26, 1.18, 0.12, 0.95, 0.14, 0.18).rotation.y = side * 0.36;
        }
        for (let i = -3; i <= 3; i++) {
            const h = 0.35 + (i % 2 === 0 ? 0.23 : 0);
            box(forge, light, i * 0.17, 1.28 + h / 2, -0.04, 0.14, h, 0.14).rotation.z = i * 0.06;
        }
        for (let i = 0; i < 5; i++) {
            box(forge, i ? brick : iron, 0, 2.15 + i * 0.18, -0.07, 2.3 - i * 0.37, 0.19, 1.35 - i * 0.14);
        }
        box(forge, brick, 0, 3.67, -0.07, 0.7, 1.45, 0.7);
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
        for (let i = -5; i <= 5; i++) for (let j = 0; j < 3; j++) {
            const fruit = new THREE.Object3D();
            fruit.position.set(i * 0.28, 1.18 + (j === 2 ? 0.21 : 0), [0.1, 0.39, 0.245][j]);
            fruit.position.add(stall.position);
            apples.push({ part: fruit, finish: i < 1 ? red : brass });
        }
        if (highestDepth < 15) return finishProjects();

        // Open timber shelter. The aisle runs west to the square between two cots.
        const shelter = place('The refuge', 28.8, 24.9);
        box(shelter, oak, 1.45, 1.14, 0, 0.14, 2.28, 4.6);
        solid(30.25, 24.9, 0.14, 2.28, 4.6);
        for (const side of [-1, 1]) {
            const z = side * 2.2;
            box(shelter, wood, -1.4, 1.24, z, 0.18, 2.48, 0.18);
            solid(27.4, 24.9 + z, 0.18, 2.48, 0.18);
            box(shelter, linen, 0, 1.16, z, 2.8, 2.32, 0.06);
            solid(28.8, 24.9 + z, 2.8, 2.32, 0.06);
            box(shelter, teal, 0, 2.87, side * 1.23, 3.65, 0.12, 2.75).rotation.x = side * 0.43;
            box(shelter, wood, 0, 2.34, z, 3.54, 0.18, 0.18);
            box(shelter, oak, -1.8, 2.85, side * 1.23, 0.12, 0.19, 2.79).rotation.x = side * 0.43;
            const cot = side * 1.34;
            box(shelter, wood, 0, 0.28, cot, 2.35, 0.56, 1.12);
            box(shelter, linen, 0, 0.61, cot, 2.3, 0.13, 1.08);
            box(shelter, red, -0.4, 0.65, cot, 1.53, 0.1, 1.13);
            box(shelter, linen, 0.79, 0.73, cot, 0.46, 0.15, 0.9);
            solid(28.8, 24.9 + cot, 2.35, 0.8, 1.12);
        }
        box(shelter, wood, 0, 3.44, 0, 3.84, 0.15, 0.17);
        lamp(shelter, -1.72, 2.89, 0);
        finishProjects();
    }
    const api = { build };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.Refuge = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
