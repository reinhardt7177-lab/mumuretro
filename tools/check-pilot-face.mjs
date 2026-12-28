// No canvas or external packages. Exercise the same driver as GLTFLoader.
import assert from 'node:assert/strict';
import {navigatorFace} from '../src/sphere/NavigatorFace.js';

function rig(){
 const mesh=(...keys)=>({morphTargetDictionary:Object.fromEntries(keys.map((k,i)=>[k,i])),
   morphTargetInfluences:keys.map(()=>0)});
 const face=mesh('Engage','Smile'),eyes=mesh('Glance'),lids=mesh('Blink'),lashes=mesh('Blink'),hair=mesh('Drift');
 const driver=navigatorFace({traverse:visit=>[{},lids,face,eyes,lashes,hair].forEach(visit)});
 const snapshot=()=>({focus:face.morphTargetInfluences[0],smile:face.morphTargetInfluences[1],
   gaze:eyes.morphTargetInfluences[0],closed:lids.morphTargetInfluences[0],
   ink:lashes.morphTargetInfluences[0],drift:hair.morphTargetInfluences[0]});
 return {step:driver.step,snapshot};
}
assert.equal(navigatorFace({traverse:fn=>fn({})}),null,'preserve the previous model path');
const idle={vx:0,vz:0,face:0},calm={hp:5},battle={...calm,foe:{},arm:{aim:true}};
for(const hz of [30,60,90,144]){
 const {step,snapshot}=rig();
 let blinks=0,shut=false,peak=0;
 for(let i=0;i<20*hz;i++){
   step(idle,calm,1/hz,i/hz,false);
   const s=snapshot();
   assert.equal(s.closed,s.ink);
   assert.ok(Object.values(s).every(n=>Number.isFinite(n)&&Math.abs(n)<=1));
   if(!shut&&s.closed>.87)blinks++;
   shut=s.closed>.87;
   peak=Math.max(peak,s.drift);
 }
 assert.ok(blinks>=4&&blinks<=6,'spaced spontaneous blinks');
 assert.ok(snapshot().smile>.45&&snapshot().focus<.03);
 for(let i=0;i<hz;i++)step(idle,battle,1/hz,20+i/hz,false);
 assert.ok(snapshot().smile<.05&&snapshot().focus>.94);
 step(idle,{...battle,hurt:.31},1/hz,21,false);
 assert.equal(snapshot().closed,1);
 for(let i=0;i<hz*2;i++)step({...idle,vx:6,gliding:true},calm,1/hz,22+i/hz,false);
 assert.ok(snapshot().drift>peak);
 for(let i=0;i<hz;i++)step({...idle,portrait:true,lookYaw:.6},calm,1/hz,24+i/hz,false);
 assert.ok(snapshot().gaze<-.1&&snapshot().smile>.7);
 step({...idle,portrait:true,printing:true},calm,0,2.89,false);
 assert.equal(snapshot().closed,0,'keep the shutter clear');
 step(idle,calm,0,2.89,true);
 assert.equal(snapshot().drift,0);
 assert.equal(snapshot().gaze,0);
 assert.equal(snapshot().closed,0);
 const other=rig();
 assert.equal(other.snapshot().smile,0,'the notebook has a separate mixer');
 // The portrait holds its clock still under reduced motion. Changing
 // equipment must still select the corresponding expression immediately.
 const portrait={...idle,portrait:true};
 other.step(portrait,calm,0,2.89,true);
 assert.equal(other.snapshot().smile,.91);
 assert.equal(other.snapshot().closed,0);
 other.step(portrait,battle,0,2.89,true);
 assert.equal(other.snapshot().smile,0);
 assert.equal(other.snapshot().focus,1);
 assert.equal(other.snapshot().drift,0);
 other.step(portrait,calm,0,2.89,true);
 assert.equal(other.snapshot().focus,0);
 assert.ok(snapshot().smile>.7);
}
console.log('PASS · eye lids, lashes, smile, focus, glance, hair and quiet mode at 30, 60, 90, 144 Hz');
