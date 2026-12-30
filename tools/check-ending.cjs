// 종장의 끝: 소포가 별바다의 다른 범선에 닿는가. 실행: node tools/check-ending.cjs [ship|harbour]
// ship은 결말과 그 뒤에 우리 배로 다시 오르기까지, harbour는 범선을 못 받아 나루에서 맺는 길을 본다.
// AUDIT_URL이 없으면 임시 서버를 띄운다. ?chapter=6이라 저장은 읽지도 쓰지도 않는다.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const part=process.argv[2];
async function open(browser,base,blocked){
  const p=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'}),errors=[];p.setDefaultTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  if(blocked)await p.route('**/src/v2/starship.js',r=>r.abort());
  await p.goto(base+'/?chapter=6&audit');await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
  await p.evaluate(()=>{const l=preview.last;l.write('wheel','차가운 것이 도움이 될 때는 언제일까?');l.write('ridge','구름 위는 어떤 냄새일까?')});
  return {p,errors};
}
const send=p=>p.evaluate(()=>{
  const l=preview.last;
  if(l.pages.length<3)l.write(l.blanks(false)[0].id,'작은 사람도 큰 바위를 들 수 있을까?');
  if(!l.bind())throw Error('새 수첩을 묶지 못했다');
  for(let i=0;i<3;i++){
    const g=l.gust();l.blow({...g,y:g.top-1,grounded:false},1/60);
  }
  const point={x:0,y:58,z:89};
  if(!l.release({...point,grounded:false}))throw Error('소포가 아직 손에 남았다');
  preview.launchParcel(point);
});
// 장면을 실제 시각으로 다 기다리지 않고 볼 곳 바로 앞으로 옮긴다. 별바다로 넘어가는 순간(14초)은 건너뛰지 않는다.
const at=async(p,t)=>{await p.evaluate(t=>{preview.film.t=t-.15},t);await p.waitForFunction(t=>preview.film.t>=t,t)};
// 그 물건이 화면의 몇 %를 차지하는가. 보이기 표시가 아니라 뺀 그림과 견준다.
// Pin the film sample inside the same browser task as readPixels. Reading
// the previous character image can exceed the 100 ms to ignition.
const share=(p,what,t)=>p.evaluate(([what,t])=>{
  const {renderer:r,camera:cam,faraway}=preview,s=faraway.scene,g=r.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,root=s.getObjectByName('다음 여행자의 배');
  faraway.other(t-14,0,preview.film.page);
  const o=what==='불씨'?root.children.find(c=>c.isSprite):root.children.find(c=>c.isGroup),was=o.visible;
  const take=on=>{o.visible=on&&was;r.render(s,cam);const a=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);return a},a=take(false),b=take(true);o.visible=was;
  let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>40)n++;return 100*n/(w*h);
},[what,t]);
const line=p=>p.locator('#line').innerText();
async function finish(p){
  await at(p,33.7);assert.equal(await p.locator('#card').isVisible(),true,'끝 카드가 안 뜬다');
  await p.locator('#stay').click();await p.waitForFunction(()=>!preview.film);
  assert.equal(await p.evaluate(()=>preview.p.z),94,'소포를 보내고 나루에 선다');
}
async function ship(browser,base){
  const {p,errors}=await open(browser,base);
  // 마지막 장을 적는 대화창이 떠 있는 동안 배를 준비한다. 늦으면 넘어가는 순간 화면이 멎는다.
  await p.evaluate(()=>{const s=preview.last.blanks(false)[0];Object.assign(preview.p,{x:s.x,z:s.z,y:s.y+.1,vx:0,vz:0})});
  await p.waitForFunction(()=>document.querySelector('#use').textContent.includes('새 수첩'));await p.keyboard.press('e');
  await p.waitForFunction(()=>document.querySelector('#chat').open&&!!preview.faraway);await p.keyboard.press('Escape');
  await send(p);await at(p,13.6);await p.waitForFunction(()=>preview.film.t>14.2);
  assert.equal(await p.evaluate(()=>preview.film.far),true,'별바다로 넘어가지 않는다');
  assert.match(await line(p),/엔진이 꺼진 범선/);
  for(const [name,width,height] of [['가로',1280,720],['세로',390,844]]){
    await p.setViewportSize({width,height});
    for(const [t,what] of [[21,'난간'],[26,'읽기'],[30,'엔진']]){
      await at(p,t);const n=await share(p,'아이',t);console.log(name,what,'아이',n.toFixed(2)+'%');
      assert(n>.35,name+' 화면의 '+what+' 장면에서 아이가 '+n.toFixed(2)+'%만 보인다');
    }
    assert.equal(await share(p,'불씨',30),0,'엔진을 보기도 전에 불이 켜져 있다');
    assert.equal(await share(p,'불씨',30.099),0,'예정된 점화 시점보다 이르다');
    await at(p,31.5);const n=await share(p,'불씨',31.5);console.log(name,'첫 불씨',n.toFixed(2)+'%');assert(n>.15,name+' 화면에서 첫 불씨가 '+n.toFixed(2)+'%만 보인다');
  }
  await p.setViewportSize({width:1280,height:720});await at(p,21);assert.match(await line(p),/저 빛 아래… 소포가 떠 있어/,'새 여행의 첫 마디와 같아야 한다');
  await at(p,26);assert.match(await line(p),/차가운 것이 도움이/,'내가 처음 적은 물음을 읽어야 한다');
  await finish(p);
  // 같은 배를 빌려 찍었으니 우리 배로 온전히 돌아와야 한다.
  await p.waitForFunction(()=>preview.scene.getObjectByName('우주 범선'));await p.evaluate(()=>Object.assign(preview.p,{x:3.6,z:98.2,y:1.76,vx:0,vz:0}));
  await p.waitForFunction(()=>document.querySelector('#use').textContent.includes('범선에 오르기'));await p.keyboard.press('e');await p.waitForFunction(()=>preview.temple?.ship);
  const own=await p.evaluate(()=>{const s=preview.temple.scene;let coral=0,light=0;s.traverse(o=>{if(o.material?.color?.getHex()===0xffb79a)coral++;if(o.isDirectionalLight)light=o.intensity});return {guest:s.getObjectByName('다음 여행자의 배').visible,coral,light}});
  assert.deepEqual(own,{guest:false,coral:0,light:2.5},'우리 배에 다른 배의 모습이 남았다');
  const angle=await p.evaluate(()=>preview.temple.scene.getObjectByName('TomorrowHand')?.rotation.z);
  assert.equal(angle,-Math.PI/3,'답장을 보낸 내 배의 시계는 한 칸 앞으로 간다');
  assert.deepEqual(errors,[]);console.log('PASS 별바다의 다른 범선에서 맺고 우리 배로 돌아온다');
}
async function harbour(browser,base){
  const {p,errors}=await open(browser,base,true);await send(p);await at(p,13.6);await p.waitForFunction(()=>preview.film.t>14.2);
  assert(!await p.evaluate(()=>preview.film.far));await at(p,17);assert.doesNotMatch(await line(p),/별바다|범선/,'나루인데 별바다라고 말한다');
  await at(p,25);assert.match(await line(p),/차가운 것이 도움이/);await finish(p);
  assert.deepEqual(errors,[]);console.log('PASS 범선을 못 받아도 나루에서 맺는다');
}
(async()=>{
  let server,base=process.env.AUDIT_URL;
  if(!base){server=require('../server/app.cjs').createAppServer({allowReview:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port}
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
  try{if(part!=='harbour')await ship(browser,base);if(part!=='ship')await harbour(browser,base)}
  finally{try{await require('./end-play.cjs')(browser)}finally{server?.close()}}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1});
