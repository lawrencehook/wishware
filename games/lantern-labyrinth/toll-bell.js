// Floor five. The same six tags from the landing flank the lost shift bell.
// All geometry stays above the stair lintel, visible from either approach.
(function(root,factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./heritage-town'));
    else root.TollBell = factory(root.HeritageTown);
})(globalThis,function(Town) {
    'use strict';
    const sides = [-1,1], pi = Math.PI, hinge = 4.55, duration = 1.35;
    const ink = 0x222239, oak = 0x803c29, bronze = 0xaf5c2e, brass = 0xf2a448, gilt = 0xffcf6d;
    const blue = 0x11344c, teal = 0x16746e, jade = 0x70ddbc, ivory = 0xffe7bb;
    const sockets = [[.994,3.578],[.969,3.989],[.871,4.382]];

    function yoke({box,dab,strut}) {
        box(oak,0,4.628,0,.57,.163,.272);
        dab('drum',brass,0,hinge,0,.155,.401,.155,pi/2);
        for (const s of sides) {
            dab('bud',teal,0,hinge,s*.199,.104,.104,.062);
            box(brass,s*.215,4.626,0,.051,.187,.284);
            strut(blue,s*.283,4.606,0,s*1.194,4.607,0,.102);
            strut(brass,s*.405,4.611,0,s*.846,4.368,0,.05);
            // The suspended tags are dark until the exit actually unlocks.
            let x = s*.871, y = 4.657;
            for (let j=2; j>=0; j--) {
                const [u,v] = sockets[j];
                strut(bronze,x,y,0,s*u,v,0,.038);
                x=s*u; y=v;
                box(ink,x,y,0,.237,.237,.088,0,0,pi/4);
                box(brass,x,y,0,.207,.207,.104,0,0,pi/4);
                box(blue,x,y,0,.159,.159,.118,0,0,pi/4);
            }
            dab('leaf',brass,x,y-.176,0,.069,.124,.069);
        }
    }

    function casting(T,{dab,round,box}) {
        function turn(color,section) {
            const outline = section.map(([r,y]) => new T.Vector2(r,y));
            dab(new T.LatheGeometry(outline,28),color,0,0,0,1,1,1);
        }
        // The inside, rolled lip and two different alloys are separate
        // portions of one continuous turned profile, with a real opening.
        turn(ink,[[.055,-.26],[.21,-.326],[.286,-.492],[.352,-.773],[.522,-.981],[.537,-1.015]]);
        turn(brass,[[.537,-1.015],[.587,-1.037],[.618,-1.006],[.609,-.962],[.54,-.934]]);
        turn(bronze,[[.54,-.934],[.449,-.824],[.406,-.735],[.389,-.662]]);
        turn(teal,[[.389,-.662],[.335,-.385]]);
        turn(brass,[[.335,-.385],[.313,-.302],[.257,-.226],[.138,-.171],[.051,-.17]]);
        round(ink,0,-.148,0,.107,.211);
        round(bronze,0,-.182,0,.176,.059,'drum');
        for (const [r,y] of [[.34,-.384],[.396,-.666],[.436,-.783],[.55,-.93]]) {
            turn(gilt,[[r-.026,y-.012],[r,y-.012],[r,y+.012],[r-.026,y+.012]]);
        }
        for (let i=0;i<16;i++) {
            const angle = i*pi/8;
            dab('leaf',i%2 ? gilt : jade,.392*Math.sin(angle),-.721,.392*Math.cos(angle),
                .076,.092,.058,0,angle);
        }
        for (const s of sides) {
            box(brass,0,-.536,s*.355,.35,.35,.106,-s*.182,0,pi/4);
            box(blue,0,-.536,s*.392,.294,.294,.059,-s*.182);
            box(teal,0,-.536,s*.423,.125,.125,.01,-s*.182,0,pi/4);
        }
    }

    // The peal and the homecoming never overlap. Select one range of a
    // single baked mesh, so even the six-step reveal uploads no new vertices.
    function signals(T,a,exit) {
        const tile = new T.BoxGeometry(), point = new T.OctahedronGeometry(.5);
        let count = 0;
        function stamp(shape,...args) {
            a.dab(shape,...args);
            count += shape.index ? shape.index.count : shape.attributes.position.count;
        }
        for (const r of [.33,.445]) {
            const arc = new T.TorusGeometry(r,.017,5,12,1.38);
            for (const s of sides) stamp(arc,brass,s*.366,4.006,0,1,1,1,0,s<0 ? pi : 0,-.69);
        }
        const peal = count;
        // Mirror the placement around the gate, keeping the scorched square
        // at the lower left on both faces, just like the recovered quilt.
        for (const s of sides) {
            for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) {
                const tint = i===-1 && j===-1 ? 0x391f36 : (i+j)%2 ? ivory : 0xce422b;
                stamp(tile,tint,s*i*.087,hinge-.536+j*.087,s*(.432-j*.016),
                    .081,.081,.014,-s*.182);
            }
            stamp(tile,ink,0,hinge-.536,s*.448,.070,.070,.012,-s*.182,0,pi/4);
            stamp(tile,0xffdf79,0,hinge-.536,s*.459,.049,.049,.014,-s*.182,0,pi/4);
        }
        const ends = [];
        for (const [x,y] of sockets) for (const s of sides) {
            stamp(tile,0xf49a36,s*x,y,0,.149,.149,.133,0,0,pi/4);
            stamp(point,0xffdf79,s*x,y,0,.142,.242,.31);
            ends.push(count-peal);
        }
        const glow = a.cast(exit,'Six lights and the family mark',0,0,0,true);
        glow.material = new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
        glow.receiveShadow = false;
        glow.visible = false;
        return {glow,peal,ends};
    }

    function build(T,exit) {
        const metal = new T.MeshLambertMaterial({vertexColors:true});
        const a = Town.brush(T,metal);
        yoke(a);
        a.cast(exit,'Miners’ tags',0,0,0,true);
        casting(T,a);
        const bell = a.cast(exit,'Shift bell',0,hinge,0,true);
        bell.material = metal.clone();
        a.round(ink,0,-.366,0,.032,.768);
        a.dab('orb',bronze,0,-.751,0,.25,.267,.25);
        a.round(gilt,0,-.774,0,.123,.039);
        a.dab('leaf',jade,0,-.857,0,.101,.122,.101);
        const clapper = a.cast(bell,'Clapper',0,-.246,0,true);
        const {glow,peal,ends} = signals(T,a,exit);
        a.finish();

        let state = -1, unlockedAt = 0, lit = 0;
        return function update(time,remaining,open,reducedMotion) {
            // An already-open floor is restored in its final state. A live
            // unlock lights one tag at a time, even if the boss was bypassed.
            if (open) {
                if (state !== 2) {
                    unlockedAt = state < 0 ? -Infinity : time;
                    state = 2;
                    lit = 0;
                    glow.visible = true;
                    bell.rotation.z = clapper.rotation.z = 0;
                    bell.material.emissive.setHex(0x10685e);
                    bell.material.emissiveIntensity = .075;
                }
                if (lit === 6) return;
                const n = reducedMotion ? 6 : Math.min(6,1+Math.floor(Math.max(0,time-unlockedAt)/.105));
                if (n !== lit) {
                    glow.geometry.setDrawRange(peal,ends[n-1]);
                    lit = n;
                }
                return;
            }
            if (remaining > 0) {
                if (state !== 1) {
                    state = 1;
                    glow.visible = true;
                    glow.geometry.setDrawRange(0,peal);
                    bell.material.emissive.setHex(0xff5114);
                }
                if (reducedMotion) {
                    if (bell.rotation.z || clapper.rotation.z) bell.rotation.z = clapper.rotation.z = 0;
                    bell.material.emissiveIntensity = .25;
                    return;
                }
                const t = Math.max(0,1-remaining/duration);
                const swing = Math.sin(2*pi*t);
                bell.rotation.z = .213*swing;
                // Relative travel brings the striker to the inner lip without clipping.
                clapper.rotation.z = swing ? -.432*swing : 0;
                bell.material.emissiveIntensity = .060+.33*t*t;
            } else if (state !== 0) {
                state = 0;
                glow.visible = false;
                bell.rotation.z = clapper.rotation.z = 0;
                bell.material.emissiveIntensity = 0;
            }
        };
    }
    return {build};
});
