// Compare submitted geometry for identical viewpoints. No GPU or timing claims.
const {openGame, THREE} = require('../tests/harness');
const game = openGame({town:true,saved:{version:1,highestDepth:15}});
const {api} = game;
game.window.crypto.getRandomValues = array => {array[0]=123456;return array;};
function sample(name) {
    const tally = [];
    for(let i=0;i<12;i++) {
        api.setHeading(i*Math.PI/6,0);
        game.tick(game.window.performance.now()+i*16);
        const {camera} = api.state;
        const root = camera.parent;
        root.updateMatrixWorld();
        const frustum = new THREE.Frustum().setFromProjectionMatrix(
            new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        let calls=0, triangles=0;
        root.traverseVisible(o=>{
            if (!(o.isMesh || o.isPoints || o.isLine) || !o.material.visible) return;
            if (o.frustumCulled && !frustum.intersectsObject(o)) return;
            calls++;
            if (o.isMesh) triangles+=(o.geometry.index || o.geometry.attributes.position).count/3*(o.isInstancedMesh?o.count:1);
        });
        tally.push({calls,triangles:Math.round(triangles)});
    }
    const average = k => Math.round(tally.reduce((n,f)=>n+f[k],0)/tally.length);
    console.log(name,'spawn',tally[0],'12-view mean',{calls:average('calls'),triangles:average('triangles')});
}
try {
    api.start();
    sample('Restored town');
    for (const floor of [1,15]) {
        api.openShop('waygate');
        if (!api.fastTravel(floor)) throw Error('Checkpoint unavailable');
        sample('Floor '+floor);
        api.travel();
    }
    if(game.errors.length)throw game.errors[0];
} finally { game.dom.window.close(); }
