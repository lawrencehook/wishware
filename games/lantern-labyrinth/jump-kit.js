// Temporary developer builds are defined entirely by allowlisted URL values.
// Only the warehouse and disposable playtests may apply them.
(function(root){
    'use strict';
    const ranges=Object.freeze({
        power:[0,10],speed:[0,3],vitality:[0,10],multi:[0,2],mastery:[1,20],
        archery:[0,3],melee:[0,3],magic:[0,3]
    });
    function read(params){
        const bow=params.get('bow');
        const data={bow:Object.hasOwn(root.DungeonCombat.BOWS,bow)?bow:'balanced'};
        for(const [key,[min,max]] of Object.entries(ranges)){
            const value=params.get(key);
            data[key]=/^\d{1,2}$/.test(value)&&+value>=min&&+value<=max?+value:min;
        }
        return data;
    }
    function apply(run,params){
        if(params.get('kit')!=='1')return false;
        const k=read(params);
        run.bowStyle=k.bow;
        run.bowUnlocks=[...new Set(['balanced',k.bow])];
        run.bowLevel=k.power;
        run.speedLevel=k.speed;
        run.vitalityLevel=k.vitality;
        run.multishotLevel=k.multi;
        run.talents=k.archery|(k.melee<<2)|(k.magic<<4);
        // Let Run calculate the real XP curve, including future balance edits.
        run.archeryXP=0;
        for(let level=1;level<k.mastery;level++)run.archeryXP+=run.nextLevelXP;
        run.health=run.maxHealth;
        return true;
    }
    // Balanced campaign, seed 16, on first arriving at F15. A rest at
    // the inn restores health before this separate, temporary survey.
    function returning(run){
        Object.assign(run,{
            bowStyle:'balanced',bowUnlocks:['balanced'],bowLevel:12,archeryXP:33585,
            multishotLevel:0,vitalityLevel:8,speedLevel:3,talents:27,
            relic:'ember',relics:7,coins:7027,requests:9
        });
        run.health=run.maxHealth;
    }
    // Stand on the approach to a live post. The floor owns the actors, their
    // clocks and their attention. A different layout starts at its normal stairs.
    function warning(run,moment,cell=3.2,radius=.32){
        let target,partner,offsets,height,title,hint,lead=0;
        const sentry=()=>run.enemies.find(e=>e.id===run.encounterSite?.lead);
        const posted=(x,z)=>run.enemies.find(e=>e.posted&&e.patrol[0]===x&&e.patrol[1]===z);
        if(moment==='lookout'&&run.intro){
            target=sentry();
            if(target?.model!==33)return;
            offsets=[[-1.38,0]];
            height=.85;lead=-.12;
            title='Stop the lookout';
            hint='Shoot the lookout before the gold signal calls a Sentinel.';
        }else if(moment==='embers'&&run.depth===2&&run.maze.layoutId==='layout-02'){
            target=sentry();
            if(!target?.caster)return;
            // The alcove has two approaches. Avoid any extra rovers placed
            // on the player’s side of the corner by the selected trial seed.
            offsets=[[-1.3,-2.2],[-.6,-2.2],[-.2,-2.3],[1.4,1.5],[.3,-2.95]];
            height=1.01;
            title='Face the Cinder Moth';
            hint='Watch the wings fold. Step off the embers or press R to reflect them.';
        }else if(moment==='fan'&&run.multishotLevel&&run.depth===2&&run.maze.layoutId==='layout-02'){
            // Keep the original barracks bookmark as a closer approach.
            target=posted(48,24);partner=posted(48,22);
            if(!target||!partner||partner.health<=0)return;
            offsets=[[.3,.9]];
            height=target.height*.6;
            title='Crowded approach';
            hint='Step sideways until both guards are visible, then fire a fan.';
        }else if(moment==='fan'&&run.multishotLevel&&run.depth===3&&run.maze.layoutId==='layout-01'){
            // Seed 54. Look across the curve, with the Wanderer 5.25 m
            // away and the moth 16 degrees to one side. Both notice us
            // through ordinary sight checks once play begins.
            target=posted(30,44);partner=posted(31,43);
            if(target?.model!==33||partner?.model!==1||partner.health<=0)return;
            offsets=[[-1.614,.295]];
            height=.77;lead=-.17;
            title='Split the shot';
            hint='Aim at the Wanderer while the moth is beside it. One fan can hit both.';
        }else if(moment==='guardian'&&run.intro){
            target=run.enemies.find(e=>e.tier==='guardian');
            // Leave one stride before the close strike. Starting farther
            // away teaches the fixed echo instead.
            offsets=run.maze.drum?[[0,1.06],[-1.06,0],[1.06,0]]:[[0,1.45]];
            height=1.94;
            title='Dodge the bell strike';
            hint='Back out as both fists rise, or land a headshot before the bell rings.';
        }else if(moment==='fissure'&&run.intro){
            // Two shots along the gallery. Only a real kill enables patrol
            // fire, then the surviving scarab must see the next arrow.
            target=run.enemies.find(e=>e.posted&&e.tier==='wanderer'&&e.patrol[0]===34&&e.patrol[1]===32);
            offsets=[[-3.05,.4],[-2.8,0],[-3.15,0],[-2.8,.3],[-2.3,-.4],[-3.55,.4]];
            height=.87;lead=.25;
            title='Dodge the Fissure';
            hint='Shoot the Wanderer. Fire again down the bridge, then sidestep the red lane.';
        }else return;
        if(!target||target.health<=0)return;
        let best;
        for(const [dx,dz] of offsets){
            const x=target.x+dx*cell,z=target.z+dz*cell;
            if(!run.canStand(x,z,radius)||!run.clearLine({x,z},target))continue;
            if(partner&&(Math.hypot(x-target.x,z-target.z)>target.notice||
                Math.hypot(x-partner.x,z-partner.z)>partner.notice||!run.clearLine({x,z},partner)))continue;
            let gap=0;
            for(const e of run.enemies){
                if(e===target||e.health<=0)continue;
                const d=Math.hypot(x-e.x,z-e.z);
                if(d<e.radius+radius){gap=-Infinity;break}
                if(d<e.notice&&run.clearLine(e,{x,z}))gap-=1+(e.notice-d)/e.notice+Math.max(0,2.4-d);
            }
            if(gap>(best?.gap??-Infinity)){
                const angle=Math.atan2(x-target.x,z-target.z-lead);
                const pitch=Math.atan2(height-1.6,Math.hypot(x-target.x,z-target.z-lead));
                best={x,z,angle,pitch,title,hint,gap};
                if(!gap)break;
            }
        }
        return best;
    }
    root.JumpKit={ranges,read,apply,returning,warning};
})(window);
