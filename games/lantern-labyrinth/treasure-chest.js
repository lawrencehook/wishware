// Bellwick's salvage chest. +Z faces the player. The barrel lid is authored
// around its rear pin, so it opens without translating the hinge or the loot.
(function(root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./heritage-town'));
    else root.TreasureChest = factory(root.HeritageTown);
})(globalThis, function(Town) {
    'use strict';
    const pi = Math.PI, sides = [-1,1], pivot = .365, seam = .5;
    const ink = 0x251829, bark = 0x4c2725, oak = 0x965031, honey = 0xc2763b, grain = 0xda904c;
    const deep = 0x123e49, teal = 0x1a817a, jade = 0x6bc5a2, bronze = 0x8d482c;
    const brass = 0xe79b40, gilt = 0xffcb65, light = 0xffdf79, wine = 0x581d39, ruby = 0xd43832;

    function relief(T, path, depth, bevel = 0) {
        const shape = new T.Shape(path.map(([x,y]) => new T.Vector2(x,y)));
        const geo = new T.ExtrudeGeometry(shape, {depth, bevelEnabled:!!bevel,
            bevelSize:bevel, bevelThickness:bevel, bevelSegments:1});
        return geo.translate(0,0,-depth/2);
    }

    // A softly ridged lining sits below the rim. Loot stays below the lid
    // insert even at the start of the opening swing.
    function lining(T, {box, dab, round}, cloth) {
        box(ink,0,.126,0,.99,.106,.59);
        for (const s of sides) {
            box(cloth,0,.32,s*.281,.982,.30,.034,s*.086);
            box(cloth,s*.48,.32,0,.038,.30,.56,0,0,-s*.086);
        }
        const bolster = new T.SphereGeometry(.5,8,4);
        for (let i=-2; i<=2; i++) dab(bolster,i%2 ? cloth : wine,i*.18,.159,0,.26,.16,.584);
        for (let i=-3; i<=3; i++) dab('leaf',wine,i*.123,.342,-.263,.106,.208,.02);
        for (const [x,z,count] of [[-.118,-.17,5],[.007,-.133,3],[.127,-.174,6],
            [.24,-.127,1],[.35,-.184,4],[-.074,.016,1],[.088,-.014,1],[.27,.056,2],[-.31,.093,1]]) {
            // The lower, hidden faces of each stack share one cylinder.
            const stack = Math.max(0,count-2);
            if (stack) round(brass,x,.217+stack*.013,z,.057,stack*.026);
            for (let i=stack; i<count; i++) {
                const top = i===count-1;
                dab('pole',top ? light : i%2 ? brass : gilt, x+i*.003,.23+i*.026,z,
                    .113,.026,.113,top ? x*.39 : 0,i*.26,top ? z*.53 : 0);
            }
        }
        // A corked flask, with two painted reflections across the shoulder.
        dab('orb',0x249899,-.309,.30,-.123,.164,.177,.164);
        round(deep,-.309,.392,-.123,.036,.081);
        round(gilt,-.309,.415,-.123,.048,.023);
        round(honey,-.309,.443,-.123,.031,.036);
        dab('leaf',0xbbffdf,-.34,.336,-.058,.028,.055,.017,0,0,-.3);
        dab('bud',jade,-.313,.341,-.054,.017,.018,.019);
    }

    function casework(T, a, guarded) {
        const {box,dab,strut} = a;
        const plank = relief(T,[[-.491,-.044],[.491,-.044],[.491,.044],[-.491,.044]],.04,.009);
        const corner = relief(T,[[-.06,-.042],[-.06,.023],[-.039,.047],
            [.039,.047],[.06,.023],[.06,-.042]],.022,.008);
        const handle = new T.TorusGeometry(.104,.015,5,10,pi);
        const enamel = guarded ? 0x74365c : teal;
        box(bark,0,.076,0,1.116,.085,.692);
        box(bronze,0,.107,0,1.143,.039,.724);
        box(gilt,0,.13,0,1.13,.009,.712);
        for (const s of sides) {
            box(bark,0,.29,s*.31,1.09,.347,.046);
            box(bark,s*.516,.29,0,.04,.347,.599);
            for (let i=0;i<3;i++) {
                const y = .184 + .109*i, color = [oak,honey,0xb36431][i];
                dab(plank,color,0,y,s*.326,1.106,1,1);
                dab(plank,color,s*.521,y,0,.617,1,1,0,pi/2);
                for (const d of sides) {
                    const x = d*(.197+i*.012);
                    dab('leaf',grain,x,y-.017,s*.355,.208-i*.023,.012,.004,0,0,d*.032);
                    dab('leaf',bronze,x+d*.03,y+.013,s*.355,.119,.009,.004,0,0,-d*.024);
                }
            }
            box(enamel,0,.465,s*.326,1.13,.061,.078);
            box(enamel,s*.528,.465,0,.074,.061,.585);
            box(gilt,0,.495,s*.326,1.14,.01,.083);
            box(gilt,s*.531,.495,0,.078,.01,.575);
            dab(handle,brass,s*.565,.346,0,1,1,1,0,pi/2,pi);
            for (const d of sides) {
                const x = d*.376;
                // Leather shadows, a broad hammered strap and its burnished lip.
                box(bark,x,.302,s*.358,.122,.393,.016);
                box(brass,x,.302,s*.37,.09,.396,.017);
                box(gilt,x-d*.035,.302,s*.379,.013,.39,.006);
                for (const y of [.148,.294,.443]) dab('bud',gilt,x,y,s*.383,.036,.036,.023);
                dab('bud',gilt,s*.562,.346,d*.104,.054,.063,.06);
                box(deep,d*.495,.043,s*.296,.145,.086,.118);
                dab(corner,brass,d*.512,.112,s*.353,1,1,1);
                box(brass,d*.563,.112,s*.29,.036,.113,.125);
                dab('bud',gilt,d*.525,.123,s*.372,.037,.037,.02);
            }
            dab('pole',bronze,s*.374,seam,-pivot,.066,.171,.066,0,0,pi/2);
            dab('pole',gilt,s*.374,seam,-pivot,.07,.085,.07,0,0,pi/2);
            if (guarded) strut(wine,s*.315,.463,.365,s*.047,.243,.365,.046);
        }
        // Escutcheon with a cut-key silhouette and an oxidized shield.
        dab('pole',guarded ? wine : deep,0,.358,.374,.289,.042,.278,pi/2);
        dab('pole',guarded ? ruby : brass,0,.358,.398,.235,.022,.238,pi/2);
        dab('pole',gilt,0,.358,.411,.163,.015,.177,pi/2);
        dab('pole',ink,0,.379,.42,.06,.012,.06,pi/2);
        const slot = relief(T,[[-.026,-.041],[-.012,.027],[.012,.027],[.026,-.041]],.009);
        dab(slot,ink,0,.348,.421,1,1,1);
        lining(T,a,guarded ? 0x562760 : 0x742948);
    }

    function crown(T,a,guarded) {
        const {box,dab,round} = a;
        const enamel = guarded ? 0x71325e : teal;
        // Paired arch profiles keep the grain and metalwork concentric.
        function arc(rise,span) {
            return Array.from({length:11},(_,i)=>{
                const t = pi*(i/10-.5);
                return [span*Math.sin(t), .046 + rise*Math.cos(t)];
            });
        }
        const curve = arc(.14,.36);
        const end = relief(T,[[-.361,0],...arc(.15,.361),[.361,0]],1);
        const band = relief(T,[...arc(.177,.391),...arc(.152,.365).reverse()],1);
        for (let i=0;i<10;i++) {
            const [u,y] = curve[i], [v,h] = curve[i+1], rx = Math.atan2(y-h,v-u);
            const midY = (h+y)/2, midZ = pivot+(u+v)/2;
            box([oak,0xc37235,0xb4622f,0x9b4727][i%4],0,midY,midZ,
                1.098,.028,Math.hypot(v-u,h-y)+.003,rx);
            for (const s of sides) {
                const line = Math.sin(i*3+s)*.012;
                dab('leaf',s>0 ? grain : bronze,s*(.161+line*3),
                    midY+.014*Math.cos(rx)-line*Math.sin(rx),midZ+.014*Math.sin(rx)+line*Math.cos(rx),
                    .235-2*line,.004,.012,rx);
            }
        }
        for (const s of sides) {
            dab(end,enamel,s*.549,0,pivot,1,1,.057,0,pi/2);
            dab(band,brass,s*.376,0,pivot,1,1,.088,0,pi/2);
            dab(band,gilt,s*.41,0,pivot,1.008,1.024,.014,0,pi/2);
            dab(band,brass,s*.555,0,pivot,.979,.93,.057,0,pi/2);
            for (const t of [-1.16,-.61,0,.61,1.16]) {
                dab('bud',gilt,s*.376,.046+.176*Math.cos(t),pivot+.39*Math.sin(t),.039,.021,.036);
            }
            box(enamel,0,.031,pivot+s*.347,1.14,.058,.059);
            box(gilt,0,.014,pivot+s*.378,1.155,.016,.012);
            dab('leaf',gilt,s*.578,.094,pivot,.038,.122,.147);
            dab('bud',guarded ? ruby : jade,s*.59,.094,pivot,.021,.048,.059);
        }
        // A wax seal spreads across the guarded lid. Both lids carry the
        // same navigation star, with the eight rays pressed into its face.
        round(guarded ? wine : deep,0,.197,pivot,guarded ? .177 : .145,.04,'drum');
        round(guarded ? ruby : teal,0,.219,pivot,guarded ? .15 : .127,.012,'drum');
        for (let i=0;i<4;i++) {
            const size = i%2 ? .16 : .239;
            dab('leaf',i%2 ? brass : gilt,0,.225,pivot,.071,.019,size,0,pi*i/4);
        }
        dab('bud',guarded ? light : jade,0,.232,pivot,.073,.023,.073);
        box(brass,0,.047,.744,.124,.081,.045);
        dab('pole',gilt,0,.015,.77,.056,.153,.056,0,0,pi/2);

        // The underside faces +Z after opening. Frame the lost bell in
        // velvet, leaving the emblem visible behind the rising discovery.
        box(deep,0,.029,pivot,1.068,.05,.655);
        box(enamel,0,.005,pivot,.945,.013,.54);
        for (const s of sides) {
            box(gilt,0,0,pivot+s*.28,.98,.012,.014);
            box(gilt,s*.482,0,pivot,.014,.012,.559);
            dab('leaf',gilt,s*.315,-.002,pivot,.112,.023,.128);
        }
        for (const s of sides) for (const d of sides) {
            dab('leaf',gilt,s*.438,-.005,pivot+d*.238,.072,.017,.071);
        }
        const bell = relief(T,[[-.12,-.075],[-.078,-.023],[-.063,.059],[-.034,.089],
            [0,.098],[.034,.089],[.063,.059],[.078,-.023],[.12,-.075]],.012,.007);
        round(deep,0,-.003,pivot,.163,.015,'drum');
        dab(bell,brass,0,-.017,pivot,1,1,1,pi/2);
        box(gilt,0,-.027,pivot-.066,.257,.012,.026);
        round(gilt,0,-.013,pivot-.095,.032,.021);
        round(gilt,0,-.013,pivot+.107,.019,.019);
    }

    function build(T,parent,guarded = false) {
        const wood = new T.MeshLambertMaterial({vertexColors:true,emissiveIntensity:.2});
        const a = Town.brush(T,wood);
        try {
            casework(T,a,guarded);
            const base = a.cast(parent,'Bellwick coffer',0,0,0,true);
            crown(T,a,guarded);
            const lid = a.cast(parent,'Star seal',0,seam,-pivot,true);
            return {base,lid,wood};
        } finally { a.finish(); }
    }
    return {build};
});
