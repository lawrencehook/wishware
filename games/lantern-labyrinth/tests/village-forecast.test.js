'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const L=require('../village-ledger'),D=require('../district-book');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

// Exercise the actual paused panel with the real ledger and no 3D scene.
function notebook(t,foodDays){
    const {window:w}=new JSDOM(read('index.html'),{runScripts:'outside-only'});
    const hero={coins:37,highestDepth:30},errors=[];
    let replays=0;
    t.after(()=>{w.close();assert.deepEqual(errors,[])});
    w.addEventListener('error',e=>errors.push(e.message));
    w.VillageLedger={...L,settle(...args){
        replays++;
        const town=L.settle(...args);
        return foodDays===undefined?town:{...town,foodDays};
    }};
    w.LateFerry=require('../late-ferry');
    w.DistrictBook=D;
    w.KingdomStory=require('../kingdom-story');
    w.HeritageEconomy=require('../heritage-economy');
    w.eval(read('village-panel.js'));
    const show=w.VillagePanel.create({
        temporary:true,saved:()=>false,
        build(i,side){hero.heritage=L.build(hero.heritage,i,side);return true},
        pack:id=>L.pack(hero,id)
    });
    const $=selector=>w.document.querySelector(selector);
    return {hero,$,replays:()=>replays,open(record,i,depth=0){hero.heritage=record;show(hero,depth,i)}};
}
const number=text=>Number(text.trim().replaceAll(',','').replace('−','-'));
const round=n=>Number(n.toFixed(1));

test('the Square tells who can come to the ferry before casting either vote',t=>{
    const {$,open,replays}=notebook(t);
    const record=D.preview(3,'01011','01');
    open(record,7);
    const count=replays();
    const [reserve,fair]=$('.councilPlans').children;
    assert.match(reserve.querySelector('.ferryForecast').textContent,/Ferry · You \+ 3 bakers.*full bread day/);
    assert.match(fair.querySelector('.ferryForecast').textContent,/You \+ 1 baker.*Tea sellers light Kit’s path/);
    reserve.click();
    fair.click();
    assert.equal(replays(),count,'the vote uses the two projections already on the page');
    const proposed=L.build(record,7,1),outcome=witness(proposed);
    assert.equal(outcome.hands,2);
    assert.equal(outcome.assigned(3),true);
    assert.equal(witness(L.build(record,7,0)).hands,4);
    function witness(s){return require('../late-ferry').landing(s,L.settle(s))}
});

test('1.96 bread days reads as less than two days on both the vote and the ledger',t=>{
    const {$,open}=notebook(t,1.96);
    open(D.preview(3,'01011','01'),7);
    const stock=[...$('.councilTable tbody').rows].find(r=>r.cells[0].textContent==='Bread days');
    assert.equal(stock.cells[2].textContent,'<2');
    const reserve=$('.councilPlans button');
    assert.match(reserve.querySelector('.ferryForecast').textContent,/Ferry · You \+ 1 baker[^s]/);
    reserve.click();
    $('#commission').click();
    assert.match($('.householdScore summary').textContent,/<2 bread days/);
});

test('all eight projects show the two real futures beside waiting on the same date',t=>{
    const {hero,$,open,replays}=notebook(t);
    for(let i=0;i<8;i++){
        const record=i<5?L.preview(i+1,'01011'.slice(0,i)):D.preview(i-4,'01011','010'.slice(0,i-5));
        const wait=L.settle(record,true),plans=[0,1].map(side=>L.settle(L.build(record,i,side)));
        open(record,i);
        const before=structuredClone(hero),count=replays();
        assert.equal($('#commission'),null);
        assert.ok($('.councilTable caption').textContent.includes('Days '+(wait.day-29)+'–'+wait.day));
        assert.match($('.funding').textContent,i<5?/find pays/:i===5?/45 private gold/:/treasury/);
        assert.match($('.funding').textContent,/keep your travel coins/);
        const rows=new Map([...$('.councilTable tbody').rows].map(row=>[row.cells[0].textContent,row.cells]));
        function check(label,metric){
            const cells=rows.get(label);
            const base=round(metric(wait));
            assert.equal(number(cells[1].textContent),base);
            plans.forEach((plan,side)=>{
                const cell=cells[2+side],value=round(metric(plan));
                assert.equal(plan.day,wait.day);
                assert.equal(number(cell.firstChild.data),value);
                assert.equal(number(cell.querySelector('span')?.textContent||'0'),round(value-base));
            });
        }
        check('GDP / day',x=>x.gdp);
        check('Residents',x=>x.population);
        check('At work',x=>x.employed);
        check('Days short of bread',x=>x.shortDays);
        if(i===5||i===7){
            check('Bread days',x=>x.food/(x.population*.65));
            assert.match($('.closingStock').textContent,/0\.65 loaves.*afford/);
        }else assert.equal($('.closingStock'),null);
        if(i>=6)check('Happiness · pts',x=>x.happiness);
        else assert.equal(rows.has('Happiness · pts'),false);
        if(i===5)check('Private gold',x=>x.privateGold);
        if(i>5)check('Town gold',x=>x.treasury);
        for(const [key,label] of [['flask','Flask · coins'],['thread','Thread · coins']]){
            const price=x=>L.price({credit:0},x,key);
            if(plans.some(plan=>price(plan)!==price(wait)))check(label,price);
            else assert.ok(!rows.has(label));
        }
        const buttons=$('#findContent .findOptions').children;
        const speakers=[['Kit','Tansy'],['Tansy','Bram'],['Kit','Bram'],['Kit','Tansy'],
            ['Rowan','Kit'],['Tansy','Bram'],['Kit','Tansy'],['Rowan','Tansy']];
        for(const [side,button] of [...buttons].entries()){
            const voice=button.querySelector('.planVoice');
            assert.equal(voice.querySelector('strong').textContent,speakers[i][side]);
            assert.match(voice.textContent,/“[^”]{1,36}”$/);
            assert.match(button.querySelector('.planEffect').textContent,/\d|[Dd]ouble/);
        }
        buttons[0].click();
        const stale=$('#commission');
        buttons[1].click();
        stale.click();
        assert.equal(buttons[1].getAttribute('aria-pressed'),'true');
        assert.equal(replays(),count);
        assert.deepEqual(hero,before);
        $('#commission').click();
        assert.deepEqual(hero.heritage,L.build(record,i,1));
        assert.equal(replays(),count);
        const closing=$('#villageDesk .householdScore');
        if(i>=5){
            const end=plans[1];
            assert.equal(closing.querySelector('summary').textContent,'Day '+end.day+' · '+
                round(end.foodDays)+' bread days · '+round(end.happiness)+' happiness pts');
            assert.match(closing.textContent,/household scores/);
        }else assert.equal(closing,null);
    }
});

