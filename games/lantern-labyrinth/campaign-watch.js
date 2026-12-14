// Paint the same contours, actors and committed attack areas as the simulation.
function campaignWatch(canvas){
    const ctx=canvas.getContext('2d'),base=document.createElement('canvas');
    const town=MazeWorld.town(),cell=3.2;
    let last,scale,ox,oy;
    const stops={inn:[3,11],keeper:[5.97,9.66],guide:[7.45,8.5],smith:[5.44,4.94],workshop:[3,4],rowan:[8,3],waygate:town.exit};
    const point=p=>[p.x/cell,p.z/cell];
    function line(g,pts,color,width,closed=false){
        if(!pts?.length)return;
        g.beginPath();
        for(const [x,z] of pts)g.lineTo(x,z);
        if(closed)g.closePath();
        g.lineWidth=width;g.strokeStyle=color;g.stroke();
    }
    function build(map){
        const g=base.getContext('2d');
        const shape=new Path2D(),loops=map.grid.contours;
        let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
        function include(x,z){
            x0=Math.min(x,x0);x1=Math.max(x,x1);z0=Math.min(z,z0);z1=Math.max(z,z1);
        }
        if(loops?.length){
            for(const loop of loops){
                loop.forEach(([x,z],i)=>{include(x,z);if(i)shape.lineTo(x,z);else shape.moveTo(x,z)});
                shape.closePath();
            }
        }else map.grid.forEach((row,z)=>row.forEach((v,x)=>{
            if(!v){include(x,z);shape.rect(x-.5,z-.5,1,1)}
        }));
        scale=Math.min(canvas.width/(x1-x0+4),canvas.height/(z1-z0+4));
        ox=(canvas.width-scale*(x0+x1))/2;oy=(canvas.height-scale*(z0+z1))/2;
        g.setTransform(scale,0,0,scale,ox,oy);
        const tone=g.createLinearGradient(x0,z0,x1,z1);
        tone.addColorStop(0,map===town?'#295746':'#27525a');tone.addColorStop(1,'#192b40');
        if(loops?.length){
            g.lineWidth=.35;g.strokeStyle='#456370';g.stroke(shape);
        }
        g.fillStyle=tone;g.fill(shape,'evenodd');
        if(map===town){
            for(const b of map.buildings){
                g.fillStyle='#83543d';g.fillRect(b.x-b.width/2,b.z-b.length/2,b.width,b.length);
            }
            for(const [name,[x,z]] of Object.entries(stops)){
                g.fillStyle='#edd4a2';g.font='0.43px system-ui';g.fillText(name,x+.3,z-.18);
            }
        }
        last=map;
    }
    function dot(x,z,r,color){
        ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
    function area(t){
        ctx.save();
        const color=({Signal:'#fbd365c4',Soulfire:'#dc62efa1',Fault:'#ff78309e',Briars:'#b8e3539c',Undertow:'#4cc6ff9b'})[t.kind]||'#ff773aab';
        if(t.lane)line(ctx,[[t.fromX/cell,t.fromZ/cell],point(t)],color,2*t.radius/cell);
        else if(t.length)line(ctx,[-1,1].map(s=>[(t.x+s*t.dx*t.length)/cell,(t.z+s*t.dz*t.length)/cell]),color,2*t.radius/cell);
        else dot(...point(t),t.radius/cell,color);
        ctx.restore();
    }
    return sim=>{
        const ratio=Math.min(2,devicePixelRatio||1);
        const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
        if(!w||!h)return;
        const map=sim.map||town,run=sim.run;
        if(last!==map || canvas.width!==w || canvas.height!==h){
            base.width=canvas.width=w;base.height=canvas.height=h;
            build(map);
        }
        ctx.resetTransform();ctx.clearRect(0,0,w,h);ctx.drawImage(base,0,0);
        ctx.setTransform(scale,0,0,scale,ox,oy);
        const unit=Math.max(.17,3*ratio/scale);
        if(map!==town){
            ctx.setLineDash([.38,.33]);line(ctx,sim.route,'#ace6db66',.095);ctx.setLineDash([]);
            for(const c of run.chests){
                ctx.save();ctx.translate(...point(c));ctx.rotate(Math.PI/4);
                ctx.fillStyle=c.state==='open'?'#846e4b':'#ffda83';ctx.fillRect(-unit,-unit,2*unit,2*unit);ctx.restore();
            }
            for(const e of run.enemies){
                if(e.tell)area(e.tell);
                if(e.markClock>0)area({x:e.markX,z:e.markZ,radius:DungeonCombat.MARK_RADIUS});
                if(e.echoClock>0)area({x:e.echoX,z:e.echoZ,radius:DungeonCombat.BELL_RADIUS});
                if(e.signal)area({x:e.x,z:e.z,radius:1.4,kind:'Signal'});
                if(e.chargePhase==='windup')area({fromX:e.x,fromZ:e.z,x:e.x+7.65*e.chargeX,z:e.z+7.65*e.chargeZ,lane:true,radius:e.radius+.5});
                if(e.bellClock>0)area({x:e.x,z:e.z,radius:DungeonCombat.BELL_RADIUS});
                const [x,z]=point(e);
                dot(x,z,unit*(e.tier==='guardian'?1.8:1),e.flash?'white':e.caster?'#ee94ff':e.alert?'#ff645a':'#d28477');
                if(e.health<e.maxHealth){
                    ctx.fillStyle='#ffaf88';ctx.fillRect(x-unit*1.6,z-unit*2.2,unit*3.2*e.health/e.maxHealth,unit*.48);
                }
            }
            if(run.fire)area(run.fire);
            for(const a of run.arrows)line(ctx,[point(a),[(a.x-a.vx*.08)/cell,(a.z-a.vz*.08)/cell]],'#fff0a6',unit*.56);
        }
        const [ex,ez]=map.exit;
        dot(ex,ez,unit*2,run.gate&&!run.gate.open?(run.gate.kind==='pulse'?'#ba92ff':'#ffa858'):'#7cc5ff');dot(ex,ez,unit,'#132432');
        const [x,z]=map===town?stops[sim.stop]||town.start:point(sim.player);
        ctx.translate(x,z);
        dot(0,0,unit*3,'#82ffe33b');
        ctx.rotate(-(sim.last?.yaw||0));
        ctx.beginPath();ctx.moveTo(0,-unit*2.6);ctx.lineTo(-unit*1.55,unit*1.5);ctx.lineTo(unit*1.55,unit*1.5);ctx.closePath();
        ctx.fillStyle='#97ffe4';ctx.fill();ctx.strokeStyle='#052b34';ctx.lineWidth=unit*.36;ctx.stroke();
    };
}
