// Use the same ledger and satchel as a human Ranger. The ordinary combat
// studies leave the council and provisions alone for a controlled comparison.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./village-ledger'));
    else root.CampaignSupply=factory(root.VillageLedger);
})(globalThis,function(Ledger){
    'use strict';
    const routes=Object.freeze({
        council:'Cistern · Empty pack',
        spring:'Cistern · Spring flask',
        mill:'Mill · Spring flask',
        thread:'Cistern · Return thread'
    });
    // Change just the pump vote between the two flask runs. Indices are
    // discovery IDs, independent of the order in which the works are built.
    const names=[['Cistern','Mill'],['Barley terraces','Orchard'],['Workshop','Weavers’ guild'],
        ['Public bridge','Toll crossing'],['Records hall','River ward'],['Bakery','Sawmill'],
        ['Trade road','Deep well'],['Grain reserve','Night fair']];
    const itemFor=rule=>rule==='thread'?'thread':rule==='council'?'':'flask';
    function create(rule,profile){
        if(!Object.hasOwn(routes,rule))throw RangeError('Expected a village route');
        const votes=rule==='mill'?'11011010':'01011010',item=itemFor(rule);
        const report={rule,votes,uses:0,free:0,paid:0,spent:0,healed:0,recalls:0,shortDays:0,months:[],actions:[]};
        let town,waiting,usedFloor;
        const readyAt=profile?.reaction??.24;
        const retreat=profile?.returnAt??.42;
        function find(r,e){
            const prior=r.heritage;
            if(e.type!=='treasure'&&!(e.type==='kill'&&e.tier==='guardian'))return;
            r.heritage=r.depth<=5?Ledger.discover(prior,r.depth-1,e):Ledger.survey(prior,r.depth,e);
            if(prior===r.heritage)return;
            return r.depth<=5?'Discovery · Floor '+r.depth:'Survey · Floor '+r.depth;
        }
        function build(r,time){
            const i=Ledger.pending(r.heritage);
            if(i<0)return;
            const side=Number(votes[i]),name=names[i][side];
            r.heritage=Ledger.build(r.heritage,i,side);
            town=Ledger.settle(r.heritage);
            const {day,population,employed,gdp,capacity,shortDays}=town;
            const month={time,i,side,name,day,population,employed,gdp,capacity,shortDays};
            report.months.push(month);
            report.shortDays+=shortDays;
            return name+' · Day '+day+' · '+population+' residents · '+gdp.toFixed(1)+' GDP/day';
        }
        function pack(r,time,closed){
            const s=r.heritage;
            if(!item||!town||s.pack||!s.credit&&closed)return;
            const before=r.coins;
            if(!Ledger.pack(r,item))return;
            const cost=before-r.coins;
            if(cost)report.paid++;else report.free++;
            report.spent+=cost;
            report.actions.push({kind:'pack',time,item,cost});
            return {cost,label:Ledger.items[item].name+(cost?' · −'+cost+' coins':' · project credit')};
        }
        function enter(r){
            waiting=undefined;
            // An immediate second recall to the same landing would create a
            // loop. Only a new floor or a fresh run permits another there.
            if(usedFloor!==r)usedFloor=undefined;
        }
        function use(r,p,time,lastTrip){
            if(!item||r.heritage.pack!==item||r.health<=0)return;
            const spring=item==='flask';
            const low=spring?r.maxHealth-r.health>=25&&r.health<=r.maxHealth*Math.min(.75,retreat+.18):
                !lastTrip&&r!==usedFloor&&r.health<=r.maxHealth*Math.min(.32,retreat);
            if(!low){waiting=undefined;return}
            waiting??=time+readyAt;
            if(time<waiting)return;
            const [x,z]=r.maze.start,atStart=Math.hypot(p.x-x*3.2,p.z-z*3.2)<3;
            if(!spring&&atStart)return;
            const before=r.health,label=Ledger.use(r,atStart);
            if(!label||r.heritage.pack)return;
            waiting=undefined;
            const healed=r.health-before;
            report.uses++;
            report.healed+=healed;
            if(!spring){
                usedFloor=r;
                report.recalls++;
                p.x=x*3.2;p.z=z*3.2;p.y=0;
            }
            report.actions.push({kind:'use',time,item,depth:r.depth,before,healed});
            return {recall:!spring,label:'Floor '+r.depth+' · '+(spring?label:'Thread to arrival stairs')};
        }
        return {find,build,pack,use,enter,report};
    }
    return {routes,create};
});
