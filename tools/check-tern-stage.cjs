// Inspect exported pivots with the same local renderer as the main game.
// This is an asset review stage. It does not load a save or count a visit.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const out=path.resolve(__dirname,'../tmp/tern-review-'+Date.now());
const deck=process.argv.includes('--deck'),letter=process.argv.includes('--letter');
const page=`<!doctype html><style>body{margin:0}</style>
<script type="importmap">{"imports":{"three":"./vendor/three/build/three.module.js","three/addons/":"./vendor/three/examples/jsm/"}}</script>
<script type="module">
import * as T from 'three';
import {tern} from './src/v2/tern.js';
import {ternArt} from './src/v2/wildflowers.js';
const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
document.body.appendChild(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,innerWidth/innerHeight,.031,110);
scene.background=new T.Color(0xffeed8);
const sun=new T.DirectionalLight(0xffedc3,2.08);
sun.position.set(-5,7,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{top:3,bottom:-2,left:-3.2,right:3.2,near:.4,far:33});
sun.shadow.normalBias=.012;
scene.add(sun,sun.target,new T.HemisphereLight(0xd7edff,0xffd6bb,1.45));
const floor=new T.Mesh(new T.CircleGeometry(24,40),new T.ShadowMaterial({opacity:.16}));
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const art=await ternArt();
if(!art)throw Error('돛새가 없다');
const actor=tern(art),v=new T.Vector3(),p=v.clone(),u=v.clone(),box=new T.Box3();
scene.add(actor.unit);
if(${letter}){
 const {messenger}=await import('./src/v2/dispatchView.js');
 const {dispatchArt}=await import('./src/v2/wildflowers.js');
 const kit=await dispatchArt();if(!kit)throw Error('편지가 없다');
 const mail=messenger(kit);
 scene.add(mail.root);mail.root.visible=false;
 window.letter=(x,y,z,t,k,lit,turn,fixed)=>{
    actor.unit.visible=false;mail.root.visible=true;mail.root.position.y=.91;
    scene.background.setHex(0xb0d7cc);sun.position.set(-2,5,6);
    camera.position.set(x,y+.91,z);camera.lookAt(0,.764,-.16);
    mail.pose(t,k,lit,turn,fixed);renderer.render(scene,camera);
    box.setFromObject(mail.root,true);
    return {min:box.min.toArray(),max:box.max.toArray(),center:mail.center(p).toArray(),tris:renderer.info.render.triangles};
 };
}
if(${deck}){
 const {makeDeck}=await import('./src/v2/brassDeck.js');
 const {deckArt}=await import('./src/v2/wildflowers.js');
 const deck=makeDeck(await deckArt());
 scene.add(deck.root);floor.visible=false;
 const sea=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshLambertMaterial({color:0x088989}));
 sea.rotation.x=-Math.PI/2;sea.position.y=-1.5;scene.add(sea);
}
window.preview=(a,b,c,e,at=1.39,time=.36)=>{
 camera.position.set(a,b,c);camera.lookAt(0,at,0);
 actor.pose({mode:'idle',delay:1,...e},time,1,true);
 renderer.render(scene,camera);
 box.setFromObject(actor.unit,true);
 actor.trace(u,p);
 const bounds=new T.Box3().makeEmpty();
 actor.unit.traverseVisible(o=>{
   const attr=o.geometry?.attributes.position;if(!attr)return;
   for(let i=0;i<attr.count;i++)bounds.expandByPoint(v.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld).project(camera));
 });
 return {min:box.min.toArray(),max:box.max.toArray(),bottom:u.toArray(),point:p.toArray(),ndc:[...bounds.min.toArray(),...bounds.max.toArray()],tris:renderer.info.render.triangles};
};
</script>`;
async function run(){
 console.log(out);fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 let context;
 try{
  context=await b.newContext({viewport:{width:1136,height:808},serviceWorkers:'block'});
  const p=await context.newPage(),errors=[],report={};
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,360))}});
  await p.route('**/tern-stage',r=>r.fulfill({contentType:'text/html',body:page}));
  await p.route('**/favicon.ico',r=>r.fulfill({status:204}));
  await p.goto(base+'/tern-stage');await p.waitForFunction(()=>typeof window.preview==='function');
  const stages=[
    ['front',4.44,2.48,7.85,{}],['back',-4.82,2.52,-7.87,{}],['guard',0,2.7,8.92,{mode:'chase',guard:'dial',lights:2}],
    ['raise',3.96,2.96,9.28,{mode:'wind',intent:'high',timer:.19}],
    ['draw',0,3.98,10.02,{mode:'wind',intent:'sweep',timer:.224}],
    ['meet',6.27,2.94,6.81,{mode:'wind',intent:'sweep',timer:0}],
    ['follow',-2.91,3,9.47,{mode:'rest',intent:'sweep',guard:'blade',impact:.369}]
  ];
  if(deck)stages.push(['deck',-14,17,31,{},-.69],['pier',5.4,32,33,{},0]);
  for(const [name,...args] of stages){
   const stat=await p.evaluate(args=>preview(...args),args);
   report[name]=stat;
   await p.screenshot({path:path.join(out,name+'.jpg'),quality:95});
  }
  if(letter){
    for(const [name,...args] of [['envelope',.16,.26,2.96,0,0,0,0,true],
        ['brass',1.93,.72,2.29,.41,0,.17,0,false],['dive',-.33,-.39,2.61,.604,.53,.91,0,false],
        ['return',-2.58,.51,-2.27,.391,.84,.36,1,false]]){
      const s=report[name]=await p.evaluate(args=>window.letter(...args),args);
      assert(Math.abs(s.center[1]-.91)<.001&&s.tris>2000);
      await p.screenshot({path:path.join(out,name+'.jpg'),quality:94});
    }
    console.log('letter',report.envelope);
  }
  const round=a=>a.map(x=>+x.toFixed(3));
  console.log('bounds',round(report.front.min),round(report.front.max),'NDC',round(report.front.ndc),'tip',round(report.meet.point));
  fs.writeFileSync(path.join(out,'poses.json'),JSON.stringify(report,null,2));
  assert.deepEqual(errors,[]);
  assert(Math.abs(report.front.min[1])<.004,'부츠 밑창 높이');
  assert(Math.hypot(report.meet.point[0],report.meet.point[1]-.987,report.meet.point[2]-2.76)<.061);
  for(const name of ['front','back'])assert(report[name].ndc.every(x=>Math.abs(x)<=1),'잘림 '+name);
 }finally{try{await context?.close()}finally{await b.close()}}
}
run().catch(error=>{console.error(error);process.exitCode=1});
