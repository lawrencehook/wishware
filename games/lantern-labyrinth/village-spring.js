/* A dry well before the first investment. The windlass shares the original
   basin footprint. Commissioning either water project restores the jets. */
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)
        module.exports=factory(require('./heritage-town'),require('./discovery-model'),require('./last-ticket'));
    else root.VillageSpring=factory(root.HeritageTown,root.DiscoveryModel,root.LastTicket);
})(typeof globalThis==='undefined'?this:globalThis,function(Town,Discovery,Ticket){
    'use strict';
    const tau=Math.PI*2;
    const oak=0xab6344,walnut=0x66383a,bronze=0xa4562a,brass=0xf7b34f,light=0xffdf79,
        twine=0xf7cb8c,ink=0x1d263d,teal=0x217373,blue=0x4371ad,sky=0x8ed6ea;
    // Put the pump in front of the spring column, clear of Pip's perch on
    // the right. The spout faces the bucket, the lever turns away from Pip.
    const socketX=.014,socketY=.915,socketZ=.56;

    function dryWell(T,basin,found){
        const a=Town.brush(T,new T.MeshLambertMaterial({vertexColors:true}));
        const {box,round,ring,strut,dab,panel}=a;
        try{
            // Powder caught in a tipped bucket and scattered over the stones.
            round(0x554954,0,.675,0,.932,.012,'drum');
            const lip=(i,z,r)=>{
                const t=i*tau/12;
                return [-.51+r*Math.sin(t),.928+r*Math.cos(t),z];
            };
            for(let i=0;i<12;i++){
                const side=(c,z,r,end,d)=>panel(c,lip(i,z,r),lip(i+1,z,r),lip(i+1,end,d),lip(i,end,d));
                side(i%2?oak:walnut,.006,.173,.43,.24);
                side(bronze,.035,.187,.087,.195);
                side(brass,.376,.241,.43,.248);
                side(twine,.43,.248,.432,.202);
                side(walnut,.431,.203,.36,.183);
                panel(ink,lip(i,.36,.188),lip(i+1,.36,.188),[-.51,.928,.36]);
                panel(oak,lip(i,.006,.173),lip(i+1,.006,.173),[-.51,.928,.006]);
            }
            for(const [x,y,z,w,h,d] of [[-.51,.843,.414,.365,.187,.15],[-.46,.779,.526,.378,.189,.305],
                    [-.266,.707,.665,.457,.093,.319],[.017,.684,.596,.58,.043,.162]]){
                dab('bud',blue,x,y,z,w,h,d);
                dab('bud',sky,x+.035,y+.354*h,z+.014,w*.57,h*.55,d*.62);
            }
            for(let i=0;i<15;i++){
                const t=i*2.4,r=.51+.114*(i%4);
                dab('leaf',i%3?sky:blue,r*Math.sin(t),.694,r*Math.cos(t),.048,.044,.067);
            }

            // The crank, hanging line and red knot read from the inn door.
            for(const s of [-1,1]){
                const x=s*.83;
                box(walnut,x,1.55,-.18,.154,1.73,.173);
                box(oak,x,1.56,-.088,.108,1.51,.022);
                box(teal,x,1.03,-.18,.178,.225,.191);
                box(brass,x,1.14,-.18,.189,.047,.196);
                box(bronze,x,2.194,-.18,.191,.261,.208);
                box(brass,x,2.327,-.18,.214,.052,.227);
                box(ink,x,2.195,-.068,.088,.088,.03,0,0,Math.PI/4);
                box(light,x,2.195,-.049,.056,.056,.014,0,0,Math.PI/4);
                dab('peak',teal,x,2.43,-.18,.242,.193,.242);
            }
            strut(oak,-.99,2.198,-.18,.999,2.198,-.18,.134,'pole');
            strut(brass,.968,2.198,-.18,.968,1.898,.056,.056);
            strut(teal,.94,1.898,.056,1.121,1.898,.056,.092,'pole');
            const winding=new T.CylinderGeometry(.5,.5,1,8,1,true);
            for(let i=0;i<5;i++)dab(winding,i%2?twine:brass,-.576+i*.048,2.198,-.18,.208,.048,.208,0,0,Math.PI/2);
            strut(twine,-.51,2.167,-.095,-.51,1.353,.237,.03);
            for(const s of [-1,1])strut(bronze,-.51,1.353,.237,-.51+.219*s,.964,.289,.035);
            box(0xb43634,-.51,1.364,.236,.138,.106,.072,0,0,.25);
            for(const s of [-1,1])strut(0xe35737,-.51,1.348,.26,-.51+s*.099,1.242,.333,.052);

            // Eight bolt holes match the pump foot carried out of the mine.
            round(teal,socketX,.766,socketZ,.27,.174);
            round(bronze,socketX,.852,socketZ,.297,.072,'drum');
            round(brass,socketX,.901,socketZ,.269,.028,'drum');
            round(ink,socketX,socketY,socketZ,.164,.006,'drum');
            ring(light,socketX,socketY+.005,socketZ,.191,true);
            for(let i=0;i<8;i++){
                const t=(i+.5)*tau/8;
                box(ink,socketX+.211*Math.sin(t),socketY,socketZ+.211*Math.cos(t),.034,.008,.034,0,t);
            }

            const well=a.cast(basin,'Dry well · blue dust');
            well.rotation.y=.32;
            if(found){
                const pump=Discovery.build(T,0);
                // Undo the portable model's centering, seating the pump on
                // the collar by its brass foot instead of its wider handle.
                const foot=pump.geometry.boundingBox.min.y,p=pump.geometry.attributes.position;
                let left=Infinity,right=-Infinity;
                for(let i=0;i<p.count;i++)if(p.getY(i)===foot){
                    left=Math.min(left,p.getX(i));right=Math.max(right,p.getX(i));
                }
                const size=.43/(right-left);
                pump.scale.setScalar(size);
                pump.geometry.translate(-(left+right)/2,0,0);
                pump.position.set(socketX,socketY-size*foot,socketZ);
                pump.rotation.y=.46;
                well.add(pump);
            }
            return well;
        }finally{a.finish()}
    }
    // A folded ticket straddles the stone lip. Its eight enamel marks
    // follow the commissions in order. The thread echoes the old bucket.
    function ticketModel(T,basin,record){
        const a=Town.brush(T,new T.MeshLambertMaterial({vertexColors:true}));
        const {box,panel,dab,strut}=a;
        try{
            const card=new T.Shape();
            card.moveTo(-.26,-.15).lineTo(.26,-.15).lineTo(.295,-.115).lineTo(.295,-.048)
                .quadraticCurveTo(.211,0,.295,.048).lineTo(.295,.115).lineTo(.26,.15)
                .lineTo(-.26,.15).lineTo(-.295,.115).lineTo(-.295,.048)
                .quadraticCurveTo(-.211,0,-.295,-.048).lineTo(-.295,-.115).closePath();
            dab(new T.ExtrudeGeometry(card,{depth:.027,bevelEnabled:false,curveSegments:5}),bronze,0,0,0,1,1,1);
            dab(new T.ShapeGeometry(card,5),brass,0,0,.028,.965,.94,1);
            panel(bronze,[-.243,.144,0],[.243,.144,0],[.243,-.139,-.115],[-.243,-.139,-.115]);
            strut(light,-.248,.145,0,.248,.145,0,.018,'pole');
            box(ink,0,0,.03,.377,.219,.006);
            box(teal,0,0,.035,.355,.198,.005);
            const bell=new T.Shape();
            bell.moveTo(-.09,-.048).lineTo(.09,-.048).quadraticCurveTo(.062,-.026,.062,.013)
                .bezierCurveTo(.062,.082,-.062,.082,-.062,.013).quadraticCurveTo(-.062,-.026,-.09,-.048).closePath();
            dab(new T.ShapeGeometry(bell,6),light,0,0,.039,1,1,1);
            dab('bud',brass,0,.065,.04,.045,.046,.016);
            dab('bud',brass,0,-.064,.04,.042,.043,.016);
            box(brass,0,-.041,.041,.166,.013,.004);
            for(let i=0;i<8;i++){
                const side=i<4?-1:1,y=.069-.046*(i%4);
                const pick=i<5?record.works[i]&1:Number(record.council[i-5]);
                box(pick?0xff9b58:0x86fff1,side*.14,y,.039,.023,.023,.006,0,0,Math.PI/4);
                box(bronze,side*.212,y,.03,.009,.029,.006);
            }
            panel(0xb43634,[-.239,.096,.034],[-.214,.092,.035],[-.283,.18,.022],[-.337,.175,.027]);
            panel(0xe35737,[-.239,.096,.034],[-.214,.092,.035],[-.194,.203,.017],[-.226,.228,.018]);
            dab('bud',0xdd4638,-.233,.099,.041,.065,.055,.029);
            const result=a.cast(basin,'The last ticket',Ticket.mark.x,1.005,Ticket.mark.z);
            result.rotation.set(-.32,Math.atan2(Ticket.mark.x,Ticket.mark.z),0,'YXZ');
            return result;
        }finally{a.finish()}
    }
    function build(T,basin,pool,streams,heritage){
        let dry,ticket;
        function setWorks(works,record){
            const wet=works.includes(0)||works.includes(1);
            if(!wet&&!dry)dry=dryWell(T,basin,heritage.found&1);
            if(dry)dry.visible=!wet;
            pool.visible=streams.visible=wet;
            // The first half is the opposed X pair. The mill diverts the
            // remaining pair. Suppress the corresponding splashes too.
            const mill=works.includes(1);
            pool.material.uniforms.mill.value=mill;
            streams.geometry.setDrawRange(0,streams.geometry.index.count/(mill?2:1));
            const complete=wet&&Ticket?.ready(record);
            if(complete&&!ticket)ticket=ticketModel(T,basin,record);
            if(ticket)ticket.visible=complete;
        }
        setWorks(heritage.works,heritage);
        return {setWorks};
    }
    return {build};
});
