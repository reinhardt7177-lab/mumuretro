// 새 여행의 시작을 실제 키로 끝까지. AUDIT_URL=http://127.0.0.1:5500 node tools/check-voyage.cjs [play|saves]
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5500',KEY='mumuplanet.journey.v2',part=process.argv[2];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 const open=async(state,block)=>{
   const c=await browser.newContext({viewport:{width:1100,height:640}}),p=await c.newPage();p.setDefaultTimeout(25000);p.errors=[];
   p.on('pageerror',e=>p.errors.push(e.message));p.on('console',m=>m.type()==='error'&&p.errors.push(m.text()));
   await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
   if(block)await p.route('**/starsail-v03.glb',r=>r.abort());
   if(state)await p.addInitScript(([k,v])=>localStorage.getItem(k)||localStorage.setItem(k,v),[KEY,JSON.stringify(state)]);
   await p.goto(base+'/?audit');await ready(p);return p;
 };
 const ready=p=>p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
 const now=p=>p.evaluate(()=>({ship:!!preview.temple?.ship,film:preview.film?.id}));
 const save=coast=>({version:1,coast,expedition:null,inside:false,door:null,waypoint:null});
 if(part!=='saves'){
   const p=await open();assert((await now(p)).ship,'새 여행은 범선에서 시작한다');
   assert.equal(await p.locator('#journal').isVisible(),false,'소포를 열기 전에는 수첩이 없다');
   await p.keyboard.press('e');await p.waitForTimeout(250);await p.keyboard.press('n');assert.equal(await p.evaluate(()=>document.querySelector('#note').open),false);
   const walk=async(x,z)=>{let held=new Set;for(let i=0;i<110;i++){const a=await p.evaluate(()=>[preview.temple.actor.position.x,preview.temple.actor.position.z]),dx=x-a[0],dz=z-a[1],want=new Set;
     if(Math.hypot(dx,dz)<.3)break;if(dx>.14)want.add('d');if(dx<-.14)want.add('a');if(dz<-.14)want.add('w');if(dz>.14)want.add('s');
     for(const k of held)if(!want.has(k))await p.keyboard.up(k);for(const k of want)if(!held.has(k))await p.keyboard.down(k);held=want;await p.waitForTimeout(30)}
     for(const k of held)await p.keyboard.up(k);await p.waitForTimeout(110)};
   const offer=async word=>assert((await p.locator('#use').textContent()).includes(word)&&await p.locator('#use').isVisible(),word+' 단추가 없다');
   const press=async n=>{for(let i=0;i<n;i++){await p.keyboard.press('e');await p.waitForTimeout(110)}};
   await walk(3.2,5.2);await offer('손잡이');await press(3);await p.waitForFunction(()=>preview.temple.lifted>.98);
   await walk(2.4,1.3);await offer('소포');await press(1);for(let i=0;i<2;i++)await p.locator('#answers button').click();
   await p.waitForTimeout(150);assert(await p.locator('#journal').isVisible());await p.keyboard.press('n');
   const lane=await p.locator('#lane').innerText();assert(lane.includes('돛자리')&&lane.includes('국자자리')&&!/[0-9]/.test(lane));
   assert.equal(await p.locator('#atlas').isVisible(),false,'아직 모르는 사당 지도는 보이지 않는다');await p.keyboard.press('Escape');
   await walk(2.4,-4.3);await walk(3.2,-4.4);await press(1);assert((await now(p)).ship&&!await p.evaluate(()=>preview.temple.film),'길을 맞추기 전에는 떠날 수 없다');
   for(const [x,n,word] of [[1.45,4,'셋째'],[0,3,'둘째'],[-1.45,2,'첫째']]){await walk(x,-4.4);await offer(word);await press(n)}
   await walk(2.2,-4);await walk(3.2,-4.4);await offer('내려가기');await press(1);await p.waitForFunction(()=>!preview.temple);
   assert.equal((await now(p)).film,'dawn');assert.equal(await p.evaluate(()=>preview.book.coast.landed),true);
   await p.locator('#skip').click();await p.waitForTimeout(500);
   const z=await p.evaluate(()=>preview.p.z);assert.equal(z,97.5,'배에서 내려 나루에 선다');await p.keyboard.down('w');await p.waitForTimeout(500);await p.keyboard.up('w');assert(await p.evaluate(()=>preview.p.z)<z-.5,'나루에서 마을 쪽으로 걸을 수 있다');
   // 범선은 내려앉은 채로 나루 옆에 떠 있다.
   const berth=()=>p.evaluate(()=>{const s=preview.scene.getObjectByName('우주 범선');return s&&[s.position.x,Math.round(s.position.z),s.position.y<3]});
   assert.deepEqual(await berth(),[12.6,110,true]);
   assert.equal(await p.evaluate(()=>document.body.matches('.inside,.starship,.filming')),false);
   await p.reload();await ready(p);assert.deepEqual(await now(p),{ship:false,film:'dawn'},'한 번 내려왔으면 범선부터 다시 하지 않는다');
   assert.deepEqual(p.errors,[]);console.log('PASS 범선: 소포, 수첩, 별 세기, 출항, 나루까지 실제 키로');
 }
 if(part!=='play'){
   // 예전 기록에는 landed가 없다. 하던 여행은 그대로 잇는다.
   let p=await open(save({kit:true,arrived:true,met:true}));assert.deepEqual(await now(p),{ship:false,film:undefined});
   await p.waitForFunction(()=>preview.scene.getObjectByName('우주 범선'),null,{timeout:15000});await p.context().close();
   p=await open(save({landed:false}));assert((await now(p)).ship,'도중에 닫으면 범선에서 다시 연다');
   await p.evaluate(()=>preview.temple.leave());await p.waitForTimeout(300);assert.equal((await now(p)).film,'dawn');assert.deepEqual(p.errors,[]);await p.context().close();
   p=await open(null,true);assert.deepEqual(await now(p),{ship:false,film:undefined});assert.equal(await p.evaluate(()=>preview.p.z),97.5,'범선을 못 받아도 나루에서 시작한다');
   console.log('PASS 기록: 하던 여행 그대로, 도중에 닫기, 범선을 못 받을 때');
 }
 await browser.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
