// Asset close-up using exactly the geometries and shaders mounted on the pilot.
const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dest=path.resolve(__dirname,'../tmp', 'armory-'+Date.now()+'.png');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 let context;
 try{
   context=await browser.newContext({viewport:{width:1472,height:784},serviceWorkers:'block'});
   const page=await context.newPage(),issues=[];
   page.on('pageerror',e=>issues.push(e.message));
   page.on('console',m=>{if(m.type()==='error')issues.push(m.text())});
   const url=(process.env.AUDIT_URL||'http://127.0.0.1:5512')+'/';
   const imports=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0];
   await page.route('**/counter.js',r=>r.fulfill({body:''}));
   await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'+imports+
     '<style>body{margin:0;background:radial-gradient(ellipse at 55% 35%,#2f515e,#14263a 69%,#0b1729);overflow:hidden}</style>'}));
   await page.goto(url);
   const info=await page.evaluate(async()=>{
     const [T,{armoryArt},{treasures}]=await Promise.all([import('three'),import('./src/v2/wildflowers.js'),import('./src/v2/armory.js')]);
     const kit=await armoryArt();
     const {blade,gun,flower,open}=treasures(kit),scene=new T.Scene();
     scene.add(blade,gun,flower);
     const ratio=innerWidth/innerHeight,s=.86;
     const camera=new T.OrthographicCamera(-s*ratio,s*ratio,s,-s,.01,20);
     camera.position.set(0,0,5);camera.lookAt(0,0,0);
     blade.position.set(-1.202,-.565,.05);
     blade.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(.465,.85,-.153).normalize());
     blade.rotateZ(-.39);blade.scale.setScalar(.95);
     gun.position.set(-.39,-.273,.15);
     gun.rotation.set(-.53,1.22,.11,'ZYX');gun.rotateX(.215);gun.scale.setScalar(1.32);
     flower.position.set(1.045,.053,0);flower.rotation.set(-.31,-.43,.2);flower.scale.setScalar(1.035);
     open(1,.84);
     const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
     r.setSize(innerWidth,innerHeight);r.setPixelRatio(1.5);
     document.body.append(r.domElement);r.render(scene,camera);
     return r.info.render;
   });
   assert.deepEqual(issues,[]);assert(info.triangles>1000);
   await page.screenshot({path:dest});console.log(dest,info);
 }finally{try{await context?.close()}finally{await browser.close()}}
})().catch(e=>{console.error(e);process.exitCode=1});
