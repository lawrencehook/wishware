/* A kingfisher in the northern spillway. The two wall fittings belong
   only to the first Twin Moons floor. A rescued bird follows the ranger
   home for this visit to the game, without joining a combat or save. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./heritage-town'));
    else root.Kingfisher=factory(root.HeritageTown);
})(globalThis,function(Town){
    'use strict';
    const cell=3.2, pi=Math.PI, sides=[-1,1];
    const tread={x:.746,z:1.82};
    const ink=0x13213b,slate=0x254061,iron=0x385d67,patina=0x27877b,azure=0x0989da,
        teal=0x13b9af,sky=0x62edeb,deep=0x185788,cream=0xffedcd,light=0xffdf79,
        brass=0xec9c42,copper=0xab5a35,red=0xdc4b37,orange=0xf2862c,eye=0x100f21;
    const d2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
    const clamp=t=>Math.min(1,Math.max(0,t));
    const smooth=t=>{const v=clamp(t);return v*v*(3-2*v)};
    const arc=t=>Math.sin(pi*clamp(t));
    function pan(origin,player,yaw){
        const x=origin.x-player.x,z=origin.z-player.z;
        return (x*Math.cos(yaw)-z*Math.sin(yaw))/Math.max(1,Math.hypot(x,z));
    }
    function call(score,origin,player,yaw,phrase,reply){
        if(score)score.cue('kingfisher',pan(origin,player,yaw),phrase,reply&&pan(reply,player,yaw));
    }

    // Keep the back flush with the actual collision contour, rather than
    // stamping a grille on a rounded grid cell. Local +Z points into the lane.
    function wall(maze,x,z){
        let nearest=null,best=1;
        for(const loop of maze.grid.contours)for(let i=0;i<loop.length;i++){
            const [a,b]=loop[i],[u,v]=loop[(i+1)%loop.length];
            const length=Math.hypot(u-a,v-b);
            const cx=(a+u)*.5,cz=(b+v)*.5,d=(cx-x)**2+(cz-z)**2;
            if(d>=best||length*cell<3||u<=a)continue;
            const angle=Math.atan2(b-v,u-a);
            nearest={x:cx*cell,z:cz*cell,dx:(u-a)/length,dz:(v-b)/length,angle};
            best=d;
        }
        return nearest;
    }
    function at(wall,u,lift){
        return {x:wall.x+u*wall.dx-lift*wall.dz,z:wall.z+u*wall.dz+lift*wall.dx};
    }

    // A dark sword-shaped bill, short tail, blue cheek line and orange
    // flanks distinguish the fledgling from the rounder bird at the well.
    // The wings fold down along the back and open about both shoulders.
    function plumage(T,world,art){
        const {dab,panel,strut}=art;
        const bird=new T.Group();
        bird.name='Kingfisher';
        world.add(bird);
        dab('orb',orange,0,.158,.003,.224,.254,.29,-.33);
        dab('orb',deep,0,.193,-.066,.222,.208,.272,-.45);
        dab('orb',teal,0,.231,-.069,.175,.134,.273,-.47);
        dab('orb',cream,0,.239,.095,.149,.145,.119,-.48);
        for(const s of sides){
            dab('leaf',azure,s*.042,.119,-.179,.093,.067,.218,-.24,s*-.14);
            dab('leaf',sky,s*.031,.132,-.172,.034,.063,.19,-.24,s*-.14);
            strut(red,s*.047,.073,-.015,s*.057,.013,.004,.021);
            for(const d of sides)
                strut(orange,s*.053,.014,.004,s*.058+d*.023,.011,.057,.012);
        }
        const body=art.cast(bird,'Kingfisher · Breast',0,0,0,true);
        const wings=[];
        for(const s of sides){
            dab('orb',deep,s*.006,-.054,-.073,.054,.155,.232,-.485);
            for(let i=0;i<6;i++){
                const x=s*(.009+.004*i),y=-.14+i*.025,z=-.052-i*.018;
                const tip=[x,y-.031,z-.104-.013*i];
                panel(i%2?deep:slate,[x,y+.005,z],[x,y-.04,z+.018],tip,[x,y-.007,z-.103]);
                panel(i===5?sky:azure,[x+s*.004,y-.007,z-.039],tip,[x+s*.004,y-.015,z-.082]);
            }
            dab('orb',teal,s*.021,-.02,-.055,.042,.121,.182,-.42);
            for(let i=0;i<4;i++){
                dab('leaf',i%2?sky:cream,s*.041,-.012-i*.013,-.009-i*.032,.014,.014,.027,-.152);
            }
            wings.push(art.cast(body,'Kingfisher · Wing',s*.088,.204,.023,true));
        }
        dab('orb',teal,0,.004,-.011,.235,.197,.237);
        dab('orb',orange,0,-.017,.041,.239,.15,.165);
        dab('orb',deep,0,.054,-.014,.239,.125,.229);
        const tip=[0,-.008,.309],top=[0,.024,.108],bottom=[0,-.036,.11];
        for(const s of sides){
            // The white neck slash and eye mask remain distinct in profile.
            dab('leaf',cream,s*.086,-.036,-.05,.069,.068,.125,.49,-s*.24);
            dab('orb',ink,s*.085,.007,.054,.075,.059,.147,-.024,s*-.18);
            dab('leaf',sky,s*.103,.041,.013,.035,.027,.13,.083,-s*.13);
            // A tapered upper bill with a warm lower mandible.
            const corner=[s*.035,-.011,.096];
            panel(eye,corner,tip,top);
            panel(s<0?copper:red,corner,tip,bottom);
            panel(slate,top,tip,[s*.017,.016,.11]);
            for(let i=0;i<4;i++){
                const angle=.14+i*.295;
                dab('leaf',i%2?teal:sky,s*.093*Math.sin(angle),.094-i*.005,
                    -.013+.092*Math.cos(angle),.028,.029,.053,.07,s*angle);
            }
            dab('box',eye,s*.118,.007,.058,.012,.009,.049,-.04);
        }
        // Only the final six ellipsoids vanish for a blink. The closed
        // lids are already painted into the mask behind them.
        const iris=new T.SphereGeometry(.5,7,5);
        for(const s of sides){
            dab(iris,brass,s*.11,.008,.058,.031,.068,.064);
            dab(iris,eye,s*.119,.009,.06,.026,.058,.056);
            dab(iris,cream,s*.132,.019,.066,.011,.015,.013);
        }
        const head=art.cast(body,'Kingfisher · Face',0,.304,.067,true);
        const closed=head.geometry.index.count-6*iris.index.count;
        let blink=false;
        function pose(t,spread,look,nod,call,reduced){
            const beat=spread*Math.sin(43*t);
            const breathing=reduced?0:.019*Math.sin(4.29*t);
            body.scale.y=1+breathing+.061*call;
            body.rotation.x=nod*.18+spread*.323;
            head.rotation.y=look;
            head.rotation.x=nod-.34*call-.177*spread;
            head.rotation.z=-look*.24;
            const shut=!reduced&&Math.abs(t%3.73-.88)<.051;
            if(shut!==blink){
                head.geometry.setDrawRange(0,shut?closed:Infinity);
                blink=shut;
            }
            for(let i=0;i<2;i++){
                const s=i===0?-1:1;
                wings[i].rotation.set(.018+.14*spread,-s*(.028+1.29*spread),
                    s*(.03+.22*spread+beat*1.07),'ZXY');
            }
        }
        return {bird,pose};
    }

    // Flanges sit in the masonry. No part of the shut grille or its
    // counterweight reaches the ranger's .32 m collision margin.
    function fittings(art,world,wall,returnPipe){
        const {dab,box,ring,strut,panel}=art,mid=returnPipe?2.222:1.607;
        const radius=returnPipe?.512:.67,seat=returnPipe?1.958:1.221;
        function disc(color,r,z){
            dab('drum',color,0,mid,z,2*r,.016,2*r,pi/2);
        }
        function place(name){
            const m=art.cast(world,name,wall.x,0,wall.z,true);
            m.rotation.y=wall.angle;
            m.receiveShadow=false;
            return m;
        }
        disc(ink,radius+.092,.012);
        disc(patina,radius+.045,.023);
        disc(iron,radius-.01,.037);
        disc(copper,radius-.069,.052);
        disc(ink,radius-.123,.066);
        ring(brass,0,mid,.051,radius+.033,false,true);
        ring(teal,0,mid,.075,radius-.103,false,true);
        for(let i=0;i<12;i++){
            const a=i*pi/6,r=radius-.036;
            dab('bud',i%3?brass:light,r*Math.cos(a),mid+r*Math.sin(a),.075,.069,.069,.055);
        }
        const width=returnPipe?.62:.991;
        box(copper,0,seat-.051,.122,width,.102,.226);
        box(brass,0,seat-.022,.228,width+.041,.032,.036);
        // Mineral streaks break up the stone directly beneath each sill.
        for(let i=0;i<7;i++){
            const h=.14+.066*((3*i+1)%7);
            const x=(i-3)*.103;
            panel(i%3?iron:patina,[x-.039,mid-radius,.012],[x+.042,mid-radius,.012],
                [x+.06,mid-radius-h,.012]);
        }
        if(returnPipe)return {base:place('Kingfisher · Upper pipe')};
        for(const s of sides){
            box(ink,s*.525,1.926,.094,.113,1.53,.159);
            box(brass,s*.526,1.939,.18,.037,1.528,.03);
            box(iron,s*.526,2.675,.106,.174,.13,.192);
            box(patina,s*.526,1.134,.1,.174,.206,.18);
        }
        // Worn enamel hood and a blue feather stamped above the slot.
        box(iron,0,2.366,.121,1.082,.698,.17);
        box(deep,0,2.368,.212,.948,.579,.018);
        for(const y of [2.066,2.685])box(brass,0,y,.202,1.158,.067,.067);
        dab('leaf',teal,-.024,2.406,.228,.248,.47,.049,0,0,-.729);
        strut(cream,-.181,2.198,.248,.056,2.465,.248,.022);
        for(let i=0;i<3;i++){
            const y=2.308+.059*i;
            strut(sky,-.102+.053*i,y,.247,-.03+.057*i,y+.018,.247,.016);
        }
        // A rod slides behind the sleeve. The ring travels the same
        // distance as the bars in the opposite direction.
        box(copper,.746,2.432,.065,.312,1.004,.121);
        box(iron,.746,2.437,.192,.186,1,.057);
        box(brass,.746,1.969,.192,.222,.074,.081);
        for(const y of [2.133,2.325,2.517,2.709])
            box(patina,.746,y,.223,.106,.059,.023,0,0,pi/4);
        // A foot lever beside the walking line reaches the same release.
        // The brass tread sinks with the ring to reveal the enamel below.
        const {x:tx,z:tz}=tread;
        box(iron,tx,.98,.043,.102,1.93,.064);
        box(copper,tx,.98,.079,.035,1.93,.022);
        box(iron,tx,.014,.765,.103,.017,1.507);
        box(brass,tx,.024,.765,.034,.009,1.507);
        box(iron,tx,.013,tz,.783,.015,.724);
        box(brass,tx,.021,tz,.71,.012,.652);
        box(patina,tx,.029,tz,.635,.01,.588);
        dab('leaf',sky,tx,.036,tz,.203,.006,.493,0,.685);
        for(const side of sides)
            box(slate,tx+.239*side,.031,tz,.019,.011,.444);
        // Loose feathers on the paving lead the eye up to the blue bird.
        for(let i=0;i<2;i++){
            const x=-1.61+i*.948,z=1.43-i*.753;
            dab('leaf',teal,x,.019,z,.211,.023,.46,0,.711-i*1.57);
            dab('leaf',sky,x,.032,z,.027,.013,.469,0,.711-i*1.57);
        }
        const base=place('Kingfisher · Spillway');
        for(const x of [-.42,-.238,.255,.42]){
            box(slate,x,1.596,.224,.036,.744,.032);
            box(Math.abs(x)>.36?patina:brass,x-.009,1.596,.241,.011,.744,.01);
        }
        for(const y of [1.249,1.939]){
            box(iron,0,y,.221,.979,.082,.045);
            box(brass,0,y-.024,.244,.962,.011,.011);
            for(const s of sides)dab('bud',brass,s*.411,y,.246,.066,.066,.031);
        }
        const bars=place('Kingfisher · Grate');
        box(brass,.746,2.339,.134,.034,1.109,.042);
        dab('bud',red,.746,1.799,.134,.131,.136,.121);
        ring(light,.746,1.674,.161,.138);
        dab('leaf',red,.79,1.459,.155,.077,.262,.047,0,0,.363);
        box(copper,tx,.042,tz,.591,.006,.53);
        panel(light,[tx-.14,.047,tz-.119],[tx,.047,tz-.234],
            [tx+.14,.047,tz-.119],[tx,.047,tz+.199]);
        for(const s of sides)box(brass,tx+s*.234,.044,tz,.037,.009,.416);
        const pull=place('Kingfisher · Pull ring');
        return {base,bars,pull};
    }

    // Keep every part in the world tree so normal floor disposal owns
    // the shared pigment. The direct route creates no geometry.
    function painter(T){
        return Town.brush(T,new T.MeshLambertMaterial({vertexColors:true}));
    }
    function home(T,world){
        const pip=world.getObjectByName('Pip'),well=world.getObjectByName('Bellwick spring');
        if(!pip||!well)return null;
        const art=painter(T),{bird,pose}=plumage(T,world,art);
        art.finish();
        bird.position.copy(well.position);
        bird.position.x+=1.026;
        bird.position.z+=.169;
        bird.position.y=.875;
        const perch=-.072;
        bird.rotation.y=perch;
        let time=0,since=-Infinity;
        function answer(player,yaw,score){
            if(d2(pip.position,player)>=2.25**2||time-since<2.6)return;
            since=time;
            call(score,pip.position,player,yaw,'duet',bird.position);
        }
        function update(dt,player,yaw,reduced){
            time+=dt;
            bird.visible=d2(player,bird.position)<16**2;
            if(!bird.visible)return;
            const v=time-since;
            const response=arc(v/2.6),reply=arc((v-.5)/.313)+arc((v-.814)/.32);
            const t=reduced?0:time;
            // Pip sounds two notes first. The fledgling answers the third.
            const turn=Math.atan2(player.x-bird.position.x,player.z-bird.position.z)-perch;
            bird.rotation.y=perch+(reduced?0:response*Math.atan2(Math.sin(turn),Math.cos(turn)));
            bird.position.y=.875+(reduced?0:.102*reply);
            pose(t,reduced?0:.41*reply,.137*Math.sin(2*t),
                .215*Math.sin(1.48*t)+.076,reduced?0:reply,reduced);
        }
        return {answer,update,prompt(){return ''},rescue(){return false},view(){}};
    }

    function spillway(T,world,run,story){
        const gate=wall(run.maze,42.45,17.2),pipe=wall(run.maze,48,16.1);
        if(!gate||!pipe)return null;
        const a=at(gate,.069,.122),b=at(pipe,0,.218),pedal=at(gate,tread.x,tread.z);
        const angle=Math.atan2(b.x-a.x,b.z-a.z);
        const returned=!!story.rescued;
        let mouth,outlet,chick,painting,time=0,since=-1,leaving=-1,called=false;
        function raise(height){
            mouth.bars.position.y=height;
            mouth.pull.position.y=-height;
        }
        // Warm the metalwork, grate and plumage over three approach frames.
        // Jumping straight in or operating the release gets the whole scene.
        function install(immediate=true){
            if(!outlet){
                painting=painter(T);
                outlet=fittings(painting,world,pipe,true);
                if(!immediate){
                    outlet.base.visible=false;
                    return false;
                }
            }
            if(!mouth){
                mouth=fittings(painting,world,gate,false);
                if(!immediate&&!returned){
                    mouth.base.visible=mouth.bars.visible=mouth.pull.visible=false;
                    return false;
                }
            }
            if(!returned){
                chick=plumage(T,world,painting);
                chick.bird.position.set(a.x,1.221,a.z);
                chick.bird.rotation.y=gate.angle-pi/2;
                chick.bird.scale.set(.694,1.136,1.136);
            }else raise(.697);
            painting.finish();
            painting=null;
            mouth.base.visible=mouth.bars.visible=mouth.pull.visible=outlet.base.visible=true;
            return true;
        }
        function view(id){
            if(id!=='kingfisher')return;
            // Optional trial overrides can put a patrolling Wanderer on
            // either approach. Move the preview camera, never the patrol.
            for(const [side,lift] of [[-1.21,2.68],[-2.74,2.34],[2.74,2.34]]){
                const p=at(gate,side,lift);
                if(!run.canStand(p.x,p.z,.55)||!run.clearLine(p,a)||
                    run.enemies.some(e=>d2(e,p)<(e.notice+.36)**2))continue;
                if(!mouth||painting)install();
                return {...p,angle:Math.atan2(p.x-a.x-.076,p.z-a.z),pitch:-.038};
            }
        }
        function prompt(player){
            if(returned||(since>=0&&time-since>3)||
                (d2(player,a)>3.82**2&&d2(player,pedal)>3.82**2)||!run.clearLine(player,a))return '';
            return since<0?'F · Free the kingfisher':'Pip answers from the well.';
        }
        function rescue(player,yaw,score){
            if(!prompt(player))return false;
            if(since<0){
                if(!mouth||painting)install();
                // Helping is enough. Walking away before the flight ends
                // never costs the player a reunion.
                story.rescued=true;
                since=time;
                call(score,a,player,yaw,'lift');
            }
            return true;
        }
        function update(dt,player,yaw,reduced,score){
            if(!outlet&&(player.z>24*cell||player.x<37*cell||player.x>53*cell))return;
            time+=dt;
            const first=d2(player,a),last=d2(player,b);
            if(!mouth||painting){
                if(!outlet&&first>23**2&&last>17**2)return;
                if(!install(first<14**2||last<10**2))return;
            }
            const near=first<24**2;
            mouth.base.visible=mouth.bars.visible=mouth.pull.visible=near;
            outlet.base.visible=last<24**2;
            if(!chick)return;
            const {bird,pose}=chick;
            if(!near&&!outlet.base.visible){
                bird.visible=false;
                called=false;
                return;
            }
            const t=reduced?0:time;
            if(since<0){
                bird.visible=near;
                if(!near)return;
                if(!called&&first<13.8**2&&run.clearLine(player,a)){
                    call(score,a,player,yaw,'lost');
                    called=true;
                }
                // Listen, press against the grille, then tuck the wings.
                const hop=reduced?0:arc((time%3.1-.41)/.32);
                bird.position.y=1.221+.074*hop;
                pose(t,.063*hop,.078*Math.sin(4*t),.145*Math.sin(2.41*t),hop,reduced);
                return;
            }
            const age=time-since;
            const pull=reduced?1:smooth(age/.654);
            raise(.697*pull);
            // Crouch, hop onto the lip, bank along the arch. Follow the
            // flight by ear or leave the bird to find its own way back.
            const launch=reduced?1:clamp((age-.696)/.428);
            const u=reduced?1:clamp((age-1.653)/3.263);
            const glide=.541*u+.459*smooth(u);
            const beat=arc(launch),lift=arc(u);
            const turn=smooth((age-1.374)/.59);
            bird.scale.x=.694+.442*launch;
            // Move off the sill before yawing. Otherwise the trailing
            // primaries intersect the stone at takeoff.
            const push=smooth((age-1.303)/.5)*(1-smooth(u/.188));
            const reach=.105*launch+.447*push+.111*beat;
            const startX=a.x-reach*gate.dz,startZ=a.z+reach*gate.dx;
            bird.position.set(startX+(b.x-startX)*glide,1.221+.737*glide+1.196*lift+.138*beat+.273*push,
                startZ+(b.z-startZ)*glide+.415*lift);
            const landing=pipe.angle-1.483;
            const origin=gate.angle-pi/2;
            bird.rotation.y=reduced?landing:origin+(angle-origin)*turn+(landing-angle)*smooth((u-.782)/.218);
            if(u===1&&last<7**2&&leaving<0){
                leaving=time;
                call(score,b,player,yaw,'reply');
            }
            // Wait on the far lip for the ranger, then duck through the
            // upper opening. The wall itself hides the folded wings.
            const depart=leaving<0?0:clamp((time-leaving-.534)/.865);
            if(depart){
                if(!reduced){
                    bird.rotation.y=landing-(pi-1.483)*smooth(depart/.789);
                    bird.position.y+=.161*arc(depart);
                    bird.position.x+=.762*pipe.dz*smooth((depart-.411)/.589);
                    bird.position.z-=.762*pipe.dx*smooth((depart-.411)/.589);
                }
                if(depart===1){
                    bird.visible=false;
                    chick=null;
                    return;
                }
            }
            bird.visible=d2(player,bird.position)>.34**2;
            const open=reduced?0:.285*beat+Math.min(1,lift*4+push*.368);
            const calling=reduced?0:arc((age-.997)/.4)+arc((depart-.025)/.465);
            pose(t,open,.123*Math.sin(t*3.2),.12*Math.sin(t*3.03),calling,reduced);
        }
        return {prompt,rescue,update,view,answer(){}};
    }
    function build(T,world,run,story){
        if(!Town?.brush||!story||!run||run.maze?.warehouse)return null;
        if(run.depth===0)return story.rescued?home(T,world):null;
        if(run.depth!==1||run.maze?.layoutId!=='layout-24'||!run.maze.grid?.contours)return null;
        return spillway(T,world,run,story);
    }
    return {build};
});
