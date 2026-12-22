const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {JSDOM}=require('jsdom');
const E=require('../economy');
const H=require('../heritage-economy');
const {report}=require('../heritage-report');
const Ledger=require('../village-ledger');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b);

test('five independent 100-seed switches change exactly one discovery and reconcile both sides',()=>{
    const progress=[];
    const {rows,baseline}=report('00000',180,n=>progress.push(n));
    assert.deepEqual(progress,[10,20,30,40,50,60,70,80,90,100]);
    assert.equal(baseline.length,100);
    assert.deepEqual(rows.map(row=>row.plan),['10000','01000','00100','00010','00001']);
    for(const {plan,values,stats} of rows){
        assert.equal(values.length,100);
        for(const seed of [0,36,99]){
            const s=H.simulate(plan.split('').map(Number),180,seed);
            close(s.population,values[seed].population);
            close(s.treasury,values[seed].treasury);
        }
        for(const [key,m] of Object.entries(stats)){
            const delta=values.map((row,seed)=>row[key]-baseline[seed][key]).sort((a,b)=>a-b);
            close(delta.reduce((sum,n)=>sum+n,0)/100,m.delta);
            close(m.alternative-m.baseline,m.delta);
            close(delta[9],m.low);close(delta[89],m.high);
            assert.equal(m.higher,delta.filter(x=>x>1e-7).length);
            assert.equal(m.lower,delta.filter(x=>x< -1e-7).length);
        }
    }
    // A choice should move at least two distinct signals in opposing directions.
    const [mill,orchard,guild,toll,ward]=rows.map(row=>row.stats);
    assert.ok(mill.trade.delta>0&&mill.happy.delta<0);
    assert.ok(orchard.trade.delta>0&&orchard.bread.delta>0);
    assert.ok(guild.treasury.delta<0&&guild.cloth.delta<0);
    assert.ok(toll.treasury.delta>0&&toll.trade.delta<0);
    assert.ok(ward.population.delta>0&&ward.productivity.delta<0);
});

test('worker validates parameters, reports all 500 pairs and sends no game state',()=>{
    for(const code of ['12345','1','x0001',1,null])assert.throws(()=>report(code));
    for(const days of [0,1,180.5,730,'365'])assert.throws(()=>report('11111',days));
    const events=[];
    const context=vm.createContext({
        importScripts(...files){for(const file of files)vm.runInContext(read(file),context,{filename:file})},
        postMessage(payload){events.push(structuredClone(payload))}
    });
    vm.runInContext(read('heritage-report.js'),context);
    context.onmessage({data:{plan:'01011',days:30}});
    const {result}=events.at(-1);
    assert.equal(result.rows.length,5);
    assert.equal(result.rows.flatMap(row=>row.values).length,500);
    assert.equal(result.months.length,0);
    const sample=E.create(43),choices=[0,1,0,1,1];
    choices.forEach((side,i)=>H.apply(sample,i,side));
    let total=0;
    for(let i=0;i<30;i++){E.step(sample);total+=sample.gdp}
    close(result.baseline[43].gdp,total/30);
    assert.ok(!('households' in result.baseline[43]));
});

test('campaign horizon reproduces the day-150 preview ledger for the selected plan and all five alternatives',()=>{
    const r=report('01011',150);
    // Watering barley instead of pears trades export income for food security.
    const barley=r.rows[1].stats;
    assert.ok(barley.shortage.delta<0&&barley.trade.delta<0);
    for(const [plan,seed1] of [[r.plan,r.baseline[1]],...r.rows.map(row=>[row.plan,row.values[1]])]){
        const town=Ledger.settle(Ledger.preview(5,plan));
        close(seed1.treasury,town.treasury);
        close(seed1.population,town.population);
        close(seed1.gdp,town.gdp);
        close(seed1.flask,Ledger.price({credit:0},town,'flask'));
        close(seed1.thread,Ledger.price({credit:0},town,'thread'));
    }
});

