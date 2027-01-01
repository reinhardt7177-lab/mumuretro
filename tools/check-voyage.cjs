// 새 여행의 시작을 실제 키로 끝까지. AUDIT_URL=http://127.0.0.1:5500 node tools/check-voyage.cjs [play|bow|fly|saves|board]
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.AUDIT_URL||'http://127.0.0.1:5500',KEY='mumuplanet.journey.v2',part=process.argv[2];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{
 const open=async(state,block)=>{
   const c=await browser.newContext({viewport:{width:1100,height:640}}),p=await c.newPage();p.setDefaultTimeout(110000);p.errors=[];
   p.on('pageerror',e=>p.errors.push(e.message));p.on('console',m=>m.type()==='error'&&p.errors.push(m.text()));
   await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
   if(block)await p.route(/\/starsail-v04\.(?:glb|bin)$/,r=>r.abort());
   if(state)await p.addInitScript(([k,v])=>localStorage.getItem(k)||localStorage.setItem(k,v),[KEY,JSON.stringify(state)]);
   await p.goto(base+'/?audit');await ready(p);return p;
 };
 const ready=async p=>{
   try{
     await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
     if(await p.locator('#signalStart button').count())await p.locator('#signalStart button').click();
   }
   catch(error){
     const status=await p.locator('#load').textContent({timeout:1500}).catch(()=>'');
     console.error('Loading',status,p.errors);throw error;
   }
 };
 const now=p=>p.evaluate(()=>({ship:!!preview.temple?.ship,film:preview.film?.id}));
 const save=coast=>({version:1,coast,expedition:null,inside:false,door:null,waypoint:null});
 const walker=p=>async(x,z)=>{let held=new Set;for(let i=0;i<110;i++){const a=await p.evaluate(()=>{const q=preview.temple?.actor.position??preview.p;return [q.x,q.z]}),dx=x-a[0],dz=z-a[1],want=new Set;
     if(Math.hypot(dx,dz)<.3)break;if(dx>.14)want.add('d');if(dx<-.14)want.add('a');if(dz<-.14)want.add('w');if(dz>.14)want.add('s');
     for(const k of held)if(!want.has(k))await p.keyboard.up(k);for(const k of want)if(!held.has(k))await p.keyboard.down(k);held=want;await p.waitForTimeout(30)}
     for(const k of held)await p.keyboard.up(k);await p.waitForTimeout(110)};
 // 하늘의 별, 톱니의 이, 병의 키를 직접 센다. 규칙만 새 숫자이고 그림이 옛 숫자면 아이는 풀 수 없다.
 const drawn=async(p,name)=>{const [seen,want]=await p.evaluate(async()=>{
   const E=await import('./src/v2/engine.js'),{scene,state}=preview.temple,all=[];scene.traverse(o=>all.push(o));const by=n=>all.filter(o=>o.name===n);
   const far=o=>{const a=o.geometry.attributes.position;let r=0;for(let i=0;i<a.count;i++)r=Math.max(r,Math.hypot(a.getX(i),a.getY(i)));return r},R=far(by('큰 톱니')[0]),big=Math.round(1.15/(R/.732-1));
   const {lane}=E.route(state),g=E.gear(state);
   return [[by('별자리').map(o=>o.children.find(c=>c.isPoints).geometry.attributes.position.count),big,by('작은 톱니').map(o=>Math.round(far(o)/R*(big+1.15)-1.15)),by('별가루 병').map(o=>Math.round((o.scale.y-.1)/.055))],[[lane[2]+8],g.big,g.cogs,E.fuel(state).jars]]});
   assert.deepEqual(seen,want,name+': 그려진 별·톱니·병이 문제의 숫자와 다르다')};
 if(!part||part==='play'){
   const p=await open();assert((await now(p)).ship,'새 여행은 범선에서 시작한다');
   assert.equal(await p.locator('#journal').isVisible(),false,'소포를 열기 전에는 수첩이 없다');
   await p.keyboard.press('e');await p.waitForTimeout(250);await p.keyboard.press('n');assert.equal(await p.evaluate(()=>document.querySelector('#note').open),false);
   const walk=walker(p);
   const offer=async word=>assert((await p.locator('#use').textContent()).includes(word)&&await p.locator('#use').isVisible(),word+' 단추가 없다');
   const press=async n=>{for(let i=0;i<n;i++){await p.keyboard.press('e');await p.waitForTimeout(110)}};
   const lit=()=>p.evaluate(()=>preview.temple.state.lit.filter(Boolean).length),goal=()=>p.innerText('#goal');
   await walk(0,5.6);await walk(3.2,5.2);await offer('손잡이');await press(3);await p.waitForFunction(()=>preview.temple.lifted>.98);
   await walk(2.4,1.3);await offer('소포');await press(1);const words=[];for(let i=0;i<4;i++){words.push(await p.innerText('#words'));await p.locator('#answers button').click();await p.waitForTimeout(60)}
   assert.match(words.join(''),/먼저 걷는 이.*내일 날짜.*수첩에 저 초록 별/s,'이름과 시간, 내려갈 별이 이어져야 한다');
   await p.waitForTimeout(150);assert(await p.locator('#journal').isVisible());await p.keyboard.press('n');
   const lane=await p.locator('#lane').innerText();assert(['다섯째 불','돛자리','국자자리'].every(w=>lane.includes(w))&&!/[0-9]/.test(lane));
   assert.equal(await p.locator('#atlas').isVisible(),false,'아직 모르는 사당 지도는 보이지 않는다');await p.keyboard.press('Escape');
   // 잠든 엔진으로는 떠날 수 없다.
   await walk(2.4,-4.3);await walk(3.2,-4.4);assert(!(await p.locator('#use').isVisible())&&(await p.innerText('#hint')).includes('5개 모자라다'));await press(1);assert(!await p.evaluate(()=>preview.temple.film));
   // 새 여행은 숫자를 뽑는다. 무엇이 나와도 그 답으로 풀려야 한다.
   const answer=await p.evaluate(async()=>{const {solution}=await import('./src/v2/engine.js'),{set}=preview.temple.state;return {set,...solution(set)}});console.log('뽑힌 숫자',answer.set.join(''),answer.rings.join('·'),answer.angle+'도');const [r1,r2,r3]=answer.rings;await drawn(p,'새 여행');
   for(const [x,n,word] of [[1.45,r3-4,'셋째'],[0,r2-2,'둘째'],[-1.45,r1-1,'첫째']]){await walk(x,-4.4);await offer(word);await press(n)}
   assert.equal(await lit(),1);
   // 돛줄: 틀린 각을 당기면 까닭만 말한다. 도장: 똑같이 생긴 판은 뒤집혀 찍힌다.
   await walk(-2.4,-3.6);await walk(-1.3,-2.6);await walk(-1.3,.4);await walk(-2.8,-.1);await offer('돛줄 당기기');await press(1);assert((await p.innerText('#hint')).includes('헐겁다'));
   await walk(-2,-.1);await offer('각 키우기');await press(answer.angle/10-3);await walk(-2.8,-.1);await press(1);assert.equal(await lit(),2);
   // 창을 닫았다 열어도 켠 불은 그대로다.
   await p.reload();await ready(p);assert((await now(p)).ship);assert.equal(await lit(),2,'켠 불이 꺼졌다');assert.deepEqual(await p.evaluate(()=>preview.temple.state.set),answer.set,'다시 여니 문제의 숫자가 바뀌었다');
   assert.deepEqual(p.errors,[]);console.log('PASS 엔진 앞: 소포, 수첩, 항로와 돛줄, 닫았다 열기까지 실제 키로');await p.context().close();
 }
 if(!part||part==='bow'){
   const p=await open(save({landed:false,deck:{crank:3,book:true,read:true,lit:[false,false,true,false,true],angle:70,rings:[3,5,8]}})),walk=walker(p),lit=()=>p.evaluate(()=>preview.temple.state.lit.filter(Boolean).length),goal=()=>p.innerText('#goal');
   const offer=async word=>assert((await p.locator('#use').textContent()).includes(word)&&await p.locator('#use').isVisible(),word+' 단추가 없다');
   const press=async n=>{for(let i=0;i<n;i++){await p.keyboard.press('e');await p.waitForTimeout(110)}};
   await walk(0,8.7);await walk(-3.06,8.7);await offer('4/8 병 붓기');await press(1);await walk(-2.44,8.7);await offer('6/8 병 붓기');await press(1);assert((await p.innerText('#hint')).includes('넘쳐'));await press(1);
   await walk(-1.82,8.7);await offer('3/8 병 붓기');await press(1);assert.equal(await lit(),3);
   await walk(1.93,8.7);await offer('왼쪽 톱니');await press(1);assert.equal(await lit(),3);assert((await p.innerText('#hint')).includes('2바퀴'));await walk(3.57,8.7);await press(1);assert.equal(await lit(),4);
   await walk(0,8.7);await walk(0,3.4);await walk(2.6,2.4);await walk(2.6,-3);await walk(4.6,-4.2);await walk(4.6,-7.2);await walk(4.25,-7.2);await offer('도장 찍기');
   await walk(5,-7.2);await offer('판 뒤집기');await press(1);await walk(3.5,-7.2);await offer('판 돌리기');await press(1);await walk(4.25,-7.2);await press(1);assert.equal(await lit(),5);assert((await goal()).includes('점화'));
   await walk(4.6,-4.2);await walk(3.2,-4.4);await offer('엔진 점화');
   assert.deepEqual(p.errors,[]);console.log('PASS 엔진 뒤: 별가루 통, 톱니, 도장, 점화 손잡이까지 실제 키로');await p.context().close();
 }
 if(!part||part==='fly'){
   const p=await open(save({landed:false,deck:{crank:3,book:true,read:true,lit:[true,true,true,true,true],set:[1,2,3,4,1]}})),walk=walker(p),press=()=>p.keyboard.press('e');
   await walk(0,3.4);await walk(2.6,2.4);await walk(2.6,-3);await walk(3.2,-4.4);await press();await p.waitForFunction(()=>preview.temple.film?.id==='ignite');await p.waitForTimeout(3300);await press();
   // 별고리를 따라 직접 몬다.
   await p.waitForFunction(()=>preview.temple?.flying);let held=new Set,got=0,f;const shown={hoop:0,burst:0};
   // 다가오는 고리와 지나는 순간의 물결이 정말 그려지는가. 고리를 뺀 그림과 견준다.
   const hoop=(only=-1)=>p.evaluate(only=>{const r=preview.renderer,g=r.getContext(),{scene}=preview.temple,cam=preview.camera,all=scene.getObjectByName('별고리'),o=only<0?all:all.children[only],w=g.drawingBufferWidth,h=g.drawingBufferHeight;
     const take=on=>{o.visible=on;r.render(scene,cam);const a=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);return a},a=take(false),b=take(true);let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)n++;return n/(w*h)},only);
   while((f=await p.evaluate(()=>{const v=preview.temple?.voyage;if(!v)return null;const n=v.rings.find(r=>r.t>v.t);return {t:v.t,x:v.x,y:v.y,got:v.got,n,late:v.rings.findIndex(r=>r.hit&&v.t-r.t>.08&&v.t-r.t<.45)}}))){
     if(!shown.hoop&&f.late<0&&f.t>1.4)shown.hoop=await hoop();if(!shown.burst&&f.late>=0)shown.burst=await hoop(f.late);
     const want=new Set;got=f.got;if(f.n){if(f.n.x-f.x>.8)want.add('d');if(f.n.x-f.x<-.8)want.add('a');if(f.n.y-f.y>.7)want.add('w');if(f.n.y-f.y<-.7)want.add('s')}
     for(const k of held)if(!want.has(k))await p.keyboard.up(k);for(const k of want)if(!held.has(k))await p.keyboard.down(k);held=want;await p.waitForTimeout(30)}
   for(const k of held)await p.keyboard.up(k);assert(shown.hoop>.004&&shown.burst>.02,'별고리가 화면에 안 그려진다 '+JSON.stringify(shown));assert(got>=6,'몰아도 별고리를 '+got+'개밖에 못 지난다');await p.waitForFunction(()=>!preview.temple&&preview.film);
   assert.equal((await now(p)).film,'dawn');assert.equal(await p.evaluate(()=>preview.book.coast.landed),true);
   assert.deepEqual(await p.evaluate(()=>preview.book.coast.deck),{set:[1,2,3,4,1]},'착륙하면 내 범선의 숫자를 잊는다');
   // 물에 닿을 때 물보라가 정말 화면에 그려지는가. 보이기 표시가 아니라 뺀 그림과 견준다.
   await p.waitForFunction(()=>!preview.film||preview.film.t>5.75);
   const spray=await p.evaluate(()=>{const r=preview.renderer,g=r.getContext(),{scene}=preview,cam=preview.camera,w=g.drawingBufferWidth,h=g.drawingBufferHeight,o=scene.getObjectByName('착륙 물보라');if(!o)return -1;const was=o.visible;
     const take=on=>{o.visible=on&&was;r.render(scene,cam);const a=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);return a},a=take(false),b=take(true);o.visible=was;
     let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>40)n++;return n/(w*h)});
   assert(spray>.02,'물에 닿는데 물보라가 화면의 '+(spray*100).toFixed(2)+'%뿐이다');
   await p.locator('#skip').click();await p.waitForTimeout(500);
   assert.equal(await p.evaluate(()=>preview.scene.getObjectByName('착륙 물보라').visible),false,'착륙이 끝났는데 물보라가 남아 있다');
   const z=await p.evaluate(()=>preview.p.z);assert.equal(z,97.5,'배에서 내려 나루에 선다');await p.keyboard.down('w');await p.waitForTimeout(500);await p.keyboard.up('w');assert(await p.evaluate(()=>preview.p.z)<z-.5,'나루에서 마을 쪽으로 걸을 수 있다');
   // 가만히 있으면 화면글을 다시 쓰지 않는다. 같은 글도 다시 쓰면 매 프레임 글자를 새로 배치한다.
   await p.waitForTimeout(900);
   const rewrites=await p.evaluate(()=>new Promise(done=>{const n={},o=new MutationObserver(all=>all.forEach(m=>{const id=m.target.id||m.target.parentElement?.id;n[id]=(n[id]||0)+1}));o.observe(document.body,{subtree:true,childList:true,characterData:true});let k=0;const f=()=>++k<50?requestAnimationFrame(f):(o.disconnect(),done(n));requestAnimationFrame(f)}));
   for(const [id,n] of Object.entries(rewrites))assert(n<12,'서 있는데 화면글 #'+id+'을 50프레임에 '+n+'번 다시 쓴다');
   // 범선은 내려앉은 채로 나루 옆에 떠 있다.
   const berth=()=>p.evaluate(()=>{const s=preview.scene.getObjectByName('우주 범선');return s&&[s.position.x,Math.round(s.position.z),s.position.y<3]});
   assert.deepEqual(await berth(),[12.6,110,true]);
   assert.equal(await p.evaluate(()=>document.body.matches('.inside,.starship,.filming')),false);
   await p.reload();await ready(p);assert.deepEqual(await now(p),{ship:false,film:undefined},'마친 착륙을 다시 틀지 않는다');
   assert.ok(await p.evaluate(()=>preview.book.coast.landed&&preview.p.z>85&&!preview.flight),'나루에서 이어서 걷는다');
   assert.deepEqual(p.errors,[]);console.log('PASS 몰기: 점화, 별고리 '+got+'개, 물보라 화면의 '+(spray*100).toFixed(0)+'%, 나루까지 실제 키로');await p.context().close();
 }
 if(!part||part==='saves'){
   // 예전 기록에는 landed가 없다. 하던 여행은 그대로 잇는다.
   let p=await open(save({kit:true,arrived:true,met:true}));assert.deepEqual(await now(p),{ship:false,film:undefined});
   await p.waitForFunction(()=>preview.scene.getObjectByName('우주 범선'),null,{timeout:15000});await p.context().close();
   p=await open(save({landed:false,deck:{lit:'엉뚱한 값',rings:[99]}}));assert.equal(await p.evaluate(()=>preview.temple.state.lit.some(Boolean)),false,'망가진 기록');assert((await now(p)).ship,'도중에 닫으면 범선에서 다시 연다');
   await p.evaluate(()=>preview.temple.leave());await p.waitForTimeout(300);assert.equal((await now(p)).film,'dawn');assert.deepEqual(p.errors,[]);await p.context().close();
   p=await open(null,true);assert.deepEqual(await now(p),{ship:false,film:undefined});assert.equal(await p.evaluate(()=>preview.p.z),97.5,'범선을 못 받아도 나루에서 시작한다');await p.context().close();
   // ?chapter=0은 하던 기록을 두고 첫 장면만 다시 본다.
   p=await open(save({kit:true,arrived:true,met:true}));const kept=()=>p.evaluate(k=>localStorage.getItem(k),KEY),mine=await kept();
   await p.goto(base+'/?chapter=0&audit');await ready(p);assert((await now(p)).ship,'첫 장면이 안 열린다');await p.evaluate(()=>preview.temple.leave());await p.waitForTimeout(800);assert.equal(await kept(),mine,'미리보기가 기록을 건드렸다');
   console.log('PASS 기록: 하던 여행 그대로, 도중에 닫기, 범선을 못 받을 때');await p.context().close();
 }
 if(!part||part==='board'){
   // 하던 여행에서 범선에 올라 별들판에 내리고, 다시 올라 나루로 돌아온다.
   const state=save({kit:true,arrived:true,met:true,open:true,fixed:true,sent:true,deck:{set:[2,3,1,4,2]}});
   // A returning captain in this case actually finished the old engine.
   // deck.set is only the puzzle seed. A new voyage starts with cold relays.
   const {resume}=await import('../src/v2/engine.js');
   state.coast.generator=resume(state.coast.deck,true);
   state.expedition={version:1,savedAt:1,progress:{mode:'planet',inShrine:false,position:[0,60,0],heading:[0,0,-1],cleared:['balance','water'],lab:{version:1,dials:[0,0,0]},forage:{version:1},map:{version:1},notebook:{version:1},kitchen:{version:1}}};
   const p=await open(state),walk=walker(p),berth=()=>p.evaluate(()=>preview.scene.getObjectByName('우주 범선')?.visible),use=()=>p.evaluate(()=>document.querySelector('#use').hidden?'':document.querySelector('#use').textContent);
   const aboard=async()=>{assert((await use()).includes('범선에 오르기'),'널판 앞에 오르기 단추가 없다');await p.keyboard.press('e');await p.waitForFunction(()=>preview.film?.id==='rise');await p.keyboard.press('e');await p.waitForFunction(()=>preview.temple?.ship);await p.waitForTimeout(500)};
   const painted_=[];
   // 내릴 곳은 배를 몰고 간 쪽의 불빛이다.
   const land=async(to,key)=>{await walk(3.2,-4.4);assert((await use()).includes('엔진 점화'),await use());await p.keyboard.press('e');await p.waitForTimeout(200);await p.keyboard.press('e');await p.waitForFunction(()=>preview.temple?.flying);
     if(key)await p.keyboard.down(key);await p.waitForFunction(()=>preview.film?.id==='touch',null,{timeout:40000});if(key)await p.keyboard.up(key);await p.keyboard.press('e');await p.waitForFunction(()=>!preview.film&&!preview.flight);await p.waitForTimeout(300);
     assert.deepEqual(await p.evaluate(()=>[preview.wild,preview.book.coast.berth,preview.book.coast.glacier,document.body.matches('.inside,.starship,.filming')]),[to==='field',to,to==='ice',false]);assert(await berth(),'타고 온 범선이 곁에 없다');
     // 있다고 적혀 있어도 안 그려질 수 있다. 선체를 숨긴 그림과 견줘 실제로 칠해진 점을 센다.
     // 따로 만든 그림판에서는 셰이더가 달라 고장이 안 나타난다. 화면에 그린 것을 바로 읽는다.
     const painted=await p.evaluate(()=>{const {renderer:r,scene,camera}=preview,g=r.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,s=scene.getObjectByName('우주 범선'),body=s.getObjectByName('Ship'),cam=camera.clone();
       cam.fov=50;cam.updateProjectionMatrix();cam.up.set(0,1,0);cam.position.copy(s.position).add({x:-24,y:12,z:20});cam.lookAt(s.position);
       const take=on=>{body.visible=on;r.render(scene,cam);const a=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);return a},a=take(false),b=take(true);
       let n=0;for(let i=0;i<a.length;i+=4*97)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)n++;return n});
     assert(painted>300,to+'에 내린 범선의 선체가 그려지지 않는다: '+painted);painted_.push(painted)};
   await p.waitForFunction(()=>preview.scene.getObjectByName('우주 범선'));
   await p.evaluate(()=>{Object.assign(preview.p,{x:1.4,z:97.5,y:1.76});preview.look(0)});await p.waitForTimeout(200);await walk(3.6,98.2);await aboard();
   assert.equal(await p.locator('#journal').isVisible(),true);
   assert.deepEqual(await p.evaluate(()=>{const s=preview.temple.state;return [s.set,s.jars,s.angle,s.rings]}),[[2,3,1,4,2],[1,0,1,0],80,[3,4,7]],'다시 탄 갑판에 내가 푼 숫자가 없다');await drawn(p,'다시 탄 갑판');
   await walk(0,3.4);await walk(2.6,2.4);await walk(4.4,-.2);assert((await use()).includes('유리병'));const eye=()=>p.evaluate(()=>preview.temple.actor.camYaw),faced=await eye();await p.keyboard.press('e');await p.waitForFunction(()=>document.querySelector('#chat').open);
   const words=[];while(await p.evaluate(()=>document.querySelector('#chat').open)){words.push(await p.innerText('#who')+' '+await p.innerText('#words'));await p.locator('#answers button').click();await p.waitForTimeout(60)}
   assert.equal(words.length,3);assert(words[0].includes('균형의 사당')&&words[1].includes('세 모습의 사당')&&words[2].includes('4개'),words.join('/'));
   await p.waitForTimeout(150);assert(Math.abs(await eye()-faced)<.01,'선반을 본 뒤 시점이 돌아오지 않았다');
   // 갑판에서 창을 닫으면 갑판에서 잇는다.
   await p.reload();await ready(p);assert((await now(p)).ship,'갑판에서 닫았는데 땅에서 열렸다');const path=async()=>{await walk(0,3.4);await walk(2.6,2.4);await walk(2.6,-3)};
   await path();await land('field',null);
   await p.reload();await ready(p);await p.waitForFunction(()=>preview.wild&&!preview.flight);await p.waitForFunction(()=>preview.scene.getObjectByName('우주 범선')?.visible);
   await p.evaluate(()=>{Object.assign(preview.p,{x:15.2,z:60.2});preview.look(0)});await p.waitForTimeout(200);await walk(16.2,61);await aboard();
   await path();await land('ice','d');await walk(4.6,11.6);await aboard();
   await path();await land('dock','a');
   assert.deepEqual(await p.evaluate(()=>preview.book.cleared),['balance','water'],'오르내리며 구슬을 잃었다');console.log('선체가 칠한 점',painted_.join(' '));
   await p.keyboard.down('w');await p.waitForTimeout(500);await p.keyboard.up('w');assert(await p.evaluate(()=>preview.p.z)<97,'내린 뒤 걸을 수 있다');
   assert.deepEqual(p.errors,[]);console.log('PASS 승선: 오르기, 구슬 선반, 갑판에서 이어 하기, 몰아서 별들판, 빙하, 나루로');await p.context().close();
 }
 if(!part||part==='board'){
   // 나루에서 시작하는 장은 화면이 열릴 때 이미 범선이 곁에 있어야 한다.
   const page=await (await browser.newContext()).newPage();await page.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
   await page.goto(base+'/?chapter=4&audit');await page.waitForFunction(()=>window.preview&&document.querySelector('#load')?.hidden);
   assert(await page.evaluate(()=>preview.scene.getObjectByName('우주 범선')?.visible),'나루에서 시작했는데 범선이 없다');console.log('PASS 나루에서 시작해도 범선이 있다');
 }
 }finally{await require('./end-play.cjs')(browser)}
})().catch(e=>{console.error('FAIL',e.stack);process.exitCode=1});
