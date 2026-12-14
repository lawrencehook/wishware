// A fresh worker can be terminated between runs without affecting the spectator.
importScripts('maze.js','patterns.js','combat-rules.js','arena-sim.js','arena-teams.js');
self.onmessage=({data})=>{
    const result=ArenaTeams.run(data,message=>self.postMessage(message));
    self.postMessage(result);
};
