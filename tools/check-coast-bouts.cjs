// Browser controls and the public HUD drive this test. --inspect observes only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {film,encode,effects,short}=require('./play-film.cjs');
const flags=new Set(process.argv.slice(2)),inspect=flags.has('--inspect'),touch=flags.has('--touch'),record=flags.has('--record');
const tern=flags.has('--tern'),relay=flags.has('--relay'),gamepad=flags.has('--pad');
assert(!(gamepad&&touch));
const [width,height]=(process.env.VIEWPORT||'1280x720').split('x').map(Number);
const base=process.env.AUDIT_URL||'http://127.0.0.1:5512',out=path.resolve(__dirname,'../tmp/'+(relay?'relay-':tern?'tern-':'bouts-')+Date.now());
async function run(){
 console.log(out);fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const errors=[];
 let c,p,finish;
 try{
   c=await b.newContext({viewport:{width,height},hasTouch:touch,deviceScaleFactor:Number(process.env.DPR||1),
    reducedMotion:flags.has('--reduce')?'reduce':'no-preference',serviceWorkers:'block'});
   p=await c.newPage();
   const pad=gamepad?await require('./pad-fixture.cjs').virtualPad(p):null;
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,480))});
   const cd=await c.newCDPSession(p),mix=record?await effects(p,out):null;
   await p.route('**/counter.js',r=>r.fulfill({body:''}));
   if(flags.has('--fallback'))for(const file of ['landscape.wasm',...['wildlife','tern','duelling-deck','dispatch'].flatMap(id=>[id+'.glb',id+'.bin'])])
     await p.route('**/'+file,r=>r.fulfill({body:'corrupt',contentType:'application/octet-stream'}));
   await p.addInitScript(()=>{
     const keys=['mumuplanet.journey.v2','mumuplanet.progress.v1','mumuplanet.progress.v2'];
     for(const k of keys)localStorage.setItem(k,'personal '+k);
     window.intact=()=>keys.every(k=>localStorage.getItem(k)==='personal '+k);
   });
   await p.goto(base+'/?spar='+(relay?'relay':tern?'tern':'coast')+(inspect?'&audit':''));
   p.setDefaultTimeout(70000);
   await p.waitForFunction(()=>document.querySelector('#load').hidden);
   await p.waitForTimeout(680);
   p.setDefaultTimeout(6400);
   const snap=name=>flags.has('--timing')?Promise.resolve():p.screenshot({path:path.join(out,name+'.jpg'),quality:93,scale:'css'});
   await snap('start');
   await p.evaluate(()=>{
     const el=id=>document.getElementById(id);
     const d=window.coast={events:[],hits:[],frames:[],long:[],active:true};
     if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame'))new PerformanceObserver(list=>{
       if(d.active)for(const t of list.getEntries())d.long.push([t.startTime,t.duration,t.renderStart,t.styleAndLayoutStart,
         t.scripts.map(s=>[s.sourceURL.split('/').at(-1),s.sourceFunctionName,s.duration])]);
     }).observe({type:'long-animation-frame'});
     const a=window.preview?.combat;
     const foe=/spar=(tern|relay)/.test(location.search)?a?.fencer:null;
     const cam=window.preview?.camera,v=cam?.position.clone(),pilot=window.preview?.p;
     d.projection=[];d.meet=[];d.letters=[];d.palette=[];d.departures=[];d.cargo=[];
     const seen=new Set();
     const measurePalette=()=>{
       const stage=el('fight').dataset.post;
       for(const b of el('tech').querySelectorAll('button:enabled')){
         const css=getComputedStyle(b);
         const key=[b.id,css.color,css.backgroundColor].join('|');
         if(!seen.has(key)){
           seen.add(key);
           d.palette.push([b.id,css.color,css.backgroundColor,stage]);
         }
       }
     };
     const point=(obj,height)=>{
       v.set(obj.x,obj.y+height,obj.z).project(cam);
       return [Math.round(innerWidth*(1+v.x)/2),Math.round(innerHeight*(1-v.y)/2)];
     };
     const r=x=>Math.round(x*100)/100;
     const state=()=>{
       const e=foe??a?.foes[0];
       return [el('fight').hidden?'off':el('fight').dataset.timing,el('monster').textContent,el('enemy').value,el('tell').textContent,el('metres').textContent,
         el('fight').className,el('hearts').textContent,el('hint').textContent,el('goal').textContent,el('use').textContent,
         ...(e?[e.mode,+(e.up||e.ice||e.flip||e.timer||0).toFixed(2),a.combo,a.art,e.guard,e.intent,e.lights,a.beat]:[])];
     };
     window.read=()=>({off:el('fight').hidden,tag:el('fight').dataset.timing,post:el('fight').dataset.post,tip:el('tell').textContent,
       victory:el('goal').textContent.includes('승리'),range:parseFloat(el('metres').textContent),hp:el('enemy').value,
       accent:el('fight').classList.contains('accent'),ready:el('fight').classList.contains('primed'),marked:el('fight').classList.contains('marked')});
     for(const name of ['keydown','keyup','pointerdown','pointerup'])addEventListener(name,e=>{
       d.hits.push([performance.now(),name,e.code||e.target.closest('button,#stick')?.id,...state()]);
     },true);
     let last='',port=null;
     const tick=t=>{
       const row=state(),id=row.slice(0,11).join('|');
       if(!d.active)return;
       if(id!==last){
         d.events.push([performance.now(),...row]);last=id;
         if(a&&row[0]!=='off')measurePalette();
       }
       if(foe&&a.foe===foe&&!el('fight').hidden){
         if(!d.controls){
           const bounds=id=>{const {left,top,right,bottom}=el(id).getBoundingClientRect();return [left,top,right,bottom]};
           d.controls={tech:bounds('tech'),hud:bounds('meter'),width:innerWidth,height:innerHeight};
         }
         if(foe.express&&(foe.letter||foe.mode==='posture')){
           const root=preview.scene.getObjectByName('역풍의 편지');
           const seal=root?.getObjectByName('LetterSeal');
           const blade=preview.scene.getObjectByName('달빛검 · 여울');
           if(root?.visible&&foe.mode==='posture')port=root.position.clone();
           if(port&&root?.visible&&foe.mode==='inbound'){
             d.departures.push(root.position.distanceTo(port));port=null;
           }
           if(foe.mode==='woven'){
             const flower=preview.scene.getObjectByName('여섯잎 별꽃');
             if(flower?.visible)d.cargo.push(root?.visible?root.position.distanceTo(flower.position):-1);
           }
           if(root?.visible&&seal&&foe.letter){
             const m=foe.letter,tip=cam.position.clone().set(.018,0,1.04);
             if(blade?.visible)blade.localToWorld(tip);
             const hit=m.art==='sword'&&foe.delay-foe.timer<.011;
             d.letters.push([performance.now(),foe.mode,m.art,r(foe.timer),...point(root.position,0),
               root.position.distanceTo(m),hit?tip.distanceTo(seal.localToWorld(cam.position.clone().set(0,0,.061))):null,
               seal.geometry.attributes.position.count,root.scale.x]);
           }
         }
         if(foe.clash>.254){
           const player=preview.scene.getObjectByName('달빛검 · 여울');
           const sabre=preview.scene.getObjectByName('TernSabre');
           if(player?.visible&&sabre){
             const v=cam.position.clone().set(.018,0,1.04);
             sabre.worldToLocal(player.localToWorld(v));
             const err=Math.min(...[[.041,.691],[.014,1.097],[-.044,1.393],[-.14,1.592]]
               .map(([x,y])=>Math.hypot(v.x-x,v.y-y,v.z)));
             d.meet.push([foe.clash,r(v.x),r(v.y),r(v.z),err]);
           }
         }
         const dx=cam.position.x-pilot.x,dz=cam.position.z-pilot.z,dy=cam.position.y-pilot.y-1.52;
         d.projection.push([performance.now(),foe.mode,a.art,r(Math.hypot(dx,dz,dy)),r(Math.atan2(dy,Math.hypot(dx,dz))),
           ...point(pilot,0),...point(pilot,1.91),...point(foe,1.98),...point(foe,2.68),
           r(pilot.x),r(pilot.z),r(foe.x),r(foe.z),r(dx),r(dz),r(a.dash),r(a.swing)]);
       }
       d.frames.push(t);requestAnimationFrame(tick);
     };requestAnimationFrame(tick);
   });
   const points={},held=new Map();
   const ids={e:'use',w:'stick',q:'frost',j:'strike',k:'dodge',l:'bow',g:'gun',i:'spell'};
   async function locate(){
     if(touch)Object.assign(points,await p.evaluate(controls=>Object.fromEntries(Object.entries(controls).map(([k,id],i)=>{
       const r=document.getElementById(id).getBoundingClientRect();
       return [k,{id:i+1,x:r.left+r.width/2,y:r.top+r.height*(k==='w'?.282:.5)}];
     })),ids));
   }
   async function down(k){
     if(pad)return pad.down(k);
     if(!touch)return p.keyboard.down(k);
     held.set(k,points[k]);await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...held.values()]});
   }
   async function up(k){
     if(pad)return pad.up(k);
     if(!touch)return p.keyboard.up(k);
     held.delete(k);await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[points[k]]});
   }
   const tap=async k=>{await down(k);await up(k)};
   const sleepMs=ms=>p.waitForTimeout(ms);
   const wait=(fn,arg)=>p.waitForFunction(fn,arg);
   const select=async (key,name,model)=>{
     await locate();await tap('e');await wait(()=>!read().off);await locate();
     assert.equal(await p.innerText('#monster'),name);
     if(inspect&&!flags.has('--fallback'))assert(await p.evaluate(m=>!!preview.scene.getObjectByName(m),model),model);
     if(!record&&!flags.has('--timing'))await snap(key);else await sleepMs(467);
   };
   const mark=async()=>{
     await down('g');await wait(()=>read().marked);await up('g');
   };
   const victory=async name=>{
     await wait(()=>read().victory&&read().off);
     console.log('PASS',name);
     await sleepMs(record?1220:811);
   };
   if(record)await mix.begin();
   if(record||flags.has('--images'))finish=await film(cd,out,width,height);
   if(record)await sleepMs(618);
   if(relay)await playRelay({select,wait,tap,down,up,victory,p,sleepMs});
   else if(tern)await playTern({select,mark,wait,tap,down,up,snap,victory,p,record,sleepMs});
   else{
   await select('wings','꽃길 깃털이','SkyHood');
   await tap('l');await wait(()=>read().hp===6);
   await sleepMs(275);
   await mark();await tap('i');await victory('깃털이 · 별화살로 떨어뜨리고 별총과 마법');
   await select('pool','물가 물렁이','PoolLotus');
   await tap('q');await wait(()=>read().tip.includes('얼었다'));
   await sleepMs(206);
   if(!record)await snap('ice');
   await mark();await down('i');await wait(()=>read().ready);await up('i');
   await victory('물렁이 · 얼려서 별총과 만개');
   await select('moss','돌등이','MossHelm');
   await tap('g');await sleepMs(298);
   assert.equal(await p.evaluate(()=>read().hp),9,'정면 사격에 피해를 입음');
   await down('w');await wait(()=>read().tag==='wind'||read().range<=2);
   await tap('k');await up('w');
   await wait(()=>read().tip.includes('꼬리'));
   for(let i=0;i<6;i++){
     const info=await p.evaluate(()=>read());
     if(info.off)break;
     await tap('j');
     await wait(h=>read().off||read().hp<h,info.hp);
   }
   await victory('돌등이 · 앞판 막힘 → 등 뒤 회피와 검 연격');
   }
   const data=await p.evaluate(()=>{
     coast.active=false;return {...coast,preview:!!window.preview,intact:intact()};
   });
   assert.equal(data.preview,inspect);assert(data.intact);
   if(touch)assert(!data.hits.some(row=>row[1].startsWith('key')));
   if(pad){
     data.pad=await pad.read();
     assert.equal(data.hits.length,0,'virtual controller should not use synthetic keys or clicks');
     assert(data.pad.events.length>5);
     const effects=data.pad.effects;
     assert.equal(!effects.length,flags.has('--reduce'));
     if(!flags.has('--reduce')&&relay)for(const ms of [36,73,116])assert(effects.some(x=>x.duration===ms));
     if(relay)for(const cue of ['RT 봉인','RB 길게','X 되치기','B 회피'])assert(data.events.some(s=>s[4].includes(cue)),cue);
     console.log('가상 패드',data.pad.events.length,'진동 요청',effects.length);
   }
   if(record)await mix.end();
   const capture=finish&&await finish();finish=null;
   const pacing=short(data.frames.slice(1).map((t,i)=>t-data.frames[i]));
   fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({...data,pacing,capture,errors}));
   console.log({pacing,capture,errors});
   if(inspect){
     // Ignore the transparent desktop strip where the button inherits a
     // gradient. Catch light text sticking to a light touch/hover state.
     const linear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
     const luminance=s=>s.match(/[\d.]+/g).slice(0,3)
       .reduce((y,c,i)=>y+[.2126,.7152,.0722][i]*linear(c/255),.05);
     for(const [key,fg,bg,post]of data.palette){
       if(bg==='rgba(0, 0, 0, 0)')continue;
       const rel=luminance(fg)/luminance(bg);
       assert(Math.max(rel,1/rel)>=4.5,'버튼 대비 '+[post,key,fg,bg].join(' '));
     }
   }
   if((relay||tern)&&inspect){
     const {hud,tech}=data.controls;
     const behind=(box,x,y)=>x>box[0]&&y>box[1]&&x<box[2]&&y<box[3];
     const bad=data.projection.filter(s=>behind(tech,s[5],s[6])||behind(hud,s[9],s[10]));
     console.log('가려진 발·얼굴',bad.length,'/',data.projection.length);
     assert.equal(bad.length,0,'가림 '+JSON.stringify([data.controls,bad[0]]));
   }
   if(relay&&inspect){
     const flying=data.letters.filter(s=>s[1]==='inbound');
     const touch=data.letters.filter(s=>s[7]!==null);
     console.log('편지 비행',flying.length,'검으로 반송',touch.length,'간격',touch.map(t=>t[7]));
     assert(data.events.some(s=>s[1]==='parry'&&s[4].includes('되치기!')));
     assert(!data.events.some(s=>s[3]===12&&s[4].includes('받아치기!')),'회피 직전 잘못된 안내');
     assert(flying.length>8&&flying.every(x=>x[6]<.0001));
     console.log('발송 위치 차이',data.departures,'별꽃과 이동',data.cargo.length);
     assert.equal(data.departures.length,3);
     assert(data.departures.every(n=>n<.09));
     assert(data.cargo.length>=4&&data.cargo.every(n=>n>.22&&n<.28));
     assert(touch.length&&touch.every(x=>x[7]<.04));
     if(!flags.has('--fallback'))assert(flying.some(x=>x[8]>300));
   }
   if(tern&&inspect&&!flags.has('--fallback')){
     console.log('칼날 교점',data.meet);
     assert(data.events.some(s=>s[1]==='parry'&&s[4].includes('받아치기!')));
     assert(data.meet.length&&Math.max(...data.meet.map(m=>m.at(-1)))<.035,'검 두 자루의 접점이 어긋났다');
     assert(new Set(data.meet.map(m=>m[2])).size===1,'멈춘 동안 칼이 손에서 미끄러졌다');
   }
   if(flags.has('--timing'))console.log(JSON.stringify(data.long.sort((a,b)=>b[1]-a[1]).slice(0,4)));
   assert(data.events.some(s=>s[8].includes(relay?'역풍의 편지 성공!':tern?'돛새 대련 성공!':'해안 연속전 성공!')));
   assert.deepEqual(errors,[]);
   await snap('victory');
   await locate();await tap('e');await wait(h=>!read().off&&read().hp===h,relay?36:tern?30:8);
   assert(await p.evaluate(()=>intact()));
 }catch(error){
   const data=await p?.evaluate(()=>window.coast).catch(()=>null);
   if(data)fs.writeFileSync(path.join(out,'diagnostic.json'),JSON.stringify(data));
   console.error(errors,data?.events.slice(-9).map(s=>s.join(' ')));
   if(finish)await finish().catch(()=>{});
   await p?.screenshot({path:path.join(out,'failed.jpg'),quality:95}).catch(()=>{});
   throw error;
 }finally{try{await c?.close()}finally{await b.close()}}
 if(record)encode(out,relay?'relay':tern?'tern':'bouts',true);
}
// For movies only. Chrome's screen encoder can delay host-side keyup by
// seconds on a busy laptop. This run is labelled separately and uses only
// visible cues and DOM events. Normal tests use Playwright / CDP devices.
async function playFromCueSheet(p){
 await p.evaluate(async()=>{
   window.coast.scripted=true;
   const key=(name,down)=>{
     window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{
       code:'Key'+name.toUpperCase(),key:name,bubbles:true,cancelable:true
     }));
   };
   const press=k=>key(k,true),release=k=>key(k,false);
   const wait=async fn=>{
     const start=performance.now();
     while(!fn(window.read(),performance.now()-start)){
       if(performance.now()-start>5300)throw Error('Film cue missing '+window.read().tip);
       await new Promise(requestAnimationFrame);
     }
   };
   const pause=ms=>wait((s,t)=>t>=ms);
   const tap=async k=>{press(k);await pause(62);release(k)};
   await pause(172);
   press('g');
   await wait(s=>s.marked);release('g');
   await pause(201);
   press('i');
   await wait(s=>s.ready);await pause(128);release('i');
   await wait(s=>s.hp===21);
   await wait(s=>s.tip.includes('지금')&&s.tip.includes('받아치기'));
   await pause(73);await tap('j');
   await wait(s=>s.accent);await pause(21);await tap('j');
   await wait(s=>s.hp<=17&&s.accent);await pause(46);await tap('j');
   await wait(s=>s.hp===12&&s.tag==='step');
   await pause(39);await tap('k');
   await wait(s=>s.tag==='return');await pause(118);await tap('j');
   await wait(s=>s.accent);await pause(44);await tap('j');
   await wait(s=>s.hp<=6&&s.accent);await pause(60);await tap('j');
   await wait(s=>s.off&&s.victory);
 });
}
async function playRelay({select,wait,tap,down,up,victory,p,sleepMs}){
 await select('deck','특급 우편 · 0 / 3','TernDial');
 const hp=n=>wait(n=>read().hp===n,n);
 await wait(()=>read().post==='gun');
 await sleepMs(89);await tap('g');
 await hp(28);
 await wait(()=>read().post==='spell');await sleepMs(71);await down('i');
 await wait(()=>read().post==='caught');
 await sleepMs(143);await up('i');await hp(20);
 await wait(()=>read().post==='sword');await sleepMs(81);await tap('j');
 await hp(12);
 await wait(()=>read().tag==='step');await tap('k');
 await wait(()=>read().tag==='return');await sleepMs(86);await tap('j');
 await wait(()=>read().accent);await tap('j');
 await wait(()=>read().accent&&read().hp<=6);await tap('j');
 await victory('역풍의 편지 · 별총 요격 → 별꽃 포획 → 검 되치기 → 회피 연격');
 assert.equal(await p.innerText('#hearts'),'♥♥♥♥♥');
}
async function playTern({select,mark,wait,tap,down,up,snap,victory,p,record,sleepMs}){
 await select('dial','돛새 · 나침반','TernDial');
 if(flags.has('--choreograph')){
   assert(record&&!inspect&&!touch);
   await playFromCueSheet(p);
   await victory('돛새 · 안내를 읽는 녹화용 자동 입력');
   assert.equal(await p.innerText('#hearts'),'♥♥♥♥♥');
   return;
 }
 await mark();
 assert.equal(await p.evaluate(()=>read().hp),30);
 await down('i');await wait(()=>read().ready);await up('i');
 await wait(()=>read().hp===21);
 await wait(()=>read().tag==='wind');
 if(!record)await snap('veil');
 await wait(()=>read().tip.includes('지금')&&read().tip.includes('받아치기'));
 await tap('j');
 await wait(()=>read().accent);await tap('j');
 await wait(()=>read().accent&&read().hp<=17);await tap('j');
 await wait(()=>read().hp===12);
 await wait(()=>read().tag==='wind');
 if(!record)await snap('drive');
 await wait(()=>read().tag==='step');
 await tap('k');
 await wait(()=>read().tag==='return');
 await sleepMs(73);await tap('j');
 await wait(()=>read().accent);await tap('j');
 await wait(()=>read().accent&&read().hp<=6);await tap('j');
 await victory('나침반, 꽃방패, 쾌검 · 받아치기와 되베기');
 assert.equal(await p.innerText('#hearts'),'♥♥♥♥♥');
}
run().catch(e=>{console.error(e);process.exitCode=1});
