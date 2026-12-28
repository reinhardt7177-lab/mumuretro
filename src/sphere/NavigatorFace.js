// The fitter bakes different UV islands on every pass. Use named shape keys
// from the rig so a blink is independent of the final texture layout.
const cap=x=>Math.min(1,Math.max(0,x));
const smooth=x=>cap(x)**2*(3-2*cap(x));
const blinks=[2.89,6.34,11.27,14.41,19.22];

function blink(t){
 const phase=t%21.2;
 for(const at of blinks){
   const d=phase-at;
   if(d>=-.092&&d<=.137)return d<0?smooth((d+.092)/.074):1-smooth((d-.019)/.118);
 }
 return 0;
}

export function navigatorFace(root){
 const keys={Blink:[],Smile:[],Engage:[],Glance:[],Drift:[]};
 root.traverse(part=>{
   const names=part.morphTargetDictionary,values=part.morphTargetInfluences;
   if(!names||!values)return;
   for(const [name,i] of Object.entries(names))keys[name]?.push([values,i]);
 });
 if(!keys.Blink.length)return null;
 function write(group,weight){
   // Settle exponential tails at the exact rest pose.
   if(Math.abs(weight)<.00001)weight=0;
   for(let i=0;i<group.length;++i){
     const slot=group[i];slot[0][slot[1]]=weight;
   }
 }
 let attention=0,warmth=0,air=0,look=0,last=null;
 function step(p,a,dt,time,quiet){
   const down=a.hp===0,hurt=a.hurt>0;
   const aim=a.arm?.aim||a.arm?.sighting||a.arm?.holding==='spell';
   const fight=aim||a.foe||a.cast>0||a.swing>0;
   const speed=Math.hypot(p.vx||0,p.vz||0),gliding=!!p.gliding;
   const pressing=aim||a.swing>0||a.cast>0;
   const focus=down?0:hurt||pressing?1:fight?.74:gliding?.12:0;
   const smile=down||hurt||fight?0:p.portrait?.91:gliding?.95:p.reading?.33:.56;
   const t=Math.max(0,dt),k=1-Math.exp(-t*8);
   if(quiet&&p.portrait){
     attention=focus;warmth=smile;
   }else{
     attention+=(focus-attention)*(1-Math.exp(-t*13));
     warmth+=(smile-warmth)*k;
   }
   const breeze=gliding?.78:p.swim?.13:.065+.59*cap(speed/6);
   air+=(breeze-air)*k;

   // Eyes lead the turn. Hold the gaze on the target during an attack,
   // and keep the still-photo shutter clear of the natural blink cycle.
   const yaw=p.face||0,delta=t>0?Math.sin(yaw-(last??yaw)):0;
   last=yaw;
   const glance=p.portrait?-.56*Math.sin(p.lookYaw||0):
     fight||p.reading?0:Math.sin(time*1.58)*.16+Math.max(-.65,Math.min(.65,delta*4));
   look+=(glance-look)*(1-Math.exp(-t*12));
   const shut=p.printing?0:down||a.hurt>.17?1:Math.max(quiet?0:blink(time),attention*.15);
   write(keys.Blink,shut);
   write(keys.Engage,attention);
   write(keys.Smile,warmth);
   write(keys.Glance,quiet||shut>.91?0:look);
   write(keys.Drift,quiet?0:cap(air*(1+.17*Math.sin(time*7.1)+.099*Math.sin(time*4.23))));
 }
 return {step};
}
