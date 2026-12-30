// Local Chrome only. Synthetic progress lives in an anonymous profile owned by play-isolated.
const assert=require('node:assert/strict');
const origin=process.env.AUDIT_URL||'http://127.0.0.1:5512';
assert.match(origin,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const key='mumuplanet.journey.v2',classic='mumuplanet.progress.v1',trail='mumuplanet.v2.trail.preview.1';
const wide={width:1280,height:720};
const ids=['balance','shadow','sift','water','fire','strata'];
const sunny={landed:true,signal:true,kit:true,arrived:true,met:true,fixed:true,open:true,sent:true};
const stamped={...sunny,cleared:[false,false,true],sheets:[true,true,true],stamped:true,bread:2};
const spring={...stamped,crowned:true,replied:true};
const story={...spring,stirred:ids.slice(0,5),hill:{string:2,seen:['blue','white']},
 last:{sent:true,tied:true,pages:[{at:'ridge',text:'호수에 내가 던진 돌, 아직도 거기 있을까?'},{at:'wheel',text:'물이 왜 이쪽으로 흘렀을까?'},{at:'hill',text:'그날 누가 함께 있었을까?'}]}};
async function session(browser,{seed,touch=false,cleared=[],dest=null,errors=[],warnings=[],visits=[],prepare}={}){
 const p=await browser.newPage({viewport:wide,serviceWorkers:'block',hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
 p.setDefaultTimeout(110000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text().slice(-300))});
 p.on('console',m=>{if(m.type()==='warning'&&m.text().includes('우편 소품'))warnings.push(m.text())});
 await p.route('**/counter.js',r=>{visits.push(p.url());return r.fulfill({body:'',contentType:'application/javascript'})});
 if(seed)await p.addInitScript(({seed,key,classic,trail,cleared,dest})=>{
   if(localStorage.getItem(key))return;
   const expedition=cleared.length?{version:1,savedAt:Date.now(),progress:{mode:'planet',inShrine:false,
     position:[0,60,0],heading:[0,0,-1],cleared,lab:{version:1,dials:[0,0,0]},
     forage:{version:1},map:{version:1},notebook:{version:1},kitchen:{version:1}}}:null;
   localStorage.setItem(key,JSON.stringify({version:1,coast:seed,expedition,inside:false,door:null,waypoint:dest}));
   localStorage.setItem(classic,'preserve me');sessionStorage.setItem(trail,'keep me');
 },{seed,key,classic,trail,cleared,dest});
 if(prepare)await prepare(p);
 await p.goto(origin+'/?audit',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.preview&&!preview.flight&&document.querySelector('#load').hidden,null,{timeout:110000});
 return p;
 }

module.exports={wide,ids,story,spring,stamped,sunny,session,origin,key,classic,trail};
