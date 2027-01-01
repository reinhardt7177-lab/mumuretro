// Stand on the five actual footprints recorded by shore-play, long after
// the original letter. No new approach positions or answer triggers are injected.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {session,story,ids,key,classic,trail}=require('../../../tools/journey-fixture.cjs');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-feathers-'));console.log(out);
const run=JSON.parse(fs.readFileSync(path.join(__dirname,'play','shore-final.json'),'utf8'));
const questions={
 balance:'받침돌을 멀리 밀면 이 바위도 들릴까?',
 shadow:'새가 지나갈 때에도 돌은 빛날까?',
 sift:'검은 돌에 붙은 쇳조각들은 어디서 왔을까?',
 water:'연꽃 위에 앉으면 물 아래의 소리가 들릴까?',
 fire:'물길을 열면 저 별도 사라질까?'
};
const evidence={errors:[],routes:[]};
(async()=>{
 const errors=evidence.errors,visits=[];
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
 try{
  for(const group of [[],['fire','sift','water'],['shadow','balance']]){
   const row={group,spots:[]};evidence.routes.push(row);
   const erased=group.length?Object.keys(questions):[];
   const p=await session(browser,{seed:{...story,rest:'ridge',last:{pages:[]},erased,clockSeen:true},cleared:ids,errors,visits});
   const shot=name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:92});
   const wait=(fn,arg=null,timeout=17000)=>p.waitForFunction(fn,arg,{timeout});
   const pick=name=>p.locator('#answers').getByText(name,{exact:true}).click({timeout:14000});
   const check=async()=>{
     const state=await p.evaluate(key=>({pages:preview.last.pages,stored:JSON.parse(localStorage.getItem(key)).coast.last.pages}),key);
     assert.deepEqual(state.pages,row.spots);assert.deepEqual(state.stored,row.spots);
   };
   try{
     await wait(()=>preview.last.on&&!preview.film&&preview.p.grounded);
     const open=()=>p.evaluate(()=>[...preview.last.blanks(false),...preview.last.blanks(true)].map(s=>s.id));
     row.initial=await open();
     assert.deepEqual(row.initial.filter(k=>Object.hasOwn(questions,k)).sort(),erased.slice().sort());
     if(!group.length)assert.ok(row.initial.length>=3);
     const notes=async name=>{
       await p.keyboard.press('n');await wait(()=>document.getElementById('note').open);
       const text=await p.locator('#leads').innerText(),guide=await p.locator('#song').textContent();
       if(name){
         await p.locator('#leads').evaluate(el=>el.scrollIntoView({block:'center'}));
         await p.waitForTimeout(410);
         await shot(name);
       }
       await p.keyboard.press('Escape');await wait(()=>!document.getElementById('note').open);
       return {text,guide};
     };
     row.journal=await notes(group[0]==='fire'?'feathers':null);
     if(group.length)assert.match(row.journal.text,/흰 깃이 남은 곳/);
     else{
       assert.doesNotMatch(row.journal.guide+row.journal.text,/흰 깃/);
       assert.match(row.journal.guide,/세 곳/);
     }
     for(const id of group){
       const last=run.steps.find(q=>q.name===id+'-chest');
       assert.ok(last?.grounded&&last.action===id&&last.found.indexOf(id)<0);
       const {x,y,z,yaw,face}=last;
       await p.evaluate(({x,y,z,yaw,face})=>{
         Object.assign(preview.p,{x,y,z,face,vx:0,vy:0,vz:0,grounded:true,swim:false,gliding:false});preview.look(yaw);
       },{x,y,z,yaw,face});
       await wait(id=>preview.last.near(preview.p,false)?.at===id&&document.getElementById('use').textContent.includes('새 수첩'),id);
       await shot(id+'-revisit');
       await p.keyboard.press('e');await wait(()=>document.getElementById('chat').open);
       await pick('내 말로 적기');
       const input=p.getByRole('textbox',{name:'다음 여행자에게 남길 물음'});
       const text=questions[id];await input.fill(text);await pick('다 적었다');
       assert.ok((await p.locator('#words').textContent()).includes(text));
       await shot(id+'-written');await pick('이대로 남기기');
       await wait(n=>preview.last.pages.length===n&&!document.getElementById('chat').open,row.spots.length+1);
       row.spots.push({at:id,text});await check();
       assert.ok(!(await open()).includes(id));
     }
     if(group.length){
       row.updated=await notes(group.length===2?'remaining':null);
       if(group.length===3){assert.match(row.updated.guide,/루미라/);assert.equal((await open()).length,0)}
       if(group.length===2){
         assert.doesNotMatch(row.updated.text,/고갯마루 해시계|풀밭의 저울대|소리를 잃은 종|선착장|돌계단/);
         for(const label of ['다시 울리는 종','연꽃 기둥 꼭대기','돌문 안쪽 제단'])assert.ok(row.updated.text.includes(label));
       }
       await p.reload({waitUntil:'domcontentloaded'});
       await wait(()=>window.preview&&!preview.flight&&!preview.film&&document.querySelector('#load').hidden,null,150000);
       await check();
       assert.equal(await p.evaluate(()=>preview.last.waiting),group.length===3);
       row.restored=true;
     }
     assert.deepEqual(await p.evaluate(([c,t])=>[localStorage.getItem(c),sessionStorage.getItem(t)],[classic,trail]),['preserve me','keep me']);
     assert.deepEqual(errors,[]);
     console.log('PASS ·',group.length?group.join(' '):'no letters',row.initial.length,'initial spots,',row.spots.length,'questions');
   }catch(e){await shot('error').catch(()=>{});throw e}
   finally{await p.context().close()}
  }
 }finally{
   fs.writeFileSync(path.join(out,'feathers.json'),JSON.stringify(evidence,null,2)+'\n');
   await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
