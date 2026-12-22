const {test}=require('node:test');
const assert=require('node:assert/strict');
const Arena=require('../arena-sim');

test('the first warning gives a moving opponent time to commit to one side',()=>{
    let steps=0,hits=0;
    for(let seed=19;seed<119;seed++){
        const s=Arena.create([Arena.heroId,112],seed,false,1);
        const [hero,foe]=s.fighters;
        let draw,heading;
        do{
            const {x,z}=foe;
            Arena.step(s);
            if(hero.tell)draw??=s.tick;
            if(foe.stepTick!==s.tick)continue;
            const angle=Math.atan2(foe.z-z,foe.x-x);
            if(heading===undefined){
                assert.ok(s.tick-draw>=4);
                steps++;
                heading=angle;
            }
            assert.ok(Math.cos(angle-heading)>.9999,'changed direction during the same shot');
        }while(s.winner===null&&(!hero.uses||hero.tell));
        hits+=hero.hits;
    }
    assert.ok(steps>0);
    assert.ok(hits>0&&hits<100);
});

test('a rim start moves the fighters and their home pool without changing the draw or stats',()=>{
    for(const id of [27,84]){
        let hits=0,attempts=0;
        for(let seed=19;seed<119;seed++){
            const s=Arena.rimTrial(id,seed,false),[hero,foe]=s.fighters;
            const expected=Arena.create([Arena.heroId,id],seed,false,1);
            expected.fighters[0].x=-9.3;
            expected.fighters[1].x=-7.6;
            if(id===27)expected.fighters[1].poolX=-7.6;
            assert.deepEqual(s.fighters,expected.fighters);
            let draw;
            do{
                const gap=Math.hypot(foe.x-hero.x,foe.z-hero.z),prior=foe.dodge;
                Arena.step(s);
                if(hero.tell)draw??=s.tick;
                if(gap<3&&(foe.stepTick===s.tick||(prior<=0&&foe.dash&&foe.dodge>0))){
                    assert.ok(s.tick-draw>=6,'evaded too soon at melee distance');
                    attempts++;
                }
            }while(s.winner===null&&(!hero.uses||hero.tell));
            hits+=hero.hits;
        }
        assert.ok(hits>0);
        if(id===84)assert.ok(attempts>0&&hits<100);
    }
});

test('a marching creature continues closing through an unavoidable shot',()=>{
    const s=Arena.create([Arena.heroId,97],19,false,1);
    const [hero,foe]=s.fighters;
    foe.attack=foe.dodge=10;
    hero.attack=0;
    Arena.step(s);
    for(let i=0;i<6;i++)Arena.step(s);
    assert.equal(hero.tell.word,'arrow');
    const x=foe.x;
    Arena.step(s);
    assert.ok(foe.x<x);
    while(hero.tell)Arena.step(s);
    assert.equal(hero.hits,1);
});
