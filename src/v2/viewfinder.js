import {postcardBook,printOrder,sight,vistas} from './postcards.js';

const $=id=>document.getElementById(id);
const keyCodes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'];
// Store a maximum of three locally captured WebP thumbnails, separate from
// Journey's small progress record. A quota failure never blocks game saves.
let cabinet;
async function album(id,print,ownsSave){
 cabinet??=new Promise((resolve,reject)=>{
   const request=indexedDB.open('mumuplanet.postcards.v1',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('views');
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
   request.onblocked=()=>reject(new Error('엽서 보관함을 열 수 없어요'));
 });
 const db=await cabinet;
 if(print&&!ownsSave())throw Error('다른 창에 더 최근 여행이 있어요.');
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('views',print?'readwrite':'readonly'),store=tx.objectStore('views');
   const result=print?store.put(print,id):store.get(id);
   tx.oncomplete=()=>resolve(result.result);
   tx.onabort=tx.onerror=()=>reject(tx.error);
 });
}
export function viewfinder({camera,renderer,ids,save,ownsSave,clear,sound,announce,available,preview,guide,current}){
 const cards=postcardBook(ids),scope=$('scope'),proof=$('proof'),aiming=$('aiming'),shutter=$('expose');
 const keys=new Set(),photos=new Map(),suffix=new Map(),temporary=new Set();
 let aim,site,drag,shoot=false,zoom=1,developing=null,showing=null;
 const storage=preview?null:album;
 function cache(s,blob){
   const old=photos.get(s.id);
   if(old)URL.revokeObjectURL(old);
   photos.set(s.id,URL.createObjectURL(blob));
   suffix.set(s.id,blob.type==='image/png'?'png':'webp');
 }
 // Reuse only a view already earned in this local journey. Preview never
 // opens the player's album. A deleted print falls back to another sight.
 async function keepsake(at){
   for(const id of printOrder(cards,at)){
     try{
       const s=vistas.find(v=>v.id===id);
       if(!photos.has(id)&&storage){
         const raw=await storage(id);
         if(!photos.has(id)&&raw instanceof Blob&&['image/webp','image/png'].includes(raw.type))cache(s,raw);
       }
       const link=photos.get(id);
       if(!link)continue;
       const image=new Image();image.src=link;await image.decode();
       if(image.naturalWidth&&image.naturalHeight)return {id,name:s.name,image};
     }catch{} // Optional, like the gallery thumbnail.
   }
 }
 function label(s){
   const warning=temporary.has(s.id)?' · 이번 탐험에서만 보관':'';
   $('postmark').textContent='무무 행성  /  '+s.place+'  ·  '+cards.count+' / '+vistas.length+warning;
 }
 function show(s){
   showing=s;
   $('negative').src=photos.get(s.id);$('negative').alt=s.clue;
   label(s);
   $('printTitle').textContent=s.name;$('caption').textContent=s.line;
   $('keepsake').href=photos.get(s.id);$('keepsake').download='무무 행성 - '+s.name+'.'+suffix.get(s.id);
   proof.showModal();
 }
 $('putAway').onclick=()=>proof.close();
 proof.addEventListener('keydown',e=>{
   if(e.code==='KeyE'&&!e.repeat){e.stopPropagation();proof.close()}
 });
 proof.addEventListener('close',()=>{
   showing=null;
   $('negative').removeAttribute('src');$('keepsake').removeAttribute('href');
   clear();
 });
 function gallery(){
   $('albumTitle').textContent='풍경 엽서　'+cards.count+' / '+vistas.length;
   $('stampHint').textContent=cards.full?'고개에서 날면 제비들이 따라와요. 마지막 수첩에 이 풍경을 한 장 넣어 보낼 수 있어요.':
      '황동 관측경으로 세 곳의 풍경을 담으면 활공할 때 제비들이 따라와요.';
   $('prints').replaceChildren(...vistas.map(s=>{
     const got=cards.has(s),row=document.createElement('article');
     const title=document.createElement('strong'),line=document.createElement('span');
     title.textContent=got?s.name:s.place;
     line.textContent=got?s.line:s.clue;
     row.append(title,line);
     const stamp=document.createElement('i');
     stamp.textContent=got?'✓':'✦';stamp.setAttribute('aria-hidden','true');row.append(stamp);
     if(got){
       const load=()=>{
         if(!photos.has(s.id))return;
         const img=new Image(),button=document.createElement('button');
         button.setAttribute('aria-label',s.name+' 엽서 크게 보기');
         img.alt=s.clue;img.src=photos.get(s.id);
         button.append(img);button.onclick=()=>show(s);stamp.replaceWith(button);
       };
       if(photos.has(s.id))load();
       else if(storage)storage(s.id).then(blob=>{
         if(blob instanceof Blob){if(!photos.has(s.id))cache(s,blob);load()}
       }).catch(()=>{});
     }else{
       const button=document.createElement('button'),active=current()===s;
       button.className='find-lens';button.dataset.lens=s.id;
       button.setAttribute('aria-label',s.place+' 관측경 길 안내');
       button.setAttribute('aria-pressed',String(active));
       button.textContent=active?'안내 끄기':'길 찾기';
       button.onclick=()=>guide(s);stamp.replaceWith(button);
     }
     return row;
   }));
 }
 function controls(){
   const text=aim.status(),locked=text==='초점 완료';
   if(aiming.textContent!==text)aiming.textContent=text;
   scope.classList.toggle('aligned',locked);
   shutter.disabled=!locked||shoot;
 }
 function open(s){
   clear();site=s;aim=sight(s);zoom=camera.zoom;
   $('sight').textContent=s.clue;
   document.body.classList.add('observing');
   scope.showModal();$('focusLens').focus({preventScroll:true});controls();
 }
 function close(){
   if(!scope.open)return;
   scope.close();camera.zoom=zoom;camera.updateProjectionMatrix();
   developing=null;scope.removeAttribute('aria-busy');$('focusLens').disabled=false;
   document.body.classList.remove('observing');drag=null;keys.clear();shoot=false;
   clear();document.activeElement?.blur();
 }
 function focus(){if(!shoot){aim.align();controls();sound('set')}}
 function capture(){
   if(!scope.open||shoot)return;
   if(shutter.disabled){$('focusLens').focus();return}
   shoot=true;shutter.disabled=true;$('focusLens').disabled=true;
   drag=null;keys.clear();scope.setAttribute('aria-busy','true');aiming.textContent='인화 중…';
 }
 // Chrome may suppress the compatibility click immediately after a touch
 // pan. Accept a release inside the original button exactly once. Keep
 // native click for a mouse, keyboard and assistive technology.
 function tap(button,perform){
   let finger=null,handled=null;
   button.onpointerdown=e=>{
     if(e.pointerType==='touch'&&finger===null)finger=e.pointerId;
   };
   button.onpointerup=e=>{
     if(e.pointerId!==finger)return;
     finger=null;
     const r=button.getBoundingClientRect();
     if(button.disabled||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
     handled=e.pointerId;perform();
   };
   button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===finger)finger=null};
   button.onclick=e=>{
     if(e.detail&&e.pointerId===handled){handled=null;return}
     perform();
   };
 }
 tap($('focusLens'),focus);tap($('unfocus'),close);tap(shutter,capture);
 scope.addEventListener('cancel',e=>{e.preventDefault();close()});
 scope.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(keyCodes.includes(e.code)){e.preventDefault();keys.add(e.code)}
   if(e.repeat)return;
   if(e.code==='KeyF')focus();
   if(e.code==='KeyE')capture();
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',()=>{keys.clear();drag=null});
 scope.onpointerdown=e=>{
   if(shoot||drag||e.target.closest('button'))return;
   scope.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};
 };
 scope.onpointermove=e=>{
   if(drag?.id!==e.pointerId||shoot)return;
   const speed=.55/Math.max(200,Math.min(innerWidth,innerHeight));
   aim.turn((e.clientX-drag.x)*speed,(drag.y-e.clientY)*speed);
   drag.x=e.clientX;drag.y=e.clientY;controls();
 };
 scope.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 function frame(dt){
   if(keys.size&&!shoot){
     const dx=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),dy=down('KeyW','ArrowUp')-down('KeyS','ArrowDown');
     aim.turn(dx*dt*.31,dy*dt*.31);controls();
   }
   // The short edge determines magnification. Keep enough context on portrait
   // phones and prevent vertical shots from pointing below the horizon.
   const next=Math.tan(camera.fov*Math.PI/360)*Math.max(.49,Math.min(1,camera.aspect))/Math.tan(site.lens*Math.PI/360);
   if(Math.abs(camera.zoom-next)>.0001){camera.zoom=next;camera.updateProjectionMatrix()}
   camera.position.set(site.x,site.y+1.55,site.z);
   camera.rotation.set(aim.pitch,-aim.yaw,0,'YXZ');
 }
 function afterFrame(){
   if(!shoot||developing)return;
   // Keep the lens open until the image is ready. Escape cancels this
   // particular frame, even when another shot has already been requested.
   const ticket=developing={},s=site;
   const finish=blob=>{
     if(ticket!==developing||!scope.open)return;
     if(!blob?.size){
       developing=null;shoot=false;scope.removeAttribute('aria-busy');
       $('focusLens').disabled=false;controls();aiming.textContent='다시 찍기';
       return;
     }
     const first=cards.record(s),saved=save();
     cache(s,blob);
     if(!saved||!storage)temporary.add(s.id);
     else{
       temporary.delete(s.id);
       const url=photos.get(s.id);
       storage(s.id,blob,ownsSave).catch(()=>{
         if(photos.get(s.id)!==url)return;
         temporary.add(s.id);if(showing===s)label(s);
         announce('사진은 이번에만 볼 수 있어요. 엽서 기록은 수첩에 남습니다.',5);
       });
     }
     sound(first?'flow':'set');close();
     const report=first&&cards.full?'엽서 세 장 완성! 고개에서 제비들과 활공해 보세요.':'수첩에 담았어요 · '+s.name;
     announce(preview?'미리보기 · '+s.name+' (이번에만 보관)':saved?report:'저장할 수 없어요. 이번 탐험에서만 볼 수 있어요.',5);
     if(available()&&!document.querySelector('dialog[open]'))show(s);
     else if($('note').open)gallery();
   };
   // Read WebGL's temporary drawing buffer in the same frame. UI and
   // controls are DOM elements, so only the scene enters the print.
   const src=renderer.domElement,copy=document.createElement('canvas');
   const ratio=Math.min(1,1080/Math.max(src.width,src.height));
   copy.width=Math.round(src.width*ratio);copy.height=Math.round(src.height*ratio);
   try{
     const pen=copy.getContext('2d');
     if(!pen){finish(null);return}
     pen.drawImage(src,0,0,copy.width,copy.height);
     copy.toBlob(finish,'image/webp',.89);
   }catch{finish(null)}
 }
 return {cards,open,frame,afterFrame,gallery,keepsake,get active(){return scope.open},get viewing(){return proof.open}};
}
