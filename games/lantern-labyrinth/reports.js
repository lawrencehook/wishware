(() => {
'use strict';
const {reports,normalize,versionText,changes}=ReportCatalog;
const records=window.ReportVersions||{},status=document.getElementById('status');
const offline=location.protocol==='file:'||!window.crypto?.subtle;
const cache=new Map();
async function hash(text){
    const bytes=new TextEncoder().encode(normalize(text));
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
async function read(file){
    if(!/^(?:design\/)?[\w-]+\.js$/.test(file))return null;
    const response=await fetch(file,{cache:'no-store',mode:'same-origin',credentials:'omit',redirect:'error'});
    return response.ok?hash(await response.text()):null;
}
function fetchOnce(file){
    if(!cache.has(file))cache.set(file,read(file).catch(()=>null));
    return cache.get(file);
}
async function check([id,report]){
    const entry=records[id],saved=!!report.output;
    const row=document.getElementById('row').content.firstElementChild.cloneNode(true);
    const at=selector=>row.querySelector(selector);
    row.id=id;
    at('a').href=report.page;
    at('a').textContent=report.title;
    at('.version').textContent=entry?'v '+entry.version.slice(0,12):'No inventory';
    at('strong').textContent=report.cohort;
    at('.study p').textContent=report.treatment;
    at('.generate').textContent=saved?'Regenerate '+report.output:'Run the live benchmark';
    at('.generate + code').textContent='node '+report.run;
    at('.verify').textContent=saved?'Replay in a temporary folder and record a match':'Run and record the benchmark version';
    at('.verify + code').textContent='node design/report-check.js --verify '+id;
    if(location.hash==='#'+id)at('details').open=true;
    document.getElementById('reports').append(row);
    function show(state,title,note){
        row.className=state;
        at('.state').textContent=title;
        at('.note').textContent=note;
        return state;
    }
    if(!entry)return show('unchecked','Unchecked','Missing version record');
    const names=Object.keys(entry.files).sort();
    const run=entry.run;
    at('.record').textContent=(run?(saved?'Last reproduced':'Last benchmark')+' on '+run.date.slice(0,10)+' · Node '+run.node+' · ':'')+
        'Recorded SHA-256 prefixes · Line endings normalized';
    const files=offline?{}:Object.fromEntries(await Promise.all(names.map(async f=>[f,await fetchOnce(f)])));
    const changed=offline?[]:changes(entry,files,await hash(versionText(report,files)));
    for(const f of names){
        const line=document.createElement('li'),code=document.createElement('code');
        line.textContent=f;
        code.textContent=entry.files[f].slice(0,10);
        if(changed.includes(f)){
            line.className='different';
            code.textContent=files[f]?'Changed':'Unreadable';
        }
        line.append(code);
        at('ul').append(line);
    }
    if(offline)return show('unchecked','Unchecked',saved?'Saved report':'Live benchmark');
    if(changed.length){
        const missing=changed.some(f=>files[f]===null);
        const label=missing?'Unreadable':saved?'Changed':'Live inputs changed';
        return show(missing?'unchecked':'changed',label,changed.slice(0,2).join(', ')+(changed.length>2?' +'+(changed.length-2):''));
    }
    if(!saved)return show('live','Live',run?'Ran '+run.date.slice(0,10):'No saved standings');
    if(!run)return show('pending','Pending replay','Files match inventory');
    return show('matched','Reproduced',run.date.slice(0,10)+' · Node '+run.node);
}
Promise.all(Object.entries(reports).map(check)).then(states=>{
    if(offline){
        status.textContent='File checks need a local server or HTTPS. Use the command below to check this copy offline.';
        return;
    }
    const count=key=>states.filter(s=>s===key).length;
    status.textContent=count('matched')+' reproduced · '+count('pending')+' pending · '+count('changed')+' changed · '+
        count('unchecked')+' unchecked · '+count('live')+' live';
}).catch(()=>{status.textContent='Check incomplete. Use the local command below to inspect the files.'});
})();
