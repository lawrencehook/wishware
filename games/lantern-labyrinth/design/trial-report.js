// node design/trial-report.js [--check] [--no-boss] [1 2 3] from the game directory.
'use strict';
const {runPair}=require('../dungeon-trials-worker');
const {compare,revision}=require('../dungeon-checkpoint');
const args=process.argv.slice(2);
const check=args.includes('--check');
const noBoss=args.includes('--no-boss');
const requested=args.filter(a=>a!=='--check'&&a!=='--no-boss');
const floors=requested.length?requested.map(Number):[1,2,3,4,5];
if(!floors.every(d=>Number.isInteger(d)&&d>=1&&d<=5))throw Error('Expected floor numbers 1–5');
console.log(noBoss?'No guardian · 100 paired seeds per floor':'Changes against '+revision+' · 100 paired seeds per floor');
const rows={};
for(const depth of floors){
    const pairs=Array.from({length:100},(_,i)=>runPair(depth,i,noBoss));
    for(const mode of ['spam','ranger']){
        const row=compare(pairs,mode);
        if(noBoss)for(const k of Object.keys(row))if(k.endsWith('Change'))delete row[k];
        rows[depth+' '+mode]=row;
    }
}
console.table(rows);
if(check){
    for(const depth of floors){
        const {clear,timeouts}=rows[depth+' spam'];
        if(clear||timeouts){
            console.error('Floor '+depth+' failed the 100-defeat target with '+clear+' clears and '+timeouts+' timeouts.');
            process.exitCode=1;
        }
    }
}
