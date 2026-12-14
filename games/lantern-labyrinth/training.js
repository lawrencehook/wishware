// The launcher passes a temporary combat kit and optional duel target.
window.createTraining = function(params,world,visit){
    const $=id=>document.getElementById(id);
    const families=DungeonPatterns.families.slice().sort((a,b)=>((a.model+4)%37)-((b.model+4)%37));
    let selected=Math.max(0,families.findIndex(f=>f.model===Number(params.get('model'))));
    let rank=[1,2,3,4,5].includes(Number(params.get('rank')))?Number(params.get('rank')):3;
    const colors=['#70e8cf','#86caff','#dd9bff','#ff9072','#ffcb79'];
    let aisle;
    families.forEach((f,i)=>{
        if(i%13===0){
            aisle=document.createElement('div');
            aisle.className='aisle';
            const key=document.createElement('div');
            key.className='shelf';
            key.innerHTML='<small>'+['CENTER','WEST','EAST'][i/13]+'</small>'+
                ['I','II','III','IV','V'].map((v,k)=>'<small style="--rank:'+colors[k]+'">'+v+'</small>').join('');
            aisle.append(key);
            $('aisles').append(aisle);
        }
        const row=document.createElement('div'),label=document.createElement('strong');
        row.className='shelf';label.textContent=f.name;row.append(label);
        f.names.forEach((name,j)=>{
            const b=document.createElement('button'), icon=document.createElement('i');
            const slot=(f.model-1)*5+j;
            b.style.setProperty('--cell',(slot%16)*100/15+'% '+Math.floor(slot/16)*100/11+'%');
            b.style.setProperty('--rank',colors[j]);
            b.setAttribute('aria-label',name+' · '+f.name+' rank '+(j+1));b.append(icon);
            b.onfocus=b.onpointerenter=()=>{$('specimenName').textContent=name+' · Rank '+(j+1)+' · '+f.type+' · '+f.movement};
            b.onclick=()=>{selected=i;rank=j+1;visit(true)};
            row.append(b);
        });
        aisle.append(row);
    });
    $('walkHall').onclick=()=>visit(false);
    const skills=['Archery','Melee','Magic'].map(name=>{
        const label=document.createElement('label'), select=document.createElement('select');
        label.textContent=name;select.id='lab'+name;
        for(let i=0;i<=3;i++)select.add(new Option(i?'Rank '+i:'Untrained',String(i)));
        select.value='3';label.append(select);$('disciplines').append(label);return select;
    });
    const fields={bow:$('labBow'),speed:$('labSpeed'),archery:skills[0],melee:skills[1],magic:skills[2]};
    for(const [key,title] of Object.entries({power:'Bow level',multi:'Arrows',vitality:'Vitality',mastery:'Mastery'})){
        const label=document.createElement('label'),select=document.createElement('select');
        const [min,max]=JumpKit.ranges[key];
        label.textContent=title;
        select.id='lab'+key[0].toUpperCase()+key.slice(1);
        for(let i=min;i<=max;i++)select.add(new Option(String(key==='multi'?2*i+1:i),String(i)));
        fields[key]=select;
        label.append(select);$('labStats').append(label);
    }
    if(params.get('kit')==='1'){
        for(const [key,value] of Object.entries(JumpKit.read(params)))fields[key].value=String(value);
        $('labHeal').checked=params.get('heal')==='1';
        $('labRefill').checked=params.get('refill')==='1';
    }
    let firstDuel=params.get('duel')==='1'&&families[selected].model===Number(params.get('model'))&&rank===Number(params.get('rank'));
    $('benchForm').onchange=()=>{$('labResume').hidden=true};
    let dealt=0,taken=0,hits=0,crit=0;
    function record(event){
        if(event.type==='hit'){dealt+=event.amount;hits++;if(event.headshot)crit++}
        else if(event.type==='damage')taken+=event.amount;
        else return;
        $('labResults').textContent=dealt+' damage · '+hits+(hits===1?' hit · ':' hits · ')+crit+' critical · '+taken+' taken';
    }
    function reset(run){
        dealt=taken=hits=crit=0;
        $('labResults').textContent='';
        run.arrows.length=0;run.enemies.length=0;
        run.drainEvents();
        run.passive=true;run.duel=null;
        const kit=new URLSearchParams({kit:'1'});
        for(const [key,node] of Object.entries(fields))kit.set(key,node.value);
        JumpKit.apply(run,kit);
        run.coins=run.cooldown=run.actionWait=run.sweepWait=run.pulseWait=run.volley=run.riposte=run.hitGraceUntil=0;
        for(const [i,f] of families.entries())for(let j=0;j<5;j++){
            const enemy=run.spawnStudy(f.model,j+1,run.maze.displays[i][j]);
            enemy.heading=Math.PI;
            if(firstDuel&&i===selected&&j===rank-1){run.duel=enemy;run.passive=false;firstDuel=false}
        }
    }
    function tick(run){
        if(run.duel?.health<=0){run.duel=null;run.passive=true}
        if($('labHeal').checked)run.health=run.maxHealth;
        if($('labRefill').checked){
            run.pulseWait=Math.min(run.pulseWait||0,.35);
            run.sweepWait=Math.min(run.sweepWait||0,.26);
            run.cooldown=Math.min(run.cooldown,.12);
        }
    }
    function shortcut(code,run,aimed){
        if(code==='KeyG'){
            const e=run.duel || aimed;
            if(!e || e.health<=0)return 'toggle';
            run.passive=!!run.duel;
            run.duel=run.passive?null:e;
            if(run.passive){
                DungeonPatterns.interrupt(e);
                e.markClock=e.bellClock=e.echoClock=e.chargeClock=e.stagger=e.alert=0;
                e.chargePhase='idle';
                e.x=e.patrol[0]*3.2;e.z=e.patrol[1]*3.2;e.heading=Math.PI;
            }
            return 'toggle';
        }
        if(code==='BracketLeft'||code==='BracketRight')
            selected=(selected+families.length+(code==='BracketLeft'?-1:1))%families.length;
        else if(/^Digit[1-5]$/.test(code))rank=Number(code.slice(-1));
        else if(code==='KeyH')return 'reset';
        else return false;
        return 'visit';
    }
    function point(maze){return maze.displays[selected][rank-1]}
    const gallery=displayAtlas(world);
    return {reset,tick,shortcut,record,point,gallery};
};

