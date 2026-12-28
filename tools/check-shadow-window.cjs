// Chrome WebGL, isolated synthetic save. Compare the packed depth map,
// texel for texel, to an ordinary full render of the same pose.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const server=require('../server/app.cjs').createAppServer({allowReview:true});
const errors=[];
async function run(){
 if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{
   const tab=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
   tab.setDefaultTimeout(90000);
   await tab.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
   tab.on('pageerror',e=>errors.push(e.message));
   tab.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
   await tab.addInitScript(()=>localStorage.setItem('mumuplanet.journey.v2',JSON.stringify({
     version:1,coast:{kit:true,landed:true},expedition:null,inside:false,door:null,waypoint:null
   })));
   await tab.goto(base+'/?audit');
   await tab.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.film);
   const beds=await tab.evaluate(async()=>{
     const T=await import('three'),{visibleBeds}=await import('./src/v2/visibleBeds.js');
     const group=new T.Group(),camera=new T.PerspectiveCamera(58,16/9,.1,250);
     const total=633,mesh=new T.InstancedMesh(new T.SphereGeometry(.47,6,4),new T.MeshBasicMaterial(),total);
     const original=[],pose=new T.Matrix4(),hue=new T.Color(),frustum=new T.Frustum(),ids=new Set();
     mesh.userData.bed=true;group.add(mesh);
     for(let i=0;i<total;i++){
       const a=2.4*i,r=Math.sqrt(i)*2;
       const at=new T.Vector3(Math.sin(a)*r,.4*Math.sin(i),Math.cos(a)*r);
       mesh.setMatrixAt(i,pose.makeTranslation(at.x,at.y,at.z));
       mesh.setColorAt(i,hue.setRGB(i/total,.7,.2));
       original.push(new T.Sphere(at,.47));
     }
     const trim=visibleBeds(group);let lost=0,mixed=0,min=total;
     for(let i=0;i<160;i++){
       if(i%40===0){
         camera.aspect=[16/9,390/844,844/390,1][i/40];
         camera.updateProjectionMatrix();
       }
       camera.position.set(Math.sin(i*.081)*8,3.1,Math.cos(i*.091)*6);
       camera.rotation.set(-.165,.029*i+.59*Math.floor(i/31),.013*Math.cos(i*.1));
       trim(camera);camera.updateMatrixWorld(true);
       frustum.setFromProjectionMatrix(pose.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
       ids.clear();min=Math.min(min,mesh.count);
       for(let k=0;k<mesh.count;k++){
         mesh.getColorAt(k,hue);mesh.getMatrixAt(k,pose);
         const id=Math.round(hue.r*total);ids.add(id);
         if(Math.abs(pose.elements[12]-original[id].center.x)>.00001)mixed++;
       }
       for(let j=0;j<total;j++)if(frustum.intersectsSphere(original[j])&&!ids.has(j))lost++;
     }
     mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();
     return {min,total,lost,mixed};
   });
   console.log('160 garden views',beds);
   assert(beds.min<beds.total/3);assert.equal(beds.lost,0);assert.equal(beds.mixed,0);
   for(const [x,z,mode] of [[0,51,'auto'],[0,3,'speed'],[25,21,'auto']]){
     const result=await tab.evaluate(async([x,z,mode])=>{
       const T=await import('three'),{ground}=await import('./src/v2/ground.js');
       const {p,renderer:r,scene,camera,pace}=preview;
       const sun=scene.children.find(o=>o.isDirectionalLight),shadow=sun.shadow;
       Object.assign(p,{x,z,y:ground(x,z),vx:0,vy:0,vz:0,swim:false,grounded:true});
       preview.look(0);pace.select(mode);
       let whole=false,found=false;
       for(let i=0;i<180;i++){
         await new Promise(requestAnimationFrame);
         if(!r.shadowMap.autoUpdate)continue;
         if(!shadow.map.scissorTest)whole=true;
         else if(whole){found=true;break}
       }
       if(!found)throw Error('No partial shadow update after arriving at '+z);
       const target=shadow.map,{width:w,height:h,scissor}=target;
       const scratch=new Uint8Array(4*w*h);
       const render=partial=>{
         target.scissorTest=partial;
         r.render(scene,camera);
         r.readRenderTargetPixels(target,0,0,w,h,scratch);
         return new Uint32Array(scratch.buffer).slice();
       };
       const blank=render(false);
       const probe=new T.Mesh(new T.BoxGeometry(3,2.5,3),new T.MeshLambertMaterial());
       probe.castShadow=true;probe.position.set(x,p.y+3,z);scene.add(probe);probe.updateMatrixWorld(true);
       const test=render(true),reference=render(false);
       scene.remove(probe);probe.geometry.dispose();probe.material.dispose();
       const restored=render(true);
       let changed=0,bad=0,outer=0,stale=0;
       for(let i=0;i<w*h;i++){
         if(blank[i]!==test[i])changed++;
         if(test[i]!==reference[i])bad++;
         if(restored[i]!==blank[i])stale++;
         const u=i%w,v=Math.floor(i/w);
         if((u<scissor.x||u>=scissor.x+scissor.z||v<scissor.y||v>=scissor.y+scissor.w)&&blank[i]!==0xffffffff)outer++;
       }
       return {changed,bad,outer,stale,size:w*h,window:scissor.z*scissor.w};
     },[x,z,mode]);
     console.log(x,z,mode,result);
     assert(result.outer>500&&result.changed>500&&result.window<result.size/4);
     assert.equal(result.bad,0,'partial map must match the complete map');
     assert.equal(result.stale,0,'no imprint when the object moves on');
   }
   assert.deepEqual(errors,[]);
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{if(server.listening)server.close()});
