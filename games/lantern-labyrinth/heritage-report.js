// Same code path in a dedicated Web Worker and the Node regression suite.
(function(root){
    'use strict';
    const node=typeof module==='object'&&module.exports;
    if(!node)importScripts('economy.js','heritage-economy.js','village-ledger.js');
    const E=node?require('./economy'):root.BellwickEconomy;
    const H=node?require('./heritage-economy'):root.HeritageEconomy;
    const Ledger=node?require('./village-ledger'):root.VillageLedger;
    const seeds=100;
    // A 150-day replay mirrors VillageLedger.settle for a floor-order
    // homecoming. Other horizons compare all projects from the first day.
    function run(plan,days,seed,months){
        const staged=days===150;
        const s=staged?E.create(seed):H.simulate(plan.split('').map(Number),0,seed);
        let gdp=0,capita=0,shifts=0,happy=0,trade=0,bread=0,cloth=0,shortage=0,prior=0;
        let result;
        for(let d=0;d<days;d++){
            if(staged&&d%30===0)H.apply(s,d/30,+plan[d/30]);
            E.step(s);
            if(s.shortage>.001)shortage++;
            if(!staged&&d<days-30)continue;
            const x=E.snapshot(s);
            gdp+=x.gdp;capita+=x.gdp/x.population;shifts+=x.employed;
            happy+=x.happiness;trade+=x.trade;
            bread+=x.price;cloth+=s.goods[4].price;
            if(s.day!==days&&(!staged||s.day%30!==0))continue;
            // Quote a repeat purchase after the expedition's free supplies run out.
            // The ranger pays the price at the counter, not the monthly average.
            const counter={price:x.price,cloth:s.goods[4].price};
            const refill=item=>Ledger.price({credit:0},counter,item);
            result={population:s.population,gdp:gdp/30,capita:capita/30,
                productivity:shifts?gdp/shifts:0,happy:happy/30,trade:trade/30,
                treasury:s.treasury,bread:bread/30,cloth:cloth/30,shortage,
                flask:refill('flask'),thread:refill('thread')};
            if(staged){
                // Only keep monthly totals across seeds. The final month uses
                // the exact result sent to the pair inspector and CSV export.
                const month=months[s.day/30-1]??={shortageThisMonth:0};
                month.shortageThisMonth+=shortage-prior;
                for(const key in result)month[key]=(month[key]??0)+result[key];
                prior=shortage;
                gdp=capita=shifts=happy=trade=bread=cloth=0;
            }
        }
        return result;
    }
    function summarize(baseline,alternative){
        const stats={};
        for(const key of Object.keys(baseline[0])){
            const delta=alternative.map((row,i)=>row[key]-baseline[i][key]).sort((a,b)=>a-b);
            const mean=rows=>rows.reduce((sum,row)=>sum+row[key],0)/rows.length;
            const here=mean(baseline),there=mean(alternative);
            stats[key]={baseline:here,alternative:there,delta:there-here,
                low:delta[9],high:delta[89],median:(delta[49]+delta[50])/2,
                higher:delta.filter(x=>x>1e-7).length,lower:delta.filter(x=>x< -1e-7).length};
        }
        return stats;
    }
    function report(plan,days=180,progress){
        if(typeof plan!=='string'||!/^[01]{5}$/.test(plan))throw new TypeError('Use five binary decisions.');
        if(![30,90,150,180,365].includes(days))throw new RangeError('Unsupported trial duration.');
        const baseline=[],months=[];
        const rows=Array.from(plan,(side,index)=>({
            index,plan:plan.slice(0,index)+(side==='0'?'1':'0')+plan.slice(index+1),values:[],months:[]
        }));
        // Reuse the original outcome for the same seed across all five pairs.
        // A fresh state per run keeps settlement and policy effects isolated.
        for(let seed=0;seed<seeds;seed++){
            baseline.push(run(plan,days,seed,months));
            for(const row of rows)row.values.push(run(row.plan,days,seed,row.months));
            if((seed+1)%10===0)progress?.(seed+1);
        }
        for(const series of [months,...rows.map(row=>row.months)]){
            for(const month of series)for(const key in month)month[key]/=seeds;
        }
        for(const row of rows)row.stats=summarize(baseline,row.values);
        return {plan,days,seeds,baseline,months,rows};
    }
    if(node)module.exports={report};
    else root.onmessage=({data:{plan,days}})=>{
        const result=report(plan,days,progress=>root.postMessage({progress}));
        root.postMessage({result});
    };
})(globalThis);
