// An overhead study board. Village obstructions and paths use the same world
// coordinates as the two-seat simulation. Paint the terrain once per scene.
(function(D){
    'use strict';
    const {town,room}=D.layout;
    const tau=2*Math.PI,team=['#6cffe1','#ffce72'],gold='#ffda88',mint='#83f4db';
    function ellipse(c,x,z,w,d,color){
        c.fillStyle=color;c.beginPath();c.ellipse(x,z,w,d,0,0,tau);c.fill();
    }
    function box(c,x,z,w,d,r,color){
        c.fillStyle=color;c.beginPath();c.roundRect(x-w/2,z-d/2,w,d,Math.min(r,w/2,d/2));c.fill();
    }
    function path(c,points,color,width=0){
        c.beginPath();c.moveTo(points[0],points[1]);
        for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
        if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
        else {c.closePath();c.fillStyle=color;c.fill()}
    }
    function ring(c,x,z,r,color,width=1,arc=tau){
        c.beginPath();c.arc(x,z,r,-Math.PI/2,arc-Math.PI/2);
        c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    function glow(c,x,z,r,color){
        const g=c.createRadialGradient(x,z,0,x,z,r);
        g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
        c.fillStyle=g;c.fillRect(x-r,z-r,2*r,2*r);
    }
    function lantern(c,x,z){
        glow(c,x,z,2.55,'#ffab4054');
        ellipse(c,x,z,.25,.22,'#251e27');ellipse(c,x,z-.08,.16,.18,'#db7339');
        ellipse(c,x,z-.18,.105,.145,'#ffe88c');
    }
    function night(c,rnd){
        const {cell,exterior,walls}=town;
        c.fillStyle='#0a2229';c.fillRect(-16,-2,100,72);
        // Ferns around cutaways, open lamp-lit walks through the middle.
        for(let j=0;j<exterior.length;j++)for(let i=0;i<exterior.length;i++){
            if(exterior[j][i])continue;
            c.fillStyle='#1e4541';c.fillRect((i-.5)*cell-.04,(j-.5)*cell-.04,cell+.08,cell+.08);
        }
        const flowers=['#83b675','#d7bd68','#709e90','#437565','#2e6659','#6f93bd'];
        for(let i=0;i<19200;i++){
            const x=rnd()*98-15,z=rnd()*70-2;
            const edge=exterior[Math.round(z/cell)]?.[Math.round(x/cell)]!==0;
            if(edge){
                const r=.22+rnd()*.72;
                ellipse(c,x,z,r,r*.87,i%3?'#0b2a2a':'#143737');
                ellipse(c,x-.16*r,z-.35*r,r*.68,r*.42,'#24534977');
            }else {
                const r=rnd()*.54+.13;
                ellipse(c,x,z,r,r*.85,i%3?'#2f654d4a':'#0b333d4d');
                if(i%4===0){
                    path(c,[x-r*.48,z-r*.45,x,z,x+r*.33,z-r*.6,x+r*.16,z],i%2?'#75a871ad':'#529473');
                    if(i%5===0)ellipse(c,x,z-r*.35,.075,.066,flowers[i%6]);
                }
            }
        }
        // Lay tumbled stones on the routes to the bells and passage.
        const paths=[[22.4,5,22.4,44],[14,14.4,32,14.4],[13,21.2,31,21.2],[15,34.2,34,34.2]];
        for(const [x,z,a,b] of paths){
            const d=Math.hypot(x-a,z-b),dx=(a-x)/d,dz=(b-z)/d;
            path(c,[x,z,a,b],'#183831',3.95); path(c,[x,z,a,b],'#365353',3.4);
            for(let j=0;j<d;j+=.54){
                for(let k=-2;k<3;k++){
                    const p=(k+.18*rnd())*.66,l=j+.18*rnd()+.12*(k%2);
                    box(c,x+l*dx+p*dz,z+l*dz+p*dx,.44+dz*.21,.44+dx*.17,.1,
                        ['#54716b','#405f61','#537068','#456566','#57766d'][Math.floor(rnd()*5)]);
                }
            }
        }
        for(const b of MazeWorld.town().buildings){
            const x=b.x*cell,z=b.z*cell,w=b.width*cell,d=b.length*cell;
            box(c,x,z+.16,w+.4,d+.4,.2,'#101d29a0');box(c,x,z,w,d,.14,'#332f33');
            for(let k=.29;k<d;k+=.6)box(c,x,z-d/2+k,w-.1,.56,.06,k%1<.5?'#50413c':'#59483f');
            for(let k=1;k<d;k+=2.4)lantern(c,x-w/2+.5,z-d/2+k);
            glow(c,x,z,Math.min(w,d)*.65,'#e481303a');
        }
        for(const b of walls){
            const {x,z,w,d,kind}=b;
            if(kind==='fountain'){
                ellipse(c,x,z+.13,1.37,1.37,'#142d34');ellipse(c,x,z,1.3,1.3,'#a3b9a1');
                ellipse(c,x,z,1.02,1.02,'#21687a');ring(c,x,z,.71,'#64d7de',.06);
                ring(c,x,z,.36,'#c7fff5',.04);ellipse(c,x,z-.1,.21,.21,'#eae2ca');
            }else if(kind==='stairs'){
                for(let j=0;j<10;j++)box(c,x,z-d/2+d*(j+.5)/10,w,d/11,.03,'#816247');
            }else if(kind==='tub'){
                ellipse(c,x,z,w/2,d/2,'#be8c56');ellipse(c,x,z,w*.38,d*.38,'#44313c');
            }else {
                const wall=kind==='wall',t=wall?.11:.03;
                box(c,x,z+.12,w+.16,d+.18,.08,'#0e1c23');
                box(c,x,z,w+t,d+t,.06,wall?'#967357':'#8e5f3c');
                box(c,x,z-.06,w,d,.04,wall?'#ceaa77':'#bb8450');
            }
        }
        for(const [x,z] of [[20,9],[24.8,9],[16,12.3],[28.8,12.3],[19.3,27],[25.5,27],[20,35],[24.8,35]])lantern(c,x,z);
        glow(c,22.4,6.4,6,'#40dbc566');
    }
    function cavern(c,rnd){
        const w=room.width,d=room.height;
        box(c,w/2,d/2,w,d,.2,'#112332');
        for(let j=0;j<14;j++)for(let i=0;i<20;i++){
            const x=i+.5,z=j+.5;
            box(c,x,z,.979,.979,.08,['#274450','#284754','#234150','#264554','#233f4c'][Math.floor(5*rnd())]);
            path(c,[i+.14,j+.05,i+.84,j+.05],'#4a727844',.035);
            for(let k=0;k<4;k++)ellipse(c,i+rnd(),j+rnd(),.08,.028,'#081e303a');
        }
        c.fillStyle='#135e6b87';c.fillRect(0,0,room.line,d);
        for(const {x,z} of [room.lure,room.chest,room.enemy]){
            for(const r of [1.38,1.53,2.12])ring(c,x,z,r,'#c7ab725e',.038);
            for(let j=0;j<12;j++){
                c.save();c.translate(x,z);c.rotate(tau*j/12);
                path(c,[-.11,1.69,0,1.97,.11,1.69,0,1.55],'#d0be7644');c.restore();
            }
        }
        for(const {x,z,w,d,kind} of room.walls){
            box(c,x+.09,z+.13,w+.18,d+.17,.08,'#081926c9');
            if(kind==='plinth'){
                for(let i=0;i<3;i++)box(c,x,z-.08*i,w-i*.24,d-i*.24,.09,['#516973','#213441','#8e8d76'][i]);
                box(c,x,z-.22,.89,.89,.08,'#294657');
                lantern(c,x,z-.2);
            }else for(let i=0;i<d;i++){
                const span=Math.min(1,d-i);
                box(c,x,z-d/2+i+span/2,w,span-.07,.07,i%2?'#787865':'#7d8072');
            }
        }
        for(let i=0;i<4;i++){
            c.save();c.translate(w/2,d/2);c.rotate(Math.PI*.5*i);
            const width=i%2?d:w,n=i%2?w:d;
            for(let j=0;j<width;j++)box(c,j-width/2+.5,-n/2+.06,.95,.25,.04,j%3?'#52646a':'#5c7574');
            for(const side of [-1,1])lantern(c,side*(width/2-1.2),-n/2+.66);
            c.restore();
        }
    }
    function terrain(key){
        const townView=key==='town',scale=townView?24:78;
        const base=document.createElement('canvas');
        const pad=townView?16:0;
        base.width=(townView?100:room.width)*scale;base.height=(townView?72:room.height)*scale;
        const c=base.getContext('2d');
        c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
        c.translate(pad,townView?2:0);
        (townView?night:cavern)(c,MazeWorld.random('The Twin Bells'));
        return {base,scale,key,pad};
    }
    function bell(c,x,z,color,r,lit,t){
        c.save();c.translate(x,z);c.scale(r,r);
        glow(c,0,-.38,2.55,color+(lit?'7f':'47'));
        ring(c,0,0,1.19+.1*Math.sin(t*3),color+'af',.04);
        ellipse(c,0,.26,.79,.38,'#0f2226');
        path(c,[-.75,.18,-.75,-1.02,.75,-1.02,.75,.18],'#0c2432',.28);
        path(c,[-.72,.08,-.72,-1.06,.72,-1.06,.72,.08],lit?color:'#ba8b50',.14);
        ellipse(c,0,.04,.14,.18,'#ed9043');
        path(c,[0,-.92,-.34,-.75,-.42,-.18,-.56,-.08,-.56,0,.56,0,.56,-.08,.42,-.18,.34,-.75],lit?color:gold);
        path(c,[.26,-.72,.34,-.24,-.43,-.24,-.49,-.09,.48,-.09],'#5733216b');
        path(c,[-.18,-.63,-.22,-.33],'#ffffd7',.1);c.restore();
    }
    function ranger(c,x,z,r,i,p,t,moving){
        c.save();c.translate(x,z);c.scale(r,r);
        const color=team[i],dark=i?'#9a3f27':'#11766e';
        ellipse(c,0,.25,.91,.31,'#001622b8');
        if(!p.hp)c.rotate(-1.16);
        if(p.shield)ring(c,0,-.36,1.05,'#fff8dc',.07);
        const gait=moving?Math.sin(t*18):0;
        for(const side of [-1,1])ellipse(c,side*.26,.22+gait*side*.12,.21,.15,'#151c29');
        c.translate(0,-Math.abs(gait)*.1);
        path(c,[-.71,.14,-.4,-.65,.4,-.65,.71,.14,.26,.03,0,.21,-.31,.05],'#061922',.15);
        path(c,[-.71,.14,-.4,-.65,.4,-.65,.71,.14,.26,.03,0,.21,-.31,.05],dark);
        path(c,[0,-.77,.15,.03,.56,.09,.35,-.81],color);
        path(c,[-.53,-.8,-.61,-1.35,0,-1.91,.62,-1.32,.61,-.73,.14,-.44,-.34,-.52],'#101e28',.18);
        path(c,[-.57,-.73,-.62,-1.36,0,-1.91,.62,-1.32,.61,-.73,.14,-.44,-.34,-.52],color);
        path(c,[0,-1.89,-.14,-1.28,.53,-.77,.58,-1.31],dark);
        ellipse(c,0,-.94,.49,.38,'#0a2231');
        for(const side of [-1,1])ellipse(c,side*.17,-.95,.068,.129,p.hp?'#ffffd4':'#aa5250');
        path(c,[-.39,-.57,.03,-.46,.45,-.62],'#fff1bb',.09);
        c.restore();
    }
    function sentinel(c,x,z,r,e,t){
        c.save();c.translate(x,z);c.scale(r,r);
        const wind=e.tell?1-e.tell*1.25:0;
        ellipse(c,0,.35,1.14,.48,'#0a1a25b0');glow(c,0,-.58,2,'#ff725244');
        for(const side of [-1,1]){
            c.save();c.scale(side,1);
            box(c,.4,.19,.47,.55,.13,'#1b1a32');
            c.translate(.84,-.3-wind*.52);c.rotate(.36-wind);
            box(c,0,0,.58,.87,.17,'#251c31');box(c,0,-.12,.51,.64,.11,'#965550');
            box(c,0,-.31,.54,.12,.04,'#ffb975');c.restore();
        }
        c.translate(0,Math.sin(t*4)*.04);
        path(c,[-.72,-1.12,-.41,-1.57,0,-1.8,.55,-1.43,.71,-.77,.47,.14,0,.32,-.56,-.01],'#301f33');
        path(c,[-.71,-1.11,-.41,-1.57,0,-1.8,.55,-1.43,.71,-.77,0,-.46],'#9b5354');
        path(c,[0,-1.77,-.12,-1.12,.71,-.79,.46,-1.46],'#d77a55');
        path(c,[-.52,-.86,0,-.6,.52,-.86,0,-.38],'#26152a');
        path(c,[-.29,-.77,0,-.68,.31,-.77,0,-.51],e.tell?'#fffacc':'#ff7756');
        for(const side of [-1,1])ellipse(c,side*.19,-.7,.08,.11,e.tell?'#fffacc':'#ff9474');
        for(const side of [-1,1])path(c,[side*.48,-1.11,side*1.01,-1.71,side*.78,-.86,side*.46,-.74],'#ffc374');
        c.restore();
    }
    function bind(canvas){
        const c=canvas.getContext('2d',{alpha:false}),reduced=matchMedia('(prefers-reduced-motion: reduce)');
        let map,old,backdrop;
        function background(key,ox,oz,scale){
            // Cache the village at display resolution too. The two clients
            // should only composite moving pieces while the camera is still.
            if(backdrop?.key===key&&backdrop.x===ox&&backdrop.z===oz&&backdrop.scale===scale){
                c.drawImage(backdrop.image,0,0,w,h);
                return;
            }
            const image=backdrop?.image||document.createElement('canvas');
            if(image.width!==canvas.width)image.width=canvas.width;
            if(image.height!==canvas.height)image.height=canvas.height;
            const paint=image.getContext('2d',{alpha:false});
            paint.setTransform(pixel,0,0,pixel,0,0);
            paint.fillStyle=key==='town'?'#0e2a2e':'#0a1822';
            paint.fillRect(0,0,w,h);
            const k=scale/map.scale;
            paint.drawImage(map.base,ox-map.pad*scale,oz-(key==='town'?2:0)*scale,map.base.width*k,map.base.height*k);
            const shade=paint.createRadialGradient(w*.5,h*.46,h*.31,w*.5,h*.46,w*.67);
            shade.addColorStop(0,'#05132100');shade.addColorStop(1,'#051321e6');
            paint.fillStyle=shade;paint.fillRect(0,0,w,h);
            backdrop={key,x:ox,z:oz,scale,image};c.drawImage(image,0,0,w,h);
        }
        let w=0,h=0,pixel=1;
        function resize(){
            backdrop=null;pixel=Math.min(2,window.devicePixelRatio||1);
            w=canvas.clientWidth;h=canvas.clientHeight;
            canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel);
            c.setTransform(pixel,0,0,pixel,0,0);
            c.lineCap='round';c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
        }
        function draw(s){
            if(!w||!h)resize();
            const village=s.phase==='town',key=village?'town':'room';
            if(map?.key!==key){map=terrain(key);old=null}
            const t=reduced.matches?0:s.tick/D.hz,players=s.players;
            const xs=players.map(p=>p.x),zs=players.map(p=>p.z);
            const x1=Math.min(11.5,...xs)-2.4,x2=Math.max(33.3,...xs)+2.4;
            const z1=Math.min(3.7,...zs)-1.6,z2=Math.max(33.4,...zs)+1.7;
            const scale=village?Math.min(w/(x2-x1),h/(z2-z1)):Math.min(w/20.7,h/14.52);
            const ox=w/2-scale*(village?(x1+x2)/2:10),oz=h/2-scale*(village?(z1+z2)/2:7);
            const X=p=>ox+p.x*scale,Z=p=>oz+p.z*scale;
            const size=Math.max(w<500?10:12,Math.min(20,scale*(village?.87:.45)));
            background(key,ox,oz,scale);
            if(!reduced.matches)for(let i=0;i<27;i++){
                const u=(i*.59531)%1,v=(i*.3821+1-t*.036%1)%1;
                c.globalAlpha=.4+.35*Math.sin(t*1.7+i*4);
                ellipse(c,u*w,v*h,1.6,1.3,i%2?gold:mint);
            }
            c.globalAlpha=1;
            function tag(p,text,color=gold,offset=-2.2){
                const f=w<520?11:13;
                c.font='650 '+f+'px system-ui,sans-serif';
                const width=c.measureText(text).width+14;
                const x=Math.max(width/2+2,Math.min(w-width/2-2,X(p)));
                const z=Math.min(h-13,Math.max(13,Z(p)+size*offset));
                box(c,x,z,width,f+8,5,'#07141bee');
                c.fillStyle=color;c.fillText(text,x,z-.5);
            }
            if(village){
                const p=town.passage,x=X(p),z=Z(p),lit=!s.bells.includes(-1),ink=lit?mint:'#92b2be';
                glow(c,x,z,size*2.8,ink+'67');
                ellipse(c,x,z,size*1.6,size*1.08,'#1b2835');
                ring(c,x,z,size*1.22,ink,size*.16);
                ring(c,x,z,size*.84,ink+'c0',size*.05);
                for(let j=0;j<6;j++){
                    const a=t*.83+j*Math.PI/3;
                    ellipse(c,x+size*Math.cos(a),z+size*Math.sin(a),size*.11,size*.14,ink);
                }
                tag(p,lit?'Passage  '+s.votes.filter(Boolean).length+'/2':'Passage',ink,-2.31);
                town.bells.forEach((q,i)=>{
                    const id=s.bells[i],color=team[id<0?i:id];
                    bell(c,X(q),Z(q),color,size,id!==-1,t);
                    tag(q,id===-1?(i?'East bell':'West bell'):(id?'Amber':'Jade')+' ✓',color);
                });
            }else {
                const {lure,winch,chest,door,line}=room;
                const e=s.enemy,called=e.lureBy>=0,ready=called&&e.x<=line;
                c.save();c.setLineDash([6,7]);
                path(c,[ox+line*scale,oz,ox+line*scale,oz+14*scale],ready?mint:'#9fe6d38c',2);
                if(called)path(c,[X(e),Z(e),X(players[e.lureBy]),Z(players[e.lureBy])],team[e.lureBy],1.6);
                c.restore();
                if(!s.doorOpen){
                    const x=X(door),z=Z(door);
                    for(const side of [-1,0,1])path(c,[x+side*.2*scale,z-1.5*scale,x+side*.2*scale,z+1.5*scale],ready?mint:'#bc7961',.12*scale);
                    for(const side of [-1,1])box(c,x,z+side*scale,.79*scale,.2*scale,2,gold);
                }else glow(c,X(door),Z(door),scale*1.6,'#69ffbd61');
                bell(c,X(lure),Z(lure),called?team[e.lureBy]:gold,size,called,t);
                tag(lure,called?Math.ceil(e.lure)+'s':w<450?'Lure':'Lure bell',called?team[e.lureBy]:gold);
                const a=X(winch),b=Z(winch),color=ready||s.doorOpen?mint:gold;
                glow(c,a,b,size*2.15,color+'50');
                ellipse(c,a,b,size*.82,size*.82,'#152230');ring(c,a,b,size*.6,color,2.1);
                path(c,[a,b,a+size*(s.doorOpen?.63:-.63),b-size*.74],color,4);
                if(!s.doorOpen)tag(winch,'Winch',color);
                const x=X(chest),z=Z(chest);
                glow(c,x,z,size*2.9,'#fcbd4a65');box(c,x,z,1.94*size,1.43*size,3,'#111929');
                box(c,x,z,1.72*size,1.17*size,3,'#a25930');
                box(c,x,z-(s.chestOpen?1.12:.35)*size,1.75*size,.58*size,2,gold);
                box(c,x,z+size*.13,.53*size,.43*size,2,gold);
                if(s.chestOpen)glow(c,x,z,size*2.55,'#ffffa5ec');
                tag(chest,'Chest',s.doorOpen?mint:gold);
                if(e.aim){
                    const r=scale*D.blast,x=X(e.aim),z=Z(e.aim);
                    ellipse(c,x,z,r,r,'#fe533d66');
                    ring(c,x,z,r,'#fc7055',2.2);
                    ring(c,x,z,r,'#ffdf95',4,tau*Math.max(.01,1-e.tell*1.5));
                }
                sentinel(c,X(e),Z(e),size*1.27,e,t);
            }
            const dx=xs[1]-xs[0],dz=zs[1]-zs[0],overlap=Math.hypot(dx,dz);
            players.forEach((p,i)=>{
                const last=old?.players[i],walking=last&&Math.hypot(p.x-last.x,p.z-last.z)>.002;
                const shift=Math.max(0,size*1.18-overlap*scale)*.5*(i?1:-1);
                if(!p.online)c.globalAlpha=.35;
                ranger(c,X(p)+shift*(overlap?dx/overlap:1),Z(p)+shift*(overlap?dz/overlap:0),size,i,p,t,walking);c.globalAlpha=1;
                if(!p.hp)tag(p,'Revive',team[i]);
            });
            old=s;
        }
        // A paused or won round needs no continuous redraws.
        const observer=new ResizeObserver(()=>{resize();if(old)draw(old)});
        observer.observe(canvas);
        return draw;
    }
    window.DuetArt={bind};
})(window.DuetWorld);
