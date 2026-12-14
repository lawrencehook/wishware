// Ranks use two bits per discipline. Points are derived from permanent XP.
(function(root) {
    'use strict';
    const Rules = typeof module !== 'undefined' && module.exports ? require('./combat-rules.js') : root.CombatRules;
    const paths = [
        ['Archery','J · Hold to shoot', ['Swift string','20% shorter recovery'], ['True flight','Arrows pass through one more enemy'], ['Eagle eye','Every third volley deals 50% more damage']],
        ['Melee','Hold V · Sweep a 2.65 m arc', ['Wide crescent','Reach 3.4 m and cover a wider arc'], ['Riposte','Double sweep damage for 2 s after being hit'], ['Second wind','Heal 6 health per enemy swept']],
        ['Magic','R · Stun nearby lesser foes', ['Resonance','Chime reaches 6 m instead of 4 m'], ['Stillness','Hold enemies for 2.2 s instead of 1.2 s'], ['Afterglow','Chime recharges in 8 s instead of 13 s']]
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
    function perform(hero, kind, origin, yaw) {
        const magic = kind === 'pulse', art = profile(hero,kind);
        if (!hero.depth || hero.health <= 0 || hero[kind + 'Wait'] > 0 || hero.actionWait > 0) return false;
        const counter = art.riposte && hero.riposte > 0;
        const power = Rules.power(kind,hero.archeryBonus,hero.bowLevel,counter);
        hero[kind + 'Wait'] = art.cooldown;
        hero.actionWait = Rules.recovery;
        for (const e of hero.enemies) {
            if (!reaches(hero,kind,origin,yaw,e)) continue;
            hero.hurtEnemy(e, power, false, origin);
            if (magic && Rules.canStagger(e.tier)) {
                e.staggerDuration = e.stagger = art.stagger;
                Rules.delayAttack(e,art);
            }
            if (art.heal) hero.health = Math.min(hero.maxHealth, hero.health + art.heal);
        }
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
        const vertices = [];
        for (let i=0;i<=40;i++) {
            const a=i/40, t=(a-0.5)*2.5;
            for (const radius of [0.58,0.58+0.12*Math.sin(a*Math.PI)])
                vertices.push(Math.sin(t)*radius,0,-Math.cos(t)*radius);
        }
        const ribbon = new THREE.BufferGeometry(), indices=[];
        for(let i=0;i<80;i+=2) indices.push(i,i+1,i+2,i+2,i+1,i+3);
        ribbon.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
        ribbon.setIndex(indices);
        blade.add(new THREE.Mesh(ribbon,edge));
        const steel = new THREE.Mesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial({color:0xbadce2}));
        steel.position.set(0,0,-0.54); steel.scale.set(0.042,0.019,0.32);
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.145,0.022,0.034),new THREE.MeshBasicMaterial({color:0xe9b566}));
        guard.position.z=-0.24; blade.add(steel,guard);
        camera.add(blade); scene.add(wave);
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
            clear(){blade.visible=wave.visible=false;},
            cast(kind,p,r) {
                age=0; size=r;
                blade.visible=kind==='sweep'; wave.visible=!blade.visible;
                wave.position.set(p.x,0.18,p.z);
                this.step(0);
            },
            step(dt) {
                if(!blade.visible && !wave.visible) return;
                age+=dt;
                const t=Math.min(1,age/(blade.visible?0.36:0.58));
                if(t===1) return this.clear();
                if(blade.visible) {
                    const u=t*t*(3-2*t);
                    blade.position.set(0.31-u*0.46,-0.43+Math.sin(t*Math.PI)*0.1,-0.26);
                    blade.rotation.set(0.42, (u-0.32)*1.7,-0.35);
                    edge.opacity=Math.sin(t*Math.PI)*0.42;
                } else {
                    wave.scale.set(size*(1-(1-t)**3),1+t*3,size*(1-(1-t)**3));
                    wave.position.y=0.18+t*0.85; halo.opacity=1-t;
                }
            }
        };
    }
    const api={paths,reaches,rank,points,learn,volley,perform,tick,visuals,earned,spent};
    if(typeof module !== 'undefined' && module.exports) module.exports=api;
    else root.Arts=api;
})(typeof globalThis !== 'undefined'?globalThis:this);
