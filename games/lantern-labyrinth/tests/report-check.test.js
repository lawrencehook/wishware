const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {reports,changes}=require('../report-catalog');
const {dependencies,inspect,reproduce,refresh,hash}=require('../design/report-check');
const versions=require('../report-versions');

test('saved simulations and live arena inputs match their recorded file inventory',()=>{
    const errors=[];
    for(const [id,report] of Object.entries(reports)){
        try{
            const {files,version}=inspect(report);
            const changed=changes(versions[id],files,version);
            if(changed.length)errors.push(id+' · '+changed.join(', ')+'\n'+refresh(id));
        }catch(e){errors.push(id+' · '+e.message+'\n'+refresh(id))}
    }
    assert.ok(!errors.length,errors.join('\n\n'));
});

test('each worker loads the intended browser graph and every import is tracked',()=>{
    const read=file=>dependencies(file,fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'));
    const cases=[
        ['campaign','campaign-worker.js',['campaign-pilot.js']],
        ['supplies','campaign-supply-worker.js',['campaign-worker.js','village-ledger.js','campaign-supply.js']],
        ['dungeon','dungeon-trials-worker.js',['campaign-floor.js','combat.js','dungeon-pilot.js']],
        ['arena','arena-worker.js',['arena-sim.js','arena-league.js']],
        ['arena','arena-team-worker.js',['arena-teams.js']],
        ['arena','arena-hero-worker.js',['arena-teams.js']]
    ];
    for(const [id,file,roots] of cases){
        const graph=new Set();
        function visit(f){
            if(graph.has(f))return;
            graph.add(f);
            read(f).node.forEach(visit);
        }
        roots.forEach(visit);
        // The open league and team fixtures always use the baseline Ranger.
        // Only the separate loadout matrix needs this optional browser script.
        if(id==='arena')graph.delete('ranger-builds.js');
        const worker=[];
        function imports(f){
            for(const child of read(f).worker){
                assert.ok(!worker.includes(child),'Duplicate or cyclic worker import '+child);
                worker.push(child);
                imports(child);
            }
        }
        imports(file);
        assert.deepEqual(worker.slice().sort(),[...graph].sort(),file);
        for(const input of [file,...worker])assert.ok(versions[id].files[input],input);
    }
});

test('a common rule, a route and an output invalidate only their dependent reports',()=>{
    const affected=file=>Object.keys(reports).filter(id=>Object.hasOwn(versions[id].files,file));
    assert.deepEqual(affected('combat.js'),['campaign','deep','dungeon','decision','moments','homecoming','detour','sight','supplies']);
    assert.deepEqual(affected('dungeon-sight.js'),['sight']);
    assert.deepEqual(affected('campaign-pilot.js'),['campaign','deep','decision','moments','supplies']);
    assert.deepEqual(affected('return-jog.js'),['homecoming']);
    assert.deepEqual(affected('economy.js'),['homecoming','supplies']);
    assert.deepEqual(affected('campaign-supply.js'),['supplies']);
    assert.deepEqual(affected('detour-results.js'),['detour']);
    assert.deepEqual(affected('arena-team-worker.js'),['arena']);
    assert.deepEqual(affected('overview.css'),[]);
    const saved=versions.dungeon;
    assert.deepEqual(changes(saved,{...saved.files,'combat.js':'edited'}),['combat.js']);
    assert.deepEqual(changes(saved,{...saved.files,'maze.js':null}),['maze.js']);
    assert.equal(hash('\uFEFFabc\r\n'),hash('abc\n'));
});

test('verification reruns in isolation, refuses mismatches and never rewrites a result',t=>{
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bellwick-fixture-'));
    t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
    const save=(name,text)=>fs.writeFileSync(path.join(dir,name),text);
    const file='result.js',report={run:'design/fixture.js',output:file};
    fs.mkdirSync(path.join(dir,'design'));
    save('design/fixture.js',"require('node:fs').writeFileSync('result.js',require('../rule'));");
    save('rule.js',"module.exports='fresh\\n';");
    save(file,'stale');
    assert.throws(()=>reproduce(report,dir),/result\.js differs/);
    assert.equal(fs.readFileSync(path.join(dir,file),'utf8'),'stale');
    save(file,'fresh\r\n');
    const verified=reproduce(report,dir);
    assert.equal(verified.run.node,process.version);
    assert.equal(fs.readFileSync(path.join(dir,file),'utf8'),'fresh\r\n');
    save('rule.js',"module.exports='changed';");
    const now=inspect(report,dir);
    assert.deepEqual(changes(verified,now.files,now.version),['rule.js']);
});
