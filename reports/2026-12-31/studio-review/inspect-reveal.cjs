// Visual evidence for the design review. The second test context sees a
// timing proposal. With --framing only the two new views are tested. No game files change.
const {chromium}=require('playwright');
const {session,spring}=require('../../../tools/journey-fixture.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// Injected in a disposable browser only when explicitly comparing the art draft.
// Keep the puzzle placement and test this against the original shoreline.
const platePrep=`
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const traceModel=(await new GLTFLoader().loadAsync('/study/traveller.glb')).scene;
function studyPlate(g){
  const m=traceModel.clone(),face=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const gold=face.clone();
  gold.emissive.setHex(0xffb54a);gold.emissiveIntensity=0;
  m.traverse(o=>{
    if(!o.isMesh)return;
    if(!o.geometry.getAttribute('color'))throw Error('Missing pigment');
    o.receiveShadow=true;
    o.material=o.name.endsWith('_Post_rider')?gold:face;
  });
  g.add(m);
  let v=0;
  return {m,glow(on,hold,dt){v+=((on?1:hold)-v)*(1-Math.exp(-dt*6));gold.emissiveIntensity=v*.63}};
}
`;
const dress=src=>{
 const old=src.split('\n').find(line=>line.includes("put('box',0x8c8468,x,m.y-.42,z"));
 assert.ok(old&&src.includes('const p=plate(g,1.6,2.08);'));
 return platePrep+src.replace(old,'').replace('const p=plate(g,1.6,2.08);','const p=studyPlate(g);');
};
async function applyStudy(p){
 const glb=path.resolve(__dirname,'../../../art/shrine-vistas/studies/traveller.glb');
 await p.route('**/study/traveller.glb',route=>route.fulfill({path:glb,contentType:'model/gltf-binary'}));
 const flowers=fs.readFileSync(path.resolve(__dirname,'../../../src/v2/wildflowers.js'),'utf8');
 const find='rows[k].push([obj.matrix.clone(),color.clone()]);';
 assert.equal(flowers.split(find).length,2);
 // Filter after all random draws. Every other stem keeps the same position.
 const border=`import {marks as reliefs,shade as direction} from './stir.js';
 `+flowers.replace(find,`
    if(reliefs.some(m=>{
       if(m.wing)return false;
       const dx=x-(m.x+.85*direction.x),dz=z-(m.z+.85*direction.z);
       const across=-direction.z*dx+direction.x*dz,along=-direction.x*dx-direction.z*dz;
       return Math.abs(across)<1.10&&Math.abs(along)<1.34;
    }))return;
    `+find);
 await p.route('**/src/v2/wildflowers.js',route=>route.fulfill({body:border,contentType:'text/javascript;charset=utf-8'}));
}
const out=fs.mkdtempSync(path.resolve('tmp','moon-rise-'));
console.log(out);
(async()=>{
 const {gates}=await import('../../../src/core/Journey.js');
 const {atGate,smooth,ground}=await import('../../../src/v2/ground.js');
 const {marks,shade}=await import('../../../src/v2/stir.js');
 const anchor={...atGate(gates.find(g=>g.id==='shadow')),yaw:0};
 const cleared=['balance','shadow'],purified=['balance'],stirred=['balance'];
 const errors=[],visits=[],record={errors,anchor,cleared,purified,stirred};
 const source=fs.readFileSync(path.resolve(__dirname,'../../../src/v2/stirred.js'),'utf8');
 const scene=fs.readFileSync(path.resolve(__dirname,'../../../src/v2/scenes.js'),'utf8');
 const a='up=showing===id?smooth(1,3.4,film.t):';
 const b="up=showing===id?(id==='shadow'?smooth(.25,2.1,film.t):smooth(1,3.4,film.t)):";
 assert.ok(scene.includes("site==='shadow'&&t>3.4"));
 assert.equal(source.split(a).length,2);
 assert.ok(source.includes('m.y+.012')&&source.includes('g.position.y=(up-1)'));
 const levels=marks.slice(0,2).map(m=>m.y+.012-ground(m.x+.85*shade.x,m.z+.85*shade.z));
 for(const level of levels)assert.ok(Math.abs(level-.472)<.00001);
 const rise=(t,x,y)=>(smooth(x,y,t)-1)*3.4+levels[0];
 record.dialCut=3.4;
 record.centreClearance=levels[0];
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
  const art=process.argv.includes('--art'),frame=art||process.argv.includes('--framing');
  record.art=art;
  const cases=frame?[['close-desktop',.25,2.1],['close-phone',.25,2.1]]:[['current',1,3.4],['proposed',.25,2.1]];
  for(const [id,x,y] of cases){
   let edits=0,cross=0;
   while(rise(cross,x,y)<0)cross+=.0001;
   const pass=record[id]={range:[x,y],centreAbove:+cross.toFixed(4),remaining:+(3.4-cross).toFixed(4),photos:[]};
   const p=await session(browser,{seed:{...spring,anchor,stirred,purified},cleared,errors,visits,
     prepare:async p=>{
      if(frame){
       if(art)await applyStudy(p);
       if(id==='close-phone')await p.setViewportSize({width:390,height:844});
       const old="if(site==='shadow'&&t>3.4)";
       assert.equal(scene.split(old).length,2);
       // Aim along the line connecting the person in the stone and the
       // traveller. Leave room at the bottom of the frame for the subtitle.
       const close=`if(site==='shadow'&&t<=3.4){
          const v=smooth(0,3.4,t),k=1-.13*v;
          shot(4.07,13.92,56.78,(narrow?-3.36:-1.62)*k,3.02*k,(narrow?2.93:3.8)*k,1.22);
        }else `+old;
       await p.route('**/src/v2/scenes.js',r=>{
         edits++;
         return r.fulfill({body:scene.replace(old,()=>close),contentType:'text/javascript;charset=utf-8'});
       });
      }
      if(id!=='current')await p.route('**/src/v2/stirred.js',r=>{
       edits++;
       return r.fulfill({body:(art?dress(source):source).replace(a,b),contentType:'text/javascript;charset=utf-8'});
      });
     }});
   try{
    const state=()=>p.evaluate(()=>({time:preview.film?.t,site:preview.film?.site,caption:document.getElementById('line').innerText,
      camera:preview.camera.position.toArray(),width:preview.renderer.domElement.width,aim:preview.itinerary.main.key}));
    for(const target of (frame?[2.12,2.94]:[2.12,3.15])){
      await p.waitForFunction(t=>preview.film?.site==='shadow'&&preview.film.t>=t,target,{timeout:16000});
      const before=await state();
      const file=id+'-'+Math.round(target*100)+'.jpg';
      await p.screenshot({path:path.join(out,file),quality:95});
      const after=await state();
      pass.photos.push({file,target,before,after,level:+rise(before.time,x,y).toFixed(4)});
      console.log(id,file,before.time,after.time,before.aim);
      assert.ok(before.time>=target&&before.time<3.4&&before.aim==='sift'&&before.site==='shadow');
    }
    if(art){
      pass.geometry=await p.evaluate(()=>{
       const objects=[];
       preview.scene.traverse(o=>{if(o.isMesh&&o.name.startsWith('Meridian_'))objects.push(o.name)});
       return objects.sort();
      });
      assert.equal(pass.geometry.length,10);
    }
    assert.equal(edits,frame?2:Number(id!=='current'));
    assert.equal(pass.photos[0].level>0,id!=='current');
    assert.ok(pass.photos[1].level>0);
    await p.waitForFunction(()=>preview.film?.t>4.5);
    assert.match((await state()).caption,/호수/);
    await p.waitForFunction(()=>!preview.film);
    assert.equal((await state()).aim,'sift');
    assert.deepEqual(errors,[]);
   }finally{await p.context().close()}
  }
  if(!frame)assert.ok(record.current.remaining<.6&&record.proposed.remaining>1.7);
  record.pass=true;console.log('PASS two cutscenes, same return, subtitles and objective');
 }finally{
  record.counterMocked=visits.length>0;
  fs.writeFileSync(path.join(out,'reveal.json'),JSON.stringify(record,null,2)+'\n');
  await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
