// The trial owns its actors and floor cache. A field link starts a fresh
// floor from the same seed, with the hero who arrived at its stairs.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(
        require('./dungeon-pilot'),require('./combat'),require('./arts'),require('./requests'),require('./progress'));
    else root.CampaignEntry=factory(root.DungeonPilot,root.DungeonCombat,root.Arts,root.Requests,root.DungeonProgress);
})(globalThis,function(Pilot,Combat,Arts,Requests,Progress){
    'use strict';
    // The order is part of the URL format. The unlock list preserves the
    // order in which bows were bought, including the initial balanced bow.
    const bows=['balanced','quick','heavy','piercing'];
    const relics=['none','ember','thorn','lens'];
    const hero=['highestDepth','health','bowLevel','bowStyle','speedLevel','vitalityLevel',
        'multishotLevel','singleShot','archeryXP','talents','relic','relics','coins','requests'];
    const keys=['depth','seed','retry','mapSeed','bowUnlocks',...hero];
    const within=(n,max,min=0)=>Number.isInteger(n)&&n>=min&&n<=max;

    function mapKey(depth,seed,retry){
        const key=Pilot.seed(depth,seed);
        return retry?key+'-retry-'+retry:key;
    }
    const packs=['','flask','thread'];
    function validVillage(record,depth){
        if(!Progress||!record||typeof record!=='object'||!Array.isArray(record.works))return false;
        // Use the save reader as the authority on entitled discoveries, votes
        // and credits. An entry link must already be in canonical form.
        const normalized=Progress.heritage(record,depth);
        return !normalized.room&&!normalized.keepsakes&&Object.keys(record).length===Object.keys(normalized).length&&
            Object.keys(normalized).every(key=>Object.hasOwn(record,key)&&(key==='works'?
                normalized.works.length===record.works.length&&normalized.works.every((v,i)=>v===record.works[i]):
                normalized[key]===record[key]));
    }
    function valid(s){
        if(!s||typeof s!=='object'||!keys.every(k=>Object.hasOwn(s,k)))return false;
        const village=Object.hasOwn(s,'heritage');
        if(!village&&s.heritage!==undefined)return false;
        if(Object.keys(s).length!==keys.length+(village?1:0)||village&&!validVillage(s.heritage,s.highestDepth))return false;
        // Up to 36 expeditions per campaign. A living hero on the final
        // one can have at most 35 deaths. F31 is the completion marker.
        if(!within(s.depth,30,1)||!within(s.seed,99)||!within(s.retry,35)||
            !within(s.highestDepth,30,s.depth)||s.depth<5*Math.floor(s.highestDepth/5)||
            s.mapSeed!==mapKey(s.depth,s.seed,s.retry))return false;
        const owned=s.bowUnlocks;
        if(!Array.isArray(owned)||!within(owned.length,4,1)||owned[0]!=='balanced'||
            new Set(owned).size!==owned.length||![...owned].every(b=>bows.includes(b))||
            !bows.includes(s.bowStyle)||!owned.includes(s.bowStyle))return false;
        if(!relics.includes(s.relic)||!within(s.relics,7)||
            (s.relic!=='none'&&!(Combat.RELICS[s.relic].bit&s.relics)))return false;
        // Bound the temporary kit before asking the normal XP and health
        // rules to validate the equipped skills and carried injuries.
        if(!within(s.bowLevel,255)||!within(s.vitalityLevel,255)||!within(s.speedLevel,3)||
            !within(s.multishotLevel,2)||typeof s.singleShot!=='boolean'||(s.singleShot&&!s.multishotLevel)||
            !within(s.archeryXP,0xffffff)||!within(s.coins,0xffffff)||!within(s.talents,63)||
            Requests.read(s.requests)!==s.requests)return false;
        const probe=new Combat.Run({},0);
        probe.highestDepth=s.highestDepth;
        probe.vitalityLevel=s.vitalityLevel;
        probe.archeryXP=s.archeryXP;
        probe.talents=s.talents;
        return within(s.health,probe.maxHealth,1)&&Arts.points(probe)>=0;
    }
    function checked(s){
        if(!valid(s))return null;
        if(s.heritage){
            Object.freeze(s.heritage.works);
            Object.freeze(s.heritage);
        }
        Object.freeze(s.bowUnlocks);
        return Object.freeze(s);
    }
    function capture(sim){
        const run=sim?.run;
        if(!run||sim.depth!==run.depth||run.maze?.warehouse||!Array.isArray(run.bowUnlocks))return null;
        const s={depth:sim.depth,seed:sim.seed,retry:sim.totals?.deaths,
            mapSeed:run.maze?.seed,bowUnlocks:[...run.bowUnlocks]};
        for(const key of hero)s[key]=run[key];
        if(run.heritage!==undefined){
            if(!validVillage(run.heritage,s.highestDepth))return null;
            s.heritage={...run.heritage,works:[...run.heritage.works]};
        }
        if(s.singleShot===undefined)s.singleShot=false;
        if(s.talents===undefined)s.talents=0;
        if(s.requests===undefined)s.requests=0;
        return checked(s);
    }
    function encode(s){
        const h=s.heritage;
        // v2 preserves work order and leading zero votes by prefixing both
        // digit strings with a 1. v1 remains identical for combat trials.
        const suffix=h?[h.found,'1'+h.works.join(''),h.credit,packs.indexOf(h.pack),h.pages||0,'1'+(h.council||'')]:[];
        return [h?2:1,s.depth,s.seed,s.retry,s.highestDepth,s.health,s.bowLevel,bows.indexOf(s.bowStyle),
            s.bowUnlocks.map(b=>bows.indexOf(b)).join(''),s.speedLevel,s.vitalityLevel,
            s.multishotLevel,+s.singleShot,s.archeryXP,s.talents,relics.indexOf(s.relic),
            s.relics,s.coins,s.requests,...suffix].join('.');
    }
    function url(s){
        return valid(s)?'./?field='+encode(s)+'#playtest':null;
    }
    function parse(params){
        if(typeof params?.getAll!=='function'||typeof params.keys!=='function')return null;
        const values=params.getAll('field');
        if(values.length!==1||[...params.keys()].length!==1)return null;
        const text=values[0];
        if(typeof text!=='string'||text.length>112)return null;
        const extended=/^2(?:\.[0-9]+){18}\.\d{1,2}\.1\d{0,5}\.\d\.[012]\.\d{1,5}\.1[01]{0,3}$/.test(text);
        if(!extended&&(text.length>80||!/^1(?:\.[0-9]+){18}$/.test(text)))return null;
        const parts=text.split('.');
        const [,depth,seed,retry,highestDepth,health,bowLevel,style,,speedLevel,vitalityLevel,
            multishotLevel,single,archeryXP,talents,relic,relicMask,coins,requests]=parts.map(Number);
        const heritage=extended?{found:+parts[19],works:[...parts[20].slice(1)].map(Number),
            credit:+parts[21],pack:packs[+parts[22]],...(+parts[23]?{pages:+parts[23]}:{}),
            ...(parts[24].length>1?{council:parts[24].slice(1)}:{})}:undefined;
        const s=checked({depth,seed,retry,mapSeed:mapKey(depth,seed,retry),highestDepth,health,
            bowLevel,bowStyle:bows[style],bowUnlocks:[...parts[8]].map(i=>bows[i]),speedLevel,
            vitalityLevel,multishotLevel,singleShot:single===1,archeryXP,talents,
            relic:relics[relic],relics:relicMask,coins,requests,...(extended?{heritage}:{})});
        // Reject non-canonical numbers and invalid boolean encodings.
        return s&&encode(s)===text?s:null;
    }
    function apply(combat,s){
        if(!valid(s)||combat?.depth!==s.depth||combat.maze?.seed!==s.mapSeed||combat.maze.warehouse)return false;
        for(const key of hero)combat[key]=s[key];
        combat.bowUnlocks=[...s.bowUnlocks];
        if(s.heritage)combat.heritage=Progress.heritage(s.heritage,s.highestDepth);
        return true;
    }
    return {capture,url,parse,apply};
});