// All distant exhibits use one draw. Nearby exhibits take over with animated meshes.
function displayAtlas(world){
    const T=window.THREE, size=185;
    const xyz=new T.BufferAttribute(new Float32Array(size*12),3);
    const uv=new T.BufferAttribute(new Float32Array(size*8),2);
    const indices=[];
    for(let i=0;i<size;i++){
        const j=4*i;
        indices.push(j,j+1,j+2,j,j+2,j+3);
        const x=i%16,y=Math.floor(i/16);
        for(const [k,u,v] of [[0,0,0],[1,1,0],[2,1,1],[3,0,1]])
            uv.setXY(j+k,(x+u)/16,1-(y+1-v)/12);
    }
    const image=new Image(),map=new T.Texture(image);
    image.onload=()=>{map.needsUpdate=true};image.src='assets/warehouse.png';
    map.encoding=T.sRGBEncoding;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',xyz);geo.setAttribute('uv',uv);geo.setIndex(indices);
    const cards=new T.Mesh(geo,new T.MeshBasicMaterial({map,alphaTest:.4,side:T.DoubleSide,toneMapped:false}));
    cards.frustumCulled=false;cards.name='Warehouse · distant exhibits';
    cards.userData.disposableTexture=map;world.add(cards);
    let lastYaw=NaN;
    const shown=new Set();
    let lastCount=-1;
    return function update(enemies,objects,yaw){
        const turn=!Number.isFinite(lastYaw)||Math.abs(yaw-lastYaw)>.055;
        if(turn)lastYaw=yaw;
        const c=Math.cos(lastYaw),s=Math.sin(lastYaw);
        let changed=false;
        if(lastCount!==enemies.length){lastCount=enemies.length;xyz.array.fill(0);shown.clear();changed=true;}
        for(const e of enemies){
            const i=5*(e.model-1)+e.rank-1;
            const visible=!objects.get(e.id)?.visible;
            if(visible===shown.has(i) && !(visible&&turn))continue;
            changed=true;
            if(!visible){shown.delete(i);xyz.array.fill(0,12*i,12*i+12);continue}
            shown.add(i);
            const r=e.height*.61;
            for(const k of [0,1,2,3]){
                const offset=k===1||k===2?r:-r;
                xyz.setXYZ(i*4+k,e.x+c*offset,k>=2?r*2:0,e.z-s*offset);
            }
        }
        if(changed)xyz.needsUpdate=true;
    };
}
