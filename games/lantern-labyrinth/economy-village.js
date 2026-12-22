// Bellwick in late afternoon. Cache the landscape until the settlement changes.
// Coordinates are in the same 1080 x 470 painting at every resolution.
(() => {
'use strict';
const tau=2*Math.PI;
function create(canvas){
    const plate=document.createElement('canvas'),screen=canvas.getContext('2d');
    let c,seed,key,scale,dx,dy;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function path(x,y,...pts){
        c.beginPath();c.moveTo(x,y);
        for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    }
    function poly(color,...pts){path(...pts);c.closePath();c.fillStyle=color;c.fill()}
    function line(color,width,...pts){path(...pts);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
    function box(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
    function oval(color,x,y,r,h=r){
        c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=color;c.fill();
    }
    function gradient(y,h,...colors){
        const g=c.createLinearGradient(0,y,0,h);
        colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
        return g;
    }
    function halo(x,y,r,col){
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,col);g.addColorStop(1,'transparent');
        box(g,x-r,y-r,2*r,2*r);
    }
    function pine(x,y,h,dark,bright){
        box(dark,x-.025*h,y-h,.05*h,h);
        for(let i=0;i<5;i++){
            const v=y-h+i*h*.145,w=h*(.091+i*.036),a=v+.31*h;
            poly(dark,x,v,x+w,a,x,a-.06*h,x-w,a);
            poly(bright,x,v,x+.65*w,a-.085*h,x+.2*w,a-.12*h,x,a-.055*h);
        }
    }
    function bush(x,y,r,autumn=false){
        const colors=autumn?['#673c47','#ad4f37','#da7540','#ffb84e']:['#143940','#245956','#4d7853','#93a547'];
        oval('#102f3844',x,y,r*1.45,.34*r);
        box('#663c39',x-r*.09,y-r,r*.18,r);
        for(let i=0;i<11;i++){
            const a=random()*tau,d=random()*.76*r,u=x+Math.sin(a)*d,v=y-r+Math.cos(a)*d,s=r*(.4+random()*.34);
            oval(colors[v<y-r?1:0],u,v,s);
            oval(colors[2],u+s*.11,v-s*.34,s*.83,s*.67);
            oval(colors[3],u+s*.32,v-s*.7,s*.39,s*.27);
        }
    }
    function mountains(){
        box(gradient(-10,155,'#6d7499','#ffc491','#ffe8a1'),-100,-100,1280,280);
        halo(663,68,180,'#fff1ab');oval('#fff3c7',663,68,28);
        for(let i=0;i<70;i++)oval('#ffe2b63d',random()*1080,random()*85,8+random()*80,.8+random()*3);
        for(let i=0;i<3;i++){
            const pts=[-100,180],span=[98,67,39][i];
            for(let x=-100;x<1200;x+=span){
                const y=84+i*28-60*Math.abs(x-655)/650-random()*span*.57;
                pts.push(x,y);
                if(i===2)for(let j=0;j<12;j++)pine(x+random()*span,y+22,19+random()*28,'#315266','#4d6a75');
            }
            poly(['#ac8192','#71658a','#315266'][i],...pts,1200,180);
            if(!i)for(let j=4;j<pts.length-2;j+=2){
                const x=pts[j],y=pts[j+1];
                if(y<pts[j-1]&&y<pts[j+3])poly('#ffc99788',x,y,x+99,pts[j+3],x+145,120,x+12,y+21,x+3,y+14);
            }
        }
        box(gradient(114,180,'#fbc89100','#ffd39866'),0,114,1080,66);
    }
    function landscape(dry){
        mountains();
        poly(gradient(128,470,'#bdad59','#798d51','#377163','#194454'),-100,108,-20,118,245,132,432,151,671,158,950,128,1180,102,1180,540,-100,540);
        for(let i=0;i<5300;i++){
            const x=random()*1090,y=135+random()*340;
            if(y<159-Math.abs(x-650)*.06)continue;
            oval(i%2?'#f2d56421':'#0e3e4525',x,y,random()*13,random()*2.4);
        }
        for(let i=0;i<100;i++){
            const x=random()*1090;
            if(x>594&&x<793)continue;
            pine(x,166-Math.abs(x-610)*.05+random()*17,26+random()*65,'#1b464e','#326155');
        }
        for(const x of [54,130,219,516,780,1040])bush(x,170,26,true);
        c.save();
        path(608,149,688,157,762,152,840,164,870,550,578,550);c.closePath();c.clip();
        const river=new Path2D('M690 154 C 818 158 760 177 700 202 S640 246 697 281 S800 330 712 385 S665 465 809 550');
        const layers=dry?[['#6a5143',97],['#be8856',88],['#deaa66',74],['#efc17d',53],['#8f6746',40],['#245d63',33],['#498f89',23]]:
            [['#6a5a48',97],['#e9b66c',88],['#216671',80],['#318b91',67]];
        for(const [col,w] of layers){
            c.strokeStyle=col;c.lineWidth=w;c.stroke(river);
        }
        // Sample the same riverbed in both seasons so a low waterline
        // exposes stones without rearranging trees elsewhere in the scene.
        for(let i=0;i<380;i++){
            const x=586+random()*242,y=163+random()*320;
            c.lineWidth=67;
            if(!c.isPointInStroke(river,...project(x,y)))continue;
            const r=random()*11;
            if(dry){
                c.lineWidth=23;
                if(!c.isPointInStroke(river,...project(x,y))){
                    oval('#9460418a',x,y,r*.65,1.7);
                    oval('#ffdb94cb',x+1,y-1.4,r*.53,1);
                    continue;
                }
            }
            oval(i%3?'#9fe5c070':'#165a7466',x,y,r,1);
        }
        c.restore();
        for(const x of [562,598,824,842,774])bush(x,188,10+random()*11,true);
    }
    function project(x,y){return [x*scale+dx,y*scale+dy]}
    function route(w,...pts){
        line('#67523b73',w+4,...pts);
        line('#d69c5e',w,...pts);
        line('#ffda8d88',w*.58,...pts);
    }
    function farm(x,y,irrigated,dry){
        poly('#503f36',x,y,x+116,y-14,x+160,y+28,x+31,y+45);
        for(let i=0;i<11;i++){
            const a=x+i*10.4,b=y-i*1.32;
            line(irrigated?'#60b7af':'#875737',4,a+4,b+1,a+36,b+43);
            for(let j=0;j<10;j++){
                const k=a+j*3.42,l=b+j*4.55;
                if(dry&&!irrigated&&(i+j)%3===0)continue;
                oval(irrigated?'#6e9540':dry?'#995533':'#c58c37',k,l,5,dry&&!irrigated?2:4);
                oval(irrigated?'#cae563':dry?'#dea75c':'#ffd370',k+1,l-3,4,2);
            }
        }
    }
    function cottage(x,y,s,roof=0,tower=false){
        c.save();c.translate(x,y);c.scale(s,s);
        oval('#23363861',-13,-2,63,13);
        const [shadow,tile,trim]=[['#5d3044','#a84339','#fd9960'],['#1b3c52','#226071','#70bfaf'],['#523045','#844567','#eb9979']][roof];
        poly('#7c4b40',-41,-41,11,-32,11,0,-41,-10);
        poly('#f5c58a',11,0,48,-11,48,-46,27,-68,11,-38);
        for(const i of [-40,-15,10,46])line('#4c3432',3,i,i===46?-44:-39,i,i===10?0:-9);
        for(const i of [-31,-7,34]){
            box('#473441',i,-30,9,14);
            box('#ffb349',i+1,-29,7,11);
            box('#ffed98',i+2,-27,5,9);
            line('#954339',1,i+4,-29,i+4,-18);
            halo(i+4,-24,13,'#ff9d384e');
        }
        poly('#41303a',17,-3,17,-21,23,-24,29,-21,29,-6);
        oval('#ffd074',25,-13,1.5);
        poly(shadow,-50,-42,-22,-84,29,-75,56,-42,10,-31);
        poly(tile,-49,-46,-22,-85,29,-76,10,-36);
        for(let i=0;i<6;i++)line('#fbb17559',1.7,-46+4*i,-48-6*i,8+3*i,-38-6*i);
        poly('#f0b875',13,-36,30,-69,51,-43);
        line('#592e35',4,9,-34,29,-75,54,-41);
        line(trim,3,-21,-85,29,-76,54,-42);
        line(trim,2,11,-35,29,-76);
        oval('#6c3632',30,-48,5);oval('#ffde81',30,-48,3);
        if(tower){
            box('#b7775a',-18,-129,31,57);
            box('#ebba82',0,-129,13,57);
            box('#473847',-16,-119,27,19);
            oval('#ffcd67',-3,-111,6,8);
            box('#fedb87',-11,-106,16,2);
            poly(shadow,-27,-119,-3,-181,20,-119,-7,-114);
            poly(tile,-3,-181,-6,-118,20,-119);
            line(trim,2,-3,-181,20,-119);
            line('#572e32',2,-3,-177,-3,-198);
            poly('#e6553a',-2,-196,25,-192,8,-186,-2,-188);
        }else{
            box('#693d36',-25,-88,10,19);box('#bd805a',-21,-88,6,19);box('#563239',-27,-92,14,5);
        }
        c.restore();
    }
    function market(x,y,col){
        oval('#14303955',x,y,27,7);
        for(const a of [-18,17])box('#523032',x+a,y-29,3,29);
        box('#b1723e',x-20,y-11,40,11);
        for(let i=-3;i<4;i++){
            oval(i%2?'#ef7138':'#c6d654',x+i*5,y-12,3);
            const a=x+i*6,paint=i%2?col:'#ffe7ac';
            poly(paint,a-3,y-22,a+2,y-35,a+8,y-35,a+3,y-22);
            oval(paint,a,y-22,3.4,5);
        }
    }
    function paint(homes,businesses,d,dry){
        seed=47;
        landscape(dry);
        route(14,64,252,191,261,327,292,426,292,530,314,623,303,805,301,888,274,1103,302);
        route(12,219,261,286,212,403,201,505,227,595,213);
        route(16,380,204,426,292,351,377,310,480);
        route(d.road?25:11,351,377,212,339,111,385,-12,389);
        route(12,530,314,511,387,537,483);
        route(10,889,274,972,193,1061,174);
        if(d.irrigation)line('#63b1ac',7,727,222,857,242,1005,216);
        farm(795,194,d.irrigation,dry);
        farm(927,233,d.irrigation,dry);
        if(d.reserve)farm(845,380,true);
        for(let i=0;i<24;i++){
            const x=45+random()*1045;
            if(x<160||x>980)pine(x,210+random()*190,57+random()*78,'#19454a','#387265');
        }
        const sites=[[327,198,.62],[495,222,.72],[180,244,.83],[295,272,.91],[218,413,1.1],
            [251,199,.63],[563,288,.79],[422,426,1.04],[844,287,.71],[139,340,1.04],
            [605,388,.84],[976,361,.89],[123,229,.72],[535,188,.51],[1020,205,.76],
            [454,181,.51],[276,352,.72],[347,239,.53],[227,262,.63],[908,359,.95],
            [801,444,.92],[175,443,.84],[108,414,.96],[596,452,.97],
            [864,194,.53],[931,181,.53],[283,436,.91],[452,274,.65],[370,397,.66],
            [981,172,.51],[129,287,.64],[809,331,.66],[73,305,.76],[469,448,.87]];
        const places=sites.slice(0,homes);
        places.push([399,202,.81,1,true]);
        if(d.mill)places.push([597,226,.85,1]);
        if(d.bakery)places.push([351,319,.7,0]);
        if(d.loom)places.push([567,360,.86,2]);
        if(d.reserve)places.push([989,432,.92,1]);
        for(const [x,y,r] of [[250,233,18],[540,219,17],[329,343,22],[868,372,30],[170,295,32],[470,384,26],[591,338,16],[485,287,12]])bush(x,y,r,x%3!==0);
        for(const [x,y,s,roof,tower] of places.sort((a,b)=>a[1]-b[1]))cottage(x,y,s,roof??(x%3),tower);
        for(let i=0;i<Math.min(6,businesses);i++)market(363+i*45,254+(i%2)*16,['#dc5637','#28777c','#96527d'][i%3]);
        if(d.fairs)for(let i=0;i<15;i++){
            const x=303+i*17,y=193+23*Math.sin(i/15*Math.PI);
            poly(i%2?'#fbc868':'#d85042',x,y,x+14,y+1,x+6,y+16);
            line('#7c5335',1,x,y,x+17,193+23*Math.sin((i+1)/15*Math.PI));
        }
        if(d.well){
            oval('#504048',426,297,23,10);oval('#eac593',426,291,23,10);oval('#43a9ad',426,291,18,7);
            oval('#ffee95',426,289,5,14);halo(426,281,32,'#ffdf615e');
        }
        box('#54343c',631,296,157,22);
        for(let x=633;x<788;x+=9)box('#c78b54',x,294,7,17);
        for(const y of [291,312]){
            line('#f7c779',3,631,y,790,y);
            for(let x=636;x<790;x+=24)box('#754434',4+x,y-5,5,11);
        }
        for(let i=0;i<45;i++){
            const x=random()*1080,y=463+random()*52;
            if(x>283&&x<371||x>641&&x<747)continue;
            if(i%3)bush(x,y,17+random()*26,i%4===0);
            else pine(x,y,48+random()*92,'#12333d','#23615c');
        }
        for(const x of [16,1050])pine(x,468,254,'#102d3c','#1b5052');
        const vignette=c.createRadialGradient(521,235,180,521,235,611);
        vignette.addColorStop(0,'#15133300');vignette.addColorStop(1,'#07152895');
        box(vignette,-20,-35,1120,540);
    }
    const trails=[[180,262,327,292,426,292,530,314,623,303,805,301,888,274,985,288],
        [211,341,351,377,426,292,380,204],[190,258,286,212,403,201,505,227,592,217]];
    function draw(s,t=0){
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if(!screen||!w||!h)return;
        const d=s.done||{},homes=Math.min(34,Math.ceil(s.housing/3)),shops=Math.min(6,s.businesses);
        const ratio=Math.min(2,window.devicePixelRatio||1,1920/w);
        const width=Math.round(w*ratio),height=Math.round(h*ratio);
        const dry=s.weather===.43;
        const stamp=[width,height,homes,shops,dry,d.irrigation,d.loom,d.bakery,d.mill,d.road,d.well,d.reserve,d.fairs].join('/');
        if(stamp!==key){
            key=stamp;
            canvas.width=plate.width=width;canvas.height=plate.height=height;
            scale=Math.max(width/1080,height/470);dx=(width-1080*scale)/2;dy=(height-470*scale)/2;
            c=plate.getContext('2d');
            c.setTransform(scale,0,0,scale,dx,dy);
            c.lineCap=c.lineJoin='round';
            paint(homes,shops,d,dry);
        }
        c=screen;
        c.setTransform(1,0,0,1,0,0);c.drawImage(plate,0,0);
        c.setTransform(scale,0,0,scale,dx,dy);
        if(d.mill){
            c.save();c.translate(638,222);c.rotate(t*.62);
            for(let i=0;i<10;i++){
                c.rotate(tau/10);box('#633e36',-2,0,4,23);box('#ecb967',-6,19,12,4);
            }
            oval('#483538',0,0,6);oval('#eda961',0,0,3);c.restore();
        }
        for(let i=0;i<Math.min(38,s.population);i++){
            const pts=trails[i%3],n=pts.length/2-1;
            const f=(i*.754+t*(.13+.035*(i%4)))%(n*2),p=Math.min(f,2*n-f);
            const j=Math.min(n-1,Math.floor(p)),k=2*j;
            const x=pts[k]+(pts[k+2]-pts[k])*(p-j),y=pts[k+1]+(pts[k+3]-pts[k+1])*(p-j)+i%8-4;
            const a=Math.sin(t*8+i);
            oval('#33243375',x-1,y,5,2);
            line('#332732',2,x-a*2,y,x,y-4,x+a*2,y);
            oval(['#a43138','#245771','#78395c','#325048','#d38028'][i%5],x,y-6+Math.abs(a),3,4);
            oval('#ffce8c',x,y-10+Math.abs(a),2.6);
            oval('#49323a',x,y-11+Math.abs(a),3,1.8);
        }
        for(let i=0;i<41;i++){
            const x=(i*217.71)%1080+Math.sin(t+i)*8,y=464-(i*78.56+t*5)%290;
            oval('#ffe594cc',x,y,1+Math.sin(t*2+i)*.78);
        }
    }
    return {draw};
}
window.EconomyVillage={create};
})();
