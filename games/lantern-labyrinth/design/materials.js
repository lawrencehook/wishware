/* Two field books for Bellwick. Seed the pigment and brush marks by plate
   so a thumbnail and its full-size study always show the same specimen. */
(() => {
'use strict';
const vegetation = window.vegetationConcepts = [];
const walls = window.wallConcepts = [];
const {sin,cos,PI} = Math;
const night = '#101728', dawn = '#fff2c5';
const palettes = [
    '191933 503455 ab4460 f68e66 ffd58a', // embers
    '0a2230 15404b 218575 92de93 faffb3', // mint
    '1b1a38 453568 9562aa e39ed8 ffe5db', // lilac
    '101d35 214568 2984a1 8ae2da e9fbff', // frost
    '251d2b 5a3240 a55934 efad4c ffe9a0', // amber
    '10252a 2d4543 74875a b7ba66 f5e99a', // olive
    '201c31 4c4963 7a829e bcc6d6 fff8dc', // slate
    '241934 672c51 c44875 ff91a2 fff2b8'  // rose
].map(s=>s.split(' ').map(color=>'#'+color));

function plate(series, palette, name, tag, description, paint) {
    const botanical = series === vegetation;
    const number = series.length+1;
    const id=(botanical?'vegetation-':'wall-')+String(number).padStart(2,'0');
    series.push({id,name,tag,description,static:true,draw(c){
        let seed = number*7411 + 37;
        const r = (n=1) => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n;
        const [deep,shade,tone,light,sun]=palettes[palette];
        function repeat(n,fn){ for(let i=0;i<n;i++) fn(i); }
        function at(x,y,angle,scale,fn){
            c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,scale); fn(); c.restore();
        }
        function oval(x,y,w,h,col,rotation=0){
            c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,rotation,0,2*PI);c.fill();
        }
        function rect(x,y,w,h,col){ c.fillStyle=col;c.fillRect(x,y,w,h); }
        function path(data,col,edge,width=1){
            const p=new Path2D(data);
            if(col){c.fillStyle=col;c.fill(p);}
            if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p);}
        }
        function line(data,col=light,width=1){ path(data,null,col,width); }
        function gradient(y1,y2,...colors){
            const g=c.createLinearGradient(0,y1,0,y2);
            colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));
            return g;
        }
        function glow(x,y,rad,col=light){
            const g=c.createRadialGradient(x,y,0,x,y,rad);
            g.addColorStop(0,col+'9a');g.addColorStop(1,col+'00');oval(x,y,rad,rad,g);
        }
        function star(x,y,size,col=sun){
            at(x,y,0,size,()=>path('M0 -1L.14 -.15L.76 0L.14 .15L0 1L-.14 .15L-.76 0L-.14 -.15Z',col));
        }
        function leaf(x,y,a,s,col=light){
            at(x,y,a,s,()=>{
                path('M0 0Q-15 -13 0 -38Q16 -12 0 0',col);
                path('M0 0L0 -36Q16 -12 0 0',deep+'66');
                line('M0 0Q-1 -11 0 -28',sun+'88',.9);
            });
        }
        function tuft(x,y,k=1){
            repeat(10,()=>leaf(x+r(40*k)-20*k,y,(r(2)-1)*1.22,(.24+r(.8))*k,r()>.4?tone:shade));
        }
        function petals(x,y,count,length,width,col){
            repeat(count,i=>{
                const a=i*2*PI/count;
                oval(x+sin(a)*length*.72,y-cos(a)*length*.72,width,length,col,a);
            });
            oval(x,y,length*.42,length*.42,sun);
        }
        function bough(d,w=6){
            line(d,deep,w+3);line(d,tone,w);line(d,light+'b0',w*.27);
        }
        function glints(x,y,w,h,count,col=sun){
            repeat(count,i=>{
                const u=x+r(w),v=y+r(h);
                if(i%13===0)star(u,v,2+r(5),col);
                else oval(u,v,.5+r(1.5),.5+r(1.5),col+'b3');
            });
        }
        c.save(); c.lineCap='round';c.lineJoin='round';
        rect(0,0,360,240,gradient(0,220,shade,deep));
        if(botanical){
            glow(155,68,216,tone);
            // Distant forest washes and raking shafts of light.
            repeat(23,()=>at(r(410),0,r(.24)-.12,1,()=>rect(0,-50,4+r(20),312,deep+'41')));
            repeat(10,()=>at(r(390),0,.54,1,()=>rect(0,-110,2+r(42),330,sun+'08')));
            repeat(115,()=>oval(r(360),r(207),1+r(10),1+r(5),sun+'0c',r(5)));
            repeat(25,()=>oval(r(400)-20,216+r(22),22+r(61),15+r(24),r()>.5?shade:deep,r(.5)-.25));
            oval(180,215,150,18,night+'af');
        }
        paint({c,r,repeat,at,oval,rect,path,line,gradient,glow,star,leaf,tuft,petals,bough,glints,deep,shade,tone,light,sun});
        if(botanical){
            glints(8,15,334,178,28);
            repeat(18,()=>oval(r(360),211+r(29),2+r(18),.6+r(1.5),light+'45',r(.5)-.25));
        }
        // Scumbled pigment and a shared vignette.
        repeat(920,()=>rect(r(360),r(240),.6+r(3),.4+r(1.6),r()>.5?'#fff7dc13':'#05091e1b'));
        const vignette=c.createRadialGradient(180,115,80,180,115,222);
        vignette.addColorStop(0,'#070b1900');vignette.addColorStop(1,'#070b1985');
        rect(0,0,360,240,vignette);
        c.restore();
    }});
}
const plant=(...args)=>plate(vegetation,...args);
const wall=(...args)=>plate(walls,...args);

