/* Bellwick's indoor finishes. Each building is baked into one colored mesh.
   Freestanding furniture shares its footprints with town.js. */
(function (root) {
    'use strict';
    const oak = 0x663b2a, walnut = 0x40222a, brass = 0xf3b955, linen = 0xffdf9f;
    const palette = {
        inn: [0x982f46, 0xe89060], workshop: [0x236663, 0xffcb83],
        cottage: [0x477243, 0xe4bb81], house: [0x3f5689, 0xe59669],
        tower: [0x38315f, 0xeaa454]
    };

    // The wallpaper repeats in physical units across the cut window panels.
    // The first texel is reserved for unpatterned model surfaces.
    function wallpaper(T) {
        const n = 128, data = new Uint8Array(n * n * 3);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            const u = Math.abs(x - n / 2) / n, v = Math.abs(y - n / 2) / n;
            const edge = Math.abs(u + v - 0.5);
            const leaf = Math.pow((u - 0.126) * 13, 2) + Math.pow((v - u + 0.02) * 22, 2) < 1;
            const shape = edge < 0.014 || leaf || u + v < 0.078 || u + v > 0.926 || (u < 0.012 && v < 0.35);
            const stripe = Math.cos(u * 37.7) * 4 + Math.sin(y * 2.4) * 4;
            const i = (x + n * y) * 3;
            data[i] = shape ? 181 : 243 + stripe;
            data[i + 1] = shape ? 129 : 232 + stripe;
            data[i + 2] = shape ? 92 : 206 + stripe;
        }
        for (let j = 0; j < 6; j++) data.fill(255, j*n*3, j*n*3 + 18);
        const map = new T.DataTexture(data, n, n, T.RGBFormat);
        map.wrapS = map.wrapT = T.RepeatWrapping;
        map.magFilter = T.LinearFilter; map.minFilter = T.LinearMipMapLinearFilter;
        map.generateMipmaps = true; map.needsUpdate = true;
        return map;
    }

    function furnish(T, world, map, town, cell, clock) {
        const inn = typeof module === 'object' && module.exports ? require('./inn.js') : root.BellwickInn;
        const paper = wallpaper(T);
        const material = new T.MeshStandardMaterial({
            map: paper, vertexColors: true, roughness: 0.93, flatShading: true, emissive: 0x130905
        });
        // Base shapes stay in CPU memory. Only the combined buffers reach the GPU.
        const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 8, 5);
        const cylinder = new T.CylinderGeometry(1, 1, 1, 10), plane = new T.PlaneGeometry();
        const p = new T.Vector3(), color = new T.Color(), spin = new T.Euler();
        for (const building of map.buildings) {
            const { id, height } = building;
            if (id === 'inn' && inn) {
                inn.build(T, world, building, town, cell, clock);
                continue;
            }
            const [fabric, plaster] = palette[id];
            const cx = building.x * cell, cz = building.z * cell;
            const w = building.width * cell / 2, d = building.length * cell / 2;
            const front = building.x < 7 ? 1 : -1;
            const stories = Math.max(1, Math.floor((height - 0.3) / 2.8));
            const positions = [], colors = [], uvs = [], indices = [];
            function stamp(shape, pigment, x, y, z, sx, sy, sz, roll = 0, yaw = 0) {
                const start = positions.length / 3;
                spin.set(0, yaw, roll);
                color.setHex(pigment).convertSRGBToLinear();
                if (pigment === linen) color.multiplyScalar(1.25);
                for (let i = 0; i < shape.attributes.position.count; i++) {
                    p.fromBufferAttribute(shape.attributes.position, i);
                    p.set(p.x * sx, p.y * sy, p.z * sz).applyEuler(spin);
                    positions.push(x + p.x, y + p.y, z + p.z);
                    colors.push(color.r, color.g, color.b);
                    if (shape === plane) uvs.push((x + p.x + z + p.z) * 1.93, (y + p.y) * 1.58);
                    else uvs.push(0.023, 0.023);
                }
                for (const index of shape.index.array) indices.push(index + start);
            }
            const box = (...args) => stamp(cube, ...args);
            const round = (...args) => stamp(ball, ...args);
            for (const b of town.boxes) {
                if (b.building !== id || b.kind !== 'wall') continue;
                const x = b.x - cx, z = b.z - cz;
                const alongX = b.d === 0.22;
                if (alongX) stamp(plane, plaster, x, b.y, z - Math.sign(z) * 0.114, b.w, b.h, 1, 0, z > 0 ? Math.PI : 0);
                else stamp(plane, plaster, x - Math.sign(x) * 0.114, b.y, z, b.d, b.h, 1, 0, x > 0 ? -Math.PI / 2 : Math.PI / 2);
            }

            // Oak boards, a stitched rug, and carved skirting at each landing.
            const width = w * 2 - 0.26, planks = Math.ceil(width / 0.43);
            for (let i = 0; i < planks; i++) {
                box([0x995737, 0xab6640, 0xad6d46, 0xa56039][i%4],
                    -width/2 + (i+0.5)*width/planks, 0.004, 0, width/planks - 0.008, 0.011, d*2 - 0.24);
            }
            for (let level = 0; level < stories; level++) {
                const y = level * 2.8;
                const ceiling = level === stories - 1 ? height - 0.2 : y + 2.6;
                const left = stories > 1 ? -w + 3.15 : -w + 0.22, right = w - 0.3;
                const middle = front * (left + right) / 2, span = right - left;
                const rw = Math.min(3.5, span * 0.40), rd = Math.min(1.42, d * 0.53);
                box(fabric, middle, y + 0.014, 0, rw*2, 0.008, rd*2);
                for (const side of [-1, 1]) {
                    box(brass, middle, y+0.019, side*(rd - 0.103), rw*2 - 0.18, 0.003, 0.024);
                    box(brass, middle + side*(rw - 0.103), y+0.019, 0, 0.024, 0.003, rd*2 - 0.18);
                    for (let i = -6; i <= 6; i++) {
                        box(linen, middle + side*rw, y+0.014, i*rd/7, 0.154, 0.007, 0.049);
                    }
                    box(oak, 0, y+0.132, side*(d-0.151), w*2-0.23, 0.264, 0.07);
                    box(walnut, 0, y+0.28, side*(d-0.166), w*2-0.23, 0.05, 0.095);
                    const strip = d - (level ? 0.1 : 0.85);
                    box(oak, front*(w-0.151), y+0.13, side*(d-0.1-strip/2), 0.07, 0.26, strip);
                }
                for (const [size, tint, lift] of [[0.78, brass, 0.02], [0.655, fabric, 0.024], [0.23, linen, 0.028]]) {
                    box(tint, middle, y+lift, 0, size, 0.004, size, 0, Math.PI/4);
                }

                // Above eye level, with beams stopping before the stairwell.
                for (const side of [-1, 0, 1]) {
                    box(walnut, middle, ceiling-0.077, side*d*0.62, span+0.3, 0.155, 0.15);
                }
                // Flush window trim, pleated curtains and brass tiebacks.
                for (const side of [-1, 1]) {
                    const az = side * (d - 0.194);
                    box(oak, 0, y+2.227, az, 1.67, 0.056, 0.064);
                    for (const s of [-1, 1]) {
                        for (let fold=0; fold<3; fold++) {
                            box(fold === 1 ? fabric : walnut, s*(0.526 + fold*0.089), y+1.56,
                                az-side*(fold%2)*0.042, 0.096, 1.31, 0.105, s*0.086);
                        }
                        box(brass,s*0.63, y+1.35, az-side*0.085,0.31,0.05,0.043);
                    }
                }
                // A hanging shade above the unobstructed center of the room.
                const ly = ceiling - Math.min(0.67, (ceiling-y-2.12)*0.58);
                stamp(cylinder, brass, middle, (ly+ceiling)/2, 0, 0.025, ceiling-ly, 0.025);
                stamp(cylinder, fabric, middle, ly, 0, 0.31, 0.17, 0.31);
                round(0xffbd41, middle, ly-0.10, 0, 0.224, 0.103, 0.224);
                // Warm glass stays luminous even under the opaque floor above.
                for (let i = colors.length - ball.attributes.position.count * 3; i < colors.length; i++) colors[i] *= 7;

                // Room-specific niches are shallow reliefs within the wall buffer.
                const px = front * Math.min(w * 0.59, w - 1.4), pz = -d;
                const panel = (tint, x, h, offset, width, tall, thick, angle=0) =>
                    box(tint, px+x, y+h, pz+offset, width, tall, thick, angle);
                if (id === 'inn' && level === 0) {
                    panel(walnut, 0, 0.813, 0.16, 2.12, 1.614, 0.08);
                    panel(0x351d26, 0, 0.68, 0.223, 1.52, 1.16, 0.061);
                    for (let i=-4; i<=4; i++) {
                        const h = 0.38 + 0.32 * Math.cos(i*1.94);
                        round(0xff7613, px+i*0.147, 0.31+h/2, pz+0.276, 0.099, h/2, 0.042, i*0.1);
                        for (let j = colors.length - ball.attributes.position.count * 3; j < colors.length; j++) colors[j] *= 8;
                    }
                    for (const h of [0.144,1.47]) panel(oak, 0, h, 0.24, 2.24, 0.14, 0.183);
                    for (const s of [-1,1]) panel(brass, s*0.874, 0.825, 0.216, 0.061, 1.124, 0.058);
                } else if (id === 'workshop') {
                    panel(walnut, 0, 1.31, 0.168, 2.11, 1.68, 0.094);
                    for (let i=-2; i<=2; i++) {
                        panel(brass, i*0.35, 1.32, 0.25, 0.093, 0.902, 0.076);
                        panel(i%2 ? linen : oak, i*0.35, 1.741, 0.269, 0.291, 0.173, 0.092);
                    }
                } else if (id === 'tower') {
                    panel(walnut, 0, 1.49, 0.151, 1.73, 1.73, 0.073);
                    panel(fabric, 0, 1.49, 0.205, 1.62, 1.62, 0.045);
                    for (let i=0; i<14; i++) {
                        const angle = i*2.4 + level;
                        const radius = Math.sqrt(i)*0.19;
                        const star = i%3 ? 0.041 : 0.093;
                        panel(brass, radius*Math.cos(angle), 1.49+radius*Math.sin(angle), 0.239, star, star, 0.025, Math.PI/4);
                    }
                } else {
                    panel(walnut, 0, 1.085, 0.16, 1.68, 2.05, 0.096);
                    for (let shelf = 0; shelf < 3; shelf++) {
                        const base = 0.32 + shelf*0.55;
                        panel(oak,0,base,0.24,1.74,0.084,0.162);
                        for (let i=-5; i<=5; i++) {
                            const h = 0.30 + 0.099 * Math.sin(i*2.7+shelf);
                            panel([0x9e3431,0xbc7d39,0x407966,0x3f5973][(i+5+shelf)%4],
                                i*0.131,base+0.04+h/2,0.254,0.118,h,0.084);
                        }
                    }
                }
            }
            const sideboard = town.boxes.find(b=>b.building===id && b.kind==='furniture');
            if (sideboard) {
                const x = sideboard.x-cx, z = sideboard.z-cz;
                box(oak,x,0.927,z,0.73,0.067,1.25);
                for (const side of [-1,1]) {
                    box(walnut, x-front*0.371,0.476,z+side*0.287,0.05,0.708,0.546);
                    round(brass,x-front*0.418,0.578,z+side*0.158,0.046,0.046,0.046);
                }
                if (id === 'inn') {
                    stamp(cylinder,linen,x,0.981,z,0.269,0.04,0.269);
                    for (let i=-1; i<=1; i++) round(brass,x+i*0.051,1.058,z+i*0.126,0.138,0.082,0.072);
                } else {
                    round(fabric,x,1.117,z,0.146,0.191,0.146);
                    stamp(cylinder,brass,x,1.296,z,0.082,0.102,0.082);
                    for(let i=-2; i<=2; i++) {
                        box(0x40744a,x,1.455,z+i*0.05,0.026,0.351,0.026,0,0);
                        round(i%2 ? linen : 0xf47839,x,1.639,z+i*0.05,0.053,0.067,0.046);
                    }
                }
            }
            const steel = 0x607183, copper = 0xd26a36, coal = 0x2a2738;
            const jarColors = [0x359488,0xc45235,0xc58640,0x7176ad];
            if (stories === 1) {
                // Two carved mountain panels above the supply tubs.
                for (const side of [-1,1]) {
                    const x=side*1.97, y=2.316;
                    box(walnut,x,y,d-0.174,1.86,1.37,0.109);
                    box(brass,x,y,d-0.232,1.748,1.248,0.025);
                    box(0x444775,x,y,d-0.251,1.68,1.18,0.023);
                    round(0xffc765,x+side*0.371,y+0.24,d-0.267,0.192,0.192,0.026);
                    for (let i=-10;i<=10;i++) {
                        const crest = 0.845-0.087*Math.abs(i+side*3);
                        const foothill = 0.38+0.115*Math.sin(i*0.33+side);
                        const col = x+i*0.078;
                        if (crest>0) box(0x97747b,col,y-0.58+crest/2,d-0.291,0.079,crest,0.022);
                        if (crest>0.65) box(linen,col,y-0.634+crest,d-0.305,0.079,0.108,0.014);
                        box(0x246362,col,y-0.58+foothill/2,d-0.318,0.079,foothill,0.019);
                    }
                }
            } else {
                // Pennants follow the staircase without projecting into it.
                for (const side of [-1,1]) {
                    const px = -front*(w-0.157), z = side*d*0.51;
                    box(oak,px,height-0.61,z,0.087,0.11,1.51);
                    box(fabric,px, height/2+0.22,z,0.044,height-1.65,1.17);
                    for(const edge of [-1,1]) {
                        box(brass,px+front*0.03,height/2+0.22,z+edge*0.501,0.021,height-1.65,0.031);
                    }
                    for(let y=1.94;y<height-1.07;y+=2.8) {
                        stamp(cube,brass,px+front*0.039,y,z,0.565,0.565,0.033,Math.PI/4,front*Math.PI/2);
                        stamp(cube,fabric,px+front*0.061,y,z,0.42,0.42,0.025,Math.PI/4,front*Math.PI/2);
                        stamp(cube,linen,px+front*0.077,y,z,0.15,0.15,0.019,Math.PI/4,front*Math.PI/2);
                    }
                }
            }
            for (const f of town.furnishings.filter(item => item.building === id)) {
                const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
                const add = (shape, tint, x,y,z, sx,sy,sz, roll=0) =>
                    stamp(shape, tint, f.x-cx+c*x+s*z, y, f.z-cz-s*x+c*z, sx,sy,sz,roll,f.yaw);
                const board = (...args) => add(cube, ...args);
                const drum = (tint,x,y,z,r,h) => add(cylinder,tint,x,y,z,r,h,r);
                const orb = (...args) => add(ball, ...args);
                const wide = f.yaw === Math.PI ? f.w : f.d;
                const bottle = (x,y,z,tint,size) => {
                    orb(tint,x,y+size*1.12,z,size,size*1.3,size);
                    drum(tint,x,y+size*2.37,z,size*0.51,size*0.8);
                    drum(brass,x,y+size*2.77,z,size*0.59,size*0.24);
                    drum(oak,x,y+size*3,z,size*0.37,size*0.23);
                };
                if (f.kind === 'shelves') {
                    const span = (f.h-0.24)/4;
                    board(walnut,0,f.h/2,-0.217,wide,f.h,0.066);
                    for (const side of [-1,1]) {
                        board(oak,side*(wide/2-0.052),f.h/2,0,0.104,f.h,0.5);
                        board(brass,side*(wide/2-0.05),f.h/2,0.252,0.021,f.h-0.21,0.013);
                    }
                    for (let k=0; k<=4; k++) {
                        const y = 0.154 + span*k;
                        board(oak,0,y-0.043,0,wide+0.05,0.086,0.526);
                        board(copper,0,y-0.02,0.266,wide,0.018,0.014);
                        if (k===4) break;
                        if (k===0) {
                            for (const side of [-1,1]) {
                                board(fabric,side*0.287,y+0.165,0,0.495,0.32,0.437);
                                board(brass,side*0.287,y+0.182,0.228,0.134,0.055,0.023);
                            }
                        } else if ((k === 1 || k === 3) && id === 'workshop') {
                            for (let i=-2; i<=2; i++) {
                                const x = i*0.232, h = 0.22+0.15*(1+Math.sin(k+i*2.4))*0.5;
                                drum(i%2?steel:copper,x,y+h/2,0,0.093,h);
                                for (const end of [0.02,h]) drum(brass,x,y+end,0,0.109,0.04);
                                drum(coal,x,y+h+0.022,0,0.043,0.018);
                            }
                        } else if (k === 2 || id === 'cottage') {
                            for (let i=0; i<4; i++) bottle((i-1.5)*0.29,y,0.07,jarColors[(i+k)%4],0.094+0.031*((i+k)%2));
                        } else {
                            for (let i=-4; i<=4; i++) {
                                const h=span*(0.60+0.197*Math.sin(i*1.73+k));
                                board(jarColors[(i+4+k)%4], i*0.125,y+h/2,0.02,0.114,h,0.33);
                                board(brass, i*0.125,y+h*0.75,0.19,0.102,0.017,0.015);
                            }
                        }
                    }
                } else if (f.kind === 'tub') {
                    const r=wide*0.466;
                    drum(oak,0,0.388,0,r,0.776);
                    for (const y of [0.072,0.66,0.769]) drum(y===0.769?brass:coal,0,y,0,r+0.021,0.058);
                    drum(walnut,0,0.799,0,r-0.045,0.016);
                    if (id==='workshop') {
                        for (let i=-2; i<=2; i++) {
                            const h = 0.41+0.19*Math.cos(i*2.5);
                            board(i%2?steel:copper,i*0.118,0.8+h/2,i%2*0.126,0.08,h+0.055,0.094,-i*0.12);
                        }
                    } else {
                        for (let i=0; i<8; i++) orb(i%3?0xd64d37:0xa6bb4f,0.22*Math.cos(i*0.785),0.874,0.22*Math.sin(i*0.785),0.101,0.101,0.101);
                        orb(0xee8431,0,0.935,0,0.14,0.144,0.14);
                    }
                } else if (f.kind === 'bench') {
                    board(oak,0,0.864,0,wide,0.133,1.02);
                    board(walnut,0,0.187,0,wide-0.13,0.145,0.86);
                    for (const side of [-1,1]) {
                        for (const z of [-0.36,0.36]) board(walnut,side*(wide/2-0.16),0.43,z,0.147,0.86,0.145);
                        board(copper,side*0.963,0.465,0,0.38,0.39,0.635);
                        board(brass,side*0.963,0.51,0.326,0.121,0.061,0.026);
                    }
                    board(fabric,0,0.938,0,1.33,0.016,1.025);
                    board(fabric,0,0.727,0.516,1.33,0.435,0.021);
                    board(brass,0,0.559,0.532,1.31,0.026,0.011);
                    if (id==='workshop') {
                        // Cast iron vise, copper inlays and a wheel on the bench.
                        board(steel,-0.694,1.015,0,0.588,0.16,0.48);
                        for (const side of [-1,1]) {
                            board(coal,-0.698+side*0.169,1.182,0,0.103,0.306,0.326);
                            board(brass,-0.698+side*0.169,1.333,0,0.125,0.049,0.337);
                        }
                        for (let i=0; i<3; i++) {
                            const tint = [brass,steel,coal][i];
                            orb(tint,0.793,1.269,0.048+i*0.035,0.298-i*0.082,0.298-i*0.082,0.038);
                        }
                        for(let i=0;i<12;i++) {
                            const a=i*Math.PI/6;
                            board(brass,0.793+Math.sin(a)*0.294,1.269+Math.cos(a)*0.294,0.049,0.073,0.1,0.048,-a);
                        }
                        board(oak,0.789,0.99,0,0.6,0.128,0.383);
                        board(linen,0.047,0.956,0.139,0.615,0.019,0.5);
                        for (let j=-2;j<=2;j++) board(walnut,0,0.968,j*0.075+0.114,0.235+j*0.034,0.008,0.01);
                    } else {
                        bottle(-0.823,0.937,0.007,fabric,0.204);
                        for(let i=0;i<4;i++) drum(linen,0.93,0.962+i*0.046,0,0.26,0.047);
                        orb(0xe7ac51,0,1.047,0,0.406,0.126,0.195);
                    }
                }
            }
            const geometry = new T.BufferGeometry();
            geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
            geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
            geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
            geometry.setIndex(indices); geometry.computeVertexNormals();
            const interior = new T.Mesh(geometry, material);
            interior.position.set(cx, 0, cz); interior.name = id + ' interior';
            interior.receiveShadow = true;
            world.add(interior);
        }
        world.userData.disposableTexture = paper;
    }
    if (typeof module === 'object' && module.exports) module.exports = { furnish };
    else root.Interiors = { furnish };
})(typeof globalThis !== 'undefined' ? globalThis : this);
