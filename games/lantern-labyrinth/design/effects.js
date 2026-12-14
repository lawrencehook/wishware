/* The Hollow Bell · moving studies of weather, water, light and passage.
 * All dimensions are in the 360 × 240 logical canvas. Seeded strokes keep
 * the painted scenery still as the moving layers pass over it.
 */
(() => {
    'use strict';
    const {sin, cos, PI, floor} = Math, tau = 2 * PI;
    const sheets = window.effectConcepts = [];
    const frac = v => v - floor(v);
    const rand = i => frac(sin(i * 172.31 + 517.57) * 7993.231);
    const palettes = [
        '0a1625 18364b 367882 89e6c7 fff7ca',
        '1d1631 533560 c56876 ffb266 fff4bb',
        '11112e 303773 7163b4 e5a4ff fff4eb',
        '09182a 244364 6390aa 9cddff f7ffff',
        '1e1823 593339 b05237 ff9743 fff5ac',
        '112029 244844 739061 f0ce73 fffbd1'
    ].map(row => row.split(' ').map(s => '#'+s));

    function add(name,tag,description,palette,paint) {
        const seed = sheets.length+1;
        const id = 'effect-'+String(seed).padStart(2,'0');
        const [ink,shade,mist,light,sun] = palettes[palette];
        sheets.push({id,name,tag,description,draw(c,t=0) {
            c.save();
            c.lineCap='round';
            c.lineJoin='round';
            const R = n => rand(n + seed*71);
            function wash(top,bottom,...colors) {
                const g = c.createLinearGradient(0,top,0,bottom);
                colors.forEach((col,i) => g.addColorStop(i/(colors.length-1),col));
                return g;
            }
            function rect(x,y,w,h,col) {
                c.fillStyle=col; c.fillRect(x,y,w,h);
            }
            function disc(x,y,w,h,col,angle=0,stroke=0) {
                c.beginPath(); c.ellipse(x,y,w,h,angle,0,tau);
                if(stroke) { c.strokeStyle=col; c.lineWidth=stroke; c.stroke(); }
                else { c.fillStyle=col; c.fill(); }
            }
            function glow(x,y,r,col=light) {
                const g=c.createRadialGradient(x,y,0,x,y,r);
                g.addColorStop(0,col+'aa'); g.addColorStop(.32,col+'52'); g.addColorStop(1,col+'00');
                rect(x-r,y-r,r*2,r*2,g);
            }
            function path(d,col,w=0) {
                const p=new Path2D(d);
                if (w) { c.lineWidth=w; c.strokeStyle=col; c.stroke(p); }
                else { c.fillStyle=col; c.fill(p); }
            }
            function stroke(x,y,u,v,col,w=1) {
                c.beginPath(); c.moveTo(x,y); c.lineTo(u,v);
                c.strokeStyle=col; c.lineWidth=w; c.stroke();
            }
            function tree(x,y,h,col) {
                stroke(x,y,x,y-h,col,h*.034);
                for (let i=0;i<6;i++) {
                    const w=h*(.057+.021*i), top=y-h+i*h*.131;
                    path('M'+x+' '+top+'l'+w+' '+h*.255+'l-'+w+' -5l-'+w+' 6Z',col);
                }
            }
            function range(y,amplitude,col,wood=false) {
                const elev = x => y + amplitude*(sin(seed+x*.025+y)*.45+cos(x*.047+seed+y)*.17+R(x+y)*.17);
                let d='M-4 250';
                for(let x=-4;x<=364;x+=4) d+='L'+x+' '+elev(x);
                path(d+'L364 250Z',col);
                if (wood) for(let i=0;i<41;i++) {
                    const x=i*9;
                    tree(x,elev(x)+6,14+R(i+y)*36,col);
                }
            }
            function stars(count=60) {
                for(let i=0;i<count;i++) {
                    const x=R(i)*360,y=R(i+91)*155,r=.28+R(i+233)*.92;
                    disc(x,y,r,r,sun+'ad');
                    if(i%9===0) {
                        const h=3+2*sin(i+t*2);
                        stroke(x,y-h,x,y+h,sun,.85); stroke(x-h*.62,y,x+h*.62,y,sun,.85);
                    }
                }
            }
            function sky(x=246,y=89,r=26) {
                glow(x,y,98);
                disc(x,y,r,r,sun);
                for(let i=0;i<38;i++) disc(R(i)*415-25,50+R(i+111)*88,4+R(i+41)*51,R(i+3)*3.6,light+'19',-.06);
            }
            function water(y=158,x=180) {
                rect(0,y,360,241-y,wash(y,240,mist,shade,ink));
                stroke(0,y,360,y,light+'77',2);
                for(let i=0;i<95;i++) {
                    const z=R(i),v=y+z*(240-y),u=R(i+120)*360;
                    disc(u+sin(i+t)*6,v,3+17*R(i+7),.55+z*.6,i%2 ? ink+'40' : light+'35');
                    if(i%2===0) disc(x+(R(i+71)-.5)*(30+z*100),v,3+8*(1+cos(i+t*2)),.5+R(i+39),i%4?sun+'99':light+'ab');
                }
            }
            function frame() {
                path('M0 0H78L36 48L51 77L22 156L87 211L136 240H0ZM360 0H311L334 31L320 108L346 171L243 240H360Z',ink);
                path('M0 61L39 104L7 149L50 185L0 174ZM360 65L328 108L358 166ZM280 230L345 197L316 224Z',shade);
            }
            function motes(n=40,speed=.11,r=1.6) {
                for(let i=0;i<n;i++) {
                    const x=R(i)*360+sin(t+i)*9, y=240*(1-frac(R(55+i)+t*speed*(.35+R(i+90))));
                    const size=r*(.15+.85*sin(i+t)**2);
                    if(i%4===0) glow(x,y,size*9);
                    disc(x,y,size,size*1.24,sun);
                }
            }
            function arch() {
                path('M110 193V103Q110 40 180 23Q250 40 250 103V193',ink,21);
                path('M117 193V103Q117 50 180 32Q243 50 243 103V193',light,2);
                for(const x of [110,250]) for(const y of [100,161,186]) {
                    rect(x-15,y-5,30,9,shade); rect(x-15,y-5,30,1.5,light);
                }
                for(let j=0;j<4;j++) {
                    rect(80-j*17,191+j*11,200+j*34,12,ink);
                    rect(80-j*17,191+j*11,200+j*34,2,light+'86');
                }
            }
            rect(0,0,360,240,wash(0,164,ink,shade,mist));
            paint({t,R,ink,shade,mist,light,sun,rect,disc,stroke,path,glow,wash,range,tree,stars,sky,water,frame,arch,motes});
            const edge=c.createRadialGradient(180,115,74,180,115,222);
            edge.addColorStop(0,ink+'00'); edge.addColorStop(1,ink+'90');
            rect(0,0,360,240,edge);
            c.restore();
        }});
    }

    add('The Second Sky','Waygate','A deep star tunnel draws the eye through the threshold. Rings slip toward the vanishing point as the gate wakes.',2,
    ({t,range,stars,motes,disc,glow,arch,ink,shade,light,sun})=>{
        stars(); range(142,56,shade,true); range(185,30,ink);
        arch(); disc(180,118,59,74,ink); glow(180,113,89);
        for(let i=0;i<15;i++){
            const u=frac(i/15-t*.19), a=u*4+t*.5;
            const x=180+9*(1-u)*cos(a),y=113+12*(1-u)*sin(a);
            disc(x,y,u*56,u*77,light+'70',.12*sin(a),.7+u);
            disc(x+u*55*cos(a*6),y+u*76*sin(a*6),1.7,1.7,sun);
        }
        disc(180,113,8,8,sun); motes(31);
    });
    add('Lantern Rain','Refuge','Lanterns rise from the roofs after a rescue. Their reflections linger like a second village under the lake.',1,
    ({t,R,sky,range,path,rect,glow,water,ink,shade,sun,light})=>{
        sky(90,91,37); range(118,45,shade);
        for(let i=0;i<14;i++) {
            const x=i*29-12,y=118+24*R(i);
            path('M'+x+' 180V'+y+'l16 -19l15 18V180Z',ink);
            rect(x+10,y+3,5,11,light);rect(x+18,y+3,4,11,sun);
        }
        water(162,92);
        for(let i=0;i<21;i++){
            const x=R(i)*358+7*sin(t+i), y=153-180*frac(R(75+i)+t*.06),s=2+4*R(i+42);
            glow(x,y,s*4);rect(x-s,y-s*1.1,s*2,s*2.2,light);rect(x-s*.6,y-s,s*1.2,s*1.5,sun);rect(x-s*.7,y+s,s*1.4,2,shade);
        }
    });
    add('Opal Spring','Fountain','A split jet falls into a stone bowl. Rings expand from each landing point to make a healing spring easy to spot.',0,
    ({t,R,disc,glow,path,range,frame,ink,shade,mist,light,sun,wash})=>{
        range(122,60,shade,true); glow(180,98,104);
        path('M136 183L165 105L145 78H215L195 105L224 183Z',ink);
        disc(180,186,129,34,ink);disc(180,175,125,30,mist);disc(180,175,117,25,shade);
        disc(180,82,44,9,ink);disc(180,79,44,7,light);
        for(let i=-4;i<=4;i++){
            const x=180+i*20,y=178-10*cos(i*3),u=frac(t*.83+i*.39);
            path('M180 79Q'+x+' 4 '+x+' '+y,wash(52,181,sun,light,mist),2.5);
            for(let j=0;j<4;j++){
                const a=frac(u+j*.25);
                disc(180+(x-180)*(2*a-a*a),79*(1-a)**2+8*a*(1-a)+y*a*a,1.4,2.8,sun);
            }
            disc(x,y,u*21,u*5,light+'bd',0,1.6-u);
        }
        frame();
    });
    add('Glacier Hymn','Aurora','Ribbons of green fire follow a slow chord. The brightest band marks the pass home.',0,
    ({t,stars,range,water,wash,stroke,ink,shade,light,mist})=>{
        stars(101);
        for(let j=0;j<2;j++)for(let x=-4;x<365;x+=3){
            const y=83+j*37+26*sin(x*.021+t*.72+j)+12*cos(x*.045-t*.51);
            stroke(x,y,x+22,y-90,wash(y-90,y,light+'00',light+'1e',j?'#a38eff8b':light+'a4'),3);
        }
        range(144,87,shade);range(175,40,ink);water(177,207);
    });
    add('Windfall','Leaves','A long gust lifts the orchard canopy. Follow the copper stream to the old road.',4,
    ({t,R,sky,range,disc,path,tree,ink,shade,mist,light,sun})=>{
        sky(228,78,40);range(155,43,shade,true);range(187,29,ink);
        path('M19 240Q75 136 7 24L25 0Q61 71 141 16L73 94L87 146L110 240Z',ink);
        for(let i=0;i<48;i++)disc(R(i)*186-32,R(i+67)*75-26,35,15,i%3?shade:mist,-.33);
        for(let i=0;i<65;i++){
            const x=420*frac(R(i)+t*(.08+.12*R(i+4)))-30,y=48+R(i+63)*134+29*cos(x*.022+i*.29+t);
            disc(x,y,2+5*R(i),.6+2*sin(t*3+i)**2,i%3?light:sun,i+t*1.6);
        }
    });
    add('The Quiet Flood','Rain','Warm window light trembles beneath a curtain of slanting rain. Each raindrop makes a tiny silver ring.',3,
    ({t,R,range,water,glow,rect,path,disc,stroke,ink,shade,light})=>{
        range(128,74,shade,true);range(153,31,ink);
        path('M93 158V85H71L127 36L189 85H166V158Z',ink);
        rect(115,93,25,39,'#ffe19e');rect(126,93,3,39,ink);rect(115,108,25,3,ink);glow(126,116,51,'#ffad50');
        water(157,126);
        for(let i=0;i<98;i++){
            const x=R(i)*410-20,u=frac(R(i+120)+t*(.62+R(i+5)));
            stroke(x-u*34,u*255-22,x-u*34-4,u*255,light+'77',.8);
            if(i<24)disc(x,166+R(i+45)*66,u*13,u*3,light+'93',0,1.3-u);
        }
    });
    add('Every Bell Answers','Resonance','One peal sends gold arcs across the mountains. Each ridge answers a breath later.',5,
    ({t,sky,range,disc,path,stroke,glow,shade,ink,sun,light})=>{
        sky(180,90,46); range(125,66,shade);range(180,62,ink,true);
        for(let i=0;i<6;i++) {const r=24+170*frac(t*.2+i/6);disc(180,96,r,r*.66,light+'96',0,2-r/120);}
        stroke(180,0,180,61,ink,9);path('M141 112Q159 100 157 78Q180 37 203 78Q201 100 219 112Z',ink);
        disc(180,112,39,6,light); disc(180+11*sin(3*t),119,7,8,ink);glow(180,133,40);
    });
    add('Reef of Stars','Submerged','Underwater sunlight splinters into wandering lattices across the sand. Air bubbles highlight the ascent.',0,
    ({t,R,wash,path,disc,rect,range,frame,light,shade,ink})=>{
        rect(0,0,360,240,wash(0,220,light,shade,ink));
        for(let i=0;i<7;i++)path('M'+(i*62+18*sin(t+i))+' -5l-140 232l91 -14l69 -218Z',light+'22');
        for(let i=0;i<12;i++)path('M-30 '+(113+i*11)+'q45 '+(cos(i+t)*20)+' 83 0t82 0t82 0t82 0t82 0',light+'48',1.6);
        for(let i=0;i<31;i++){const r=1+R(i+3)*4;disc(R(i)*310+24+sin(i+t*2)*8,240*frac(R(i+9)-t*.13),r,r,light+'bc',0,1);}
        frame();
    });
    add('The Broken Hour','Waygate','A broken clock face opens over a starless gulf. Its two hands converge at the next crossing.',4,
    ({t,stars,range,disc,stroke,glow,light,ink,shade,sun})=>{
        stars();range(161,108,shade);range(202,43,ink);glow(180,112,119);
        disc(180,112,77,77,ink);disc(180,112,75,75,light,0,2);
        for(let i=0;i<48;i++){
            const a=t*.21+i*tau/48,r=85+sin(t+i)*4;
            stroke(180+r*cos(a),112+r*sin(a),180+(r-i%4-5)*cos(a),112+(r-i%4-5)*sin(a),i%4?light:sun,i%4?1:5);
        }
        for(const a of [t,-t*.4])stroke(180,112,180+63*cos(a),112+63*sin(a),sun,2);
        glow(180,112,26);disc(180,112,5,5,sun);
    });
    add('Pearl Drift','Snow','Flakes cross in three layers at different speeds. The dark pines hold the silhouette of a mountain path.',3,
    ({t,R,sky,range,tree,disc,path,light,sun,ink,shade})=>{
        sky(257,76,33);range(142,76,shade,true);
        path('M0 178Q112 139 360 163V240H0Z',light);path('M0 197Q205 144 360 205V240H0Z',sun);
        [6,58,98,298,341].forEach((x,i)=>tree(x,211,74+97*R(i),ink));
        for(let i=0;i<101;i++){const k=i%3+1;disc(R(i)*400-20+sin(i+t)*15,250*frac(R(i+122)+t*.054*k),k,k,sun+'bb');}
    });
    add('Moth Orchard','Glow','Seeds of light drift between black trunks. Pairs blink in time near hidden paths.',5,
    ({t,R,range,stroke,disc,glow,shade,ink,light,sun})=>{
        range(112,50,shade,true);
        for(let i=0;i<23;i++){const x=R(i)*400;stroke(x,220,x-35,0,i%2?ink:shade,3+R(i+91)*17);}
        range(202,45,ink);
        for(let i=0;i<42;i++){
            const x=R(i)*360+sin(i+t*.92)*22,y=R(i+57)*151+54+cos(i+t)*15,r=.3+sin(i+t*1.4)**4*2.5;
            glow(x,y,r*11);disc(x,y,r,r,sun);disc(x+4,y-2,r*.56,r*.56,light);
        }
    });
    add('Water Stair','Cascade','Water slips down broad stone shelves, catching the light on each lip. The dry side offers a route up.',3,
    ({t,R,range,rect,disc,stroke,water,frame,wash,shade,ink,light,sun})=>{
        range(84,67,shade,true);
        for(let i=0;i<3;i++){
            const x=95+i*32,y=51+i*48;
            rect(0,y,360,54,ink);rect(x,y,99,56,wash(y,y+55,light,shade));rect(x-17,y,133,5,sun);
            for(let j=0;j<18;j++){const u=frac(R(j)+t*.94),a=x+96*R(j+3);stroke(a,y+41*u,a,y+11+41*u,light,2);disc(a,y+48,5,2+R(j)*6,light+'99');}
        }
        water(197,202);frame();
    });
    add('The Sunken Sun','Eclipse','A dark disk moves across the sun, exposing a molten corona and the silhouettes of ruined towers.',4,
    ({t,R,glow,disc,stroke,rect,range,ink,shade,light,sun})=>{
        glow(180,93,150);
        for(let i=0;i<83;i++){const a=i*tau/83,r=66+R(i)*9+sin(i+t*2)*6;stroke(180+50*cos(a),93+50*sin(a),180+r*cos(a),93+r*sin(a),light+'93',2);}
        disc(180,93,59,59,sun);disc(180+16*cos(t*.63),93,57,57,ink);
        range(182,42,shade);for(let i=0;i<17;i++)rect(360*R(i),115+74*R(i+49),R(i+16)*25,120,ink);
        range(202,28,ink);
    });
    add('Mirror Bloom','Waygate','Veils of petals rotate in opposite directions. The aperture widens into a clear view of dawn.',1,
    ({t,disc,sky,glow,range,arch,ink,shade,light,sun})=>{
        sky(180,113,32);range(172,43,shade);range(206,76,ink);arch();
        for(let j=0;j<2;j++)for(let i=0;i<10;i++){
            const a=tau*i/10+t*(j?.35:-.24),r=41+10*sin(t)+j*10;
            disc(180+r*cos(a),112+r*sin(a),26,8,j?light+'9c':sun+'b7',a+.66);
        }
        glow(180,112,62);
    });
    add('Through the Rafters','Sunbeams','Daylight pours between weathered rafters. Dust suspended in each shaft reveals the changing draft.',5,
    ({t,R,rect,stroke,path,wash,disc,ink,shade,sun,light})=>{
        for(let i=0;i<8;i++)rect(i*54,0,18,240,ink);
        for(let i=0;i<4;i++)rect(0,150+i*25,360,5,shade);
        for(let i=0;i<3;i++){
            const x=145+86*i;
            path('M'+x+' 0l-141 240h83l91 -240Z',wash(0,240,sun+'b5',light+'12'));
            for(let j=0;j<28;j++){const y=240*frac(R(j+i*23)+t*.045);disc(x-y*.49+R(j+15)*36+sin(t+j)*5,y,1,1,sun);}
        }
        stroke(0,0,360,28,ink,37);stroke(36,0,140,91,ink,16);
    });
    add('Drift Cinema','Mist','Low fog travels through a chain of ravines. Peaks appear and disappear without hiding the near trail.',2,
    ({t,R,sky,range,disc,ink,shade,mist,light})=>{
        sky(235,71,29);
        for(let i=0;i<3;i++){
            range(117+48*i,105,[mist,shade,ink][i]);
            for(let j=0;j<19;j++)disc(594*frac(R(j+i*23)+t*.023*(i+1))-117,126+i*46+R(j)*21,100,4+R(j+7)*13,light+'12',-.06);
        }
    });
    add('Skyfish','Migration','A silver shoal ripples across the clouds, diving toward the next place of shelter.',3,
    ({t,sky,range,path,stroke,disc,ink,shade,sun,light})=>{
        sky(111,70,36);range(148,57,shade);range(193,62,ink,true);
        for(let i=0;i<17;i++){
            const x=426*frac(i*.382+t*.085)-34,y=83+26*sin(x*.021+t)+19*cos(i*9),r=4+i%5;
            disc(x,y,r*1.6,r*.52,sun);
            path('M'+(x-r)+' '+y+'l-'+r+' -5v10Z',light);
            stroke(x,y,x-4,y+9*cos(i+t*4),sun,2);
        }
    });
    add('Chimney Gold','Smoke','Smoke unfurls from the forge as sparks rise from the flue. This plume marks a busy workshop from the square.',4,
    ({t,stars,disc,rect,path,glow,motes,shade,ink,light})=>{
        stars();
        for(let i=0;i<32;i++){
            const u=frac(i/32+t*.185),r=8+34*u;
            disc(160+u*94+sin(t-u*8)*13,140-191*u,r,r*.73,shade+'ad');
        }
        path('M0 214L134 137L270 216L331 171L360 191V240H0Z',ink);
        rect(136,123,45,75,ink);rect(132,113,53,16,shade);rect(132,113,53,3,light);
        glow(159,108,48);motes(38,.18,1.4);
    });
    add('Starfall Basin','Meteor shower','Long streaks of starlight cross a violet bay. Their point of impact offers a short-lived destination.',2,
    ({t,R,stars,range,water,stroke,disc,glow,sun,light,ink,shade})=>{
        stars(132);range(141,51,shade);range(168,32,ink);water(174,162);
        for(let i=0;i<8;i++){
            const u=frac(t*.42+R(i)),x=R(i+45)*300+112-u*176,y=-68+u*235;
            stroke(x,y,x+40,y-53,light+'99',1.6);disc(x,y,1.9,1.9,sun);glow(x,y,14);
        }
    });
    add('Ink Door','Waygate','A dark curtain tears along a winding seam. Gold light at the edges hints at the room beyond.',5,
    ({t,arch,range,glow,stroke,path,ink,shade,light,sun})=>{
        range(128,37,shade,true);range(197,36,ink);arch();
        path('M120 190V100Q120 57 180 37Q240 57 240 100V190Z',ink);
        for(let i=0;i<72;i++){
            const y=45+i*2,x=180+9*sin(y*.085+t)*sin(i*PI/72),r=sin(i*PI/72)*(21+14*cos(t*1.5));
            stroke(x-r,y,x+r,y,light,2.4);stroke(x-r,y,x-r+2,y,sun,2.5);stroke(x+r,y,x+r+2,y,sun,2.5);
        }
        glow(180,123,67);
    });
    add('Honey Tide','Surf','Bands of luminous foam curl around the rocks and slip back into the orange sea.',1,
    ({t,R,sky,range,water,path,disc,shade,ink,sun,light})=>{
        sky(173,92,47);range(123,32,shade);water(134,173);
        for(let i=0;i<4;i++){
            const u=frac(t*.24+i/4);
            path('M-10 '+(146+112*u)+'q40 -30 88 -6t94 -6t101 3t103 0',sun+'af',1+u*4);
        }
        for(let i=0;i<27;i++)disc(R(i)*401-28,212+R(i+5)*41,11+26*R(i+17),11,ink,-.3);
    });
    add('Cloud Shepherd','Wind','Long streamers flutter from a summit shrine. Their changing angle shows the direction of the mountain wind.',0,
    ({t,sky,range,stroke,path,shade,ink,sun,light})=>{
        sky(249,86,31);range(143,75,shade);range(202,65,ink);
        for(let i=0;i<3;i++){
            const x=64+i*43,y=41+i*22;
            stroke(x,y,x,237,ink,6);
            let d='M'+x+' '+y;
            for(let j=1;j<39;j++)d+='L'+(x+j*4)+' '+(y+9*sin(j*.32-t*4+i)*j/28+j*.44);
            path(d,['#fbb883',light,sun][i],8-i);
        }
    });
    add('Ashen River','Lava','Cracks in the cooling crust slide downstream around dark islands. The molten current lights the cavern from below.',4,
    ({t,R,rect,disc,path,glow,wash,range,motes,frame,shade,ink,light,sun})=>{
        range(92,66,shade);range(119,36,ink);glow(180,123,105);
        path('M160 115H206Q180 144 278 172Q330 201 347 240H43Q214 188 160 115Z',wash(113,240,sun,light,'#d34827'));
        for(let i=0;i<48;i++){
            const u=frac(R(i)+t*.18);
            disc(185+u*22+(R(i+73)-.5)*(30+154*u*u),118+127*u,3+u*23,.8+u*5,shade,.18);
        }
        frame();motes(39,.16,1.8);
    });
    add('At the Last Light','Nightfall','The final rays recede from the mountains as the path lights come on, one by one.',2,
    ({t,sky,stars,range,glow,path,disc,rect,shade,ink,sun,light})=>{
        const phase=.5+.5*cos(t*.68);
        stars();sky(251,68+phase*108,24);range(123,79,shade);range(163,55,ink,true);
        path('M155 157Q270 179 194 205L119 240H254Q309 174 155 157Z',shade);
        rect(0,0,360,240,'rgba(10,13,35,'+phase*.53+')');
        for(let i=0;i<7;i++) {
            const x=157+83*sin(i*.51)-i*5,y=162+i*13,r=2+i*.67;
            rect(x-1,y-r*4,2,r*4,ink);
            if(phase>.08*i){glow(x,y-r*4,r*6);disc(x,y-r*4,r*.55,r, sun);}
        }
    });
})();
