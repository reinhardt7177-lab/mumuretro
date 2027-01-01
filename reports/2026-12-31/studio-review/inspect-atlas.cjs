// Snapshot for the design discussion. Read the map and journal, do not play a user save.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {session,spring}=require('../../../tools/journey-fixture.cjs'),{chromium}=require('playwright');
const out=fs.mkdtempSync(path.resolve('tmp','moon-map-'));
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
   for(const [width,height] of [[1280,720],[390,844],[844,390]]){
     await p.setViewportSize({width,height});
     await p.waitForTimeout(250);
     await p.locator('#ink [data-gate="shadow"]').focus();
     await p.waitForTimeout(100);
     const label=await p.locator('#here').textContent();
     await p.screenshot({path:path.join(out,'map-'+width+'.jpg'),quality:93});
     await p.evaluate(()=>document.querySelector('#destinations').children[3].scrollIntoView({block:'center',behavior:'instant'}));
     await p.waitForTimeout(220);
     await p.screenshot({path:path.join(out,'list-'+width+'.jpg'),quality:93});
     const view=await p.evaluate(()=>{
       const el=document.querySelector('#destinations'),buttons=[...el.children];
       const bounds=buttons.map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]});
       return {size:[innerWidth,innerHeight],overflow:el.scrollWidth-el.clientWidth,bounds};
     });
     record.views.push({...view,label});
   }
   // Keep the proposed presentation visibly separate from captured gameplay.
   await p.evaluate(proposeAtlas,{cleared,purified});
   record.proposal=[];
   for(const [width,height] of [[1280,720],[1024,768],[768,1024],[390,844],[844,390],[320,568]]){
      await p.setViewportSize({width,height});
      await p.waitForTimeout(160);
      await p.locator('#ink [data-gate="balance"]').focus();
      await p.locator('#ink [data-gate="shadow"]').focus();
      await p.evaluate(()=>document.getElementById('mapPaper').scrollIntoView({block:'center',behavior:'instant'}));
      await p.waitForTimeout(100);
      await p.screenshot({path:path.join(out,'proposal-map-'+width+'.jpg'),quality:94});
      await p.evaluate(()=>{
         const target=innerHeight<481?document.querySelector('#destinations').children[2]:document.getElementById('orbs');
         target.scrollIntoView({block:'start',behavior:'instant'});
      });
      await p.waitForTimeout(150);
      await p.screenshot({path:path.join(out,'proposal-list-'+width+'.jpg'),quality:94});
      const row=await p.evaluate(()=>{
        const grid=document.querySelector('#destinations');
        return {width:innerWidth,height:innerHeight,readout:document.getElementById('here').textContent,
          statuses:[...grid.querySelectorAll('.status')].map(s=>s.innerText),
          outside:[...grid.querySelectorAll('button')].filter(b=>b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().height<44).map(b=>b.innerText),
          overflow:grid.scrollWidth-grid.clientWidth};
      });
      record.proposal.push(row);
      assert.equal(row.overflow,0);
      assert.deepEqual(row.outside,[]);
      assert.deepEqual(row.statuses,['여신 정화 완료','구슬 획득 · 정화 남음']);
      assert.match(row.readout,/정화 남음/);
   }
   record.counterMocked=!!visits.length;
   assert.deepEqual(errors,[]);
   console.log(record.journal,record.heading,record.stamps.slice(2,4).map(s=>[s.label,s.row]),record.views.map(s=>s.overflow));
  }finally{await p.context().close()}
 }finally{
   fs.writeFileSync(path.join(out,'map.json'),JSON.stringify(record,null,2)+'\n');
   await require('../../../tools/end-play.cjs')(browser);
 }
})().catch(e=>{console.error(e);process.exitCode=1});

