// Local two-seat expedition. The host owns seat assignment and calls step
// once per fixed tick. Only movement and the use button cross into the world.
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./maze'),require('./town'));
    else root.DuetWorld=factory(root.MazeWorld,root.TownWorld);
})(globalThis,function(Maze,Town){
    'use strict';
    const hz=30,radius=.32,enemyRadius=.46,reach=1.45,blast=1.35;
    const speed=4.4,alert=5,lureTicks=8*hz,tellTicks=20;
    const seats=[0,1];
    const pt=(x,z)=>({x,z});
    const box=(x,z,w,d,kind='wall')=>({x,z,w,d,kind});
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    const near=(a,b)=>distance(a,b)<=reach;
    const map=Maze.town(),town=Town.build(map);
    // Show the same obstacles that block a ranger at ground level, including
    // open doorways, the round fountain, furniture and the rise of the stairs.
    const ground=town.boxes.filter(b=>b.kind!=='step'&&b.y-b.h*.5<1.75&&b.y+b.h*.5>.015);
    const walls=ground.concat(town.furnishings).map(b=>box(b.x,b.z,b.w,b.d,b.kind));
    for(const r of town.ramps){
        const low=Math.max(0,(.32-r.base)/(r.top-r.base))*(r.z2-r.z1);
        const z1=r.z1+(r.reverse?0:low),z2=r.z2-(r.reverse?low:0);
        walls.push(box((r.x1+r.x2)/2,(z1+z2)/2,r.x2-r.x1,z2-z1,'stairs'));
    }
    const village={cell:3.2,exterior:town.exterior,walls,
        starts:[pt(21.45,32),pt(23.35,32)],bells:[pt(17.6,14.4),pt(27.2,14.4)],passage:pt(22.4,6.4)};
    const plinths=[box(5.65,3,1.6,1.6,'plinth'),box(5.65,10.8,1.6,1.6,'plinth')];
    const room={
        width:20,height:14,starts:[pt(8.8,12),pt(11.2,12)],
        walls:[box(14,1.75,.62,3.5),box(14,10.25,.62,7.5),...plinths],
        door:box(14,5,.62,3,'door'),winch:pt(12.8,5),chest:pt(17.4,5),
        enemy:pt(10,5),lure:pt(3,7),line:6.5
    };
    function freeze(value){
        if(value&&typeof value==='object')for(const nested of Object.values(value))freeze(nested);
        return Object.freeze(value);
    }
    const layout=freeze({town:village,room});
    const closed=[...room.walls,room.door];
    function clear(x,z,open,r){
        if(x<r||z<r||x>room.width-r||z>room.height-r)return false;
        for(const b of open?room.walls:closed){
            const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);
            if(dx*dx+dz*dz<r*r)return false;
        }
        return true;
    }
    function canStand(phase,x,z,open=false){
        if(!Number.isFinite(x)||!Number.isFinite(z))return false;
        if(phase==='town')return x>=0&&z>=0&&x<map.size*village.cell&&z<map.size*village.cell&&
            Town.canStand(map,town,x,z,0,radius);
        return (phase==='room'||phase==='won')&&clear(x,z,open,radius);
    }
    function segment(a,b,open,r=0){
        const steps=Math.ceil(distance(a,b)/.12);
        for(let j=1;j<steps;j++){
            const x=a.x+(b.x-a.x)*j/steps,z=a.z+(b.z-a.z)*j/steps;
            if(!clear(x,z,open,r||.001))return false;
        }
        return true;
    }

    // A short visibility graph keeps both the sentinel and the optional
    // partner guide moving around plinths instead of pushing against them.
    const corners=[pt(12.8,5),pt(15.2,5)];
    for(const b of plinths)for(const dx of [-1,1])for(const dz of [-1,1])
        corners.push(pt(b.x+dx*(b.w/2+.58),b.z+dz*(b.d/2+.58)));
    const edges=corners.map(a=>corners.map(b=>segment(a,b,true,enemyRadius)?distance(a,b):Infinity));
    function waypoint(a,b,open=false,r=radius){
        if(segment(a,b,open,r))return b;
        const cost=corners.map(p=>segment(a,p,open,r)?distance(a,p):Infinity);
        const first=corners.slice(),visited=[];
        let best=Infinity,via=null;
        for(let k=0;k<corners.length;k++){
            let j=-1;
            for(let i=0;i<corners.length;i++)if(!visited[i]&&cost[i]<(j===-1?best:cost[j]))j=i;
            if(j===-1)break;
            visited[j]=true;
            const q=corners[j],d=cost[j]+distance(q,b);
            if(d<best&&segment(q,b,open,r)){best=d;via=first[j]}
            for(let i=0;i<corners.length;i++){
                if(!open&&corners[i].x>14)continue;
                const next=cost[j]+edges[j][i];
                if(next<cost[i]){cost[i]=next;first[i]=first[j]}
            }
        }
        return via?pt(via.x,via.z):b;
    }
    const validSeat=i=>i===0||i===1;
    function validIntent(v){
        return v&&typeof v==='object'&&!Array.isArray(v)&&
            Object.keys(v).every(k=>k==='x'||k==='z'||k==='use')&&
            Number.isFinite(v.x)&&Number.isFinite(v.z)&&Math.abs(v.x)<=1&&Math.abs(v.z)<=1&&
            (v.use===undefined||typeof v.use==='boolean');
    }
    function create(){
        let tick=0,phase='town',enemy=null,doorOpen=false,reset=0;
        const bells=[-1,-1],votes=[false,false];
        const players=village.starts.map(p=>({...p,y:0,hp:2,shield:0,coins:0,online:false}));
        const keys=seats.map(()=>({x:0,z:0,held:false,pressed:false}));
        const paused=()=>players.some(p=>!p.online);
        const awake=()=>bells.every(i=>i!==-1);
        function clearKeys(k){
            // Keep a held button latched until a real release. A long press
            // cannot trigger a second interaction after a scene transition.
            k.x=k.z=0;k.pressed=false;
        }
        function join(i){
            if(!validSeat(i)||players[i].online)return false;
            players[i].online=true;
            return true;
        }
        function leave(i){
            if(!validSeat(i)||!players[i].online)return false;
            players[i].online=false;
            keys.forEach(clearKeys);
            if(phase==='town')votes.fill(false);
            return true;
        }
        function input(i,v){
            if(!validSeat(i)||!players[i].online)return false;
            const k=keys[i];
            if(!validIntent(v)){clearKeys(k);return false}
            const use=!!v.use,pressed=use&&!k.held;
            k.held=use;
            if(paused()||phase==='won'||reset||!players[i].hp){clearKeys(k);return false}
            const scale=Math.max(1,Math.hypot(v.x,v.z));
            k.x=v.x/scale;k.z=v.z/scale;
            k.pressed=k.pressed||pressed;
            return true;
        }
        function enter(){
            phase='room';doorOpen=false;reset=0;
            keys.forEach(clearKeys);
            for(const i of seats)Object.assign(players[i],room.starts[i],{hp:2,shield:0});
            enemy={...room.enemy,target:-1,lureBy:-1,lure:0,tell:0,aim:null,cooldown:0};
        }
        function move(p,dx,dz,guard=false){
            const fits=guard?(x,z)=>clear(x,z,false,enemyRadius):(x,z)=>canStand(phase,x,z,doorOpen);
            if(dx&&fits(p.x+dx,p.z))p.x+=dx;
            if(dz&&fits(p.x,p.z+dz))p.z+=dz;
        }
        function townStep(){
            for(const i of seats){
                const p=players[i];
                if(!near(p,village.passage))votes[i]=false;
                if(!keys[i].pressed)continue;
                const bell=village.bells.findIndex(b=>near(p,b));
                if(bell!==-1&&bells[bell]===-1&&!bells.includes(i))bells[bell]=i;
                if(awake()&&near(p,village.passage))votes[i]=true;
            }
            if(votes.every(Boolean))enter();
        }
        const canWind=i=>enemy.lureBy===1-i&&enemy.x<=room.line;
        const canRevive=(p,q)=>!q.hp&&near(p,q)&&segment(p,q,doorOpen);
        function release(){
            enemy.lure=0;enemy.lureBy=-1;enemy.target=-1;
        }
        function use(i){
            const p=players[i],q=players[1-i];
            if(canRevive(p,q)){
                q.hp=2;q.shield=2*hz;
            }else if(!doorOpen&&near(p,room.lure)&&!enemy.lure){
                enemy.lure=lureTicks;enemy.lureBy=enemy.target=i;
                enemy.aim=null;enemy.tell=0;
            }else if(!doorOpen&&near(p,room.winch)&&canWind(i)){
                doorOpen=true;
            }else if(doorOpen&&near(p,room.chest)&&q.hp){
                // Finish inside the same tick as the grant. Even simultaneous
                // presses, retransmits and a later reconnect keep one split.
                phase='won';
                for(const player of players)player.coins+=6;
                keys.forEach(clearKeys);
                release();enemy.tell=enemy.cooldown=0;enemy.aim=null;
            }
        }
        function guardStep(){
            const e=enemy;
            if(e.lure&&!--e.lure)release();
            if(e.cooldown)e.cooldown--;
            if(e.tell){
                if(--e.tell)return;
                for(const i of seats){
                    const p=players[i];
                    if(!p.hp||p.shield||p.x>14||distance(e.aim,p)>blast||!segment(e,p,false))continue;
                    p.hp--;
                    if(p.hp)p.shield=hz;
                    else {
                        clearKeys(keys[i]);
                        if(i===e.lureBy)release();
                    }
                }
                e.aim=null;e.cooldown=hz;
                if(!players.some(p=>p.hp))reset=2*hz;
                return;
            }
            // The guard stays on the winch side. A locked strike never
            // tracks a moving player once the warning appears.
            if(e.lure&&players[e.lureBy].x>=14)release();
            if(!e.lure){
                e.target=-1;
                let best=alert;
                for(const i of seats){
                    const p=players[i],d=distance(e,p);
                    if(p.hp&&p.x<14&&d<best&&segment(e,p,false)){best=d;e.target=i}
                }
            }
            const p=e.target===-1?room.enemy:players[e.target];
            if(e.target!==-1&&distance(e,p)<1.7&&segment(e,p,false)){
                if(!e.cooldown){e.aim=pt(p.x,p.z);e.tell=tellTicks}
                return;
            }
            const next=waypoint(e,p,false,enemyRadius);
            const length=distance(e,next);
            if(length<.001)return;
            const scale=Math.min(1,(e.lure?3.5:2.9)/hz/length);
            move(e,(next.x-e.x)*scale,(next.z-e.z)*scale,true);
        }
        function step(){
            if(paused()||phase==='won')return;
            tick++;
            if(reset){if(!--reset)enter();return}
            for(const i of seats){
                const p=players[i],k=keys[i];
                if(p.shield)p.shield--;
                if(p.hp)move(p,k.x*speed/hz,k.z*speed/hz);
            }
            if(phase==='town')townStep();
            else {
                for(const i of seats)if(keys[i].pressed&&players[i].hp)use(i);
                if(phase==='room')guardStep();
            }
            for(const k of keys)k.pressed=false;
        }
        function hint(i){
            const p=players[i],q=players[1-i];
            if(phase==='won')return 'Shared treasure · 6 coins each';
            if(paused())return p.online?'Waiting for your partner':'Join to play';
            if(phase==='town'){
                if(bells.includes(i)){
                    if(!awake())return 'Meet your partner at the passage';
                    if(!near(p,village.passage))return 'Reach the open passage';
                    return votes[i]?'Waiting for the other vote':'Use · Vote to descend';
                }
                const j=bells[i]===-1?i:1-i;
                return village.bells.some((b,n)=>bells[n]===-1&&near(p,b))?
                    'Use · Ring this bell':'Ring the '+(j?'east':'west')+' bell';
            }
            if(reset)return 'Regrouping at the entrance';
            if(!p.hp)return 'Down · Your partner can revive you';
            if(!q.hp)return canRevive(p,q)?'Use · Revive your partner':'Reach your fallen partner';
            if(enemy.aim&&distance(p,enemy.aim)<=blast)return 'Dodge the marked strike';
            if(doorOpen&&enemy.lureBy===i)return 'Keep the sentinel away from the chest';
            if(doorOpen)return near(p,room.chest)?'Use · Share the chest':'Reach the chest beyond the gate';
            if(!enemy.lure&&near(p,room.lure))return 'Use · Ring the lure bell';
            if(enemy.lureBy===i)return 'Keep the sentinel west of the line';
            if(canWind(i))return near(p,room.winch)?'Use · Raise the gate':'Get to the winch';
            if(enemy.lure||near(p,room.winch))return 'Wait for the sentinel to cross the line';
            return i===0?'Ring the west lure bell':'Stand by for the winch';
        }
        function snapshot(){
            return {tick,phase,paused:paused(),bells:bells.slice(),votes:votes.slice(),
                players:players.map((p,i)=>({...p,shield:p.shield/hz,hint:hint(i)})),
                doorOpen,chestOpen:phase==='won',reset:reset/hz,
                enemy:enemy&&{...enemy,aim:enemy.aim&&{...enemy.aim},
                    lure:enemy.lure/hz,tell:enemy.tell/hz,cooldown:enemy.cooldown/hz}};
        }
        return {join,leave,input,step,snapshot};
    }
    return {create,layout,hz,radius,enemyRadius,reach,blast,speed,alert,canStand,waypoint};
});
