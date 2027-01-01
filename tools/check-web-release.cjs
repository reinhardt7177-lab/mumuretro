// Run after build-web.cjs. Check every entry point without contacting analytics.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'assets/release.json'), 'utf8'));
for(const file of ['src/v2/tomorrow.js','src/v2/signalScore.js',...['tides','storm','oracle'].map(name=>'assets/audio/tomorrow/'+name+'.mp3')]){
  assert.ok(manifest.files[file]&&fs.statSync(path.join(dist,file)).size>1000,'Missing voyage audio or scene: '+file);
}
const postFiles=['airworks','dispatch','distance','drifts','letters','minnows','neighbours','observatories','orchard','reader','stations','tackle','tailoring','waterworks'];
for(const id of postFiles){
  const source=fs.readFileSync(path.join(dist,'assets/models/starlit-post/'+id+'.glb'));
  const pack=fs.readFileSync(path.join(dist,'assets/v2/post/'+id+'.bin'));
  assert.ok(require('node:zlib').gunzipSync(pack).equals(source),'starlit model '+id);
}
assert.ok(manifest.files['assets/models/starlit-post/articulation.json']);
const voyages=Object.keys(manifest.files).filter(f=>/^assets\/v2\/voyage\/[^/]+\.bin$/.test(f));
assert.equal(voyages.length,19,'voyage packs');
for(const name of voyages){
  const stem=path.basename(name,'.bin')+'.glb';
  const original=['assets/v2/','assets/models/','assets/characters/sky-navigator/'].map(d=>d+stem).filter(f=>manifest.files[f]);
  assert.equal(original.length,1,'unique voyage model '+stem);
  assert.ok(require('node:zlib').gunzipSync(fs.readFileSync(path.join(dist,name)))
    .equals(fs.readFileSync(path.join(dist,original[0]))),name);
}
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
   'src/v2/arenaFloor.js','src/v2/arenaWeapons.js','src/v2/bellTrail.js','src/v2/courtOmens.js',
   'src/v2/courts.js','src/v2/skyCurrent.js','src/v2/strikeWake.js','src/v2/travelNotes.js',
   'assets/models/sky-current/courts.glb','assets/models/sky-current/omens.glb','assets/models/sky-current/wind.glb',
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
const packed = Object.keys(manifest.files).filter(name=>/^assets\/v2\/rooms\/[^/]+\.bin$/.test(name));
const keepers = ['shadow','balance','sift','water','fire','strata'];
assert.ok(manifest.files['src/v2/keeperCourt.js']);
for(const id of keepers){
  const raw='assets/models/keeper-court/'+id+'.glb', bundle='assets/v2/rooms/'+id+'.bin';
  assert.ok(packed.includes(bundle)&&manifest.files[raw],id+' keeper sculpture and fallback');
  const glb=fs.readFileSync(path.join(dist,raw));
  assert.ok(require('node:zlib').gunzipSync(fs.readFileSync(path.join(dist,bundle))).equals(glb),id+' model mismatch');
  const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  const required=['Lantern','Orrery','Pennant','Pavement'];
  if(id==='shadow'||id==='sift')required.push('Keeper');
  if(id==='shadow')required.push('Capstan','Cage','Slider','Wheel');
  for(const part of required){
    const node=doc.nodes.find(n=>n.name===id+'_'+part);
    assert.ok(node,id+' '+part);
    const attributes=doc.meshes[node.mesh].primitives[0].attributes;
    for(const field of ['POSITION','NORMAL','COLOR_0','TEXCOORD_0'])assert.ok(field in attributes,part+' '+field);
  }
}
const instruments={balance:'Beam',shadow:'Traveller',sift:'Tongue',water:'Wheel',fire:'Shutter',strata:'Hand'};
assert.deepEqual(Object.keys(instruments).sort(),[...keepers].sort());
const vistas=['gatehouses',...keepers.map(id=>'vista-'+id),...keepers.map(id=>'awaken-'+id)];
for(const file of ['afterglow','awakened','shoreNotes'])assert.ok(manifest.files['src/v2/'+file+'.js'],file);
assert.ok(manifest.files['src/v2/shrineVista.js']);
for(const name of vistas){
  const raw='assets/models/shrine-vistas/'+name+'.glb', bundle='assets/v2/rooms/'+name+'.bin';
  assert.ok(packed.includes(bundle)&&manifest.files[raw],name+' landscape and fallback');
  const glb=fs.readFileSync(path.join(dist,raw));
  const compressed=fs.readFileSync(path.join(dist,bundle));
  const id=name.startsWith('awaken-')?name.slice(7):null;
  assert.ok(compressed.length<(id?330:800)*1024,name+' scenery transfer budget');
  assert.ok(require('node:zlib').gunzipSync(compressed).equals(glb),name+' landscape mismatch');
  const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  const parts=id?['Blossom','Courier',instruments[id]].map(layer=>id+'_'+layer):
    name==='gatehouses'?keepers.map(id=>id+'_Gate'):['Court','Vale','Range'].map(layer=>name.slice(6)+'_'+layer);
  for(const part of parts){
    const node=doc.nodes.find(n=>n.name===part);
    assert.ok(node,part);
    const mesh=doc.meshes[node.mesh];
    assert.equal(mesh.primitives.length,1,part+' should draw in one batch');
    for(const key of ['POSITION','NORMAL','COLOR_0','TEXCOORD_0'])assert.ok(key in mesh.primitives[0].attributes,part+' '+key);
  }
}
const editions=fs.readFileSync(path.join(dist,'src/v2/keeperEditions.js'),'utf8');
const approved=JSON.parse(editions.match(/export const approved=([\s\S]+);/)[1]);
assert.deepEqual(Object.keys(approved).sort(),[...keepers].sort());
for(const id of keepers){
  const name='assets/models/keeper-figures/'+id+'.glb';
  assert.ok(manifest.files[name],name);
  const bytes=fs.readFileSync(path.join(dist,name));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),approved[id],name);
  const figure='assets/v2/keeper-figures/'+id+'.bin';
  assert.ok(manifest.files[figure],figure);
  const raw=require('node:zlib').gunzipSync(fs.readFileSync(path.join(dist,figure)));
  const doc=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
  assert.equal(doc.images[0].mimeType,'image/webp');
  assert.ok(doc.extensionsRequired.includes('EXT_texture_webp'));
}
assert.ok(manifest.files['assets/models/keeper-figures/shadow.json']);
assert.ok(manifest.files['assets/models/guardian-regalia/glaze.jpg']);
for(const id of keepers){
  const raw='assets/models/guardian-regalia/dress-'+id+'.glb', bundle='assets/v2/rooms/dress-'+id+'.bin';
  const bytes=fs.readFileSync(path.join(dist,raw));
  assert.ok(packed.includes(bundle)&&manifest.files[raw]);
  assert.ok(require('node:zlib').gunzipSync(fs.readFileSync(path.join(dist,bundle))).equals(bytes));
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  const node=doc.nodes.find(n=>n.name==='dress-'+id);
  assert.ok(node);
  const mesh=doc.meshes[node.mesh].primitives[0];
  for(const attr of ['POSITION','NORMAL','TEXCOORD_0','TEXCOORD_1','COLOR_0'])assert.ok(attr in mesh.attributes);
}
assert.equal(packed.length-2*keepers.length-vistas.length,28,'original 28 indoor model payloads');
const wasm = new WebAssembly.Module(fs.readFileSync(path.join(dist,'assets/v2/landscape.wasm')));
const api = new WebAssembly.Instance(wasm).exports;
assert.ok(api.shader_size()>0 && api.grid(3,3)>0 && api.scenery(0)>0);
console.log('PASS 2.0 terrain, three visit tags and ' + inputs.length + ' published file hashes');
