const test=require('node:test');
const assert=require('node:assert/strict');
const {create,act,step,snapshot,canAct,actions,setTax}=require('../economy.js');

test('Bellwick forks replay deterministically and accept valid funded actions only',()=>{
    const s=create(7);
    assert.equal(s.role,'Adventurer');
    assert.equal(act(s,'road'),false);
    assert.equal(act(s,'bakery'),true);
    assert.equal(s.role,'Entrepreneur');
    assert.equal(act(s,'mill'),false);
    assert.equal(act(s,'bakery'),false);
    assert.equal(act(s,'unknown'),false);
    assert.equal(s.treasury,60);
    assert.equal(s.privateGold,15);
    assert.equal(act(s,'loom'),true);
    const copy=JSON.parse(JSON.stringify(s));
    for(let i=0;i<50;i++){step(s);step(copy);}
    assert.deepEqual(s,copy);
    assert.equal(s.role,'Leader');
    assert.equal(canAct(s,'well'),'');
    assert.ok(act(s,'well'));
    assert.ok(act(s,'fairs'));
    assert.ok(act(s,'reserve'));
    assert.ok(act(s,'fairs'));
    assert.equal(s.done.fairs,false);
    assert.equal(setTax(s,Number.NaN),false);
    assert.equal(setTax(s,.31),false);
    assert.ok(setTax(s,.25));
    const before=s.treasury;
    step(s);
    assert.ok(Math.abs(s.treasury-before-s.gdp*.25+1)<1e-8);
    assert.ok(Math.abs(s.treasury-before-s.income)<1e-8);
});

test('daily stocks reconcile production chains, trade, purchases and private construction',()=>{
    const s=create(31);
    act(s,'loom');
    for(let i=0;i<365;i++){
        const prior=s.goods.map(g=>g.stock);
        step(s);
        for(const [j,g] of s.goods.entries()){
            assert.ok(Math.abs(prior[j]+g.produced+g.imports-g.used-g.exports-g.stock)<1e-8);
            assert.ok(g.workers<=g.shops*3);
            assert.ok(g.stock>=0&&g.price>0);
        }
        const [grain,bread,,flax,cloth]=s.goods;
        assert.equal(grain.used,bread.produced);
        assert.equal(flax.used,cloth.produced);
        const now=snapshot(s);
        assert.equal(s.households.reduce((sum,h)=>sum+h.employed,0),now.employed);
        assert.ok(now.population<=now.housing&&now.employed<=now.workers);
        assert.ok(Object.values(now).every(Number.isFinite));
    }
    assert.ok(s.construction>0);
    assert.ok(snapshot(s).businesses>5);
});

test('100 paired worlds preserve weather and opportunities across divergent population paths',()=>{
    let baseline=0,developed=0;
    for(let seed=0;seed<100;seed++){
        const a=create(seed),b=create(seed);
        for(let day=0;day<180;day++){
            for(const {key} of actions)if(!b.done[key])act(b,key);
            step(a);step(b);
            assert.equal(a.weather,b.weather);
            assert.equal(a.rng,b.rng);
            assert.ok(b.treasury>=0);
            baseline+=a.gdp;developed+=b.gdp;
        }
        assert.equal(b.role,'Leader');
        assert.ok(b.population>a.population);
    }
    assert.ok(developed>baseline*1.5);
});
