// The five live forms share their mesh builder with the game. Higher forms use the field rigs.
(() => {
'use strict';
const live = [
    ['Wanderer','wanderer','Spirit','Grounded','A drowned lamplighter drifting along the first corridors. Keep a step ahead of its reach.',
        'Wickbearer|Retraces its patrol when it loses sight of you. Follow the wet footprints.',
        'Mist Tender|Fogs a doorway as it passes. Its swinging lamp stays visible.',
        'Lantern Bailiff|Gathers loose wisps into a shield. Chime scatters them.',
        'Last Lamplighter|Relights the drowned street one lamp at a time. Reach the lamps first to leave it alone.'],
    ['Hunter','hunter','Critter','Aerial','An amber moth that closes quickly once it sees you. Break sight around a corner.',
        'Glasswing|Folds its wings before a straight dive. Sidestep as the glass meets.',
        'Splitwing|Banks after a miss. The brighter eye marks its turn.',
        'Sun Hunter|Turns its back to flash its wing spots. Get beneath its flight path.',
        'Amber Regent|Herds a flock into a narrowing spiral. Cross where the wings turn edge-on.'],
    ['Sentinel','sentinel','Construct','Grounded','A six-legged scarab. Wait for its charge line to lock, then dodge sideways.',
        'Gate Scarab|Braces a doorway. Draw it out by stepping across its sightline.',
        'Keystone|Turns once before committing to a rush. Watch the forward tusk.',
        'Vaultbreaker|A missed rush shakes stones from the ceiling. Avoid dusty patches.',
        'Citadel|Shields its brood beneath an arched shell. Bait it into a pillar to expose the nest.'],
    ['Cinder Moth','cinder','Magic','Aerial','A violet relative of the Hunter. Move out of the marked circle before the sparks rise.',
        'Sootwing|Traces a smoking loop. Cross it while the tip is still writing.',
        'Violet Brand|Places two marks in sequence. Return to the first when it cools.',
        'Ash Cantor|Feeds sparks into its neighbors. Break its line of sight to sever the thread.',
        'Pyre Saint|Lights concentric bands from the center outward. Step into the cooling inner ring.'],
    ['Exit guardian','guardian','Construct','Grounded','A walking bell at the exit. Claim two seals and retreat from its ringing circle.',
        'Bronze Toll|Rings twice with a longer second windup. Watch its clapper.',
        'Vigil Bell|Turns its shield toward the last impact. Move around it between blows.',
        'Peal Keeper|Sends a wave down each aisle. Take cover behind a column.',
        'Cathedral Heart|Repeats the sequence of bells from the village. Stand beside the silent bell to survive the final peal.']
];
const families = live.map(([name,tier,type,movement,description,...forms],index)=>{
    const id='monster-'+(33+index);
    const base={id,name,tag:'Original',description,live:true,tier,draw(ctx,t,rank=1){
        window.sculptPortrait?.(ctx,index+33,rank,t);
    }};
    return {base,id,type,floor:1,tags:[movement],stages:[{name,description},...forms.map(form=>{
        const [name,description]=form.split('|');return {name,description};
    })]};
});
window.monsterConcepts.unshift(...families.map(f=>f.base));
window.lineages.unshift(...families);

// Complete the families missing from the original matrix. Preserve every existing rank ID.
const extra = [
    [8,'Humanoid','Grounded','Spirit','Coal Child|Hides behind its staff. Watch its feet.','Dust Walker|Its shadow takes a second step after it stops.','False Guide|Points toward a false exit. Only the true door catches light.','Pilgrim King|Sends shadows down three roads. Follow the sound of its staff.'],
    [11,'Construct','Grounded','Critter','Coal Crab|Runs for cover when its coal dims.','Lamp Lifter|Turns its window away before running.','Housebreaker|Sheds its roof to squeeze through doors.','Walking Inn|Lures travelers with a chorus of voices. Watch for moving foundations.'],
    [14,'Construct','Grounded','Magic','Hot Hoop|Rolls in short bursts and rests on one side.','Spoke Spark|Sheds a glowing spoke at each corner.','Furnace Rim|Carries fire along a wall before banking back.','Sun Axle|Splits into two crossing wheels. Stand where the rims part.'],
    [15,'Magic','Rooted','Spirit','Ink Cut|Opens when a shadow falls across it.','Soft Rip|Snaps shut twice, then pauses to breathe.','Door Eater|Stretches up a doorframe. Pass beneath its arch.','World Stitch|Joins two rooms mouth to mouth. Cross while the silver thread holds.'],
    [17,'Critter','Grounded','Plant','Mudstep|Tests the mud with one toe before springing.','Marsh Strider|Pauses between reeds and kicks sideways.','Fen Dancer|Skips across the pool in a triangle. Take the center.','Long Reflection|Its reflected legs move first. Jump as they cross.'],
    [21,'Critter','Grounded','Magic','Loose Latch|Snaps at coins left near its mouth.','Purse Jaw|Drags one coin behind it as bait.','Strongbox|Clamps its lid shut and hops toward the last noise.','Royal Treasury|Plants false hoards. Only the real one breathes.'],
    [23,'Construct','Aerial','Critter','Tin Dart|Dives and sticks in the ground.','Rust Glider|Follows the wall until its tail twitches.','Razor Sail|Returns along its previous flight path.','Storm Pennant|Steers a squadron with its tail. Break formation at the turn.'],
    [26,'Critter','Grounded','Plant','Briar Lamb|Scratches a hoof before charging.','Budhorn|Catches its horns on low branches.','Thicket Runner|Leaves thorns along its last path.','Hedge Monarch|Builds a maze of hedges. Bait a charge through the narrowest wall.'],
    [27,'Humanoid','Grounded','Magic','Chalk Hand|Draws a line that flares after a beat.','Salt Reader|Follows the last line it drew.','White Archivist|Completes two diagrams in reverse order.','Keeper of Names|Writes your path into a closing circle. Double back through the missing letter.'],
    [31,'Spirit','Aerial','Critter','Soot Pup|Peeks out of folded wings to spit a spark.','Coal Listener|Its ears track your footsteps. Keep moving past the echo.','Dusk Harrier|Banks across your path and leaves a hot echo before diving.','Solar Flying Fox|A ring of sunlight closes off the field. Dodge the dive and escape the flare.'],
    [32,'Spirit','Aerial','Critter','Star Cradle|Rocks one sleeping star.','Dream Nest|Shields its young from lantern light.','Midnight Roost|Wakes its stars in pairs. Slip between them.','Mother of Night|Gathers every star into a constellation. Hide in the missing point.']
];
extra.forEach(([n,type,movement,tag,...forms],i)=>{
    const base=window.monsterConcepts.find(item=>item.id==='monster-'+String(n).padStart(2,'0'));
    const stages=forms.map(form=>{const [name,description]=form.split('|');return {name,description}});
    stages.splice(2,0,{name:base.name,description:base.description});
    window.lineages.push({id:base.id,type,tags:[movement,tag],floor:58+i*3,stages});
});
})();
