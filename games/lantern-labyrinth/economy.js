/* Bellwick's independent economic sandbox. All quantities are per day.
   State is plain data, so a replay can fork with structuredClone().
   Real output uses fixed prices. Market prices affect spending and hiring. */
(function (root) {
    'use strict';
    const roomCost=18,roomBoards=5;
    const actions=[
        {key:'irrigation',name:'Ancient irrigation',kind:'Discovery',cost:0,description:'Grow 45% more grain per worker and soften droughts.'},
        {key:'loom',name:'Mechanical loom',kind:'Discovery',cost:0,description:'Open a flax farm and weaving shed. Replace imported cloth.'},
        {key:'bakery',name:'Open a bakery',kind:'Enterprise',cost:30,description:'Add three baking jobs and improve bread yield by 15%.'},
        {key:'mill',name:'Build a sawmill',kind:'Enterprise',cost:45,description:'Add three timber jobs and cut 40% more wood per worker.'},
        {key:'oven',name:'Brick oven',kind:'Reinvest',requires:'bakery',cost:roomCost,description:'Your bakery makes 35% more bread per shift when grain is available.'},
        {key:'kiln',name:'Seasoning kiln',kind:'Reinvest',requires:'mill',cost:roomCost,description:'A joiner gets first pick every two days. Keep half the 40% premium. Building takes four timber instead of five.'},
        {key:'road',name:'Trade road',kind:'Public',cost:95,description:'Double freight capacity and improve export and import prices.'},
        {key:'well',name:'Deep well',kind:'Public',cost:75,description:'Improve health and make room for 24 more residents.'},
        {key:'reserve',name:'Food reserve',kind:'Policy',cost:0,description:'Keep four days of staples before exporting. Budget extra storage.'},
        {key:'fairs',name:'Market fairs',kind:'Policy',cost:0,description:'Spend 2 gold a day to attract buyers and settlers.'}
    ];
    const find=key=>actions.find(a=>a.key===key);
    const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
    function draw(s){
        s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;
        return s.rng/4294967296;
    }
    function event(s,text){
        s.events.unshift({day:s.day,text});
        if(s.events.length>60)s.events.pop();
    }
    function home(s,roll=draw(s)){
        s.households.push({cash:15,employed:0,satisfaction:75,need:.9+.2*roll});
        s.population+=3;
    }
    function good(key,name,base,stock,shops){
        return {key,name,base,stock,shops,price:base,produced:0,demand:0,used:0,imports:0,exports:0,workers:0,pressure:0};
    }
    function create(seed=1){
        const s={seed:seed>>>0,rng:seed>>>0,day:0,population:0,housing:15,role:'Adventurer',
            events:[],done:{},households:[],treasury:60,tax:.10,capital:18,capacity:36,construction:0,
            privateGold:45,investment:0,profit:0,earnings:0,stake:0,kilnFee:0,
            wage:0,wages:0,dividends:0,hungryHomes:0,householdsToday:0,publicRevenue:0,
            owners:0,happiness:75,gdp:0,income:0,trade:0,shortage:0,weather:1,industry:0,
            goods:[good('grain','Grain',1,21,1),good('bread','Bread',2.1,18,1),good('timber','Timber',1.6,9,1),
                   good('flax','Flax',1.2,0,0),good('cloth','Cloth',3,3,0)]};
        for(let i=0;i<4;i++)home(s);
        event(s,'Four households reopen the farm, bakehouse and timber yard.');
        return s;
    }
    function canAct(s,key){
        const a=find(key);
        if(!a)return 'Unknown project';
        if(a.kind!=='Policy'&&s.done[key])return 'Complete';
        if(a.kind==='Reinvest'&&s.room==='family')return 'The upstairs room is a home';
        if((a.kind==='Policy'||a.kind==='Public')&&s.role!=='Leader'){
            if(s.heritage?.choices[2]>=0&&!s.done.bakery&&!s.done.mill)
                return 'Take a council seat or invest in a local enterprise and reach 24 residents';
            return s.owners?'Reach 24 residents':'Invest in an enterprise and reach 24 residents';
        }
        if(a.requires&&!s.done[a.requires])return 'Open the '+(a.requires==='mill'?'sawmill':'bakery')+' first';
        if(a.kind==='Enterprise'||a.kind==='Reinvest'){
            if(s.privateGold<a.cost)return 'Needs '+a.cost+' private gold';
        }else if(s.treasury<a.cost)return 'Needs '+a.cost+' public gold';
        return '';
    }
    function promote(s){
        // An expedition funds the loom. Only an independently purchased
        // enterprise can earn the council seat before the fifth discovery.
        const loom=s.heritage?.choices[2]>=0,seat=s.heritage?.choices[4]>=0;
        const elected=(s.done.bakery||s.done.mill)&&s.population>=24;
        const rank=seat||elected?'Leader':loom||s.owners?'Entrepreneur':'Adventurer';
        if(rank!==s.role){s.role=rank;event(s,'New role • '+rank);}
    }
    function act(s,key){
        if(canAct(s,key))return false;
        const a=find(key);
        s.done[key]=!s.done[key];
        if(a.kind==='Enterprise'||a.kind==='Reinvest'){
            s.privateGold-=a.cost;
            s.investment+=a.cost;
        }else s.treasury-=a.cost;
        if(key==='loom'){
            s.goods[3].shops++;s.goods[4].shops++;
            s.capacity+=12;
        }
        if(a.kind==='Enterprise'){
            s.goods[key==='bakery'?1:2].shops++;
            s.owners++;s.capacity+=6;
        }
        if(key==='well')s.capacity+=24;
        if(key==='road')s.capacity+=18;
        event(s,a.name+(a.kind==='Policy'?(s.done[key]?' enabled.':' suspended.'):' completed.'));
        promote(s);
        return true;
    }
    // The Yard has just one room. A family brings two working adults and
    // starts buying bread on the next shift. Their 15 gold comes from the
    // sponsor. Pay two for bedding and one for the permit. These transfers
    // are not fresh output. A fixed need keeps the weather draws aligned.
    function furnish(s,key){
        if(s.room||s.done.oven||s.done.kiln||!!s.done.mill===!!s.done.bakery)return false;
        if(key==='family'){
            const wood=s.goods[2];
            if(s.privateGold<roomCost||wood.stock<roomBoards)return false;
            s.privateGold-=roomCost;s.investment+=roomCost;
            wood.stock-=roomBoards;
            s.households[s.day%s.households.length].cash+=2;
            s.treasury++;
            s.housing+=3;s.capacity+=3;
            home(s,.5);
            event(s,'Nia, Cor and Wren move into the room above the Yard.');
        }else if(key!==(s.done.bakery?'oven':'kiln')||!act(s,key))return false;
        s.room=key;
        return true;
    }
    // Sandbox control. Keep funding separate from the one-off project budget.
    function setTax(s,fraction){
        if(!Number.isFinite(fraction)||fraction<0||fraction>.30)return false;
        if(s.tax!==fraction){
            s.tax=fraction;
            event(s,'Output tax set to '+Math.round(fraction*100)+'%.');
        }
        return true;
    }
    function snapshot(s){
        const b=s.goods[1];
        return {day:s.day,population:s.population,housing:s.housing,employed:s.goods.reduce((n,g)=>n+g.workers,s.heritage?.readers||0),
            workers:s.households.length*2,gdp:s.gdp,food:b.stock,foodDays:b.stock/(s.population*.65),happiness:s.happiness,
            privateGold:s.privateGold,profit:s.profit,earnings:s.earnings,investment:s.investment,
            wage:s.wage,wages:s.wages,dividends:s.dividends,publicRevenue:s.publicRevenue,
            hungryHomes:s.hungryHomes,householdsToday:s.householdsToday,
            treasury:s.treasury,trade:s.trade,businesses:s.goods.reduce((n,g)=>n+g.shops,0),price:b.price,
            income:s.income,migrants:s.population-12,owners:s.owners,shortage:s.shortage,tax:s.tax,construction:s.construction,
            wealth:s.households.reduce((n,h)=>n+h.cash,0)/s.households.length,capacity:s.capacity};
    }
    function step(s,weatherOverride){
        const [grain,bread,wood,flax,cloth]=s.goods,d=s.done,pop=s.population;
        const heritage=s.heritage,choices=heritage?.choices;
        s.day++;
        if(s.day%7===1){
            s.weather=.77+.46*draw(s);
            if(draw(s)<.16)s.weather=.43;
        }
        // Experiments override yields after the normal draws. Both forks
        // regain the same weather at the next natural week boundary.
        if(Number.isFinite(weatherOverride)&&weatherOverride>=0)s.weather=weatherOverride;
        if(s.day%7===1&&s.weather===.43)event(s,'Dry week • Grain yields fall.');
        // Fixed daily shock schedule keeps weather and demand paired across forks.
        const foreign=.65+.7*draw(s),settle=draw(s),extra=draw(s);
        const cistern=choices?.[0]===0,mill=choices?.[0]===1;
        const harvest=cistern?Math.max(.85,s.weather):s.weather;
        const yields=[d.irrigation?7.25*(.68+.32*harvest):5*harvest,d.bakery?6.9:6,d.mill?4.9:3.5,3.6,2.6];
        // Only one of the village's bakehouses has the upgraded oven.
        // Shifts are shared evenly between active shops in each trade.
        if(d.oven)yields[1]*=1+.35/bread.shops;
        const demand=[pop*.65,pop*.65,pop*.105,pop*.104,pop*.104];
        const stockDays=[d.reserve?4:2,d.reserve?4:2,3,2,2];
        let hands=s.households.length*2,added=0;
        if(heritage){
            heritage.levies=heritage.expense=heritage.readers=heritage.relief=0;
            if(mill)yields[1]*=1.25;
            if(choices[1]===1){
                // The pear buyer brings orders each day, even in a small village.
                // No pickers or fruit before the first crop has had time to grow.
                const orchard=s.goods[5];
                if(s.day===heritage.harvestDay){
                    orchard.shops=1;
                    event(s,'The first pears are ripe. Pickers start at dawn.');
                }
                yields.push(2.25);demand.push(2.1*foreign);stockDays.push(.5);
            }
            if(choices[4]===0&&s.treasury>=2){
                // One real shift goes to reading. Public service is valued at
                // its wage. Only the recovered recipes change goods production.
                hands--;heritage.readers=1;
                s.treasury-=2;heritage.expense+=2;added+=2;
                heritage.pages++;
                if(heritage.pages<=40&&heritage.pages%10===0)
                    event(s,'A recovered workshop plan improves local production.');
                const skill=1+.06*Math.min(4,Math.floor(heritage.pages/10));
                for(let i=0;i<yields.length;i++)yields[i]*=skill;
            }
        }
        for(const g of s.goods)g.workers=g.produced=g.used=g.demand=g.imports=g.exports=0;
        // Allocate one shift at a time. Marginal bids fall as existing shifts
        // cover demand. Shortages and expensive goods bid up further hiring.
        while(hands){
            let best=-1,bid=0;
            for(let i=0;i<s.goods.length;i++){
                const g=s.goods[i];
                if(g.workers>=g.shops*3)continue;
                const days=(g.stock+g.workers*yields[i])/demand[i];
                const score=(stockDays[i]+1.7-days)*(i<2?1.5:1)*g.price/g.base;
                if(score>bid){bid=score;best=i;}
            }
            if(best<0)break;
            s.goods[best].workers++;hands--;
        }
        const employees=s.households.length*2-hands;
        // Production is constrained by physical inputs. Each unit of bread
        // requires a grain unit. Cloth requires an equal amount of flax.
        for(const [i,g] of s.goods.entries()){
            const desired=g.workers*yields[i];
            const input=i===1?grain:i===4?flax:null;
            const made=input?Math.min(input.stock,desired):desired;
            if(input){
                input.demand+=desired;input.used+=made;input.stock-=made;
                added-=made*input.base;
            }
            g.stock+=made;g.produced=made;
            added+=made*g.base;
            g.pressure=g.shops&&g.workers===3*g.shops&&g.stock<demand[i]*stockDays[i]?g.pressure+1:Math.max(0,g.pressure-.3);
        }
        s.trade=0;
        // Merchants bring scarce essentials and buy surplus after local orders.
        const bridge=choices?.[3]===0,tolls=choices?.[3]===1;
        const freight=(d.road?2:1)*(bridge?1.8:tolls?1.5:1)*(.18*pop+1);
        let room=freight;
        for(const g of [bread,cloth]){
            const target=g===bread?pop*.78:pop*.125;
            g.imports=Math.min(room,Math.max(0,target-g.stock));
            g.stock+=g.imports;room-=g.imports;
            s.trade-=g.imports*g.base*(bridge?1.04:d.road?1.08:1.28);
        }
        // Local wages rotate across households. Disposable cash also includes
        // a dividend from the previous day's private output and trade.
        const count=s.households.length;
        const payroll=Math.max(0,s.capital),wage=employees ? .8*payroll/employees:0;
        // Yesterday's production funds today's wages and dividends. The
        // founder owns one shop per enterprise. Its share was earned yesterday,
        // so buying a workshop this morning never captures a prior dividend.
        s.wage=wage;s.wages=wage*employees;
        const surplus=Math.max(0,payroll-s.wages);
        const fee=Math.min(s.kilnFee,surplus);
        s.profit=fee+(surplus-fee)*s.stake;
        s.privateGold+=s.profit;s.earnings+=s.profit;
        s.dividends=surplus-s.profit;
        s.householdsToday=count;s.hungryHomes=0;
        const hungry=choices?.[1]===0?[]:null;
        let joy=0;
        for(let i=0;i<count;i++){
            const h=s.households[(i+s.day)%count];
            h.employed=Math.floor(employees/count)+(i<employees%count?1:0);
            h.cash+=h.employed*wage+s.dividends/count;
            function buy(g,need){
                const qty=Math.min(need,g.stock,h.cash/g.price);
                h.cash=Math.max(0,h.cash-qty*g.price);
                g.stock-=qty;g.demand+=need;g.used+=qty;
                return qty/need;
            }
            const fed=buy(bread,1.95*h.need),warm=buy(wood,.315*h.need),dressed=buy(cloth,.312*h.need);
            if(fed<1-1e-8){
                s.hungryHomes++;
                if(hungry)hungry.push([h,1-fed]);
            }
            const comfort=45*fed+10*warm+14*dressed+8*h.employed+6*Math.min(1,h.cash/15)+(d.well?7:0)+(d.fairs?2:0)+(cistern?4:0);
            h.satisfaction+=.22*(comfort-h.satisfaction);joy+=h.satisfaction;
        }
        s.shortage=Math.max(0,bread.demand-bread.used);
        // The terraces sell unsold loaves to the village before exports.
        // Share them in proportion to unmet need. Today's production was
        // already counted, so buying an existing loaf adds no new output.
        if(hungry&&s.shortage>.001){
            const bill=Math.min(5,s.treasury,Math.min(bread.stock,s.shortage)*bread.price);
            const loaves=Math.min(s.shortage,bread.stock,bill/bread.price);
            const share=loaves/s.shortage;
            if(share>=1-1e-8)s.hungryHomes=0;
            heritage.relief=bill;heritage.expense+=bill;s.treasury-=bill;
            bread.stock-=loaves;bread.used+=loaves;
            for(const [h,unfed] of hungry){
                const gain=.22*45*share*unfed;
                h.satisfaction+=gain;joy+=gain;
            }
            s.shortage=Math.max(0,bread.demand-bread.used);
        }
        if(s.shortage<1e-8)s.hungryHomes=0;
        s.happiness=joy/count;
        room=freight*foreign*(d.fairs?1.5:1);
        // A joiner contracts for up to one board every other day. This
        // displaces other exports and the mill keeps half of the premium,
        // paid from tomorrow's dividends after wages have cleared.
        const freightPrice=bridge?1:d.road ? .98 : .79;
        s.kilnFee=0;
        if(d.kiln&&s.day%2===0){
            const order=Math.min(room,1,Math.max(0,wood.stock-demand[2]*stockDays[2]));
            room-=order;wood.exports=order;wood.stock-=order;
            const premium=order*wood.base*freightPrice*.4;
            s.trade+=order*wood.base*freightPrice+premium;
            s.kilnFee=premium/2;
        }
        // Pack perishable pears first. Millers have a standing bread order,
        // so they can ship loaves before farmers load sacks of grain.
        for(let j=0;j<s.goods.length;j++){
            let i=choices?.[1]===1?(j===0?5:j-1):j;
            if(mill&&i<2)i=1-i;
            const g=s.goods[i];
            const surplus=Math.max(0,g.stock-demand[i]*stockDays[i]);
            const load=Math.min(room,surplus);
            room-=load;g.stock-=load;g.exports+=load;
            s.trade+=load*g.base*freightPrice*(mill&&g===bread?1.15:1);
            const scarcity=1-g.stock/(stockDays[i]*demand[i]);
            const discount=g===cloth&&choices?.[2]===1 ? .8 : g===bread&&choices?.[1]===0 ? .78 : 1;
            const target=g.base*discount*clamp(1+.45*scarcity+.35*(g.demand-g.used)/Math.max(1,g.demand),.65,2.2);
            g.price+=.19*(target-g.price);
        }
        // Builders spend private savings and timber when the town is full
        // or a workshop has faced sustained capacity pressure.
        s.industry+=Math.max(0,added)*.09;
        const bakerShare=d.oven?1.35/(bread.shops+.35):1/bread.shops;
        const attributable=(d.bakery?bread.produced*(bread.base-grain.base)*bakerShare:0)
            +(d.mill?wood.produced*wood.base/wood.shops:0);
        const boards=d.kiln?4:5;
        if(s.day%3===0&&wood.stock>=boards&&s.industry>=6){
            const site=s.goods.find(g=>g.pressure>=3);
            if(site||(s.housing<=pop&&pop<s.capacity)){
                if(site){
                    site.shops++;site.pressure=0;
                    event(s,'Local investors opened a new '+site.name.toLowerCase()+' workshop.');
                }else{
                    s.housing+=3;event(s,'Carpenters finished a cottage for three.');
                }
                wood.stock-=boards;wood.used+=boards;wood.demand+=boards;s.industry-=6;
                s.construction++;added+=14-boards*wood.base;
            }
        }
        for(const k of ['reserve','fairs']){
            const cost=k==='reserve'?1:2;
            if(d[k]&&s.treasury<cost){d[k]=false;event(s,'Funds ran out. '+find(k).name+' suspended.');}
            if(d[k])s.treasury-=cost;
        }
        // Value added nets out grain costs. Other firms, public work and
        // private builders retain the rest of the dividend pool.
        s.stake=added>0?clamp(attributable/added,0,1):0;
        s.publicRevenue=s.tax*added;
        s.gdp=added;
        s.income=s.tax*added-(d.reserve?1:0)-(d.fairs?2:0);
        s.treasury+=s.tax*added;
        s.capital=Math.max(0,added*(1-s.tax-.09)+s.trade);
        if(heritage){
            // Toll and workshop receipts redirect existing earnings. They
            // cannot create money, grow GDP or overdraw the next payroll.
            let receipts=choices[2]===0?cloth.produced*(cloth.base-flax.base)*.25:0;
            if(tolls)for(const g of s.goods)receipts+=.18*(g.imports+g.exports);
            heritage.levies=Math.min(receipts,s.capital);
            s.capital-=heritage.levies;
            s.treasury+=heritage.levies;
            s.publicRevenue+=heritage.levies;
            if(bridge){
                const upkeep=Math.min(1,s.treasury);
                s.treasury-=upkeep;heritage.expense+=upkeep;
            }
            s.income+=heritage.levies-heritage.expense;
        }
        if(s.day%5===0&&pop<s.housing&&pop<s.capacity&&s.happiness>65&&settle<(d.fairs?1:.75)){
            home(s,extra);event(s,'A family of three settled in Bellwick.');
        }
        promote(s);
        return s;
    }
    const api={create,step,act,snapshot,actions,canAct,setTax,good,event,promote,furnish,roomCost,roomBoards};
    if(typeof module!=='undefined'&&module.exports)module.exports=api;
    else root.BellwickEconomy=api;
})(typeof globalThis!=='undefined'?globalThis:this);
