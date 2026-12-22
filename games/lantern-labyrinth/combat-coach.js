// A read-only view of the simulation. Use the same ground shapes and camera
// convention as combat.js and the damage indicator. No wall-clock timers.
(function (root, factory) {
    if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./combat.js'), require('./patterns.js'), require('./arts.js'), require('./combat-rules.js'));
    else root.CombatCoach = factory(root.DungeonCombat, root.DungeonPatterns, root.Arts, root.CombatRules);
})(globalThis, function (Combat, Patterns, Arts, Rules) {
    'use strict';

    const directions = ['↑ Ahead', '↗ Front right', '→ Right', '↘ Rear right', '↓ Behind', '↙ Rear left', '← Left', '↖ Front left'];
    const canChime=run=>!run.mirror&&!run.pulseWait&&!run.actionWait;
    const underfoot = '◎ Underfoot', groundChime = underfoot + ' · Chime';
    const unreflectable = new Set(['Briars','Kiln','Fault']);
    // Only the named ground attacks reduced by Ember in Run.burn.
    // A Cinder Moth's ordinary attack and Briars are separate damage sources.
    const emberFields = new Set(['Embers','Pyre','Fissure','Volley','Kiln','Soulfire','Refrain','Undertow']);
    function bearing(source, p, yaw) {
        const x = source.x - p.x, z = p.z - source.z;
        if (!(x*x + z*z > .01)) return -1;
        return Math.round((Math.atan2(x, z) + yaw) * 4 / Math.PI) & 7;
    }
    function inCharge(e, p) {
        // The Sentinel commits to one line and can travel 9 m/s for 0.85 s.
        const x = p.x - e.x, z = p.z - e.z;
        const d = Math.max(0, Math.min(9 * .85, x * e.chargeX + z * e.chargeZ));
        return Math.hypot(x - d * e.chargeX, z - d * e.chargeZ) < e.radius + .5;
    }
    function sealSling(run,p){
        return run.fire?.coffer&&run.enemies.some(e=>e.health>0&&e.tell?.seal&&run.clearLine(e,p));
    }
    // A successful sidestep is only half the answer. Keep the outstanding
    // strikes visible just outside a lane, until the actual field disappears.
    function laneHint(run,p) {
        const f=run?.fire;
        if (!f?.length || !f.pulses || (f.kind!=='Fissure' && f.kind!=='Volley') ||
            run.health<=0 || run.passive || !run.depth) return '';
        const x=p.x-f.x,z=p.z-f.z;
        if (Math.abs(x*f.dz-z*f.dx)>f.radius+2.4 || Math.abs(x*f.dx+z*f.dz)>f.length+1.8) return '';
        if (!run.clearLine(f,p)) return '';
        const inside=run.inFire(p);
        if(inside&&sealSling(run,p))return 'Seal cracked · Sling + fissure';
        const action=inside?(canChime(run)?'Leave lane or Chime':'Leave lane'):'Stay clear';
        return f.kind+' · '+action+' · '+(f.pulses===1?'Last strike':f.pulses+' strikes left');
    }
    // The lit bronze band is dangerous. Its center is a real opening
    // for a melee strike. Name the nearest edge even with Chime on cooldown.
    function refrainAction(p,f) {
        const d=Math.hypot(p.x-f.x,p.z-f.z);
        if(d<f.inner)return 'Hold close';
        if(d>f.radius)return d<f.radius+2?'Stay outside':'';
        return d-f.inner<=f.radius-d?'Close in':'Back away';
    }
    function refrainHint(run,p){
        const f=run?.fire;
        if(f?.kind!=='Refrain'||!f.initial||run.health<=0||run.passive||!run.depth||!run.clearLine(f,p))return '';
        const move=refrainAction(p,f);
        if(!move)return '';
        const spell=run.inFire(p)&&canChime(run)?' or Chime':'';
        return 'Refrain · '+move+spell+' · '+Math.max(0,f.next-run.time).toFixed(1)+'s';
    }
    function fieldAction(run, p, f, left) {
        if (!run.inFire(p)) return '';
        if (f.kind === 'Fault' || f.kind === 'Kiln') {
            // Only these channels need sight of the living caster. The other
            // fields can still pulse after the creature has moved or died.
            const owner = run.enemies.find(e => e.id === f.id && e.health > 0);
            return owner && run.clearLine(owner, p) ? 'Take cover' : '';
        }
        if (!run.clearLine(f, p)) return '';
        if (f.kind === 'Briars') {
            if (p.y > .4) return '';
            if (!run.sweepWait && !run.actionWait) return 'Sweep';
            return left <= .5 ? 'Jump' : '';
        }
        if (canChime(run)) return 'Chime';
        if (f.kind==='Refrain')return refrainAction(p,f);
        if (f.attached) return run.mirror?'Soulfire attached':'Chime cooling';
        return f.length ? 'Leave lane' : 'Step out';
    }
    const stone=t=>t?.counter && t.word==='dart' && !t.lane;
    // Lead with the soonest attack covering the player's actual position.
    // Outside a cracked circle, a reminder can fill an otherwise empty slot.
    function cue(run, p, yaw = 0) {
        if (!run || run.health <= 0 || run.passive || run.depth === 0) return '';
        let soonest = Infinity, source, action = '', lookout, hold = '';
        const f = run.fire;
        // Dispel alone cannot stop the sling. Keep one response on screen
        // from the first frame when both guards have a line of attack.
        if(f?.coffer&&run.inFire(p)&&sealSling(run,p))return underfoot+' · Sidestep';
        if (f) {
            const left = f.next - run.time;
            if (left > 0 && left <= (f.initial ? 1 : .65) && !(f.next < run.hitGraceUntil)) {
                action = fieldAction(run, p, f, left);
                if (action) soonest = left;
            }
        }
        for (const e of run.enemies) {
            if (e.health <= 0) continue;
            if (e.signal > run.time && e.signal - run.time <= 1 && run.clearLine(e, p)) lookout = e;
            const t = e.tell, charge = e.chargePhase === 'windup';
            const left = t ? t.remaining : charge ? e.chargeClock : e.echoClock || e.markClock || e.bellClock;
            // The aftershock can take 1.1 s. Keep it visible from its first
            // frame without widening the alert window for other attacks.
            const burst=stone(t);
            if (!(left > 0 && left <= soonest) || (!burst && left > 1) || (!charge && run.time + left < run.hitGraceUntil)) continue;
            let move;
            if (t) {
                // A jump clears a low hit for about half a second. Prompting
                // at the start of a long cast would land the player in it.
                if (t.low && !burst && left > .5) continue;
                if (!Patterns.inside(t,p) || (burst && t.low && p.y>0)) {
                    if (burst) {
                        const d=Math.hypot(t.x-p.x,t.z-p.z);
                        if (d<t.radius+2.4 && run.clearLine(e,p))
                            hold=d<=t.radius?'Low aftershock':t.chain?'Stay clear · Two shocks':'Stay clear · Aftershock';
                    }
                    continue;
                }
                if (t.lane&&run.mirror)
                    move=run.mirror.timing(run,e)||'Leave lane';
                else if (burst && t.low)
                    move = left>.48 ? 'Low shock · Step out' : left>=.095 ? 'Jump or step out' : 'Low aftershock';
                else move = burst ? (t.chain ? 'Step out · Two shocks' : 'Step out · Aftershock') :
                    t.seal ? 'Dodge sling' : t.wickCall ? 'Hit pink ears or move' : t.low ? 'Jump' : t.lane ? 'Leave lane' : t.inner ? 'Leave ring' : 'Step out';
            } else if (charge) {
                if (!inCharge(e, p)) continue;
                move = 'Sidestep';
            } else {
                const x = e.echoClock ? e.echoX : e.markClock ? e.markX : e.x;
                const z = e.echoClock ? e.echoZ : e.markClock ? e.markZ : e.z;
                if (Math.hypot(x - p.x, z - p.z) > (e.markClock ? Combat.MARK_RADIUS : Combat.BELL_RADIUS)) continue;
                move = canChime(run) ? 'Chime' : 'Step out';
            }
            if (!run.clearLine(e, p)) continue;
            source = e;
            soonest = left;
            action = move;
        }
        if (!action && lookout) {
            source = lookout;
            action = 'Stop lookout';
        }
        if (!action) return run.mirror?.primed(run)?'Return shot · Hold Fire':hold;
        const direction = source ? bearing(source, p, yaw) : -1;
        return (directions[direction] || underfoot) + ' · ' + action;
    }

    // Teach the effect once, while it is possible. A dispellable volley can
    // outlive its owner. Promising to return that damage would be misleading.
    function opportunity(run, p, yaw, urgent, canTeachReflection) {
        if (run.actionWait > 0) return '';
        const f = run.fire;
        if (canTeachReflection && !run.pulseWait && f && (!urgent || urgent === groundChime) &&
            (urgent || f.initial) && f.next > run.time && f.next - run.time <= 1.25 &&
            f.pulses > 0 && f.damage > 0 && !unreflectable.has(f.kind) &&
            run.inFire(p) && run.clearLine(f,p) && Arts.canDispel(run,p) &&
            run.enemies.some(e => e.id === f.id && e.health > 0 && run.clearLine(p,e))) return 'reflect';
        if (urgent || (run.pulseWait && run.sweepWait)) return '';
        const site = run.encounterSite;
        if (site?.kind === 'spiral' && site.warning && !site.ended && !site.triggered) {
            const pup = run.enemies.find(e => e.id === site.lead);
            if (pup && pup.health > 0 && pup.health === pup.maxHealth && !pup.provoked && !pup.stagger) {
                if (!run.sweepWait && Arts.reaches(run,'sweep',p,yaw,pup)) return 'denSweep';
                if (!run.pulseWait && Arts.reaches(run,'pulse',p,yaw,pup)) return 'denChime';
            }
        }
        let arc = 0, stuns = 0, finish = false;
        for (const e of run.enemies) {
            if (!(e.alert > 0) || e.health <= 0) continue;
            if (!run.sweepWait && Arts.reaches(run,'sweep',p,yaw,e)) {
                if (++arc === 2) return 'group';
                if (run.cooldown > .15) {
                    const riposte = Arts.profile(run,'sweep').riposte && run.riposte > 0;
                    finish = e.health <= Rules.power('sweep',run.archeryBonus,run.bowLevel,riposte);
                }
            }
            if (!run.pulseWait && !e.stagger && Rules.canStagger(e.tier) &&
                Arts.reaches(run,'pulse',p,yaw,e) && e.health > Rules.power('pulse',run.archeryBonus,run.bowLevel)) stuns++;
        }
        return stuns >= 2 ? 'stun' : finish ? 'finish' : '';
    }
    const plays = {
        reflect: groundChime + ' to reflect',
        group: 'Sweep hits 2+',
        stun: 'Chime stuns 2+',
        finish: 'Sweep can finish it',
        denSweep: 'Sweep stops the call',
        denChime: 'Chime stops the call'
    };
    function advice(blow,mirror) {
        const t = blow.tell;
        if(mirror){
            if(blow.sourceKind==='Soulfire')return 'Leave the purple circle early or keep Chime to put the fire out.';
            if(blow.sourceKind==='Refrain')return 'Move inside the bronze ring. Guard only catches a throw.';
            if(t?.lane)return t.chain?'Catch the first throw and sidestep the second.':'Face the throw. Guard just before it lands.';
            if(!t&&!blow.sourceKind&&blow.sourceTier==='guardian')return 'Leave the bell circle. Guard cannot stop a ground spell.';
        }
        switch (blow.sourceKind) {
            case 'Refrain': return 'Stand close to the guardian or beyond the bronze ring. Chime can also reflect it.';
            case 'Briars': return 'Sweep the roots at your feet before the next pulse.';
            case 'Soulfire': return 'Ring Chime inside the flames, even after they attach.';
            case 'Fault': return 'Break sight or hit the guardian with the Longbow.';
            case 'Kiln': return 'Get behind cover to block the guardian’s heat.';
            case 'Undertow': return 'A Longbow hit on the caster breaks the flood.';
            case 'Volley': case 'Fissure': return 'Cross the lane and stay out until the last pulse.';
            case 'Embers': case 'Pyre': return 'Leave the circle and wait for the flames to fade.';
        }
        if (stone(t)) return t.chain ? 'Clear the cracked circle and stay out for the aftershock.' :
            t.low ? 'Jump on the cue or stay outside the cracked circle.' : 'Stay outside until the cracks fade.';
        if (blow.charge) return 'Step sideways as the charge lane appears.';
        if (t?.wickCall) return 'Hit the pink ears to interrupt. A second mouse can take over.';
        if (t?.low) return 'Jump just before the low strike lands.';
        if (t?.inner) return 'The hollow center of the ring is safe.';
        if (t?.lane) return t.chain ? 'Dodge across the lane and watch for a second throw.' : 'Move across the lane as soon as it appears.';
        if (t) return t.chain ? 'Leave the circle and watch for an aftershock.' : 'Step out of the circle before the strike lands.';
        if (blow.sourceTier === 'guardian') return 'Leave the bell circle or ring Chime inside it.';
        if (blow.sourceName === 'Cinder Moth') return 'A hit on the moth interrupts its mark.';
        return 'Face the attacker and Sweep before it closes in.';
    }
    function moveName(blow) {
        const title = blow.charge ? 'charge' : blow.tell?.label?.split(' · ')[0].toLowerCase();
        return blow.sourceName + (title ? '’s ' + title : '');
    }
    function practice(blow) {
        if (stone(blow.tell)) return 'burst';
        if (['Fissure','Refrain','Soulfire','Briars','Fault'].includes(blow.sourceKind))
            return blow.sourceKind.toLowerCase();
        const t = blow.tell;
        if (blow.sourceTier === 'hunter' && t?.counter) return 'hook';
        if (t?.word === 'thread') return 'silk';
        if (t?.wickCall) return 'wick';
        if (t?.word === 'note') return 'note';
        return '';
    }
    function summary(blow, event, direction, mirror) {
        if (!blow?.sourceName) return '';
        const name = moveName(blow);
        const side = blow.sourceKind ? '' : ['', ' from the front right', ' from the right', ' from the rear right',
            ' from behind', ' from the rear left', ' from the left', ' from the front left'][direction] || '';
        return name + ' hit' + side + ' for ' + event.amount + ' HP. ' + advice(blow,mirror);
    }
    function create(element) {
        let fatalRun, report = '', previous, trailRun;
        const trail = [];
        // Bram remembers actual HP lost since leaving town, including prior
        // floors. Keep one total per relevant move, never a saved run or actor.
        const losses = new Map();
        function depart() { losses.clear(); }
        function fitting(hero) {
            let move, hp = 0;
            for (const [name, amount] of losses) {
                if (amount > hp) { move = name; hp = amount; }
            }
            if (!move) return null;
            const prefix = move + ' cost ' + hp + ' HP last trip. ';
            if (move === 'Early charges')
                return {text:prefix + 'Before floor 5, any bow can stop a Sentinel. Hit it as the charge lane lights up.'};
            if (move === 'Braced charges' || move === 'Fault' || move === 'Undertow') {
                const charges = move === 'Braced charges';
                const stop = charges ? 'Longbow body shots stop the rush.' : 'Longbow hits on the caster stop it.';
                const cost = hero.cost('heavy');
                if (hero.bowStyle === 'heavy') return {text:prefix + 'Your ' + stop};
                if (cost > hero.coins) {
                    const free = charges ? 'Aim for the head.' : move === 'Fault' ? 'Break sight.' : 'Leave the circle.';
                    return {text:prefix + free + ' ' + stop + ' (' + cost + ' coins, ' + (cost-hero.coins) + ' short)'};
                }
                return {text:prefix + stop, control:'bow-heavy', show:'Show Longbow · ' + (cost ? cost + ' coins' : 'Free swap')};
            }
            if (hero.relic === 'ember' || !(hero.relics & Combat.RELICS.ember.bit))
                return {text:prefix + (hero.relic === 'ember' ? 'Ember equipped. ' : '') + advice({sourceKind:move})};
            return {text:prefix + 'Ember softens the hit, but kills pay 25% fewer coins.',
                control:'relic-ember', show:'Show Ember · Free swap'};
        }
        element?.setAttribute?.('role','status');
        // Cached floors retain the lessons players have already seen. Released
        // floors, like defeated runs, are free to be garbage collected.
        const lessons = new WeakMap();
        function suggestion(run, p, yaw, urgent) {
            if (!run || !(run.depth >= 1 && run.depth <= 3) || run.health <= 0 || run.passive || run.maze?.warehouse) return '';
            let state = lessons.get(run);
            if (!state) {
                state = {seen:new Set(), active:'', pending:'', since:0, until:0, next:0};
                lessons.set(run,state);
            }
            if (run.time >= state.until) state.active = '';
            if (!state.active && run.time < state.next) return '';
            const play = opportunity(run,p,yaw,urgent,state.active === 'reflect' || !state.seen.has('reflect'));
            if (play && play === state.active) return plays[play];
            state.active = '';
            if (!play || run.time < state.next || state.seen.has(play)) {
                state.pending = '';
                return '';
            }
            // Wait out a passing target or a player who already knows the
            // response. This delay never applies to an immediate threat.
            if (play !== state.pending) {
                state.pending = play;
                state.since = run.time;
            }
            if (run.time - state.since < .12) return '';
            state.pending = '';
            state.seen.add(play);
            state.active = play;
            state.until = run.time + 1.25;
            state.next = run.time + 10;
            return plays[play];
        }
        function update(run, p, yaw = 0) {
            if (trailRun && (run !== trailRun || fatalRun && run?.health > 0)) {
                trailRun = null;
                trail.length = 0;
            }
            if (run !== fatalRun || run?.health > 0) fatalRun = null;
            const urgent = run?.mirror?.hint(run) || cue(run, p, yaw);
            const lesson = run?.mirror?'':suggestion(run,p,yaw,urgent);
            const label = lesson || urgent;
            if (element && label !== previous) {
                element.hidden = !label;
                // Repeat urgent warnings visually. Only the occasional teaching
                // text is eligible for a polite screen-reader announcement.
                element.toggleAttribute?.('data-play', !!lesson && label !== plays.reflect);
                element.setAttribute?.('aria-hidden', lesson ? 'false' : 'true');
                element.textContent = label;
                previous = label;
            }
            return label;
        }
        function hit(run, event, p, yaw = 0) {
            if (event.type !== 'damage' || !(event.amount > 0)) return;
            const blow = event.blow || (!run.health && run.lastBlow);
            if (!blow?.sourceName) return;
            const move = blow.charge ? (run.depth < 5 ? 'Early charges' : 'Braced charges') : blow.sourceKind;
            if (blow.charge || move === 'Fault' || emberFields.has(move))
                losses.set(move,(losses.get(move) || 0) + event.amount);
            const dir = bearing(event,p,yaw), time = run.time;
            if (trailRun !== run || trail.at(-1)?.fatal || trail.at(-1)?.time > time) trail.length = 0;
            trailRun = run;
            // Freeze direction and title at impact, even if the enemy turns
            // or changes moves before the Ranger falls.
            const fatal = run.health <= 0 && blow === run.lastBlow;
            trail.push({time, fatal, hp:event.amount, name:moveName(blow),
                side:blow.sourceKind==='Soulfire' ? '◎ Attached' : blow.sourceKind ? '◎ Ground' : directions[dir] || 'Nearby',
                hint:advice(blow,run.mirror), drill:practice(blow)});
            while (trail.length > 4 || time - trail[0].time > 12) trail.shift();
            if (fatal) {
                fatalRun = run;
                report = summary(blow, event, dir, run.mirror);
            }
        }
        function defeat(run) {
            return run && run === fatalRun && run.health <= 0 ? report : '';
        }
        function recap(run) {
            if (!defeat(run) || trailRun !== run || !trail.at(-1)?.fatal) return null;
            const last = trail.at(-1);
            const hits = trail.map(({time, name, side, hp}) =>
                ({name, side, hp, ago:Math.round((last.time-time)*10)/10}));
            // A tiny finishing hit can hide what took most of your health.
            // Point to an earlier move only when it landed repeatedly and
            // accounted for more than half the loss shown here.
            const total = hits.reduce((n,h) => n+h.hp, 0);
            const focus = trail.find(h => {
                const same = hits.filter(row => row.name === h.name);
                return same.length > 1 && same.reduce((n,row) => n+row.hp,0) > total/2;
            }) || last;
            return {hits, advice:focus.hint, source:focus.name, drill:focus.drill};
        }
        return {update, hit, defeat, recap, depart, fitting};
    }
    return {cue, laneHint, refrainHint, create};
});
