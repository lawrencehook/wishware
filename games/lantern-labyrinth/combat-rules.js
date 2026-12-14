// Shared Ranger arts. Dungeon ranks come from the save. Arena simulations
// pin their starting ranks and control the windup and movement independently.
(function(root,factory){
    if(typeof module!=='undefined'&&module.exports)module.exports=factory();
    else root.CombatRules=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
    'use strict';
    const ranks=fn=>Object.freeze([0,1,2,3].map(rank=>Object.freeze(fn(rank))));
    const sweep=ranks(rank=>({
        radius:rank?3.4:2.65, forward:rank?.05:.45, cooldown:.95,
        riposte:rank>=2, heal:rank===3?6:0
    }));
    const pulse=ranks(rank=>({
        radius:rank?6:4, cooldown:rank===3?8:13, stagger:rank>=2?2.2:1.2
    }));
    function arcContains(profile,yaw,dx,dz){
        return -Math.sin(yaw)*dx-Math.cos(yaw)*dz>=profile.forward*Math.hypot(dx,dz);
    }
    function power(kind,bonus=0,bowLevel=0,counter=false){
        return Math.round((25+bonus+bowLevel*5)*(kind==='pulse'?.56:counter?1.8:.9));
    }
    function canStagger(tier){return tier!=='guardian'}
    function delayAttack(target,profile){
        target.attack=Math.max(target.attack,profile.stagger+.2);
    }
    function nextVolley(shots){return (shots+1)%3}
    return Object.freeze({sweep,pulse,arcContains,power,canStagger,delayAttack,nextVolley,recovery:.38});
});
