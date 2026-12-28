// Inspect exported pivots with the same local renderer as the main game.
// This is an asset review stage. It does not load a save or count a visit.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const out=path.resolve(__dirname,'../tmp/thaw-review-'+Date.now());

const page=`<!doctype html><meta charset=utf-8><style>body{margin:0}</style>
<script type="importmap">{"imports":{"three":"./vendor/three/build/three.module.js","three/addons/":"./vendor/three/examples/jsm/"}}</script>
<script type="module">
import * as T from 'three';
import {buildGlacier} from './src/v2/glacier.js';
import {spring} from './src/v2/spring.js';
import {drift} from './src/v2/drift.js';
import {gale} from './src/v2/gale.js';
import {thawArt,lodgeArt} from './src/v2/wildflowers.js';
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);document.body.appendChild(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,innerWidth/innerHeight,.03,140);
scene.background=new T.Color(0xaac8ff);
const sun=new T.DirectionalLight(0xffefd2,2.08),sky=new T.HemisphereLight(0xd8f2ff,0xb0c6fa,1.45);
sun.position.set(-5,7,4);scene.add(sun,sky);
const [kit,houses]=await Promise.all([thawArt(),lodgeArt()]);if(!kit||!houses)throw Error('복수초 모형');
const g=buildGlacier(scene),storm=gale(g.blocks),draw=drift(scene,storm),bloom=spring(scene,g.blocks);
function fit(){bloom.dress(kit);g.box.dress(kit)}
const actor={x:3,y:1.5,z:-17};
window.pose=(name,eye,aim,film=null,wait=false,dt=0,still=false)=>{
 if(name==='late')fit();
 if(name==='lodge')g.furnish(houses);
 const night=name==='winter';
 sun.intensity=night?1.2:2.08;sky.intensity=night?.96:1.45;
 sun.color.setHex(night?0xd5b6e3:0xffefd2);
 if(name==='fresh')bloom(false,0,false,camera.position,0,false);
 if(name==='pick'){
   const leaves=scene.getObjectByName('ThawFern');
   const m=new T.Matrix4(),p=new T.Vector3();
   leaves.getMatrixAt(0,m);p.setFromMatrixPosition(m);
   eye=[p.x+.29,2.16,p.z+1.19];aim=[p.x,1.76,p.z];
 }
 camera.position.set(...eye);camera.lookAt(...aim);
 const t=film?.t||dt||1;
 g.update(t,.016,wait?.1:0,night?1:0);g.box.draw(t,film,wait,still);
 storm.step(wait,.016);draw(t,.016,actor,wait,film,camera.position);
 bloom(dt>0,dt,false,camera.position,t,still);
 renderer.render(scene,camera);
 const get=k=>scene.getObjectByName('Thaw'+k),r=renderer.info.render;
 const seen=n=>get(n)?.visible?get(n).count:0;
 let delta=0,cups=0,open=0;
 for(const lod of ['','Far']){
   const head=get('Adonis'+lod),stalk=get('Fern'+lod);
   if(!head||!head.visible)continue;
   const a=new T.Matrix4(),b=new T.Matrix4();
   if(head.count!==stalk.count)throw Error('꽃이 줄기에서 떨어졌다');
   for(let i=0;i<head.count;i++){
     stalk.getMatrixAt(i,a);head.getMatrixAt(i,b);
     const d=new T.Vector3(0,.316,0).applyMatrix4(a).distanceTo(new T.Vector3().setFromMatrixPosition(b));
     delta=Math.max(delta,d);
     open+=head.geometry.getAttribute('phase').getX(i);cups++;
   }
 }
 const melt=scene.getObjectByName('녹은 눈');
 const members=['Frame','Side','Wings','Door','Pane','Roof','Chimney'].map(k=>scene.getObjectByName('Lodge'+k)?.count??0);
 return {members,calls:r.calls,tri:r.triangles,door:get('Hatch')?.rotation.y,bell:get('Bell')?.rotation.z,
  delta,cups,open,near:seen('Fern'),far:seen('FernFar'),melt:melt?.visible?melt.count:0};
};
</script>`;
async function run(){
 fs.mkdirSync(out,{recursive:true});console.log(out);
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 let context;
 try{
  context=await b.newContext({viewport:{width:1120,height:764},serviceWorkers:'block'});
  const p=await context.newPage(),errors=[],report={};
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,1100))}});
  await p.route('**/thaw-stage',r=>r.fulfill({contentType:'text/html',body:page}));
  await p.route('**/favicon.ico',r=>r.fulfill({status:204}));
  await p.goto(base+'/thaw-stage');
  await p.waitForFunction(()=>typeof window.pose==='function');
  const wide=[[5.07,3.35,-14],[3,3.045,-20.4]],field=[[.6,3.12,-3],[3,1.62,-10]];
  const cabin=[[-8.6,6.6,9.72],[-15,4.61,-3.1]];
  const stages=[
   ['basic',...wide],['old',...field,null,false,1.09],['late',...field,null,false,.001],
   ['front',[3,3.34,-15.02],[3,3.04,-20.4]],['profile',[6.1,3.24,-17],[3,3.1,-20.4]],
   ['start',...wide,{id:'burst',t:2.2},true],['swing',...wide,{id:'burst',t:2.44},true],
   ['scatter',...wide,{id:'burst',t:2.99},true],['open',...wide,null,true],
   ['seal',...wide,{id:'lee',t:1.2}],['fresh',...field,null,false,.386],
   ['early',...field,null,false,.752],['grown',...field,null,false,4.55],
   ['pick',...field,null,false,1],['return',...wide,null,false,1,true],
   ['far',[3,4,19],[3,2,-14],null,false,1],['bare',...field],
   ['lodgeOld',...cabin],['lodge',...cabin],['winter',...cabin],
   ['facade',[-15,4.8,10.447],[-15,4.62,-3.1]],
   ['side',[-3,4.96,-2.91],[-15,4.64,-3.1]],
   ['close',[-14.877,3.618,4.491],[-15,3.539,-.63]],
   ['east',[3.8,5.72,.16],[15,4.6,-5.1]],
   ['fromAbove',[-6,12.25,.748],[-15,6.177,-3.1],null,true]
  ];
  for(const [name,...args] of stages){
    report[name]=await p.evaluate(a=>pose(...a),[name,...args]);
    await p.screenshot({path:path.join(out,name+'.jpg'),quality:93});
  }
  fs.writeFileSync(path.join(out,'poses.json'),JSON.stringify(report,null,2));
  console.log(report.grown,report.pick);
  assert.deepEqual(errors,[]);
  assert.deepEqual(report.winter.members,[3,6,6,3,15,6,3]);
  assert.deepEqual(report.lodgeOld.members,Array(7).fill(0));
  assert.equal(report.old.melt,report.late.melt);assert(report.late.cups>0);
  assert(report.front.door===0&&report.start.door===0);
  assert(report.swing.door<-.6&&Math.abs(report.swing.bell)>.1);
  assert(report.open.door<-1.8&&Math.abs(report.seal.door)<.011);
  assert.equal(report.return.bell,0);
  assert(report.early.cups>report.fresh.cups&&report.grown.cups>report.early.cups);
  assert.equal(report.grown.cups,report.grown.melt*6);assert(report.grown.cups>132);
  assert.equal(report.grown.open,report.grown.cups);assert(report.pick.near>0);
  assert.equal(report.far.near,0);assert.equal(report.bare.melt+report.bare.cups,0);
  for(const state of Object.values(report))assert(state.delta<.000002);
  console.log('PASS 쌍봉 우체통 · 답장 세 장 · 네 물결 · 복수초 · 먼 꽃과 가까운 꽃 · 늦은 도착');
 }finally{try{await context?.close()}finally{await b.close()}}
}
run().catch(error=>{console.error(error);process.exitCode=1});
