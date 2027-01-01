// Exercise the real map, journal, route selection and persisted states. Read the map and journal, do not play a user save.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {session,spring}=require('../../../tools/journey-fixture.cjs'),{chromium}=require('playwright');
const out=fs.mkdtempSync(path.resolve('tmp','awakening-map-'));
console.log(out);
(async()=>{
 const errors=[],visits=[],cleared=['balance','shadow'],purified=['balance'];
 const record={cleared,purified,errors,views:[]};
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{
  const p=await session(browser,{seed:{...spring,stirred:cleared,purified},cleared,errors,visits,touch:true});
  try{
   await p.emulateMedia({reducedMotion:'reduce'});
   await p.waitForFunction(()=>!preview.film&&!preview.flight&&document.getElementById('journal').offsetWidth>0);
   await p.keyboard.press('m');
   await p.waitForFunction(()=>document.getElementById('note').open&&document.querySelectorAll('#ink .stamp').length>=6);
   await p.evaluate(()=>document.fonts.ready);
   record.journal=await p.locator('#story').textContent().then(txt=>txt.match(/여신의 답장\s*\d\s*\/\s*6/)?.[0]);
   assert.match(record.journal,/1/);
   record.heading=await p.locator('#orbs').textContent();
   record.stamps=await p.evaluate(()=>[...document.querySelectorAll('#ink .stamp')].map((el,i)=>{
      const row=document.querySelector('#destinations').children[i];
      return {id:el.dataset.gate,label:el.title,row:row.innerText,icon:el.querySelector('svg path').getAttribute('d'),classes:el.className};
   }));
   assert.match(record.heading,/구슬 2\/6\s*정화 1\/6/);
   assert.match(record.stamps[2].label,/정화 완료/);
   assert.match(record.stamps[3].label,/정화 남음/);
   assert.notEqual(record.stamps[2].icon,record.stamps[3].icon);
   assert.match(record.stamps[3].row,/수첩/);
   assert.match(record.stamps[7].label,/다섯/);
   for(const [width,height] of [[1280,720],[1024,768],[768,1024],[390,844],[844,390],[320,568],[640,360],[512,384],[384,512],[422,195]]){
      await p.setViewportSize({width,height});
      await p.waitForTimeout(160);
      await p.locator('#ink [data-gate="balance"]').focus();
      await p.locator('#ink [data-gate="shadow"]').focus();
      await p.evaluate(()=>document.getElementById('mapPaper').scrollIntoView({block:'center',behavior:'instant'}));
      await p.waitForTimeout(100);
      await p.screenshot({path:path.join(out,'map-'+width+'.jpg'),quality:94});
      await p.evaluate(()=>{
         const target=innerHeight<481?document.querySelector('#destinations').children[2]:document.getElementById('orbs');
         target.scrollIntoView({block:'start',behavior:'instant'});
      });
      await p.waitForTimeout(150);
      await p.screenshot({path:path.join(out,'list-'+width+'.jpg'),quality:94});
      const row=await p.evaluate(()=>{
        const grid=document.querySelector('#destinations');
        return {width:innerWidth,height:innerHeight,readout:document.getElementById('here').textContent,
          smallTargets:[...document.querySelectorAll('#ink button,#destinations button')].filter(b=>b.offsetWidth<44||b.offsetHeight<44).length,
          statuses:[...grid.querySelectorAll('.status')].map(s=>s.innerText),
          outside:[...grid.querySelectorAll('button')].filter(b=>b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().height<44).map(b=>b.innerText),
          overflow:grid.scrollWidth-grid.clientWidth};
      });
      record.views.push(row);
      assert.equal(row.smallTargets,0);
      assert.equal(row.overflow,0);
      assert.deepEqual(row.outside,[]);
      assert.deepEqual(row.statuses,['여신 정화 완료','구슬 획득 · 정화 남음']);
      assert.match(row.readout,/정화 남음/);
   }
   await p.setViewportSize({width:390,height:844});
   await p.locator('#ink [data-gate="shadow"]').tap();
   await p.waitForFunction(()=>!document.getElementById('note').open);
   await p.keyboard.press('m');
   await p.waitForSelector('#ink [data-gate="shadow"][aria-pressed="true"]');
   await p.locator('#ink [data-gate="shadow"]').focus();
   assert.match(await p.locator('#here').textContent(),/정화 남음 · 안내 끄기/);
   await p.locator('#destinations button').nth(3).tap();
   await p.waitForFunction(()=>!document.getElementById('note').open);
   record.counterMocked=!!visits.length;
   assert.deepEqual(errors,[]);
   console.log(record.journal,record.heading,record.stamps.slice(2,4).map(s=>[s.label,s.row]),record.views.map(s=>s.overflow));
  }finally{await p.context().close()}
 }finally{
   fs.writeFileSync(path.join(out,'map.json'),JSON.stringify(record,null,2)+'\n');
   await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
