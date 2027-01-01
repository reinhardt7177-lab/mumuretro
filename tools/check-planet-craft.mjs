import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {register} from 'node:module';
const vendor=new URL('../vendor/three/',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export const resolve=(s,c,next)=>s==='three'?{url:'${vendor}build/three.module.js',shortCircuit:true}:
 s.startsWith('three/addons/')?{url:'${vendor}examples/jsm/'+s.slice(13),shortCircuit:true}:next(s,c)`));
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {craftBatch,installCraft,craftLibrary}=await import('../src/v2/planetCraft.js');
const reserve=name=>readFileSync(new URL('../assets/v2/reserve/'+name,import.meta.url));
const collections={
 coast:'Cask Consignment DepartureBell DoorPull Finial FlowerUrn Hawser LetterTile Lifebelt LiftPlaque MailSign PierLight PlanterBand Porthole RailPost RouteFrame Sconce TimberCap WindowGarden',
 wild:'BaitTray LeafStump LotusBud PinStem Pinwheel RunnerStem RunningDaisy SaltCluster SnareBox SnareHook SurveyNote TrapBed WaterLily',
 voyage:'DialRims DrawerRing IgnitionGrip IgnitionSocket',
 hall:'GalleryCap MarkBalance MarkFire MarkShadow MarkSift MarkStrata MarkWater MoonVotive'
};
let bytes=0,count=0,triangles=0,farTriangles=0;
for(const [key,list] of Object.entries(collections)){
 const data=readFileSync(new URL('../assets/models/planet-craft/'+key+'.glb',import.meta.url));
 assert(gunzipSync(reserve(key+'.pack')).equals(data),key+' stale full-detail pack');
 bytes+=data.length;
 const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
 const kit=new Map(),names=list.split(' ');
 scene.updateMatrixWorld();
 scene.traverse(o=>{
   if(!o.isMesh)return;
   assert(!kit.has(o.name));
   assert(o.matrixWorld.equals(o.matrixWorld.clone().identity()),o.name+' has an unbaked transform');
   const g=o.geometry,n=g.attributes.position.count;
   for(const attr of ['position','color','normal']){
     const a=g.attributes[attr];assert.equal(a.count,n);assert(a.array.every(Number.isFinite));
   }
   assert(n>0&&g.index.count%3===0&&g.index.count>0&&g.index.count/3<=3000,o.name);
   assert(g.index.array.every(i=>i<n),o.name);
   triangles+=g.index.count/3;
   kit.set(o.name,g);
 });
 assert.deepEqual([...kit.keys()].sort(),names.sort());
 const small=reserve(key+'.bin');
 const backup=await new GLTFLoader().parseAsync(small.buffer.slice(small.byteOffset,small.byteOffset+small.length),'');
 assert.match(backup.parser.json.asset.generator,/Blender/);
 assert.deepEqual(backup.scene.children.map(c=>c.name).sort(),names);
 backup.scene.updateMatrixWorld();
 for(const obj of backup.scene.children){
   const g=obj.geometry,main=kit.get(obj.name);
   assert(obj.matrixWorld.equals(obj.matrixWorld.clone().identity()),obj.name+' shifted');
   assert(g.attributes.color&&g.attributes.normal&&g.index.count>0);
   g.computeBoundingBox();main.computeBoundingBox();
   for(const side of ['min','max'])assert(g.boundingBox[side].distanceTo(main.boundingBox[side])<.1,obj.name+' changed size');
   farTriangles+=g.index.count/3;
 }
 const batch=craftBatch(kit,names.flatMap(id=>[[id],[id,1,2,3,.7,1.2]]));
 assert.equal(batch.children.length,names.length);
 for(const m of batch.children){
   assert.equal(m.count,2);assert(m.instanceMatrix.array.every(Number.isFinite));
   assert(m.boundingSphere.radius>0&&Number.isFinite(m.boundingSphere.radius));
 }
 assert.equal(craftBatch(kit,[[names[0]],['missing']]),null);
 count+=kit.size;
}
assert(bytes<1400000);
assert(farTriangles<triangles*.75);
// A camera near the end of a long pier must see the full lantern, even
// if the batch origin is out of range. No primitive may return at distance.
const {Group,PerspectiveCamera}=await import('three');
const parent=new Group(),placeholder=new Group(),camera=new PerspectiveCamera();
const realFetch=globalThis.fetch;
try{
 globalThis.document={};
 globalThis.fetch=async url=>new Response(readFileSync(new URL(url)));
 parent.add(placeholder);
 installCraft(parent,'coast',[['PierLight',0],['PierLight',120]],[placeholder],30);
 await craftLibrary('coast');
 await new Promise(resolve=>setImmediate(resolve));
 parent.updateMatrixWorld();
 assert.equal(placeholder.parent,null);
 const lod=parent.children[0];
 assert.equal(lod.levels.length,2);
 for(const [x,level] of [[300,1],[119,0],[0,0]]){
   camera.position.x=x;camera.updateMatrixWorld();lod.update(camera);
   assert.equal(lod.getCurrentLevel(),level);
   assert(lod.levels[level].object.getObjectByName('Craft/PierLight'));
 }
}finally{globalThis.fetch=realFetch;delete globalThis.document}
console.log('PASS Blender distance variants',farTriangles,'triangles');
console.log('PASS Blender props',count,'models',bytes,'bytes',triangles,'triangles');
