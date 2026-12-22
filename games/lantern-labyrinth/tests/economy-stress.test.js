const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../economy');
const S=require('../economy-study');

test('four whole dry weeks change harvest conditions without advancing the random stream',()=>{
    for(let seed=0;seed<100;seed++){
        const dry=E.create(seed),usual=E.create(seed);
        for(let day=1;day<=126;day++){
            const price=dry.goods[1].price;
            S.advance(dry,true);
            S.advance(usual);
            assert.equal(dry.rng,usual.rng);
            assert.equal(dry.weather,day>=71&&day<=98?.43:usual.weather);
            const x=S.observe(dry);
            assert.equal(x.morningPrice,price);
            assert.equal(x.realWage,dry.wage/price);
            assert.equal(x.hardship,100*dry.hungryHomes/dry.householdsToday);
            assert.ok(x.stockedShort<=x.hardship&&x.hardship<=100);
        }
    }
});

test('weather forks reproduce ordinary trials and independently counted household-days',()=>{
    const {plan,reference}=S.example('dry');
    const progress=[];
    const result=S.stress(plan,reference,180,n=>progress.push(n));
    assert.deepEqual(progress,[10,20,30,40,50,60,70,80,90,100]);
    assert.deepEqual(result.usual,S.compare(plan,reference,180));
    assert.deepEqual(result.windows[0].dry,result.windows[0].usual);
    assert.equal(result.windows.length,3);
    for(const w of result.windows){
        for(const climate of ['dry','usual']){
            assert.equal(w[climate].pairs.length,100);
            for(const {a,b} of w[climate].pairs){
                assert.ok([...Object.values(a),...Object.values(b)].every(Number.isFinite));
            }
        }
    }
    const stress=result.windows[1].dry;
    for(const {seed,a} of stress.pairs){
        const s=E.create(seed);
        assert.ok(E.act(s,'bakery'));
        let homes=0,hungry=0,affordability=0,missed=0,pay=0,loaves=0;
        for(let t=0;t<98;t++){
            if(t===42&&!E.act(s,'reserve'))missed++;
            const price=s.goods[1].price,count=s.households.length;
            E.step(s,t>=70?.43:undefined);
            if(t>=70){
                homes+=count;
                hungry+=s.hungryHomes;
                if(s.goods[1].stock>.001)affordability+=s.hungryHomes;
                pay+=s.wage;
                loaves+=s.wage/price;
            }
        }
        assert.equal(a.skipped,missed);
        assert.equal(a.hardship,100*hungry/homes);
        assert.equal(a.stockedShort,100*affordability/homes);
        assert.equal(a.wage,pay/28);
        assert.equal(a.realWage,loaves/28);
    }
    const road=S.example('dry-road');
    const alternative=S.stress(road.plan,road.reference);
    const baseline=w=>w.dry.pairs.map(p=>p.b);
    // The two links hold the reference and all shocks fixed.
    assert.deepEqual(baseline(alternative.windows[1]),baseline(result.windows[1]));
    assert.throws(()=>S.stress(plan,reference,98),RangeError);
});

test('offline batches preserve worker results, owner books and edits made after rewinding',()=>{
    const {plan,reference}=S.example('owner');
    const entries=[...plan,{day:90,key:'tax',value:.21},{day:42,key:'tax',value:.18}];
    const batch=S.batches({plan:entries,reference,days:180,stress:false});
    let step=batch.next();
    for(let n=5;n<=100;n+=5){
        assert.equal(step.value,n);
        step=batch.next();
    }
    assert.equal(step.done,true);
    assert.deepEqual(entries.map(x=>x.day),[0,70,90,42]);
    assert.deepEqual(step.value,S.compare(entries.slice().sort((a,b)=>a.day-b.day),reference,180));
    for(const {seed,a} of step.value.pairs){
        const s=E.create(seed);
        let income=0;
        for(let t=0;t<180;t++){
            for(const action of entries)if(action.day===t)S.apply(s,action);
            E.step(s);
            if(t>=150)income+=s.profit;
        }
        assert.equal(a.privateGold,s.privateGold);
        assert.equal(a.earnings,s.earnings);
        assert.equal(a.profit,income/30);
    }
});
