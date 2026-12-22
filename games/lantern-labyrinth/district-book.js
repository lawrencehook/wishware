// The survey follows the five discoveries. A page marks a real floor, so
// finding both its chest and its guardian cannot complete a book by itself.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./village-ledger'),require('./kingdom-story'));
    else root.DistrictBook=factory(root.VillageLedger,root.KingdomStory);
})(globalThis,function(L,Story){
    'use strict';
    const {books}=Story;
    function book(i){return books[i-5]}
    function canSurvey(s,floor){
        const i=L.districtFor(floor);
        return i!==-1&&!L.surveyed(s,floor)&&L.pages(s,i)<2;
    }
    function sheet(s,i){
        const b=book(i);
        return [b.from,b.from+1,b.from+2,b.from+3,b.from+4].map(floor=>({floor,done:L.surveyed(s,floor)}));
    }
    function tab(s,floor){
        const here=L.districtFor(floor);
        if(here>=0)return here;
        const pending=L.pending(s);
        return pending>=0?pending:Math.min(7,Math.max(5,L.count(s)));
    }
    function latestLine(s,id){
        const choices=s.council||'';
        for(let i=choices.length-1;i>=0;i--){
            const [speaker,line]=books[i].voices[choices[i]];
            if(id===speaker)return line;
        }
        return '';
    }
    // Always give a destination, including on a later return with missing
    // pages. The previous checkpoint is the last stop before the whole set.
    function task(s,floor,highest){
        if(highest<15||floor>0&&floor<=5)return null;
        const pending=L.pending(s);
        if(!floor&&pending>=0&&pending<5)return null;
        const here=L.districtFor(floor),next=Math.max(5,L.count(s));
        const i=here>=5&&L.pages(s,here)<2?here:next;
        const b=book(i);
        if(!b){
            const stop=5*(Math.floor(highest/5)+1);
            return {goal:'Explore beyond Bellwick',hint:'Reach the Waygate on floor '+stop};
        }
        const n=L.pages(s,i),goal=b.name+' · '+n+'/2 pages';
        if(n<2){
            if(canSurvey(s,floor))return {goal,hint:'Open a chest or defeat the guardian · H for a trail'};
            const target=sheet(s,i).find(row=>!row.done).floor;
            if(floor&&here===i&&floor< b.from+4)return {goal,hint:'Find another page on floor '+(floor+1)};
            if(floor&&floor<b.from)return {goal,hint:'Descend to the survey on floors '+b.from+'–'+(b.from+4)};
            const stop=Math.min(b.from-1,5*Math.floor(highest/5));
            return {goal,hint:floor?'H for a trail home, then checkpoint '+stop:
                'Take checkpoint '+stop+' to reach floor '+target};
        }
        if(s.works.length<5){
            const goal='Finish the five founding projects';
            if(pending>=0)return {goal,hint:'H for a trail home to build your discovery'};
            const missing=[0,1,2,3,4].find(i=>!L.found(s,i))+1;
            return {goal,hint:floor?'H for a trail home, then revisit floor '+missing:'Recover the discovery on floor '+missing};
        }
        return {goal:b.name+' complete',hint:floor?'H for a trail home to the council':'H · Choose a district project'};
    }
    // Isolated test fixtures use the same discovery, validation and build
    // paths as the player. No canonical ending is selected by a fixture.
    function preview(n,plan,choices){
        if(!Number.isInteger(n)||n<1||n>3)throw RangeError('Choose district 1, 2 or 3.');
        let record=L.preview(5,/^[01]{5}$/.test(plan)?plan:'01011');
        const built=typeof choices==='string'&&/^[01]{0,3}$/.test(choices)?choices.slice(0,n):'0'.repeat(n-1);
        for(let k=0;k<n;k++){
            const first=books[k].from;
            record=L.survey(record,first,{type:'treasure'});
            record=L.survey(record,first+1,{type:'kill',tier:'guardian'});
            if(k<built.length)record=L.build(record,k+5,+built[k]);
        }
        return record;
    }
    return {books,book,canSurvey,sheet,tab,task,latestLine,preview};
});
