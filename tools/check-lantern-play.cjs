// node tools/play-isolated.cjs tools/check-lantern-play.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {session,sunny}=require('./journey-fixture.cjs');
const output=path.resolve('tmp','lanterns-'+Date.now());
fs.mkdirSync(output,{recursive:true});console.log(output);
(async()=>{
 const {ground}=await import('../src/v2/ground.js');
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const errors=[],old=process.argv.includes('--before');
 try{
  const p=await session(b,{seed:{...sunny,fogHarbor:{oven:true,well:true,lit:true,home:true}},errors});
  const snap=name=>p.screenshot({path:path.join(output,name+'.jpg'),quality:94});
  const move=async(x,z,yaw=0)=>{
    await p.evaluate(({x,y,z,yaw})=>{Object.assign(preview.p,{x,y,z,vx:0,vz:0,vy:0,grounded:true});preview.look(yaw)},{x,y:ground(x,z),z,yaw});
    await p.waitForTimeout(450);
  };
  await move(-25.3,51);
  await p.waitForFunction(id=>preview.scene.getObjectByName(id),old?'OldPostRoad':'ReedLantern',{timeout:19000});
  if(!old)await p.waitForFunction(()=>preview.scene.getObjectByName('ReedLantern').count>0);
  const counts=()=>p.evaluate(()=>['ReedLantern','HomecomingLights'].map(id=>
    ['', 'Far'].map(s=>preview.scene.getObjectByName(id+s).count)));
  await p.waitForTimeout(690);
  if(!old){
    const [[close,far],[water,boats]]=await counts();
    assert.equal(close+far,9);assert.ok(close>0);
    assert.equal(water+boats,10);assert.ok(boats>0);
  }
  await snap('road');
  // Inspection views use a separate camera in the actual game renderer.
  async function detail(name,x,z,dx,dz,dy,target){
    const data=await p.evaluate(({x,z,dx,dz,dy,target,y})=>{
      const {camera,scene,renderer}=preview;
      const c=camera.clone();c.fov=45;c.updateProjectionMatrix();c.position.set(x+dx,y+dy,z+dz);c.lookAt(x,y+target,z);
      renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1];
    },{x,z,dx,dz,dy,target,y:name==='boat'?0:ground(x,z)});
    fs.writeFileSync(path.join(output,name+'.jpg'),Buffer.from(data,'base64'));
  }
  await detail('near',-26.78,49.85,.82,1.52,1.11,.55);
  await detail('arch',-25,44,0,10,2,1.9);
  await move(-17.1,59.2,-1.1);
  await snap('slope');await detail('hill',-18.49,56.71,-1.41,.78,.91,.51);
  await move(-25.4,50.9);
  for(const [w,h] of [[1024,768],[768,1024],[390,844],[844,390]]){
    await p.setViewportSize({width:w,height:h});await p.waitForTimeout(300);await snap('walk-'+w);
  }
  await p.setViewportSize({width:1280,height:720});
  await move(-10.1,3.8,Math.PI);
  await p.locator('#use').click();await p.locator('#answers button').filter({hasText:'그날 밤의 뒷이야기'}).click();
  await p.locator('#answers button').filter({hasText:'불빛 보기'}).click();await p.waitForTimeout(390);await snap('return');
  await detail('boat',-11,7,-.95,-1.7,.95,.43);
  await p.keyboard.press('Escape');
  if(!old){
    const [[close,far],[water,boats]]=await counts();
    assert.ok(close+far===0||close+far===9);assert.equal(close,0);
    assert.equal(water+boats,10);assert.ok(water>0&&boats>0);
    assert.ok(await p.evaluate(()=>preview.scene.getObjectByName('FerryWakes').count>0));
  }
  assert.deepEqual(errors,[]);console.log('PASS live walk, slope, lake, five layouts');
 }finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
