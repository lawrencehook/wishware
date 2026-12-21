// Price a single training order on a shadow hero. Only the two scalar
// upgrades belong here. Gear, healing and talent points stay independent.
(function(root,factory){
    'use strict';
    const api=factory();
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.WorkshopOrder=api;
})(globalThis,function(){
    'use strict';
    const rows=['bow','vitality'];
    const fmt=n=>n.toLocaleString('en-US');
    // Bound work per slider even for a heavily edited, multi-million coin save.
    // A second order is immediately available after the first.
    function table(hero,kind){
        const account=Object.create(hero),prices=[0],stat=kind==='bow'?'damage':'maxHealth';
        const values=[account[stat]];
        while(prices.length<=100&&account.buy(kind)){
            prices.push(hero.coins-account.coins);
            values.push(account[stat]);
        }
        return {prices,values};
    }
    function plan(hero){
        const {prices:bow,values:damage}=table(hero,'bow');
        const {prices:vitality,values:health}=table(hero,'vitality');
        const budget=hero.coins;
        const canOrder=bow.length>2 || vitality.length>2 ||
            (bow.length>1 && vitality.length>1 && bow[1]+vitality[1]<=budget);
        function quote(a,b){
            if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=bow.length||b>=vitality.length)return;
            const cost=bow[a]+vitality[b];
            if(cost>budget)return;
            const max=(prices,left)=>{
                let i=prices.length-1;
                while(prices[i]>left)i--;
                return i;
            };
            return {bow:a,vitality:b,cost,left:budget-cost,
                max:{bow:max(bow,budget-vitality[b]),vitality:max(vitality,budget-bow[a])},
                prices:{bow:bow[a],vitality:vitality[b]},
                damage:damage[a],health:health[b]};
        }
        return {canOrder,quote};
    }
    function commit(hero,order){
        if(!order||!hero||hero.health<=0||!(order.bow+order.vitality))return false;
        // Revalidate the displayed totals. A different purse or rank cannot
        // spend the old quote, even if it could still afford the order.
        const check=plan(hero).quote(order.bow,order.vitality);
        if(!check||['left','cost','damage','health'].some(k=>order[k]!==check[k]))return false;
        const account=Object.create(hero);
        for(const kind of rows)for(let n=0;n<order[kind];n++)if(!account.buy(kind))return false;
        if(account.coins!==order.left||account.damage!==order.damage||account.maxHealth!==order.health)return false;
        Object.assign(hero,{coins:account.coins,bowLevel:account.bowLevel,
            vitalityLevel:account.vitalityLevel,health:account.health});
        return true;
    }
    function create(doc,onOrder){
        const $=id=>doc.getElementById(id);
        const panel=$('trainingOrder'),total=$('orderBudget'),pay=$('orderBuy');
        let hero,shop,order;
        const controls={};
        for(const kind of rows){
            const line=doc.createElement('section');
            const name=kind==='bow'?'Damage':'Vitality';
            line.innerHTML='<div><strong>'+name+' ranks</strong><output></output></div>'+
                '<div class="rankChange"><button type="button" aria-label="One less '+name+' rank">−</button>'+
                '<input type="range" min="0" value="0" step="1" aria-label="'+name+' ranks to buy">'+
                '<button type="button" aria-label="One more '+name+' rank">+</button></div><small></small>';
            const range=line.querySelector('input'),[minus,plus]=line.querySelectorAll('button');
            range.id='order-'+kind;
            controls[kind]={range,minus,plus,amount:line.querySelector('output'),info:line.querySelector('small')};
            range.oninput=()=>refresh();
            for(const btn of [minus,plus])btn.onclick=()=>{
                range.value=Number(range.value)+(btn===minus?-1:1);refresh();
            };
            $('orderRanks').append(line);
        }
        function refresh(){
            if(!shop)return;
            order=shop.quote(...rows.map(k=>Number(controls[k].range.value)));
            if(!order)return;
            for(const k of rows){
                const {range,minus,plus,amount,info}=controls[k];
                const before=k==='bow'?hero.damage:hero.maxHealth;
                const after=k==='bow'?order.damage:order.health;
                range.max=order.max[k];
                range.disabled=order.max[k]===0;
                minus.disabled=order[k]===0;
                plus.disabled=order[k]===order.max[k];
                amount.textContent='+'+order[k];
                const unit=k==='bow'?' damage':' max HP';
                const price=fmt(order.prices[k])+' coins';
                info.textContent=fmt(before)+' → '+fmt(after)+unit+' · '+price;
                range.setAttribute('aria-valuetext',order[k]+(order[k]===1?' rank, ':' ranks, ')+fmt(after)+unit+', '+price);
            }
            const n=order.bow+order.vitality;
            total.textContent=fmt(order.cost)+' coins · '+fmt(order.left)+' left';
            pay.disabled=!n;
            pay.textContent=n?'Buy '+n+(n===1?' rank':' ranks'):'Choose ranks';
        }
        function reset(){
            for(const k of rows)controls[k].range.value=0;
            refresh();
        }
        function show(run,success=''){
            panel.open=false;
            hero=run;order=null;
            shop=hero?plan(hero):null;
            panel.hidden=!shop?.canOrder;
            const notice=$('orderReceipt');
            notice.hidden=!success;
            notice.textContent=success;
            if(!panel.hidden)reset();
        }
        pay.onclick=()=>{
            if(!hero||!order||!panel.open||panel.hidden)return;
            const lines=rows.filter(k=>order[k]).map(k=>{
                const level=k==='bow'?hero.bowLevel:hero.vitalityLevel;
                return (k==='bow'?'Damage':'Vitality')+' rank '+level+' → '+(level+order[k]);
            });
            if(onOrder(hero,order,lines.join(' · ')+' · '+fmt(order.cost)+' coins')){
                $('shop').scrollTop=0;
                const dest=panel.hidden?$('orderReceipt'):$('orderSummary');
                dest.focus({preventScroll:true});
            }
        };
        $('orderClear').onclick=reset;
        panel.ontoggle=()=>{
            if(!panel.open)reset();
            else $('orderReceipt').hidden=true;
        };
        return {show};
    }
    return {plan,commit,create};
});
