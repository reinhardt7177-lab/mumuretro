// Moon moth from its own entry point. Use only input events and observable HUD.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {short,film,encode,effects}=require('./play-film.cjs');
const flags=new Set(process.argv.slice(2)),base=process.env.AUDIT_URL||'http://127.0.0.1:5512';
const [width,height]=(process.env.VIEWPORT||'1280x720').split('x').map(Number);
const out=path.resolve(__dirname,'../tmp/moon-'+Date.now());
const pilot=flags.has('--pilot'),again=flags.has('--again'),diving=flags.has('--dive');
const gamepad=flags.has('--pad');
assert(!(flags.has('--touch')&&gamepad));
const story=flags.has('--story'),chapter=flags.has('--chapter'),mail=story||chapter;
const route=chapter?'chapter=3':story?'':'boss';
const record=flags.has('--record'),touch=flags.has('--touch'),audit=flags.has('--inspect');
async function run(){
 console.log(out);fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 let c,p,finish;
 const errors=[],outputs=[];
 try{
   c=await b.newContext({viewport:{width,height},serviceWorkers:'block',hasTouch:touch,
     deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:flags.has('--reduce')?'reduce':'no-preference'});
   p=await c.newPage();
   const pad=gamepad?await require('./pad-fixture.cjs').virtualPad(p):null;
   const cd=await c.newCDPSession(p),mix=record?await effects(p,out):null;
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))});
   p.on('response',r=>{if(r.url().endsWith('.glb')&&r.ok())outputs.push(r.url().split('/').pop())});
   await p.route('**/counter.js',r=>r.fulfill({body:''}));
   await p.addInitScript(story=>{
     const keys=['mumuplanet.journey.v2','mumuplanet.progress.v1','mumuplanet.progress.v2'];
     if(story){
       const key=keys.shift();
       // A visitor who already delivered the three sheets. Use a fresh profile.
       if(!localStorage.getItem(key)){
         const coast={landed:true,kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,glacier:true,bread:2,
           cleared:[true,true,true],stamped:true,replied:true,sheets:[true,true,true],postcards:['mill'],ternSeal:true};
         localStorage.setItem(key,JSON.stringify({version:1,coast,inside:false,door:null,expedition:null}));
       }
     }
     for(const k of keys)if(!localStorage.getItem(k))localStorage.setItem(k,'test '+k);
     window.intact=()=>keys.every(k=>localStorage.getItem(k)==='test '+k);
     window.traveller=()=>JSON.parse(localStorage.getItem('mumuplanet.journey.v2')).coast;
   },story);
   p.setDefaultTimeout(68000);
   const fallback=flags.has('--fallback');
   if(fallback)for(const f of ['lumira.glb','thaw.glb','lodge.glb','landscape.wasm','lumira-fx.mp3'])
     await p.route('**/'+f,r=>r.fulfill({body:'offline',contentType:'application/octet-stream'}));
   if(flags.has('--late'))for(const file of ['lumira.glb','lodge.glb','thaw.glb'])await p.route('**/'+file,async r=>{
     await new Promise(resolve=>setTimeout(resolve,5900));await r.continue();
   });
   await p.goto(base+'/?'+route+(pilot?'&pilot':'')+(audit?'&audit':''));
   await p.waitForFunction(()=>document.querySelector('#load').hidden);
   await p.waitForTimeout(880);
   const shot=tag=>p.screenshot({path:path.join(out,tag+'.jpg'),quality:94,scale:'css'});
   const pause=ms=>p.waitForTimeout(ms);
   p.setDefaultTimeout(6500);
   const pos={},held=new Map();
   const action={e:'use',q:'frost',g:'gun',j:'strike',i:'spell',l:'bow',u:'art',k:'dodge',
     w:'stick',s:'stick',d:'stick',a:'stick',f:'quest',Space:'leap'};
   async function locate(){
     if(!touch)return;
     Object.assign(pos,await p.evaluate(controls=>Object.fromEntries(Object.entries(controls).map(([k,id],index)=>{
       const r=document.getElementById(id).getBoundingClientRect();
       return [k,{id:index+1,x:r.x+r.width*(k==='d'?.73:k==='a'?.27:.5),y:r.y+r.height*(k==='w'?.254:k==='s'?.716:.5)}];
     })),action));
   }
   async function key(k,down=true){
     if(pad){
       // The trigger, jump and left stick are independent controls.
       if(k==='s'||k==='w')return pad.axes(0,down?(k==='s'?.69:-.81):0);
       return down?pad.down(k.toLowerCase()):pad.up(k.toLowerCase());
     }
     if(!touch)return down?p.keyboard.down(k):p.keyboard.up(k);
     assert(pos[k],k);
     if(down)held.set(k,pos[k]);else held.delete(k);
     await cd.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',
       touchPoints:down?[...held.values()]:[pos[k]]});
   }
   const up=k=>key(k,false);
   const tap=async k=>{await key(k);await up(k)};
   await p.evaluate(async()=>{
     const start=performance.now(),el=id=>document.getElementById(id);
     const d=window.bout={frames:[],events:[],hits:[],active:true,projection:[],contacts:[],air:[],grip:[],awake:[],dives:[],masks:[],blocked:[]};
     const clock=()=>Math.round(performance.now()-start);
     const m=window.preview,a=m?.combat,e=a?.queen,v=m?.camera.position.clone(),u=v?.clone();
     const point=(o,h=0)=>{
       v.set(o.x,o.y+h,o.z).project(m.camera);
       return [Math.round(innerWidth*(1+v.x)/2),Math.round(innerHeight*(1-v.y)/2)];
     };
     const r=x=>Math.round(x*100)/100;
     window.moon=()=>({
       off:el('fight').hidden,mode:el('fight').dataset.timing,class:el('fight').classList,range:parseFloat(el('metres').textContent),
       health:el('enemy').value,tell:el('tell').textContent,frost:el('frost').textContent,hearts:el('hearts').textContent,
       spell:!el('spell').disabled,canWall:!el('frost').disabled,full:!el('art').disabled,goal:el('goal').textContent,
       cut:el('strike').textContent,leap:el('leap').textContent,ready:el('dodge').style.getPropertyValue('--ready')
     });
     for(const n of ['keydown','keyup','pointerdown','pointerup','click'])addEventListener(n,event=>{
       d.hits.push([clock(),n,event.code||event.target.closest('#quest,button,#stick')?.id,moon().tell]);
     },true);
     let last,contact,amber,other,head,flower,wing,barrel,grip,blade;
     const ray=m?new (await import('/vendor/three/build/three.module.js')).Raycaster():null;
     const heldPoint=v?.clone();
     function visibility(t){
       const gun=a.art==='gun',hold=gun?a.arm.holding||a.arm.kick:a.arm.holding==='spell';
       if(!hold||!m.p.gliding||!e.air)return;
       wing??=m.scene.getObjectByName('Windseed');
       if(!wing?.visible)return;
       grip??=m.scene.getObjectByName('활공 손잡이 · 왼손');
       barrel??=m.scene.getObjectByName('FlareBarrel');
       if(!grip||!barrel||!flower)return;
       grip.getWorldPosition(heldPoint);
       const gap=wing.localToWorld(u.set(.48,1.37,.16)).distanceTo(heldPoint);
       if(gun)barrel.localToWorld(u.set(0,0,.65));else flower.getWorldPosition(u);
       const cam=m.camera;
       ray.far=cam.position.distanceTo(u)-.015;
       ray.set(cam.position,v.subVectors(u,cam.position).normalize());
       const hidden=ray.intersectObject(wing,true).length>0;
       d.grip.push([t,gun?'gun':'spell',gap,hidden,...point(u)]);
     }
     const bounds=id=>{const {left,top,right,bottom}=el(id).getBoundingClientRect();return [left,top,right,bottom]};
     function tick(t){
       if(!d.active)return;
       d.frames.push(t);
       const h=moon();
       const row=[h.off?'off':h.mode,h.health,h.class.value,h.tell,h.range,h.hearts,h.frost,h.leap,h.goal];
       if(last!==row.join('|')){
          last=row.join('|');
          d.events.push([clock(),...row,...(m?[r(m.p.y),r(m.p.z),e.mode,r(e.timer),e.phase,e.feathers,
            e.facets,m.blizzard.walls.map(w=>[r(w.x),r(w.z)]),r(m.p.face),e.pattern]:[])]);
       }
       if(m&&a.crowned&&!a.trial){
          const eye=m.scene.getObjectByName('LumiEye');
          if(eye?.visible)d.awake.push([clock(),r(eye.scale.y),...point(eye.getWorldPosition(u)),e.hurt,a.swing,m.p.grounded]);
       }
       if(m&&a.trial){
          const boxes={meter:bounds('meter'),tech:bounds('tech'),stick:bounds('stick'),frost:bounds('frost'),jump:bounds('leap'),quest:bounds('quest'),use:bounds('use')};
          if(JSON.stringify(d.controls)!==JSON.stringify(boxes))d.masks.push([clock(),boxes]);
          d.controls=boxes;
          if(!head){
             head=m.scene.getObjectByName('LumiHead');amber=m.scene.getObjectByName('LumiAmber');other=m.scene.getObjectByName('LumiAmberL');
             flower=m.scene.getObjectByName('여섯잎 별꽃');
          }
          const gem=slot=>slot?.visible?point(slot.getWorldPosition(u)):null;
          const crown=e.air?[gem(amber),gem(other)].filter(Boolean):[];
          const now=clock(),spots=[point(m.p),point(m.p,1.84),gem(head),...crown];
          d.projection.push([now,h.mode,r(m.p.y),...spots]);
          if(!h.off)spots.forEach((xy,index)=>{
            if(!xy)return;
            const [x,y]=xy;
            const reason=x<0||y<0||x>=innerWidth||y>=innerHeight?'screen':
              Object.keys(boxes).find(name=>{
                const [l,t,r,b]=boxes[name];
                return x>l-1&&x<r+1&&y>t-1&&y<b+1;
              });
            if(reason)d.blocked.push([now,index,reason,x,y]);
          });
          visibility(clock());
          if(a.dive){
             if(!blade)blade=m.scene.getObjectByName('달빛검 · 여울');
             if(blade)blade.localToWorld(u.set(.124,0,1.53));
             d.dives.push([now,e.phase,r(a.dive.progress),r(m.p.y),r(m.p.z),r(e.hp),
                m.p.grounded,!!a.dive.landed,!!blade?.visible,blade&&[r(u.x),r(u.y),r(u.z)]]);
          }
          if(a.shot?.last&&a.shot.high&&flower?.visible)d.air.push([clock(),a.shot.art,flower.position.distanceTo(a.shot.last)]);
          if(e.contact&&contact!==e.contact){
             contact=e.contact;
             const g=contact.gem,ray=a.arm.ray;
             const delta=g&&contact.art==='gun'?Math.hypot(ray.x-g.x,ray.y-g.y,ray.z-g.z):null;
             d.contacts.push([clock(),contact.art,contact.amount,contact.linked,g?.side,g?.shattered,delta]);
          }
       }
       requestAnimationFrame(tick);
     }
     requestAnimationFrame(tick);
   });
   async function checkChatStance(){
     if(!audit||pilot)return;
     const pose=await p.evaluate(async()=>{
       let bones;
       preview.scene.traverse(o=>{if(o.userData.sockets)bones=o.userData.navigator.bones});
       const top=preview.camera.position.clone(),foot=top.clone(),heights=[];
       for(let i=0;i<59;i++){
         await new Promise(requestAnimationFrame);
         bones.Head.getWorldPosition(top);bones.RightFoot.getWorldPosition(foot);
         heights.push(top.y-foot.y);
       }
       return [Math.min(...heights),Math.max(...heights)];
     });
     console.log('대화 자세 · 머리와 발의 높이 차',pose);
     assert(pose[0]>.72,'대화 도중 달리기 자세가 계속 돌아감');
   }
   await shot('ready');await locate();
   if(record)await mix.begin();
   if(record||flags.has('--images'))finish=await film(cd,out,width,height);
   if(record)await pause(973);
   if(mail){
     await key('w');
     await p.waitForFunction(()=>{const b=document.querySelector('#use');return !b.hidden&&b.textContent.includes('우체통')},null,{timeout:13200});
     if(!flags.has('--rush')){await up('w');await pause(242);await locate();await shot('letter')}
     await tap('e');await p.locator('#chat[open]').waitFor();
     if(flags.has('--rush'))await up('w');
     await pause(380);await shot('mailbox');await checkChatStance();
     const go=p.getByRole('button',{name:'루미라 깨우러 가기'});
     if(touch)await go.tap();else await tap('e');
     await p.waitForFunction(()=>!document.querySelector('#film').hidden);
     await pause(1420);await shot('nap');
     if(flags.has('--skip')){
       if(touch)await p.locator('#skip').tap();else await tap('e');
     }
   }else await tap('e');
   await p.waitForFunction(()=>!moon().off,null,{timeout:10100});
   await pause(142);await locate();
   const read=()=>p.evaluate(()=>({...moon(),class:moon().class.value}));
   const until=(expression,arg,timeout=6300)=>p.waitForFunction(expression,arg,{timeout});
   const approach=async range=>{
     if((await read()).range<=range)return;
     await key('w');await until(d=>moon().range<=d,range);await up('w');
   };
   async function place(direction){
     await key(direction);await until(()=>moon().canWall&&moon().frost.includes('눈벽'));
     await tap('q');await up(direction);
   }
   async function ride(){
     await place('s');
     await until(()=>moon().tell.includes('오르는 바람'));
     await tap('Space');
     await until(()=>moon().tell.includes('눈높이'));
     await key('g');
     await until(()=>moon().class.contains('marked'));
     await up('g');
     await key('i');await until(()=>moon().class.contains('primed'));await up('i');
     await until(()=>moon().mode==='exposed');
     if(diving){
       await until(()=>moon().cut.includes('낙하'),undefined,1120);
       const start=(await read()).health;
       await tap('j');
       await until(h=>moon().health<h,start,1570);
     }
   }
   async function cut(threshold){
     await approach(3);
     for(let i=0;i<9;i++){
       let h=await read();
       if(h.off||h.health<=threshold||h.mode!=='exposed')return;
       const k=h.full?'u':'j';
       await tap(k);
       await until(b=>moon().off||moon().mode!=='exposed'||moon().health<b,h.health,1770);
     }
   }
   await approach(5);
   await ride();
   if(!flags.has('--opening')){
     await cut(27);
     // Send the retreat before writing to a potentially slow console.
     await key('s');await until(()=>moon().range>=5);await up('s');
     await until(()=>moon().spell);await tap('i');
     await until(()=>moon().tell.includes('들이쉰다'));
     const single=!mail&&(await read()).tell.includes('한 번');
     if(single)await tap('q');else await place('w');
     await until(()=>moon().tell.includes('닿지 않는다'));
     await until(()=>moon().tell.includes('머리 위'));
     // After the storm the shelter breaks. Let its tailwind subside,
     // then take ground again before the next wingbeat.
     const catchUp=flags.has('--catch-up');
     await pause(catchUp?2610:710);
     // The wind can reach a late player on the southern edge. Read the
     // wall prompt too, so we never run headlong into the full wind.
     if(catchUp){
       await until(()=>/Q |LB |↓ \+ 눈벽/.test(moon().tell));
       assert((await read()).range>=8);
     }else{
       await key('w');
       await until(()=>moon().range<=5||/Q |LB |↓ \+ 눈벽/.test(moon().tell));
       await up('w');
     }
     await ride();
     await cut(0);
     if(!mail)await until(()=>moon().goal.includes('별빛 훈장'));
     else{
       await until(()=>!document.querySelector('#film').hidden&&document.querySelector('#line').textContent.includes('눈'));
       await pause(2030);await shot('awake');
       await until(()=>document.querySelector('#line').textContent.includes('루미라')||
          document.querySelector('#speaker').textContent.includes('루미라'));
       await pause(2260);await shot('voice');
       await pause(2230);await shot('spring');
       await until(()=>document.querySelector('#film').hidden,null,10500);
       await shot('return');
       if(story){
         const state=await p.evaluate(()=>traveller());
         assert(state.crowned&&state.ternSeal&&state.replied&&state.stamped&&state.glacier);
         assert.deepEqual(state.postcards,['mill']);
         assert.deepEqual(state.sheets,[true,true,true]);
       }
       await p.evaluate(()=>{bout.storyWon=true});
     }
   }
   await pause(flags.has('--opening')?671:2220);
   const data=await p.evaluate(()=>{bout.active=false;return {...bout,won:bout.storyWon||moon().goal.includes('별빛 훈장'),intact:intact(),preview:!!window.preview}});
   if(record){
     const sound=await mix.end(),heard=sound.starts.filter(e=>e[2]==='moth');
     if(fallback)assert.equal(heard.length,0);
     else for(const at of [.081,2.186,3.537,6.347])assert(heard.some(e=>e[1]===at),'moth cue at '+at);
   }
   const capture=finish&&await finish();finish=null;
   if(pad){
     data.pad=await pad.read();
     const {events,effects}=data.pad;
     assert(!data.hits.some(q=>q[1].startsWith('key')||q[1].startsWith('pointer')));
     assert(events.some(q=>q[1]==='move'));
     for(const id of [0,4,5,7,...diving?[2]:[]])assert(events.some(q=>q[1]===id&&q[2]),'단추 '+id);
     assert(flags.has('--reduce')?!effects.length:effects.length>=4);
     console.log('가상 패드 입력',events.length,'진동 요청',effects.length);
   }
   const pacing=short(data.frames.slice(1).map((x,i)=>x-data.frames[i]));
   fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({...data,pacing,capture,outputs,errors}));
   console.log({won:data.won,pacing,capture,errors});
   await shot('finish');
   assert.equal(data.preview,audit);
   assert(data.intact);
   assert.deepEqual(errors,[]);
   assert(!data.events.filter(s=>s[1]!=='off').some(s=>s[6].includes('♡')),'피격');
   if(touch)assert(!data.hits.some(q=>q[1].startsWith('key')));
   if(!flags.has('--opening'))assert(data.won);
   if(audit){
     assert(data.contacts.filter(x=>x[1]==='gun'&&x[6]===0).length>=3);
     assert(!data.events.some(q=>q[3].includes('swordMark')&&q[3].includes('gathering')));
     assert(data.contacts.some(x=>x[1]==='spell'&&x[3]&&x[5]));
     assert(data.air.length>=3&&data.air.every(x=>x[2]<.0001));
     if(diving)for(const phase of flags.has('--opening')?[1]:[1,2]){
       const line=data.dives.filter(q=>q[1]===phase);
       const flight=line.filter(q=>!q[7]),hit=line.find(q=>q[7]);
       assert(flight.length>=4&&hit,'낙하 궤적과 착지');
       assert(flight.every(q=>!q[6]&&q[5]===flight[0][5]));
       assert.equal(hit[3],1.5);assert(hit[6]);assert.equal(flight[0][5]-hit[5],5);
       if(!pilot){
         assert(hit[8],'검 표시');
         assert(line.filter(q=>q[8]).every(q=>q[9][1]>=1.49),'마무리 때 검 끝이 눈을 뚫었다');
       }
     }
     if(!fallback){
       assert(data.projection.some(x=>x[5]));
       if(!flags.has('--opening')){
         assert(data.awake.some(x=>x[1]>.96),'루미라의 눈');
         assert.deepEqual(data.awake.at(-1)?.slice(4),[0,0,true],'끝 동작과 착지');
       }
     }
     assert.deepEqual(data.blocked.slice(0,3),[],'주인공·보석·루미라가 가려짐');
     if(!pilot&&!fallback){
       assert(data.grip.some(x=>x[1]==='spell'));
       assert(data.grip.some(x=>x[1]==='gun'));
     }
     assert(data.grip.every(([t,k,gap,hidden])=>gap<.00001&&!hidden),'활공 손잡이 또는 무기 가림');
   }
   if(story&&!flags.has('--opening')){
     p.setDefaultTimeout(68000);
     await p.reload();await p.waitForFunction(()=>document.querySelector('#load').hidden);
     assert(await p.evaluate(()=>intact()&&traveller().crowned&&traveller().ternSeal));
     if(audit)assert(await p.evaluate(()=>preview.combat.crowned&&preview.combat.ternSeal&&preview.ice&&!preview.combat.trial));
     await pause(740);await locate();
     await key('w');
     await p.waitForFunction(()=>{const b=document.querySelector('#use');return !b.hidden&&b.textContent.includes('우체통')},null,{timeout:12800});
     await up('w');await locate();await tap('e');
     await p.getByRole('button',{name:'그날을 떠올리기'}).waitFor({timeout:4300});
     await pause(380);await shot('revisited');await checkChatStance();
     assert.deepEqual(errors,[]);
   }
   if(again&&!mail){
     await locate();await tap('e');await until(()=>!moon().off);
     await until(()=>moon().tell.includes('보석')&&moon().health===54);
     if(audit)assert(await p.evaluate(()=>{
       const {scene,combat:a}=preview,e=a.queen,eye=scene.getObjectByName('LumiEye');
       return a.trial&&!e.calm&&!e.dead&&e.feathers===2&&!e.facets&&!a.arm.holding&&!eye?.visible;
     }),'다시 도전할 때 잠든 나비와 새 보석 복원');
     await shot('again');
   }
   console.log('PASS 루미라 · '+(pad?'가상 패드':touch?'터치':'키보드')+' · 활공 · 보석 · 연계 · 저장 격리');
 }catch(error){
   const data=await p?.evaluate(()=>window.bout).catch(()=>{});
   if(data){
     fs.writeFileSync(path.join(out,'diagnostic.json'),JSON.stringify({...data,errors}));
     console.error(data.events.slice(-4),data.hits.slice(-5),errors);
   }
   if(finish)await finish().catch(()=>{});
   await p?.screenshot({path:path.join(out,'failure.jpg'),quality:91,scale:'css'}).catch(()=>{});
   throw error;
 }finally{try{await c?.close()}finally{await b.close()}}
 if(record)encode(out,'moon',true);
}
run().catch(error=>{console.error(error);process.exitCode=1});
