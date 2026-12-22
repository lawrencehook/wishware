// Shared by the dungeon and the field guide. Only gameplay needs attack markers.
(() => {
    'use strict';
    let creatureForms,transform,vertex,color,n,normalMatrix;
    const templates = new Map();
    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return t * t * (3 - 2 * t);
    }
    // Rigid meshes already have shoulder and hip pivots. Drive those directly
    // from the combat clocks so cancelling a warning immediately releases it.
    function poseNative(enemy, clock, swing, winding, strike, stagger, moving, rush, laneCast, time, fire) {
        const body = this.body;
        const source = fire && fire.id === enemy.id;
        if (this.eyes) {
            // The lit face is one mesh with its origin through the pupils.
            // Keep the glints open during warnings and close on a stagger.
            const hold = winding || enemy.signal || (source && fire.initial);
            const beat = Math.abs((clock + .41) % 4.7 - .16);
            const blink = hold ? 0 : Math.max(ease((.115 - beat) / .085), stagger);
            this.eyes.scale.y = 1 - .94 * blink;
            this.eyes.position.x = hold ? 0 : .005 * Math.sin(clock * 1.8);
        }
        // A cancelled bell also starts the attack cooldown. Keep the entire
        // impact inside the hit flash (.18 s) so a stagger cannot fake a slam.
        const impact = stagger || enemy.flash > 0 || source && fire.initial ? 0 : ease((strike - .28) * 3);
        if (enemy.tier === 'wanderer') {
            // Point one wick at the lookout's beacon and stretch the other
            // toward the patrol. Drop the signal just before the call ends.
            const t = enemy.signal ? 1 - (enemy.signal - time) / .95 : 0;
            const call = ease(t * 2.6) * ease((1 - t) * 6);
            body.rotation.z = .095 * call;
            body.position.y += .085 * call;
            const idle = .19 + .09 * Math.sin(clock * 3);
            for (let i=0; i<this.limbs.length; i++) {
                const {arm, side}=this.limbs[i];
                arm.rotation.x = .36 + side * .17 * swing + .9 * strike - .28 * call;
                arm.rotation.z = side * (idle + ((side > 0 ? 2.66 : 1.27) - idle) * call);
            }
            return;
        }
        if (enemy.tier === 'hunter') {
            // Cup both wings above the eyes, hover for a beat, then sweep
            // down as the violet ring lands. Ordinary hunters keep flapping.
            // The alcove moth's opening Embers persist for three burns.
            // Its ordinary brand uses markClock and can be interrupted.
            const embers = source && fire.kind === 'Embers';
            const phase = embers && fire.initial ? 1 - (fire.next - time) / this.markDelay :
                enemy.markClock > 0 ? winding : 0;
            const drop = ease((phase - .88) / .12);
            const gather = ease(phase * 1.85) * (1 - drop);
            // The next burn is .85 s after ignition. Only the first
            // pulse gets a downstroke, even if the Ranger stays in it.
            const age = embers ? .85 - (fire.next - time) : 0;
            const release = embers && !fire.initial && fire.pulses === 2 ? ease((.18 - age) / .09) : 0;
            // The moth strafes as it casts. Keep its face on the marked
            // patch even when the feet switch between pursuit and sidesteps.
            // Only turn the body. The ground ring stays in world space.
            const focus = embers && fire.initial ? 1 : release;
            body.rotation.y = 0;
            if (focus && Number.isFinite(fire.x)) {
                const turn = Math.atan2(enemy.x-fire.x,enemy.z-fire.z) - enemy.heading;
                body.rotation.y = focus * (turn > Math.PI ? turn - 2*Math.PI : turn < -Math.PI ? turn + 2*Math.PI : turn);
            }
            const slap = phase > 0 ? drop : embers ? release : enemy.caster ? impact : 0;
            const flap = .52 + .44 * Math.sin(clock * (moving ? 13 : 7)) +
                (embers && fire.initial ? 0 : .35 * strike);
            body.position.y += .13 * gather - .10 * slap;
            body.rotation.x += .15 * gather - .14 * slap;
            for (let i=0; i<this.limbs.length; i++) {
                const {arm, side}=this.limbs[i];
                arm.rotation.y = -side * (flap * (1 - gather - slap) + .41 * gather + .08 * slap);
                arm.rotation.z = side * (.1 * Math.sin(clock * 5) * (1 - gather) - .22 * stagger +
                    .77 * gather - .54 * slap);
            }
            return;
        }
        // A close bell has a broad backswing, a held overhead pose and
        // two descending fists. Keep the feet planted and the face targetable.
        const brace = enemy.bellClock > 0 ? ease(winding * 1.65) : 0;
        const drop = enemy.bellClock > 0 ? ease((winding - .84) / .16) : 0;
        const lift = brace * (1 - drop);
        const slam = enemy.tier === 'guardian' ? Math.max(impact, drop) : 0;
        if (lift || slam) {
            body.scale.y *= 1 - .048 * lift - .09 * slam;
            body.rotation.x += .10 * lift - .12 * slam;
        }
        for (let i=0; i<this.limbs.length; i++) {
            const {arm, leg, side}=this.limbs[i];
            if (enemy.tier === 'sentinel') {
                leg.rotation.x = side * swing * 0.28;
                arm.rotation.z = side * (0.6 * winding - 0.22 * strike);
                arm.rotation.x = -0.85 * (rush ? 1 : winding);
            } else {
                leg.rotation.x = side * swing * 0.44;
                const echo = enemy.echoClock > 0 ? winding : 0;
                arm.rotation.z = side * (.31 + .5 * echo + .52 * lift + .86 * Math.sin(Math.PI * brace) - .5 * slam);
                arm.rotation.x = .14 - side * swing * .2 + 2.6 * echo + 2.62 * lift + 1.07 * slam;
            }
        }
    }

    window.makeDungeonEnemy = function(THREE, mesh, enemy, DungeonCombat) {
        if (!creatureForms) {
            const profile = (pairs,n=12) => new THREE.LatheGeometry(
                pairs.map(([r,y])=>new THREE.Vector2(r,y)),n);
            transform = new THREE.Object3D();
            vertex = new THREE.Vector3();
            color = new THREE.Color();
            n = new THREE.Vector3();
            normalMatrix = new THREE.Matrix3();
            creatureForms = {
                shell: new THREE.SphereGeometry(1,10,7),
                bead: new THREE.SphereGeometry(1,6,4),
                lens: new THREE.SphereGeometry(1,14,8),
                gem: new THREE.OctahedronGeometry(1),
                horn: new THREE.ConeGeometry(1, 1, 8),
                band: new THREE.CylinderGeometry(1, 1, 1, 10),
                rim: profile([[.8,-.5],[1,-.4],[1,.28],[.85,.5]],12),
                braid: profile([[1,-.5],[.994,.5]],32),
                bell: profile([[0,-.5],[1,-.47],[.98,-.39],[.87,-.28],[.78,-.12],[.72,.18],
                    [.66,.32],[.53,.44],[.28,.5],[0,.5]],24),
                fold: profile([[.15,-.5],[1,-.47],[.94,-.35],[.81,-.03],[.59,.49],[0,.5]],16),
                wing: profile([[0,-1],[.37,-.77],[.78,-.43],[1,-.09],[.89,.29],[.53,.66],[0,1]],10)
            };
        }
        const group = new THREE.Group(), { tier, height } = enemy;
        const body = new THREE.Group();
        group.add(body);
        body.scale.setScalar(height);
        const stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .68 });
        const light = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
        const ink = 0x10122b, blue = 0x353669, glass = 0x68ffe1, brass = 0xe6a34d, amber = 0xffd07b;
        const garnet = 0x941e44, ivory = 0xffe0a2, coal = 0x251732;
        const bronze=0x8e4b32, highlight=0xffdf8c, plum=0x331831, claret=0x6d1e38;
        const sides = [-1, 1], limbs = [];
        // Cache only immutable CPU arrays, never rendered geometry or materials.
        // Opposite limbs use the same data unless their actual shape differs.
        // Disposing one actor releases its own GPU buffers, never another's.
        const key = tier + (enemy.caster?'_moth':'') + (window.CreatureSurface?'_coat':'');
        if(!templates.has(key))templates.set(key,Object.create(null));
        const parts=templates.get(key);
        function part(slot, x, y, z, paint, material = stone) {
            if(!parts[slot])parts[slot]=bake(paint,material===stone);
            const data=parts[slot], geometry = new THREE.BufferGeometry();
            geometry.setIndex(new THREE.BufferAttribute(data.index,1));
            geometry.setAttribute('position', new THREE.BufferAttribute(data.xyz,3));
            geometry.setAttribute('normal', new THREE.BufferAttribute(data.normals,3));
            geometry.setAttribute('color', new THREE.BufferAttribute(data.rgb,3));
            if(data.uv){
                if(!stone.normalMap)window.CreatureSurface.field(geometry,stone,data.uv);
                else geometry.setAttribute('uv',new THREE.BufferAttribute(data.uv,2,true));
            }
            return mesh(geometry, material, body, x, y, z);
        }
        function bake(paint, textured) {
            const xyz = [], rgb = [], normals=[], index=[], uv=[];
            function stamp(shape, tint, dx, dy, dz, sx, sy, sz, roll = 0, pitch = 0, surface='metal') {
                const form=creatureForms[shape], points=form.attributes.position, base=xyz.length/3;
                transform.position.set(dx, dy, dz);
                transform.rotation.set(pitch, 0, roll);
                transform.scale.set(sx, sy, sz);
                transform.updateMatrix();
                normalMatrix.getNormalMatrix(transform.matrix);
                color.setHex(tint).convertSRGBToLinear();
                if(textured&&window.CreatureSurface)
                    window.CreatureSurface.pack({geometry:form,userData:{surface}},uv,base);
                for(let i=0;i<(form.index||points).count;i++)index.push(base+(form.index?form.index.getX(i):i));
                for (let i = 0; i < points.count; i++) {
                    vertex.fromBufferAttribute(points, i);
                    n.fromBufferAttribute(form.attributes.normal,i).applyNormalMatrix(normalMatrix);
                    const u=vertex.x,v=vertex.y,w=vertex.z;
                    // Cool, deep creases under raised edges, worn gold on the
                    // ridges. The eight pleats carry through the flared hem.
                    let gain=1;
                    if(textured){
                        const edge=Math.max(0,n.y*.5-n.z*.35-n.x*.33);
                        const patina=.09*Math.sin(23*u+7*w+3*v)+.055*Math.cos(31*v+6*u);
                        gain=.78+.18*v+.18*n.y+.42*edge+patina;
                        if(shape==='fold'){
                            const wave=Math.cos(8*Math.atan2(u,w)+.7*v);
                            const pleat=1+(.04-.03*v)*wave;
                            vertex.x*=pleat;vertex.z*=pleat;
                            gain*=.95+.32*wave;
                        }
                        if(shape==='braid'){
                            const wave=Math.cos(8*Math.atan2(u,w));
                            vertex.y+=1.6*wave;
                            vertex.x*=1-.035*wave;vertex.z*=1-.035*wave;
                        }
                        if(shape==='bell')gain*=1+.22*Math.cos(8*Math.atan2(u,w)+.7*v);
                        if(shape==='rim')gain*=v>.28?1.42:v<-.4?.6:1;
                        if(shape==='wing')gain*=.95+.23*Math.cos(v*9+u*4)+.16*Math.sin(11*u);
                        gain=Math.max(.21,gain);
                    }else if(shape==='lens')gain=1-.42*v-.18*u;
                    vertex.applyMatrix4(transform.matrix);
                    xyz.push(vertex.x, vertex.y, vertex.z);
                    normals.push(n.x,n.y,n.z);
                    rgb.push(color.r*gain,color.g*gain,color.b*(.17+.83*gain));
                }
            }
            paint(stamp);
            return {xyz:new Float32Array(xyz),rgb:new Float32Array(rgb),normals:new Float32Array(normals),
                index:new Uint16Array(index),uv:uv.length?new Uint16Array(uv):null};
        }
        // Keep the dark sockets on the face. Only the irises, pupils and
        // pearly highlights narrow on a blink, all in the former light draw.
        function eyes(level, spacing, z, width, height, tint) {
            group.userData.eyes=part('eyes',0,level,0,add=>{
                for(const s of spacing?sides:[0]){
                    const x=s*spacing;
                    add('lens',tint,x,0,z,width,height,.019,-s*.12);
                    add('shell',ink,x*.94,.001,z-.017,width*.51,height*.71,.009,-s*.12);
                    add('bead',0xfffbe4,x*.94-width*.25,height*.32,z-.025,width*.23,height*.21,.006);
                    add('gem',ivory,x+width*.29,-height*.38,z-.023,width*.11,height*.115,.005);
                }
            },light);
            group.userData.eyes.userData.preserveEye=true;
        }
        if (tier === 'wanderer') {
            // A drowned lamplighter. Split cloak, brass hood and a suspended wick.
            part('body', 0, 0, 0, add => {
                add('fold',0x186676,0,.43,0,.214,.45,.168,0,0,'hide');
                add('rim',0x298f88,0,.229,0,.219,.027,.174,0,0,'hide');
                add('rim',brass,0,.244,0,.212,.009,.171);
                add('fold',0x30928b,0,.646,0,.23,.20,.17,0,0,'hide');
                add('band',0x603831,0,.553,0,.233,.067,.172,0,0,'hide');
                add('rim',brass,0,.583,0,.242,.022,.183);
                add('rim',bronze,0,.52,0,.226,.013,.173);
                add('rim',0x145665,0,.709,0,.177,.087,.159,0,0,'hide');
                add('rim',0x52b7a1,0,.741,0,.186,.035,.16,.05,0,'hide');
                add('shell',ink,0,.84,0,.164,.168,.16,0,0,'hide');
                add('fold',0x215f69,0,.95,0,.187,.137,.18,0,0,'hide');
                add('band',bronze,0,.902,0,.187,.04,.185);
                add('rim',brass,0,.888,0,.206,.027,.201);
                add('rim',highlight,0,.893,0,.207,.008,.202);
                add('rim',brass,0,1.001,0,.103,.023,.1);
                add('gem',ivory,0,1.036,0,.032,.049,.032);
                add('gem',bronze,0,.51,-.17,.095,.132,.042);
                add('gem',brass,0,.515,-.186,.077,.111,.035);
                add('gem',0x104756,0,.515,-.195,.06,.084,.034);
                add('gem',glass,0,.518,-.209,.044,.067,.026);
                for (const s of sides) {
                    add('shell',0x08112b,s*.061,.838,-.15,.049,.059,.021,-s*.12);
                    // Two buff-edged lapels and a running stitch on each seam.
                    add('bead',0x154054,s*.07,.644,-.127,.036,.111,.021,-s*.63,0,'hide');
                    add('gem',brass,s*.083,.665,-.148,.011,.085,.009,-s*.63);
                    add('bead',brass,s*.123,.553,-.148,.017,.017,.012);
                    for(let i=0;i<5;i++){
                        add('gem',0xf6c481,s*(.086-.009*i),.272+.039*i,-.143+.006*i,.008,.017,.009,-s*.54);
                    }
                    add('bead',brass,s*.145,.81,-.062,.018,.035,.023);
                }
                for (let i = 0; i < 7; i++) {
                    const angle = i * 2 * Math.PI / 7;
                    add('horn', i % 2 ? 0x136565 : 0x11354a, 0.14 * Math.cos(angle), 0.167,
                        0.095 * Math.sin(angle), 0.095, 0.18 + (i % 3) * 0.053, 0.085, Math.PI,0,'hide');
                }
            });
            eyes(.837,.061,-.165,.035,.045,glass);
            for (const side of sides) {
                const arm = part('arm', side * 0.185, 0.64, 0, add => {
                    add('bead',0x2f9b94,0,-.018,0,.073,.081,.077,0,0,'hide');
                    add('fold',0x206479,0,-.13,0,.08,.26,.075,0,0,'hide');
                    add('rim',0x43a799,0,-.172,0,.071,.045,.073,0,0,'hide');
                    add('band',bronze,0,-.23,0,.08,.044,.078);
                    add('rim',brass,0,-.249,0,.084,.025,.081);
                    add('bead',highlight,0,-.227,-.08,.012,.012,.008);
                    add('gem', glass, 0, -0.29, 0, 0.055, 0.08, 0.05);
                });
                limbs.push({ side, arm });
            }
        } else if (tier === 'hunter') {
            // Lantern moth. Twin eyespots and forked hindwings sweep back on approach.
            const glow = enemy.caster ? 0xffacf5 : amber;
            part('body', 0, 0, 0, add => {
                add('shell',coal,0,.42,0,.155,.36,.138,0,0,'shell');
                add('shell',enemy.caster?0x8d33c6:0xbc512b,0,.635,0,.183,.17,.17,0,0,'fur');
                add('shell',ink,0,.85,0,.165,.16,.15,0,0,'fur');
                for(let i=0;i<3;i++){
                    const y=.502-i*.111, r=.151-i*.009;
                    add('rim',enemy.caster?0x8449ab:0xb7603d,0,y,0,r,.042,r*.93,0,0,'shell');
                    add('gem',glow,0,y,-.135,.058-i*.01,.039,.028);
                }
                for (const s of sides) {
                    add('horn', brass, s * 0.117, 1.01, 0, 0.029, 0.235, 0.026, -s * 0.54);
                    add('bead',glow,s*.17,1.11,0,.023,.028,.018);
                    add('bead',0x130c28,s*.083,.863,-.112,.07,.08,.046);
                    for(let k=0;k<4;k++){
                        add('bead',k%2?glow:ivory,s*(.031+k*.031),.712+.018*k,-.14+.008*k,
                            .032,.07,.046,-s*(.28+.14*k),0,'fur');
                    }
                    add('gem', brass, s * 0.15, 0.46, -0.117, 0.03, 0.16, 0.025, s * 0.32);
                }
                if(enemy.caster){
                    add('gem',0x7839aa,0,1.095,-.03,.066,.101,.038);
                    add('gem',glow,0,1.097,-.052,.045,.087,.031);
                    add('gem',ivory,-.009,1.107,-.082,.009,.032,.006);
                }
            });
            eyes(.863,.083,-.151,.052,.064,glow);
            for (const side of sides) {
                const arm = part('wing'+side, side * 0.1, 0.64, 0.035, add => {
                    const tilt = -side * 0.78;
                    add('wing',ink,side*.212,.106,0,.235,.392,.041,tilt,0,'membrane');
                    add('wing',enemy.caster?0xbf5dea:0xed7a32,side*.207,.11,-.024,.203,.351,.035,tilt,0,'membrane');
                    add('wing',enemy.caster?0x6733bf:garnet,side*.16,-.185,0,.159,.232,.045,side*.46,0,'membrane');
                    add('horn', brass, side * 0.255, -0.415, 0, 0.05, 0.276, 0.03, Math.PI + side * 0.2);
                    add('bead',ink,side*.27,.17,-.058,.096,.101,.025);
                    add('bead',glow,side*.27,.17,-.075,.069,.074,.022);
                    add('bead',ink,side*.27,.17,-.088,.043,.05,.018);
                    add('bead',ivory,side*.285,.185,-.104,.019,.021,.009);
                    for(let k=0;k<4;k++){
                        const a=.05+.421*k;
                        add('gem',ivory,side*(.272+.116*Math.cos(a)),.169+.125*Math.sin(a),-.058,
                            .015,.026,.009,-side*a);
                    }
                    add('wing',glow,side*.177,-.2,-.037,.082,.129,.024,side*.46,0,'membrane');
                });
                limbs.push({ side, arm });
            }
        } else if (tier === 'sentinel') {
            // Six-legged scarab. The paired tusks close up before a charge.
            part('body', 0, 0, 0, add => {
                add('shell', ink, 0, 0.49, 0.02, 0.268, 0.34, 0.245);
                add('shell', blue, 0, 0.85, 0, 0.17, 0.16, 0.17);
                add('horn', ivory, 0, 0.985, -0.16, 0.06, 0.26, 0.053, 0, -0.48);
                for (const s of sides) {
                    add('shell', 0x5d4d91, s * 0.132, 0.495, -0.06, 0.139, 0.266, 0.163, -s * 0.16);
                    add('gem', brass, s * 0.17, 0.5, -0.18, 0.04, 0.177, 0.032, -s * 0.2);
                }
            });
            part('eyes', 0, 0, 0, add => {
                for (const s of sides) add('gem', 0xff7857, s * 0.073, 0.85, -0.135, 0.062, 0.028, 0.023, s * 0.34);
                add('gem', 0xff7857, 0, 0.52, -0.215, 0.032, 0.18, 0.032);
            }, light);
            for (const side of sides) {
                const arm = part('arm'+side, side * 0.17, 0.67, -0.09, add => {
                    add('gem', brass, side * 0.093, 0.034, 0, 0.078, 0.165, 0.071, -side * 1.12);
                    add('horn', ivory, side * 0.2, 0.196, -0.045, 0.075, 0.307, 0.064, side * 0.2, -0.42);
                });
                const leg = part('leg'+side, 0, 0.44, 0, add => {
                    for (let i = -1; i <= 1; i++) {
                        const s = i === 0 ? -side : side;
                        add('gem', blue, s * 0.281, -0.035, i * 0.173, 0.071, 0.178, 0.058, s * 1.3);
                        add('horn', 0x7465ae, s * 0.407, -0.231, i * 0.173, 0.066, 0.418, 0.066, Math.PI + s * 0.12);
                    }
                });
                limbs.push({ side, arm, leg });
            }
        } else {
            // A walking bell. The red enamel hangs from a blackened bronze
            // yoke, with chased goldwork and a brass clapper.
            part('body', 0, 0, 0, add => {
                add('bell',0x9f2444,0,.495,0,.266,.451,.231,0,0,'shell');
                add('band',plum,0,.27,0,.272,.063,.231);
                add('rim',bronze,0,.282,0,.285,.083,.241);
                add('rim',brass,0,.291,0,.286,.039,.244);
                add('rim',highlight,0,.307,0,.284,.012,.243);
                add('rim',brass,0,.344,0,.262,.018,.228);
                add('braid',highlight,0,.377,0,.242,.009,.21);
                add('rim',bronze,0,.63,0,.19,.036,.168);
                add('rim',brass,0,.648,0,.193,.023,.17);
                add('band',coal,0,.699,0,.147,.096,.142);
                add('rim',brass,0,.718,0,.152,.022,.149);
                add('shell',brass,0,.22,-.026,.07,.087,.07);
                add('rim',bronze,0,.2,-.026,.072,.023,.072);
                // Flecks of turquoise oxidation where the gilt trail ends.
                for(let k=-7;k<=7;k++){
                    const a=k*Math.PI/8;
                    add('gem',k%2?highlight:0x61988b,.274*Math.sin(a),.279,-.237*Math.cos(a),.014,.016,.014);
                    if(k%2===0)continue;
                    const sn=Math.sin(a),cs=Math.cos(a);
                    add('gem',bronze,.205*sn,.48,-.175*cs,.025,.127,.024);
                    add('gem',brass,.216*sn,.465,-.187*cs,.017,.072,.018);
                }
                add('gem',claret,0,.5,-.175,.127,.165,.053);
                add('gem',brass,0,.51,-.188,.105,.145,.041);
                add('gem',plum,0,.51,-.208,.078,.111,.039);
                add('gem',0xff6d44,0,.51,-.222,.060,.084,.034);
                add('gem',highlight,-.014,.548,-.243,.013,.023,.008);
                add('shell',0x352036,0,.852,0,.165,.166,.151);
                add('rim',bronze,0,.773,0,.157,.031,.149);
                add('rim',brass,0,.786,0,.159,.012,.151);
                add('band',plum,0,.936,0,.164,.073,.163);
                add('rim',brass,0,.951,0,.185,.055,.177);
                add('rim',highlight,0,.961,0,.185,.012,.177);
                // The cyclops lens is inset between the two halves of a brow.
                add('shell',bronze,0,.851,-.148,.089,.086,.035);
                add('shell',brass,0,.851,-.166,.083,.08,.029);
                add('shell',ink,0,.851,-.176,.075,.072,.028);
                for(const s of sides){
                    add('gem',brass,s*.105,.892,-.124,.071,.034,.043,s*.22);
                    add('bead',bronze,s*.148,.842,-.028,.034,.055,.048);
                    add('gem',highlight,s*.148,.842,-.074,.018,.034,.017);
                    add('gem',claret,s*.098,.941,-.145,.022,.025,.024);
                }
                for (const s of [-1,0,1]){
                    add('horn',ivory,s*.126,1.021,-.058,.052,s?.152:.232,.043,-s*.28);
                    add('rim',brass,s*.115,.978,-.058,.05,.028,.045,-s*.28);
                }
                add('gem',claret,0,.951,-.175,.041,.055,.018);
                add('gem',highlight,0,.958,-.189,.013,.025,.01);
            });
            eyes(.851,0,-.198,.063,.061,amber);
            for (const side of sides) {
                const arm = part('arm', side * 0.235, 0.655, 0, add => {
                    add('band',ink,0,-.191,0,.071,.29,.069);
                    add('shell',garnet,0,0,0,.139,.142,.145,0,0,'shell');
                    add('rim',bronze,0,-.047,0,.144,.056,.144);
                    add('rim',brass,0,-.037,0,.146,.024,.146);
                    add('gem',brass,0,.018,-.14,.046,.063,.018);
                    add('gem',plum,0,.018,-.153,.025,.037,.014);
                    add('bead',bronze,0,-.165,0,.081,.085,.079);
                    add('rim',highlight,0,-.163,0,.08,.017,.078);
                    add('band',bronze,0,-.276,0,.098,.155,.097);
                    add('rim',brass,0,-.225,0,.106,.049,.106);
                    add('rim',brass,0,-.323,0,.105,.035,.107);
                    add('gem',highlight,0,-.277,-.099,.023,.041,.012);
                    for(const s of sides)add('gem',plum,s*.034,-.274,-.094,.012,.034,.013,-s*.32);
                    add('bead',coal,0,-.358,0,.107,.062,.102);
                    for(const k of [-1,0,1])add('bead',brass,k*.051,-.377,-.053,.032,.042,.047);
                });
                const leg = part('leg', side * 0.125, 0.29, 0, add => {
                    add('band',ink,0,-.141,0,.075,.254,.073);
                    add('rim',bronze,0,-.165,0,.088,.051,.086);
                    add('shell',brass,0,-.223,-.035,.101,.075,.132);
                    add('band',coal,0,-.264,-.035,.099,.049,.127);
                });
                limbs.push({ side, arm, leg });
            }
        }
        if(stone.normalMap){
            // Preserve the stamped relief under the game's warning glow.
            // Reuse the same atlas fetch, shading crevices less than gilt edges.
            const coat=stone.onBeforeCompile;
            stone.customProgramCacheKey=()=> 'bellwick-native-enamel-v1';
            stone.onBeforeCompile=(shader,renderer)=>{
                coat(shader,renderer);
                shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
                    '#include <emissivemap_fragment>\n'+
                    'diffuseColor.rgb *= clamp(1. + 1.25 * grain, .62, 1.45);\n'+
                    'roughnessFactor = max(.49, roughnessFactor);\n'+
                    'totalEmissiveRadiance *= .14 + .86 * clamp(dot(diffuseColor.rgb, vec3(.9, .7, .4)), .0, 1.);');
            };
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
            group.userData.ward = part('ward',0,0.46,-0.245,add=>{
                add('gem',brass,0,0,0,0.246,0.28,0.039);
                add('gem',ink,0,0,-0.02,0.21,0.244,0.036);
                add('gem',amber,0,0,-0.049,0.069,0.162,0.034);
                for (const side of sides) add('gem',amber,0.128*side,0,-0.038,0.029,0.059,0.025);
            },light);
        }
        Object.assign(group.userData, { stone, body, warning, sweep, sparks, limbs, poseNative,
            markDelay: DungeonCombat?.MARK_DELAY, stride: 0 });
        return group;
    };
})();
