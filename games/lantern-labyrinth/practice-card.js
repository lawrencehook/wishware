// Only the named practice links create a card. State and attempts belong to
// this tab. Leaving a round keeps the actual combat state, including wounds.
(function(root){
    'use strict';
    function create(scene,exercise,touch,continueFight){
        const $=id=>document.getElementById(id);
        const bank=typeof structuredClone==='function'?CampaignReplay.checkpoint(scene):null;
        const keys=touch?exercise.tap:exercise.keys;
        const after=FieldDrills.next(exercise);
        const row=$('drillOptions'),resume=$('keepPlaying'),next=$('nextDrill');
        let trial=0;
        resume.onclick=continueFight;
        next.href=after?FieldDrills.link(after):'jumps.html#drills';
        next.textContent=after?'Next · '+after.title+' →':'All drills →';
        const info=document.createElement('span');
        function link(href,label,target){
            const a=document.createElement('a');
            a.href=href;
            a.textContent=label;
            if(target)a.target=target;
            return a;
        }
        const watch=link(scene.viewer,'Watch approach');
        function links(){
            $('testMode').replaceChildren(info,' · ',watch,' · ',link('jumps.html#drills','All drills'),' · ',link('overview.html','Overview','_top'));
        }
        function ready(){
            links();
            if(exercise.id==='hook')$('testMode').append(' · ',link(FieldDrills.link(FieldDrills.mirror),'Try the shield'));
            if(exercise.id==='mirror')$('testMode').append(' · ',link('ranger-studio.html?build=warden','Ranger Studio'));
            $('menuTitle').textContent='F'+exercise.floor+' · '+exercise.goal;
            $('menuCopy').textContent=exercise.detail;
            $('drillControl').hidden=false;
            $('drillControl').textContent=keys;
            info.textContent='Temporary · Seed '+String(scene.seed).padStart(2,'0');
            $('menu').classList.add('drillScene');
            $('play').textContent='Begin';
        }
        function reset(){
            if(!bank&&trial){root.location.reload();return null}
            trial++;
            const copy=bank?bank.restore():scene;
            row.hidden=true;
            $('drillControl').hidden=true;
            $('menu').classList.remove('drillScene','wonDrill','lostDrill');
            return FieldDrills.frame(exercise,copy);
        }
        function finish(result,alive){
            const menu=$('menu');
            menu.classList.remove('hidden');
            menu.classList.add('takeScene','drillScene',result.won?'wonDrill':'lostDrill');
            $('menuCopy').classList.remove('hidden');
            $('menuTitle').textContent=(result.won?'✓ ':'')+result.line;
            $('menuCopy').textContent=result.won?result.advice||exercise.detail:(result.advice||exercise.goal)+' · '+keys;
            info.textContent='Try '+trial+' · '+(result.seconds<.05?'<0.1':result.seconds.toFixed(1))+' s · '+result.damage+' HP lost';
            row.hidden=false;
            resume.hidden=!alive;
            if(exercise.id==='mirror')resume.textContent='Continue with Chime';
            $('play').textContent='Again';
            $('play').focus({preventScroll:true});
        }
        function dispose(){
            bank?.release();
            $('menu').classList.remove('takeScene','drillScene','wonDrill','lostDrill');
            row.hidden=true;
            resume.onclick=null;
            $('drillControl').hidden=true;
            info.textContent='Temporary run';
        }
        return {exercise,ready,reset,finish,dispose};
    }
    root.PracticeCard={create};
})(globalThis);
