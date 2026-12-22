// Leave clocks, controls, sound and trials with the caller. Skip only paint
// while a reader is below a canvas or in another tab. Warm the current frame
// just before it returns, even if playback is paused.
window.LabView={
    watch(element,redraw){
        if(!window.IntersectionObserver)return ()=>true;
        let near=true,visible=!document.hidden,away=performance.now();
        function update(){
            const next=near&&!document.hidden;
            if(visible===next)return;
            visible=next;
            if(!visible)away=performance.now();
            else redraw((performance.now()-away)/1000);
        }
        const observer=new IntersectionObserver(entries=>{
            near=entries.at(-1).isIntersecting;
            update();
        },{rootMargin:'24px 0px'});
        observer.observe(element);
        document.addEventListener('visibilitychange',update);
        return ()=>visible;
    }
};
