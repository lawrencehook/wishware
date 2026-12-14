// Arena presets pair one skill with one item. These properties describe how
// to respond to a combat event, never which species should win the exchange.
(function(root,factory){
    if(typeof module!=='undefined'&&module.exports)module.exports=factory();
    else root.RangerBuilds=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
    'use strict';
    const builds=[
        {id:'baseline',name:'Ranger',skill:'Lantern arts',gear:'Field kit',
            description:'Original Ranger with arrow, volley, slash and pulse. No saved upgrades.'},
        {id:'ranger',name:'Longbow',skill:'Snap shot',gear:'Yew longbow',
            description:'Release fast arrows beyond six paces. Lose the volley and draw slowly up close.',
            quickRange:6,noVolley:true},
        {id:'warden',name:'Warden',skill:'Return fire',gear:'Mirror shield',
            description:'Block a lane strike and prime a fast return shot. No pulse against area attacks.',
            reflectLane:2.1,noPulse:true},
        {id:'duelist',name:'Duelist',skill:'Riposte',gear:'Hooked saber',
            description:'Parry lunges during a slash. Trade the bow and pulse for close combat.',
            melee:true},
        {id:'arcanist',name:'Arcanist',skill:'Unravel',gear:'Ember staff',
            description:'Replace arrows with delayed ground blasts that pierce wards. Vulnerable to rushes.',
            burst:true,pierceWard:true},
        {id:'trapper',name:'Trapper',skill:'Pin down',gear:'Briar net',
            description:'Catch a dash near its landing and slow the attacker. Trade away the volley.',
            snare:2.5,noVolley:true}
    ].map(Object.freeze);
    const accessories=Object.freeze([
        {id:'none',name:'No accessory',description:'Standard movement and dodges.'},
        {id:'anchor',name:'Anchor clasp',description:'Halve slow duration but lose 0.3 movement speed.',speed:-.3,slowScale:.5},
        {id:'feather',name:'Swift feather',description:'Dodge recovers 0.4s sooner. Lose 10 HP.',hp:-10,recovery:.4}
    ].map(Object.freeze));
    const focuses=Object.freeze([
        {id:'balanced',name:'Balanced',description:'100 base HP and 5 speed.'},
        {id:'agility',name:'Agility',description:'+0.7 speed for 15 less HP.',speed:.7,hp:-15},
        {id:'vitality',name:'Vitality',description:'+20 HP for 0.6 less speed.',speed:-.6,hp:20}
    ].map(Object.freeze));
    // Only catalog IDs cross the URL and worker boundary. Never accept arbitrary stats.
    function compose(id,accessory='none',focus='balanced'){
        if(id==='baseline'||accessory==='none'&&focus==='balanced')return id;
        return [id,accessory,focus].join('~');
    }
    const catalog=new Map(builds.map(b=>[b.id,b]));
    for(const b of builds.slice(1))for(const a of accessories)for(const f of focuses){
        const id=compose(b.id,a.id,f.id);
        if(id===b.id)continue;
        catalog.set(id,Object.freeze({...b,id,base:b.id,accessory:a.id,focus:f.id,
            gear:[b.gear,a.id==='none'?'':a.name,f.id==='balanced'?'':f.name].filter(Boolean).join(' · '),
            hp:100+(a.hp||0)+(f.hp||0),speed:Math.round((5+(a.speed||0)+(f.speed||0))*10)/10,
            recovery:a.recovery||0,slowScale:a.slowScale||1}));
    }
    return Object.freeze({builds:Object.freeze(builds),accessories,focuses,compose,resolve:id=>catalog.get(id)});
});
