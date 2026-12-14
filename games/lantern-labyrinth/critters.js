/* Bellwick's small neighbors. Geometry is baked once per moving part.
   Local positive Z points toward the animal's nose. */
(function (root) {
    'use strict';
    const cream = 0xffefd1, ink = 0x211727, pink = 0xff9c98, gold = 0xffc447;
    const spots = [
        ['bird', 'Pip', 19.33, .864, 21.20, .72, 'Whistle to Pip', 'Pip sings two notes back.', 'Pip adds a third note.'],
        ['cat', 'Crumb', 25.6, .035, 25.4, -.98, 'Pet Crumb', 'Crumb leans into your hand.', 'A purr like a tiny forge.'],
        ['fox', 'Ember', 50, .035, 24, -1.55, 'Bow to Ember', 'Ember bows even lower.', 'Ember sweeps the grass with her tail.'],
        ['hare', 'Clover', 25, .035, 48, 2.83, 'Tap for Clover', 'Clover answers with two hops.', 'Two hops, just like before.']
    ];

    // Small, flat-shaded ellipsoids and tapered ears share one palette material.
    function painter(T) {
        const material = new T.MeshLambertMaterial({vertexColors:true});
        const round = new T.SphereGeometry(1, 7, 5), tip = new T.ConeGeometry(1, 2, 6);
        const rgb = new T.Color(), point = new T.Vector3(), rotation = new T.Euler();
        let coords = [], colors = [], indices = [];
        function dab(hex, x,y,z, w,h,d, roll=0, pitch=0, pointed=false) {
            const geo = pointed ? tip : round, base = coords.length / 3;
            rgb.setHex(hex).convertSRGBToLinear();
            rotation.set(pitch,0,roll);
            for (let i=0; i<geo.attributes.position.count; i++) {
                point.fromBufferAttribute(geo.attributes.position,i);
                point.set(point.x*w,point.y*h,point.z*d).applyEuler(rotation);
                coords.push(x+point.x,y+point.y,z+point.z);
                colors.push(rgb.r,rgb.g,rgb.b);
            }
            for (const i of geo.index.array) indices.push(base+i);
        }
        function finish(parent, x=0,y=0,z=0) {
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(coords,3));
            g.setAttribute('color', new T.Float32BufferAttribute(colors,3));
            g.setIndex(indices);
            g.computeVertexNormals();
            const mesh = new T.Mesh(g, material);
            mesh.position.set(x,y,z);
            parent.add(mesh);
            coords=[]; colors=[]; indices=[];
            return mesh;
        }
        return {dab,finish};
    }
    function sculpt(T, world, art, spot) {
        const [kind,name,x,y,z,yaw,action,first,again] = spot;
        const group = new T.Group();
        group.name = name; group.position.set(x,y,z); group.rotation.y = yaw;
        world.add(group);
        const {dab,finish} = art;
        const bird = kind==='bird', fox = kind==='fox', hare = kind==='hare';
        const coat = bird ? 0x3298ca : fox ? 0xd94822 : hare ? 0xdcc4ac : 0xe99633;
        const trim = bird ? 0x204585 : fox ? 0x641d21 : hare ? 0x6b515e : 0xb54921;
        const scale = bird ? .68 : fox ? 1.28 : hare ? .95 : 1;
        group.scale.setScalar(scale);
        dab(coat,0,.283,-.045,.229,.262,.30,0,.39);
        dab(bird?gold:cream,0,.29,.137,.168,.207,.154);
        if (bird) {
            dab(trim,0,.208,-.365,.122,.05,.258,0,.25);
            dab(0x5ddede,0,.25,-.365,.047,.025,.221,0,.25);
        } else if (hare) dab(cream,0,.25,-.32,.10,.11,.102);
        for (const s of [-1,1]) {
            if (!bird) {
                dab(coat,s*.158,.158,-.107,.12,.147,.195);
                dab(fox?trim:cream,s*.093,.16,.153,.064,.16,.072);
            }
            dab(bird?gold:cream,s*.096,.05,.21,.075,.047,.111);
        }
        const body = finish(group);
        dab(coat,0,.029,0,.252,.204,.206);
        if (!bird) {
            dab(cream,0,-.047,.144,.15,.092,fox ? .169 : .083);
            dab(hare?pink:ink,0,-.015,fox ? .302 : .219,.038,.029,.026);
            if (!hare) {
                dab(0x128479,0,-.156,0,.181,.051,.161);
                dab(gold,0,-.188,.148,.047,.049,.044);
            }
        } else {
            dab(gold,0,-.019,.226,.081,.093,.044,0,Math.PI/2,true);
            dab(0x58dfe4,0,.222,-.092,.049,.038,.148,0,.48);
        }
        for (const s of [-1,1]) {
            if (!bird) {
                const len = hare ? .244 : .142, spread = hare ? .32 : .41;
                dab(hare?coat:trim,s*.155,.119+len*.55,0,.104,len,.081,-s*spread,0,!hare);
                dab(pink,s*.155,.119+len*.55,.05,.059,len*.75,.035,-s*spread,0,!hare);
            }
            const ex = s*.112;
            dab(ink,ex,.046,.177,.041,.054,.034);
            dab(cream,ex-.011,.065,.208,.014,.014,.01);
            if (!bird && !hare) dab(trim,s*.19,-.009,.112,.054,.016,.042,.29*s);
        }
        if (kind === 'cat') {
            for (let i=-1; i<=1; i++) dab(trim,.058*i,.181,.104,.019,.055,.034,0,-.69);
        }
        const head = finish(body,0,.499,.14);
        let tail, wings;
        if (bird) {
            wings = [-1, 1].map(s => {
                dab(trim,s*.051,-.109,-.082,.055,.183,.18,0,.62);
                dab(0x66e5df,s*.078,-.069,-.053,.037,.096,.122,0,.62);
                return finish(body,s*.187,.388,-.032);
            });
        } else if (!hare) {
            dab(coat,.17,.066,0,.116,.145,.216,-.67);
            dab(coat,.349,.19,0,.134,.216,.129,-.76);
            dab(cream,.46,.332,0,.103,.143,.11,-.42);
            tail = finish(body,0,.113,-.216);
        }
        return {kind,group,body,head,tail,wings,yaw,x,z,action:'F · '+action,first,again,visits:0,until:0};
    }

    function create(T,world) {
        const art = painter(T);
        const friends = spots.map(spot=>sculpt(T,world,art,spot));
        // One reusable little burst above the current friend, no light or texture.
        for (const s of [-1,1]) art.dab(gold,s*.041,.041,0,.062,.087,.057,-s*.62);
        art.dab(gold,0,-.027,0,.099,.079,.065,0,Math.PI,true);
        const heart = art.finish(world);
        heart.visible = false;
        let time = 0, favorite = null;
        function nearby(player) {
            for (const f of friends) {
                const dx=f.x-player.x, dz=f.z-player.z;
                if (dx*dx+dz*dz < 2.25*2.25) return f;
            }
            return null;
        }
        function prompt(player) {
            const f = nearby(player);
            if (!f) return '';
            if (time < f.until) return f.visits===1 ? f.first : f.again;
            return f.action;
        }
        function interact(player) {
            const f = nearby(player);
            if (!f) return false;
            if (time >= f.until) {
                f.until = time+2.6; f.visits++;
                favorite = f;
            }
            return true;
        }
        function update(dt, player, reducedMotion, outside) {
            time += dt;
            heart.visible = false;
            for (const f of friends) {
                const dx=player.x-f.x, dz=player.z-f.z, distance=dx*dx+dz*dz;
                f.group.visible = distance < 24*24;
                if (!f.group.visible) continue;
                const responding = time < f.until && outside;
                const u = responding ? 1-(f.until-time)/2.6 : 0;
                const wave = reducedMotion ? Number(responding) : Math.sin(u*Math.PI);
                const idle = reducedMotion ? 0 : Math.sin(time*2.1+f.z);
                const target = responding && distance>.04 ? Math.atan2(dx,dz) : f.yaw;
                const turn = target - f.group.rotation.y;
                f.group.rotation.y += Math.atan2(Math.sin(turn),Math.cos(turn))*(reducedMotion ? 1 : 1-Math.exp(-dt*6));
                f.head.rotation.y = .22*idle*(1-wave);
                f.head.rotation.x = -.11 + .08*idle + (f.kind==='fox' ? .73 : -.35)*wave;
                f.head.rotation.z = f.kind==='cat' ? .43*wave : 0;
                f.body.scale.y = 1+.026*idle;
                if (f.kind==='hare') {
                    f.body.position.y = reducedMotion || u>.63 ? 0 : .29*Math.abs(Math.sin(u/.63*2*Math.PI));
                } else if (f.kind==='bird') {
                    f.body.position.y = reducedMotion ? 0 : .65*wave;
                    const lift = wave*(reducedMotion ? .35 : 1+.95*Math.sin(27*time));
                    f.wings[0].rotation.z = -lift;
                    f.wings[1].rotation.z = lift;
                } else f.tail.rotation.z = .17*idle + wave*(reducedMotion ? .2 : .48*Math.sin(9*time));
                if (responding && f===favorite) {
                    heart.visible = true;
                    heart.position.set(f.x,f.group.position.y+1.06+f.body.position.y*f.group.scale.y+(reducedMotion ? .25 : .58*u),f.z);
                    heart.rotation.y = Math.atan2(dx,dz);
                    heart.scale.setScalar(Math.min(1, wave*3));
                }
            }
        }
        return {prompt,interact,update};
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = {create};
    else root.Critters = {create};
})(typeof globalThis !== 'undefined' ? globalThis : this);
