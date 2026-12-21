const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../economy');
const H=require('../heritage-economy');
const empty=()=>[-1,-1,-1,-1,-1];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b);

test('discovery assignments reject malformed plans, repeats and attempts to use both sides',()=>{
    for(const plan of [null,{},'01210',[],[0,0,0,0],Array(5),[0,0,0,0,.5],[0,'0',0,0,0]])
        assert.throws(()=>H.simulate(plan,1));
    for(const days of [null,-1,1.5,3651,Infinity])assert.throws(()=>H.simulate(empty(),days));
    for(const seed of [-1,1.5,2**32,NaN])assert.throws(()=>H.simulate(empty(),10,seed));
    for(const malformed of [null,{},E.snapshot(E.create()),{...E.create(),goods:Array(5)},
        {...E.create(),heritage:{choices:[]}}]){
        const before=structuredClone(malformed);
        assert.equal(H.apply(malformed,2,1),false);
        assert.deepEqual(malformed,before);
    }
    for(const [index,side] of [[0,-1],[1,2],[.5,0],[5,1],[0,'1'],[false,true]]){
        const s=E.create();
        assert.equal(H.incentive(index,side),'');
        assert.equal(H.apply(s,index,side),false);
        assert.deepEqual(s,E.create());
    }
    const s=E.create();
    for(const i of [4,3,2,1,0]){
        assert.equal(H.apply(s,i,1),true);
        const before=structuredClone(s);
        assert.equal(H.apply(s,i,0),false);
        assert.equal(H.apply(s,i,1),false);
        assert.deepEqual(s,before);
        for(const side of [0,1])assert.ok(H.incentive(i,side).length>0&&H.incentive(i,side).length<=75);
    }
    assert.equal(s.role,'Leader');
    assert.equal(s.treasury,60);
    assert.equal(s.goods[5].key,'pears');
});

test('a discovery can be applied to a running lab without re-granting its starting facilities',()=>{
    const s=E.create(72);
    assert.ok(E.act(s,'loom'));
    assert.ok(E.act(s,'irrigation'));
    const x=E.snapshot(s);
    assert.ok(H.apply(s,2,0));
    assert.equal(E.snapshot(s).businesses,x.businesses);
    assert.equal(s.capacity,x.capacity);
    assert.equal(s.role,'Entrepreneur');
    assert.ok(H.apply(s,4,1));
    assert.equal(s.role,'Leader');
    assert.equal(s.housing,x.housing+6);
    assert.equal(s.capacity,x.capacity+24);
    for(let d=0;d<40;d++)E.step(s);
    assert.ok(H.apply(s,1,1));
    for(let day=1;day<=14;day++){
        E.step(s);
        assert.equal(s.goods[5].stock+s.goods[5].workers+s.goods[5].exports,0);
    }
    E.step(s);
    assert.ok(s.goods[5].produced>0);
    assert.ok(s.goods[5].exports>0);
});

test('both looms lead to entrepreneurship and the final discovery earns a council seat',()=>{
    for(const side of [0,1]){
        const s=E.create();
        for(const [i,role] of ['Adventurer','Adventurer','Entrepreneur','Entrepreneur','Leader'].entries()){
            H.apply(s,i,side);
            for(let d=0;d<30;d++)E.step(s);
            assert.equal(s.role,role);
            if(i===2){
                assert.match(E.canAct(s,'road'),/council/);
                const copy=structuredClone(s);
                assert.ok(E.act(copy,'bakery'));
                assert.equal(copy.role,'Leader');
            }
        }
        assert.equal(E.canAct(s,'road'),'');
    }
});

test('unassigned discoveries preserve every ordinary economic choice and random draw',()=>{
    const s=E.create(0);
    for(let i=0;i<180;i++)E.step(s);
    assert.deepEqual(H.simulate(empty(),180,0),s);
    const r=H.simulate([1,1,0,0,0],180,0);
    assert.equal(s.rng,r.rng);
    assert.equal(s.weather,r.weather);
    const copy=JSON.parse(JSON.stringify(r));
    E.step(copy);E.step(r);
    assert.deepEqual(r,copy);
});

test('terraces buy only existing loaves for hungry families and cannot overdraw the treasury',()=>{
    const trial=budget=>{
        const s=H.simulate([-1,0,-1,-1,-1],0);
        s.households.forEach(h=>h.cash=0);
        s.treasury=budget;s.capital=0;
        E.setTax(s,0);
        return E.step(s);
    };
    const broke=trial(0);
    for(const budget of [0,1,5,20]){
        const s=trial(budget),paid=Math.min(5,budget);
        close(s.heritage.relief,paid);
        close(s.treasury,budget-paid);
        close(s.gdp,broke.gdp);
        close(s.goods[1].used,paid/s.goods[1].base);
        close(s.shortage+s.goods[1].used,broke.shortage);
        close(s.goods[1].stock+s.goods[1].used,broke.goods[1].stock);
        if(budget)assert.ok(s.happiness>broke.happiness);
    }
    const full=H.simulate([-1,0,-1,-1,-1],1);
    close(full.shortage,0);close(full.heritage.relief,0);
});

test('all choice combinations preserve goods, real value added, jobs and the daily budget',()=>{
    for(let code=0;code<32;code++){
        const choices=code.toString(2).padStart(5,'0').split('').map(Number);
        const s=H.simulate(choices,0,code);
        E.setTax(s,choices[0] ? .22 : 0);
        for(let day=1;day<=180;day++){
            const before=s.goods.map(g=>g.stock),treasury=s.treasury,built=s.construction;
            E.step(s);
            let added=s.heritage.readers*2+(s.construction-built)*(14-5*s.goods[2].base);
            for(const [i,g] of s.goods.entries()){
                close(before[i]+g.produced+g.imports-g.used-g.exports,g.stock);
                assert.ok(g.stock>=0&&g.price>0&&g.workers<=g.shops*3);
                added+=g.produced*g.base;
            }
            added-=s.goods[0].used*s.goods[0].base+s.goods[3].used*s.goods[3].base;
            close(s.gdp,added);
            close(s.treasury,treasury+s.income);
            assert.ok(s.treasury>=0&&s.capital>=0);
            const x=E.snapshot(s);
            assert.equal(x.employed,s.households.reduce((sum,h)=>sum+h.employed,0));
            assert.ok(x.employed<=x.workers);
            assert.ok(Object.values(x).every(Number.isFinite));
        }
        if(!choices[4]&&!s.tax&&choices[2]&&!choices[3])assert.equal(s.heritage.pages,20);
    }
});
