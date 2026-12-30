import {bindPad} from './padControls.js';
export function controller({look,centre,toggle,action,reset,strike,dodge,bow,spell,gun,releaseArt,cancelArt,sight,freeze,art,call}){
 const keys=new Set();
 const view=document.querySelector('#view'),stick=document.querySelector('#stick'),leap=document.querySelector('#leap');
 const note=document.querySelector('#note'),scope=document.querySelector('#scope'),proof=document.querySelector('#proof');
 const compass=document.querySelector('#quest');
 let bearing=null;
 compass.onpointerdown=e=>{
   if(bearing!==null||e.button!==0)return;
   bearing=e.pointerId;compass.setPointerCapture(bearing);
 };
 compass.onlostpointercapture=compass.onpointercancel=e=>{if(e.pointerId===bearing)bearing=null};
 let dx=0,dy=0,joystick,drag,jump=false,held=false;
 function press(){
   if(!held)jump=true;
   held=true;
 }
 const shortcuts={KeyN:()=>toggle('title'),KeyM:()=>toggle('chart'),KeyE:action,KeyR:reset,KeyF:centre,KeyJ:strike,KeyK:dodge,KeyL:bow,KeyI:spell,KeyG:gun,KeyQ:freeze,KeyU:art,KeyH:call};
 const chat=document.querySelector('#chat');
 window.addEventListener('keydown',e=>{
   if(!view.isConnected||scope.open||proof.open)return;
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   if(chat.open){
     // 새 수첩에 제 말로 적는 동안에는 글자가 단추를 누르지 않는다. 한글을 맺는 엔터도 넘긴다.
     if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement){if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();if(!e.repeat)document.querySelector('#answers button').click()}return}
     const i=['KeyE','Digit1','Digit2','Digit3'].indexOf(e.code);
     if(i>=0&&!e.repeat){e.preventDefault();document.querySelectorAll('#answers button')[Math.max(0,i-1)]?.click()}
     return;
   }
   if(note.open){
     if(e.code==='Space'&&e.repeat)e.preventDefault();
     if((e.code==='KeyN'||e.code==='KeyM')&&!e.repeat)toggle();
     return;
   }
   if(e.code==='Space'&&e.target instanceof HTMLButtonElement)return;
   keys.add(e.code);
   if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
   if(e.repeat)return;
   if(e.code==='Space')press();
   shortcuts[e.code]?.();
 });
 window.addEventListener('keyup',e=>{
   if(!keys.delete(e.code))return;
   if(e.code==='Space')held=false;
   if(e.code==='KeyG'||e.code==='KeyI')releaseArt(e.code==='KeyG'?'gun':'spell');
 });
 // Pointer events report only the first and last button of a mouse chord.
 // Button-specific events let the left trigger repeat while the right aims.
 let aiming=false,firing=false,aimMenu=false;
 view.onmousedown=e=>{
   if(e.button===2){
     aimMenu=!!sight(true);aiming=aimMenu;
     if(aiming)e.preventDefault();
   }
   if(e.button===0&&aiming){firing=gun();e.preventDefault()}
 };
 view.oncontextmenu=e=>{if(aimMenu){e.preventDefault();aimMenu=false}};
 window.addEventListener('mouseup',e=>{
   if(e.button===2&&aiming){aiming=false;sight(false)}
   if(firing&&(e.button===0||e.button===2)){firing=false;releaseArt('gun')}
 });
 // A very short horizontal flick may begin and end between two rendered
 // frames. Only a shrine duel accepts a single pending lane change.
 let flick=0,expiry=0,sampled=0;
 function release(){
   joystick=null;dx=dy=0;stick.firstElementChild.style.transform='';
 }
 function resetInput(){flick=0;release();drag=null;bearing=null;aiming=firing=aimMenu=jump=held=false;keys.clear();cancelArt()}
 const pad=bindPad({action,centre,toggle,strike,dodge,bow,spell,gun,releaseArt,sight,freeze,art,call,
   jump(){jump=true}},resetInput);
 function clear(){resetInput();pad.block()}
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',clear);
 stick.onpointerdown=e=>{
   if(joystick!=null)return;
   flick=sampled=0;joystick=e.pointerId;stick.setPointerCapture(joystick);stick.onpointermove(e);
 };
 stick.onpointermove=e=>{
   if(e.pointerId!==joystick)return;
   const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
   const len=Math.max(r.width*.3,Math.hypot(x,y));dx=x/len;dy=y/len;
   if(Math.abs(dx)>.48&&sampled!==Math.sign(dx)){
     flick=Math.sign(dx);expiry=performance.now()+135;
   }
   stick.firstElementChild.style.transform='translate('+dx*r.width*.28+'px,'+dy*r.height*.28+'px)';
 };
 stick.onlostpointercapture=e=>{if(e.pointerId===joystick)release()};
 stick.onpointercancel=e=>{if(e.pointerId===joystick){flick=0;release()}};
 leap.onpointerdown=e=>{leap.setPointerCapture(e.pointerId);press()};
 leap.onlostpointercapture=()=>held=false;
 view.onpointerdown=e=>{
   if(drag||e.button!==0||aiming)return;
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
   let u=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')+dx+pad.move.x;
   let v=has('KeyW','ArrowUp')-has('KeyS','ArrowDown')-dy-pad.move.y;
   const len=Math.max(1,Math.hypot(u,v));u/=len;v/=len;
   const s=Math.sin(yaw),c=Math.cos(yaw);
   return {x:s*v+c*u,z:s*u-c*v};
 }
 return {clear,direction,pad,get orienting(){return pad.orienting||aiming||bearing!==null||keys.has('KeyF')},pause(){jump=false;drag=null;pad.block();cancelArt()},read(yaw,dt,duel=false){
   look((Number(keys.has('KeyX'))-Number(keys.has('KeyZ'))+pad.look.x*1.17)*dt*2.3,pad.look.y*dt*1.68);
   const state=direction(yaw);
   if(duel&&flick&&joystick==null&&Math.abs(state.x)<.32&&performance.now()<=expiry)state.x=flick;
   flick=0;sampled=Math.abs(dx)>.32?Math.sign(dx):0;
   state.glide=held||pad.jumping;state.jump=jump;state.run=pad.running||has('ShiftLeft','ShiftRight')||Math.hypot(dx,dy)>.86;
   jump=false;return state;
 }};
}
