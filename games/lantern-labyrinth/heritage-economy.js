// The expedition pays for construction. A village can put each find to
// work once. Its ongoing labour, materials and maintenance still cost money.
(function (root) {
    'use strict';
    const E=typeof module==='object'?require('./economy'):root.BellwickEconomy;
    const effects=[
        ['Buffer droughts, improve comfort and make room for 9 more people.',
         'Open a mill, bake 25% more per worker and earn 15% more on bread exports.'],
        ['Irrigate barley, cut loaf prices by 22% and spend up to 5 gold/day on aid.',
         'Hire pickers to export pears after 14 days. Fruit ships first.'],
        ['Keep a quarter of the value added by weaving for the treasury.',
         'Open a second weaving shop and cut cloth prices by 20%.'],
        ['Cut freight costs and carry 80% more cargo for 1 gold a day.',
         'Carry 50% more cargo and charge traders 0.18 gold per unit.'],
        ['Pay a reader 2 gold a day to improve production every 10 days, up to 24%.',
         'House 6 people now and raise the settlement limit by 24.']
    ];
    const staples=['grain','bread','timber','flax','cloth'];
    const valid=(i,side)=>Number.isInteger(i)&&i>=0&&i<effects.length&&(side===0||side===1);
    function incentive(i,side){
        return valid(i,side)?effects[i][side]:'';
    }
    function apply(s,i,side){
        if(!valid(i,side)||!s||!Array.isArray(s.goods)||!s.done||typeof s.done!=='object'||
            !Array.isArray(s.events)||!Number.isSafeInteger(s.day)||s.day<0||
            !staples.every((key,j)=>s.goods[j]?.key===key)||
            ![s.treasury,s.owners,s.capacity,s.housing].every(Number.isFinite))return false;
        if(s.heritage&&(!Array.isArray(s.heritage.choices)||s.heritage.choices.length!==effects.length))return false;
        if(!s.heritage)s.heritage={choices:Array(effects.length).fill(-1),harvestDay:0,pages:0,readers:0,levies:0,expense:0,relief:0};
        const h=s.heritage;
        if(h.choices[i]!==-1)return false;
        h.choices[i]=side;
        let message;
        switch(i){
            case 0:
                if(side===0){
                    s.capacity+=9;
                    message='The cistern fills, ready for the next dry spell.';
                }else{
                    s.goods[1].shops++;
                    message='The mill wheel turns again. Bakers can take another shift.';
                }
                break;
            case 1:
                if(side===0){
                    if(!s.done.irrigation)E.act(s,'irrigation');
                    message='Water reaches the barley terraces. The baker sets aside loaves for hungry families.';
                }else{
                    s.goods.push(E.good('pears','Pears',2.8,0,0));
                    h.harvestDay=s.day+15;
                    message='Pear trees planted. Harvest starts on day '+h.harvestDay+'.';
                }
                break;
            case 2:
                if(!s.done.loom)E.act(s,'loom');
                if(side===0){
                    s.owners++;
                    message='The workshop shares weaving income with the treasury.';
                }else{
                    s.goods[4].shops++;
                    message='Apprentices open a second cloth shop with lower prices.';
                }
                break;
            case 3:
                message=side===0?'The new bridge opens to everyone. The town pays for repairs.':
                    'The first cart pays the crossing toll.';
                break;
            case 4:
                if(side===0){
                    message='A reader begins work in the records hall.';
                }else{
                    s.housing+=6;s.capacity+=24;
                    message='Two riverside cottages open for new arrivals.';
                }
                break;
        }
        E.event(s,message);
        E.promote(s);
        return true;
    }
    function simulate(choices,days,seed=1){
        if(!Array.isArray(choices)||choices.length!==effects.length)
            throw new TypeError('Provide one decision for each of the five discoveries.');
        if(!Number.isSafeInteger(days)||days<0||days>3650)
            throw new RangeError('Choose a whole number of days from 0 to 3650.');
        if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295)
            throw new RangeError('Choose an unsigned 32-bit seed.');
        const s=E.create(seed);
        for(let i=0;i<effects.length;i++){
            if(choices[i]!==-1&&!apply(s,i,choices[i]))
                throw new RangeError('Choose -1, 0 or 1 for discovery '+(i+1)+'.');
        }
        for(let d=0;d<days;d++)E.step(s);
        return s;
    }
    const api={apply,incentive,simulate};
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.HeritageEconomy=api;
})(globalThis);
