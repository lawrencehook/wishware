// Identical intervention and weather schedules for the village, replay and batch trials.
(function(root){
'use strict';
const E=typeof module==='object'?require('./economy'):root.BellwickEconomy;
const periods=[
    {name:'Preparation',first:43,last:70},
    {name:'Dry spell',first:71,last:98},
    {name:'Recovery',first:99,last:126}
];
const dry=periods[1];
function example(study){
    const stress=study==='dry'||study==='dry-road';
    if(!stress&&study!=='road'&&study!=='owner')return;
    const keys=stress?['bakery']:study==='owner'?['mill']:['irrigation','loom','bakery'];
    const reference=keys.map(key=>({day:0,key,value:true}));
    const day=stress?periods[0].first-1:study==='owner'?70:30;
    const key=study==='dry'?'reserve':study==='owner'?'kiln':'road';
    return {reference,plan:[...reference,{day,key,value:true}],day,stress};
}
function apply(s,entry){
    if(entry.key==='tax')return E.setTax(s,entry.value);
    if(entry.value!==undefined&&!!s.done[entry.key]===entry.value)return true;
    return E.act(s,entry.key);
}
function advance(s,stress=false){
    // Households pay the opening price, before prices adjust for the next day.
    s.mealPrice=s.goods[1].price;
    E.step(s,stress&&s.day+1>=dry.first&&s.day+1<=dry.last ? .43 : undefined);
}
function observe(s){
    const x=E.snapshot(s);
    x.perCapita=x.gdp/x.population;
    x.employment=100*x.employed/x.workers;
    x.hardship=x.householdsToday?100*x.hungryHomes/x.householdsToday:0;
    x.morningPrice=s.mealPrice||x.price;
    x.realWage=x.wage/x.morningPrice;
    // No bread arrives between household purchases and closing. Any unsold
    // stock means every short buyer that day was constrained by cash.
    x.stockedShort=x.food>.001?x.hardship:0;
    x.weather=s.weather;
    return x;
}
function average(rows){
    const result={};
    for(const key of ['gdp','perCapita','employment','happiness','foodDays','wage','morningPrice','realWage','profit']){
        result[key]=rows.reduce((n,x)=>n+x[key],0)/rows.length;
    }
    // A home counts once per meal day. New arrivals join the next day's queue.
    const meals=rows.reduce((n,x)=>n+x.householdsToday,0);
    result.hardship=meals?100*rows.reduce((n,x)=>n+x.hungryHomes,0)/meals:0;
    result.stockedShort=meals?100*rows.reduce((n,x)=>n+(x.food>.001?x.hungryHomes:0),0)/meals:0;
    return result;
}
function trial(seed,entries,days,weather){
    // The lab can rewind. Preserve edit order for Undo, and apply decisions
    // in day order with same-day choices retaining their original order.
    const plan=entries.slice().sort((a,b)=>a.day-b.day);
    const s=E.create(seed),recent=[],windows=[];
    let skipped=0,shortDays=0,i=0,rows=[];
    for(let t=0;t<days;t++){
        while(i<plan.length&&plan[i].day===t)if(!apply(s,plan[i++]))skipped++;
        advance(s,weather==='dry');
        if(s.shortage>.001)shortDays++;
        const period=weather&&periods[windows.length];
        if(t>=days-30||period&&s.day>=period.first){
            const x=observe(s);
            if(t>=days-30)recent.push(x);
            if(period&&s.day>=period.first){
                rows.push(x);
                if(s.day===period.last){
                    windows.push({...average(rows),skipped});
                    rows=[];
                }
            }
        }
    }
    const x=recent.at(-1);
    return {windows,final:{...average(recent),population:x.population,shortDays,treasury:x.treasury,
        privateGold:x.privateGold,earnings:x.earnings,skipped}};
}
function run(seed,plan,days){
    return trial(seed,plan,days).final;
}
function summarize(pairs){
    const metrics={};
    for(const key of Object.keys(pairs[0].a)){
        const delta=pairs.map(({a,b})=>a[key]-b[key]).sort((a,b)=>a-b);
        const mean=side=>pairs.reduce((sum,p)=>sum+p[side][key],0)/pairs.length;
        const plan=mean('a'),control=mean('b');
        metrics[key]={plan,control,delta:plan-control,
            low:delta[9],high:delta[89],higher:delta.filter(d=>d>1e-7).length,lower:delta.filter(d=>d< -1e-7).length};
    }
    return {pairs,metrics};
}
// Four forks per stress seed distinguish the policy effect during the dry
// spell from its effect in ordinary weather. Yield between small batches so
// local files can use the exact worker algorithm without blocking controls.
function* batches({plan,reference,days,stress}){
    if(stress&&days<periods.at(-1).last)throw new RangeError('Run through the recovery period.');
    const climates=stress?['dry','usual']:['usual'];
    const final={dry:[],usual:[]},windows=periods.map(()=>({dry:[],usual:[]}));
    for(let seed=0;seed<100;seed++){
        for(const weather of climates){
            const a=trial(seed,plan,days,stress&&weather),b=trial(seed,reference,days,stress&&weather);
            final[weather].push({seed,a:a.final,b:b.final});
            if(stress)windows.forEach((w,i)=>w[weather].push({seed,a:a.windows[i],b:b.windows[i]}));
        }
        if((seed+1)%5===0)yield seed+1;
    }
    if(!stress)return summarize(final.usual);
    const pack=group=>({dry:summarize(group.dry),usual:summarize(group.usual)});
    return {...pack(final),windows:windows.map(pack)};
}
function compare(plan,reference,days,onProgress,stress=false){
    const it=batches({plan,reference,days,stress});
    for(let row=it.next();;row=it.next()){
        if(row.done)return row.value;
        if(row.value%10===0)onProgress?.(row.value);
    }
}
function stress(plan,reference,days=180,onProgress){
    return compare(plan,reference,days,onProgress,true);
}
const api={apply,advance,observe,run,compare,stress,batches,periods,example};
if(typeof module==='object')module.exports=api;
else root.EconomyStudy=api;
})(globalThis);
