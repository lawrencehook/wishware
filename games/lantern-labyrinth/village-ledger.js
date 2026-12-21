// Immutable, compact expedition records. No clocks or economic state in the save.
// Replaying the ordered investments also reconstructs an old town after a reload.
(function(root,factory){
    'use strict';
    if(typeof module==='object')module.exports=factory(require('./economy'),require('./heritage-economy'));
    else root.VillageLedger=factory(root.BellwickEconomy,root.HeritageEconomy);
})(globalThis,function(E,Heritage){
    'use strict';
    const items={
        flask:{name:'Spring flask',short:'Heal',hint:'Restore up to 25 health in the dungeon.'},
        thread:{name:'Return thread',short:'Recall',hint:'Return to this floor’s arrival stairs. The floor stays as you left it.'}
    };
    const indexOk=i=>Number.isInteger(i)&&i>=0&&i<5;
    const found=(s,i)=>indexOk(i)&&!!(s.found&(1<<i));
    const side=(s,i)=>(s.works.find(code=>(code>>1)===i)??-1)%2;
    const choices=s=>Array.from({length:5},(_,i)=>side(s,i));
    // Three survey books follow the five founding works. The bit for each
    // surveyed floor stays set across retries, deaths and checkpoint travel.
    const policies=[['bakery','mill'],['road','well'],['reserve','fairs']];
    const districtFor=floor=>Number.isInteger(floor)&&floor>=16&&floor<=30?5+Math.floor((floor-16)/5):-1;
    const count=s=>s.works.length+(s.council?.length||0);
    const sites=s=>[...choices(s),...Array.from(s.council||'',Number)];
    const surveyed=(s,floor)=>districtFor(floor)>=0&&!!(s.pages&(1<<(floor-16)));
    function pages(s,i){
        if(!Number.isInteger(i)||i<5||i>7)return 0;
        const bits=(s.pages>>((i-5)*5))&31;
        return (bits&(bits-1))?2:bits?1:0;
    }
    function survey(s,floor,event){
        const i=districtFor(floor);
        if(i<0||surveyed(s,floor)||pages(s,i)===2)return s;
        if(event.type!=='treasure'&&!(event.type==='kill'&&event.tier==='guardian'))return s;
        return {...s,pages:(s.pages||0)|(1<<(floor-16))};
    }
    const ready=(s,i)=>i>=5?i===count(s)&&s.works.length===5&&pages(s,i)===2:
        found(s,i)&&side(s,i)===-1;
    function pending(s){
        for(let i=0;i<5;i++)if(ready(s,i))return i;
        if(s.works.length===5&&ready(s,count(s)))return count(s);
        return -1;
    }
    function discover(s,index,event){
        if(!indexOk(index)||found(s,index))return s;
        if(event.type!=='treasure'&&!(event.type==='kill'&&event.tier==='guardian'))return s;
        return {...s,found:s.found|(1<<index)};
    }
    function build(s,index,pick){
        if(!ready(s,index)||(pick!==0&&pick!==1))return s;
        if(index>=5)return {...s,council:(s.council||'')+pick,credit:s.credit+1};
        return {...s,works:[...s.works,index*2+pick],credit:s.credit+1};
    }
    // A temporary shortcut can only be used by the isolated playtest launcher.
    function preview(count,plan=''){
        let s={found:(1<<count)-1,works:[],credit:0,pack:''};
        if(/^[01]{1,5}$/.test(plan))for(let i=0;i<plan.length;i++)s=build(s,i,Number(plan[i]));
        return s;
    }
    // A private decision, separate from council votes and free expedition
    // supplies. Record when the key changed hands so reopening an old save
    // never rewrites a month the player has already seen.
    function furnish(record,key,town){
        if(record?.room||record?.works?.length!==5||typeof record.council!=='string'||
            !/^[01]{1,3}$/.test(record.council))return record;
        const upgrade=record.council[0]==='0'?'oven':'kiln';
        if(key!==upgrade&&key!=='family')return record;
        town=town||settle(record);
        if(town.privateGold<E.roomCost||key==='family'&&town.timber<E.roomBoards)return record;
        return {...record,room:key,roomAt:record.council.length};
    }
    function settle(record,waitMonth=false,seed=1){
        const state=E.create(seed);
        let gross=0,shortDays=0,earned=0;
        // The economy is reconstructed in the same order the council met.
        // Founder money pays for industry. Town gold pays for public works.
        const total=count(record);
        // Compare plans on the same date, including a month with no new work.
        let months=total+Number(waitMonth===true);
        for(let i=0;i<months;i++){
            if(i<total&&i<5){
                const code=record.works[i];
                Heritage.apply(state,code>>1,code%2);
            }else if(i<total){
                const key=policies[i-5][record.council[i-5]];
                if(!E.act(state,key))throw Error('Cannot commission '+key+' · '+E.canAct(state,key));
            }
            gross=shortDays=earned=0;
            for(let i=0;i<30;i++){
                E.step(state);
                gross+=state.gdp;
                earned+=state.profit;
                if(state.shortage>.001)shortDays++;
            }
            if(record.room&&i===4+record.roomAt){
                // At the Square there are no more votes. A late installation
                // includes its own month of trading, without another credit.
                const installed=E.furnish(state,record.room);
                if(installed&&i===7)months++;
            }
        }
        const snapshot=E.snapshot(state);
        return {...snapshot,gdp:gross/30,shortDays,role:state.role,room:state.room,
            timber:state.goods[2].stock,earned,
            cloth:state.goods[4].price,events:state.events.slice(0,4)};
    }
    function price(record,town,item){
        if(record.credit)return 0;
        // A vessel and rations use local food, a guide cord uses local cloth.
        return item==='flask'?Math.round(5+5*town.price):Math.round(4+4*town.cloth);
    }
    function pack(hero,item){
        const s=hero.heritage;
        if(!Object.hasOwn(items,item)||!s.works.length||s.pack)return false;
        const cost=price(s,settle(s),item);
        if(hero.coins<cost)return false;
        hero.coins-=cost;
        hero.heritage={...s,credit:Math.max(s.credit-1,0),pack:item};
        return true;
    }
    function use(hero,atStart){
        const s=hero.heritage;
        if(!s?.pack||hero.health<=0||!hero.depth||hero.maze?.warehouse)return '';
        let text;
        if(s.pack==='flask'){
            const heal=Math.min(25,hero.maxHealth-hero.health);
            if(heal<=0)return 'Health full · Flask kept';
            hero.health+=heal;text='Spring flask · +'+heal+' health';
        }else{
            if(atStart)return 'Already at the stairs · Thread kept';
            text='Back at the stairs · F to go home';
        }
        hero.heritage={...s,pack:''};
        return text;
    }
    return {items,found,choices,ready,pending,discover,build,preview,settle,price,pack,use,
        count,sites,districtFor,surveyed,pages,survey,furnish};
});