plant(0,'Sunfruit Arch','Orchard','Lantern pods ripen over the orchard path. A lit canopy marks the way back to Bellwick.',({r,repeat,path,line,oval,glow,light,sun,shade,tone,deep})=>{
    path('M22 218Q69 196 72 109Q79 57 145 52Q96 78 100 129Q112 207 153 219L90 207Z',shade);
    line('M48 216Q93 183 87 120T151 54Q247 16 306 73',deep,14);
    line('M67 191Q96 169 94 111T165 50',tone,5);
    repeat(145,()=>{let x=49+r(269),y=34+r(30)+((x-175)/31)**2;oval(x,y,7+r(25),3+r(10),[shade,tone,light][Math.floor(r(3))],r(1)-.5)});
    repeat(9,i=>{const x=120+i*21,y=96+r(72);line('M'+x+' 64v'+(y-64),shade,2);glow(x,y,26);oval(x,y,8,12,light);oval(x,y,3,10,sun)});
});
plant(3,'Choir Caps','Fungi','Blue gills brighten beneath broad caps. Layered shelves suggest a climb beside the underground stream.',({at,repeat,r,path,line,oval,sun,tone,glow,light,shade,tuft})=>{
    for(const [x,y,s,a] of [[216,216,.93,.32],[105,220,.5,-.37],[164,215,1.14,-.13],[264,221,.39,.35]])at(x,y,a,s,()=>{
        path('M-17 0Q-3 -50 -18 -92L14 -96Q4 -50 23 0Z',tone);
        glow(0,-92,68);oval(0,-96,66,19,light);
        repeat(21,i=>line('M0 -111Q'+(i-10)*4+' -94 '+(i-10)*6+' -86',sun,1.4));
        path('M-70 -97Q-12 -192 69 -97Q0 -120 -70 -97',shade,light,3);
        repeat(20,()=>{let u=r(78)-39;oval(u,-137+u*u/80+r(13),1+r(4),1+r(2),light)});
    });
    tuft(69,228,.81);tuft(211,232,.54);
});
plant(1,'Tideglass Fern','Undergrowth','Branching green fronds curl around fresh springs. The pale tips form a natural guide in dim passages.',({at,repeat,leaf,bough,line,light,tuft})=>{
    repeat(7,j=>at(180,214,(j-3)*.39,1.04-.071*Math.abs(j-3),()=>{
        bough('M0 0Q-36 -93 0 -160C20 -200 58 -157 28 -145Q14 -140 15 -159Q16 -169 25 -159',4);
        repeat(12,i=>{let u=i/14; for(const k of [-1,1])leaf(-64*u*(1-u),-13-i*10,k*.97+.32*u,.9-.046*i,light)});
    }));tuft(178,226,.56);
});
plant(2,'Rain Veil','Canopy','Water beads travel down hanging violet racemes. A narrow split in the curtain hides a side route.',({repeat,r,oval,line,glow,sun,light,shade,tone})=>{
    repeat(25,i=>{let x=i*15,y=78+r(100)+43*cos(i/4);line('M'+x+' -10V'+y,shade,2);
        for(let h=0;h<y;h+=7){let s=1-h/y;oval(x+sin(h)*5,h,3+s*6,6+s*8,h<y*.5?tone:light,sin(h)*.67)}
        glow(x,y+8,12);oval(x,y+9,2,4,sun);
    });
});
plant(4,'Brasswind','Meadow','Amber grain bends with the prevailing draft. A change in direction hints at a hidden opening.',({r,repeat,at,line,oval,light,tone,sun,deep})=>{
    repeat(68,i=>at(r(340)-39,245,.12+r(.5),i<32?.83+r(.34):.45+r(.47),()=>{
        line('M0 0Q28 -102 16 -156',tone,2);
        repeat(10,j=>oval(16+4*(j%2)-2,-131-j*4,3.2,8,i<32?light:sun,(j%2?1:-1)*.38));
        line('M16 -167L14 -187',sun,.8);line('M11 -55L-18 -102',deep,2);
    }));
});
plant(7,'Dusk Lotus','Aquatic','A single huge bloom opens above the flooded court. Its reflection makes a recognizable landmark from both banks.',({rect,oval,at,repeat,path,glow,glints,sun,tone,shade,light,deep})=>{
    rect(0,162,360,78,deep);oval(180,181,134,18,shade);glow(180,136,97);
    repeat(15,i=>at(180,168,(i-7)*.21,1.1-Math.abs(i-7)*.055,()=>{
        path('M0 0Q-47 -51 0 -126Q47 -46 0 0',i%2?tone:shade,light,2);
        path('M0 0Q-19 -42 0 -124L5 -32Z',light+'8c');
    }));
    repeat(9,i=>at(180,169,(i-4)*.35,.48,()=>path('M0 0Q-67 -83 0 -129Q63 -74 0 0',light,sun,2)));
    repeat(13,i=>oval(180+sin(i)*19,186+i*4,54-i*3,1.5,light+'92'));glints(71,155,210,30,31);
});
plant(5,'Pilgrim Pines','Grove','A wind-cut pine leans over a mossy outcrop. Its exposed roots show where the old road washed away.',({path,line,oval,repeat,r,deep,shade,tone,light,sun})=>{
    oval(123,198,87,34,shade);line('M38 219Q200 189 142 141T230 45M122 109L81 75M148 137L229 123',deep,17);
    line('M58 219Q206 181 151 145T230 41',tone,4);
    for(const [x,y] of [[101,69],[228,47],[244,111],[172,91],[86,185]]){
        repeat(60,()=>{let u=r(99)-49;oval(x+u,y+r(17)+u*u/114,5+r(15),1+r(5),[shade,tone,light][Math.floor(r(3))],r(.56)-.28)});
        repeat(14,()=>oval(x+r(54)-27,y+1+r(6),7,1,sun+'aa'));
    }
});
plant(0,'Coal Anemones','Thermal','Fire-red tendrils crowd the edges of heated vents. Their reach outlines the hot ground.',({at,repeat,r,line,oval,glow,shade,tone,light,sun})=>{
    repeat(49,()=>at(175+r(88)-44,216,r(1.9)-.95,.4+r(.79),()=>{
        const d='M0 0C-88 -74 75 -78 0 -162';
        line(d,shade,10);line(d,tone,6);line(d,light,2);glow(0,-162,17);oval(0,-162,4,7,sun,-.6);
    }));
});
plant(3,'Mirror Agave','Succulent','Pale blades catch light along a ledge. Fine white edges make the hazardous side readable from a distance.',({repeat,at,path,line,sun,light,tone,deep})=>{
    repeat(19,i=>at(180,209,(i%2?-1:1)*Math.floor((i+1)/2)*.16,1-i*.023,()=>{
        path('M0 0Q-49 -43 0 -175Q43 -52 0 0',tone,light,2);path('M0 0L0 -175Q43 -52 0 0',deep+'94');
        line('M0 -28L0 -175',sun,1.3);
    }));
});
plant(6,'Star Drift','Seed heads','Luminous white seeds shed into the night wind. A trail of loose seeds links scattered rest stops.',({repeat,r,at,line,oval,glow,sun,light,tuft})=>{
    for(const [x,y,k] of [[105,99,39],[206,73,52],[253,146,26]]){
        line('M180 216Q'+x+' 156 '+x+' '+y,light,3);glow(x,y,k*1.3);
        repeat(70,j=>at(x,y,j*2.4,k/50,()=>{
            let h=26+r(24);line('M0 0V-'+h,light+'94');oval(0,-h,1+r(1.7),3,sun);
        }));
    }tuft(180,220,1.35);
});
plant(1,'Flood Cathedral','Mangrove','Interlocking roots create a sequence of small alcoves. The central opening frames the far bank.',({repeat,r,at,bough,oval,light,deep,glow})=>{
    glow(177,139,89);
    for(const x of [70,280])repeat(9,()=>at(x,-9,0,1,()=>{
        const u=r(201)-100;
        bough('M'+(r(38)-19)+' -9Q'+(r(85)-43)+' 115 '+u+' 131T'+u+' 231',6+r(14));
    }));
    repeat(71,()=>oval(r(360),197+r(45),3+r(33),1,light+'61'));
});
plant(7,'Honeybells','Wildflowers','Nodding flowers cluster along the orchard fence. Open cups point toward the house with the beekeeper.',({r,repeat,at,path,leaf,oval,glow,bough,light,sun,tone,shade})=>{
    for(const [x,y] of [[81,121],[159,61],[265,76],[211,132],[298,135]]){
        bough('M180 218Q'+(x-55)+' '+(y-90)+' '+x+' '+y,3);
        at(x,y,-.4,1,()=>{path('M0 0C-28 7 -12 29 -32 50Q0 69 32 50C13 27 28 8 0 0',tone,light,2);
            oval(0,50,32,7,shade);glow(0,49,32);repeat(3,i=>oval(i*10-10,57+r(9),3,10,sun))});
    }
    repeat(12,i=>leaf(180,226,(i-6)*.26,1+r(),i%2?shade:tone));
});
plant(4,'Amber Fans','Shelf fungus','Layered fans grow in the cracks of fallen timber. Concentric bands give the wood a sense of age.',({at,repeat,path,oval,light,sun,tone,shade,deep})=>{
    path('M80 240L129 0H209L191 240Z',deep);
    repeat(10,i=>at(158,43+i*18,i%2?-1.1:1.1,.43+(i%4)*.15,()=>{
        repeat(6,j=>path('M0 0Q-'+(111-j*16)+' -52 0 -'+(124-j*17)+'Q'+(99-j*15)+' -50 0 0',[light,tone,shade][j%3],sun,1.6));
    }));
});
plant(2,'Amethyst Ladder','Climber','A double vine spirals up a pale obelisk. Small flowers trace a suggested climbing line.',({repeat,leaf,petals,path,oval,bough,light,shade,deep})=>{
    path('M139 225L153 43L187 11L211 52L220 225Z',shade);path('M139 225L153 43L187 11L180 225Z',deep);
    for(const k of [-1,1])repeat(30,i=>{let x=180+k*56*sin(i*.35),y=21+i*7;
        oval(x,y,8,6,light);if(i%2===0)leaf(x,y,k*1.21,1,shade);if(i%6===1)petals(x,y,5,10,5,light)});
});
plant(5,'Lantern Lichen','Ground cover','Yellow-green rosettes and bright spore cups cover the lee side of damp boulders. Their density rises near water.',({repeat,r,oval,petals,glow,light,shade,deep,tone,sun})=>{
    repeat(25,()=>oval(48+r(274),154+r(56),17+r(64),15+r(46),r()>.5?deep:shade));
    repeat(144,()=>{let x=35+r(296),y=80+r(83)+(x-180)**2/337;
        petals(x,y,7,3+r(8),3,r()>.45?tone:light);if(r()<.15){glow(x,y,23);oval(x,y,5,4,sun)}});
});
plant(3,'Ribbon Kelp','Submerged','Long split ribbons bend with the current. Their tips point toward a submerged exit.',({repeat,r,path,at,oval,light,tone,sun,shade})=>{
    repeat(17,i=>at(17+i*16,249,.18+r(.3),.48+r(.61),()=>{
        path('M0 0C-95 -109 57 -136 0 -218C104 -140 -65 -100 0 0',r()>.5?tone:shade,light,1.5);
    }));
    repeat(30,()=>{const x=r(360),y=r(210),s=1+r(6);oval(x,y,s,s,light+'2c');oval(x+s*.37,y-s*.48,s*.23,s*.16,sun)});
});