test('a switch changes only subsequent months and each monthly series reconciles to the switch table',()=>{
    const r=report('00000',150);
    assert.equal(r.months.length,5);
    for(const row of r.rows){
        assert.equal(row.months.length,5);
        assert.deepEqual(row.months.slice(0,row.index),r.months.slice(0,row.index));
        for(const [key,pair] of Object.entries(row.stats)){
            close(r.months[4][key],pair.baseline);
            close(row.months[4][key],pair.alternative);
            close(row.months[4][key]-r.months[4][key],pair.delta);
        }
        for(const series of [r.months,row.months]){
            let total=0;
            for(const m of series){
                assert.ok(m.shortageThisMonth>=0&&m.shortageThisMonth<=30);
                total+=m.shortageThisMonth;
                close(m.shortage,total);
            }
        }
    }
    // Verify independently against daily household demand in the orchard arm.
    const orchard=r.rows[1];
    const counts=[0,0,0,0,0];
    for(let seed=0;seed<100;seed++){
        const s=E.create(seed);
        for(let m=0;m<5;m++){
            H.apply(s,m,+orchard.plan[m]);
            for(let d=0;d<30;d++){
                E.step(s);
                const bread=s.goods[1];
                if(bread.demand-bread.used>.001)counts[m]++;
            }
        }
    }
    counts.forEach((n,i)=>close(orchard.months[i].shortageThisMonth,n/100));
    assert.ok(orchard.months[1].shortageThisMonth>r.months[1].shortageThisMonth);
    assert.equal(orchard.months[4].shortageThisMonth,r.months[4].shortageThisMonth);
    assert.ok(orchard.months[4].shortage>r.months[4].shortage);
});

test('out-of-order homecomings follow the built loom and council project, even with all discoveries found',()=>{
    for(const order of [[3,1,0,2,4],[4,3,2,0,1],[2,0,4,3,1]]){
        for(const side of [0,1]){
            let record=Ledger.preview(5);
            const built=new Set();
            assert.equal(Ledger.settle(record).role,'Adventurer');
            for(const index of order){
                record=Ledger.build(record,index,side);
                built.add(index);
                const expected=built.has(4)?'Leader':built.has(2)?'Entrepreneur':'Adventurer';
                assert.equal(Ledger.settle(record).role,expected);
            }
        }
    }
});

test('lab accepts a story plan, cancels old reports, compares alternate seeds and visits a temporary village',t=>{
    const {window:w}=new JSDOM(read('heritage-trials.html'),{
        runScripts:'outside-only',url:'https://example.test/heritage-trials.html?plan=01011&days=30'
    });
    t.after(()=>w.close());
    const workers=[];
    w.Worker=class{
        constructor(path){assert.equal(path,'heritage-report.js');workers.push(this)}
        postMessage(data){this.request=data}
        terminate(){this.ended=true}
        complete(){this.onmessage({data:{result:report(this.request.plan,this.request.days)}})}
    };
    const $=id=>w.document.getElementById(id);
    for(const script of w.document.scripts)w.eval(read(script.getAttribute('src')));
    assert.equal($('horizon').value,'30');
    assert.equal($('choices').querySelectorAll('button[aria-pressed=true]').length,5);
    assert.match($('visit').href,/homecoming=5&built=01011#playtest$/);
    $('choices').querySelectorAll('button')[1].click();
    assert.ok(workers[0].ended);
    assert.equal(new URL(w.location.href).searchParams.get('plan'),'11011');
    workers[0].complete();
    assert.equal($('comparison').hidden,true);
    workers[1].complete();
    assert.equal($('comparison').hidden,false);
    assert.equal($('campaign').hidden,true);
    assert.equal($('outcomes').children.length,6);
    assert.equal($('distribution').querySelectorAll('rect').length,100);
    $('outcomes').children[3].querySelector('button').click();
    assert.equal($('metric').value,'cloth');
    assert.match($('alternate').href,/homecoming=5&built=11111#playtest$/);
    $('low').click();
    const min=+$('detail').children[8].lastChild.textContent;
    $('high').click();
    assert.ok(+$('detail').children[8].lastChild.textContent>=min);
    assert.equal($('download').disabled,false);
    let csv;
    w.Blob=class{constructor(parts){csv=parts.join('')}};
    w.URL.createObjectURL=()=>'blob:test';
    w.HTMLAnchorElement.prototype.click=()=>{};
    $('download').click();
    const lines=csv.split('\n');
    assert.equal(lines.length,501);
    assert.match(lines.at(-1),/^11011,11010,5,30,99,/);
    assert.equal($('previewseed').hidden,true);
    $('horizon').value='150';
    $('horizon').onchange();
    workers[2].complete();
    assert.equal($('previewseed').hidden,false);
    assert.equal($('campaign').hidden,false);
    assert.equal($('months').children.length,5);
    assert.equal($('months').querySelector('[data-switch]'),$('months').children[2]);
    assert.match($('change').textContent,/Day 61.*workshop.*guild/);
    assert.equal($('monthlyMetric').textContent,'Cloth price');
    $('outcomes').children[2].querySelector('button').click();
    assert.equal($('months').querySelector('[data-switch]'),$('months').children[1]);
    assert.match($('change').textContent,/Day 31.*orchard.*barley/);
    assert.equal($('monthlyMetric').textContent,'Bread price');
    assert.doesNotMatch($('months').children[0].textContent,/→/);
    $('previewseed').click();
    assert.equal($('seed').value,'1');
    assert.equal(w.localStorage.length,0);
});
