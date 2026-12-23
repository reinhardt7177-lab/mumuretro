export function controller({look,centre,toggle,action,reset,strike,dodge,bow,spell,freeze,art,call}){
 const keys=new Set();
 const view=document.querySelector('#view'),stick=document.querySelector('#stick'),leap=document.querySelector('#leap');
 const note=document.querySelector('#note');
 let dx=0,dy=0,joystick,drag,jump=false,held=false;
 function press(){
   if(!held)jump=true;
   held=true;
 }
 const shortcuts={KeyN:toggle,KeyE:action,KeyR:reset,KeyF:centre,KeyJ:strike,KeyK:dodge,KeyL:bow,KeyI:spell,KeyQ:freeze,KeyU:art,KeyH:call};
 const chat=document.querySelector('#chat');
 window.addEventListener('keydown',e=>{
   if(!view.isConnected)return;
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   if(chat.open){
     // 새 수첩에 제 말로 적는 동안에는 글자가 단추를 누르지 않는다. 한글을 맺는 엔터도 넘긴다.
     if(e.target instanceof HTMLInputElement){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(!e.repeat)document.querySelector('#answers button').click()}return}
     const i=['KeyE','Digit1','Digit2','Digit3'].indexOf(e.code);
     if(i>=0&&!e.repeat){e.preventDefault();document.querySelectorAll('#answers button')[Math.max(0,i-1)]?.click()}
     return;
   }
   if(note.open){
     if(e.code==='Space'&&e.repeat)e.preventDefault();
     if(e.code==='KeyN'&&!e.repeat)toggle();
     return;
   }
   if(e.code==='Space'&&e.target instanceof HTMLButtonElement)return;
   keys.add(e.code);
   if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
   if(e.repeat)return;
   if(e.code==='Space')press();
   shortcuts[e.code]?.();
 });
 window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')held=false});
 function release(){
   joystick=null;dx=dy=0;stick.firstElementChild.style.transform='';
 }
 function clear(){release();drag=null;jump=held=false;keys.clear()}
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',clear);
 stick.onpointerdown=e=>{
   if(joystick!=null)return;
   joystick=e.pointerId;stick.setPointerCapture(joystick);stick.onpointermove(e);
 };
 stick.onpointermove=e=>{
   if(e.pointerId!==joystick)return;
   const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
   const len=Math.max(r.width*.3,Math.hypot(x,y));dx=x/len;dy=y/len;
   stick.firstElementChild.style.transform='translate('+dx*r.width*.28+'px,'+dy*r.height*.28+'px)';
 };
 stick.onlostpointercapture=release;
 leap.onpointerdown=e=>{leap.setPointerCapture(e.pointerId);press()};
 leap.onlostpointercapture=()=>held=false;
 view.onpointerdown=e=>{
   if(drag)return;
   document.activeElement?.blur();
   view.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 view.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   look((e.clientX-drag.x)*.005,(e.clientY-drag.y)*.0038);
   drag.x=e.clientX;drag.y=e.clientY;
 };
 view.onlostpointercapture=()=>drag=null;
 const has=(a,b)=>Number(keys.has(a)||keys.has(b));
 function direction(yaw){
   let u=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')+dx;
   let v=has('KeyW','ArrowUp')-has('KeyS','ArrowDown')-dy;
   const len=Math.max(1,Math.hypot(u,v));u/=len;v/=len;
   const s=Math.sin(yaw),c=Math.cos(yaw);
   return {x:s*v+c*u,z:s*u-c*v};
 }
 return {clear,direction,pause(){jump=false;drag=null},read(yaw,dt){
   look((Number(keys.has('KeyX'))-Number(keys.has('KeyZ')))*dt*2.3,0);
   const state=direction(yaw);
   state.glide=held;state.jump=jump;state.run=has('ShiftLeft','ShiftRight')||Math.hypot(dx,dy)>.86;
   jump=false;return state;
 }};
}
