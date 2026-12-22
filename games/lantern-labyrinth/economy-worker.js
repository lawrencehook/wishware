importScripts('economy.js?v=2','economy-study.js?v=2');
self.onmessage=({data:{plan,reference,days,stress}})=>{
    const run=stress?EconomyStudy.stress:EconomyStudy.compare;
    const result=run(plan,reference,days,progress=>postMessage({progress}));
    postMessage({result});
};
