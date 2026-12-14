// Stable IDs preserve feedback. Increment a revision when a change needs another look.
// Fields are id, area, title, status, preview URL, prompt, atlas cell IDs, revision.
window.reviewBoard=[
    ['limits','Encounters','Ranger limit tests','review','arena.html?limits','Compare the same teams at different sizes and attack speeds. Replay a Ranger loss and look for overlapping warnings.',[27,87,152],1],
    ['demo','Tools','Animation & ability tour','review','studio.html?rank=5&tour','Watch the tour or choose a single move. Try another family and scrub through the impact.',[29,152,87],1],
    ['eyes','Reed Choir','Gaze & expression','review','studio.html?detail','Watch the eyes for a few seconds at rest. Then try Tongue lash and Recoil. Does the shift from curiosity to focus feel alive?',[25,27,29],1],
    ['skin','Reed Choir','Skin & sculpt detail','done','studio.html?detail','Improved the skin texture and contours on all five forms. The new skin received positive feedback.',[25,26,27,28,29],2],
    ['calls','Reed Choir','Frog voice selection','done','calls.html','Approved A1–A4, B1–B4 and D2. All nine selections retain their original pitch and timing.',[27,29],2],
    ['voice-mix','Reed Choir','In-game frog voices','review','studio.html?audio','Try Short A, Phrase B and Choir across life stages. Does the mix sound natural in combat?',[27,29]],
    ['stride','Reed Choir','Walking, strafing & turning','review','studio.html?clip=forward','Switch between forward, backward, side steps and turns. Look for planted feet and weight shifts across life stages.',[26,27,29],1],
    ['hop','Reed Choir','Weight & movement','review','studio.html?clip=hop&rank=4','Watch the crouch, leap and landing. Try slow motion. Does the body feel heavy enough?',[28],1],
    ['lash','Reed Choir','Tongue lash & readability','review','studio.html?clip=tongue','Turn to the side and scrub the strike. Can you read the windup and the recovery?',[27],1],
    ['choices','Reed Choir','Combat decisions','review','studio.html?tab=combat','Try Basic and Predictive against the same opponent. Choose a move to cast it yourself. Is there enough time to dodge?',[27,152],1],
    ['support','Reed Choir','Team protection','review','studio.html?tab=combat&rank=5&team','Watch the Lotus King protect allies in a 3v3. Can you see who receives its ward?',[29,87,52],1],
    ['duels','Encounters','Ranger Elo','review','arena.html?rangerElo','Choose a rival to replay a seeded duel. Compare how the Ranger anticipates attacks in close quarters and at range.',[27,87,152],1],
    ['ranger','Encounters','AI adventurer','review','arena.html?hero','Watch a few fights. Does the Ranger dodge and choose attacks like a real player?',[27,87,152],1],
    ['primary','Encounters','Primary 5v5','review','arena.html?primaryBattle','Watch the ten selected families. Can you distinguish allies, warnings and targets when they cluster?',[57,97,172],1],
    ['trios','Encounters','Mob difficulty','review','arena.html?mobs','Compare damage and time spent evading. Replay the hardest Ranger win for each trio.',[42,87,152],1],
    ['impact','Encounters','Attack windups & impacts','review','arena.html?primaryBattle','Watch for a crouch before an attack and a short burst of gold on contact. Can you tell who took the hit?',[57,97,172],1],
    ['movement','Dungeon','Jump timing','review','./?warehouse','Try jumping just after stepping off a platform, then tap jump just before landing. Does the timing feel natural?',[],1],
    ['rigs','Tools','Monster animation performance','done','studio.html','Removed redundant animation work. Joint transforms matched across all 185 forms in four sample poses.',[27,87,152]],
    ['lab','Tools','Monster Studio','done','studio.html','Inspect all 185 forms, their field notes and combat. Dedicated animation clips and recordings are available for Reed Choir.',[27]],
    ['roster','Tools','Primary selection','done','primaries.html','Ten families selected. The shortlist stores choices locally and supports a cup with only your picks.',[27,87,152]],
    ['gallery','Tools','Warehouse','done','./?warehouse','Walk through all 185 forms and duel individual monsters.',[17,82,172]],
    ['league','Tools','Repeatable rankings','done','arena.html?compare','Six formats, seeded replays, team contributions and paired swaps. Each run shows browser timings.',[112,57,42]],
    ['brain','Tools','Controlled frog trials','done','studio.html?tab=combat','Compare four decision policies in identical fixtures. The selected frog changes while opponents keep their normal decisions.',[27]],
    ['map','Dungeon','Frog encounters in real rooms','partial','./?warehouse','The dungeon has the new frog models, telegraphs, calls and a short tongue pull. Playtest narrow passages before adopting the full arena tactics.',[27,28]],
    ['habitat','Reed Choir','Living reed beds','partial','studio.html?tab=study','The pond study is in place. Foraging, reactions to nearby wildlife and persistent habitat behavior are still open.',[25,26]],
    ['audio-pass','Dungeon','Firefox audio and frame pacing','todo','./?warehouse','Playtest the updated rigs and overlapping calls in Firefox. Check audio mix and capture frame times.',[29]],
    ['mobs','Dungeon','Encounter placement','todo','arena.html?mobs','Select promising mob compositions and test them in contrasting dungeon layouts.',[87,42,152]]
];
for(const model of DungeonPatterns.primaryModels()){
    if(model===6)continue;
    const f=DungeonPatterns.families[model-1],base=(model-1)*5;
    reviewBoard.push(['polish-'+model,'Next families',f.name+' · full development pass','todo','studio.html?model='+model,
        'The five base forms are playable. Develop character motion, materials, sound, decision-making and signature moves, then rerun the league.',
        [base,base+1,base+2,base+3,base+4]]);
}
