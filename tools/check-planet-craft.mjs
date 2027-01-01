import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
const vendor=new URL('../vendor/three/',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export const resolve=(s,c,next)=>s==='three'?{url:'${vendor}build/three.module.js',shortCircuit:true}:
 s.startsWith('three/addons/')?{url:'${vendor}examples/jsm/'+s.slice(13),shortCircuit:true}:next(s,c)`));
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {craftBatch}=await import('../src/v2/planetCraft.js');
const collections={
 coast:'Cask Consignment DepartureBell DoorPull Finial FlowerUrn Hawser LetterTile Lifebelt LiftPlaque MailSign PierLight PlanterBand Porthole RailPost RouteFrame Sconce TimberCap WindowGarden',
 wild:'BaitTray LeafStump LotusBud PinStem Pinwheel RunnerStem RunningDaisy SnareBox SnareHook SurveyNote TrapBed WaterLily',
 voyage:'DialRims DrawerRing IgnitionGrip IgnitionSocket',
 hall:'GalleryCap MarkBalance MarkFire MarkShadow MarkSift MarkStrata MarkWater MoonVotive'
};
let bytes=0,count=0,triangles=0;
for(const [key,list] of Object.entries(collections)){
 const data=readFileSync(new URL('../assets/models/planet-craft/'+key+'.glb',import.meta.url));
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
console.log('PASS Blender props',count,'models',bytes,'bytes',triangles,'triangles');