wall(5,'Rainwashed Cairn','Fieldstone','Loose rounded stones, moss and silver rain marks for a soft boundary around the village.',({r,repeat,at,oval,shade,tone,deep,light,sun})=>{
    repeat(9,j=>repeat(8,i=>at(i*56-(j%2)*28,j*31,r(.2)-.1,1,()=>{
        oval(0,0,30,17,deep);oval(0,-2,28,15,r()>.4?tone:shade);oval(-5,-12,15,2,light);
        if(r()>.43)repeat(11,()=>oval(r(30)-18,r(11)-16,2+r(5),2,r()>.4?shade:light));
    })));
});
wall(3,'Tide Scale','Glazed tile','Overlapping blue scales pick up reflected light along the cistern walls.',({repeat,at,path,line,gradient,deep,shade,tone,light,sun})=>{
    repeat(9,i=>repeat(9,j=>at(j*48-i%2*24,i*32-28,0,1,()=>{
        path('M-24 0H24V19Q0 66 -24 19Z',gradient(0,41,shade,tone,light),deep,2);
        line('M-17 18Q-10 30 0 33',sun,1.6);line('M-10 13L0 26L10 13',shade,2);
    })));
});
wall(4,'Old Heartwood','Timber','Swirling knots and pegs set the timber workshops apart from the plaster homes.',({repeat,r,rect,oval,line,at,tone,light,deep,shade})=>{
    repeat(7,i=>at(i*58,0,0,1,()=>{
        rect(0,0,55,240,i%2?tone:shade);let y=45+r(145);
        repeat(21,j=>{let x=j*2.63;line('M'+x+' 0V'+(y-50)+'q'+(x>27?22:-22)+' 53 0 100V240',j%2?deep+'99':light+'77',1)});
        repeat(5,j=>oval(27,y,13-j*2.5,42-j*8,j%2?shade:deep));
        for(const h of [20,213]){oval(27,h,5,5,deep);oval(26,h-1,3,3,light)}
    }));
});
wall(2,'Vespers','Stained glass','Petal tracery makes a large luminous landmark in the hall of bells.',({at,repeat,path,oval,line,glow,tone,light,sun,deep})=>{
    repeat(18,i=>at(180,120,i*PI/9,1,()=>{
        path('M0 0L-41 -230L41 -230Z',i%2?tone:light,deep,5);
        path('M0 0Q-48 -83 0 -159Q48 -83 0 0',i%2?light:tone,deep,5);
        line('M0 -60L0 -128',sun,2);
    }));
    oval(180,120,43,43,deep);oval(180,120,36,36,sun);glow(180,120,77);
});
wall(1,'Sunken Vault','Verdigris','Riveted copper panels carry green oxidation from the seams toward a worn bronze center.',({repeat,at,rect,r,oval,line,deep,light,tone,shade})=>{
    repeat(4,i=>repeat(5,j=>at(j*84-i%2*42,i*68,0,1,()=>{
        rect(0,0,82,66,tone);rect(3,3,76,59,'#886149');
        repeat(56,()=>oval(r(81),r()**2*65,1+r(8),2+r(5),r()>.5?tone+'aa':shade+'66'));
        line('M2 64V2H79',light,2);
        for(let x of [9,72])for(let y of [10,55]){oval(x,y,4,4,deep);oval(x-1,y-1,2,2,light)}
    })));
});
wall(0,'Magma Grout','Volcanic','Near-black cracked plates separate to reveal a thread of molten rock in the forge.',({repeat,r,at,path,line,rect,glow,light,shade,deep,tone})=>{
    rect(0,0,360,240,tone);glow(189,131,181);
    repeat(8,j=>repeat(8,i=>at(i*54+(j%2)*27-22,j*46,0,.93+r(.07),()=>{
        path('M0 -31L27 -16V16L0 31L-27 16V-16Z',deep,light,1);
        path('M-24 14V-13L0 -27L18 -14L-8 -10Z',shade);
        line('M-17 -17L0 -24L7 -21',tone);
    })));
});
wall(6,'Cold Wings','Slate','Thin shattered slate courses catch moonlight on long upper edges. The fissures suggest a climb.',({repeat,r,path,at,line,shade,tone,light,deep})=>{
    repeat(23,i=>{let x=-17;while(x<370){
        let w=28+r(91);at(x,i*12,0,w/75,()=>{
            path('M0 0L20 -4L75 0L66 21L36 16L3 23Z',r()>.4?tone:shade,deep,2);
            line('M2 1L20 -3L70 1',light,1.3);
        });x+=w-3;
    }});
});
wall(7,'Woven Orchard','Tapestry','A rose and wine wall hanging muffles a private room. The embroidered center hides a narrow seam.',({repeat,at,path,line,rect,shade,deep,light,sun,tone})=>{
    repeat(15,i=>repeat(10,j=>at(j*44+i%2*22,i*21,0,1,()=>{
        path('M0 -20L21 0L0 20L-21 0Z',i%2?tone:shade,light,1.6);
        path('M0 -11L7 0L0 11L-7 0Z',i%2?deep:sun);
    })));
    repeat(180,i=>rect(i*2,0,1,240,deep+'48'));
});
wall(4,'Saffron Lime','Fresco','Burnished ochre limewash, a fading sun disk and fragments of a mural mark the old pilgrimage road.',({repeat,r,rect,oval,line,path,deep,shade,light,tone,sun})=>{
    rect(0,0,360,240,light);oval(181,111,89,89,tone);oval(181,111,65,65,sun);
    path('M0 176L60 131L97 157L210 74L241 125L280 99L360 167V240H0Z',shade);
    path('M0 188L75 165L160 182L261 137L360 195V240H0Z',tone);
    repeat(1200,()=>oval(r(360),r(240),1+r(14),1+r(4),r()>.5?light+'50':shade+'22',r(.63)));
    line('M254 0L232 59L240 70L213 152M235 65L271 82L276 103',shade,1.6);
});
wall(3,'Frost Cathedral','Ice','Deep blue columns fracture into pale facets, with fierce white glints along the thin sections.',({r,repeat,path,at,glints,light,deep,sun,tone,shade})=>{
    repeat(14,i=>at(i*33-49,r(127)-38,.13,1,()=>{
        path('M-22 -180H22V84L0 137L-22 63Z',r()>.45?tone:shade,deep);
        path('M-20 -168L0 21L0 128L-20 62Z',light+'af');path('M0 21L17 -24L17 77Z',sun+'9e');
    }));glints(0,0,360,240,65);
});
wall(1,'Rootbound','Living wall','Twisted roots break through a shaded wall, leaving just enough space for tiny glowing leaves.',({at,r,repeat,bough,leaf,glow,tone,light})=>{
    repeat(28,i=>at(i*17-30,-60,r(.39)-.19,1,()=>{
        bough('M0 0Q-90 96 0 153T-17 337',5+r(14));
        if(i%3===0)repeat(7,j=>leaf(r(20),124+j*13,j%2?.94:-.94,.45+r(.42),light));
    }));glow(160,100,77,tone);
});
wall(6,'Whalebone','Carved ivory','Curving ribs and inset pearl studs mark the dockside shrine. The repeated arches frame doorways.',({at,repeat,path,oval,line,light,shade,sun,deep})=>{
    repeat(6,i=>at(i*74,0,0,1,()=>{
        path('M0 0Q-69 80 -11 242H8Q-29 111 55 0Z',light,deep,4);
        line('M28 1Q-35 78 -2 220',sun,4);
        repeat(7,j=>{oval(26,j*39,9,9,deep);oval(25,j*39-2,6,6,sun)});
    }));
});
wall(2,'Geode Seam','Mineral','A crystalline opening runs diagonally across polished purple stone. Bright facets draw the eye to a mining site.',({repeat,r,line,at,path,light,deep,shade,tone,sun})=>{
    repeat(24,i=>line('M-10 '+(i*14-26)+'q123 -84 198 0T381 '+(i*14-40),i%3?tone:light,1+r(5)));
    line('M0 213L360 27',deep,98);
    repeat(43,i=>at(i*9,223-i*4.7,r(.78)-.73,.4+r(.85),()=>{
        path('M-11 21L-16 -23L0 -56L15 -13L10 18Z',tone,deep);
        path('M0 -56L0 20L15 -13Z',light);line('M0 -56L-12 -24',sun,2);
    }));
});
wall(5,'Rush Lattice','Wattle','Braided reeds and dark willow uprights suggest a shelter built quickly beside the wetland.',({repeat,r,rect,at,line,shade,tone,light,sun,deep})=>{
    repeat(11,j=>rect(j*38-10,0,19,240,shade));
    repeat(22,i=>repeat(6,j=>at(j*76+i%2*38-38,i*12,0,1,()=>{
        line('M-35 0Q0 -9 35 0',deep,13);line('M-35 0Q0 -9 35 0',r()>.5?tone:light,10);line('M-28 -3Q0 -9 23 -5',sun,1);
    })));
});
wall(0,'Cinder Script','Terracotta','Stamped clay runs in narrow bands. A single luminous glyph marks a switch in the firing chamber.',({repeat,at,r,path,line,light,tone,sun,deep,shade,glow})=>{
    repeat(6,j=>repeat(8,i=>at(i*52,j*48,0,1,()=>{
        path('M-23 -21H21L24 18L16 23H-24Z',r()>.55?tone:shade,deep,2);
        if(i===4&&j===2)glow(0,0,50);
        at(0,0,(j+i)%4*PI/2,1,()=>line('M-11 12V-12H11V1H0V13M7 12H12V7',i===4&&j===2?sun:light,3));
    })));
});
wall(3,'Moon Marble','Polished stone','Fine mineral veins sweep across pearl stone. Gold-filled fractures draw a route through the restored bathhouse.',({repeat,r,rect,at,line,light,tone,deep,sun,shade})=>{
    rect(0,0,360,240,light);
    repeat(67,i=>at(r(590)-140,r(150)-121,.49,1,()=>{
        line('M0 0Q84 101 3 156T65 440',i%3?tone+'40':shade+'38',r(17)+1);
    }));
    const d='M0 168L62 139L119 144L161 109L218 97L260 40L361 18M148 119L175 162L219 185L232 240';
    line(d,deep,7);line(d,'#f1b456',5);line(d,sun,2);
});
})();

