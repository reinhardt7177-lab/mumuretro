// Inspection-only crops. The live world stays paused. The real Three.js
// materials and named morphs are sampled on the independent photo model.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const specs=[
 ['open',0,0],['half',0,2.835],['closed',0,2.89],
 ['braced',0,0,'guard'],['hurt',.48,0,'hurt'],['sail',-.4,0,'sail'],
 ['left',-Math.PI/2,0],['right',Math.PI/2,0],['rear',Math.PI,0],
 ['left45',-Math.PI/4,0],['right45',Math.PI/4,0],
 ['under',.18,0,'still',-.29],['above',-.24,0,'still',.41]
];
async function closeups(p,out){
 await p.setViewportSize({width:900,height:820});
 await p.locator('[data-shot="face"]').click();
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const sample=[];
 for(const [name,angle,t,mood='still',pitch=0]of specs){
   const capture=await p.evaluate(({angle,t,mood,pitch})=>{
     const {actor,lens}=preview.portrait,scene=actor.parent,renderer=preview.renderer;
     const face=actor.userData.face;
     const pose={vx:0,vz:0,face:angle,gliding:mood==='sail'},action={hp:1};
     if(mood==='guard')action.arm={aim:1};
     if(mood==='hurt')action.hurt=.25;
     const y=actor.rotation.y;
     actor.rotation.y=angle;
     face.step(pose,action,1,t,false);
     const weights={};
     actor.traverse(o=>{
       if(!o.morphTargetDictionary)return;
       for(const [key,id] of Object.entries(o.morphTargetDictionary))weights[key]=o.morphTargetInfluences[id];
     });
     const camera=lens.clone();
     camera.clearViewOffset();camera.aspect=innerWidth/innerHeight;
     const pivot=camera.position.clone().set(.014*Math.sin(angle),1.394,.008*Math.cos(angle));
     camera.position.copy(pivot);
     camera.position.y+=1.146*Math.sin(pitch);
     camera.position.z+=1.146*Math.cos(pitch);
     camera.lookAt(pivot);camera.updateProjectionMatrix();
     renderer.render(scene,camera);
     const data=renderer.domElement.toDataURL('image/jpeg',.972);
     actor.rotation.y=y;
     face.step({portrait:true,face:y,lookYaw:y},{hp:1},1,0,false);
     return {data,weights};
   },{angle,t,mood,pitch});
   const picture=Buffer.from(capture.data.split(',')[1],'base64');
   fs.writeFileSync(path.join(out,'head-'+name+'.jpg'),picture);
   sample.push({name,...capture.weights});
   assert.ok(picture.length>6000);
 }
 fs.writeFileSync(path.join(out,'expression.json'),JSON.stringify(sample,null,2));
 const byName=Object.fromEntries(sample.map(s=>[s.name,s]));
 assert.equal(byName.open.Blink,0);assert.equal(byName.closed.Blink,1);
 assert.ok(Math.abs(byName.half.Blink-.5)<.002);
 assert.ok(byName.braced.Engage>.99&&byName.braced.Smile<.01);
 assert.equal(byName.hurt.Blink,1);
 assert.ok(byName.sail.Smile>.9&&byName.sail.Drift>.56);
 console.log('PASS · '+sample.length+' face crops on the loaded GLB');
}
// View the actual rig and held item from the side and underside. Centre on
// the measured glove rather than an unposed bounding volume.
async function details(p,out,calm){
 await p.setViewportSize({width:920,height:720});
 await p.locator('[data-shot="body"]').click();
 const measures={};
 const plans={
   travel:[['belt','chest',.18,.1,1.18],['journal','chest',-.81,.28,1.12],
     ['spyglass','chest',.90,.28,1.14],['chart','pack',2.96,.19,1.26],['scroll','pack',1.89,.21,1.08],
     ['boots','feet',-.47,.08,1.3],['sleeve','right',-1.12,.33,.8]],
   sword:[['grip','right',-.93,.24,.71],['edge','right',.59,-.36,.73],['coat','chest',-.42,.09,1.42]],
   gun:[['trigger','right',-1.35,.14,.84],['rest','bridge',1.17,-.24,.85],
     ['barrel','bridge',-.8,.5,1.34],['aim','chest',-.7,.05,1.78]],
   spell:[['hold','right',-.72,.46,.94],['reach','left',.86,-.35,.81],['both','chest',-.47,.13,1.77]]
 };
 for(const [pose,views] of Object.entries(plans)){
   if(pose!=='travel')await p.locator('#posePilot').click();
   await p.waitForSelector('#posePilot[data-pose="'+pose+'"]');
   await calm();
   for(const [name,target,angle,pitch,distance]of views){
     const sample=await p.evaluate(({target,angle,pitch,distance})=>{
       const {actor,lens}=preview.portrait,scene=actor.parent,renderer=preview.renderer;
       const xyz=(x=0,y=0,z=0)=>actor.position.clone().set(x,y,z);
       const round=point=>point.toArray().map(x=>Math.round(x*10000)/10);
       actor.updateMatrixWorld(true);
       const {right}=actor.userData.sockets;
       const pilot=actor.userData.navigator;
       const weapon=actor.getObjectByName('해오름 별총');
       const center={
         chest:pilot.bones.Spine02.getWorldPosition(xyz()),
         feet:actor.localToWorld(xyz(0,.245,0)),
         pack:actor.localToWorld(xyz(0,.88,-.146))
       };
       center.chest.y+=.014;
       const gloves={};
       for(const side of ['Right','Left']){
         const hand=actor.getObjectByName('Navigator glove '+side);
         if(!hand)throw Error('Missing animated '+side+' glove');
         const key=side.toLowerCase();
         const pos=hand.geometry.attributes.position;
         const tip=idx=>hand.localToWorld(xyz().fromBufferAttribute(pos,idx));
         const base=17*12+27;
         const tips=[0,1,2,3,4].map(k=>tip(base+k*(13*12+13)+(k===4?8:12)*12));
         center[key]=hand.localToWorld(xyz(0,-.021,.081));
         const located=o=>tips.map(x=>round(o.worldToLocal(x.clone())));
         gloves[key]={
           wrist:round(actor.worldToLocal(hand.getWorldPosition(xyz()))),
           palm:round(actor.worldToLocal(center[key].clone())),
           hand:located(hand),grip:located(right),gun:weapon?.visible?located(weapon):null
         };
       }
       center.bridge=center.left.clone().lerp(center.right,.5);
       const camera=lens.clone();
       camera.clearViewOffset();camera.aspect=innerWidth/innerHeight;
       const pivot=center[target],ray=xyz(
         Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)
       ).applyQuaternion(actor.quaternion);
       camera.position.copy(pivot).addScaledVector(ray,distance);
       camera.lookAt(pivot);camera.updateProjectionMatrix();
       renderer.render(scene,camera);
       const data=renderer.domElement.toDataURL('image/jpeg',.975);
       return {data,gloves};
     },{target,angle,pitch,distance});
     const image=Buffer.from(sample.data.split(',')[1],'base64');
     fs.writeFileSync(path.join(out,pose+'-'+name+'.jpg'),image);
     assert.ok(image.length>6000);
     measures[pose]??=sample.gloves;
   }
 }
 await p.locator('#posePilot').click();
 await p.waitForSelector('#posePilot[data-pose="travel"]');
 fs.writeFileSync(path.join(out,'hands.json'),JSON.stringify(measures,null,2));
 console.log('PASS · '+Object.values(plans).flat().length+' wardrobe and weapon views');
}
module.exports={closeups,details};
