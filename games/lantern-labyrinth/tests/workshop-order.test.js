const test=require('node:test');
const assert=require('node:assert/strict');
const {Run}=require('../combat');
const Floor=require('../campaign-floor');
const {plan,commit}=require('../workshop-order');
const {openGame}=require('./harness');

function ranks(h){
    return [h.bowLevel,h.vitalityLevel,h.damage,h.maxHealth,h.health,h.coins,h.relic,h.bowStyle];
}
test('100 budgets, bows and relic combinations match the ordinary shop down to the last coin and HP',()=>{
    const hero=new Run(Floor.create('workshop',1),1);
    const ws=['balanced','quick','heavy','piercing'];
    for(let n=0;n<100;n++){
        Object.assign(hero,{coins:n*499+40,bowLevel:n%22,vitalityLevel:n%9,archeryXP:n*398,
            highestDepth:n%31+1,health:25+n%70,bowStyle:ws[n%4],relic:['','ember','thorn','lens'][Math.floor(n/4)%4]});
        const before=ranks(hero),shop=plan(hero),a=Math.min(n%16,shop.quote(0,0).max.bow);
        const b=Math.min(Math.floor(n/4)%17,shop.quote(a,0).max.vitality);
        const quote=shop.quote(a,b);
        assert.deepEqual(ranks(hero),before);
        assert.equal(shop.quote(a,quote.max.vitality+1),undefined);
        assert.equal(shop.quote(quote.max.bow+1,b),undefined);
        const regular=Object.create(hero);
        for(let i=0;i<a;i++)assert.ok(regular.buy('bow'));
        for(let i=0;i<b;i++)assert.ok(regular.buy('vitality'));
        const expected=ranks(regular);
        assert.equal(commit(hero,quote),!!(a+b));
        assert.deepEqual(ranks(hero),expected);
        assert.equal(commit(hero,quote),false);
        assert.deepEqual(ranks(hero),expected);
    }
});
test('no partial purchase from stale, fractional, negative, oversized, or unfunded orders',()=>{
    const hero=new Run(Floor.create('budget',1),1);
    hero.coins=39;
    assert.equal(plan(hero).canOrder,false);
    hero.coins=40;
    const s=plan(hero),q=s.quote(1,1);
    assert.ok(s.canOrder);
    assert.equal(q.left,0);
    for(const bad of [[.1,1],[-1,0],[2,0],[1,3],[NaN,1],['1',0]])assert.equal(s.quote(...bad),undefined);
    hero.coins++;
    const before=ranks(hero);
    assert.equal(commit(hero,q),false);
    assert.deepEqual(ranks(hero),before);
    hero.coins=1e9;
    assert.deepEqual(plan(hero).quote(0,0).max,{bow:100,vitality:100});
    assert.equal(plan(hero).quote(101,0),undefined);
});
function open(t,query,saved){
    const g=openGame({query,town:true,saved});
    t.after(()=>g.window.close());
    g.api.start();
    const el=id=>g.window.document.getElementById(id);
    const slide=(id,value)=>{
        const slider=el('order-'+id);
        slider.value=value;
        slider.dispatchEvent(new g.window.Event('input'));
    };
    return {g,el,slide,hero:g.api.state.combat,stored:()=>JSON.parse(g.window.localStorage.getItem('dungeon-progress-v1'))};
}
test('the temporary workshop can preview, reset and buy eleven ranks without touching a save',t=>{
    const save={version:1,coins:22};
    const {g,el,slide,hero,stored}=open(t,'?workshop=15#playtest',save);
    assert.equal(g.api.state.phase,'shop');
    assert.equal(el('trainingOrder').open,true);
    assert.equal(g.window.document.activeElement,el('order-bow'));
    assert.deepEqual(ranks(hero).slice(0,6),[12,8,268,290,290,6847]);
    el('orderRanks').querySelector('button:last-child').click();
    assert.equal(el('orderBuy').textContent,'Buy 1 rank');
    el('orderClear').click();
    assert.ok(el('orderBuy').disabled);
    slide('bow',6);slide('vitality',5);
    assert.equal(el('orderBudget').textContent,'6,768 coins · 79 left');
    assert.equal(el('orderBuy').textContent,'Buy 11 ranks');
    assert.equal(el('order-bow').max,'6');
    assert.equal(hero.coins,6847);
    el('orderBuy').click();
    assert.deepEqual(ranks(hero).slice(0,6),[18,13,340,390,390,79]);
    assert.equal(el('trainingOrder').hidden,true);
    assert.equal(el('orderReceipt').textContent,'Damage rank 12 → 18 · Vitality rank 8 → 13 · 6,768 coins');
    assert.equal(el('shopCoins').textContent,'79');
    assert.deepEqual(stored(),save);
    assert.deepEqual(g.errors,[]);
});
test('a normal visit persists the entire order and keeps the single-rank buttons and inn independent',t=>{
    const {g,el,hero,stored,slide}=open(t,'?workshop=15',{version:1,coins:1200});
    assert.equal(g.api.state.phase,'playing');
    assert.equal(hero.coins,1200);
    g.api.openShop('bowyer');
    el('trainingOrder').open=true;
    slide('bow',2);slide('vitality',1);
    assert.equal(stored().coins,1200);
    el('orderBuy').click();
    assert.deepEqual([stored().coins,stored().bowLevel,stored().vitalityLevel],[1128,2,1]);
    assert.equal(el('trainingOrder').open,false);
    assert.equal(el('order-bow').value,'0');
    el('buyBow').click();
    assert.equal(stored().coins,1080);
    el('closeShop').click();
    g.api.openShop('inn');
    assert.equal(el('trainingOrder').hidden,true);
    assert.equal(el('orderReceipt').hidden,true);
    assert.deepEqual(g.errors,[]);
});
