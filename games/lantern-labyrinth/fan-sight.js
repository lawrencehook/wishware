// Brackets indicate which neighbours can catch the side arrows now. Nothing
// here assigns a hit. The physical volley uses a fresh set of launch vectors.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.FanSight=factory();
})(globalThis,function(){
    'use strict';
    function create(T,anchor){
        const origin=new T.Vector3(),look=new T.Vector3(),dot=new T.Vector3();
        const marks=[];
        let next=0,target=null,awake=false,rank=0,assignments=null;
        function hide(){
            if(!target)return;
            for(const mark of marks)mark.hidden=true;
            next=0;target=assignments=null;
        }
        function update(run,aimed,camera,from,direction,distance){
            if(!aimed||!run.multishotLevel||run.singleShot||run.health<=0||
               run.cooldown>0||run.actionWait>0||distance<=.8||distance>15.5){hide();return}
            // Sample neighbours at most twelve times per second while the
            // same body stays under the sight. Keep projection at frame rate.
            if(target!==aimed||awake!==!!aimed.alert||rank!==run.multishotLevel||run.time>=next){
                target=aimed;awake=!!aimed.alert;rank=run.multishotLevel;next=run.time+1/12;
                // Raised arrow rest in camera space. The same local point
                // is used by releaseShot for every type of bow.
                origin.set(-.22,-.32,-.63-.13*.85).applyMatrix4(camera.matrixWorld);
                look.copy(from).addScaledVector(direction,distance).sub(origin).normalize();
                assignments=run.canStand(origin.x,origin.z,.06)&&run.clearLine(from,origin)?
                    run.forkTargets(origin,look.x,look.z,look.y):null;
            }
            let n=0;
            if(assignments)for(const shot of assignments){
                if(!shot||!shot.e.alert||shot.e.health<=0)continue;
                const e=shot.e;
                if(!run.aimPoint?.(e,false,dot))dot.set(e.x,e.height*.47,e.z);
                dot.project(camera);
                if(dot.z<0||dot.z>=1||Math.abs(dot.x)>.96||Math.abs(dot.y)>.96)continue;
                let mark=marks[n++];
                if(!mark){
                    mark=anchor.ownerDocument.createElement('i');
                    mark.className='fan-mark';
                    anchor.appendChild(mark);
                    marks.push(mark);
                }
                if(mark.hidden)mark.hidden=false;
                mark.style.transform='translate('+(dot.x*50).toFixed(2)+'vw,'+(-dot.y*50).toFixed(2)+'vh)';
            }
            for(;n<marks.length;n++)if(!marks[n].hidden)marks[n].hidden=true;
        }
        return {update,hide,get bracketed(){return !!marks[0]&&!marks[0].hidden}};
    }

    // The lesson follows one actual volley. Require damage to two different
    // guards from two arrows. One piercing shaft or a blocked shot cannot win.
    function follow(arrows){
        const hits=new Set();
        function confirm(id){
            if(!arrows.some(a=>a.hitIds.has(id)))return false;
            hits.add(id);
            return hits.size>1 && arrows.filter(a=>{
                for(const target of a.hitIds)if(hits.has(target))return true;
                return false;
            }).length>1;
        }
        return {confirm,get targets(){return hits.size},get expired(){return arrows.every(a=>a.life<=0)}};
    }
    return {create,follow};
});
