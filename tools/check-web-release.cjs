// Run after build-web.cjs. Check every entry point without contacting analytics.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'assets/release.json'), 'utf8'));
const worker = 'https://mumu-visit-counter.reinhardt7177.workers.dev';
const tag = '<script defer src="' + worker + '/counter.js" data-app="mumuretro" data-api="' + worker + '"></script>';
const entries = ['index.html', 'classic.html', 'fire-trial.html'];
for (const entry of entries) {
  const html = fs.readFileSync(path.join(dist, entry), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const tags = html.match(/<script\b[^>]*\bcounter\.js[^>]*>\s*<\/script>/gi) || [];
  assert.deepEqual(tags, [tag], entry + ' needs one deferred mumuretro counter');
  assert.ok(html.indexOf(tag) < html.indexOf('</body>'), entry + ' counter must be inside the body');
}

function filesAt(dir, rel = '') {
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(e => {
    const name = path.posix.join(rel, e.name);
    if (e.isDirectory()) return filesAt(dir, name);
    assert.ok(e.isFile(), 'Unexpected link or device ' + name);
    return [name];
  });
}
const inputs = entries.concat(...['src', 'assets', 'vendor'].map(dir => filesAt(root, dir))).sort();
assert.deepEqual(Object.keys(manifest.files).sort(), inputs, 'Manifest must cover every runtime input');
assert.deepEqual(filesAt(dist).sort(), [...inputs, 'assets/release.json'].sort(), 'Unexpected build output');
for (const name of inputs) {
  const bytes = fs.readFileSync(path.join(dist, name));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), manifest.files[name], name);
}
assert.equal(manifest.release, 'mumu-planet-2.0');
const page = name => fs.readFileSync(path.join(dist, name), 'utf8');
assert.match(page('index.html'), /src="src\/v2\/start\.js"/);
// 무무 행성은 하나다. 첫 화면에서 다른 판으로 보내지 않는다.
assert(!/classic\.html|2\.0/.test(page('index.html')), '첫 화면에 다른 판이나 버전 숫자가 보인다');
assert.match(page('classic.html'), /src="src\/core\/loader\.js"/);
for (const name of ['src/v2/play.js','src/v2/navigator.js','assets/v2/horizon.png',
  'src/v2/shrinePaths.js','src/v2/temple.js','src/v2/templeLight.js','src/v2/field.js','src/v2/fieldscape.js','src/v2/slash.js','src/data/shrineColors.js','src/core/Journey.js',
  'src/sphere/TerrainCorners.js',
  'assets/ui/journey.css','assets/ui/expedition.css','src/world/WindSong.js',
  'assets/models/adventure/swallow-eaves-v01.glb','assets/models/adventure/windridge-botanics-v01.glb',
  'assets/v2/meadow.png','assets/v2/play.css','assets/v2/navigator.css',
  'assets/v2/expedition.css','assets/v2/postcards.css',
  'assets/v2/coast-atlas.webp','assets/v2/wild-atlas.webp','assets/v2/stations.webp',
  'assets/v2/wind-post.glb','assets/v2/headwaters.glb','assets/v2/chambers.glb','assets/v2/wharf.glb',
  'assets/v2/waymarks.glb','assets/v2/grove.glb','assets/v2/crossings.glb',
  'assets/v2/armory.glb','assets/v2/buds.glb','assets/v2/wildlife.glb','assets/v2/rime.glb',
  'assets/v2/wing-seal.svg','assets/v2/dispatch.glb','assets/v2/tern.glb','assets/v2/duelling-deck.glb','assets/v2/arsenal-fx.mp3','assets/v2/rime-fx.mp3','assets/v2/duelling-fx.mp3',
  'src/v2/arsenal.js','src/v2/armory.js','src/v2/lessons.js','src/v2/combatLight.js','src/v2/combatSfx.js',
  'src/v2/rime.js','src/v2/wildlife.js','src/v2/bladeTrail.js','src/v2/tern.js','src/v2/fencing.js',
  'src/v2/dispatch.js','src/v2/dispatchView.js','src/v2/fencingPaint.js','src/v2/duelView.js','src/v2/duelDeck.js','src/v2/brassDeck.js',
  'assets/v2/buds.glb','src/v2/bellbud.js','src/v2/counterWind.js',
  'src/v2/atlas.js','src/v2/postcards.js','src/v2/viewfinder.js','src/v2/pathWorker.js','src/v2/footpath.js',
  'src/v2/RoomModelLoader.js','src/v2/roomPacks.js','src/v2/nearShadow.js','src/v2/display.js',
  'assets/textures/fieldwork-canopy-v01.png','assets/audio/bgm/planet.mp3']) {
  assert.ok(manifest.files[name], name);
}
assert.equal(Object.keys(manifest.files).filter(name=>/^assets\/v2\/rooms\/[^/]+\.bin$/.test(name)).length,28,
  'six indoor packs with all 28 model payloads');
const wasm = new WebAssembly.Module(fs.readFileSync(path.join(dist,'assets/v2/landscape.wasm')));
const api = new WebAssembly.Instance(wasm).exports;
assert.ok(api.shader_size()>0 && api.grid(3,3)>0 && api.scenery(0)>0);
console.log('PASS 2.0 terrain, three visit tags and ' + inputs.length + ' published file hashes');
