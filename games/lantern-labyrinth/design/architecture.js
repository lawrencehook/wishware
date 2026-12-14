/* Paired façade and interior studies. The same number is a walk through the door. */
(() => {
    'use strict';
    const outside = window.architectureConcepts = [];
    const inside = window.interiorConcepts = [];
    const schemes = [
        '182139 503957 ad675c f29d68 ffedab', '0b2233 1b4857 419186 83d7a4 fff4b2',
        '182441 364577 7662aa db93ab ffe3b6', '241d35 59364a a65350 ec8343 fff0a1',
        '122039 264663 427ea2 86cbdd fdf4c0', '222334 424240 92834e edb547 fff6ce',
        '171c36 47396f 934d93 e38bcc ffe2ba', '132537 325554 75966b b3d577 fff199'
    ].map(s=>s.split(' ').map(hex=>'#'+hex));
    const {sin,cos,PI} = Math;
    function scene(c,index,hue,interior,paint) {
        const [k,d,m,l,w]=schemes[hue], black='#080f20';
        let seed = index*2137;
        const rand = () => (seed = seed*16807%2147483647)/2147483647;
        const times = (n,fn) => {for(let i=0;i<n;i++)fn(i)};
        const grad = (y,z,...colors) => {
            const g=c.createLinearGradient(0,y,0,z);
            colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
            return g;
        };
        function box(x,y,a,b,color){c.fillStyle=color;c.fillRect(x,y,a,b)}
        function path(svg,color){c.fillStyle=color;c.fill(new Path2D(svg))}
        function line(svg,color=l,width=2){
            c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(svg));
        }
        function oval(x,y,rx,ry,color,angle=0) {
            c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,PI*2); c.fillStyle=color; c.fill();
        }
        function light(x,y,r,color=w){
            const g=c.createRadialGradient(x,y,0,x,y,r);
            g.addColorStop(0,color+'aa');g.addColorStop(1,color+'00');
            oval(x,y,r,r,g);
        }
        function at(x,y,s,fn,angle=0,sy=s){
            c.save();c.translate(x,y);c.rotate(angle);c.scale(s,sy);fn();c.restore();
        }
        function pair(fn){at(180,0,1,fn);at(180,0,-1,fn,0,1)}
        function arch(x,y,rx,h,color=w){
            at(x,y,rx,()=>path('M-1 0V-.57Q-1 -.87 0 -1Q1 -.87 1 -.57V0Z',color),0,h);
        }
        function door(x,y,s=1){
            at(x,y,s,()=>{
                arch(0,0,21,54,k);arch(0,0,15,47,grad(-47,0,l,w));
                line('M0 0V-44M-15 -28H15',d,2);light(0,-14,42);
                oval(0,0,30,3,w+'58');
            });
        }
        function lamp(x,y,s=1){
            line('M'+x+' 0V'+y,black,1.6);
            at(x,y,s,()=>{
                light(0,5,47);path('M-10 0L0 -8L10 0L5 17L0 23L-6 17Z',k);
                path('M-7 1H7L4 15H-4Z',w); light(0,7,23);
            });
        }
        function wheel(x,y,r,n=10,color=l){
            at(x,y,r,()=>{
                line('M0 -1A1 1 0 1 0 0 1A1 1 0 1 0 0 -1',color,.08);
                times(n,i=>at(0,0,1,()=>box(-.024,0,.048,1,color),i*PI*2/n));
                oval(0,0,.13,.13,w);
            });
        }
        function leaves(x,y,r){
            times(80,()=>{
                const a=rand()*PI*2,b=Math.sqrt(rand()),v=sin(a)*b;
                oval(x+cos(a)*b*r,y+v*r*.62,r*(rand()*.16+.05),r*.067,v+rand()*.84<.02?l:v<.16?m:d,a*.66);
            });
        }
        function stack(x,y,s){
            at(x,y,s,()=>{
                times(6,i=>{
                    const a=36+rand()*20,b=rand()*12-29;
                    box(b,-8*i-8,a,8,k); box(b+2,-8*i-7,a-5,4,[m,l,d][i%3]);
                });
            });
        }
        function stair(x,y,s){
            at(x,y,s,()=>times(7,i=>{
                const a=24+i*i*1.4;
                box(-a,i*9,2*a,9,d);box(-a,i*9,2*a,2,l);
            }));
        }
        function jar(x,y,s){
            at(x,y,s,()=>{
                oval(0,-12,12,14,grad(-26,2,l,m,k));box(-7,-29,14,8,d);
                box(-8,-29,16,2,l);oval(-5,-17,2,4,w,-.3);
            });
        }
        function hut(x,y,s){
            at(x,y,s,()=>{
                path('M-50 0L-46 -57L0 -89L48 -49L51 0Z',grad(-65,0,k,d,m));
                path('M-68 -44Q-20 -69 0 -120Q16 -75 65 -49L21 -57L0 -80L-29 -50Z',k);
                line('M-68 -44Q-20 -69 0 -120',l);
                door(0,0,.87);[-33,33].forEach(i=>arch(i,-16,5,19));
            });
        }
        c.save();c.lineCap=c.lineJoin='round';
        if (!interior) {
            box(0,0,360,240,grad(0,170,d,m,l,w));
            const sun=index%2?282:68;
            light(sun,65,89);oval(sun,65,24,24,w);
            times(65,()=>oval(rand()*360,rand()*130,rand()*29,rand()*1.8,w+'29',-.08));
            times(3,i=>{
                let ridge='M-15 260';
                times(30,j=>{
                    const y=124+i*30+28*sin(j*.37+index+i)-rand()*23;
                    ridge+='L'+(j*14-15)+' '+y;
                });
                path(ridge+'V260Z',[m,d,k][i]);
            });
            times(54,()=>{
                const x=rand()*360,h=rand()*50+26;
                path('M'+x+' '+(202-h)+'l-9 '+h+'h18Z',d);
            });
            box(0,184,360,57,grad(184,240,m,k,black));
            times(80,()=>box(rand()*360,185+rand()*50,rand()*31,1,l+'45'));
            oval(180,190,129,12,k+'bf');
        } else {
            box(0,0,360,240,grad(0,240,black,d,m));
            box(0,160,360,80,grad(160,240,d,k,black));
            light(180,123,153,l);
            times(25,i=>line('M180 103L'+(i*56-482)+' 245',k+'70',1));
            times(7,i=>box(0,160+i*i*2,360,1,l+'33'));
            pair(()=>path('M0 0Q151 35 149 144L153 201L184 221V0Z',k));
        }
        paint({k,d,m,l,w,black,rand,times,grad,box,path,line,oval,light,at,pair,arch,door,lamp,wheel,leaves,stack,stair,jar,hut});
        if (!interior) {
            times(12,i=>leaves(i%2?rand()*67:360-rand()*67,216+rand()*27,13+rand()*29));
            times(4,i=>path('M'+(19+i*13)+' '+(39+sin(i)*7)+'q5 -1 7 3q2 -5 8 -5q-4 0 -8 8Z',k));
        }
        times(380,()=>oval(rand()*360,rand()*240,rand()*3+.4,rand()*.85,rand()>.5?w+'24':black+'23',-.28));
        times(30,()=>oval(rand()*360,rand()*210,rand()*1.3,rand()*1.7,w+'c0'));
        c.restore();
    }
    function study(name,tag,facade,room,description,hue,front,back){
        const i=outside.length+1,num=String(i).padStart(2,'0');
        outside.push({id:'architecture-'+num,name,tag,description:facade,draw:c=>scene(c,i,hue,false,front)});
        inside.push({id:'interior-'+num,name:room,tag,description,draw:c=>scene(c,i,hue,true,back)});
    }

    study('The Brass Orchard','Bell tower','An open belfry shelters three staggered roofs. The central chime marks home from across the valley.',
        'The Resonant Loft','Cross the plank loft under the bronze bell. The ropes let visitors ring for the keeper.',0,
        ({hut,path,box,k,d,m,l,w,arch,stair})=>{
            hut(104,191,.85);hut(255,189,1.09);
            box(143,65,77,121,d);arch(181,112,25,55,k);
            path('M123 72Q167 51 182 4Q193 48 240 72L181 48Z',k);
            path('M159 99Q172 95 170 74Q181 62 192 74Q192 95 204 99Z',l);
            box(178,99,6,6,w);hut(181,183,.75);stair(181,183,.79);
        },
        ({path,k,m,w,l,grad,pair,arch,box,line,lamp,oval})=>{
            pair(()=>{arch(93,158,42,134,grad(37,150,m,w));box(88,29,5,130,k);box(39,89,103,5,k)});
            line('M30 0L166 135M330 0L198 135M0 20H360',k,16);
            path('M105 137Q143 120 141 66Q141 34 180 27Q219 34 219 66Q217 120 255 137Z',grad(28,140,l,m,k,l));
            oval(180,138,74,10,k);oval(180,151,14,13,l);
            line('M132 111Q181 98 228 111M247 4V211',w,3);
            lamp(53,113);box(0,185,360,7,k);
        });
    study('Tidewheel Mill','Waterworks','A stilted grain mill rises above the flood. Its wheel doubles as a rotating climb.',
        'Flour and Foam','Watch the river through the turning wheel. Follow the belt uphill to a second exit.',1,
        ({hut,box,wheel,k,d,l,line,times,light})=>{
            times(8,i=>box(73+i*27,157,8,62,k));box(60,154,241,11,d);
            hut(142,154,1.13);hut(229,154,.71);wheel(244,153,51,14,k);wheel(244,153,38,7,l);
            times(6,i=>line('M195 '+(201+i*5)+'h'+(90-i*7),l,1));light(233,202,34);
        },
        ({wheel,k,l,m,w,box,oval,line,jar,times})=>{
            oval(119,120,93,93,m);wheel(119,120,89,18,k);wheel(119,120,60,9,l);
            line('M95 64L278 12M148 164L290 66',k,8);wheel(281,39,30,8,w);
            box(0,177,360,15,k);times(4,i=>jar(213+30*i,188,1+i*.21));
        });
    study('Rootlight Rest','Inn','A hollow elder tree cradles a string of guest rooms. Footbridges connect the branches.',
        'The Heartwood Bar','The living trunk curls around a low counter. Niches between the roots shelter private tables.',7,
        ({path,door,leaves,k,d,line,l,times,arch})=>{
            times(7,i=>leaves(55+i*41,63-22*sin(i*.7),49));
            path('M57 202Q161 165 143 104L70 52L154 79L176 18L193 78L275 41L211 116Q195 166 295 199L198 180L179 193Z',d);
            line('M69 197Q163 166 153 102L103 72M237 175Q182 148 201 100L253 61',k,8);
            door(179,189,1.1);arch(177,115,10,24);line('M79 72Q184 161 274 62',l,2);
        },
        ({path,k,d,l,m,oval,jar,lamp,times,arch,leaves})=>{
            arch(196,152,81,129,l);path('M0 190Q157 161 94 57L26 0H212Q133 54 151 111Q168 161 309 178L151 167Z',d);
            leaves(81,21,80);lamp(235,67);lamp(285,81,.7);
            oval(158,176,128,24,k);oval(158,162,132,24,m);
            times(5,i=>jar(66+i*27,156+6*sin(i),.7));oval(246,203,28,10,l);
        });
    study('Sapphire Meridian','Observatory','A copper dome opens to a moving sky. A long brass telescope points toward the next expedition.',
        'The Zodiac Room','Read the rotating constellations under a glass vault. The tilted rings point to lost districts.',4,
        ({oval,wheel,box,path,door,grad,k,l,m,d,w,stair})=>{
            oval(169,130,87,86,grad(44,132,l,m,d));wheel(169,130,79,16,k);
            path('M169 95L277 18L293 41L189 117Z',k);path('M270 22L283 12L303 39L290 48Z',l);
            box(74,122,190,64,d);box(66,118,206,8,k);door(169,186,1.1);stair(169,186,.8);
            box(87,138,46,5,w);box(205,138,46,5,w);
        },
        ({wheel,oval,k,m,l,w,at,light,times,box})=>{
            oval(180,109,147,115,k);wheel(180,108,100,20,m);
            at(180,104,1,()=>{wheel(0,0,83,8,l)},-.64,.35);
            at(180,104,1,()=>{wheel(0,0,77,6,w)},.96,.31);
            light(180,104,48);oval(180,104,14,14,w);
            times(7,i=>oval(180+74*cos(i),104+70*sin(i),6,6,l));
            box(110,189,140,16,k);
        });

    study('Mushroom Market','Bazaar','Three enormous caps overlap to make a rainproof evening market.',
        'Under the Gills','Pale gills converge above a spice seller. Each stall has its own hanging light.',3,
        ({at,arch,oval,path,grad,l,m,w,k,door,times})=>{
            function cap(x,y,s){at(x,y,s,()=>{
                path('M-36 0Q-8 -38 -22 -91H23Q6 -38 34 0Z',w);
                oval(0,-85,73,14,k);path('M-75 -85Q-4 -186 76 -85Q0 -99 -75 -85',grad(-132,-82,l,m));
                times(4,i=>oval(i*22-35,-108-12*sin(i),6,3,w));door(0,0,.74);
            })}cap(176,178,1.21);cap(89,194,.67);cap(252,193,.84);
        },
        ({times,line,m,w,k,l,box,lamp,jar})=>{
            times(17,i=>line('M172 112Q'+(i*23)+' 76 '+(i*34-79)+' -10',m,9));
            box(151,97,46,78,w);times(5,i=>{lamp(i*57+61,47+34*sin(i*.83));jar(i*52+62,185,1.8-i*.19)});
            box(23,185,314,20,k);box(21,181,318,5,l);
        });
    study('Pilgrim Span','Bridge','A covered crossing frames the gorge. Both roads lead through a toll house halfway across.',
        'The Long Arcade','Walk beneath repeating ribs. Lanterns lead to the far door above the mist.',2,
        ({path,k,l,line,hut,arch,w})=>{
            path('M0 115H360V219H301C286 105 74 105 59 219H0Z',k);
            line('M0 115H360M36 217C76 80 284 80 324 217',l,4);hut(185,115,.79);
            arch(50,144,14,23,w);arch(306,144,14,23,w);
        },
        ({times,arch,k,m,l,w,door,lamp,path})=>{
            times(6,i=>{arch(180,218-i*11,170-i*28,292-i*48,k);arch(180,218-i*11,151-i*28,271-i*48,m)});
            path('M25 240L163 155H197L335 240Z',k);door(180,163,.59);
            times(4,i=>lamp(51+i*33,69+i*18,1.3-i*.24));
        });
    study('The Glass Seed','Garden','A faceted greenhouse sits on a low retaining wall. Giant fronds press against the roof.',
        'Warm Rain','Crisscrossed beams throw long streaks of color over pools of floating leaves.',1,
        ({path,line,leaves,k,m,l,w,door})=>{
            path('M51 183L81 86L178 20L272 81L308 183Z',m);leaves(121,132,61);leaves(230,93,44);leaves(236,160,69);
            line('M51 183L81 86L178 20L272 81L308 183ZM81 86H272L179 183L81 86M51 183L178 20L308 183',k,5);
            line('M89 82L177 23L260 78',w);door(179,185);
        },
        ({times,line,k,l,m,oval,leaves,light})=>{
            times(7,i=>line('M'+i*61+' 0l-110 155M'+i*61+' 0l110 155',k,4));
            leaves(42,109,95);leaves(309,152,70);oval(180,188,121,29,m);
            times(8,i=>oval(179+88*cos(i),189+19*sin(i),17,4,l));light(203,61,100);
        });
    study('Ember Teeth','Foundry','Tapered clay kilns gather around a glowing gateway. Their silhouettes echo the mountain behind them.',
        'The Pour','Runnels of molten metal divide the casting floor. A hanging crucible hints at the work in progress.',3,
        ({at,path,k,d,m,w,l,door,light,grad,times})=>{
            [92,254,143,207].forEach((x,i)=>at(x,190,.78+i*.093,()=>{
                light(0,-135,43,l);path('M-44 0L-12 -138H13L44 0Z',grad(-134,0,m,d,k));
                times(4,j=>path('M-12 '+(-123+j*20)+'h24v4h-24Z',l));
            }));door(176,191,1.3);
        },
        ({arch,k,l,w,m,path,light,line,pair,box})=>{
            arch(180,164,112,153,k);arch(180,164,90,121,l);light(180,140,131);
            pair(()=>line('M49 0L37 88',k,7));
            path('M118 84H242L216 128H145Z',k);
            path('M190 124L209 124L200 168L277 204L120 240H57L235 204L177 168Z',w);
        });
    study('Starling Roost','Aerie','Nesting boxes circle a narrow watchtower. An exterior stair spirals around the stone shaft.',
        'The Postmaster','Messages wait in a honeycomb wall. The empty center lets birds fly straight to the rafters.',5,
        ({path,k,d,l,w,line,arch,times,door})=>{
            path('M134 196L158 57H202L225 196Z',d);
            path('M114 75L180 9L245 75Z',k);
            times(4,i=>{line('M'+(148-i*4)+' '+(87+i*26)+'l'+(67+i*9)+' -17',l,6);arch(176,83+i*24,5,10,w)});
            door(180,194,.7);
        },
        ({times,oval,k,m,w,l,box,lamp,stack})=>{
            times(45,i=>{const x=44+i%9*34,y=34+Math.floor(i/9)*27;oval(x,y,16,14,m);oval(x,y,12,11,i%7?k:w)});
            box(63,179,240,29,k);stack(137,179,.9);stack(246,179,1.3);lamp(188,86,1.6);
        });
    study('Saltwind Haven','Boathouse','A grounded ship forms the common hall. A half-furled sail serves as a village sign.',
        'The Inverted Keel','Curved timbers crown a long table where crews divide supplies before departure.',4,
        ({path,k,l,w,d,line,arch,times,door})=>{
            path('M32 126L319 119L266 192H96Z',k);line('M164 147V19M47 136L301 131',l,6);
            path('M170 23Q204 70 292 105L171 115Z',w);
            path('M158 45L73 106L156 99Z',d);
            times(5,i=>arch(104+37*i,163,7,17));door(180,192,.68);
        },
        ({times,line,k,l,d,w,path,lamp,jar})=>{
            times(6,i=>line('M'+(i*16)+' 160Q'+(i*15)+' 54 180 '+(i*15)+'Q'+(360-i*15)+' 54 '+(360-i*16)+' 160',k,7));
            path('M43 221L154 152H206L317 221Z',l);lamp(180,89,1.6);jar(135,203,1.1);jar(193,179,.7);
        });
    study('Hearthburrow','Bakery','A circular oven door glows beneath a wildflower bank. Only a crooked chimney breaks the hill.',
        'Morning Batch','A low oven warms a crescent of dough. Shelves keep bread within easy reach.',5,
        ({oval,k,d,l,w,m,box,leaves,light,stair})=>{
            box(211,58,22,78,k);box(206,56,35,9,d);oval(181,188,153,95,d);leaves(124,121,68);leaves(235,119,58);
            oval(178,158,52,49,k);oval(178,158,40,40,l);oval(178,158,33,33,w);light(178,158,68);stair(178,191,.65);
        },
        ({oval,k,d,m,l,w,light,times,line,box})=>{
            oval(131,133,100,96,d);oval(131,139,82,77,k);oval(131,150,64,52,l);light(131,150,89);
            box(0,153,360,79,k);times(8,i=>{let x=47+i*39,y=174+31*sin(i*.44);
                oval(x,y,21,11,l,-.4);line('M'+(x-5)+' '+(y-6)+'l6 8',w,2)});
        });
    study('Lotus Baths','Bathhouse','Petal roofs frame an open pool. Steam escapes through a narrow central skylight.',
        'The Mirror Spring','A round pool catches soft shafts of colored light. The central stone marks a place to rest.',6,
        ({times,oval,k,l,w,m,d,door,line})=>{
            oval(180,197,125,17,l);
            times(7,i=>oval(180+(i-3)*28,115+8*Math.abs(i-3),30,82,i%2?m:d,(i-3)*.33));
            line('M79 150Q180 182 281 150',w,4);door(180,190,1.37);
        },
        ({times,oval,l,w,m,d,light,path})=>{
            times(7,i=>oval(180+(i-3)*39,75,19,61,l,(i-3)*.15));
            oval(180,184,146,44,d);oval(180,180,133,38,m);oval(180,180,76,16,l);
            path('M154 0H210L266 180H93Z',w+'43');light(180,125,99);
            oval(180,177,42,12,d);oval(180,172,35,8,w);
        });

    study('The Wandering Fold','Caravan','A ring of embroidered tents marks the changing edge of the village.',
        'The Rug Exchange','Bold fabric strips cascade from the roof pole. Pick a rug for the inn.',0,
        ({at,path,k,d,w,m,l,line,door})=>{
            [83,270,173].forEach((x,i)=>at(x,184+i*5,.63+i*.25,()=>{
                path('M-81 0Q-24 -60 0 -121Q21 -67 84 0Z',i%2?m:d);
                path('M-44 0L0 -117L43 0Z',l);line('M0 -121V-138L33 -128L0 -124',w,3);door(0,0,.71);
            }));
        },
        ({times,path,w,d,m,l,line,lamp,oval})=>{
            times(12,i=>path('M180 0L'+(i*46-96)+' 161h46Z',[m,d,l][i%3]));
            oval(180,183,125,38,d);oval(180,183,96,26,m);oval(180,183,58,15,l);lamp(181,84,1.8);
        });
    study('Scribes’ Needle','Library','Leaning spires and narrow windows mimic the quills that fill the reading room.',
        'The Scroll Well','Stacked galleries curl around a narrow reading desk. Ledger bindings identify each district.',2,
        ({times,hut,line,k,l,box,arch})=>{
            times(5,i=>{const x=87+i*47,y=48+Math.abs(i-2)*29;
                box(x-15,y,31,188-y,k);line('M'+x+' '+y+'v-38',l,5);arch(x,155,6,160-y)});
            hut(181,193,.81);
        },
        ({times,stack,lamp,box,oval,l,k,d,w})=>{
            times(6,i=>{box(12,24+i*24,336,5,k);times(27,j=>box(22+j*12,i*24+6,9,18,[l,d,w,k][(i*j+j+i)%4]))});
            oval(178,185,132,25,k);stack(113,183,1.2);stack(247,178,.8);lamp(181,99,1.6);
        });
    study('Halflight Shrine','Sanctuary','Two incomplete rings frame the low sun. Pilgrims meet on the stepped approach.',
        'Sundial Hall','One shaft of light crosses the floor. Return at dusk to read the inlaid markings.',3,
        ({oval,k,m,l,w,stair,path,line,light})=>{
            oval(180,106,64,64,w);light(180,106,110);
            line('M165 181A80 80 0 1 1 257 77M215 26A58 58 0 1 0 233 149',k,14);
            path('M74 198L121 158H242L286 198Z',k);stair(180,153,1.36);
        },
        ({at,wheel,oval,k,d,w,l,path,light,pair,line})=>{
            pair(()=>line('M117 173L87 13',k,35));
            at(180,181,1,()=>wheel(0,0,132,24,l),0,.28);
            path('M248 0H284L151 186H79Z',w+'88');path('M171 178L180 52L193 178Z',k);light(180,57,70);
        });
    study('The Thread House','Weavery','A suspended workshop hangs like a cocoon beneath a pair of timber bows.',
        'Indigo Loom','Threads of many colors run from the ceiling to the loom. Observe the pattern to find a hidden message.',6,
        ({line,oval,k,m,l,d,w,times,door,stair})=>{
            line('M57 207Q180 -159 305 207',k,12);line('M180 22V69',w,4);
            oval(180,119,56,73,d);times(9,i=>line('M131 '+(88+i*9)+'l97 -20',i%2?l:m,4));door(180,184,.8);stair(180,185,.85);
        },
        ({times,line,d,m,l,k,w,box,jar,lamp})=>{
            times(38,i=>line('M'+(i*8+28)+' 0L'+(i*4+106)+' 179',[d,l,w,m][i%4],3));
            box(85,94,200,11,k);box(75,174,220,12,k);lamp(48,68,1.3);jar(296,201,1.8);jar(253,209,1.38);
        });
})();

