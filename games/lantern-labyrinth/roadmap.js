// Editorial milestones for the opening expedition. Detailed art and playtest
// requests belong in review-board.js. Overview and the tracker share these rows.
window.labRoadmap=[
    // Priority, state, milestone, evidence, next decision or work, destination.
    [0,'review','Ranger Studio','Five specialist kits, two accessories and three attribute profiles. Live combat and 100 trials per matchup.','Compare Longbow and Duelist against Reed Choir III. Which tradeoff feels worth making?','ranger-studio.html'],
    [0,'review','Equipment & unlocks','Three playable skill paths and a proposed reward for each floor.','Choose which counter to introduce first and when to offer the alternative.','progression.html'],
    [0,'review','Opening expedition','Five playable floors generated from the original layout drawings and a proposed 30-minute opening.','Check the route to the lanterns and the lead-up to Rowan.','opening.html#compare'],
    [0,'review','Curved dungeon walls','Continuous stone walls, movement and overhead maps share the same outline on all ten campaign layouts.','Compare the double loop and spiral. Walk near the inside bends and check clearance.','opening.html#compare'],
    [0,'active','Combat rules','Arena and dungeon share sweep range, pulse effects and volley timing. The Ranger is still an arena proxy.','Compare movement, collisions and attack timing in the warehouse.','./?warehouse'],
    [0,'active','Player movement','Jump timing and movement drills are playable in the warehouse.','Try late jumps and landing inputs, then tune recovery.','./?warehouse'],
    [0,'next','Dungeon loadouts','The lab can simulate specialist kits. Campaign heroes still use dungeon equipment.','Connect one reviewed kit to inventory, combat and save data.','ranger-studio.html'],
    [0,'active','Dungeon AI','Patrols guard junctions, split their approaches and coordinate attacks. Compare 100 paired runs per floor with or without the guardian.','Check whether the ground warnings leave enough room to dodge on floors 1–5.','dungeon-trials.html'],
    [0,'review','Playtest shortcuts','Start a floor or duel with a chosen build and stats.','Try the same foe with two builds.','jumps.html'],
    [0,'next','First 30 minutes','The opening plan has time targets. Actual first-time player pacing remains unmeasured.','Play from the village through a return trip. Record first choice, first setback and first upgrade.','./'],
    [1,'active','Monster identity','Ten primary families have arena tactics. Reed Choir has the deepest animation and sound work.','Review frog motion and sound before extending the pass to the other nine.','dashboard.html?status=review'],
    [1,'active','Village restoration','Four projects reward reaching deeper floors. Villagers and services are present.','Connect the forge to meaningful equipment choices.','design/index.html#village'],
    [1,'next','Encounter placement','Mob trials compare the 120 primary trios at each selected rank.','Try two complementary roles in a real room and check escape routes.','arena.html?mobs'],
    [1,'next','Loot & economy','Reward ideas are mapped to the opening floors.','Price the first upgrade against actual coins earned and test a failed expedition.','progression.html#loot'],
    [1,'next','Firefox performance','Earlier stutter improved with the helper stopped.','Profile a busy return to Bellwick and overlapping monster calls.','./?warehouse'],
    [0,'done','Fixed Ranger control','The original Ranger remains available with 100 HP, speed 5 and all four arts.','Use the same seeds for future comparisons.','ranger-studio.html?build=baseline'],
    [0,'done','Matchup matrix','Six builds × 50 forms × 100 trials with seeded replays.','Inspect potential unlocks and unresolved matchups.','matchups.html'],
    [0,'done','Laboratory navigation','Overview connects the game, studios, reviews and roadmap.','Open any work area from the main board.','overview.html'],
    [1,'done','Monster Studio','185 forms can be inspected alongside movement and ability previews.','Compare an evolution with its earlier form.','studio.html'],
    [1,'done','Arena & teams','Seeded duels, team formats, mob studies and replay controls are available.','Watch a 5v5 with the current primaries.','arena.html?primaryBattle'],
    [1,'done','Frog recordings','A, B and D2 were selected for the frog voice.','Audition the selected calls in context.','studio.html?audio'],
    [2,'later','Boss encounters','No dedicated boss pass scheduled.','Revisit after the early counterplay and equipment loop works.'],
    [2,'later','Multiplayer','Exploration only.','Reassess networking once solo combat and progression stabilize.'],
    [2,'later','Campaign simulations','Current agents fight individual encounters.','Simulate shopping and expedition decisions once rewards are playable.']
];
window.labStates={review:'Needs review',active:'In progress',next:'Up next',done:'Done',later:'Deferred'};
