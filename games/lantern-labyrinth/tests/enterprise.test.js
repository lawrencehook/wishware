const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../economy');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b);

test('a founder spends their own stake and cannot borrow from the council',()=>{
    const s=E.create(12);
    assert.equal(E.act(s,'kiln'),false);
    assert.equal(E.act(s,'mill'),true);
    assert.equal(s.privateGold,0);
    assert.equal(s.treasury,60);
    s.treasury=5000;
    assert.match(E.canAct(s,'bakery'),/private/);
    assert.equal(E.act(s,'kiln'),false);
    E.step(s);
    assert.equal(s.profit,0,'purchasing at dawn cannot appropriate yesterday’s dividend');
    assert.equal(s.earnings,0);
    s.role='Leader';s.treasury=0;s.privateGold=500;
    assert.match(E.canAct(s,'well'),/public/);
    assert.equal(E.act(s,'reserve'),true);
    E.step(s);
    assert.equal(s.done.reserve,false);
    assert.ok(s.privateGold>=500);
});
test('100 villages balance private earnings, wages, public funds and stock through reinvestment',()=>{
    for(let seed=0;seed<100;seed++){
        const a=E.create(seed);
        assert.ok(E.act(a,'mill'));
        for(let day=0;day<180;day++){
            if(day===70){
                const gold=a.privateGold, publicGold=a.treasury;
                assert.ok(E.act(a,'kiln'));
                assert.equal(E.act(a,'kiln'),false);
                close(a.privateGold,gold-18);close(a.treasury,publicGold);
            }
            const before=a.goods.map(g=>g.stock),wages=a.capital,publicGold=a.treasury;
            E.step(a);
            const stats=E.snapshot(a);
            close(stats.wage*stats.employed,a.wages);
            close(a.wages+a.profit+a.dividends,wages);
            close(a.privateGold,45+a.earnings-a.investment);
            close(a.treasury,publicGold+a.income);
            assert.ok(a.stake>=0&&a.stake<=1&&a.profit>=0);
            assert.ok(stats.hungryHomes<=stats.householdsToday);
            assert.ok(a.privateGold>=0&&a.treasury>=0);
            for(const [i,g] of a.goods.entries()){
                close(before[i]+g.produced+g.imports-g.exports-g.used,g.stock);
                assert.ok(g.stock>=0);
            }
            if(!a.done.kiln||a.day%2)assert.equal(a.kilnFee,0);
        }
        assert.equal(a.investment,63);
    }
});
test('the brick oven improves only the private bakery and still needs the grain',()=>{
    const a=E.create(18);
    E.act(a,'bakery');
    for(let i=0;i<15;i++)E.step(a);
    a.goods[0].stock=200;a.goods[1].stock=0;
    a.goods[1].price=100;
    const b=structuredClone(a);
    assert.ok(E.act(b,'oven'));
    E.step(a);E.step(b);
    assert.ok(b.goods[1].produced>b.goods[1].workers*6.9);
    close(b.goods[1].produced,b.goods[1].workers*6.9*(1+.35/a.goods[1].shops));
    close(b.goods[1].produced,b.goods[0].used);
    assert.equal(b.owners,a.owners);
    close(b.privateGold,a.privateGold-18);
    close(b.earnings,a.earnings);
    assert.ok(b.stake>0);
});
test('daily nutrition counts families before settlement and after targeted relief',()=>{
    const H=require('../heritage-economy');
    const s=E.create(0);
    H.apply(s,1,0);
    s.capital=0;
    for(const h of s.households)h.cash=0;
    const a=structuredClone(s);
    E.step(a);assert.equal(a.hungryHomes,4);
    s.goods[1].price=.3;
    E.step(s);
    assert.equal(s.householdsToday,4);
    assert.equal(s.hungryHomes,0);
    close(s.shortage,0);
});
