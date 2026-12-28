// Standard positions, not a particular device id. Prompts use Xbox lettering.
const labels={WASD:'왼 스틱',Space:'A',Shift:'스틱 끝',W:'전진',E:'Y',J:'X',K:'B',
 G:'RT',I:'RB',Q:'LB',F:'RS',U:'↑',L:'←',N:'메뉴',M:'보기',H:'↓',R:'→'};
export const padText=line=>line.replace(/\b(?:WASD|Space|Shift|[WEJKGIQFULNMHR])\b/g,key=>labels[key]);
const supported=p=>p&&p.connected!==false&&p.mapping==='standard';
function buttons(p,held){
 let bits=0;
 for(let i=0;i<16;i++){
   const b=p.buttons[i];
   if(!b)continue;
   // Release a trigger below the threshold used to press it.
   if(b.pressed||b.value>((held>>i&1)?.32:.54))bits|=1<<i;
 }
 return bits;
}
function stick(target,x=0,y=0,curve=false){
 const r=Math.hypot(x,y);
 if(!(r>.18)){target.x=target.y=0;return}
 const f=Math.min(1,(r-.18)/.82);
 const k=f*(curve?.39+.61*f:1)/r;
 target.x=x*k;target.y=y*k;
}
const pulses={
 // duration, low and high frequency. Gun snap, blade impact, flower swell.
 gun:[36,.19,1],sword:[73,.86,.61],spell:[116,.68,.24],
 step:[38,.24,.52],hurt:[129,.98,.55]
};
export function gamepadState(change){
 let current=null,down=0,up=0,held=0,active=false,wait=false;
 const move={x:0,y:0},look={x:0,y:0};
 function switchTo(on){
   if(on===active)return;
   active=on;change(on);
 }
 function clear(){
   down=up=held=0;
   move.x=move.y=look.x=look.y=0;
 }
 function block(requireNeutral=false){
   // Only latch input which was already down, even across nested dialogs.
   // A fresh press after closing the notebook by mouse may arrive before RAF.
   wait=!!(current&&(wait||requireNeutral||held||move.x||move.y||look.x||look.y));
   clear();
 }
 function leave(requireNeutral=false){block(requireNeutral);switchTo(false)}
 function poll(pads){
   let pad=null;
   if(current){
     for(const p of pads)if(supported(p)&&p.index===current.index){pad=p;break}
     if(!pad){
       current=null;leave();
       return;
     }
   }
   if(!pad){
     // Pick the first pad with intent. Ignore idle controllers and drift.
     for(const p of pads){
       if(supported(p)&&(buttons(p,0)||p.axes.some((x,i)=>i<4&&Math.abs(x)>.24))){pad=p;break}
     }
     if(!pad)return;
   }
   current=pad;
   const next=buttons(pad,held);
   stick(move,pad.axes[0],pad.axes[1]);
   stick(look,pad.axes[2],pad.axes[3],true);
   const moving=move.x||move.y||look.x||look.y;
   if(wait){
     if(!next&&!moving)wait=false;
     clear();return;
   }
   if(next||moving)switchTo(true);
   down=next&~held;up=held&~next;held=next;
 }
 function rumble(kind,power){
   if(!active)return;
   try{
     const motor=current?.vibrationActuator;
     if(!motor?.playEffect||motor.effects&&!motor.effects.includes('dual-rumble'))return;
     const [duration,bass,treble]=pulses[kind]??pulses.sword;
     const strength=Math.min(1,Math.max(.19,power));
     motor.playEffect('dual-rumble',{duration,startDelay:0,
       strongMagnitude:strength*bass,weakMagnitude:strength*treble})?.catch(()=>{});
   }catch{} // Unsupported actuator or a privacy restriction. Input still works.
 }
 return {get active(){return active},move,look,poll,block,leave,rumble,
   press:i=>!!(down&1<<i),release:i=>!!(up&1<<i),held:i=>!!(held&1<<i)};
}
