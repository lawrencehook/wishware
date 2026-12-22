// The lab owns the timeline. Buttons use the same dated action log as replay and trials.
(function(root) {
    'use strict';
    const E=root.BellwickEconomy;
    const balances=[
        ['privateGold','Your purse','investment','Spent on firms','earnings','Profit to date'],
        ['wages','Wages paid','dividends','Other dividends','profit','Your profit'],
        ['treasury','Public treasury','publicRevenue','Tax & levies','outlay','Public costs']
    ];
    const fmt=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    const nodes=new Map(),orders=[];
    let box,apply;
    function build(el) {
        box=el;
        nodes.clear();orders.length=0;
        box.innerHTML='<div class="bar"><h2>Who gets paid?</h2><a href="?study=owner#experiment">Test a sawmill investment ↗</a></div>'+
            '<div class="accounts"></div><div class="reinvest"></div>'+
            '<p class="account-note">Open a bakery or sawmill with your own 45 gold. Yesterday’s income pays today’s wages first. '+
            'Owners share the remainder by their shops’ contribution. Public works draw on taxes. All amounts in gold.</p>';
        const accounts=box.querySelector('.accounts');
        const titles=['Your investments','Today’s payouts','Village budget'];
        balances.forEach((cells,i)=>{
            const part=document.createElement('section');
            const title=document.createElement('h3');
            title.textContent=titles[i];
            part.append(title);
            const details=document.createElement('dl');
            for(let j=0;j<cells.length;j+=2) {
                const dt=document.createElement('dt'),dd=document.createElement('dd');
                dt.textContent=cells[j+1];
                dd.dataset.amount=cells[j];
                nodes.set(cells[j],dd);
                details.append(dt,dd);
            }
            part.append(details);
            accounts.append(part);
        });
        const list=box.querySelector('.reinvest');
        for(const a of E.actions.filter(a=>a.kind==='Reinvest')){
            const button=document.createElement('button');
            button.type='button';
            const name=document.createElement('b'),status=document.createElement('strong'),help=document.createElement('span');
            name.textContent=a.name;
            help.textContent=a.description;
            button.append(name,status,help);
            button.onclick=()=>apply(a.key);
            list.append(button);
            orders.push({button,status,key:a.key,cost:a.cost});
        }
    }
    function render(state,order,canSpend) {
        const host=document.getElementById('enterprise-books');
        if(!host)return;
        if(host!==box)build(host);
        apply=order;
        for(const [key,element] of nodes) {
            const amount=key==='outlay'?Math.max(0,state.publicRevenue-state.income):state[key];
            const label=fmt.format(amount);
            if(element.textContent!==label)element.textContent=label;
        }
        for(const {button,status,key,cost} of orders) {
            const why=E.canAct(state,key);
            button.disabled=!!why||!canSpend;
            button.classList.toggle('funded',!!state.done[key]);
            const label=why==='Complete'?'✓ Operating':why||(!canSpend?'Plan closed':'Reinvest '+cost+' gold');
            if(status.textContent!==label)status.textContent=label;
        }
    }
    root.EconomyBooks={render};
})(window);
