// Local game camera. Visit uses only the test save created by journey-fixture.
const {session}=require('./journey-fixture.cjs');
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const flags=process.argv.slice(2),out=path.resolve('tmp','moon-'+Date.now());
fs.mkdirSync(out,{recursive:true});console.log(out);
const shots=[],errors=[],notes={};
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
  const prepare=async p=>{
    if(flags.includes('reduce'))await p.emulateMedia({reducedMotion:'reduce'});
    if(flags.includes('fallback')||flags.includes('raw')){
      notes.replaced=[];
      await p.route('**/vista-shadow.*',r=>{
        const ext=new URL(r.request().url()).pathname.split('.').pop();
        if(ext==='bin'||ext==='glb'&&flags.includes('fallback')){
          notes.replaced.push(ext);
          return r.fulfill({status:200,body:'intentionally broken scenery',contentType:'application/octet-stream'});
        }
        return r.continue();
      });
    }
  };
  const p=await session(browser,{seed:{signal:true,landed:true},touch:flags.includes('touch'),errors,prepare});
  p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,270))});
  const pause=ms=>p.waitForTimeout(ms);
  try{
   async function shot(id,detail=null){
    await pause(340);
    const info=await p.evaluate(async detail=>{
     const {camera,renderer,temple}=preview,{scene,actor}=temple;
     const {calls,triangles}=renderer.info.render;
     let data;
     if(detail){
       const [x,y,z,a,b,c,f=44]=detail,cam=camera.clone();
       cam.fov=f;cam.updateProjectionMatrix();
       cam.position.set(x+a,y+b,z+c);cam.lookAt(x,y,z);renderer.render(scene,cam);
       data=renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1];
     }
     const gallery={};
     scene.traverseVisible(o=>{
       if(o.isMesh&&o.name.startsWith(temple.inside+'_')){
         const n=o.isInstancedMesh?o.count:1;
         const tris=Math.min(o.geometry.drawRange.count,o.geometry.index?.count||o.geometry.attributes.position.count)*n/3;
         (gallery[o.name]??={count:0,triangles:0}).count+=n;gallery[o.name].triangles+=tris;
       }
     });
     const boards=Object.entries(temple.room.shadowBoards||{}).flatMap(([key,pair])=>Object.entries(pair).map(([type,b])=>{
       const {face,group}=b.tablet??b,{metrics}=b,{width:w,height:h}=face.geometry.parameters;
       const screen=([x,y])=>face.localToWorld(camera.position.clone().set(x*w,y*h,0)).project(camera).toArray().map(t=>+t.toFixed(3));
       return {key,type,visible:group.visible,font:metrics?.font,fits:metrics?.fits,points:[[-.48,-.45],[.48,-.45],[.48,.45],[-.48,.45]].map(screen)};
     }));
     const layout={};
     for(const key of ['quest','place','goal','journal','hush','hint','stick','leap','chapter','use']){
       const el=document.getElementById(key),b=el.getBoundingClientRect();
       if(!b.width||!b.height||getComputedStyle(el).visibility==='hidden')continue;
       layout[key]=[b.x,b.y,b.width,b.height,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight].map(Math.round);
     }
     const viewport=[innerWidth,innerHeight],canvas=[renderer.domElement.width,renderer.domElement.height];
     const passage=temple.room.mood?.passage?.value.toArray();
     return {data,layout,passage,goal:temple.goal,task:temple.task,viewport,canvas,gallery,boards,pos:actor.position.toArray(),camera:camera.position.toArray(),look:camera.rotation.toArray(),fov:camera.fov,aspect:camera.aspect,gl:renderer.getContext().getError(),calls,triangles};
    },detail);
    const dst=path.join(out,id+'.jpg');
    if(detail)fs.writeFileSync(dst,Buffer.from(info.data,'base64'));else await p.screenshot({path:dst,quality:95});
    delete info.data;shots.push({id,detail,...info});assert.equal(info.gl,0);
    if(id.startsWith('shadow-')){
     if(!flags.includes('fallback')){
       for(const part of ['Lustre','Pearl','Causeway','Aqueduct','Wisteria','Moonwell','Cascade','Cable','Range','Vale','Court']){
         assert.ok(info.gallery['shadow_'+part],id+' missing '+part);
       }
     }
     assert.equal(info.boards.length,8);
     for(const sign of info.boards)assert.ok(sign.fits,id+' '+sign.key+' '+sign.type+' overflows');
    }
    if(id.startsWith('shadow-')||id.includes('-read-')){
     assert.ok(!info.layout.chapter,'old coastal chapter remains above game');
     const [width,height]=info.viewport,hud=info.layout;
     const controls=Object.keys(hud).filter(key=>!['place','goal'].includes(key));
     for(let i=0;i<controls.length;i++){
       const key=controls[i],[x,y,w,h]=hud[key];
       assert.ok(x>=0&&y>=0&&x+w<=width+1&&y+h<=height+1,id+' '+key+' outside screen');
       for(const other of controls.slice(i+1)){
         const [a,b,u,v]=hud[other];
         assert.ok(x+w<=a+1||y+h<=b+1||a+u<=x+1||b+v<=y+1,id+' overlap '+key+' '+other);
       }
     }
     for(const key of ['place','goal','hint'])if(hud[key])assert.ok(hud[key][4]<=1&&hud[key][5]<=1,id+' text clipped '+key);
     if(['shadow-entry','shadow-wide','shadow-mirrors','shadow-silhouette','shadow-sanctum'].includes(id)){
       const room=({'shadow-mirrors':'r2','shadow-silhouette':'r3','shadow-sanctum':'shrine'})[id]??'r1';
       const pair=info.boards.filter(s=>s.key===room);
       assert.equal(pair.length,2);
       assert.ok(pair.every(s=>s.visible&&s.points.flat().every(x=>Math.abs(x)<1)),id+' offscreen tablet');
     }
    }
   }
   async function inspectSight(id,key){
    notes[id]=await p.evaluate(async key=>{
      const {camera,temple}=preview,{scene,room}=temple,T=await import('three');
      const rc=new T.Raycaster(),solid=[],answers={};
      const pair=room.shadowBoards[key];
      const round=v=>v.toArray().map(n=>+n.toFixed(2));
      scene.updateMatrixWorld(true);
      scene.traverseVisible(o=>{
        if(!o.layers.test(camera.layers)||!o.isMesh||o.isInstancedMesh||o.material?.depthWrite===false||o.userData.sky||o.material?.colorWrite===false)return;
        solid.push(o);
      });
      for(const [side,board] of Object.entries(pair)){
        const {face,group}=board.tablet??board;
        const dims=face.geometry.parameters;
        const hits={};
        for(const k of [-.37,0,.37])for(const h of [-.22,0,.22]){
          const point=face.localToWorld(new T.Vector3(k*dims.width,h*dims.height,0));
          const ray=point.clone().sub(camera.position);
          rc.set(camera.position,ray.normalize());rc.far=camera.position.distanceTo(point)-.036;
          const list=[];
          for(const mesh of solid)if(mesh.parent!==group)T.Mesh.prototype.raycast.call(mesh,rc,list);
          for(const {object,point,distance} of list.sort((a,b)=>a.distance-b.distance).slice(0,3)){
            const label=[object.parent.name,object.name,object.material?.name,object.material?.type,object.material?.customProgramCacheKey?.().slice(0,68)].join('/');
            if(!hits[label])hits[label]={at:round(point),range:+distance.toFixed(1),n:1};else hits[label].n++;
          }
        }
        answers[side]=hits;
      }
      return answers;
    },key);
   }
   async function checkFrame(label,expected){
     if(flags.includes('fallback'))return;
     const frame=await p.evaluate(()=>{
       const {camera,temple:{room,scene}}=preview;
       const paper=room.silhouetteCourt.screenFace;
       const rim=scene.getObjectByName('shadow_ProjectionFrame');
       const rings=room.gates[2].gate.pips.map(pip=>pip.getObjectByName('shadow_Witness'));
       const drawn=o=>o?.layers.test(camera.layers);
       const watch=scene.getObjectByName('shadow_NightWatch');
       return {paper:drawn(paper),rim:drawn(rim),watch:watch?.visible&&drawn(watch),rings:rings.map(drawn)};
     });
     (notes.layers??={})[label]=frame;
     assert.deepEqual(frame,{paper:expected,rim:expected,watch:expected,rings:[expected,expected,expected]},label);
   }
   async function place(x,z,yaw=0,pitch){
     await p.evaluate(({x,z,yaw,pitch})=>{
       const t=preview.temple;t.actor.setAt(x,z,-1);t.actor._camPlaced=false;
       t.actor.camYaw=yaw;if(pitch!==undefined)t.look.camPitch=pitch;
     },{x,z,yaw,pitch});
     await pause(250);
   }
   // Recreate either recorded optical bench layout from a genuine empty room
   // save. Only the comparison fixtures use a fixed seed. No puzzle is solved.
   if(flags.includes('same')||flags.includes('reverse')||flags.includes('legacy')){
     const layout=flags.includes('reverse')?712810619:3684462239;
     const ok=await p.evaluate(async({seed,legacy})=>{
       const [{buildRoom},{SHRINES}]=await Promise.all([import('/src/shrine/Room.js'),import('/src/shrine/layouts.js')]);
       const room=buildRoom(SHRINES.find(s=>s.id==='shadow'),seed);
       await room.ready;
       room.applyTier(0);room.restart();room.hasProgress=true;
       const shadow=room.exportState(null);
       if(legacy){
         const record=shadow.devices[2];
         record.version=2;
         delete record.fields.spanIndex;
         record.fields.holeW=room.gates[2].gate._holeAt(record.fields.answers[0]);
       }
       const progress={mode:'planet',inShrine:false,position:[0,60,0],heading:[0,0,-1],cleared:[],
         lab:{version:1,dials:[0,0,0]},forage:{version:1},map:{version:1},notebook:{version:1},kitchen:{version:1},
         shrineRuns:{version:1,active:null,rooms:{shadow}}};
       return {saved:preview.book.write(progress),seed:shadow.seed};
     },{seed:layout,legacy:flags.includes('legacy')});
     assert.deepEqual(ok,{saved:true,seed:layout});
     // Normal comparisons use the validated in-memory copy. Reload only
     // for the old three-round save to exercise deserialization on boot.
     if(flags.includes('legacy')){
       await p.reload({waitUntil:'domcontentloaded'});
       await p.waitForFunction(()=>window.preview&&!preview.flight&&document.getElementById('load').hidden);
     }
     notes.layoutSeed=layout;
   }

   const order=flags.includes('all')?['shadow','sift','strata','water','fire','balance']:
     flags.includes('tablets')?['sift','strata','balance']:
     flags.includes('terraces')?['sift','strata','water']:['shadow'];
   for(const id of order){
    await p.setViewportSize({width:1550,height:620});
    await p.evaluate(async id=>{await preview.visit(id)},id);
    await p.waitForFunction(id=>preview.temple?.inside===id&&!preview.flight,id,{timeout:90000});
    await pause(620);await shot(id+'-wide');
    if(id==='shadow'){
      const paint=await p.evaluate(()=>{
        const {room}=preview.temple,gate=room.gates[0].gate;
        const paper=room.scene.getObjectByName('shadow_Tablet');
        let stone,active;
        room.scene.traverse(o=>{if(o.material?.name==='Shade waiting stone')stone=o.material});
        const pool=gate.pillars.map(p=>p.shadow.material);
        const carriage=gate.lampBall.getObjectByName('shadow_Carriage');
        return {frame:!!paper,track:!!carriage,kept:!!stone&&pool.length===4&&pool.every(m=>m!==stone&&m.isMeshBasicMaterial),
         lamp:gate.lampBall.position.toArray()};
      });
      notes.paint=paint;
      assert.equal(paint.frame,!flags.includes('fallback'));
      assert.equal(paint.track,paint.frame);
      assert.equal(paint.kept,true);
      if(!flags.includes('fallback'))assert.deepEqual(shots.at(-1).passage,[0,0,0]);
      if(flags.includes('fallback'))assert.ok(notes.replaced.includes('glb'));
      if(flags.includes('raw'))assert.ok(notes.replaced.includes('bin'));
    }
    if(flags.includes('profile')){
      // A single material used for both instanced and normal draws would
      // force repeated Three program lookups. Keep the visible values shared.
      const batches=notes[id+'-variants']=await p.evaluate(()=>{
        const modes=new Map();
        preview.temple.scene.traverse(obj=>{
          const mat=obj.material;
          if(!obj.isMesh||!mat?.userData?.separateInstances)return;
          if(!modes.has(mat.name))modes.set(mat.name,[new Set(),new Set()]);
          modes.get(mat.name)[obj.isInstancedMesh?1:0].add(mat);
        });
        return [...modes].map(([name,[a,b]])=>{
          const one=[...a][0],many=[...b][0];
          return {name,singles:a.size,groups:b.size,split:!!one&&!!many&&one!==many,
            linked:one&&many&&one.uniforms===many.uniforms&&one.onBeforeCompile===many.onBeforeCompile&&
              one.onBeforeRender===many.onBeforeRender&&one.customProgramCacheKey()===many.customProgramCacheKey()};
        });
      });
      for(const row of batches)if(row.groups&&row.singles){
        assert.ok(row.groups===1&&row.singles===1&&row.split&&row.linked,id+' '+row.name);
      }
      if(id==='shadow'&&!flags.includes('fallback')){
        assert.ok(['Valley light','Keeper enamel'].every(name=>batches.some(r=>r.name===name&&r.split&&r.linked)));
      }
      notes[id+'-profile']=await p.evaluate(async()=>{
        const {camera,temple,renderer}=preview,{scene}=temple,T=await import('three');
        const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        const rows=[];
        scene.traverseVisible(o=>{
          if(!o.isMesh||!o.layers.isEnabled(0)||(o.frustumCulled&&!f.intersectsObject(o)))return;
          const g=o.geometry,n=o.isInstancedMesh?o.count:1;
          const count=Math.min(g.index?.count??g.attributes.position.count,g.drawRange.count)*n/3;
          if(!count)return;
          const box=new T.Box3().setFromObject(o);
          rows.push([Math.round(count),o.parent?.name+'/'+o.name,o.material?.name??'',o.geometry.name,n,Math.round(box.distanceToPoint(camera.position))]);
        });
        const frames=[];
        let time=await new Promise(requestAnimationFrame);
        for(let i=0;i<64;i++){
          const now=await new Promise(requestAnimationFrame);frames.push(now-time);time=now;
        }
        frames.sort((a,b)=>a-b);
        return {rows:rows.sort((a,b)=>b[0]-a[0]),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,ms:[frames[32],frames[60],frames[63]],pressure:preview.artBudget?.pressure};
      });
    }
    if(flags.includes('probe')){
      notes[id]=await p.evaluate(async()=>{
        const {camera,temple}=preview,{room,scene}=temple,T=await import('three');
        const rc=new T.Raycaster(),round=v=>v.toArray().map(x=>+x.toFixed(2));
        const boards=[],solids=[];
        const describe=o=>[o.parent?.name,o.name||o.type,o.geometry?.type,o.material?.name||o.material?.type];
        scene.updateMatrixWorld(true);
        scene.traverseVisible(o=>{
          if(o.userData.shrineSignboard)boards.push({at:round(o.position),yaw:o.rotation.y,span:o.children[0]?.geometry?.parameters});
          if(o.isMesh&&!o.isInstancedMesh&&o.material?.depthWrite!==false)solids.push(o);
        });
        const sample={};
        for(const y of [.2,.39,.57,.66])for(const x of [.027,.087,.145,.193,.222,.278,.896]){
          rc.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera);
          const hits=[];
          for(const mesh of solids)T.Mesh.prototype.raycast.call(mesh,rc,hits);
          const hit=hits.sort((a,b)=>a.distance-b.distance)[0];
          const hitX=n=>round(rc.ray.at((n-rc.ray.origin.x)/rc.ray.direction.x,new T.Vector3()));
          sample[x+','+y]=hit?[describe(hit.object),round(hit.point),hitX(x>.5?10:-10),hit.faceIndex]:[];
        }
        return {sample,boards,look:temple.look,rects:room.dungeon.rects.map(({x0,x1,z0,z1,id})=>({x0,x1,z0,z1,id}))};
      });
    }
    await p.setViewportSize({width:1280,height:720});await shot(id+'-entry');
    if(['sift','strata','balance'].includes(id)){
      const {task,goal}=shots.at(-1);
      assert.ok(task&&goal,id+' missing initial direction');
      if(flags.includes('guide')){
        for(const [width,height] of [[390,844],[844,390],[640,360]]){
          await p.setViewportSize({width,height});
          await pause(180);
          if(flags.includes('touch'))await p.locator('#quest').tap();
          else await p.locator('#quest').click();
          await p.waitForFunction(goal=>document.getElementById('hint').textContent===goal,goal,{timeout:4500});
          await shot(id+'-read-'+width);
        }
        await p.setViewportSize({width:1280,height:720});
      }
    }
    if(id!=='shadow'&&['sift','strata','water'].includes(id)){
      const m=shots.at(-1).gallery;
      for(const key of ['Court','Cable','Beacon','Lustre'])assert.ok(m[id+'_'+key],id+' '+key);
      if(id==='sift')assert.ok(m.sift_GrainMill&&m.sift_WindWheel);
      if(id==='strata')assert.ok(m.strata_FossilGate);
      if(flags.includes('turn')){
        for(const [key,angle] of [['left',1.2],['right',-1.2],['back',Math.PI]]){
          await place(0,11,angle);await shot(id+'-'+key);
        }
      }
    }
    if(id==='shadow'&&flags.includes('detail')){
      await place(0,-14);
      for(const [name,frame] of [
        ['spillway',[-4.39,-.05,-11.98,2.5,1.25,-2.3,36]],
        ['wick',[2.09,1.077,-14.,-1.2,.35,.8,31]],
        ['balustrade',[4.39,.05,-16.02,-1.74,1.31,1.61,39]],
        ['starwell',[17.28,-.17,-4.9,-8.9,2.4,4.8,57]],
      ])await shot('detail-'+name,frame);
      await place(0,11);
    }
    if(id==='shadow'&&flags.includes('lines'))await inspectSight('entry','r1');
    if(id==='shadow'&&flags.includes('sizes')){
      for(const [width,height] of [[1024,768],[768,1024],[390,844],[844,390],[640,360]]){
        await p.setViewportSize({width,height});await pause(320);
        await shot(id+'-'+width+'x'+height);
        if(flags.includes('guide')){
          const button=p.locator('#quest');
          assert.match(await button.innerText(),/기둥 그림자 밟기/);
          if(flags.includes('touch'))await button.tap();else await button.click();
          await p.waitForFunction(()=>document.getElementById('hint').textContent.includes('기둥 그림자만'),null,{timeout:5000});
          await shot(id+'-read-'+width);
        }
      }
      await p.setViewportSize({width:1280,height:720});
    }
    if(id==='shadow'&&flags.includes('walk')){
      const read=()=>p.evaluate(()=>preview.temple.actor.position.toArray());
      const before=await read();
      if(flags.includes('touch')){
        await p.setViewportSize({width:390,height:844});await pause(210);
        const b=await p.locator('#stick').boundingBox();
        const client=await p.context().newCDPSession(p);
        const pt=(type,f)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{
          x:Math.round(b.x+b.width*.5),y:Math.round(b.y+b.height*f),id:13}]});
        try{
          await pt('touchStart',.5);await pt('touchMove',.115);
          await p.waitForFunction(z=>preview.temple.actor.position.z<z-.6,before[2],{timeout:7000});
        }finally{await pt('touchEnd');await client.detach()}
      }else{
        await p.keyboard.down('ArrowUp');
        try{await p.waitForFunction(z=>preview.temple.actor.position.z<z-.6,before[2],{timeout:7000})}
        finally{await p.keyboard.up('ArrowUp')}
      }
      const after=await read();
      notes.walk={control:flags.includes('touch')?'stick':'ArrowUp',before,after};
      assert.ok(after[2]<before[2]-.55&&Math.abs(after[0]-before[0])<.16);
      if(flags.includes('touch'))await p.locator('#leap').tap();else await p.keyboard.press('Space');
      await p.waitForFunction(()=>preview.temple.actor.position.y>.15,null,{timeout:5000});
      notes.walk.jump=await read();
      await p.waitForFunction(()=>preview.temple.actor.position.y<.05,null,{timeout:7000});
      await shot('shadow-walk');
      await p.setViewportSize({width:1280,height:720});
    }
    if(id==='shadow'&&flags.includes('seals')){
      const data=notes.seals=[];
      for(const [name,x,z,yaw] of [['shade',.42,-7.89,.056],['beam',-.27,-28.32,-.01],['twins',.05,-46.34,-.036]]){
        await place(x,z,yaw,.26);await shot('shadow-seal-'+name);
        const state=await p.evaluate(i=>{
          const {room}=preview.temple;
          const door=room.dungeon.doors[room.gates[i].room],mesh=door.mesh;
          return {open:door.opened,visible:mesh.visible,at:mesh.position.toArray(),
            key:mesh.material.customProgramCacheKey(),symbol:mesh.userData.moonSeal||0,opacity:mesh.material.opacity};
        },data.length);
        data.push(state);
        assert.equal(state.symbol,data.length,name+' steps are out of order');
        assert.ok(!state.open&&state.visible&&state.opacity>.4,name+' curtain missing');
        assert.ok(Math.abs(shots.at(-1).pos[2]-z)<.1,name+' unexpected movement');
      }
      await place(0,10,0,.42);
    }
    if(id==='shadow'&&flags.includes('follow')){
      // A nearly finished gate is the one place where a normal walk can
      // change both lines of the compass before the previous reading fades.
      await place(0,-9.96,0,.33);
      await p.waitForFunction(()=>preview.temple.room.gates[0].solved);
      const tablet=()=>p.evaluate(()=>{
        const {temple}=preview;
        return {z:temple.actor.position.z,task:temple.task,goal:temple.goal,
          title:document.getElementById('goal').textContent,tip:document.getElementById('hint').textContent};
      });
      const button=p.locator('#quest');
      if(flags.includes('touch'))await button.tap();else await button.click();
      await p.waitForFunction(()=>document.getElementById('hint').textContent.includes('문이 열렸어요'));
      notes.crossing={start:await tablet()};
      await p.keyboard.down('ArrowUp');
      try{await p.waitForFunction(()=>preview.temple.actor.position.z< -11.65,null,{timeout:7000})}
      finally{await p.keyboard.up('ArrowUp')}
      const end=notes.crossing.end=await tablet();
      assert.match(end.task,/거울로/);
      assert.equal(end.title,end.task);
      assert.equal(end.tip,end.goal,'compass reading did not follow the new room');
      await shot('shadow-crossing');
      await place(0,10,0,.42);
    }
    if(id==='shadow'&&!flags.includes('fast')){
      for(const [key,x,z,a] of [['approach',0,9,0],['gate',0,6.6,0],['left',0,11,1.2],['right',0,10.8,-1.2],['back',0,8,Math.PI],['inside',0,2.93,0],['mirrors',0,-13,0],['silhouette',0,-33,0],['sanctum',0,-53,0]]){
        await place(x,z,a);
        if(key==='mirrors'&&!flags.includes('fallback')){
          await p.waitForFunction(()=>preview.temple.room.mood.passage.value.x===1,null,{timeout:6500});
        }
        await shot(id+'-'+key);
        if(key==='mirrors'&&!flags.includes('fallback'))assert.deepEqual(shots.at(-1).passage,[1,0,0]);
        const next={mirrors:'거울',silhouette:'그림자',sanctum:'지킴이'}[key];
        if(flags.includes('lines')&&next)await inspectSight(key,{mirrors:'r2',silhouette:'r3',sanctum:'shrine'}[key]);
        if(flags.includes('lines')&&key==='sanctum'){
          await checkFrame('towardKeeper',false);
          assert.ok(!JSON.stringify(notes.sanctum).includes('ProjectionFrame'));
          await place(0,-53,Math.PI);await checkFrame('lookingBack',true);
          await shot('shadow-return-view');
          await place(0,-53);await checkFrame('facingKeeperAgain',false);
        }
        if(flags.includes('guide')&&next)assert.ok(shots.at(-1).task?.includes(next),key);
      }
    }
    if(id==='shadow'&&flags.includes('optics')){
      notes.optics=await p.evaluate(()=>{
        const {room}=preview.temple,{gallery,silhouetteCourt:work}=room;
        const [,{gate:m},{gate:g}]=room.gates;
        const describe=o=>o&&[o.geometry.type,o.material.type,o.material.name,o.material.color?.getHexString(),o.position.toArray(),o.visible,o.layers.mask];
        return {
          seed:room.seed,src:m.src,target:m.target,spots:m.mirrors.map(({x,z,a})=>[x,z,a]),
          double:gallery.artSlots.disc.material.side===2,
          faces:gallery.artSlots.mirrors.map(({glassPane})=>describe(glassPane)),
          parts:['OpticFoot','Speculum','Oculus','LightCase','ProjectionFrame','Witness','CompassWheel','BeaconCap','SurveyStand','Trolley','Track','NightWatch'].map(key=>{
            const o=room.scene.getObjectByName('shadow_'+key);return o?.name;
          }),
          light:m.segs.filter(s=>s.visible).length,hit:m.hit,
          projection:[g.objX,g.objZ,g.wallZ,g.lampZ],mode:work.mode,
          screen:describe(work.screenFace),mask:describe(g.obj),targetEdge:describe(g.hole.children[0]),
          pips:g.pips.map(describe),shadow:describe(g.shadow)
        };
      });
      assert.equal(notes.optics.faces.length,3);
      assert.equal(notes.optics.double,true);
      assert.equal(notes.optics.mode,flags.includes('legacy')?'legacy':'twin');
      assert.equal(notes.optics.pips.filter(p=>p[5]).length,flags.includes('legacy')?3:2);
      if(notes.layoutSeed)assert.equal(notes.optics.seed,notes.layoutSeed);
      assert.equal(notes.optics.parts.every(Boolean),!flags.includes('fallback'));
      const [a,b,c,d]=notes.optics.projection;
      for(const [name,x,z,ang,pitch] of [
        ['gallery',0,-20.2,.08,.41],['prisms',.17,-23.,.72,.36],
        ['sight',notes.optics.target.x,notes.optics.target.z-1.82,0,.39],
        ['theatre',.64,d-.24,.345,.345],['focus',a+1.58,b-.77,.29,.245],['paper',a+1.23,c+1.93,.28,.205],
      ]){
        await place(x,z,ang,pitch);await shot('shadow-'+name);
      }
      if(flags.includes('operate')){
        const turns=await p.evaluate(async()=>{
          const {traceMirrors}=await import('/src/shrine/MirrorOptics.js');
          const g=preview.temple.room.gates[1].gate;
          for(let v=0;v<512;v++){
            const count=[v&7,v>>3&7,v>>6&7];
            if(traceMirrors(g,count.map(n=>n*Math.PI/4)).hit)return count;
          }
        });
        assert.equal(turns?.length,3);
        const use=async()=>flags.includes('touch')?p.locator('#use').tap():p.keyboard.press('KeyE');
        // Position at each accessible control, then turn it through normal input.
        for(const [i,n] of turns.entries()){
          const [x,z]=notes.optics.spots[i];
          await place(x,z+1.34,0,.36);
          for(let t=1;t<=n;t++){
            await use();
            await p.waitForFunction(([i,t])=>{
              const m=preview.temple.room.gates[1].gate.mirrors[i];
              return Math.round(m.a*4/Math.PI)===t;
            },[i,t],{timeout:6000});
          }
        }
        await p.waitForFunction(()=>preview.temple.room.gates[1].solved,null,{timeout:6000});
        await place(0,-20.2,.08,.41);
        await shot('shadow-aligned');
        const optic=await p.evaluate(()=>{
          const r=preview.temple.room,g=r.gates[1].gate;
          return {hit:g.hit,order:g.traceSegments.map(t=>t.end),open:r.gates[1].solved};
        });
        notes.turned={turns,...optic};
        assert.ok(optic.hit&&optic.open);
        assert.equal(optic.order.at(-1),'receiver');
        await place(a+1.35,b+.55,0,.31);
        await use();
        await p.waitForFunction(()=>preview.temple.room.gates[2].gate.held,null,{timeout:4600});
        const sampleLights=()=>p.evaluate(()=>{
          const {camera,renderer,temple:{scene,room}}=preview,w=room.silhouetteCourt;
          let count=0;
          scene.traverseVisible(o=>{if(o.isPointLight&&o.layers.test(camera.layers))count++});
          const sources=w.sourceLights.map((l,i)=>{
            const h=w.sourceHeads[i],lamp=l.getWorldPosition(l.position.clone());
            return {intensity:l.intensity,error:lamp.distanceTo(h.getWorldPosition(h.position.clone()))};
          });
          return {count,sources,programs:renderer.info.programs.length};
        });
        const transition=notes.lampTransition={before:await sampleLights()};
        await p.evaluate(()=>{window.slideSteps=[]});
        await p.keyboard.down('ArrowUp');
        try{
          await p.waitForFunction(()=>{
            const t=preview.temple,r=t.room,g=r.gates[2].gate;
            slideSteps.push([Math.round(performance.now()),+t.actor.position.z.toFixed(3),
              +g.objZ.toFixed(3),g.round,g.held,document.hidden,t.talk.active]);
            return g.round===1;
          },null,{timeout:24000});
        }catch(error){
          console.log(await p.evaluate(()=>[slideSteps.length,slideSteps[0],slideSteps.at(-1),preview.temple.prompt]));
          await shot('shadow-stalled');
          throw error;
        }finally{
          await p.keyboard.up('ArrowUp');
          const slide=notes.slide=await p.evaluate(()=>slideSteps);
          transition.after=await sampleLights();
          transition.maxGap=Math.max(0,...slide.slice(1).map((row,i)=>row[0]-slide[i][0]));
          console.log('Slide',slide.length,'frames',(slide.at(-1)?.[0]-slide[0]?.[0]),'ms',JSON.stringify(transition));
        }
        assert.equal(transition.before.count,transition.after.count,'the second lamp must not change the shader light count');
        assert.deepEqual(transition.before.sources.map(o=>o.intensity),[26,0]);
        assert.deepEqual(transition.after.sources.map(o=>o.intensity),[13,13]);
        for(const state of [transition.before,transition.after]){
          assert.ok(state.sources.every(s=>s.error<1e-5),'the light must follow the brass head');
        }
        await place(.64,d-.24,.345,.345);
        await shot('shadow-paired');
        const pair=notes.paired=await p.evaluate(()=>{
          const r=preview.temple.room,g=r.gates[2].gate,w=r.silhouetteCourt;
          return {held:g.held,heads:w.sourceHeads.filter(h=>h.visible).map(o=>o.position.x),
            lights:g.pips.filter(o=>o.visible).map(o=>o.material.color.getHexString()),
            targets:w.modernTargets.filter(group=>group.every(m=>m.visible)).length};
        });
        assert.ok(!pair.held&&pair.heads.length===2&&pair.targets===2);
        assert.equal(pair.lights.length,2);assert.notEqual(pair.lights[0],pair.lights[1]);
      }

      await place(0,-53,0,.42);
    }
    // Exercise the remaining artistic states on a separate play fixture.
    // This is a lighting check. check-shrine-solves covers the puzzle inputs.
    if(id==='shadow'&&flags.includes('light')){
      for(const i of [1,2]){
        await p.evaluate(i=>{
          const {room}=preview.temple;
          room.gates[i].solved=true;
          room.dungeon.openDoor(room.gates[i].room);
        },i);
        await place(0,i===1?-33:-53);
        await p.waitForFunction(i=>preview.temple.room.mood.passage.value.getComponent(i)===1,i,{timeout:6500});
        await shot(id+'-light-'+(i+1));
        assert.deepEqual(shots.at(-1).passage,i===1?[1,1,0]:[1,1,1]);
        if(i===2&&flags.includes('reverseView')){
          await place(0,-53,Math.PI,.31);
          await shot('shadow-return-open');
          await place(-.38,-52.81,Math.PI-.32,.177);
          await shot('shadow-rear');
          await place(0,-53,0,.42);
        }
      }
    }
    if(id==='shadow'&&flags.includes('guide')){
      await place(0,9);
      const lifted=await p.evaluate(()=>{
        const {room}=preview.temple;
        const changes=[];
        for(const [id,h] of Object.entries(room.hints)){
          if(!room.shadowBoards[id])continue;
          const initial=h.board.metrics;
          for(let i=0;i<h.texts.length;i++){
             const msg=room.nudge(id,45);
             const {fits,dim,body}=h.board.metrics;
             if(!initial.dim||dim||!fits||body!==msg||msg!==h.texts[i])return null;
             changes.push({id,level:h.level,body});
          }
        }
        return changes;
      });
      notes.hints=lifted;assert.ok(lifted&&lifted.length===9);
      await p.locator('#quest').click();await pause(150);
      const solved=await p.evaluate(()=>preview.temple.room.gates[0].solved);
      assert.equal(solved,!flags.includes('fast'),'walkthrough must cross gate 1 before returning');
      notes.compass=await p.locator('#hint').textContent();
      assert.match(notes.compass,solved?/문이 열렸어요/:/등불이 돌면/);
      await shot('shadow-hints');
    }
    await p.evaluate(()=>preview.temple.leave());await p.waitForFunction(()=>!preview.temple&&!preview.flight&&!preview.film);
    const legacy=await p.evaluate(()=>[localStorage.getItem('mumuplanet.progress.v1'),sessionStorage.getItem('mumuplanet.v2.trail.preview.1')]);
    assert.deepEqual(legacy,['preserve me','keep me']);
    console.log(id,shots.length);
   }
   assert.deepEqual(errors,[]);
  }finally{await p.context().close()}
 }finally{
   fs.writeFileSync(path.join(out,'shots.json'),JSON.stringify({shots,errors,notes},null,2));
   await require('./end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e,errors);process.exitCode=1});
