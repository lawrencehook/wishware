// Shared by the playable journal and the studio storyboard. Each choice is
// [title, economic effect, homecoming scene, memory for the closing scene].
(function(root,factory){
    'use strict';
    if(typeof module==='object'&&module.exports)module.exports=factory();
    else root.KingdomStory=factory();
})(typeof window!=='undefined'?window:globalThis,function(){
    'use strict';
    const beats=[
        {
            label:'Well',place:'Floor 1 · Adventurer',title:'The well runs dry',
            glyph:'M-40 -16 L0 -41 L40 -16 H-40 M-26 -15 V12 M26 -15 V12 M-37 12 H37 V34 H-37 Z M-20 12 V34 M20 12 V34 M0 -16 V-3 M-7 -2 H7 L5 8 H-5 Z',
            story:'A bucket comes up full of blue dust. Below the dry well a stair winds down to a carving of Bellwick. You count a hundred roofs. This morning there were twelve.',
            question:'A brass pump still turns below. Where do you lead the water?',
            choices:[
                ['Fill the public cistern','Keep the taps running through droughts and make room for more families.','A cart turns back at the crossroads. Kit carries her bedding upstairs.','the cistern where Kit draws water'],
                ['Restart the mill','Bake more bread per shift and get better prices for bread exports.','Two miners take the dawn shift. By breakfast, flour dust coats the alley.','the wheel that wakes the millers']
            ]
        },
        {
            label:'Sluice',place:'Floor 2 · Adventurer',title:'A river climbs the wall',
            glyph:'M-42 30 Q-32 25 -22 30 T-2 30 T18 30 T38 30 M-35 18 Q-25 13 -15 18 T5 18 T25 18 M-23 -7 Q0 -25 23 -7 M-23 -7 Q0 11 23 -7 M0 -7 V-43 M-10 -33 L0 -43 L10 -33 M0 -7 V10',
            story:'A green frog hops into a stream that runs straight up a wall. Behind the stone, a copper screw turns. Bram can copy it before planting time.',
            question:'Which hillside gets the first irrigation line?',
            choices:[
                ['Supply the barley terraces','Grow more grain, even in a dry week.','The baker chalks a lower price on the door. A child comes back with change.','barley growing on the dry hillside'],
                ['Lease the high orchard','Grow pears for export. The first crop takes a fortnight.','A trader asks to put her name on the first crate of pears.','pear trees above the old road']
            ]
        },
        {
            label:'Loom',place:'Floor 3 · Entrepreneur',title:'The unfinished street',
            glyph:'M-39 -31 H39 V31 H-39 Z M-27 -31 V31 M-13 -31 V31 M0 -31 V31 M13 -31 V31 M27 -31 V31 M-39 -15 H39 M-39 15 H39 M-48 0 L-29 -6 H29 L48 0 L29 6 H-29 Z',
            story:'At your touch a loom weaves a street from the carving. In the window of a house nobody has built hangs your mother’s quilt. Even the patch you burned is there.',
            question:'You can bring the loom home. Who gets the keys?',
            choices:[
                ['Open your own workshop','Run a weaving shop that pays dividends into the village treasury.','Three weavers sign on. One asks if she can buy a share with her winter wages.','three weavers counting out their pay'],
                ['Charter a weavers’ guild','Give apprentices a second workshop and bring down the price of cloth.','A second shop opens across the lane. Both masters put out a sale sign.','the guild’s first apprentice']
            ]
        },
        {
            label:'Arch',place:'Floor 4 · Entrepreneur',title:'A bridge drawn in advance',
            glyph:'M-45 19 V-15 Q0 -55 45 -15 V19 H29 Q29 -17 0 -17 Q-29 -17 -29 19 Z M-6 -34 L-4 -17 H4 L6 -34 M-34 -22 L-23 -8 M34 -22 L23 -8 M-42 32 Q-32 26 -22 32 T-2 32 T18 32 T38 32',
            story:'An arch lies in numbered pieces. Its span matches Bellwick’s riverbanks to the finger. Under the keystone is a thumbprint pressed into the lead. Yours fits.',
            question:'How will the crossing pay for itself?',
            choices:[
                ['Build a public bridge','The treasury pays for repairs. Traders cross for free.','The first cart across is full of children, riding just for the view.','a bridge children cross for free'],
                ['Run a toll crossing','Charge traders for each shipment and collect the tolls.','The mason hangs up a fee board. Two farmers agree to share a cart.','two farms sharing one wagon']
            ]
        },
        {
            label:'Bell',place:'Floor 5 · Council seat',title:'The name under the bell',
            glyph:'M-39 18 Q-26 12 -26 -7 Q-26 -31 0 -31 Q26 -31 26 -7 Q26 12 39 18 H-39 M-9 23 Q0 40 9 23 M-6 -31 Q0 -49 6 -31 M-44 -21 L-39 -15 M44 -21 L39 -15 M0 -14 V9 M-8 -4 L0 4 L8 -4',
            story:'You ring the buried bell. Across Bellwick, every window answers with light. The council offers you a seat. Its seal bears the mark your mother stitched into every quilt.',
            question:'What will you ask the council to fund first?',
            choices:[
                ['Open the records hall','Pay a reader to recover old methods and improve yields over time.','A reader finds your surname on a list headed “Those who stayed.”','a lamp burning late in the archive'],
                ['Build the river ward','House six people now and make space for new arrivals.','The first tenant finds your surname under the threshold, cut into stone centuries ago.','a new family unpacking by the river']
            ]
        }
    ];
    const books=[
        {
            label:'Yard',name:'Yard plan',title:'Two keys for one lease',from:16,
            glyph:'M-38 29 V-5 L-15 -23 V-5 L6 -23 V-5 L26 -20 V29 Z M-27 29 V10 H-13 V29 M-5 9 H14 V19 H-5 Z M12 -8 V-34 H20 V-14 M10 -40 Q14 -45 24 -40',
            story:'Kit brings two keys to the empty yard. One fits an oven, the other a timber shed. Both keys turn the same lock. The deed names you as the first tenant.',
            question:'Which shift will you open with your own gold?',
            choices:[
                ['Lantern bakery','Spend 30 private gold. Three more bakers can work, with 15% more bread per shift.','Tansy tears the first loaf in two. She keeps the heel for you, just as your mother did.','steam rising from Tansy’s first loaf'],
                ['Sawmill','Spend 45 private gold. Three more timber jobs and 40% more wood per worker.','Bram saves the first board for a kitchen table. Underneath he carves the names of all six apprentices.','the six names under Bram’s table']
            ],
            voices:[
                ['keeper','Try it warm. I had to hide the first batch from the night shift.'],
                ['smith','The table seats eight. Two spare places, in case you and Rowan ever sit still.']
            ]
        },
        {
            label:'Basin',name:'Basin plan',title:'The river under the road',from:21,
            glyph:'M-41 11 Q-33 4 -25 11 T-9 11 T7 11 T23 11 T39 11 M-41 23 Q-33 16 -25 23 T-9 23 T7 23 T23 23 T39 23 M-39 1 Q0 -55 39 1 M-39 -9 Q0 -65 39 -9 M-21 -16 V4 M21 -16 V4 M0 -37 V-27',
            story:'A surveyor’s tracing slips over the street map. The line beneath Bellwick is an underground river. You can follow it to the coast or sink a shaft here.',
            question:'Where should the council spend its gold?',
            choices:[
                ['Trade road','Spend 95 town gold. Double freight capacity and improve trade prices.','Kit gets a letter from the coast. There is sand in the folds and a pressed violet from her brother.','the sand in Kit’s letter'],
                ['Deep well','Spend 75 town gold. Improve health and make room for 24 more people.','A girl lowers an empty cup and calls her name. For the first time in years the well answers back.','the child listening for her echo']
            ],
            voices:[
                ['guide','It took the letter only three days. I could go there for supper and be back by Sunday.'],
                ['keeper','We carried the last water barrel out of the inn today. What would you put in that corner?']
            ]
        },
        {
            label:'Square',name:'Square plan',title:'Tickets for the crossing',from:26,
            glyph:'M-39 -26 H39 V-5 Q26 0 39 5 V26 H-39 V5 Q-26 0 -39 -5 Z M13 -26 V-19 M13 -12 V-5 M13 2 V10 M13 17 V26 M-23 -8 H1 M-23 2 H-4 M-23 12 H1 M21 -6 L26 -12 L31 -6 L26 0 Z',
            story:'Rowan matches the old marks to a market ticket. Every family once reserved a place at a crossing. In the last column someone has crossed out your name.',
            question:'What should we keep in the square for those who stay?',
            choices:[
                ['Grain reserve','Store four days of staples before exporting. Storage uses town gold.','Rowan puts a shelf aside for the next family. Leave it empty, she says. Let them decide what goes there.','the empty shelf Rowan saved'],
                ['Night fair','Spend 2 town gold a day to bring in buyers and settlers.','A child sets a tea stall on the bridge. You look twice. Someone has finally built a thing the map never promised.','the tea stall missing from the ancient map']
            ],
            voices:[
                ['rowan','I found a jar on that shelf this morning. Someone’s been here already.'],
                ['rowan','I asked the little tea seller what comes next. She looked at me as if we could choose.']
            ]
        }
    ];
    const reactions={
        guide:[
            ['I put our beds back upstairs. That last cart can take the empty barrels away.','The wheel is turning. I can hear it from the gate before I see the roofs.'],
            ['New green stripes on the hillside. I count another row every morning.','I marked the orchard road with pear leaves. Even the children can find it.'],
            ['Three names on your workshop roll. I showed them the short way from the gate.','Two weaving shops on one street. Even the sign painters have a queue.'],
            ['The bridge is free. The children have crossed it a dozen times today.','The toll keeper counts carts. I count the farmers sharing them.'],
            ['I asked the readers for a list of our old streets. They handed me a blank map.','Six places ready in the river ward. I’ve got the keys on my belt.']
        ],
        keeper:[
            ['Three kettles on the boil and I’ve still got water left to wash the floor.','Hear that wheel? I can start my dough before the flour cart comes.'],
            ['I used to measure barley by the spoon. Tonight everyone gets a second bowl.','I’ve put my name on the smallest pears. The traders never want those.'],
            ['Save me the offcuts from your workshop. They’ll make good oven cloths.','Two cloth shops now. I can afford a second sheet for every bed.'],
            ['Free crossing! I can send a runner for fresh cream twice a day.','The milk cart pays the toll in copper. I pay the driver in hot tea.'],
            ['A reader brought me a recipe from the old city. It starts with a pinch of ash.','I’ve packed six bowls for the river ward. One’s small enough for a child.']
        ],
        smith:[
            ['See the little brass tap on the cistern? My youngest apprentice made it.','Two hands on the mill wheel at dawn. I’ll teach them to grease the axle.'],
            ['The screw lifts water six rows uphill. Here, feel how cool the handle stays.','I need thin nails for those pear crates. Thick ones bruise the fruit.'],
            ['That workshop pays us every month. I’m putting in a bid for a new anvil.','Both looms want my shuttles. I’ve set an apprentice on them full time.'],
            ['My name’s on the bridge repair book. Everyone crosses on my rivets.','That toll board needed a second hook. Someone hung a purse on the first.'],
            ['A reader found a better way to temper a blade. I’ve got to try it twice.','Six beds by the river. I put felt on the feet so the floor stays quiet.']
        ],
        rowan:[
            ['That tap has a voice. The cistern sings one note lower when it fills.','The wheel keeps better time than our bell. Don’t tell the council.'],
            ['The barley bends in waves. From the tower it looks like a little sea.','I promised to ring the bell when the first crate goes out. Twice, for luck.'],
            ['I caught a weaver copying our quilt. She says the loom knew it already.','The guild found the same mark on both looms. It’s on our quilt too.'],
            ['The free bridge rings under bare feet. I go there when the children play.','A coin in the toll box makes a lovely sound. A dozen sound like rain.'],
            ['Our name in the records hall, right under “Those who stayed.” Why us?','That name under the river ward is ours. Even the crooked last letter.']
        ]
    };
    function response(id,choices,order){
        if(!Array.isArray(choices)||!Object.hasOwn(reactions,id))return '';
        // The current project comes first, including on a late return to an earlier floor.
        if(order?.length){
            const latest=order.at(-1)>>1, side=choices[latest];
            if(side===0||side===1)return reactions[id][latest][side];
        }
        // The storyboard presents decisions in floor order.
        for(let i=beats.length-1;i>=0;i--){
            const side=choices[i];
            if(side===0||side===1)return reactions[id][i][side];
        }
        return '';
    }
    return {beats,books,response};
});
