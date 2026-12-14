(() => {
    'use strict';
    const $ = id => document.getElementById(id);
    const ranks = ['I','II','III','IV','V'];
    for(const base of window.monsterConcepts) base.model=Number(base.id.slice(-2));
    const stages = (window.lineages || []).flatMap(family => {
        const base = window.monsterConcepts.find(item => item.id === family.id);
        const types = [family.type, ...family.tags.slice(1)];
        const movement = family.tags[0];
        return family.stages.map(({name,description},index) => ({
            id: 'evolution-'+base.id.slice(-2)+'-'+(index+1),
            name, description, live:base.live, model:Number(base.id.slice(-2)), family:base.name, floor:family.floor, types, movement, rank:index+1,
            tag: 'Rank '+ranks[index],
            draw(ctx,t) { window.drawEvolution(ctx,t,base,index+1); }
        }));
    });
    for (const [id,options] of [['kind',stages.flatMap(i=>i.types)],['movement',stages.map(i=>i.movement)]]) {
        for (const value of [...new Set(options)].sort()) $(id).append(new Option(value,value));
    }
    // Sheet keys are shareable URL fragments. Study IDs are permanent review keys.
    const sheets = [
        ['monsters', 'Monsters', window.monsterConcepts, 'Five original families and 32 new ones. Open any study to try it in the warehouse.'],
        ['evolution', 'Evolution', stages, 'Drag an open model to rotate. ← → changes rank. Every form is playable in the warehouse.'],
        ['layouts', 'Level layouts', window.layoutConcepts, 'Mint circle · Entry　 Gold diamond · Exit　 Stars · Sites　 Open a map for its premise and notes.'],
        ['architecture', 'Architecture', window.architectureConcepts, 'Open a building to compare its exterior and interior.', true],
        ['interiors', 'Interiors', window.interiorConcepts, 'Open a room to compare it with the building outside.', true],
        ['vegetation', 'Vegetation', window.vegetationConcepts, 'Compare silhouettes, color and habitat. Open a specimen to leave notes.', true],
        ['walls', 'Wall textures', window.wallConcepts, 'Compare material, pattern and age. Open a surface to see it up close.', true],
        ['effects', 'Effects', window.effectConcepts, 'Compare motion and light. Pause the sheet to study a still frame.']
    ];
    const collections = {};
    for (const [tab,title,concepts,,still] of sheets) {
        if (!concepts?.length) continue;
        collections[tab] = concepts;
        if (still) for (const item of concepts) item.static = true;
        const button = document.createElement('button');
        button.id = tab;
        button.textContent = title;
        document.querySelector('nav').append(button);
    }
    const originals = Object.values(collections).filter(group=>group!==stages).flat();
    const scope = () => active==='evolution' ? stages : originals;
    const key = 'hollow-bell-concept-review-1';
    // The original two-sheet board may still be open and writing its own snapshot.
    const artKey = key + '-environment';
    const evolutionKey = key + '-evolution';
    const reviewKey = item => item.rank ? evolutionKey : /^(monster|layout)-/.test(item.id) ? key : artKey;
    const readReviews = k => JSON.parse(localStorage.getItem(k)) || {};
    function loadReviews() { return {...readReviews(key), ...readReviews(artKey), ...readReviews(evolutionKey)}; }
    const modal = document.querySelector('dialog');
    const large = modal.querySelector('canvas');
    let reviews = {}, available = true;
    try { reviews = loadReviews(); } catch { available = false; }
    let active, current, items, animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const visible = new Set();
    let hovered, turn=false, angle=-24, mode3d=true;
    const hasSculpt = item => item.model && (mode3d || item.live) && window.studio.setup();
    function turnState(){
        $('spin').setAttribute('aria-pressed',String(turn));
        $('still').textContent=animate?'Pause':'Play';
        $('angle').value=angle;
    }
    let dragFrame;
    function rotate(value){
        turn=false;
        angle=((value+540)%360)-180;
        turnState();
        if(!dragFrame)dragFrame=requestAnimationFrame(()=>{
            dragFrame=null;
            if(modal.open)render(large,current);
        });
    }
    $('angle').oninput=()=>rotate(Number($('angle').value));
    $('spin').onclick=()=>{turn=!turn;if(turn&&!animate){animate=true;motion()}turnState()};
    $('still').onclick=()=>{animate=!animate;motion();turnState()};
    let startX, startAngle;
    large.onpointerdown=e=>{
        if(!hasSculpt(current))return;
        large.setPointerCapture(e.pointerId);startX=e.clientX;startAngle=angle;
    };
    large.onpointermove=e=>{
        if(large.hasPointerCapture(e.pointerId))rotate(startAngle+(e.clientX-startX)*360/large.clientWidth);
    };
    $('artMode').onclick=()=>{mode3d=!mode3d;list();motion()};
    const queue=new Set();
    let painting;
    function paintCards(){
        painting=null;
        if(modal.open)return;
        for(const canvas of queue){
            queue.delete(canvas);
            if(!visible.has(canvas)||!canvas.isConnected)continue;
            render(canvas,canvas.concept);
            canvas.painted=true;
            break;
        }
        if(queue.size)painting=requestAnimationFrame(paintCards);
    }
    function scheduleCards(){if(!painting && queue.size && !modal.open)painting=requestAnimationFrame(paintCards)}
    const observer = new IntersectionObserver(entries => {
        for (const {target,isIntersecting} of entries) {
            if (isIntersecting && target.isConnected) {
                visible.add(target);
                if(!target.painted){
                    queue.add(target);
                    scheduleCards();
                }
            } else {visible.delete(target);queue.delete(target)}
        }
    });
    let frameTime = 0, seconds = 1, raf;
    function render(canvas,item) {
        const ctx = canvas.getContext('2d');
        const scale = canvas.width / 360;
        ctx.setTransform(scale,0,0,scale,0,0);
        if(hasSculpt(item)){
            const detail=canvas===large;
            const moving=detail || canvas===hovered;
            if(window.studio.draw(ctx,item.model,item.rank||(item.live?1:3),moving?seconds:1,
                detail?angle*Math.PI/180:-.38+(moving?.42*Math.sin(seconds*1.2):0),moving))return;
        }
        item.draw(ctx,seconds);
    }
    function frame(now) {
        if (animate && !dragFrame && now-frameTime >= (modal.open?33:60)) {
            seconds += Math.min(100,now-frameTime)/1000;
            frameTime = now;
            if (modal.open) {
                if(turn && hasSculpt(current)){angle=(angle+182)%360-180;$('angle').value=angle}
                if(!current.live || hasSculpt(current)) render(large,current);
            } else for (const canvas of visible) {
                if(hasSculpt(canvas.concept) ? canvas===hovered : !canvas.concept.live) render(canvas,canvas.concept);
            }
        }
        if (running()) raf = requestAnimationFrame(frame);
    }
    function running(){
        if(!animate || $('motion').hidden)return false;
        if(modal.open)return !current.live || hasSculpt(current);
        if(active!=='monsters' && active!=='evolution')return true;
        return mode3d && window.studio.setup() ? !!hovered : $('source').value!=='live';
    }
    function motion() {
        if (raf) cancelAnimationFrame(raf);
        $('motion').hidden = collections[active].every(i=>i.static);
        $('motion').textContent = animate ? 'Pause motion' : 'Play motion';
        if (running()) raf = requestAnimationFrame(frame);
    }
    $('motion').onclick = () => { animate = !animate; motion(); };
    function summary(){
        const all = scope();
        const count = all.filter(i => reviews[i.id]?.vote).length;
        $('status').textContent = count+' / '+all.length+' reviewed · '+(available?'Saved locally':'Session only');
    }
    function save(item,changes){
        // Another sheet may be open in a second tab.
        if (available) try { reviews = loadReviews(); } catch { available=false; }
        reviews[item.id] = {...reviews[item.id], ...changes};
        try {
            const k = reviewKey(item);
            localStorage.setItem(k, JSON.stringify({...readReviews(k), [item.id]:reviews[item.id]}));
        } catch { available = false; }
        summary();
    }
    function label(i){
        if (i.rank) return (i.live&&i.rank===1?'Original · ':'')+i.tag+(reviews[i.id]?.note?.trim()?'  ✎':'');
        return i.id[0].toUpperCase()+i.id.slice(-2)+'  /  '+i.tag+(reviews[i.id]?.note?.trim()?'  ✎':'');
    }
    function update(item) {
        const card = $(item.id);
        const selected = reviews[item.id]?.vote;
        if (!card) {
            for (const vote of ['yes','no']) $(vote).setAttribute('aria-pressed',selected===vote);
            return;
        }
        card.querySelector('.tag').textContent = label(item);
        for (const vote of ['yes','no']) {
            card.querySelector('[data-vote='+vote+']').setAttribute('aria-pressed',selected===vote);
            if (modal.open && current===item) $(vote).setAttribute('aria-pressed',selected===vote);
        }
    }
    function decide(item,vote) {
        save(item,{vote:reviews[item.id]?.vote===vote ? null : vote});
        update(item);
        if (!modal.open && $('filter').value) list();
    }
    function inspect(item) {
        current = item;
        $('demo').hidden=!item.model;
        if(item.model)$('demo').href='../?warehouse&model='+item.model+'&rank='+(item.rank||(item.live?1:3));
        if(!modal.open){angle=-24;turn=false}
        $('turntable').hidden=!hasSculpt(item);
        large.classList.toggle('sculpt',hasSculpt(item));
        turnState();
        $('code').textContent = item.rank
            ? [item.family, item.tag, item.types.join(' + '), item.movement].join(' · ')
            : label(item);
        const twin = item.id.replace(/^(architecture|interior)-/, (_,kind) => kind==='interior'?'architecture-':'interior-');
        const other = twin!==item.id && originals.find(i=>i.id===twin);
        $('match').hidden = !other;
        if (other) {
            $('match').textContent = twin.startsWith('interior')?'See inside ↗':'See exterior ↗';
            $('match').onclick = () => inspect(other);
        }
        $('name').textContent = item.name;
        $('description').textContent = item.description;
        $('note').value = reviews[item.id]?.note || '';
        render(large,item);
        if (!modal.open) modal.showModal();
        motion();
        update(item);
    }
    function step(dir) {
        const group = items.includes(current) ? items : Object.values(collections).find(group=>group.includes(current));
        inspect(group[(group.indexOf(current)+dir+group.length)%group.length]);
    }
    $('next').onclick = () => step(1);
    $('prev').onclick = () => step(-1);
    modal.onkeydown = e => {
        if (e.target === $('note') || e.target === $('angle')) return;
        if (e.key==='ArrowLeft') step(-1);
        if (e.key==='ArrowRight') step(1);
    };
    $('note').oninput = () => { save(current,{note:$('note').value}); update(current); };
    for(const v of ['yes','no']) $(v).onclick = () => decide(current,v);
    $('close').onclick = () => modal.close();
    modal.onclose = () => { window.studio.release(); if ($('filter').value) list(); scheduleCards();motion(); };
    function list(){
        window.studio.release();
        hovered=null;
        visible.clear();queue.clear();
        observer.disconnect();
        $('grid').replaceChildren();
        motion();
        const filter = $('filter').value;
        const matrix = active==='evolution';
        const bestiary=matrix||active==='monsters';
        $('source').hidden=!bestiary;
        $('artMode').hidden=!bestiary||!window.studio.setup();
        $('artMode').textContent=mode3d?'Original art':'3D studies';
        const kind = $('kind').value, movement = $('movement').value;
        $('kind').hidden = $('movement').hidden = !matrix;
        $('grid').classList.toggle('matrix',matrix);
        items = collections[active].filter(i => {
            if (bestiary && $('source').value && (i.live?'live':'study')!==$('source').value) return false;
            if (matrix && kind && !i.types.includes(kind)) return false;
            if (matrix && movement && i.movement!==movement) return false;
            return !filter || (reviews[i.id]?.vote || 'new')===filter;
        });
        if (matrix) {
            const count = new Set(items.map(i=>i.family)).size;
            $('guide').textContent = count+(count===1?' family':' families')+' · '+
                (window.studio.setup() ? sheets.find(row=>row[0]===active)[3] : 'Static dungeon portraits and original art. Enable WebGL for 3D rotation.');
        }
        $('empty').hidden = items.length>0;
        let parent = $('grid'), family;
        for(const item of items){
            if (matrix && family!==item.family) {
                family = item.family;
                const section = document.createElement('section');
                const title = document.createElement('h2'), meta = document.createElement('small');
                title.textContent = family;
                meta.textContent = [item.live?'Original family':'From floor '+item.floor,item.types.join(' + '),item.movement].join('   ·   ');
                title.append(meta);
                parent = document.createElement('div');
                parent.className = 'lineage';
                section.append(title,parent);
                $('grid').append(section);
            }
            const card = document.createElement('article');
            card.id = item.id;
            card.innerHTML = '<button class="preview"><canvas width="432" height="288"></canvas></button><div class="info"><div class="tag"></div><h3></h3><div class="votes"><button data-vote="yes">✓ Approve</button><button data-vote="no">✕ Pass</button></div></div>';
            const canvas = card.querySelector('canvas');
            if (matrix) {
                // Align ranks vertically unless a vote filter hides individual stages.
                if (!filter) card.style.gridColumn = item.rank;
                canvas.width = 300;
                canvas.height = 200;
            }
            canvas.concept = item;
            if (item.model){
                canvas.onpointerenter=()=>{hovered=canvas;motion()};
                canvas.onpointerleave=()=>{
                    if(hovered!==canvas)return;
                    hovered=null;
                    if(!modal.open){
                        if(animate && hasSculpt(item))render(canvas,item);
                        window.studio.release();
                    }
                    motion();
                };
                card.classList.toggle('live',!!item.live && (!item.rank || item.rank===1));
            }
            card.querySelector('h3').textContent = item.name;
            const preview = card.querySelector('.preview');
            preview.setAttribute('aria-label','Inspect '+item.name);
            preview.onclick = () => inspect(item);
            for(const btn of card.querySelectorAll('[data-vote]')){
                btn.setAttribute('aria-label',btn.textContent+' · '+item.name);
                btn.onclick = () => decide(item,btn.dataset.vote);
            }
            parent.append(card);
            update(item);
            observer.observe(canvas);
        }
    }
    function sheet() {
        if (modal.open) modal.close();
        const previous = active;
        active = Object.hasOwn(collections, location.hash.slice(1)) ? location.hash.slice(1) : 'monsters';
        const matrix = active==='evolution';
        if (matrix !== (previous==='evolution')) $('filter').value = '';
        document.querySelector('h1').textContent = matrix?'Evolution matrix':'Concept sheets';
        $('save').textContent = matrix ? 'Export evolution ↓' : 'Export review ↓';
        summary();
        for(const tab of Object.keys(collections)) $(tab).setAttribute('aria-pressed',tab===active);
        $('guide').textContent = sheets.find(row=>row[0]===active)[3];
        motion();
        list();
    }
    for(const [tab,concepts] of Object.entries(collections)){
        $(tab).append('  ·  '+concepts.length);
        $(tab).onclick = () => { location.hash=tab; };
    }
    window.onhashchange = sheet;
    const filters = ['filter','kind','movement','source'];
    for (const id of filters) $(id).onchange = list;
    $('resetFilters').onclick = () => {
        for (const id of filters) $(id).value = '';
        list();
    };
    $('save').onclick = () => {
        const matrix = active==='evolution';
        const lines = ['# The Hollow Bell — '+(matrix?'evolution':'concept')+' review',''];
        for (const item of scope()) {
            const {vote,note} = reviews[item.id] || {};
            if (!vote && !note?.trim()) continue;
            lines.push('- '+item.id+' · '+(item.rank?item.family+' / '+item.tag+' / ':'')+item.name+' — '+(vote==='yes'?'Approve':vote==='no'?'Pass':'Undecided')+(note?' — '+note:''));
        }
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown'}));
        link.download=matrix?'hollow-bell-evolution.md':'hollow-bell-review.md';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),10000);
    };
    window.addEventListener('storage',event=>{
        if (event.key!==key && event.key!==artKey && event.key!==evolutionKey) return;
        try { reviews=loadReviews(); } catch { return; }
        summary();
        if (!modal.open) list();
        else for (const item of items) update(item);
    });
    sheet();
})();
