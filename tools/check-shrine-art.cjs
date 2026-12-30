// 사당 안의 그림: 쌓은 돌 벽이 정말 그려지는가, 안내판과 이름표를 읽을 수 있는가, 지나온 문이 앞을 가리지 않는가.
// 그림자·불·균형은 재질마다 새긴 무늬(달무늬 막, 불꽃 띠, 바닥 상감)의 빛깔이 화면에 정말 나오는지 센다.
// 예: AUDIT_URL=http://127.0.0.1:5500 node tools/check-shrine-art.cjs sift   (사당을 안 적으면 모두. 저장은 건드리지 않는다)
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const all={balance:'0,4.4',water:'0,-17.6',sift:'0,-11.6',strata:'0,4.4',shadow:'0,-18.6',fire:'-24,6'},only=process.argv[2];assert(!only||all[only],'사당: '+Object.keys(all).join(' '));
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});try{
 for(const id of only?[only]:Object.keys(all)){
  const errors=[],p=await(await b.newContext({viewport:{width:1280,height:720}})).newPage();p.setDefaultTimeout(+process.env.WAIT||45000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/shader|program/i.test(m.text()))errors.push(m.text().slice(0,300))});
  await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await p.goto((process.env.AUDIT_URL||'http://127.0.0.1:5500')+'/?chapter=4&audit');await p.waitForFunction(()=>window.preview&&document.querySelector('#load')?.hidden);
  await p.evaluate(id=>{preview.visit(id)},id);await p.waitForFunction(()=>preview.temple?.room);
  await p.evaluate(at=>{const [x,z]=at.split(',').map(Number);preview.temple.actor.setAt(x,z,-1);if(x)preview.look(1.2)},all[id]);await p.waitForTimeout(1600);
  const seen=await p.evaluate(()=>{
   const r=preview.renderer,g=r.getContext(),{scene,room}=preview.temple,w=g.drawingBufferWidth,h=g.drawingBufferHeight,cam=preview.camera;
   const take=()=>{r.render(scene,cam);const a=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);return a};
   const apart=(a,b,y1=h)=>{let n=0;for(let i=0;i<w*y1*4;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)n++;return n/(w*y1)};
   const kinds={masonry:[],cliff:[],gate:[]};scene.traverse(o=>{if(!o.isMesh)return;const k=[o.material].flat()[0]?.customProgramCacheKey?.();if(/^temple-masonry/.test(k))kinds.masonry.push(o);if(/^temple-cliff/.test(k))kinds.cliff.push(o);if(/^temple-gate/.test(k))kinds.gate.push(o)});
   const now=take();
   // 무늬를 그린 물체만 껐을 때 달라지는 자리에서 그 무늬의 빛깔을 센다.
   const tint=(pick,is)=>{const on=[];scene.traverse(o=>{if(o.isMesh&&o.visible&&pick(o,[o.material].flat()[0]?.customProgramCacheKey?.()||''))on.push(o)});
    for(const o of on)o.visible=false;const off=take();for(const o of on)o.visible=true;let all=0,hit=0;
    for(let i=0;i<w*h*4;i+=4)if(Math.abs(now[i]-off[i])+Math.abs(now[i+1]-off[i+1])+Math.abs(now[i+2]-off[i+2])>24){all++;if(is(now[i],now[i+1],now[i+2]))hit++}
    return {things:on.length,seen:all/(w*h),mark:all?hit/all:0}};
   const id=room.spec.id,mark=id==='shadow'?tint((o,k)=>/^veil/.test(k),(r,g,b)=>g>195&&b>215&&b>r):id==='fire'?tint((o,k)=>/firewall/.test(k),(r,g,b)=>r>165&&g<135&&b<90&&r-b>100):id==='balance'?tint((o,k)=>/paving/.test(k),(r,g,b)=>g-r>30&&b-r>20):null;
   // 벽의 띠 무늬 색을 잠깐 바꿔 달라지는 만큼이 돌 무늬가 그려진 만큼이다.
   const band=room.mood.band,keep=band?.getHex();band?.setRGB(1,0,1);const bare=take();band?.setHex(keep);
   // 지나온 문: 화면 아래 3분의 1은 카메라와 주인공 사이다.
   // 문이 바닥에 드리운 그림자는 가림이 아니므로 두 그림 모두에서 뺀다.
   const cast=kinds.gate.map(o=>o.castShadow);for(const o of kinds.gate)o.castShadow=false;const shut=take();
   for(const o of kinds.gate)o.visible=false;const open=take();kinds.gate.forEach((o,i)=>{o.visible=true;o.castShadow=cast[i]});
   const boards=[],dig=(q,depth)=>{if(!q||typeof q!=='object'||q.isObject3D||depth>3)return;if(q.usePlaque){if(q.metrics&&!boards.includes(q.metrics))boards.push(q.metrics);return}for(const v of Object.values(q))dig(v,depth+1)};for(const [key,v] of Object.entries(room))if(key!=='scene')dig(v,1);
   return {mark,stone:apart(now,bare),stones:kinds.masonry.length,layers:kinds.cliff.length,gate:apart(shut,open,Math.round(h/3)),gates:kinds.gate.length,boards:boards.map(m=>({body:m.body,font:m.font,fits:m.fits,lines:m.lines}))};
  });
  assert.deepEqual(errors,[],id+' 오류');
  if(id==='strata')assert(seen.layers>=6,'층이 그려진 바위가 '+seen.layers+'개뿐이다');
  if(id==='balance'||id==='water')assert(seen.stone>.015,id+' 쌓은 돌이 화면의 '+(seen.stone*100).toFixed(1)+'%뿐이다');
  if(id==='sift'){assert(seen.gates>0,'문 재질을 못 찾는다');assert(seen.gate<.03,'지나온 문이 화면 아래의 '+(seen.gate*100).toFixed(1)+'%를 가린다')}
  if(seen.mark){const need={shadow:.05,fire:.012,balance:.02}[id];assert(seen.mark.things&&seen.mark.seen>.003&&seen.mark.mark>need,id+' 새긴 무늬가 안 보인다: '+JSON.stringify(seen.mark))}
  for(const m of seen.boards){assert(m.fits&&m.font>=44,'안내판 글씨가 작거나 넘친다: '+JSON.stringify(m));assert.equal(m.lines.join(' ').replace(/\s+/g,' '),m.body.replace(/\s+/g,' '),'안내판이 낱말 가운데서 끊긴다')}
  console.log('PASS '+id+': '+(seen.mark?'새긴 무늬 '+(seen.mark.mark*100).toFixed(1)+'%, ':'')+'띠 무늬 '+(seen.stone*100).toFixed(1)+'%, 돌 '+seen.stones+'개, 층진 바위 '+seen.layers+'개, 문 가림 '+(seen.gate*100).toFixed(1)+'%, 안내판 '+seen.boards.length+'장'+(seen.boards.length?' 가장 작은 글씨 '+Math.min(...seen.boards.map(m=>m.font)):''));
  await p.close();
 }}finally{await b.close()}
})().catch(e=>{console.log('FAIL '+e.message.slice(0,500));process.exitCode=1});
