// Temporary developer builds are defined entirely by allowlisted URL values.
// Only the warehouse and the disposable opening-floor playtest may apply them.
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
    root.JumpKit={ranges,read,apply};
})(window);
