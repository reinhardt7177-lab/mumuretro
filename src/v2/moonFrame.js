// Fit the height of the amber and the pilot's feet between the meter and
// the attack buttons. Read layout only when the HUD changes size. The camera
// still turns around the pilot so changing pitch cannot steer a jump.
export function snowFrame(meter,buttons){
 let top=.18,bottom=.83;
 function measure(){
   const m=meter.getBoundingClientRect(),b=buttons.getBoundingClientRect();
   if(!m.height||!b.height)return;
   const inset=Math.min(14,innerHeight*.023);
   top=(m.bottom+inset)/innerHeight;
   bottom=b.left>innerWidth*.67?.87:(b.top-inset)/innerHeight;
 }
 const listener=new ResizeObserver(measure);
 listener.observe(meter);listener.observe(buttons);
 window.addEventListener('resize',measure);
 let height=6.5,zoom=1;
 function fit(camera,next){
   if(zoom===next)return;
   zoom=camera.zoom=next;
   camera.updateProjectionMatrix();
 }
 return {
   measure,
   release(camera){if(zoom!==1)fit(camera,1)},
   pad(camera){
     const free=Math.max(.26,bottom-top),angle=Math.tan(camera.fov*Math.PI/360);
     return Math.max(0,6.81/(2*angle*free)-8.67);
   },
   frame(camera,aim,queen,p,dt){
     const eye=camera.position,horizontal=Math.hypot(aim.x-eye.x,aim.z-eye.z)||1;
     const x=(aim.x-eye.x)/horizontal,z=(aim.z-eye.z)/horizontal;
     const target=(queen.x-eye.x)*x+(queen.z-eye.z)*z;
     const player=(p.x-eye.x)*x+(p.z-eye.z)*z;
     if(target<1||player<1)return;
     // A wingbeat will raise the stones. Make headroom before it ends.
     const ready=queen.mode==='wind'&&!queen.shield&&queen.timer<.5;
     height=queen.air?6.5:height+((ready?6.5:4.43)-height)*(1-Math.exp(-(ready?8:5)*dt));
     const high=Math.max(Math.atan2(queen.y+height-eye.y,target),Math.atan2(p.y+2.31-eye.y,player));
     const low=Math.min(Math.atan2(p.y-.12-eye.y,player),Math.atan2(queen.y+1.03-eye.y,target));
     // When a tree or an ice wall limits the boom, find the narrowest
     // field of view that still spans both angles. Ease back after clearing it.
     const tan=Math.tan(camera.fov*Math.PI/360);
     const upper=tan*(1-2*top),lower=tan*(1-2*bottom);
     const gap=high-low;
     let next=1;
     if(Math.atan(upper)-Math.atan(lower)<gap){
       let near=.52,far=1;
       for(let i=0;i<8;i++){
         const mid=(near+far)*.5;
         if(Math.atan(upper/mid)-Math.atan(lower/mid)>=gap)near=mid;
         else far=mid;
       }
       next=near;
     }
     const eased=Math.min(next,zoom+dt*.63);
     fit(camera,eased);
     const lens=tan/eased;
     const a=high-Math.atan((1-2*top)*lens),b=low-Math.atan((1-2*bottom)*lens);
     // Centre the action, leaving a little extra room for the ground tell.
     aim.y=eye.y+horizontal*Math.tan(a+(b-a)*.43);
   }
 };
}
