// Isolated local Chrome, game camera plus a second fixed inspection view.
const {session,sunny,story}=require('./journey-fixture.cjs');
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const args=process.argv.slice(2),before=args.includes('before'),only=args.filter(x=>x!=='before');
const out=path.resolve('tmp','craft-'+Date.now());fs.mkdirSync(out,{recursive:true});console.log(out);
const errors=[],shots=[];
(async()=>{
 const {ground}=await import('../src/v2/ground.js'),{land}=await import('../src/v2/field.js');
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
 for(const [zone,seed] of Object.entries({
   coast:{...sunny,rest:'harbour',berth:'dock'},ice:{...story,glacier:true},field:{...sunny,field:{here:true,bag:{fruit:2,herb:2,salt:2,mushroom:2}}},
   ship:{landed:false,deck:{crank:3,book:true,read:true,lit:[false,false,true,false,true],angle:70,rings:[3,5,8]}},
   rooms:{signal:true,landed:true}
 })){
   if(only.length&&!only.includes(zone))continue;
   const p=await session(b,{seed,errors}),wait=ms=>p.waitForTimeout(ms);
   try{
     async function shot(name,view){
       const id=zone+'-'+name,info=await p.evaluate(view=>{
         const {scene,camera,renderer,temple}=preview,root=temple?.scene??scene;
         const items={};
         root.traverseVisible(o=>{if(o.name.startsWith('Craft/'))items[o.name]=(items[o.name]||0)+(o.count||1)});
         let data=null;
         if(view){
           const [x,y,z,a,b,c]=view,cam=camera.clone();cam.fov=44;cam.updateProjectionMatrix();
           cam.position.set(x+a,y+b,z+c);cam.lookAt(x,y,z);renderer.render(root,cam);
           data=renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1];
         }
         return {items,data,gl:renderer.getContext().getError(),draws:renderer.info.render.calls};
       },view);
       const dst=path.join(out,id+'.jpg');
       if(view)fs.writeFileSync(dst,Buffer.from(info.data,'base64'));else await p.screenshot({path:dst,quality:92});
       delete info.data;shots.push({id,view:view||null,...info});assert.equal(info.gl,0);
     }
     async function walk(id,x,z,yaw=0,view,y){
       await p.evaluate(({x,z,y,yaw})=>{
         Object.assign(preview.p,{x,z,y,grounded:true,swim:false,vx:0,vy:0,vz:0});preview.look(yaw)
       },{x,z,y:y??(zone==='field'?land(x,z):zone==='ice'?1.5:ground(x,z)),yaw});
       await wait(610);await shot(id);
       if(view)await shot(id+'-detail',view);
     }
     if(zone==='coast'){
       await wait(1700);
       await walk('freight',-2,92,-.35,[-3.4,2.71,89.1,1.58,1,2.74],1.76);
       await walk('pier',2.79,98,.3,[4.8,3.05,102.56,-1.08,.32,-1.67],1.76);
       await shot('barrel',[3.67,2.35,101.13,-1.68,1.16,-1.7]);
       await shot('flowers',[-3.8,2.29,98.2,1.12,.57,1.85]);
       await shot('boat',[-7.43,2.5,2.12+96.45,1.09,.54,-1.84]);
       await shot('portholes',[-7.43-1.85,1.31,96.44,-2.84,.42,.43]);
       await walk('ridge',-1.61,52,-.4,[-3.72,ground(-3.72,49)+1,49,1.44,.94,1.95]);
       await walk('bridge',25.4,31,.2,[27.15,ground(25,29.375)+.51,29.375,-1.6,.59,1]);
       await walk('stump',25.14,39.71,2.71,[26.2,ground(26.2,41.5)+.29,41.5,1.44,1.23,1.26]);
       await walk('mill',17,4,.51,[17.621,8.44,6.43,-.98,.25,2.03]);
       await shot('postsign',[35.47,8.18,9.94,.52,.21,2.64]);
       await walk('homes',-7,-8,-.18,[-6.96,3.33,-10.045,.72,.24,2.59]);
       await shot('lift',[5.22,3.94,-4.96,-.57,.2,2.56]);
       await shot('garden',[-9.66,2.28,-10.37,-1.4,.61,2.23]);
       await walk('market',-5,3.3,-.6,[-15.72,1.89,4.16,.45,.51,2.68]);
       await walk('quay',-13,3.31,-2.4,[-10.5,1.96,4.58,.84,.68,1.72]);
       await shot('ring',[1.19,.93,5.154,.5,.28,1.73]);
       await walk('wind',-13.4,4.1,-.75,[-16,5.46,2,-.45,1.93,2.12]);
       await shot('village-cargo',[-15.56,2.59,2,1.59,.93,3.2]);
       await walk('pond',-3,24,0,[-4,.16,22,2.35,3.24,5.8]);
       await walk('glade',-14,60,0,[-14,ground(-14,56)+.38,56,.83,.43,1.65]);
       await walk('mist',-25,51);
       if(!before){
         for(const [w,h] of [[1024,768],[768,1024],[390,844],[844,390],[640,360]]){
           await p.setViewportSize({width:w,height:h});await walk('cargo-'+w,-2.13,92,-.36,null,1.76);
         }
       }
     }else if(zone==='ice'){
       await p.waitForFunction(()=>preview.ice);await wait(1100);
       await walk('frost',4,14,.25,[5.81,1.96,8.8,-1.56,.5,1.13]);
       await walk('harbour',3,8,-.07,[5.81,4.99,15.5,-1.75,.26,-2.03]);
       await walk('mail',3,-16);
     }else if(zone==='field'){
       await p.waitForFunction(()=>!preview.flight);assert.equal(await p.evaluate(()=>preview.wild),true,errors.join('\n'));await wait(1000);
       await walk('gate',1,58,Math.PI);
       await shot('route',[4.6,land(4.6,54.4)+2.73,54.4,.49,.035,3.42]);
       const sites=await p.evaluate(()=>preview.field.sites.map(s=>({x:s.x,z:s.z,turn:s.turn,trap:s.trap,choices:s.cands?.length})));
       const q=sites.find(s=>s.trap),a=Math.atan2(3-q.x,12-q.z);
       const x=q.x+4.6*Math.sin(a),z=q.z+4.6*Math.cos(a);
       await walk('notice',x+Math.sin(a)*4,z+Math.cos(a)*4,-a,[x,land(x,z)+.91,z,Math.sin(a)*2.65,.32,Math.cos(a)*2.65]);
       const u=q.trap.x,v=q.trap.z;
       await walk('trap',u+3.45,v+4.5,-.5,[u,land(u,v)+.69,v,2.25,1.29,2.83]);
       if(!before){
         const dish=await p.evaluate(()=>{
           const site=preview.field.sites.find(s=>s.trap);
           return site.dishes.find(d=>d.key===site.beast.eats);
         });
         await walk('dish',dish.x,dish.z,0);
         await p.keyboard.press('e');
         await p.waitForFunction(()=>preview.field.sites.find(s=>s.trap).trap.bait,null,{timeout:6000});
         await p.waitForFunction(()=>{
           const trap=preview.field.sites.find(s=>s.trap).trap;
           const food=preview.scene.getObjectsByProperty('name','덫에 놓은 미끼').find(o=>o.visible);
           return food?.userData.food===trap.bait&&food.children[0]?.visible;
         },null,{timeout:8000});
         const front=[u,land(u,v)+.57,v,-Math.sin(q.turn)*2.46+Math.cos(q.turn)*.91,.62,-Math.cos(q.turn)*2.46-Math.sin(q.turn)*.91];
         await shot('bait',front);
         await p.evaluate(()=>{preview.field.step(preview.p,31)});
         await wait(800);await shot('closed',front);
         assert.ok(await p.evaluate(()=>preview.field.sites.find(s=>s.trap).trap.caught));
       }
       await walk('trail',-19,55,0,[-20,land(-20,52)+.31,52,1.32,1.41,1.61]);
       await walk('kitchen',10,21);
     }else if(zone==='ship'){
       await p.waitForFunction(()=>preview.temple?.ship);
       if(await p.locator('#signalStart button').isVisible())await p.locator('#signalStart button').click();
       await wait(1300);await shot('deck');
       await shot('dials',[0,1.08,-5.8,.35,1.53,4.54]);await shot('lever',[3.35,1.26,-5.5,-1,.7,2.48]);
     }else{
       for(const id of ['water','balance','shadow','sift','fire','strata']){
         await p.evaluate(async id=>{await preview.visit(id)},id);
         await p.waitForFunction(id=>preview.temple?.inside===id&&!preview.flight,id,{timeout:90000});
         await wait(1000);await shot(id);
         if(!before){
           await p.keyboard.down('w');
           try{await wait(1000)}finally{await p.keyboard.up('w')}
           await wait(300);
         }
         if(!before){
           const pos=await p.evaluate(id=>{
             const obj=preview.temple.scene.getObjectByName('Craft/Mark'+id[0].toUpperCase()+id.slice(1));
             if(!obj)return null;
             return obj.getWorldPosition(preview.camera.position.clone()).toArray();
           },id);
           assert.ok(pos,id+' chapter plaque');
           await shot(id+'-plate',[...pos,1.16,1.76,1.02]);
         }
         await p.evaluate(()=>preview.temple.leave());await p.waitForFunction(()=>!preview.temple&&!preview.flight&&!preview.film);
       }
     }
     console.log(zone,shots.length);assert.deepEqual(errors,[]);
   }finally{await p.context().close()}
 }
 if(!before&&!only.length){
   const seen=new Set(shots.flatMap(s=>Object.keys(s.items)));
   for(const key of ['coast','wild','voyage','hall']){
     const glb=fs.readFileSync(path.resolve('assets/models/planet-craft',key+'.glb'));
     const {nodes}=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
     for(const {name} of nodes)assert(seen.has('Craft/'+name),name+' missing in every scene');
   }
 }
 }finally{
   fs.writeFileSync(path.join(out,'shots.json'),JSON.stringify({shots,errors},null,2));
   await require('./end-play.cjs')(b);
 }
})().catch(e=>{console.error(e,errors);process.exitCode=1})
