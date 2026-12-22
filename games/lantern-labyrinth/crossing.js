// A reversible story study. Both paths start at the same bell with the
// same village. No progress is read, saved, or inferred from another tab.
(function(root,factory){
    if(typeof module==='object' && module.exports) module.exports=factory(require('./kingdom-story'));
    else root.BellwickCrossing=factory(root.KingdomStory);
})(typeof window!=='undefined'?window:globalThis,function(Story){
    'use strict';
    const sites=[...Story.beats,...Story.books];
    // Each line finishes one of the moments the player saw on coming home.
    const echoes=[
        ['Kit on the cistern steps, saving the first cup for the horse that brought her back.',
         'Two tired miners taking turns falling asleep to the steady knock of the mill.'],
        ['A child with a penny left over from the bread, keeping it warm in a fist.',
         'A pear, still green, riding to the coast in a crate with a stranger’s name on it.'],
        ['A weaver tipping her winter wages onto the counter to buy a share of the shop.',
         'The guild’s first apprentice pressing a thumb into the wax beside her master’s seal.'],
        ['A cart full of children making the driver cross the bridge again, just for the view.',
         'Two farmers who had never spoken splitting a toll. By harvest they were sharing a field.'],
        ['The reader rubbing our name off a stone with charcoal. All that black dust on her nose.',
         'A family carrying a piano over the threshold. It took them three tries and half the street.'],
        ['Tansy cutting a hot loaf with a piece of string. The curl of steam when the halves let go.',
         'Bram teaching the youngest apprentice to sign the underside of the kitchen table.'],
        ['Kit tipping sand from a letter onto her palm and smelling the sea for the first time.',
         'A small voice dropping into the well. A second voice climbing back out.'],
        ['A jar of plum jam on the empty shelf. Nobody saw who brought it.',
         'A little girl on the bridge charging the mayor twice for tea. She said he had a big cup.']
    ];
    const departures=[
        ['On the far bank, a woman tastes cold water for the first time in a thousand years.',
         'The mill’s rhythm passes from hand to hand until the people across the river are dancing.'],
        ['The child opens a hand. A thousand strangers remember how much a penny could buy.',
         'On the far bank the orchard ripens all at once. For a moment the whole sky smells of pears.'],
        ['People gather round to count those coins with you. Someone asks what she built next.',
         'A girl in the crowd remembers making that first seal. She traces the letters on your hand.'],
        ['A thousand children lean over a railing that was never here before.',
         'Two old men on the far bank begin to laugh. They were boys on those farms.'],
        ['A stranger touches your cheek. The dust comes away black on her thumb.',
         'Someone sits down at the piano. You hear every tune the family ever played.'],
        ['A hungry city remembers breakfast. For a moment every house has a kitchen.',
         'Six names run under your fingers. A stranger whispers the seventh. It is yours.'],
        ['The sand in your palm becomes a beach. A young man is waiting with a violet.',
         'The echo comes back in a hundred voices. You hear your mother’s among them.'],
        ['An old woman opens the jar for you. She has been waiting to see who would find it.',
         'For the first time in centuries someone asks for change. The mayor holds up his cup.']
    ];
    const mornings=[
        ['Kit knocks before dawn. The horse is drinking from the cistern again.',
         'The mill misses a beat at breakfast. You and Rowan go down with a spanner.'],
        ['A child brings a penny to the well and asks if wishes are still a penny each.',
         'A crate returns from the coast, packed with shells for the orchard children.'],
        ['The weaver knocks at your door. She wants you to meet her new business partner.',
         'The apprentice brings a new design for the guild seal. She’s drawn you both far too tall.'],
        ['The cart is waiting. This time you climb in with the children.',
         'A third farmer has turned up at the toll with a very small goat. Can you make room?'],
        ['The reader brings fresh paper. This morning you start a list of those who arrived.',
         'The first note from the river ward is painfully flat. You promise to find a piano tuner.'],
        ['Tansy hands you the string. You cut the loaf crooked. She says your mother did too.',
         'Bram leaves a knife by the table. Rowan holds the light while you add your names.'],
        ['Kit has bought a second ticket to the coast. The coach leaves in an hour.',
         'There’s a queue at the well. Half of them have only come to hear their names.'],
        ['Rowan sets a clean jar beside the full one. This summer you’ll have to learn to make jam.',
         'The girl on the bridge has put out a second chair. You sit down. The tea is terrible.']
    ];
    function scene(plan,anchor,choice){
        if(typeof plan!=='string'||!/^[01]{8}$/.test(plan)||!Number.isInteger(anchor)||anchor<0||anchor>=8)
            throw RangeError('Choose eight projects and one memory.');
        if(!['cross','stay',''].includes(choice))throw RangeError('Choose a side of the crossing.');
        const side=Number(plan[anchor]);
        const origin=plan[4]==='0'?'A reader brings the last census from the records hall.':
            'A child pries a brass ticket from the threshold of the river ward.';
        const promise=plan[7]==='0'?'Rowan presses the key to the storehouse into your palm.':
            'Rowan folds two chairs at the tea stall. She leaves one out for tomorrow.';
        return {
            origin:origin+' The line through your family’s name was drawn by a parent. Beside it, in small letters, “Let her be five for a whole year.”',
            promise:promise+' “I’m staying,” she says. “Will you?”',
            titles:sites.map((b,i)=>b.choices[Number(plan[i])][0]),
            memory:echoes[anchor][side],
            title:choice==='cross'?'The far bank':choice==='stay'?'The next morning':'',
            ending:choice==='cross'?departures[anchor][side]:choice==='stay'?mornings[anchor][side]:'',
            last:choice==='cross'?'You know every day of Rowan’s life up to the sound of the bell. What she does tomorrow is hers alone.':
                choice==='stay'?'“I had the oddest dream,” Rowan says. You pull up a chair. You have time to hear it all.':''
        };
    }
    return {scene};
});
