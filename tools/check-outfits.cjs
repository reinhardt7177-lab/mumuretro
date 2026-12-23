// 옷 네 벌의 검은 윤곽이 서로 얼마나 겹치는지 게임 카메라가 보는 뒤쪽에서 잰다.
// 색과 장식만 바꿨을 때는 82~92%였다. 켜 둔 서버를 AUDIT_URL로 받는다. 저장은 읽지도 쓰지도 않는다.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=(process.env.AUDIT_URL||'http://127.0.0.1:5524').replace(/\/$/,'');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 const p=await b.newPage({viewport:{width:900,height:600}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await p.goto(base+'/?chapter=6&audit');
 await p.waitForFunction(()=>window.preview&&document.querySelector('#load')?.hidden,null,{timeout:60000});
 const {seen,cloth}=await p.evaluate(async()=>{
   const T=await import('three'),{scene,renderer}=preview,W=160,H=200,seen={},cloth={};
   Object.defineProperty(preview.field,'song',{get:()=>true});
   Object.assign(preview.p,{x:28,z:49,y:3,face:0});
   const target=new T.WebGLRenderTarget(W,H),cam=new T.OrthographicCamera(-1.12,1.12,1.4,-1.4,.1,20);
   const white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});cam.layers.mask=-1;
   let hero;scene.traverse(o=>{if(o.userData.navigator)hero=o});
   const mine=o=>{while(o&&o!==hero)o=o.parent;return !!o};
   for(const o of preview.closet.owned){
     preview.dress(o);await new Promise(r=>setTimeout(r,900));
     const hid=[];scene.traverse(m=>{if((m.isMesh||m.isPoints||m.isLine||m.isSprite)&&m.visible&&!mine(m)){hid.push(m);m.visible=false}});
     const {background,fog}=scene,at=hero.getWorldPosition(new T.Vector3()),f=hero.rotation.y+Math.PI;
     scene.background=scene.fog=null;scene.overrideMaterial=white;at.y+=.9;
     cam.position.set(at.x+Math.sin(f)*6,at.y,at.z+Math.cos(f)*6);cam.lookAt(at);
     renderer.setRenderTarget(target);renderer.setClearColor(0,1);renderer.clear();renderer.render(scene,cam);
     const px=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(target,0,0,W,H,px);
     renderer.setRenderTarget(null);hid.forEach(m=>m.visible=true);Object.assign(scene,{background,fog,overrideMaterial:null});
     seen[o.id]=[...px].filter((_,i)=>i%4===0).map(v=>v>99);
     // 걸친 천이 정말 움직이는가
     const c=hero.getObjectByName('천 '+o.id);
     if(c){const a=[...c.geometry.attributes.position.array];await new Promise(r=>setTimeout(r,400));
       cloth[o.id]=Math.max(...c.geometry.attributes.position.array.map((v,i)=>Math.abs(v-a[i])))}
   }
   return {seen,cloth};
 });
 const ids=Object.keys(seen),said=[];
 assert.equal(ids.length,4,'옷 네 벌이 다 있어야 한다: '+ids);
 for(const [i,a] of ids.entries()){
   assert(seen[a].filter(Boolean).length>1500,a+' 윤곽이 안 찍혔다');
   for(const c of ids.slice(i+1)){
     let both=0,any=0;seen[a].forEach((v,n)=>{both+=v&&seen[c][n];any+=v||seen[c][n]});
     said.push(a+'-'+c+' '+Math.round(both/any*100)+'%');assert(both/any<.75,'윤곽이 너무 닮았다: '+said.at(-1));
   }
 }
 for(const id of ids.slice(1))assert(cloth[id]>.004,id+' 천이 굳어 있다 '+cloth[id]);
 assert.deepEqual(errors,[]);
 console.log('PASS 옷 네 벌의 윤곽 겹침 '+said.join(' · ')+' · 천 셋이 날린다');
 process.exit(0);
})().catch(e=>{console.error(e.message);process.exit(1)});
