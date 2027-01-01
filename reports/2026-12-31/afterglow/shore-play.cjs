// On a local synthetic save, position the player at each puzzle entrance.
// No edits to collision, camera projection, movement updates, chest flags,
// chapter state or the game clock. Use WASD, Space, E, Q and the journal UI.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {session,spring,ids,key,classic,trail}=require('../../../tools/journey-fixture.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-shore-'));console.log(out);
const flags=process.argv.slice(2),offline=flags.includes('--offline');
const run=flags.filter(s=>!s.startsWith('--'));
const errors=[],visits=[],record={errors,offline,steps:[],denied:[]};
(async()=>{
 const {ground}=await import('../../../src/v2/ground.js');
 const {order,lever,marks,dial,lode,bell,iron,vents,stack,forge,gate,cells,steps}=await import('../../../src/v2/stir.js');
 const targets=run.length?run:order;
 assert.ok(targets.every(id=>order.includes(id)));
 const seed={...spring,rest:'ridge',cleared:[true,true,true],stirred:order};
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{
  const p=await session(browser,{seed,cleared:ids,errors,visits,prepare:async page=>{
    if(!offline)return;
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.route(/\/awaken-[a-z]+\.(bin|glb)(\?|$)/,route=>{
      record.denied.push(route.request().url().split('/').at(-1));
      return route.fulfill({body:'unavailable',contentType:'application/octet-stream'});
    });
  }});
  const wait=(f,a=null,timeout=17800)=>p.waitForFunction(f,a,{timeout});
  const read=()=>p.evaluate(key=>{
    const {p,places,combat,itinerary}=preview,m=places.near(p);
    return {x:p.x,y:p.y,z:p.z,face:p.face,grounded:p.grounded,swim:p.swim,gliding:p.gliding,foe:combat.foe?.name,
      lever:places.state.lever,lit:places.state.marks.map(m=>m.lit),iron:places.state.lode.got,open:places.state.forge.open,
      yaw:preview.yaw,lifted:p.lift,floes:preview.thaw.floes.length,action:m?.at,shown:document.querySelector('#hint').innerText,
      saved:JSON.parse(localStorage.getItem(key)).coast.erased,found:[...places.found],goal:itinerary.leg.key};
  },key);
  const shot=async name=>{
    record.steps.push({name,...await read()});
    await p.screenshot({path:path.join(out,name+'.jpg'),quality:94});
  };
  const place=async(x,z,y=ground(x,z),yaw=0,swim=false)=>{
    await p.evaluate(({x,y,z,yaw,swim})=>{
      const {p}=preview;
      Object.assign(p,{x,y,z,face:Math.PI-yaw,vx:0,vy:0,vz:0,grounded:true,swim,gliding:false});
      preview.look(yaw);
    },{x,y,z,yaw,swim});await p.waitForTimeout(300);
  };
  // Release W on the frame crossing the mark. Recalculate the angle in
  // the glider, like steering toward the chest as the wind shifts.
  const steer=(x,z,r,jump=false,sail=false)=>p.evaluate(([x,z,r,jump,sail])=>{
    const a=preview.p,end=performance.now()+18000;
    const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
    preview.look(Math.atan2(x-a.x,a.z-z));
    window.walkFinished=null;
    function turn(){
      const dx=x-a.x,dz=z-a.z;
      if(sail&&dx<r||Math.hypot(dx,dz)<r||performance.now()>=end){
        key('keyup','KeyW');
        if(sail)key('keyup','Space');
        window.walkFinished=performance.now()<end?'arrived':'blocked';return;
      }
      preview.look(Math.atan2(dx,-dz));requestAnimationFrame(turn);
    }
    key('keydown','KeyW');
    if(jump||sail)key('keydown','Space');
    if(jump&&!sail)key('keyup','Space');
    requestAnimationFrame(turn);
  },[x,z,r,jump,sail]);
  const travel=async(x,z,r=.43,jump=false)=>{
    await steer(x,z,r,jump);
    await wait(()=>window.walkFinished,null,24000);
    assert.equal(await p.evaluate(()=>window.walkFinished),'arrived','walk to '+x+','+z);
    await p.waitForTimeout(jump?520:245);
  };
  const act=async id=>{
    await wait(id=>preview.places.near(preview.p)?.at===id,id,16000);
    await p.keyboard.press('e');
  };
  const getLetter=async id=>{
    assert.equal(await p.evaluate(id=>preview.places.opened(id),id),true);
    await shot(id+'-chest');
    await act(id);
    await wait(id=>document.querySelector('#chat').open&&preview.places.found.has(id),id);
    const page=await read();
    assert.ok(page.saved.includes(id));
    assert.match(await p.innerText('#words'),/흰 깃/);
    await shot(id+'-letter');
    for(let i=0;i<4&&await p.evaluate(()=>document.querySelector('#chat').open);i++){
      await p.locator('#answers button').first().click({timeout:13000});
      await p.waitForTimeout(260);
    }
    await wait(()=>!document.querySelector('#chat').open);
    assert.notEqual((await read()).action,id);
    assert.deepEqual(errors,[]);
    console.log('PASS',id,page.found.length,'erased papers, no duplicate interaction');
  };
  const play={
    async balance(){
      await place(lever.x+1.2,lever.z-.9,lever.y,-Math.PI*.65);
      await shot('balance-pivot');await act('pivot');
      await wait(()=>preview.places.state.lever.slot===0);
      await place(lever.x-1.6,lever.z+3,lever.y,Math.PI/2);
      await travel(lever.x,lever.z+3,.29);
      await travel(lever.x,lever.z-3,.53);
      await wait(()=>preview.places.opened('balance'));
      await p.waitForTimeout(1100);await shot('balance-rolled');
      await travel(lever.x-1.6,lever.z-2.6,.39);
      await travel(lever.x-1.23,lever.z+4.44,.42);
    },
    async shadow(){
      const [low,high]=marks,rock=high.stone;
      await place(low.x+.7,low.z-.6,low.y,-2.3);
      assert.equal((await read()).lit[0],false);
      await travel(low.x,low.z,.3);
      await wait(()=>preview.places.state.marks[0].lit);
      await place(rock.x-1.6,rock.z+1.2);
      if(!offline)await wait(()=>!!preview.scene.getObjectByName('shadow_Sunstone'));
      await shot('shadow-step');
      await travel(rock.x,rock.z,.524,true);
      await wait(()=>preview.places.state.marks[1].lit);
      await shot('shadow-sun');
      await place(1,49,ground(1,49),Math.atan2(-.4,19));
      await p.keyboard.down('Shift');await p.keyboard.down('w');await p.keyboard.down('Space');
      try{
        await wait(()=>preview.places.state.marks[2].lit||preview.p.swim||preview.p.z<22);
        assert.ok((await read()).lit[2]);
        await shot('shadow-glide');
      }finally{
        for(const k of ['Space','w','Shift'])await p.keyboard.up(k);
      }
      await place(dial.x-1.26,dial.z,ground(dial.x-1.26,dial.z),Math.PI/2);
    },
    async sift(){
      await place(lode.x-1.1,lode.z,ground(lode.x-1.1,lode.z),Math.PI/2);
      if(!offline)await wait(()=>!!preview.scene.getObjectByName('sift_Iron'));
      const sand=()=>p.evaluate(points=>{
        const m=preview.scene.getObjectByName('모래 여덟 자리').geometry.attributes.position;
        const weights=[];
        preview.scene.traverse(o=>{if(o.name==='sift_Iron'&&o.parent.visible)weights.push(o)});
        return {pieces:weights.length,collar:weights.filter(o=>Math.abs(o.parent.position.y+.795)<.01).length,
          floors:points.map(({x,z})=>{
            const arr=[];
            for(let n=0;n<m.count;n++)if(Math.hypot(m.getX(n)-x,m.getZ(n)-z)<.08)arr.push(m.getY(n));
            return Math.min(...arr);
          })};
      },iron);
      const initial=await sand();
      assert.equal(initial.pieces,0);
      await act('lode');await wait(()=>preview.places.state.lode.held);
      await shot('sift-pull');
      for(const i of [0,2,1,3]){
        // Walk around the low rock between the west pit and the kiln.
        if(i===2){await travel(29.9,50.6,.41);await travel(34.64,50.85,.44)}
        const {x,z}=iron[i];await travel(x,z,1.1);
        assert.ok((await read()).iron[i]);
      }
      await shot('sift-together');
      const joined=await sand();
      for(let j=0;j<4;j++)assert.ok(initial.floors[j]-joined.floors[j]>.16,'missing hollow after '+j);
      if(!offline)assert.equal(joined.pieces,4);
      await travel(bell.x-1.3,bell.z,.41);
      await act('bell');await wait(()=>preview.places.state.lode.rung);
      await p.waitForTimeout(330);await shot('sift-rung');
      const hanging=await sand();
      if(!offline)assert.equal(hanging.collar,4);
      record.bell={initial,joined,hanging};
      await travel(bell.x+1,bell.z-.12,.36);
    },
    async water(){
      const v=vents[0];
      await place(v.x,v.z-5.7,-.48,Math.PI,true);
      await p.waitForTimeout(1400);
      await travel(v.x,v.z-2.34,.32);
      await p.keyboard.press('q');
      await wait(()=>preview.thaw.floes.length>0);
      await travel(v.x,v.z,.51);
      await wait(()=>preview.p.y>.06&&preview.p.grounded);
      await shot('water-floe');
      await wait(()=>preview.p.lift>0&&preview.p.y>10.65);
      await steer(stack.x,stack.z,1.36,false,true);
      await wait(()=>preview.p.gliding&&preview.p.x>3.1||window.walkFinished);
      await shot('water-flight');
      await wait(()=>window.walkFinished);
      await wait(h=>preview.p.grounded&&preview.p.y>=h-.05,stack.h);
      assert.equal((await read()).action,'water');
    },
    async fire(){
      if(!offline)await wait(()=>!!preview.scene.getObjectByName('fire_Kiln'));
      // Try the first plate with the sluice open. Check that it really
      // remelts before taking the climbing route to close the supply.
      await place(27.57,60,forge.y,Math.PI/2);
      await wait(()=>preview.places.aim(preview.p)?.cool.x===28.1);
      await p.keyboard.press('q');
      await wait(()=>!preview.places.aim(preview.p)||preview.places.aim(preview.p).cool.x!==28.1);
      await steer(28.78,60,.26);
      await wait(()=>window.walkFinished==='arrived'&&preview.p.x>28.35);
      await shot('fire-temporary');
      await wait(()=>preview.p.x<28.1&&preview.places.aim(preview.p)?.cool.x===28.1);
      await shot('fire-retreat');
      const retreat=await read();
      assert.ok(retreat.x>27.2&&retreat.grounded,'one step back onto firm rock');
      await p.keyboard.press('q');
      await wait(()=>preview.places.aim(preview.p)?.cool.x!==28.1);
      await wait(()=>preview.places.aim(preview.p)?.cool.x===28.1);
      assert.ok(Math.abs((await read()).x-retreat.x)<.03,'no second push while waiting on stone');
      assert.ok(!(await p.evaluate(()=>preview.places.opened('fire'))));
      await place(28,54.6);
      for(const [n,step] of [...steps,{x:33.4,z:57.9,h:forge.h}].entries()){
        await travel(step.x,step.z,.47,true);
        await wait(h=>preview.p.grounded&&Math.abs(preview.p.y-h)<.028,step.h);
        if(n===1)await shot('fire-hops');
      }
      await travel(gate.x,gate.z-.41,.21);
      await shot('fire-valve');await act('gate');
      await wait(()=>!preview.places.state.forge.open);
      // The gallery has no open stairwell. Walk off the north edge of
      // the crown onto the turf, then approach the channel from outside.
      await travel(33.04,56.34,.32);
      await travel(33.04,53.1,.6,true);
      await travel(28.25,52.86,.34);
      await travel(26.16,54.53,.34);
      await travel(26.1,60,.37);
      await travel(26.92,60,.22);
      for(const c of cells){
        await travel(c.x-.5,60,.27);
        await wait(x=>preview.places.aim(preview.p)?.cool.x===x,c.x);
        await p.keyboard.press('q');
        await p.waitForTimeout(410);
        if(c===cells[0])await shot('fire-sealed');
      }
      await wait(()=>preview.places.opened('fire'));
      await shot('fire-passage');await travel(31.75,60,.45);
      assert.ok(Math.abs((await read()).y-forge.y)<.03,'standing flush with the cooled floor');
    }
  };
  try{
    await wait(()=>!preview.film&&preview.p.grounded);
    if(!offline){
      await wait(()=>preview.scene.getObjectByName('제비깃 · strata')?.visible,null,50000);
      const heads=await p.evaluate(ids=>ids.map(id=>preview.scene.getObjectByName('제비깃 · '+id)?.visible),ids);
      assert.deepEqual(heads,ids.map(()=>true));record.flock=heads.length;
      await shot('ridge-flock');
    }else{
      await wait(()=>preview.places.woken.size===5);
      await p.waitForTimeout(2200);
      assert.ok(record.denied.some(k=>k.startsWith('awaken-shadow')));
      assert.ok(await p.evaluate(()=>!preview.scene.getObjectByName('shadow_Tablet')));
    }
    for(const id of targets){
      record.now=id;
      await play[id]();await getLetter(id);
    }
    await p.keyboard.press('n');await p.waitForSelector('#note[open]',{timeout:5400});
    await p.evaluate(()=>document.getElementById('story').scrollIntoView({block:'center',behavior:'instant'}));
    record.glacierCue=await p.locator('#song').textContent();
    assert.match(record.glacierCue,/빙하.*다시/);
    assert.doesNotMatch(record.glacierCue,/나비/);
    await shot('journal');
    assert.match(await p.locator('#story').textContent(),new RegExp('해안에서 지운 답 '+targets.length+' / 5'));
    await p.reload({waitUntil:'domcontentloaded'});
    await wait(()=>window.preview&&!preview.flight&&document.querySelector('#load').hidden,null,110000);
    record.restored=await read();
    assert.deepEqual(record.restored.found.slice().sort(),targets.slice().sort());
    assert.equal(await p.evaluate(()=>preview.places.whole),targets.length===5);
    assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
    assert.deepEqual(errors,[]);
    console.log('PASS',targets.join(' '),'journal, restored, no error',offline?'fallback':'Blender');
  }catch(e){
    await shot('failure').catch(()=>{});console.error('At',record.now,record.steps.at(-1),errors.slice(0,3));throw e;
  }finally{await p.context().close()}
 }finally{
  fs.writeFileSync(path.join(out,'shore.json'),JSON.stringify(record,null,2)+'\n');
  await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
