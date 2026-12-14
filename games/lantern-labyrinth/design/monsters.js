/* The Hollow Bell · motion thumbnails, drawn in local coordinates around the torso. */
(() => {
'use strict';
const sheets = window.monsterConcepts = [];
const palettes = [
'123638 277775 76e5be feffc7','442536 b54845 ff935d ffeab4',
'282448 6555a1 d2a2ff fff1f2','3c3420 986234 e3b152 fff7bc',
'1a304a 33628d 73cfff f2fffa','402039 963965 ff83ae fff3ce',
'243527 5b8544 bbd972 fff9c2','323345 6d758f bdcad1 fff4b9'
].map(s=>s.split(' ').map(v=>'#'+v));
const ink='#0a111d', {sin,cos,PI}=Math;
function add(name,tag,description,palette,paint) {
  const id='monster-'+String(sheets.length+1).padStart(2,'0');
  const [dark,mid,lit,white]=palettes[palette];
  // Distinct focal motifs keep the cast readable at contact-sheet scale.
  const motif = ({
    'Kilnback':'grate','Hearth Thief':'grate','Chapel Organ':'grate',
    'Toll Diver':'rune','The Unwritten':'rune','Cinder Wheel':'rune','The Borrower':'rune',
    'Drowned Parasol':'mouth','Violet Seam':'mouth','Magenta Maw':'mouth',
    'Icebound Orrery':'star','Salt Scribe':'star','Night Nursery':'star',
    'Ash Pilgrim':'visor','Tin Procession':'visor','Rust Kite':'visor','Windspool':'visor',
    'Lace Mother':'bead','Wax Twins':'bead','Gutter Pearls':'bead',
    'Rosewake':'seed','Ferry Wisp':'seed'
  })[name];
  sheets.push({id,name,tag,description,draw(c,t,rank){
    const a=sin(t*2), b=cos(t*2), pulse=(1+sin(t*3))/2;
    function fill(path,color,outline=0){
      c.fillStyle=color;c.fill(path);
      if(outline){c.strokeStyle=ink;c.lineWidth=outline;c.stroke(path)}
    }
    function oval(x,y,w,h,col,angle=0){let p=new Path2D();p.ellipse(x,y,Math.abs(w),Math.abs(h),angle,0,PI*2);fill(p,col)}
    function path(d,col=mid,line=2){fill(new Path2D(d),col,line)}
    function line(d,col=lit,w=2){c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(d))}
    function glow(x,y,r,col=lit){
      const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'80');g.addColorStop(1,col+'00');oval(x,y,r,r,g)
    }
    function at(x,y,r,fn,s=1,h=s){c.save();c.translate(x,y);c.rotate(r);c.scale(s,h);fn();c.restore()}
    function pair(fn){for(let sign of [-1,1])at(0,0,0,()=>fn(sign),sign,1)}
    function eye(x,y,r,col=white){
      if (motif) return at(x,y,0,()=>{
        glow(0,0,3.7);
        if (motif==='grate') {
          path('M-1.4 1V0A1.4 1.4 0 0 1 1.4 0V1Z',ink,0);
          for(let i=-1;i<=1;i++) oval(.66*i,0,.19,.83-i*i*.22+.12*a,col);
        } else if (motif==='rune') {
          path('M0 -1.5L1.3 0L0 1.5L-1.3 0Z',ink,0);
          line('M0 -1L.85 0L0 1L-.85 0Z M0 -.55V.55',col,.16);
        } else if (motif==='mouth') {
          oval(0,0,1.24,1.1,col); oval(0,0,1,.45+.42*pulse,ink);
          for(let i=-1;i<=1;i++) oval(.5*i,-.35+.1*i*i,.1,.21,col);
        } else if (motif==='star') {
          at(0,0,t*.5,()=>path('M0 -1.6L.37 -.37L1.6 0L.37 .37L0 1.6L-.37 .37L-1.6 0L-.37 -.37Z',col,.12));
        } else if (motif==='visor') {
          path('M-1.95 -.65L0 -.4L1.95 -.65L1.4 .6L0 .86L-1.4 .6Z',ink,0);
          line('M-1.4 -.21L0 .2L1.4 -.21',lit,.22);oval(a*.82,0,.24,.24,col);
        } else if (motif==='bead') {
          oval(0,0,1,1.19,ink);oval(-.3,-.42,.22,.3,col);
        } else {
          for(let i=0;i<7;i++)oval(cos(i*.9+t)*.86,sin(i*.9+t)*.86,.31,.31,col);
          oval(0,0,.5,.5,dark);
        }
      },r);
      oval(x,y,r*1.5,r*1.34,ink);glow(x,y,r*3.6);oval(x,y,r,r*(.91+.09*b),col);oval(x+r*.3*a,y,r*.21,r*.78,ink);oval(x-r*.32,y-r*.35,r*.2,r*.2,'#fff')
    }
    function shard(x,y,r,l,w=8,col=lit){at(x,y,r,()=>{
      path('M0 0 L-'+w+' -'+l*.55+' L0 -'+l+' L'+w+' -'+l*.42+'Z',col,1);
      path('M0 0 L0 -'+l+' L'+w+' -'+l*.42+'Z',dark+'99',0)
    })}
    function orb(x,y,r,col=mid){
      const g=c.createLinearGradient(x,y-r,x,y+r);
      g.addColorStop(0,lit);g.addColorStop(.26,col);g.addColorStop(1,ink);
      oval(x,y,r+2,r+2,ink);oval(x,y,r,r,g);oval(x-r*.36,y-r*.59,r*.22,r*.07,white,-.4)
    }
    c.save();c.lineJoin=c.lineCap='round';
    c.fillStyle=ink;c.fillRect(0,0,360,240);c.translate(180,126);
    glow(0,-20,194,mid);
    for(let i=0;i<28;i++){
      const x=sin(i*51)*190, h=14+cos(i)*24;
      path('M'+x+' 110l-9 -'+(55+h)+' 14 -'+(22+h)+' 6 102Z',ink+'58',0)
    }
    oval(0,80,126,13,ink+'91');oval(0,78,78,7,ink);
    for(let i=0;i<45;i++){
      c.globalAlpha=.15+.45*sin(i*5+t)**2;
      const x=sin(531*i)*168, y=92-(i*47+t*(3+i%5))%200;
      oval(x,y,i%3*.65,i%3*.85,lit)
    }
    c.globalAlpha=1;
    const tools={c,t,a,b,pulse,at,oval,path,line,eye,glow,pair,orb,shard,dark,mid,lit,white,ink};
    if (rank && window.paintLineage) window.paintLineage(name,rank,tools,paint);
    else paint(tools);
    c.restore()
  }})
}
add('Vesper Crown','Lure','Folds its eye-spotted wings around a stolen light. Follow the light and it snaps shut.',2,({at,a,b,pair,path,eye,oval,lit,mid,dark,white,line})=>{
 at(0,5*a,0,()=>{
 pair(()=>at(0,0,a*.17,()=>{
 path('M3 10 Q33 -74 126 -80 Q119 -39 92 -28 L108 -25 Q94 4 56 7 Q100 31 66 78 Q61 47 27 45Z',dark);
 path('M12 3 Q51 -56 115 -71 Q80 -11 12 3M23 10 Q82 18 69 58 Q59 30 23 10',mid,0);
 for(let i=0;i<5;i++)line('M14 5Q50 -12 '+(115-i*9)+' '+(-70+i*13),lit,1);
 eye(67,-31,12);eye(47,24,6);line('M4 -17 Q16 -61 41 -53',white)
 }));oval(0,0,12,34,dark);eye(0,-7,9);oval(0,19,4,9,lit)
 })
});
add('Kilnback','Guard','Hunkers over a furnace. Its plates fan apart to vent heat before a rush.',1,({a,pulse,at,orb,eye,pair,shard,path,glow,lit,dark,white})=>{
 pair(()=>{path('M22 17L64 -4L90 19L94 57L105 75L61 74L54 38L27 48Z',dark);shard(76,36,.24,38,19)});
 at(0,6*a,0,()=>{orb(0,0,60);for(let i=-3;i<=3;i++)shard(0,13,i*(.42+pulse*.055),99-Math.abs(i)*5,23,dark);
 glow(0,15,54);eye(0,6,17);for(let i=-2;i<=2;i++)shard(i*11,52-Math.abs(i)*4,0,20,3,white)})
});
add('Toll Diver','Ambush','Hangs like a silent bell, then plunges straight down. Its clapper stays exposed on the rebound.',0,({a,t,at,orb,path,line,lit,dark,white,eye})=>{
 const y=-23+62*Math.max(0,sin(t*2))**6;
 line('M0 -130V'+(y-22),lit,4);
 at(0,y,.13*a,()=>{orb(0,-40,14);path('M-68 17Q-41 5 -41 -26Q0 -70 41 -26Q41 5 68 17Q0 46 -68 17Z');
 path('M-61 18Q0 1 61 18Q0 43 -61 18',dark);line('M-50 5Q0 -12 50 5',white,3);
 at(0,13,.43*a,()=>{line('M0 0V38',lit,6);orb(0,38,15)});eye(0,-18,11)})
});
add('Rushwick','Pursuit','Scampers between pools of light. Its long candle gutters just before it leaps.',3,({a,b,at,oval,path,line,lit,dark,eye,glow,white})=>{
 at(12*a,10+4*b,-.1,()=>{
 for(let i=0;i<4;i++)at((i-1.5)*25,10,.48*sin(i*2+a*2),()=>path('M-10 0L10 -4L-4 39L13 48L-11 47Z',dark));
 line('M-39 6C-150 20 -75 -82 -128 -58',lit,5);oval(-10,0,61,26,dark);path('M20 -1L11 -46L38 -25L51 -54L55 -20L88 1L58 16L21 14Z');eye(50,-12,7);
 path('M-32 -13L-40 -57H-16L-13 -14Z',white);glow(-28,-67,34);
 path('M-28 -57Q-50 -69 '+(-19+a*13)+' -96Q-11 -62 -28 -57',lit,0)
 })
});
add('Lace Mother','Brood','Suspends her young between silk strands. Disturbing one strand wakes the whole clutch.',5,({a,t,at,orb,eye,line,pair,lit,dark,white})=>{
 pair(()=>{for(let i=0;i<4;i++){
 const x=52+i*22,y=56-14*i+sin(i+t*4)*11;
 const d='M15 5L'+(x-10)+' '+(-63+i*17)+'L'+x+' '+y;
 line(d,dark,10);line(d,lit,2);
 if(i%2){line('M'+x+' '+y+'v25',white,1);orb(x,y+27,8)}
 }});orb(0,-23+5*a,43);orb(0,18,28);pair(()=>{eye(10,17,7);eye(21,9,4);eye(12,-34+5*a,10)})
});
add('Reed Choir','Chorus','Its throat fills like a lantern. Sidestep the tongue and watch for a sweep on either flank.',6,({a,pair,oval,eye,line,lit,dark,mid,white})=>{
 oval(0,58,98,21,dark);oval(0,50,97,18,lit);
 pair(()=>{oval(50,14,24,38,mid,.58);oval(41,44,26,8,dark)});
 oval(0,0,54,50,mid);oval(0,16,30+6*a,26+7*a,'#ffcb63');
 oval(0,-26,56,30,mid);pair(()=>{oval(34,-50,21,21,lit);eye(34,-50,15,white)});
 line('M-36 -24Q0 -15 36 -24',dark,4)
});
add('Icebound Orrery','Orbit','A broken moon with a moving cage. The gaps in its orbit are safe to cross.',4,({a,t,at,oval,orb,eye,shard,lit,line})=>{
 at(0,a*9,0,()=>{orb(0,0,41);eye(0,0,17);
 for(let i=-1;i<=1;i++)at(0,0,.78*i+.2*a,()=>{oval(0,0,106,25,lit+'1b');line('M-106 0A106 25 0 1 0 106 0A106 25 0 1 0 -106 0',lit,1);
 for(let j=0;j<4;j++){const p=j*PI/2+t*(1+i*.31);shard(cos(p)*101,sin(p)*25,p+1,29,7)}})})
});
add('Ash Pilgrim','Decoy','A tired traveler leans on a staff. Its shadow walks in the opposite direction.',7,({a,at,pair,oval,path,line,eye,lit,white,dark,orb})=>{
 at(-50*a,9,.4*a,()=>{path('M-52 61Q0 38 -23 -12Q0 -64 28 -10L65 58Z',ink);eye(0,-11,5)});
 at(20*a,0,.08*a,()=>{line('M57 74L72 -59',lit,5);orb(72,-60,13);path('M-24 -30Q-41 -53 18 -89L13 -65Q40 -37 30 -18L62 8L28 7L51 69L10 54L-13 78L-24 54L-58 66Z');
 path('M-22 -24Q-3 -74 23 -24L-3 -11Z',ink);eye(1,-31,6);line('M-23 -8Q3 6 27 -11L65 6',white,4);line('M-12 9L-24 51M18 15L31 48',dark,6)})
});
add('Ribbon Eel','Flank','Threads around columns in an S curve. The bright tip gives away its next turn.',0,({t,orb,eye,shard,lit})=>{
 for(let i=36;i>=0;i--){const p=i*.22+t*2,x=110-i*6.4,y=sin(p)*43,r=22-i*.51;shard(x,y,-1,2*r,r*.44);orb(x,y,r);if(!i)eye(x+7,y-4,8)}
});
add('The Unwritten','Swarm','Tears itself into a flock of loose pages. The only page with ink on it is the heart.',3,({t,at,path,line,eye,white,dark})=>{
 for(let i=0;i<15;i++){const p=i*2.4+t,r=15+i*7;at(cos(p)*r,sin(p)*r*.61,p*.7,()=>{
 path('M-18 -23L13 -19Q8 4 19 23L-12 16Z',white);line('M-11 -13L6 -10M-9 -6L4 -4M-8 1L7 3',dark,1);if(i===12)eye(0,5,9)})}
});
add('Hearth Thief','Lure','Carries a warm window on its back. Little legs give the false shelter away.',1,({at,t,a,b,path,line,eye,lit,dark,white,glow})=>{
 at(18*a,4*b,0,()=>{for(let i=-2;i<=2;i++)line('M'+i*18+' 25l'+(i*14)+' 15l'+(sin(i*2+t*6)*16)+' 31',lit,6);
 path('M-44 30V-35L0 -71L44 -35V28Z',dark);path('M-70 -21L-4 -88L67 -24L0 -52Z');glow(0,-8,40);path('M-22 -25H22V12H-22Z',white);line('M0 -25V12M-22 -7H22',dark,4);eye(-27,29,6);eye(27,29,6)})
});
add('Thornhart','Guard','Turns broadside to block a bridge. Its antlers snag in low arches.',6,({a,at,pair,line,path,eye,lit,dark,white})=>{
 at(0,a*4,.09*a,()=>{pair(()=>{line('M13 -16Q95 -8 104 -89M57 -22L54 -69L68 -97M83 -41L123 -52M54 -59L32 -78',lit,6);
 path('M14 2L67 -7L46 14L12 11Z',dark);path('M0 -34L33 -15L13 36L0 65Z',white);eye(16,2,7);line('M7 26L4 45',dark,3)})})
});
add('Drowned Parasol','Ambush','Drifts down from wet ceilings. Its veil trails behind and drags across the floor.',4,({t,at,a,b,line,path,lit,white,eye})=>{
 at(0,10*a,0,()=>{for(let i=-4;i<=4;i++)line('M'+i*13+' -20q'+(sin(i+t*3)*33)+' 42 0 '+(78+cos(i)*19),i%2?lit:white,i%2?3:6);
 at(0,-8,0,()=>{path('M-87 0Q-67 -86 0 -78Q68 -83 87 0Q60 -14 43 0Q21 -12 0 0Q-19 -15 -43 0Q-63 -16 -87 0Z');line('M-68 -17Q0 -41 68 -17',white,3);eye(0,-40,14)},1+b*.12,1)})
});
add('Cinder Wheel','Pursuit','Rolls faster downhill. A sharp turn sends it skidding wide.',1,({t,a,at,orb,shard,eye,lit,oval})=>{
 at(57*a,6,-2*cos(t*2),()=>{for(let i=0;i<16;i++)at(0,0,i*PI/8,()=>shard(0,-45,.63,34,13));orb(0,0,56);oval(0,0,44,44,ink);for(let i=0;i<8;i++)shard(0,0,i*PI/4,49,6);eye(0,0,17)})
});
add('Violet Seam','Ambush','A hairline crack opens into a mouth. Cross while the two halves are touching.',2,({at,pulse,pair,path,shard,eye,glow,dark,white})=>{
 glow(0,0,85);eye(0,0,19);pair(()=>at(pulse**2*41,0,0,()=>{path('M0 -101L61 -32L44 -9L79 27L0 87L17 28L2 14L23 -29Z',dark);for(let i=-3;i<=3;i++)shard(42-i*i*2,i*18,-1.5,42-i*i*2,8,white)}))
});
add('Rosewake','Brood','Unfurls petal by petal. Each one breaks away as a drifting seed.',5,({t,pulse,at,eye,path,line,lit,white,dark})=>{
 for(let i=0;i<14;i++)at(0,0,i*2.4+t*.28,()=>{path('M0 0Q-50 -44 0 -89Q46 -27 0 0');line('M0 -9L0 -72',lit,2)},.6+.45*pulse,1-i*.04);eye(0,0,17)
});
add('Bog Stilts','Flank','Picks its way across deep water. Its reflection pauses a step before it does.',6,({a,b,t,at,line,path,orb,eye,lit,dark})=>{
 for(let i=0;i<3;i++){let x=(i-1)*41;const d='M'+(a*21)+' -31L'+(x*2)+' -4L'+(x*2+sin(t*3+i*2)*18)+' 75';line(d,dark,10);line(d,lit,2);orb(x*2,-4,8)}
 at(a*21,-41+4*b,0,()=>{orb(0,0,33);path('M15 1L90 19L21 16Z',lit);eye(11,-7,10)})
});
add('Mourning Fan','Guard','The owl spreads its wings. Leave the mark and jump the low sweep.',7,({a,at,pair,oval,path,eye,dark,mid,white})=>{
 pair(()=>at(17,8,.12*a,()=>{for(let i=0;i<5;i++)oval(40,8-i*12,58-i*2,11,i%2?mid:dark,.45-i*.22)}));
 oval(0,14,38,52,mid);at(0,-27,.18*a,()=>{path('M0 -14C-41 -61 -73 4 0 43C73 4 41 -61 0 -14Z',white);pair(()=>eye(19,2,11));path('M-6 10H6L0 27Z',dark)})
});
add('Pocket Eclipse','Orbit','Steals the lantern glow a little at a time. Its satellites return light when caught.',3,({t,glow,oval,shard,orb,a})=>{
 glow(0,0,120);for(let i=0;i<27;i++)shard(0,0,i*PI*2/27+t*.2,68+12*sin(i*7+t),4);
 oval(13*a,0,53,53,ink);for(let i=0;i<3;i++)orb(cos(t*2+i*2.1)*117,sin(t*2+i*2.1)*61,9)
});
add('Tin Procession','Chorus','Tiny armored pilgrims balance on one another. The leader changes when the tower tips.',4,({a,at,orb,path,eye,line,white,dark})=>{
 for(let i=0;i<4;i++)at(i*i*a*4,52-i*40,.08*i*a,()=>{orb(0,0,24);path('M-34 -5L-18 -23L15 -23L34 -5Z');eye(0,3,7);line('M-19 9L-28 19M19 9L28 19',white,5)})
});
add('The Borrower','Decoy','Pretends to be a chest until the tongue finds a loose coin.',5,({a,pulse,at,path,line,orb,eye,shard,lit,dark,white})=>{
 path('M-60 14H60V65H-60Z',dark);line('M-44 15V59M44 15V59',lit,7);
 for(let i=-4;i<=4;i++)shard(i*12,20,0,16,5,white);
 at(-59,12,-pulse*.55,()=>{path('M0 0V-33Q57 -58 118 -33V0Z');eye(61,-21,13)});
 line('M0 8Q97 -30 91 23T132 36',lit,8);orb(132,36,8)
});
add('Ferry Wisp','Lure','Paddles across a chasm, leaving stepping stones that vanish in reverse order.',0,({at,a,b,oval,orb,eye,line,path,lit,white})=>{
 for(let i=-3;i<=3;i++)oval(i*40,65,16,4,lit+'66');
 at(a*65,b*10,0,()=>{path('M-79 0Q0 36 72 -3L38 30L-42 28Z');orb(0,-14,26);eye(8,-18,9);line('M-21 -61L'+(39+b*41)+' 48',white,4)})
});
add('Rust Kite','Flank','Banks hard around your lantern, diving from the side where the light falls off.',1,({t,a,b,at,pair,path,line,eye,lit,dark})=>{
 at(48*a,17*b,.5*b,()=>{pair(()=>{path('M0 -14L98 -65L69 -9L80 -13L32 25L0 13Z');path('M0 9L72 -42L51 -9Z',dark);line('M7 14Q39 37 '+(19+b*29)+' 72',lit,3)});eye(0,0,12)})
});
add('Gutter Pearls','Swarm','Drops gather into a single watching face. A loud sound scatters them again.',4,({pulse,orb,eye,t})=>{
 for(let i=26;i>=0;i--){let r=Math.sqrt(i)*(6+17*pulse**3);orb(cos(i*2.4+t)*r,sin(i*2.4+t)*r*.61,19-i*.44)}eye(0,0,11)
});
add('Chapel Organ','Chorus','Each pipe sustains a different tone. A rising chord reveals which lane will flare.',2,({t,at,path,oval,eye,glow,lit,dark})=>{
 for(let i=-4;i<=4;i++){let y=-50+Math.abs(i)*16+sin(i+t*3)*24;at(i*23,y,0,()=>{path('M-10 0H10V'+(60-y)+'H-10Z');oval(0,0,10,6,ink);glow(0,-8,23);if(i%2===0)eye(0,20,6)})}
});
add('Bramble Ram','Pursuit','Lowers its mossy horns and commits to a single straight path.',6,({at,pulse,pair,orb,shard,path,eye,white,dark})=>{
 at(0,5,0,()=>{pair(()=>{path('M11 6Q117 41 92 -73Q72 -14 15 -38Z',white);for(let i=0;i<5;i++)shard(30+i*11,4,i*.27,58,13,dark)});orb(0,0,45);pair(()=>eye(16,5,8));orb(0,29,17)},.74+.44*pulse**4)
});
add('Salt Scribe','Orbit','Draws a slow spiral in salt. Step through the gap before it completes the circle.',7,({at,t,line,eye,path,lit,white})=>{
 at(0,0,t,()=>{for(let i=0;i<86;i++){const p=i*.14;line('M'+cos(p)*i+' '+sin(p)*i+'l2 2',lit,2)}
 at(69,-49,.6,()=>{path('M0 33Q-44 -7 0 -60Q23 -12 0 33Z',white);line('M0 41V-38',ink,2)})});eye(0,0,16)
});
add('Wax Twins','Decoy','One twin casts a shadow, the other melts. They trade places when their flames meet.',3,({pair,at,a,b,orb,eye,path,glow,lit,white,oval})=>{
 oval(64*a,68,45,7,ink);pair(()=>at(64*a,12*b,0,()=>{path('M-22 -38Q-15 53 -44 56H36Q14 42 22 -38Z',white);glow(0,-57,37);shardFlame();function shardFlame(){path('M0 -33Q-31 -50 6 -85Q21 -49 0 -33Z',lit)}eye(0,-4,11)}))
});
add('Magenta Maw','Ambush','Blooms from a floor drain. Its teeth open in a wave from the center outward.',5,({a,t,oval,shard,eye,dark,lit})=>{
 oval(0,32,133,40,dark);oval(0,32,117,31,ink);
 for(let i=-6;i<=6;i++)shard(i*17,35,i*.09,46+35*sin(t*3-i*i*.1),9);eye(0,24,15)
});
add('Windspool','Pursuit','Unwinds into a spring, then vaults a low wall and winds up again.',0,({a,pulse,line,orb,eye,lit,white})=>{
 const h=4+8*pulse;for(let i=0;i<10;i++){let y=66-i*h;line('M-35 '+y+'q-22 -15 35 -10t35 2q-10 13 -70 '+(8-h),i%2?lit:white,4)}
 orb(0,56-10*h,26);eye(0,55-10*h,12)
});
add('Hearth Bat','Brood','A glowing throat marks the start of a dive. Sidestep the flight path and keep clear of the ember.',1,({a,at,pair,oval,path,eye,dark,mid,lit})=>{
 pair(()=>at(12,0,.3*a,()=>{path('M0 21Q33 -88 108 -29Q86 -28 79 16Q54 -12 42 31Q24 5 0 42Z',mid);path('M5 -12L41 -67L30 -9Z',dark)}));
 oval(0,10,24,43,dark);oval(0,23,14,18,lit);oval(0,-11,33,27,dark);pair(()=>eye(14,-14,9))
});
add('Night Nursery','Brood','Carries a nest of sleeping stars. The little ones open their eyes from left to right.',2,({a,t,pair,path,orb,eye,line,lit,dark})=>{
 pair(()=>{line('M12 46Q105 36 107 -76M51 29L81 -45M83 -8L126 -30',lit,4)});
 for(let i=-2;i<=2;i++){let y=-27+Math.abs(i)*12+7*sin(t*3+i);orb(i*29,y,22);if(sin(t*3-i)>.05)eye(i*29,y,8)}
 path('M-100 1Q0 42 100 1Q0 133 -100 1Z',dark);line('M-66 26Q0 70 66 26',lit,4)
});
})();
