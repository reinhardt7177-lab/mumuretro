// Inspect exported pivots with the same local renderer as the main game.
// This is an asset review stage. It does not load a save or count a visit.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const out=path.resolve(__dirname,'../tmp/lumira-review-'+Date.now());

const page=`<!doctype html><style>body{margin:0}</style>
<script type="importmap">{"imports":{"three":"./vendor/three/build/three.module.js","three/addons/":"./vendor/three/examples/jsm/"}}</script>
<script type="module">
import * as T from 'three';
import {lumira} from './src/v2/lumira.js';
import {lumiraArt} from './src/v2/wildflowers.js';
import {crownPoint} from './src/v2/crown.js';
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
document.body.appendChild(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,innerWidth/innerHeight,.05,110);
scene.background=new T.Color(0x242451);
const sun=new T.DirectionalLight(0xffefd2,2.08),sky=new T.HemisphereLight(0xd8f2ff,0xb0c6fa,1.45);
sun.position.set(-5,7,4);scene.add(sun,sky);
const parts=await lumiraArt();if(!parts)throw Error('호박 보석을 찾지 못했다');
const actor=lumira(scene);
const e={x:0,y:1.5,z:0,face:0,mark:{x:7,z:2},mode:'idle',hurt:0,impact:0,feathers:2,orbit:0,phase:1,air:true};
const a={queen:e,hp:5,blowing:false,trial:false,rehearsal:true};
const ndc=new T.Box3(),box=new T.Box3(),v=new T.Vector3(),u=new T.Vector3();
let now=0;
window.pose=(x,y,z,to,state,t,night=false,blow=false)=>{
 Object.assign(e,state);a.blowing=blow;
 a.trial=!e.calm;a.rehearsal=false;
 sun.intensity=night?1.2:2.08;
 sun.color.setHex(0xffefd2).lerp(new T.Color(0x876bc9),night?.66:0);
 sky.intensity=night?.96:1.45;
 scene.background.setHex(night?0x28245b:e.calm==='wake'?0xc7dafe:0x434876);
 camera.position.set(x,y,z);camera.lookAt(0,to,0);
 for(let i=0;i<t;i++){
    now+=1/60;e.orbit=now;
    actor(a,now,1/60,0);
 }
 renderer.render(scene,camera);
 box.makeEmpty();ndc.makeEmpty();
 let count=0,geometries=0,gap=0;
 scene.traverseVisible(o=>{
   if(!o.name.startsWith('Lumi'))return;
   const attr=o.geometry.attributes.position;
   if(o.name.startsWith('LumiAmber')){
     ++count;
     const p=crownPoint(e,u,o.name.endsWith('L')?0:1);
     gap=Math.max(gap,o.getWorldPosition(v).distanceTo(p));
   }
   geometries++;
   for(let i=0;i<attr.count;i++){
     v.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
     box.expandByPoint(v);
     ndc.expandByPoint(v.project(camera));
   }
 });
 const seen=key=>scene.getObjectByName('Lumi'+key)?.visible;
 return {ndc:geometries?[...ndc.min,...ndc.max]:[],min:geometries?box.min.toArray():[],max:geometries?box.max.toArray():[],geometries,gap,count,
   calls:renderer.info.render.calls,tris:renderer.info.render.triangles,eyes:seen('Eye'),asleep:seen('Lid')};
};
window.fit=()=>actor.dress(parts);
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
  await p.route('**/moth-stage',r=>r.fulfill({contentType:'text/html',body:page}));
  await p.route('**/favicon.ico',r=>r.fulfill({status:204}));
  await p.goto(base+'/moth-stage');
  await p.waitForFunction(()=>typeof window.pose==='function');
  const stages=[
   ['old',0,5.01,14.82,5.02,{calm:'sleep'},63,true],
   ['front',0,5.01,14.82,5.02,{calm:'sleep'},1,true],
   ['face',1.37,5.55,7.29,5.34,{},14],
   ['side',10.62,5.09,10.67,5.11,{calm:null},57],
   ['back',-3.11,6.14,-14.5,5,{},43,true],
   ['flare',0,4.18,15,5.16,{mode:'wind',delay:1.4,timer:.68,feathers:1},21,true,true],
   ['fall',0,4.84,13,3.71,{mode:'rest',air:false,feathers:0},62,true],
   ['ward',0,4.29,14.42,3.56,{phase:2,shield:true},46,true],
   ['wake',-2.04,4.84,12.7,3.53,{calm:'wake',shield:false},125],
   ['happy',-.43,4.45,6.79,3.59,{},12]
  ];
  for(const [name,...args] of stages){
   if(name==='front')await p.evaluate(()=>fit());
   report[name]=await p.evaluate(args=>pose(...args),args);
   await p.screenshot({path:path.join(out,name+'.jpg'),quality:95});
  }
  fs.writeFileSync(path.join(out,'poses.json'),JSON.stringify(report,null,2));
  console.log(report.front,'ground',report.fall.min[1]);
  assert.deepEqual(errors,[]);
  for(const name of ['front','side','back','flare','fall','ward','wake']){
    const r=report[name];
    assert(r.geometries>=15&&r.tris>25000&&r.tris<52000);
    assert(r.ndc.every(n=>Math.abs(n)<1),'잘린 나비 '+name+' '+r.ndc);
    assert(r.gap<1e-6);
    assert.equal(r.count,name==='flare'?1:['fall','ward','wake'].includes(name)?0:2);
  }
  assert(report.front.asleep&&!report.front.eyes&&report.happy.eyes&&!report.happy.asleep);
  for(const name of ['fall','ward','wake','happy'])assert(report[name].min[1]>=1.5,'눈밭을 뚫었다 '+name);
  console.log('PASS 잠든 루미라 · 자세 10개 · 호박석 중심 · 장막 · 내려앉기 · 눈뜨기');
 }finally{try{await context?.close()}finally{await b.close()}}
}
run().catch(error=>{console.error(error);process.exitCode=1});
