// The same dated ledger as the Yard notebook. The browser runs this in a
// worker. In Node, e.g. node room-study.js 01011 mill, print the same rows.
(function(root){
    'use strict';
    const node=typeof module==='object'&&module.exports;
    if(!node)importScripts('economy.js?v=2','heritage-economy.js','village-ledger.js?v=4','kingdom-story.js?v=3',
        'district-book.js?v=3','late-ferry.js?v=4');
    const L=node?require('./village-ledger'):root.VillageLedger;
    const D=node?require('./district-book'):root.DistrictBook;
    const F=node?require('./late-ferry'):root.LateFerry;
    const seeds=100;
    function read(record,room,seed){
        const town=L.settle(room?{...record,room,roomAt:1}:record,false,seed);
        if(town.room!==room||town.day!==240)throw Error('Room unavailable on day 180 for seed '+seed);
        const {population,gdp,privateGold,earned,foodDays,shortDays}=town;
        return {population,gdp,privateGold,earned,foodDays,shortDays,
            bakers:F.hands(foodDays)-1,flask:L.price({credit:0},town,'flask')};
    }
    function report(plan,firm,progress){
        if(typeof plan!=='string'||!/^[01]{5}$/.test(plan)||!['bakery','mill'].includes(firm))
            throw new TypeError('Choose five projects and one Yard business.');
        const upgrade=firm==='mill'?'kiln':'oven';
        const rows=['00','01','10','11'].map(votes=>{
            const record=D.preview(3,plan,(firm==='mill'?'1':'0')+votes);
            return {record,votes,metrics:{},repaid:0};
        });
        for(let seed=0;seed<seeds;seed++){
            for(const row of rows){
                const outcomes=[undefined,upgrade,'family'].map(room=>read(row.record,room,seed));
                const [wait,machine,home]=outcomes;
                if(seed===1)row.game=outcomes;
                if(machine.privateGold>wait.privateGold+1e-7)row.repaid++;
                for(const key of Object.keys(home)){
                    const m=row.metrics[key]??={mean:[0,0,0],higher:0,lower:0};
                    for(let i=0;i<3;i++)m.mean[i]+=outcomes[i][key]/seeds;
                    const d=home[key]-machine[key];
                    if(d>1e-7)m.higher++;
                    else if(d< -1e-7)m.lower++;
                }
            }
            if((seed+1)%5===0)progress?.(seed+1);
        }
        return {plan,firm,upgrade,seeds,rows};
    }
    if(node){
        module.exports={report};
        if(require.main!==module)return;
        if(process.argv[2]!=='--all'){
            console.log(JSON.stringify(report(process.argv[2],process.argv[3]),null,2));
            return;
        }
        // Reproduce the pooled study. One seed appears under several
        // policies. Give each combination the same weight.
        for(const firm of ['bakery','mill']){
            const groups={};
            for(let i=0;i<32;i++){
                const run=report(i.toString(2).padStart(5,'0'),firm);
                for(const row of run.rows)for(const label of ['all',row.votes]){
                    const g=groups[label]??={pairs:0,repaid:0,changedBakers:0,population:0,gdp:0,privateGold:0};
                    g.pairs+=seeds;
                    g.repaid+=row.repaid;
                    g.changedBakers+=row.metrics.bakers.higher+row.metrics.bakers.lower;
                    for(const field of ['population','gdp','privateGold']){
                        const m=row.metrics[field].mean;
                        g[field]+=(m[2]-m[1])*seeds;
                    }
                }
            }
            for(const [label,g] of Object.entries(groups)){
                for(const field of ['population','gdp','privateGold'])g[field]/=g.pairs;
                console.log(firm,label,JSON.stringify(g));
            }
        }
    }else root.onmessage=({data:{plan,firm}})=>{
        const result=report(plan,firm,progress=>root.postMessage({progress}));
        root.postMessage({result});
    };
})(globalThis);
