// Real Three.js scene geometry and raycasting; only GPU and browser audio are stubbed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const THREE = require('../../../libs/three-0.128.0/three.min.js');
const root = path.resolve(__dirname, '..');

function openGame({ query = null, opening = 0, playtest = false, warehouse = false, motion = false, touch = false, lowGraphics = false, webgl = true, town = false, saved = null, skip = null } = {}) {
    const errors = [], vc = new VirtualConsole();
    vc.on('jsdomError', e => errors.push(e));
    if (webgl) vc.on('error', (...args) => errors.push(args));
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
    const dom = new JSDOM(html, { url: 'http://localhost/games/lantern-labyrinth/' + (query ?? (warehouse ? '?warehouse' : opening ? '?opening='+opening+'#playtest' : playtest ? '#playtest' : '')), runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
    const window = dom.window;
    window.structuredClone ??= globalThis.structuredClone;
    window.HTMLCanvasElement.prototype.getContext = () => ({ fillRect() {}, beginPath() {}, arc() {}, fill() {}, save() {}, restore() {}, rect() {}, clip() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, translate() {}, rotate() {}, fillText() {} });
    if (lowGraphics) window.localStorage.setItem("bellwick-performance", "on");
    if (saved) window.localStorage.setItem('dungeon-progress-v1', JSON.stringify(saved));
    let frame = null, renders = 0;
    window.requestAnimationFrame = cb => { frame = cb; return 1; };
    window.cancelAnimationFrame = () => { frame = null; };
    window.HTMLElement.prototype.setPointerCapture = () => {};
    window.matchMedia = query => ({ matches: (!motion && query.includes('prefers-reduced-motion')) || (touch && query.includes('pointer: coarse')) });
    let locked = null;
    Object.defineProperty(window.document, 'pointerLockElement', { get: () => locked });
    window.document.getElementById('world').requestPointerLock = () => { locked = window.document.getElementById('world'); window.document.dispatchEvent(new window.Event('pointerlockchange')); return Promise.resolve(); };
    window.document.exitPointerLock = () => { locked = null; window.document.dispatchEvent(new window.Event('pointerlockchange')); };
    window.THREE = { ...THREE, WebGLRenderer: class {
        constructor(options) { this.options = options; if (!webgl) throw new Error('WebGL disabled'); this.shadowMap = {}; }
        setPixelRatio() {} setSize() {} render(scene, camera) { renders++; scene.updateMatrixWorld(); camera.updateMatrixWorld(); }
    } };
    for (const file of ['maze.js','design/layouts.js','plan-geometry.js','campaign-floor.js','deep-routes.js','deep-landmarks.js', 'town.js', 'patterns.js', 'encounters.js','ecology.js','combat.js', 'enemy-audio.js', 'soundscape.js', 'progress.js', 'campaign.js', 'requests.js', 'critters.js', 'villagers.js', 'refuge.js', 'trail.js', 'inn.js', 'interiors.js', 'combat-rules.js', 'arts.js','dungeon-pilot.js','dungeon-sight.js', 'dungeon-signs.js','map-fog.js','ground-warnings.js','enemy-model.js','design/sculpts-a.js','design/sculpts-b.js','design/sculpts-c.js','design/sculpts-live.js','frog-skin.js','creature-surface.js','design/studio.js','field-models.js','warehouse.js','jump-kit.js','training.js','kingdom-story.js','economy.js','heritage-economy.js','village-ledger.js','crossing.js','last-ticket.js','late-ferry.js','district-book.js','return-jog.js','homecoming-run.js','detour-run.js','heritage-town.js','kingfisher.js','shelter-story.js','keepsakes.js','seal-craft.js','waygate.js','pump-mains.js','pressure-drum.js','pump-stations.js','toll-bell.js','bridge-marks.js','miners-lift.js','frame-probe.js','vault-lighting.js','meadow-path.js','vault-masonry.js','vault-craft.js','vault-doors.js','roof-carving.js','bow-craft.js','fan-sight.js','workshop-order.js','campaign-entry.js','campaign-supply.js','campaign-pilot.js','campaign-replay.js','ranger-builds.js','mirror-shield.js','field-warden.js','field-drills.js','practice-card.js','discovery-model.js','village-spring.js','treasure-chest.js','backroom.js','village-panel.js','combat-coach.js']) if (file !== skip) window.eval(fs.readFileSync(path.join(root, file), 'utf8'));
    const original = fs.readFileSync(path.join(root, 'game.js'), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(original.split('let depth = 0,').length, 2, 'depth hook anchor must appear exactly once in game.js');
    assert.ok(original.endsWith('\n})();\n') && original.split('\n})();').length === 2, 'test hook anchor must close game.js');
    const source = original.replace('let depth = 0,', `let depth = ${town ? 0 : 1},`);
    // Test-only access; production exposes no debug, route, or teleport controls.
    window.eval(source.replace('\n})();', `
    window.gameTest = { start, move, pause, newMaze, travel, fastTravel, spray, jump, shoot, animateBow, openShop, die, syncCombat, updateHud, clearInput, createMaze, updateCamera, position,
        setHeading(angle, elevation = pitch) { pitch = elevation; yaw = angle; avatar.rotation.y = angle; updateCamera(0); },
        get state() { return { renderer, sunlight, groundHeight, townWorld, depth, phase, maze, keys, camera, walls, marks, avatar, world, wallTextures, jumpHeight, verticalSpeed, combat, bow, weaponRig, leftArm, rightArm, bowString }; } };
})();`));
    window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
    return { dom, window, api: window.gameTest, errors, tick: now => frame?.(now), get renders() { return renders; } };
}
function press(game, code, type = 'keydown') {
    game.window.document.getElementById('world').dispatchEvent(new game.window.KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
}

module.exports = { openGame, press, THREE };
