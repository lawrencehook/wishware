const test=require('node:test');
const assert=require('node:assert/strict');
const {create,equipmentPlan}=require('../campaign-pilot');
const {RELICS}=require('../combat');

const hero={highestDepth:5,bowStyle:'quick',relics:RELICS.ember.bit|RELICS.lens.bit|RELICS.thorn.bit};
const ranger={range:7,precision:.8,fan:true};
const brawler={range:2,precision:.5,fan:true};
const clean={damage:40,fire:0,sentinelHits:0,sweeps:5,shots:30,headshots:20,dead:false};

test('equipment follows actual exposure, effective aim and compatible attacks',()=>{
    const ranged=equipmentPlan(hero,ranger,'normal',clean);
    assert.equal(ranged.bow,'quick');
    assert.equal(ranged.fan,false);
    const pressured=equipmentPlan(hero,ranger,'normal',{...clean,sentinelHits:2,headshots:7});
    assert.equal(pressured.bow,'heavy');
    const close=equipmentPlan(hero,brawler,'normal',clean);
    assert.equal(close.fan,true);
    assert.equal(close.relic,'thorn');
    assert.deepEqual(equipmentPlan(hero,brawler,'stairsSweep',clean),close);
    assert.deepEqual(equipmentPlan(hero,brawler,'stairsChime',clean),close);
    assert.equal(equipmentPlan(hero,brawler,'normal',{...clean,fire:27}).relic,'ember');
    assert.equal(equipmentPlan(hero,brawler,'melee',clean).fan,false);
    assert.equal(equipmentPlan(hero,brawler,'melee',clean).relic,'ember');
    assert.equal(equipmentPlan(hero,brawler,'arrows',clean).fan,false);
});

test('retry changes recovery style and late patrols call for reliable interrupts',()=>{
    const retry={...clean,dead:true};
    assert.equal(equipmentPlan(hero,ranger,'normal',retry).bow,'heavy');
    assert.equal(equipmentPlan({...hero,bowStyle:'heavy'},brawler,'normal',retry).bow,'quick');
    const late=equipmentPlan({...hero,highestDepth:10,bowStyle:'heavy'},brawler,'normal',retry);
    assert.equal(late.bow,'heavy');
    assert.equal(late.relic,'ember');
    const noMantle=equipmentPlan({...hero,relics:RELICS.lens.bit},ranger,'normal',clean);
    assert.equal(noMantle.relic,'lens');
    assert.equal(equipmentPlan({...hero,relics:0},ranger,'normal',clean).relic,'none');
});

test('population equipment respects trial locks, village access and the coin ledger',()=>{
    for(const rule of ['normal','locked','arrows','fan','relic','shop','health','weapon']){
        const sim=create({seed:0,build:'population',player:1,goal:3,rule});
        while(!sim.done){
            const {bowSwaps,relicSwaps}=sim.totals;
            sim.step();
            if(sim.totals.bowSwaps!==bowSwaps||sim.totals.relicSwaps!==relicSwaps){
                assert.equal(sim.phase,'village');
                assert.equal(sim.stop,'workshop');
            }
        }
        const r=sim.summary();
        assert.equal(r.earned-r.spent-r.lost,r.coins);
        if(['locked','arrows','shop','health','weapon'].includes(rule))assert.equal(r.bowSwaps,0);
        if(['locked','relic'].includes(rule))assert.equal(r.relicSwaps,0);
        if(['arrows','fan','shop','health'].includes(rule))assert.equal(r.multishotLevel,0);
        if(rule==='normal')assert.ok(r.bowSwaps>0);
    }
});