test('a public bridge already gives the best trade rates when the road comes up for a vote',t=>{
    const {$,open}=notebook(t);
    for(const bridge of [0,1]){
        open(D.preview(2,'010'+bridge+'1','0'),6);
        $('.councilPlans button').click();
        const detail=$('#reviewPlan details p').textContent;
        assert.match(detail,/95 town gold.*double freight/i);
        assert.match(detail,bridge?/improve trade prices/:/public bridge already/);
    }
});

test('Kit’s comparison follows her housing, and keyboard focus cannot change a choice',t=>{
    const {hero,$,open,replays}=notebook(t);
    hero.highestDepth=1;
    const pending=L.preview(1);
    open(pending,0);
    const options=$('.councilPlans'),[cistern,mill]=options.children;
    assert.match(cistern.textContent,/unpack my quilt.*9 more/);
    assert.match(mill.textContent,/two miners.*25%.*15%/);
    const before=structuredClone(hero),count=replays();
    const doc=options.ownerDocument;
    const arrow=key=>doc.activeElement.dispatchEvent(new doc.defaultView.KeyboardEvent('keydown',{key,bubbles:true}));
    cistern.focus();
    arrow('ArrowRight');
    assert.equal(doc.activeElement,mill);
    assert.equal($('#commission'),null);
    mill.click();
    arrow('ArrowLeft');
    assert.equal(doc.activeElement,cistern);
    assert.equal(mill.getAttribute('aria-pressed'),'true');
    assert.equal(cistern.getAttribute('aria-pressed'),'false');
    assert.equal(replays(),count);
    assert.deepEqual(hero,before);
    hero.highestDepth=5;
    open(L.build(L.preview(5),4,1),0);
    assert.match($('.planVoice').textContent,/next family/);
    $('.councilPlans button').click();
    $('#commission').click();
    assert.match($('.homeMemory').textContent,/new family’s bedding/);
    open(L.build(L.preview(5,'0'),4,1),0);
    assert.match($('.homeMemory').textContent,/her bedding/);
    hero.highestDepth=15;
    open(pending,0);
    assert.match($('.planVoice').textContent,/next family/);
    $('.councilPlans button').click();
    $('#commission').click();
    assert.match($('.homeMemory').textContent,/rolled quilt/);
    open(pending,0,1);
    assert.equal($('.planVoice'),null,'decisions belong in town');
    open(L.build(pending,0,1),0);
    assert.equal($('.planVoice'),null,'a built work has a memory instead of two appeals');
});

test('an out-of-order discovery uses the actual month, and the extra provision survives packing',t=>{
    const {hero,$,open,replays}=notebook(t);
    const record=L.build(L.preview(5),3,0);
    open(record,4,5);
    assert.equal($('.councilTable'),null);
    open(record,4);
    assert.match($('.councilTable caption').textContent,/Days 31–60/);
    const plans=$('#findContent .findOptions');
    plans.firstElementChild.click();
    const count=replays();
    $('#villageDesk .findOptions button').click();
    plans.lastElementChild.click();
    assert.equal(replays(),count);
    $('#commission').click();
    assert.equal(hero.coins,37);
    assert.equal(hero.heritage.pack,'flask');
    assert.equal(hero.heritage.credit,1);
    assert.deepEqual(hero.heritage.works,[6,9]);
    assert.equal($('.councilTable'),null);
});
