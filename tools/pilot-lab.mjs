// Non-rendering Three.js harness shared by the Blender artist tools and the
// geometry tests. Supply optional pilot / weapon GLB paths as the first two
// arguments. Local assets only. All pose data stays in this Node process.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {fileURLToPath} from 'node:url';
const base=new URL('../',import.meta.url);
const loc=f=>new URL(f,base).href;
const vendor=new URL('../vendor/three/',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent(`export const resolve=(s,c,next)=>s==='three'?{url:'${vendor}build/three.module.js',shortCircuit:true}:
  s.startsWith('three/addons/')?{url:'${vendor}examples/jsm/'+s.slice(13),shortCircuit:true}:next(s,c)`));
globalThis.self=globalThis;
globalThis.window=globalThis;
globalThis.matchMedia=()=>({matches:true,addEventListener(){}});
globalThis.ProgressEvent??=class {constructor(type,o){Object.assign(this,{type},o)}};
globalThis.Request=class extends Request{constructor(url,opts){super(new URL(url,base),opts)}};
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const blob=globalThis.fetch;
globalThis.fetch=async req=>{
 const url=new URL(req.url??req,base);
 if(url.protocol==='blob:')return blob(url);
 if(!url.href.startsWith(loc('assets/')))throw Error('nonlocal resource '+url);
 let file=fileURLToPath(url);
 if(process.argv[2]&&/navigator-v0[34]\.glb$/.test(file))file=process.argv[2];
 if(process.argv[3]&&/armory\.glb$/.test(file))file=process.argv[3];
 return new Response(fs.readFileSync(file));
};
const T=await import('three');
T.TextureLoader.prototype.load=()=>new T.Texture();
const {navigatorPreview}=await import(loc('src/v2/navigator.js'));
const {landscape}=await import(loc('src/v2/landscape.js'));
const {armoryArt}=await import(loc('src/v2/wildflowers.js'));
const art=await landscape(null),models=await armoryArt();
assert.ok(art&&models);
const pilot=await navigatorPreview(new T.Group(),art);
assert.ok(pilot);
const {buildNavigator}=await import(loc('src/sphere/Navigator.js'));
const {poseBook}=await import(loc('src/v2/poseBook.js'));
const {breeze}=await import(loc('src/v2/breeze.js'));
export function studio(){
 globalThis.document={getElementById(){return {dataset:{},setAttribute(){},querySelector(){return {}}}}};
 const actor=buildNavigator(new T.Group()),display=poseBook(actor,art,models),controls=actor.userData.navigator;
 breeze(actor,art);
 function render(i,angle=0,quiet=false){
  display.set(i);
  const model={portrait:true,printing:true,lookYaw:angle,face:angle,vx:0,vz:0};
  for(let frame=0;frame<4;frame++){
   actor.position.setScalar(0);actor.rotation.set(0,0,0);
   controls.update(quiet?0:1/60,false,false,model);
   display.draw(frame/60,quiet?0:1/60,quiet);
   actor.userData.breeze?.(model,display.pose,quiet?0:1/60,frame/60,quiet);
  }
  actor.rotation.y=angle;
  actor.updateMatrixWorld(true);
  return actor;
 }
 return {render,actor,display,controls};
}
export {T,pilot,models,loc};
