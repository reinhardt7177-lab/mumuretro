// Compare the live navigator against the pre-optimization file from the local Git history.
// No game save is used. This loads the game's actual glTF, actions and joint solver.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {origin}=require('./journey-fixture.cjs');
const source='a85da1d902da96310cec4e685179f8fbde97e1f7';
const baseline=cp.execFileSync('git',['cat-file','blob',source]);
const map=fs.readFileSync('index.html','utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0];
const dir=fs.mkdtempSync(path.resolve('tmp','moon-joints-'));
console.log(dir);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const errors=[];
 try{
  const p=await browser.newPage({serviceWorkers:'block'});
  try{
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))errors.push(e.text().slice(0,150))});
   await p.route('**/navigator-test.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">'+map}));
   await p.route('**/src/sphere/ReferenceNavigator.js',r=>r.fulfill({contentType:'text/javascript',body:baseline}));
   await p.goto(origin+'/navigator-test.html');
   const result=await p.evaluate(async()=>{
     const T=await import('three');
     const modules=await Promise.all([import('/src/sphere/ReferenceNavigator.js'),import('/src/sphere/Navigator.js')]);
     for(const m of modules)if(!await m.loadNavigator())throw Error('Missing sky navigator');
     const cast=modules.map(m=>m.buildNavigator(new T.Group()));
     await Promise.all(cast.map(o=>o.userData.prepareFlight?.()));
     const pair=cast.map(o=>o.userData.navigator);
     if(pair.some(n=>!n?.poseLayer?.grips))throw Error('No grip sockets');
     const joints=Object.keys(pair[0].bones);
     const labels=['idle','walk','run','jump','glide','land','read','carry','lever','turn','push','cast','rest'];
     const report={joints:joints.length,frames:0,delta:0,scenes:[]};
     const local=new T.Vector3(),other=new T.Vector3();
     const original=T.Object3D.prototype.updateMatrixWorld,one=T.Object3D.prototype.updateWorldMatrix;
     let count;
     T.Object3D.prototype.updateMatrixWorld=function(a){if(count)count.whole++;return original.call(this,a)};
     T.Object3D.prototype.updateWorldMatrix=function(a,b){if(count)count.path++;return one.call(this,a,b)};
     function drive(o,n,action,tick,t,dt){
       const u=o.userData,airborne=action==='glide'||action==='jump';
       const speed=action==='walk'?1.2:action==='run'?4:airborne?3.6:action==='push'?1.3:0;
       o.rotation.set(.03*Math.cos(t*.8),t*.35,.08*Math.sin(t*.3));
       o.position.set(4*Math.cos(t*.3),2+.4*Math.sin(t),-2*t);
       o.scale.setScalar(.96+.1*Math.cos(t*.4));
       u.carrying=action==='carry';
       u.carryTargets=u.carrying?{Left:new T.Vector3(.21,.88,.39),Right:new T.Vector3(-.21,.88,.39)}:null;
       u.workContact=action==='push';
       u.workTargets=u.workContact?{Left:o.localToWorld(new T.Vector3(.23,1,.37)),Right:o.localToWorld(new T.Vector3(-.23,1,.37))}:null;
       u.waterCasting=action==='cast'?{weight:Math.sin(Math.PI*tick/30),target:new T.Vector3(.2,.97,.35)}:null;
       const use=action==='lever'||action==='turn';
       if(use&&!tick)n.poseLayer.trigger(action==='lever'?'Left':'Right');
       u.actionTargetWorld=use?o.localToWorld(new T.Vector3(action==='lever'?.27:-.27,.9,.48)):null;
       n.update(dt,!!speed,speed>3.8,{speed,gliding:action==='glide',airborne,reading:action==='read',traveling:airborne,vy:4-8*tick/29,reverse:action==='push'});
     }
     try{
       let t=0;
       for(const action of labels){
         const counters=pair.map(()=>({whole:0,path:0}));let delta=0;
         for(let i=0;i<30;i++){
           const dt=[1/60,1/90,1/30,.0167,.025][i%5];t+=dt;
           for(let j=0;j<2;j++){
             count=counters[j];
             drive(cast[j],pair[j],action,i,t,dt);
             count=null;
             cast[j].updateMatrixWorld(true);
           }
           for(const name of joints){
             const a=pair[0].bones[name].matrixWorld.elements,b=pair[1].bones[name].matrixWorld.elements;
             for(let k=0;k<16;k++)delta=Math.max(delta,Math.abs(a[k]-b[k]));
           }
           for(const hand of ['Left','Right']){
             pair[0].gripWorld(hand,local);pair[1].gripWorld(hand,other);
             delta=Math.max(delta,local.distanceTo(other));
           }
           report.frames++;
         }
         const calls=counters.map(c=>c.path+c.whole);
         report.scenes.push({action,calls,delta});
         report.delta=Math.max(report.delta,delta);
       }
     }finally{T.Object3D.prototype.updateMatrixWorld=original;T.Object3D.prototype.updateWorldMatrix=one}
     report.calls=[0,1].map(j=>report.scenes.reduce((n,s)=>n+s.calls[j],0));
     return report;
   });
   fs.writeFileSync(path.join(dir,'poses.json'),JSON.stringify({source,...result,errors},null,2)+'\n');
   console.log('Frames',result.frames,'bones',result.joints,'matrix visits',result.calls,'delta',result.delta);
   if(result.delta>1e-6)console.log(result.scenes.filter(v=>v.delta>1e-6));
   assert.ok(result.frames===390&&result.joints>=20&&Number.isFinite(result.delta)&&result.delta<=1e-6);
   assert.ok(result.calls[1]<result.calls[0]);
   assert.deepEqual(errors,[]);
  }finally{await p.context().close()}
 }finally{await require('./end-play.cjs')(browser)}
})().catch(e=>{console.error(e);process.exitCode=1});
