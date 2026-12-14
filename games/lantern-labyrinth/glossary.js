(()=>{
const groups={
'Progression & choices':[
['Hard gate','A rule blocks progress until a condition is met. The sealed stairs require two chests or a defeated guardian.'],
['Soft gate','Progress is possible but difficult without the right preparation. A skilled Ranger could still survive with starter gear.'],
['Skill check','The encounter tests execution or understanding. Can you time a sidestep after the hunter commits?'],
['Gear check','The encounter tests whether equipment meets a practical requirement. Can your damage outpace reinforcements?'],
['Breakpoint','A small change crosses an important threshold. One bow upgrade turns a three-shot kill into two.'],
['Power spike','A sudden jump in effectiveness, such as learning a skill that lets one arrow hit multiple enemies.'],
['Vertical progression','The same action gets stronger. A bow upgrade raises damage.'],
['Horizontal progression','New options change how you play. Quickdraw trades damage per hit for faster shots.'],
['Sidegrade','A choice that gains one advantage and sacrifices another. The Ember mantle reduces hazard damage and kill income.'],
['Opportunity cost','The best alternative you give up. Spending coins on boots can delay the next bow rank.'],
['Dominant strategy','A strategy that performs at least as well as its alternatives across every relevant opponent choice. A high average win rate alone cannot establish this.'],
['Meaningful choice','A decision with understandable consequences that make different options attractive in different situations.']
],
'Enemy AI & fairness':[
['Aggro','An enemy commits to a target. A hit can provoke pursuit beyond normal detection range.'],
['Leash','A limit on pursuit, often distance from a guard post. It can prevent dragging a whole floor back to the stairs.'],
['Line of sight (LoS)','An unobstructed view between two points. Stone breaks sight of the Ranger.'],
['Field of view (FoV)','The angle a creature can see. A guard may have clear line of sight to an arrow behind it but still fail to see it.'],
['Reaction time','Delay between perceiving a cue and acting. The current arrow dodge has a 100 ms delay.'],
['Input reading','The AI reacts to a button press before the action has a visible cue. Our dodge uses an arrow already in flight.'],
['Trajectory prediction','Estimating where a moving object will go. Enemies currently project an arrow’s flight to choose a dodge.'],
['Target leading','Aiming ahead of a moving foe so it meets the projectile. The active Ranger does this.'],
['Commitment','How long a choice locks an actor into an action. A committed sidestep gives the archer a chance to lead the next shot.'],
['Telegraph / tell','A cue before an attack lands. A raised claw or a highlighted strip tells the player where danger is coming.'],
['Counterplay','Something a player can do in response. A clearly timed side exit gives counterplay to a fissure.'],
['Flanking','Approaching from another angle so one line of fire cannot cover both threats.']
],
'Combat & game feel':[
['Windup / active / recovery','The preparation, damaging interval and follow-through of an attack. A long recovery creates a punish window.'],
['Cooldown','The wait before reusing an ability. You may still be free to move or use another attack.'],
['Hitbox / hurtbox','The damaging region of a strike and the vulnerable region of its target. A Sweep hitbox must overlap the enemy hurtbox.'],
['Hitstun / stagger','A hit briefly interrupts an action. Stunlock happens when repeated hits prevent recovery indefinitely.'],
['Hitstop','A brief pause on contact that gives an impact weight. It can make a sword strike easier to feel.'],
['Invulnerability frames (i-frames)','A short interval when damage cannot land. A dodge roll might grant a few protected frames.'],
['Damage per second (DPS)','Damage divided by elapsed time. Sustained DPS includes the wait between attacks.'],
['Time to kill (TTK)','How long it takes to defeat a target. Compare body shots, headshots and melee separately.'],
['Kiting','Moving away while attacking to stay outside an enemy’s reach.'],
['Area denial','Making part of the map dangerous so opponents must reposition. Embers threaten the ground after the caster falls.'],
['Crowd control (CC)','Limiting movement or actions. Chime stuns nearby foes.'],
['Juice','Extra feedback that makes actions satisfying, such as recoil, sparks and a well-timed impact sound.']
],
'Encounters & level design':[
['Core loop','The repeatable sequence of play. Explore, fight, loot, return to Bellwick, improve and descend again.'],
['Metaprogression','Progress retained across runs or deaths, such as restored village services.'],
['Critical path','The actions or route needed to finish. A treasure side trip can offer a shortcut past a guardian.'],
['Risk–reward','The relationship between possible gain and danger. A guarded chest might fund an upgrade but cost the expedition.'],
['Choke point','A narrow passage that concentrates movement and attacks. Check that a marked attack leaves an escape route.'],
['Sightline','An open view across a space. A long straight corridor can let ranged attackers dominate.'],
['Landmark','A recognizable feature used for orientation, such as the Bellwick fountain.'],
['Pacing','How action, rest and discovery alternate. A quiet chamber can give players time to absorb a difficult fight.'],
['Difficulty spike','A sharp local increase in challenge. Compare the jump in deaths between two adjacent floors.'],
['Encounter budget','A way to allocate challenge among enemies, hazards and terrain. Two flankers can cost more together than separately.']
],
'Testing & balance':[
['Seed','A value that initializes a reproducible random sequence. Reuse it to compare two policies on corresponding runs.'],
['Policy','The rule set the AI follows when deciding what to do. A policy can favor upgrades, healing or exploration.'],
['Ablation test','Remove one feature and repeat the test. Lock bow style while keeping the same pilot and starting seeds.'],
['Paired comparison','Compare the same starting seeds under each rule. Decisions can still send the two runs down different paths.'],
['Bottleneck','The step where progress most often breaks down. Count how many Rangers reach each floor.'],
['Attrition','Gradual loss of resources across encounters. A Ranger may beat every enemy individually yet run out of health.'],
['Funnel','Counts of players who reach successive milestones. Compare floors 2, 5, 10 and 15.'],
['Ceiling effect','Scores bunch at the top and hide differences. When every build finishes, compare deaths, time and spending.'],
['Survivorship bias','Drawing conclusions from successful runs alone. Fast clears may hide a large number of early deaths.'],
['Regression test','A repeatable check that a future change has not broken a previously achieved result.']
],
'Art, UX & performance':[
['Silhouette','The outline that makes a creature identifiable before details are visible. Think Hearth Bat wings.'],
['Visual hierarchy','What draws attention first, second and third. An incoming attack should stand out against decorative lighting.'],
['Readability','How quickly players can interpret the scene. Can they tell a safe gap from dangerous ground?'],
['Affordance','An action an object makes possible. A handle suggests that a gate can be pulled open.'],
['Diegetic cue','Information conveyed by the game world itself, such as Rowan ringing the village bell.'],
['Contact sheet','A grid of alternatives for quick comparison, useful for reviewing monsters, maps or animation poses.'],
['Frame pacing','How evenly frames arrive. Irregular frame times can feel jerky even at a high average frame rate.'],
['Draw call','A rendering command submitted to the GPU. Batching scenery can reduce how many commands each frame needs.'],
['Level of detail (LOD)','Using a simpler representation at a distance to save rendering time.'],
['Object pooling','Reusing effects such as impact sparks to reduce repeated allocation and cleanup.']
]};
const list=document.getElementById('terms'),filter=document.getElementById('filter');
function render(){
    let count=0;
    const query=filter.value.trim().toLowerCase();
    list.replaceChildren();
    for(const [name,items] of Object.entries(groups)){
        const matches=items.filter(pair=>(name+' '+pair.join(' ')).toLowerCase().includes(query));
        if(!matches.length)continue;
        const section=document.createElement('article'),title=document.createElement('h2'),dl=document.createElement('dl');
        title.textContent=name;section.append(title,dl);
        for(const [term,meaning] of matches){
            const dt=document.createElement('dt'),dd=document.createElement('dd');
            dt.textContent=term;dd.textContent=meaning;dl.append(dt,dd);count++;
        }
        list.append(section);
    }
    document.getElementById('count').textContent=count+' terms';
}
filter.oninput=render;
document.getElementById('print').onclick=()=>window.print();
render();
})();
