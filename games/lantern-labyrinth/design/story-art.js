// Six original cut-paper scenes. Local paint IDs also support repeated panels.
(() => {
    let serial = 0;
    window.storyArt = function (index) {
        const id = 'bellprint' + (++serial) + '-';
        const ink = '#071721', dark = '#102936', jade = '#28736f', gold = '#f4bb63', sun = '#fff2bc';
        const paint = key => 'url(#' + id + key + ')';
        const row = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
        // A tiled 7 px pattern could blank a whole raster tile in Chromium
        // at small sizes. Clip a single hatched stroke to the same silhouettes.
        const cuts = Symbol('hatching');
        let plate = 0;
        const shape = (d, color = ink) => {
            if (color !== cuts) return '<path fill="' + color + '" d="' + d + '"/>';
            const clip = id + 'plate' + (++plate);
            return '<clipPath id="'+clip+'"><path d="'+d+'"/></clipPath>'+
                '<use href="#'+id+'hatch" clip-path="url(#'+clip+')"/>';
        };
        const line = (d, color = gold, w = 2) => '<path fill="none" stroke="' + color + '" stroke-width="' + w + '" d="' + d + '"/>';
        const dot = (x,y,r,c) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
        const place = (x,y,k,s) => '<g transform="translate('+x+' '+y+') scale('+k+')">'+s+'</g>';
        const glow = (x,y,r) => dot(x,y,r,paint('halo'));
        const sky = [['#30506b','#ffcb84'],['#518a8f','#ffde9e'],['#1b4354','#61cabe'],['#0b1e34','#ef8751'],['#59a2a3','#ffdd90'],['#102547','#916058']][index];
        const defs = '<defs><linearGradient id="'+id+'sky" x2="0" y2="1"><stop stop-color="'+sky[0]+'"/><stop offset="1" stop-color="'+sky[1]+'"/></linearGradient>'+
            '<radialGradient id="'+id+'halo"><stop stop-color="#ffed96"/><stop offset=".23" stop-color="#ffae3f" stop-opacity=".67"/><stop offset="1" stop-color="#f76e21" stop-opacity="0"/></radialGradient>'+
            '<path id="'+id+'hatch" stroke="#fff8d5" stroke-width=".75" opacity=".2" fill="none" d="'+
            row(182,i=>'M'+(i*7-644)+' 336l518 -518')+'"/></defs>';
        const lights = index === 5;
        function lantern(x,y,k=1) {
            return place(x,y,k,glow(0,0,59)+shape('M-13 -12L0 -22 13 -12 10 14 0 21 -10 14Z',dark)+
                shape('M-8 -9H8L6 12H-6Z',gold)+shape('M-5 0L0 -9 5 0 0 12Z',sun)+line('M-14 -12H14M-10 14H10',gold));
        }
        function cottage(x,y,k,roof) {
            return place(x,y,k,shape('M-66 0V-95L0 -161 66 -95V0Z',dark)+
                shape('M-66 -95H66V0H-66Z',cuts)+shape('M-82 -89L0 -179 82 -89 61 -92 0 -151 -61 -92Z',roof)+
                line('M-81 -89L0 -179 82 -89',gold,3)+line('M-64 -94V0M64 -94V0M0 -147V-76M-65 -81H66M-65 -81L-26 -47M66 -81L26 -47',ink,7)+
                shape('M-19 0V-44Q0 -68 19 -44V0Z')+dot(0,-117,10,lights?sun:jade)+
                row(2,i=>place(i?44:-44,-43,1,shape('M-10 -15H10V16H-10Z',lights?sun:'#619394')+line('M-10 0H10M0 -15V16',ink)+
                    (lights?glow(0,0,42):''))));
        }
        function gate(x,y,k) {
            return place(x,y,k,shape('M-72 0V-188H72V0H54V-171H-54V0Z')+
                shape('M-88 -177V-191L0 -207 88 -191V-177Z',dark)+line('M-85 -176H85M-62 -166V-11M62 -166V-11')+
                shape('M-20 -137Q-13 -142 -13 -152Q0 -176 13 -152Q13 -142 20 -137Z',gold)+dot(0,-134,4,gold)+
                dot(0,-61,62,ink)+dot(0,-61,53,'#31b6ab')+dot(0,-61,44,jade)+
                shape('M-43 -46Q-44 -103 3 -104C55 -101 42 -40 7 -45Q32 -56 18 -75Q-12 -103 -43 -46M42 -78Q42 -17 -9 -20Q-48 -29 -29 -65Q-27 -33 5 -36Q27 -38 42 -78','#8affda')+
                row(12,i=>dot(58*Math.cos(i*Math.PI/6),-61+58*Math.sin(i*Math.PI/6),2.2,gold)));
        }
        function valley() {
            return glow(172,92,123)+dot(172,92,43,sun)+
                shape('M0 107L91 58 153 133 269 69 325 133 410 39 600 169V320H0Z','#466474')+
                shape('M0 107L91 58 66 97 90 86 0 185M325 133L410 39 385 96 405 83 383 132',cuts)+
                shape('M0 92L186 182 316 136 418 161 600 55V320H0Z','#23545d')+
                row(36,i=>place(17*i,220+12*Math.sin(i),.65+.42*Math.cos(i*3.5),
                    shape('M-30 0L-14 -36 -23 -35 -10 -64 -17 -61 0 -113 15 -66 9 -67 23 -32 16 -36 31 0Z',dark)))+
                shape('M0 208H600V320H0Z',ink);
        }
        function village() {
            return valley()+cottage(139,223,.7,jade)+cottage(475,232,.88,'#8a4134')+gate(301,229,.88)+
                shape('M248 228H349L485 320H93Z','#435451')+shape('M248 228H349L485 320H93Z',cuts)+
                line('M222 320L277 229M384 320L329 229',gold,1.5)+
                row(4,i=>line('M'+(247-i*32)+' '+(235+i*i*7)+'h'+(106+i*60),dark,3))+
                cottage(10,288,1.51,'#754339')+cottage(590,283,1.31,jade);
        }
        function meeting() {
            return valley()+cottage(44,257,1.3,jade)+gate(193,229,.8)+
                shape('M236 320Q256 218 368 200L481 214Q561 217 599 320Z',jade)+
                shape('M278 320L333 231 401 318M508 241L557 320H482Z',cuts)+
                shape('M347 202L502 194 509 233 408 264 328 235Z',gold)+
                shape('M323 213Q294 152 330 85Q468 -7 511 123L485 220 456 181 365 193Z','#793829')+
                shape('M338 136L349 107 483 109 483 163Q477 210 408 223Q343 203 338 136Z','#f3aa70')+
                shape('M336 157L320 106 401 90 476 100 491 161 448 121Q399 147 338 135Z','#9f4329')+
                shape('M290 114L328 86 405 24 487 89 531 114 452 110 351 122Z',jade)+
                shape('M352 86L405 24 486 89Z',cuts)+line('M329 94L483 86',gold,13)+
                shape('M450 86Q444 28 530 9L503 48 491 50 501 54 459 86Z',sun)+dot(454,86,11,gold)+
                line('M355 146L377 141M427 139L448 141','#7b332b',5)+dot(368,159,7,ink)+dot(438,155,7,ink)+
                dot(366,157,2,sun)+dot(436,153,2,sun)+line('M381 186Q406 205 427 182','#7b332b',4)+
                shape('M280 320L211 263 252 232 331 269Z',jade)+
                shape('M216 259L188 218Q182 201 194 206L213 223 197 176Q196 166 206 167L221 198 215 162Q216 149 227 158L239 195 240 166Q250 157 252 171L260 213Q262 243 249 256Z','#f3aa70')+
                line('M210 265L261 242',gold,15)+line('M484 246L393 320','#814028',24);
        }
        function arch() {
            return shape('M0 0H600V320H493V166Q493 82 300 22Q107 82 107 166V320H0Z',dark)+
                shape('M0 0H600V320H493V166Q493 82 300 22Q107 82 107 166V320H0Z',cuts)+
                line('M88 320V166Q88 64 300 7Q512 64 512 166V320',ink,22)+
                row(7,i=>line('M0 '+i*47+'h96M504 '+i*47+'h96',ink,5))+
                shape('M0 0H42L15 160 54 320H0M600 0H541L577 178 533 320H600');
        }
        function encounter() {
            return shape('M0 230L600 197V320H0Z','#245061')+shape('M300 213L154 320H478Z',cuts)+
                row(4,i=>line('M0 '+(221+i*i*8)+'H600',dark,4))+arch()+
                shape('M230 254L292 171 359 243 424 320H296Z',dark)+
                shape('M267 103Q291 38 331 89L347 121 387 146 365 216 333 181 351 268H320L297 217 277 273H245L261 184 225 224 211 166 253 132Z')+
                shape('M247 141L286 89 311 84 329 111 274 113 264 132 301 145 342 126 329 185 275 195Z','#23435a')+
                line('M275 118H323','#8fffe4',5)+shape('M291 157L298 148 306 157 298 172Z','#76ffdf')+
                lantern(99,113,.76)+lantern(501,113,.76)+
                line('M0 68Q200 162 229 330',ink,20)+line('M0 68Q200 162 229 330',gold,3)+
                line('M58 325L234 222',ink,8)+shape('M215 221L258 209 226 242Z',sun);
        }
        function stairs() {
            return arch()+glow(303,175,147)+shape('M0 320L227 169H375L600 320Z',ink)+
                row(9,i=>place(300,173+1.9*i*i,1,shape('M-'+(76+i*i*2.95)+' 0h'+(152+i*i*5.9)+'l16 6h-'+(184+i*i*5.9)+'Z',i%2?'#b3764c':'#78504a')+
                    line('M-'+(75+i*i*2.95)+' 0h'+(150+i*i*5.9),gold,1.8)))+
                row(2,i=>place(i?600:0,0,1,(i?'<g transform="scale(-1 1)">':'<g>')+
                    line('M80 0V120M181 0V118M235 0V141',ink,4)+lantern(80,149,1.76)+lantern(181,136,.88)+lantern(235,149,.45)+'</g>'));
        }
        function miner(x,y,k) {
            return place(x,y,k,shape('M-26 0L-18 -59 0 -75 18 -59 26 0Z')+dot(0,-78,16,ink)+
                shape('M-22 -80L-13 -95H13L22 -80Z','#985436')+dot(0,-88,5,sun)+glow(0,-88,18));
        }
        function homecoming() {
            return valley()+glow(300,130,206)+arch()+
                row(6,i=>miner([126,182,223,371,423,475][i],266, [.99,1.37,1.09,1.13,1.37,.88][i]))+
                shape('M235 291L256 147Q234 42 318 60Q366 63 348 185L389 320Z','#8f3522')+
                shape('M257 134L298 93 282 131 338 116 332 152 301 175 269 158Z','#faaf77')+
                line('M274 136L285 137M308 134L320 132M292 151Q301 158 311 148',ink,3)+
                line('M258 114L332 103',gold,6)+dot(296,110,8,'#7ffbd6')+
                shape('M198 320L243 185 298 161 348 172 441 320Z','#3e5990')+
                shape('M203 320L244 186 291 174 275 320Z',cuts)+
                line('M244 186L296 212 350 173',gold,5)+dot(296,215,13,gold)+
                shape('M0 236L180 254 294 320H0M600 255L451 250 368 320H600')+lantern(218,252,1.35);
        }
        function celebration() {
            return village()+row(2,j=>line('M0 '+(j*44+4)+'Q300 '+(185+j*56)+' 600 '+(4+j*44),ink,3)+row(15,i=>{
                const x=i*42, y=4+j*44+(181+j*12)*2*x*(600-x)/360000;
                return j?place(x,y,.7,shape('M-12 0H12L0 34Z',[gold,'#bf5841','#7be4ca'][i%3])):glow(x,y,22)+dot(x,y,4,sun);
            }))+
            row(8,i=>place(60+i*70,330,.64+Math.abs(i-4)*.18,shape('M-32 0L-20 -60 0 -76 21 -60 36 0Z',[ink,jade,'#873536',dark][i%4])+dot(0,-84,17,ink)+line('M-20 -59L13 -61',gold,4)))+
            lantern(89,212,1.3)+lantern(511,212,1.3);
        }
        const scene = [village,meeting,encounter,stairs,homecoming,celebration][index]();
        const sparks = row(35,i=>dot((i*149+41)%600,(i*i*23+83)%280,0.8+i%3*.38,sun));
        return '<svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+defs+shape('M0 0H600V320H0Z',paint('sky'))+scene+'<g opacity=".58">'+sparks+'</g></svg>';
    };
})();
