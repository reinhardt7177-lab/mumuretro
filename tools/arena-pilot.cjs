// Browser and headless tests share an input policy. No writes to simulation state.
const pilot=s=>{
 if(s.phase==='lost')return {action:true};
 const dx=s.x-s.bx,dz=s.z-s.bz,d=Math.hypot(dx,dz)||1;
 const toward=(d-2.19)*2.2,dir=s.hits===1?-1:1;
 const i={x:(dx*toward+dz*dir)/d,y:(dz*toward-dx*dir)/d};
 if(s.id==='water'&&s.zones.length){
   // Move into the opening tangentially before the tide reaches the player.
   const h=s.zones[0],axis=h.flow==='z'?'x':'z';
   const gap=(h[axis]+h.len+s.zones[1][axis]-s.zones[1].len)/2;
   const delta=(h[h.flow]-s[h.flow])*h.sign;
   if(delta<1.35){
     i.x=axis==='x'?(s.x-gap)*1.7:dx;
     i.y=axis==='z'?(s.z-gap)*1.7:dz;
     if(s.phase==='active'&&delta>-.98&&!s.cool){
       i.dodge=true;i.x=h.flow==='x'?h.sign:0;i.y=h.flow==='z'?h.sign:0;
     }
   }
 }else if(s.phase==='warn'&&s.left<.13&&!s.cool)i.dodge=true;
 if(!s.dash&&!s.lock&&!s.charging){
   if(s.rounds&&s.marks<3&&!s.reload)i.gun=true;
   else if(!s.spellWait&&s.marks===3)i.spell=true;
   else i.strike=true;
 }
 return i
};
if(typeof window!=='undefined')window.arenaPilot=pilot;
else module.exports=pilot;
