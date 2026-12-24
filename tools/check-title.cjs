// 첫 화면과 두 땅의 이음매. AUDIT_URL에 띄운 게임을 브라우저로 본다.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 const p=await browser.newPage({viewport:{width:1024,height:768}});p.setDefaultTimeout(45000);
 await p.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await p.goto(process.env.AUDIT_URL+'/?chapter=4&audit',{waitUntil:'commit'});
 await p.waitForFunction(()=>document.querySelector('#load img')?.naturalWidth>1000);
 const box=await p.locator('#load .logo').boundingBox();
 assert(box.width>200&&box.x>=0&&box.x+box.width<=1024,'제목이 화면 안에 있어야 한다');
 await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
 await p.waitForFunction(()=>getComputedStyle(document.querySelector('#load')).visibility==='hidden',null,{timeout:8000}).catch(()=>assert.fail('첫 그림이 걷혀야 한다'));
 const seen=(sign,shore)=>p.evaluate(([sign,shore])=>{
   const shown=n=>{let o=preview.scene.getObjectByName(n);if(!o)return false;for(;o;o=o.parent)if(!o.visible)return false;return true};
   return [shown(sign+' 이름표'),shown('바다 건너 '+shore)&&preview.scene.getObjectByName('바다 건너 '+shore).children[0]?.material.map.image.width>1000];
 },[sign,shore]);
 assert.deepEqual(await seen('별들판','별들판'),[true,true],'나루에서 별들판의 이름표와 섬이 보여야 한다');
 await p.evaluate(()=>{for(const f of preview.combat.foes)f.dead=true;Object.assign(preview.p,{x:-3,z:92.5,y:1.8,vx:0,vz:0})});
 // 널판을 걸어 올라 갑판에서 배를 띄운다.
 const offer=text=>p.waitForFunction(text=>!document.querySelector('#use').hidden&&document.querySelector('#use').textContent.includes(text),text);
 await p.keyboard.down('a');await offer('배 띄우기');await p.keyboard.up('a');
 const filming=()=>p.waitForFunction(()=>document.body.classList.contains('filming'));
 await p.keyboard.press('e');await filming();
 await p.waitForFunction(()=>preview.film?.t>3.5&&preview.scene.getObjectByName('별돛 우편배').position.y>5);
 await p.waitForFunction(()=>preview.wild&&!preview.flight);
 assert.deepEqual(await seen('별돛나루','별돛나루'),[true,true],'별들판에서 돌아갈 나루의 이름표와 해안이 보여야 한다');
 await p.evaluate(()=>{Object.assign(preview.p,{x:-1,z:60.5,vx:0,vz:0});preview.look(Math.PI)});
 await p.keyboard.down('w');await offer('배 타고');await p.keyboard.up('w');
 await p.keyboard.press('e');await filming();await p.waitForFunction(()=>!preview.wild&&!document.body.classList.contains('filming'));
 const at=await p.evaluate(()=>[preview.p.x,preview.p.z]);
 assert(Math.hypot(at[0]-1.3,at[1]-93.4)<1,'배에서 내리면 나루에 서 있어야 한다 '+at);
 console.log('PASS 첫 화면 그림·제목, 걷히는 순간, 두 땅의 이름표와 바다 건너 모습, 갑판에서 날아갔다 바닷가에서 돌아오기');
 process.exit(0);
})().catch(e=>{console.error('FAIL',e.message.slice(0,300));process.exit(1)});
