// Keep the single AI hero fixed while rotating all three monster slots.
importScripts('maze.js','patterns.js','combat-rules.js','arena-sim.js','arena-teams.js');
self.onmessage=({data})=>{
    const result=ArenaTeams.run({...data,format:'hero'},message=>self.postMessage(message));
    self.postMessage(result);
};
