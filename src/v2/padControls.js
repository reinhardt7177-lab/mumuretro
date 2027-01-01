import {gamepadState} from './pad.js';

// One sample per displayed frame. Simulation substeps reuse the same axes.
// Do not synthesize keyboard events or allow a press to cross a modal boundary.
export function bindPad(actions,reset){
 const $=id=>document.getElementById(id);
 const note=$('note'),chat=$('chat'),scope=$('scope'),proof=$('proof');
 const portrait=$('portrait');
 const legend=$('journal').querySelector('kbd');
 const pad=gamepadState(on=>{
   reset();
   document.body.classList.toggle('playing-pad',on);
   legend.textContent=on?'메뉴':'N';
 });
 let available=!!navigator.getGamepads;
 window.addEventListener('gamepadconnected',()=>{available=true});
 const leave=()=>{if(pad.active)pad.leave()};
 window.addEventListener('pointerdown',leave,true);
 window.addEventListener('keydown',leave,true);
 window.addEventListener('blur',()=>pad.leave(true));
 const {press,release,held}=pad;
 // A folded detail has one reachable element, its summary. Do not let
 // the pad activate a hidden row even when a browser retains its layout.
 const choices='button:enabled,a[href],details > summary:first-of-type';
 function visibleChoice(item){
   const scope=item.localName==='summary'?item.parentElement.parentElement:item;
   return !scope?.closest('details:not([open])')&&item.getClientRects().length&&getComputedStyle(item).visibility==='visible';
 }
 function cycle(dialog,dir){
   const buttons=[...dialog.querySelectorAll(choices)].filter(visibleChoice);
   if(!buttons.length)return;
   const i=buttons.indexOf(document.activeElement);
   const next=buttons[i<0?0:(i+dir+buttons.length)%buttons.length];
   next.focus({preventScroll:true});next.scrollIntoView({block:'center',behavior:'instant'});
 }
 function modal(root){
   if(press(1)||press(9)){
     if(root===portrait)portrait.close();
     else if(root===note)actions.toggle();
     else $(root===chat?'leave':root===scope?'unfocus':'putAway').click();
     return;
   }
   if(root===scope){
     if(press(6)||press(11))$('focusLens').click();
     if(press(0)||press(3)||press(7))$('expose').click();
     return;
   }
   if(root===portrait&&press(5)&&!$('posePilot').hidden){$('posePilot').click();return}
   if(press(12)||press(14))cycle(root,-1);
   else if(press(13)||press(15))cycle(root,1);
   if(press(0)||press(3)){
     const active=document.activeElement;
     if(root.contains(active)&&active.matches(choices)&&visibleChoice(active))active.click();
     else if(root===chat)$('answers').querySelector('button:enabled')?.click();
     else if(root===note)actions.toggle();
   }
 }
 function poll(){
   if(!available||document.hidden||!document.hasFocus())return;
   let devices;
   try{devices=navigator.getGamepads()}catch{available=false;leave();return}
   if(!devices.some(d=>d?.mapping==='standard'))available=false;
   pad.poll(devices);
   if(!pad.active)return;
   const dialog=portrait?.open?portrait:proof.open?proof:scope.open?scope:chat.open?chat:note.open?note:null;
   if(dialog){modal(dialog);return}
   if(press(9)||press(8)){actions.toggle(press(8)?'chart':'title');return}
   const waiting=!$('earlier').hidden&&!document.body.classList.contains('battling');
   if(waiting&&(press(14)||press(15))){$(press(14)?'earlier':'later').click();return}
   if(press(3)||(waiting&&press(0))){actions.action();return}
   if(press(0))actions.jump();
   if(press(11))actions.centre();
   if(press(6))actions.sight(true);
   if(release(6))actions.sight(false);
   // Dodge wins a simultaneous release so a cancelled spell costs nothing.
   if(press(1))actions.dodge();
   if(release(7))actions.releaseArt('gun');
   if(release(5))actions.releaseArt('spell');
   if(press(1))return;
   if(press(2))actions.strike();
   else if(press(7))actions.gun();
   else if(press(5))actions.spell();
   else if(press(4))actions.freeze();
   else if(press(12))actions.art();
   else if(press(14))actions.bow();
   else if(press(13))actions.call();
   else if(press(15)&&!$('cool').hidden)$('cool').click();
 }
 return {get active(){return pad.active},poll,block:pad.block,move:pad.move,look:pad.look,
   rumble:pad.rumble,get orienting(){return held(11)||held(6)},
   get jumping(){return held(0)},get running(){return held(10)||Math.hypot(pad.move.x,pad.move.y)>.86}};
}
