// Ranks use two bits per discipline. Points are derived from permanent XP.
(function(root) {
    'use strict';
    const Rules = typeof module !== 'undefined' && module.exports ? require('./combat-rules.js') : root.CombatRules;
    // The worker loads combat after the arts script.
    const combat = typeof module !== 'undefined' && module.exports ? () => require('./combat.js') : () => root.DungeonCombat;
    const paths = [
        ['Archery','J · Hold to shoot', ['Swift string','20% shorter recovery'], ['True flight','Arrows pass through one more enemy'], ['Eagle eye','Every third volley deals 50% more damage']],
        ['Melee','Hold V · Sweep a 2.65 m arc', ['Wide crescent','Reach 3.4 m and cover a wider arc'], ['Riposte','Double sweep damage for 2 s after being hit'], ['Second wind','Heal 6 health per enemy swept']],
        ['Magic','R · Stun nearby foes. Cast inside a ground warning to dispel it and strike its visible source.', ['Resonance','Chime reaches 6 m instead of 4 m'], ['Stillness','Hold enemies for 2.2 s instead of 1.2 s'], ['Afterglow','Chime recharges in 8 s instead of 13 s']]
    ];
    const rank = (hero, i) => (hero.talents >> (i * 2)) & 3;
    const earned = hero => Math.min(6, 1 + Math.floor(hero.archeryLevel / 2));
    const spent = hero => rank(hero,0) + rank(hero,1) + rank(hero,2);
    const points = hero => earned(hero) - spent(hero);
    function learn(hero, i) {
        if (![0,1,2].includes(i) || rank(hero,i) >= 3 || points(hero) <= 0) return false;
        hero.talents = (hero.talents || 0) + (1 << (i * 2));
        return true;
    }
    function volley(hero, start) {
        const r = rank(hero,0);
        if (!r) return;
        hero.cooldown *= 0.8;
        hero.volley = Rules.nextVolley(hero.volley || 0);
        for (let i = start; i < hero.arrows.length; i++) {
            if (r >= 2) hero.arrows[i].pierce++;
            if (r >= 3 && !hero.volley) hero.arrows[i].damage = Math.round(hero.arrows[i].damage * 1.5);
        }
    }
    function profile(hero,kind) {
        return kind === 'pulse' ? Rules.pulse[rank(hero,2)] : Rules.sweep[rank(hero,1)];
    }
    function reaches(hero,kind,origin,yaw,e) {
        const x = e.x - origin.x, z = e.z - origin.z, art = profile(hero,kind);
        if (e.health <= 0 || Math.hypot(x,z) > art.radius + e.radius) return false;
        if (kind === 'sweep' && !Rules.arcContains(art,yaw,x,z)) return false;
        return hero.clearLine(origin,e);
    }
    function underfoot(hero,p,e) {
        if(e.health<=0||!(e.echoClock>0||e.markClock>0||e.bellClock>0))return;
        const {BELL_RADIUS,MARK_RADIUS}=combat();
        if(!hero.clearLine(p,e))return;
        if(e.echoClock>0&&Math.hypot(p.x-e.echoX,p.z-e.echoZ)<=BELL_RADIUS)return 'Echo';
        if(e.markClock>0&&Math.hypot(p.x-e.markX,p.z-e.markZ)<=MARK_RADIUS)return 'Cinder mark';
        if(e.bellClock>0&&Math.hypot(p.x-e.x,p.z-e.z)<=BELL_RADIUS)return 'Bell';
    }
    const inField=(hero,p)=>!!hero.fire&&hero.fire.kind!=='Kiln'&&hero.fire.kind!=='Briars'&&hero.fire.kind!=='Fault'&&hero.inFire(p)&&hero.clearLine(hero.fire,p);
    function canDispel(hero,p){
        return inField(hero,p)||hero.enemies.some(e=>underfoot(hero,p,e));
    }
    // Return the damage still stored in a field. Once a volley is released
    // the ground remains a valid target even if its caster has died.
    function dispel(hero,p) {
        const returns=new Map();
        function intercept(kind,id,amount) {
            hero.events.push({type:'dispel',kind,id});
            returns.set(id,(returns.get(id)||0)+amount);
        }
        if(inField(hero,p)){
            const f=hero.fire;
            intercept(f.kind,f.id,f.damage*f.pulses);
            hero.fire=null;
        }
        for(const e of hero.enemies){
            const kind=underfoot(hero,p,e);
            if(!kind)continue;
            if(kind==='Echo'){
                intercept(kind,e.id,Math.round(e.damage*.67)*(e.sustain?2:1));
                e.echoClock=0;e.sustain=e.aftershock=false;
                e.echoReady=hero.time+2.6;
            }else if(kind==='Bell'){
                intercept(kind,e.id,e.damage);
                e.bellClock=0;e.attack=1.25;
            }else{
                intercept(kind,e.id,e.damage);
                e.markClock=0;e.markCooldown=3.2;
            }
        }
        return returns;
    }
    function perform(hero, kind, origin, yaw) {
        const magic = kind === 'pulse', art = profile(hero,kind);
        if (!hero.depth || hero.health <= 0 || hero[kind + 'Wait'] > 0 || hero.actionWait > 0) return false;
        if (magic && hero.mirror) return hero.mirror.raise(hero,origin,yaw);
        const counter = art.riposte && hero.riposte > 0;
        const base = Rules.power(kind,hero.archeryBonus,hero.bowLevel,counter);
        let hit = false;
        hero[kind + 'Wait'] = art.cooldown;
        hero.actionWait = Rules.recovery;
        if(!magic&&hero.fire?.kind==='Briars'&&hero.inFire(origin)){
            hero.events.push({type:'interrupt',kind:'Briars',id:hero.fire.id});
            hero.fire=null;
        }
        const g=hero.gate;
        if(g&&!g.open&&kind===g.kind){
            const x=g.x-origin.x,z=g.z-origin.z,d=Math.hypot(x,z);
            if(d<=art.radius+.35&&(magic||d<.6||Rules.arcContains(art,yaw,x,z))&&hero.clearLine(origin,g)){
                g.open=true;
                hero.events.push({type:'unseal',kind:g.kind,name:g.name});
            }
        }
        const reflected=magic&&dispel(hero,origin);
        for (const e of hero.enemies) {
            const nearby=reaches(hero,kind,origin,yaw,e);
            const returned=magic&&reflected.get(e.id)||0;
            if (!nearby&&(!returned||e.health<=0||!hero.clearLine(origin,e))) continue;
            hit = true;
            const power=(nearby?base:0)+returned;
            hero.hurtEnemy(e, magic&&hero.relic==='lens'?Math.max(1,Math.round(power*.8)):power, false, origin);
            if (nearby && magic && Rules.canStagger(e.tier)) {
                e.staggerDuration = e.stagger = art.stagger;
                Rules.delayAttack(e,art);
            }
            if (art.heal) hero.health = Math.min(hero.maxHealth, hero.health + art.heal);
        }
        if (hit && !magic && hero.relic === 'thorn') hero.health = Math.min(hero.maxHealth, hero.health + 12);
        return art.radius;
    }
    function tick(hero,dt) {
        for (const key of ['actionWait','pulseWait','sweepWait','riposte']) if (hero[key] > 0) hero[key] = Math.max(0,hero[key]-dt);
    }
    // A tapered crescent follows the cut. The bell wave remains at its cast position.
    function visuals(camera,scene) {
        const blade = new THREE.Group(), wave = new THREE.Group();
        const glow = color => new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
        const edge = glow(0xffd579), halo = glow(0x76ffef);
        // Camera-space hanger. Its narrow triangular bevels, brass spine and
        // turquoise inset share one vertex-coloured mesh across every swing.
        blade.name='Bellwick hanger';
        const positions=[], colors=[];
        const face=(a,b,c,tint)=>{
            const shade=new THREE.Color(tint);
            positions.push(...a,...b,...c);
            for(let i=0;i<3;i++)colors.push(shade.r,shade.g,shade.b);
        };
        const sections=[[.08,0,.025],[.19,.005,.037],[.45,.039,.04],[.59,.079,.028],[.68,.141,0]];
        for(let i=1;i<sections.length;i++){
            const ring=([z,x,w])=>[[x-w,0,-z],[x,.012,-z],[x+w,0,-z],[x,-.012,-z]];
            const a=ring(sections[i-1]),b=ring(sections[i]);
            for(let j=0;j<4;j++){
                const k=(j+1)%4,tint=[0xe2ffff,0x578199,0x34546d,0x9ddfdf][j];
                face(a[j],a[k],b[j],tint);face(b[j],a[k],b[k],tint);
            }
        }
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
        blade.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
        const fitting=(geometry,color,z)=>{
            const part=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color}));
            part.position.z=z;
            blade.add(part);
            return part;
        };
        fitting(new THREE.CylinderGeometry(.018,.019,.21,10),0x734438,0).rotation.x=Math.PI/2;
        fitting(new THREE.OctahedronGeometry(.042),0xc18a3f,-.09).scale.set(2.9,.65,.85);
        fitting(new THREE.OctahedronGeometry(.024),0x97ffde,-.092).position.y=.02;
        fitting(new THREE.IcosahedronGeometry(.032),0xeabc68,.104);
        camera.add(blade); scene.add(wave);
        // Leave a tapered trace of the previous 80ms of the actual blade arc.
        const trail=new THREE.BufferGeometry(), vertices=new THREE.Float32BufferAttribute(new Float32Array(17*6),3);
        trail.setAttribute('position',vertices);
        const indices=[];
        for(let i=0;i<32;i+=2)indices.push(i,i+1,i+2,i+2,i+1,i+3);
        trail.setIndex(indices);
        const trace=new THREE.Mesh(trail,edge);
        trace.name='Sweep trail';trace.visible=false;trace.frustumCulled=false;camera.add(trace);
        const cut=new THREE.Object3D(), point=new THREE.Vector3();
        const ease=t=>t*t*(3-2*t);
        function swing(t){
            const u=ease(Math.min(1,t/.67)), lift=Math.sin(t*Math.PI);
            cut.position.set(.33-.49*u,-.36+.176*lift-.2*t*t,-.31-.18*lift);
            cut.rotation.set(.36-.36*u,1.63*u-.44,-.52+.32*u,'YXZ');
            cut.updateMatrix();
        }
        for (const r of [0.9,1]) {
            const ring = new THREE.Mesh(new THREE.RingGeometry(r-0.028,r,80),halo);
            ring.rotation.x=-Math.PI/2; wave.add(ring);
        }
        const sparks = new THREE.OctahedronGeometry(0.026);
        for(let i=0;i<28;i++) {
            const star = new THREE.Mesh(sparks,halo);
            star.position.set(Math.sin(i*2.4),Math.sin(i*19)*0.4,Math.cos(i*2.4)); wave.add(star);
        }
        let age=1, size=1;
        blade.visible=wave.visible=false;
        return {
            get grip(){return blade.visible?blade.position:null;},
            clear(){trace.visible=blade.visible=wave.visible=false;},
            cast(kind,p,r) {
                age=0; size=r;
                trace.visible=blade.visible=kind==='sweep'; wave.visible=!blade.visible;
                wave.position.set(p.x,0.18,p.z);
                this.step(0);
            },
            step(dt) {
                if(!blade.visible && !wave.visible) return;
                age+=dt;
                const t=Math.min(1,age/(blade.visible?0.36:0.58));
                if(t===1) return this.clear();
                if(blade.visible) {
                    for(let i=0;i<=16;i++){
                        const a=i/16;
                        swing(Math.max(0,t-a*.22));
                        for(let j=0;j<2;j++){
                            point.set(.102,0,-.61+j*.145*(1-a)).applyMatrix4(cut.matrix);
                            vertices.setXYZ(2*i+j,point.x,point.y,point.z);
                        }
                    }
                    vertices.needsUpdate=true;
                    swing(t);
                    blade.position.copy(cut.position);blade.quaternion.copy(cut.quaternion);
                    edge.opacity=Math.sin(t*Math.PI)*.47;
                } else {
                    wave.scale.set(size*(1-(1-t)**3),1+t*3,size*(1-(1-t)**3));
                    wave.position.y=0.18+t*0.85; halo.opacity=1-t;
                }
            }
        };
    }
    const api={paths,profile,reaches,canDispel,rank,points,learn,volley,perform,tick,visuals,earned,spent};
    if(typeof module !== 'undefined' && module.exports) module.exports=api;
    else root.Arts=api;
})(typeof globalThis !== 'undefined'?globalThis:this);
