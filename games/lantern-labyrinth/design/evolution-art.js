/* Five life stages, built on the same brush and eye motifs as the first studies.
   All poses are local to the thumbnail. No timers or retained canvas state. */
(() => {
'use strict';
const {sin, cos, PI} = Math;
const tau = PI*2;
const gold = '#ffc970', pearl = '#fff4d9', ember = '#ff8060';
const studies = {
    'Vesper Crown'(r,{a,b,t,at,pair,path,eye,oval,lit,mid,dark,white,line,glow,shard}) {
        at(0,9*a,0,()=>{
            pair(()=>at(5,0,.15*a,()=>{
                if (r>1) {
                    path('M4 4Q102 -15 75 69Q51 38 17 42Z',mid);
                    line('M20 11Q57 19 67 49',lit,3);
                    if(r>2) eye(47,24,7);
                }
                if (r>3) {
                    path('M29 12Q127 -31 121 40L102 33Q113 70 82 90Q85 47 29 12Z',lit);
                    path('M34 8Q94 17 94 72Q107 15 68 13Z',dark);
                    if(r===5) eye(94,28,9);
                }
                path(r===1?'M3 10Q40 -92 92 -45Q83 12 3 10Z':'M3 10Q33 -74 126 -80Q119 -39 92 -28L108 -25Q94 4 56 7Z',dark);
                if(r>1) path('M12 3Q51 -56 115 -71Q80 -11 12 3',mid,0);
                if(r>1) for(let i=0;i<=r;i++) line('M12 5Q49 -12 '+(115-i*9)+' '+(-70+i*13),lit,1.8);
                if (r>2) eye(67,-31,12);
                else oval(53,-28,7,6,lit);
                if (r===5) for(let i=0;i<3;i++) shard(55+i*14,-47-i*5,.74,38,4,gold);
                line('M2 -15Q14 -58 40 -53',white);
            }));
            oval(0,0,13,35,dark);
            glow(0,16,23);
            if(r>=4) for(let i=-2;i<=2;i++)shard(0,-25,.32*i,38+(r-4)*17-4*Math.abs(i),6,gold);
            eye(0,-8,r===5?20:10);oval(0,20,4,10,lit);
        });
    },
    'Kilnback'(r,{a,pulse,at,orb,eye,pair,shard,path,glow,lit,dark,white,line}) {
        pair(()=>{
            if(r>3) at(85,4,-.35*pulse,()=>{
                path('M-17 -22L26 -43L62 -12L49 35L26 51L4 33Z',dark);
                for(let i=0;i<3;i++) shard(14+i*14,22,PI-.2,40-i*4,8,gold);
                line('M-8 -17L24 -31L54 -8',lit,4);
            });
            path('M22 17L64 -4L90 19L94 57L105 75L61 74L54 38L27 48Z',dark);
            if(r>1) shard(76,36,.24,38,19);
        });
        at(0,6*a,0,()=>{
            orb(0,0,58);
            for(let i=1-r;i<r;i++) {
                const angle=i*(.4+pulse*.045), tall=68+9*r-Math.abs(i)*6;
                shard(0,14,angle,tall,24,dark);
                if(r>=3)shard(0,14,angle,tall*.8,6,r===5?white:lit);
            }
            glow(0,15,40+9*r);
            eye(0,6,13+2*r);
            for(let i=1-r;i<r;i++) shard(i*11,52-Math.abs(i)*3,0,18,3,white);
        });
    },
    'Toll Diver'(r,{a,t,at,orb,path,line,lit,dark,white,eye,pair,shard}) {
        const y=-24+60*Math.max(0,sin(t*2))**6;
        line('M0 -230V'+y,lit,4);
        function bell(){
            orb(0,-40,14);
            if(r>=3) pair(()=>shard(22,-19,.62,65,13,r===5?gold:lit));
            path('M-68 17Q-41 5 -41 -26Q0 -70 41 -26Q41 5 68 17Q0 46 -68 17Z');
            path('M-61 18Q0 1 61 18Q0 43 -61 18',dark);
            if(r>=2) line('M-50 5Q0 -12 50 5',white,3);
            at(0,13,.43*a,()=>{line('M0 0V38',lit,6);orb(0,38,14)});
            eye(0,-18,11);
        }
        if(r>=4) pair(()=> {
            const h=-37+y*.5+sin(t*3)*8;
            line('M0 -100L96 '+h,gold,2);
            at(96,h,-.19*a,bell,.58);
            if(r===5) at(131,h+66,.17*a,bell,.39);
        });
        at(0,y,.13*a,bell);
    },
    'Rushwick'(r,{a,b,t,at,oval,path,line,lit,dark,eye,glow,white,shard}) {
        at(14*a,10+4*b,-.1,()=>{
            if(r===5) for(let i=0;i<21;i++) {
                const p=i*tau/21+t;
                shard(134*cos(p),65*sin(p)-15,p,8+i%4,3,i%2?gold:ember);
            }
            for(let i=0;i<4;i++) at((i-1.5)*25,10,.48*sin(i*2+a*2),()=>path('M-10 0L10 -4L-4 39L13 48L-11 47Z',dark));
            line('M-39 6C-150 20 -75 -82 -128 -58',lit,5);
            if(r>2) shard(-128,-58,-.75+.25*a,32,11,ember);
            oval(-10,0,61,26,dark);
            path('M20 -1L11 -46L38 -25L51 -54L55 -20L88 1L58 16L21 14Z');
            eye(50,-12,7);
            for(let i=0;i<r;i++) at(6-i*15,-14,0,()=>{
                path('M-6 0L-9 -37H8L7 0Z',white);
                glow(0,-43,21);shard(0,-35,-.44+a*.25,22+i*2,7,i%2?ember:lit);
            },1, .55+.11*r+.24*sin(i*1.6));
        });
    },
    'Lace Mother'(r,{a,t,at,orb,eye,line,pair,lit,dark,white,shard}) {
        pair(()=>{
            const n=2+r;
            for(let i=0;i<n;i++){
                const x=51+i*100/n,y=54-57*i/n+sin(i+t*4)*11;
                const d='M15 5L'+(x-10)+' '+(-62+i*74/n)+'L'+x+' '+y;
                line(d,dark,9);line(d,lit,2);
                if(i%2 && r>1){line('M'+x+' '+y+'v25',white,1);orb(x,y+27,8)}
            }
            if(r>3) for(let i=0;i<3;i++)line('M20 -62Q60 '+(20+i*10)+' 141 '+(-10+i*13),white,1);
        });
        orb(0,-23+5*a,42);orb(0,18,28);
        if(r>=3) for(let i=2-r;i<r-1;i++)shard(0,-36,i*.41,46+r*4,6,r===5?gold:lit);
        pair(()=>{eye(10,17,7);if(r>=2)eye(21,9,4);if(r>=3)eye(12,-34+5*a,10)});
    },
    'Reed Choir'(r,{a,at,pair,oval,eye,path,line,mid,lit,shard},draw) {
        if(r===1){
            at(0,10,a*.23,()=>path('M0 0Q88 -32 68 -97Q12 -84 0 0','#af85ef'));
            oval(0,10,45,38,'#7860ab');pair(()=>eye(26,0,13));return;
        }
        if(r===2)pair(()=>{for(let i=0;i<3;i++)shard(43,-22,.6+i*.55,45,9,ember)});
        if(r===4)pair(()=>path('M19 -39L60 -82L47 -22Z',gold));
        if(r===5)for(let i=-2;i<=2;i++)shard(0,-47,i*.51,53,14,i%2?gold:ember);
        draw();
        if(r===4)pair(()=>oval(44,0,16+a*3,14,ember));
        if(r===5)oval(0,13,34+6*a,37,gold);
    },
    'Icebound Orrery'(r,{a,t,at,oval,orb,eye,shard,lit,line,glow}) {
        at(0,a*9,0,()=>{
            if(r>3) for(let j=0;j<12;j++)shard(0,0,j*PI/6+t*.7,75,9);
            if(r===5) glow(0,0,110,pearl);
            orb(0,0,34+3*r,r===5?pearl:lit);eye(0,0,16);
            if(r===1) shard(cos(t)*84,sin(t)*34,t+1,26,9);
            for(let n=0;n<r-1;n++){
                const i=n-(r-2)/2;
                at(0,0,.65*i+.2*a,()=>{
                    oval(0,0,106,25,lit+'1b');line('M-106 0A106 25 0 1 0 106 0A106 25 0 1 0 -106 0',lit,1.5);
                    for(let j=0;j<4;j++){
                        const p=j*PI/2+t*(1+i*.31);
                        shard(cos(p)*101,sin(p)*25,p+1,26,7,r===5?gold:lit);
                    }
                });
            }
        });
    },
    'Ribbon Eel'(r,{t,orb,eye,shard,lit,white,line}) {
        const length=14+r*5;
        for(let i=length;i>=0;i--){
            const p=i*.22+t*2,x=length*3-i*6,y=sin(p)*43,size=23-i/length*20;
            if (r>=2)shard(x,y,-1,(1+r*.26)*size,size*.44);
            if (r>=4 && i%2===0)shard(x,y,-2.04,2.15*size,size*.35,gold);
            orb(x,y,size);
            if(!i){
                eye(x+7,y-4,8);
                if(r>=3)line('M'+x+' '+(y+9)+'q48 -9 34 22',white,2);
                if(r===5)shard(x+9,y-12,.62,45,8,gold);
            }
        }
    },
    'The Unwritten'(r,{t,at,path,line,eye,white,dark,lit}) {
        const n=1+(r-1)*5;
        for(let i=0;i<n;i++){
            const p=i*2.4+t,radius=i?31+i*4.5:0;
            at(cos(p)*radius,sin(p)*radius*.61,i?p*.7:.12*sin(t*3),()=>{
                path('M-18 -23L13 -19Q8 4 19 23L-12 16Z',i && r>=4 && i%2?lit:white);
                line('M-11 -13L6 -10M-9 -6L4 -4M-8 1L7 3',dark,1);
                if(!i)eye(0,5,9);
                if(i&&r===5) line('M-10 12L15 15',ember,3);
            },i?.85:2);
        }
    },
    'Thornhart'(r,{a,at,pair,line,path,eye,lit,dark,white,shard,orb}) {
        at(0,a*4,.09*a,()=>pair(()=>{
            const horn=r>1?'M13 -16Q95 -8 104 -89':'M13 -16Q47 -25 41 -60';
            line(horn,lit,7);
            if(r>=3)line('M57 -22L54 -69L68 -97M83 -41L123 -52M54 -59L32 -78',lit,5);
            if(r>=4)line('M104 -89L128 -74M35 -24L29 -53M55 -66L88 -74',gold,4);
            if(r===5)for(let i=0;i<5;i++){
                const x=35+i*22, y=-91+i%3*18;
                shard(x,y,.4,24,7,gold);orb(x,y,6);
            }
            path('M14 2L67 -7L46 14L12 11Z',dark);
            path('M0 -34L33 -15L13 36L0 65Z',white);eye(16,2,7);line('M7 26L4 45',dark,3);
        }));
    },
    'Drowned Parasol'(r,{t,at,a,b,line,path,lit,white,eye,oval,orb}) {
        at(0,10*a,0,()=>{
            for(let i=-r;i<=r;i++){
                const x=i*68/r, h=76+cos(i)*19;
                line('M'+x+' -20q'+(sin(i+t*3)*33)+' 42 0 '+h,i%2?lit:white,i%2?3:6);
                if(r>=3)orb(x,h-20,5);
            }
            function cap(){
                path('M-87 0Q-67 -86 0 -78Q68 -83 87 0Q60 -14 43 0Q21 -12 0 0Q-19 -15 -43 0Q-63 -16 -87 0Z');
                if(r>1)line('M-68 -17Q0 -41 68 -17',white,3);
                eye(0,-40,14);
            }
            if(r>=4) at(0,9,0,cap,1.42,.75);
            at(0,-8,0,cap,1+b*.12,1);
            if(r===5) at(0,-71,0,cap,.53,.39);
        });
    },
    'Rosewake'(r,{t,pulse,at,eye,path,line,lit,white,dark,shard}) {
        if(r>=4) for(let i=0;i<14;i++)shard(0,0,i*tau/14-t*.3,94+6*sin(i+t),11,r===5?gold:lit);
        const count=r*4;
        for(let i=0;i<count;i++) at(0,0,i*2.4+t*.28,()=>{
            path('M0 0Q-50 -44 0 -89Q46 -27 0 0');
            line('M0 -9L0 -72',lit,2);
        },.6+.45*pulse,1-i*.54/count);
        eye(0,0,17);
    },
    'Mourning Fan'(r,{a,at,pair,oval,eye,path,line,dark,mid,white,shard},draw) {
        if(r===3)return draw();
        if(r===5)oval(0,-26,57,57,gold);
        oval(0,18,40,r===1?36:56,r===1?white:mid);
        if(r>1)pair(()=>at(28,6,(r===5?-1.05:r===4?-2.52:-2.95)+.08*a,()=>{
            oval(0,-41,18,r===2?39:57,dark);
            if(r===5)shard(0,-32,0,65,10,gold)
        }));
        at(0,-22,a*(r===1?.4:.1),()=>{
            path('M0 -14C-41 -61 -73 4 0 43C73 4 41 -61 0 -14Z',white);
            pair(()=>{if(r===4)line('M19 0L28 82',mid,5);eye(19,2,r===1?16:10)});
            path('M-6 10H6L0 27Z',dark)
        });
    },
    'Hearth Bat'(r,{pair,oval,eye,path,at,a,dark,mid,lit},draw) {
        if(r===5)oval(0,-8,57,57,gold);
        if(r>1)at(0,0,0,draw,r===4?1.25:1,r===4?.72:1);
        else {oval(0,20,39,56,dark);pair(()=>{path('M5 5L41 -67L30 -9Z',dark);eye(15,0,11);oval(19,43,16,36,mid,.4)})}
        if(r===2)pair(()=>path('M15 -23L74 -80L31 -16Z',lit));
        if(r===5)pair(()=>shimmer());
        function shimmer(){path('M70 -36Q54 -61 73 -84Q75 -65 91 -43Z',gold)}
    },
    'Pocket Eclipse'(r,{t,glow,oval,shard,orb,a,ink,lit}) {
        glow(0,0,120);
        for(let i=0;i<6*r;i++)shard(0,0,i*tau/(6*r)+t*.2,68+12*sin(i*7+t),r>3?7:4,i%2?lit:gold);
        oval(13*a,0,53,53,ink);
        if(r===5)oval(13*a,0,21,21,gold);
        const count=Math.min(3,r-1);
        for(let i=0;i<count;i++)orb(cos(t*2+i*tau/count)*117,sin(t*2+i*tau/count)*61,5+2*r);
    },
    'Tin Procession'(r,{a,t,at,orb,path,eye,line,white,dark,shard,pair}) {
        for(let i=0;i<r;i++) at(r===4?(i<2?-1:1)*(42+20*a):i*i*a*3,52-(r===4?i%2:i)*33,.07*i*a,()=>{
            if(r>3&&i===r-1) for(let j=-1;j<=1;j++) shard(0,-8,j*.58,31,7,gold);
            orb(0,0,24);path('M-34 -5L-18 -23L15 -23L34 -5Z');eye(0,3,7);
            line('M-19 9L-28 19M19 9L28 19',white,5);
            if(r===5 && i===2) pair(()=>{
                line('M23 5L89 -48',gold,4);
                path('M89 -48Q128 -42 129 -59L133 -17Q110 -3 68 -30Z',ember);
            });
        });
    },
    'Ferry Wisp'(r,{at,a,b,oval,orb,eye,line,path,lit,white,shard}) {
        for(let i=-r;i<=r;i++)oval(i*31,65,13,4,lit+'66');
        function ferry(){
            if(r>=3) {
                line('M-40 15V-92',gold,4);
                path('M-38 -85Q16 -55 46 -89L39 -37Q0 -22 -38 -43Z',r===5?gold:lit);
            }
            path('M-79 0Q0 36 72 -3L38 30L-42 28Z');
            if(r>=2)shard(-60,9,-.33,32,7);
            if(r>=4) for(let i=0;i<r-2;i++)orb(-62+i*23,-8,11);
            orb(0,-14,26);eye(8,-18,9);line('M-21 -61L'+(39+b*41)+' 48',white,4);
        }
        if(r===5) at(-a*78,-49+b*6,0,ferry,-.66,.66);
        at(a*(r===5?76:52),b*10+(r===5?24:0),0,ferry,r===5?.86:1);
    },
    'Gutter Pearls'(r,{pulse,orb,eye,t,lit,pair}) {
        if(r===2) return pair(()=>{const x=78*pulse;orb(x,0,29);eye(x,0,11)});
        const count=1+7*(r-1);
        for(let i=count-1;i>0;i--){
            const radius=Math.sqrt(i)*(8+15*pulse**3);
            const x=cos(i*2.4+t)*radius,y=sin(i*2.4+t)*radius*.61;
            orb(x,y,19-i*.42,r>=4&&i%3===0?gold:lit);
            if(r===5&&i%5===0)eye(x,y,5);
        }
        orb(0,0,32);eye(0,0,16);
    },
    'Chapel Organ'(r,{t,at,path,oval,eye,glow,lit,dark,ink,line,shard}) {
        if(r>=4)line('M-116 60V-24Q-80 -92 0 -99Q80 -92 116 -24V60',gold,7);
        const span=r===1?0:r===2?.5:r;
        for(let i=-span;i<=span;i++){
            const y=-50+Math.abs(i)*12+sin(i+t*3)*24;
            at(i*(r===2?38:23),y,0,()=>{
                path('M-10 0H10V'+(60-y)+'H-10Z');
                oval(0,0,10,6,ink);glow(0,-8,23);
                if(i%2===0||r===2)eye(0,20,6);
                if(r>=3) line('M-10 36H10',gold,4);
                if(r===5)shard(0,-5,0,24,6,gold);
            });
        }
    },
    'Wax Twins'(r,{pair,at,a,b,eye,path,glow,lit,white,oval,ink,shard}) {
        oval(64*a,68,45,7,ink);
        if(r>=4) path('M'+(-64*a)+' 0Q0 '+(60*b)+' '+64*a+' 0Q0 '+(60*b+19)+' '+(-64*a)+' 0Z',ember,0);
        function twin(){at(64*a,12*b,0,()=>{
            if(r>=3) for(let i=1;i<r-1;i++)shard(11,37,.38*i,58,11,lit);
            path('M-22 -38Q-15 53 -44 56H36Q14 42 22 -38Z',white);
            glow(0,-57,37);
            if(r>=4) for(let i=-1;i<=1;i++)shard(0,-45,.48*i,53,8,gold);
            path('M0 -33Q-31 -50 6 -85Q21 -49 0 -33Z',lit);eye(0,-4,11);
        },1,r===1?.58:1)}
        if(r===1)twin();else pair(twin);
    },
    'Magenta Maw'(r,{a,t,oval,shard,eye,dark,lit,pair}) {
        oval(0,32,133,40,dark);oval(0,32,117,31,'#0a111d');
        if(r>=4)pair(()=>{for(let i=0;i<3;i++)shard(78+i*13,43,PI-.47,34,12,r===5?gold:lit)});
        for(let i=-r-1;i<=r+1;i++)shard(i*17,35,i*.09,18+10*r+29*sin(t*3-i*i*.1),9);
        eye(0,24,15);
    },
    'Windspool'(r,{a,pulse,line,orb,eye,lit,white,shard,pair}) {
        const count=2*r+2,h=4+6*pulse;
        for(let i=0;i<count;i++){
            const y=66-i*h;
            line('M-35 '+y+'q-22 -15 35 -10t35 2q-10 13 -70 '+(8-h),i%2?lit:white,4);
        }
        const y=56-count*h;
        if(r>=3) pair(()=>{for(let i=0;i<r-1;i++)shard(13,y+i*8,1+i*.27,42+r*6-i*11,9,r===5?gold:lit)});
        orb(0,y,26);eye(0,y,12);
    }
};

// Keep the body readable as rank grows. All color cues are backed by form.
window.paintLineage = function(name,rank,tools,original) {
    const {at,glow,shard,lit,t,oval} = tools;
    if(!studies[name]) return original(tools);
    const scale=[0,.7,.8,.91,.96,.97][rank];
    if(rank>=4) {
        glow(0,-12,140,lit);
        if(rank===5) {
            for(let i=0;i<15;i++){
                const x=(i%2?1:-1)*(94+54*sin(i*7)**2),y=87-(t*17+i*41)%192;
                shard(x,y,t*.3+i,5+i%4,2,gold);
            }
        }
    }
    at(0,72*(1-scale),0,()=>studies[name](rank,tools,()=>original(tools)),scale);
};
window.drawEvolution = function(c,t,base,rank){
    base.draw(c,t*(.72+.11*rank),rank);
};
})();