// Design study only. This function runs inside the disposable browser after
// collecting the untouched journal. No live game imports or writes to storage.
function proposeAtlas({cleared,purified}){
 const by=id=>document.getElementById(id);
 const style=document.createElement('style');
 style.textContent=`
 #atlas #orbs{display:flex;align-items:center;gap:4px 12px;flex-wrap:wrap}
 #orbs .count{display:inline-flex;align-items:center;gap:3px;font-weight:700;font-size:16px;font-family:inherit}
 #ink .stamp.reread i{background:#1d4452;color:#fef0bd}
 #ink .stamp.reread:is(.hot,:focus-visible) i{background:#155363;box-shadow:0 0 0 2px #fff1be,0 0 0 4px #593121}
 #ink .stamp.reread:focus:not(:focus-visible){outline:none}
 #ink .stamp .glyph{position:absolute;right:0;bottom:0;filter:drop-shadow(0 1px 1px #020c23);pointer-events:none}
 svg.glyph{display:inline-block;width:21px;height:21px;flex:none;vertical-align:middle}
 #atlas #destinations button.milestone{grid-template-columns:26px minmax(0,1fr);padding-block:8px}
 #atlas #destinations .milestone>svg{width:24px;height:24px}
 #destinations button.milestone strong{display:block;text-align:left;font-size:16px}
 #destinations button.milestone strong small{white-space:nowrap;font-weight:500}
 #destinations .milestone .status{display:flex;align-items:center;gap:4px;font-weight:700;line-height:1.35;grid-column:2;min-width:0}
 #destinations .milestone .status svg{height:18px;width:18px}
 #pages #atlas .milestone .place{color:#6e4727;font-size:14px}
 #pages #atlas .milestone:is(.hot,:hover,:focus-visible) .place{color:#ffe8be}
 #destinations .milestone{row-gap:2px}
 @media(max-width:360px){#atlas #orbs{column-gap:6px}#orbs .count{font-size:15px}}
 `;
 document.head.append(style);
 function emblem(released){
   const svg=released?`<path d="M11 19 13 19 14 15 Q22 15 23 5Q19 7 14 7L12 4 10 7Q5 7 1 5Q2 15 10 15Z" fill="#ffd36d"/>
     <path d="M3 9 8 11M21 9 16 11" stroke-width="1.3"/><path d="M12 6 15.5 11 12 17 8.5 11Z" fill="#fff2a7"/>`:
     `<path d="M12 2 17 7 12 11 7 7Z" fill="#ffde81"/><circle cx="12" cy="13" r="8" fill="#57dce9"/>
      <path d="M5 13 Q11 21 18 11 Q19 19 12 20 Q6 19 5 13" stroke="none" fill="#108898"/>
      <ellipse cx="10" cy="10" rx="2.5" ry="2" fill="white" stroke="none"/>`;
   return '<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#183340" stroke-width="1.6" stroke-linejoin="round">'+svg+'</svg>';
 }
 by('orbs').innerHTML='행성 지도<span class="count">'+emblem(false)+'구슬 '+cleared.length+'/6</span><span class="count">'+emblem(true)+'정화 '+purified.length+'/6</span>';
 for(const [index,el] of [...document.querySelectorAll('#ink .stamp')].entries()){
    const id=el.dataset.gate;
    if(!cleared.includes(id))continue;
    const row=by('destinations').children[index];
    const released=purified.includes(id),label=released?'여신 정화 완료':'구슬 획득 · 정화 남음';
    const title=row.querySelector('strong');
    title.firstChild.textContent=title.firstChild.textContent.replace('✓ ','');
    el.title=title.firstChild.textContent.trim()+' · '+label;
    el.setAttribute('aria-label',el.title);
    el.classList.add('reread');
    el.querySelector('i').replaceChildren(row.querySelector('svg').cloneNode(true));
    el.insertAdjacentHTML('beforeend',emblem(released));
    row.classList.add('milestone');
    row.querySelector('span').classList.add('place');
    title.insertAdjacentHTML('afterend','<span class="status">'+emblem(released)+label+'</span>');
    for(const item of [el,row]){
      const show=()=>{by('here').textContent=el.title};
      item.addEventListener('focus',show);item.addEventListener('pointerenter',show);
    }
 }
}
