// Optional arguments override the pilot and armory GLBs.
// Use the game's actual IK, generated glove vertices and skinned sockets. No
// WebGL context is needed. Texture loading is covered by check-pilot-portrait.
import assert from 'node:assert/strict';
import {T,pilot,models,loc,studio} from './pilot-lab.mjs';
const {mountArms}=await import(loc('src/v2/armory.js'));
const stage=new T.Scene();
stage.add(pilot);
pilot.scale.setScalar(1.17);
const sockets=pilot.userData.sockets,nav=pilot.userData.navigator;
const props=mountArms(stage,models);
sockets.right.add(props.blade);
const V=(...a)=>new T.Vector3(...a);
const lead={x:0,y:0,z:0,vx:0,vz:0,grounded:true,face:0};
function position(kind,value=0,rate=60,offset=0){
 const state={hp:1,combo:0,swing:0,cast:0,shot:null,dash:0,hurt:0,dx:0,dz:0,angle:0,art:kind,
  foe:{x:0,y:offset,z:6},arm:{holding:kind==='spell'?'spell':null,age:kind==='spell'?value:0,kick:kind==='gun'?value:0,aim:kind==='gun',reloading:value<0,refill:value<0?-value:0,rounds:3}};
 const dt=1/rate;
 for(let i=0;i<Math.ceil(rate*.5);i++){
    pilot.position.set(0,0,0);pilot.rotation.set(0,0,0);
    nav.update(dt,false,false,lead);
    sockets.pose(state,lead,true,0,dt);
    props.pose(state,lead,0,pilot,true);
 }
 stage.updateMatrixWorld(true);
 verifyHooks(true);
}
const left=pilot.getObjectByName('Navigator glove Left'),right=pilot.getObjectByName('Navigator glove Right');
const trigger=props.gun.getObjectByName('FlareTrigger');
assert.ok(left&&right&&trigger,'missing glove or hinged trigger');
const distanceMM=x=>+(1000*x).toFixed(2);
const to=(object,p)=>object.localToWorld(p);
// Treat the first 12 vertices in each glove ring as the cross section of
// the pad. Its centre must stay out of the metal. The outer glove can
// compress by a few mm where it bears the weight of the prop.
function pad(hand,digit,row){
 const start=17*12+3*9+(13*12+13)*digit+row*12;
 const points=hand.geometry.attributes.position;
 const ring=Array.from({length:12},(_,i)=>to(hand,V().fromBufferAttribute(points,start+i)));
 const center=ring.reduce((c,p)=>c.add(p),V()).multiplyScalar(1/ring.length);
 const radius=ring.reduce((n,p)=>n+center.distanceTo(p),0)/ring.length;
 return {center,radius,best:Infinity};
}
function contact(hand,fingers,mesh,full=false){
 const {index,attributes:{position}}=mesh.geometry;
 const tri=new T.Triangle(),q=V();
 const probes=fingers.flatMap(d=>Array.from({length:(d===4?8:12)-(full?0:6)},
   (_,row)=>pad(hand,d,row+(full?0:6))));
 for(let i=0;i<index.count;i+=3){
   for(const [j,point] of [tri.a,tri.b,tri.c].entries()){
     point.fromBufferAttribute(position,index.getX(i+j)).applyMatrix4(mesh.matrixWorld);
   }
   for(const p of probes){
     tri.closestPointToPoint(p.center,q);
     p.best=Math.min(p.best,q.distanceToSquared(p.center));
   }
 }
 return distanceMM(Math.min(...probes.map(p=>Math.sqrt(p.best)-(full?p.radius:0))));
}
function flexion(hand){
 const arm=hand.parent.parent;
 const forearm=hand.getWorldPosition(V()).sub(arm.getWorldPosition(V()));
 return +(hand.getWorldDirection(V()).angleTo(forearm)*180/Math.PI).toFixed(2);
}
function palmAngle(hand,core){
 const ray=core.getWorldPosition(V()).sub(to(hand,V(0,-.02,.076))).normalize();
 const normal=V(0,-1,0).applyQuaternion(hand.getWorldQuaternion(new T.Quaternion()));
 return +(normal.angleTo(ray)*180/Math.PI).toFixed(1);
}
function fitted(hand,digits,mesh,range,label){
 const gaps=digits.map(d=>contact(hand,[d],mesh,true));
 assert.ok(gaps.every(d=>Number.isFinite(d)&&d>=range[0]&&d<=range[1]),label+' pad gap '+gaps);
 return Math.max(...gaps);
}
function measureGun(load){
 const barrel=props.gun,wheel=barrel.getObjectByName('FlareWheel');
 const triggerPad=contact(right,[0],trigger,true);
 const grasp=fitted(right,[0,1,2,3,4],barrel,[-1,5],'pistol');
 if(load)return {grasp,triggerPad,seat:contact(left,[0,1,2],wheel)};
 const seat=contact(left,[0,1,2,3],barrel);
 const clearance=contact(left,[0,1,2,3,4],wheel,true);
 const support=contact(left,[0,1,2,3],barrel,true);
 assert.ok(support>=-3&&support<7,'palm floating or clipping the fore-end '+support);
 assert.ok(clearance>=0,'touching the spinning chamber '+clearance);
 assert.ok(triggerPad>=-2&&triggerPad<=4,'index not on the trigger '+triggerPad);
 return {grasp,triggerPad,seat};
}
function sample(){
 const p=V().set(1,0,0).applyQuaternion(right.getWorldQuaternion(new T.Quaternion()));
 const barrel=props.gun;
 const up=V(0,.975,.223).normalize().applyQuaternion(barrel.getWorldQuaternion(new T.Quaternion()));
 return {bend:[flexion(right),flexion(left)],grip:+(p.angleTo(up)*180/Math.PI).toFixed(2),
   lever:contact(right,[0],trigger),stock:contact(right,[1,2,3],barrel)};

}
// Cast once onto the real jacket and keep that point on the same skinned
// triangle throughout the turns. A rigid socket at the hip alone floats clear.
function pin(slot,x,z){
 const jacket=pilot.getObjectByName('MarinerUniform');
 const point=V(x,.219,z);
 slot.updateWorldMatrix(true,true);
 const aim=V(0,0,-1).transformDirection(slot.matrixWorld);
 const ray=new T.Raycaster(to(slot,V(x,.219,.12)),aim);
 const hit=ray.intersectObject(jacket,false)[0];
 assert.ok(hit,'belt surface missing');
 const ids=[hit.face.a,hit.face.b,hit.face.c],p=V();
 const [a,b,c]=ids.map(i=>jacket.getVertexPosition(i,V()));
 const weights=T.Triangle.getBarycoord(jacket.worldToLocal(hit.point),a,b,c,V()).toArray();
 const sample=V(),contact=V();
 return ()=>{
   contact.setScalar(0);
   for(let j=0;j<3;j++)contact.addScaledVector(jacket.getVertexPosition(ids[j],p),weights[j]);
   contact.applyMatrix4(jacket.matrixWorld);
   sample.copy(point).applyMatrix4(slot.matrixWorld);
   return distanceMM(sample.distanceTo(contact));
 };
}
stage.updateMatrixWorld(true);
const hooks=[pin(nav.book.parent,0,-.035),pin(nav.scope.parent,-.023,-.017)];
let travelError=0,poseError=0,locations=0;
const verifyHooks=(combat=false)=>{
 const e=Math.max(...hooks.map(f=>f()));
 if(combat)poseError=Math.max(poseError,e);else travelError=Math.max(travelError,e);
 assert.ok(e<=3,'belt clasp separated by '+e+' mm');
 locations++;
};

const stats={wrist:0,axis:0,trigger:0,stock:0,seat:0,refill:0,hilt:0,pistol:0,magic:0};
const limit=(k,v,max)=>{
 assert.ok(Number.isFinite(v)&&v>=0&&v<=max,k+' out of range '+v);
 stats[k]=Math.max(stats[k],v);
};

for(const rate of [30,60,144]){
 position('sword',0,rate);
 const sword=props.blade;
 const axis=V(1,0,0).applyQuaternion(right.getWorldQuaternion(new T.Quaternion()));
 assert.ok(axis.dot(sword.getWorldDirection(V()))>.9999,'blade across the knuckles');
 const hilts=[0,1,2,3].map(d=>contact(right,[d],sword));
 for(const gap of hilts)assert.ok(gap<17,'hand slipped off the hilt '+hilts);
 limit('hilt',fitted(right,[0,1,2,3,4],sword,[-1,3],'sword'),3);
 for(const [amount,height]of [[0,0],[.18,0],[.12,0],[.08,0],[0,-.7],[.12,1.4],[0,3.8],[.18,3.8],[-.66,0]]){
   position('gun',amount,rate,height);
   const pose=sample();
   limit('wrist',Math.max(...pose.bend),53);
   limit('axis',pose.grip,7);
   limit('stock',pose.stock,16);
   const pads=measureGun(amount<0);
   limit('pistol',pads.grasp,5);
   if(amount<0)limit('refill',pads.seat,25);
   else limit('seat',pads.seat,17);
   if(amount===0)limit('trigger',pose.lever,14);
   if(amount>.1)assert.ok(trigger.rotation.x>.12,'lever not pulled');
   if(amount===0)assert.equal(trigger.rotation.x,0);
 }
 for(const age of [0,.36,.8]){
   position('spell',age,rate);
   assert.ok(props.flower.visible);
   for(const hand of [right,left]){
     limit('wrist',flexion(hand),33);
     limit('magic',palmAngle(hand,props.flower),age?36:47);
   }
 }
}
console.log('PASS · wrist and palm angles in degrees, contact distances in mm',stats);
// Use the full glove against the bounds of the actual closed book and scope.
// A single still with a dropped arm will miss the stride through the hip.
function clearance(prop,hand){
 const m=new T.Matrix4(),p=V(),bounds=new T.Box3();
 prop.traverse(o=>{
   if(!o.isMesh)return;
   const pos=o.geometry.attributes.position;
   m.copy(prop.matrixWorld).invert().multiply(o.matrixWorld);
   for(let i=0;i<pos.count;i++)bounds.expandByPoint(p.fromBufferAttribute(pos,i).applyMatrix4(m));
 });
 assert.ok(!bounds.isEmpty());
 return ()=>{
   const {min,max}=bounds;
   const pos=hand.geometry.attributes.position;
   m.copy(prop.matrixWorld).invert().multiply(hand.matrixWorld);
   let gap=Infinity;
   for(let i=0;i<pos.count;i++){
     p.fromBufferAttribute(pos,i).applyMatrix4(m);
     gap=Math.min(gap,Math.max(min.x-p.x,min.y-p.y,min.z-p.z,p.x-max.x,p.y-max.y,p.z-max.z));
   }
   return distanceMM(gap*prop.getWorldScale(V()).x);
 };
}

function checkBelt(){
 const rest={hp:1,combo:0,swing:0,cast:0,shot:null,dash:0,hurt:0,dx:0,dz:0,angle:0,art:'sword',
   foe:null,arm:{holding:null,age:0,kick:0,aim:false,rounds:3}};
 const slot=nav.book.parent;
 const tick=(speed,reading=false)=>{
   pilot.position.setScalar(0);pilot.rotation.set(0,0,0);
   Object.assign(lead,{speed,vz:speed,reading});
   nav.update(1/60,speed>0,speed>=3.4,lead);
   sockets.pose(rest,lead,false,0,1/60);
   stage.updateMatrixWorld(true);
 };
 for(let k=0;k<40;k++)tick(0);
 const notebook=clearance(nav.book,right),telescope=clearance(nav.scope,left);
 let b=Infinity,s=Infinity;
 for(const speed of [0,.4,1.3,2.2,2.6,3,3.5,4.7,7,0]){
   for(let k=0;k<122;k++){
     tick(speed);
     b=Math.min(b,notebook());
     s=Math.min(s,telescope());
      verifyHooks();
   }
 }
 assert.ok(b>0&&s>0,'glove intersects belt prop '+[b,s]);
 const scale=nav.book.scale.clone();
 for(let k=0;k<35;k++)tick(0,true);
 assert.notEqual(nav.book.parent,slot);
 assert.ok(nav.book.scale.equals(scale)&&nav.book.position.z>.32);
 for(let k=0;k<35;k++)tick(0);
 assert.equal(nav.book.parent,slot);
 assert.ok(nav.book.scale.equals(scale)&&nav.book.position.length()<.001);
 console.log('PASS · 1220 travel frames, reading and holstering · closest book/scope clearance in mm',b,s);
}
checkBelt();
console.log('PASS · belt pins, max distance to uniform in mm',{travelError,poseError,locations});

const {render,actor,display}=studio();
const {equipmentFrame}=await import(loc("src/v2/portraitFit.js"));
const camera=new T.PerspectiveCamera(28,1,.03,65),fitter=equipmentFrame(camera);
const bad=[];
let marginMin=1000,tested=0;
const dims=[[1280,720],[1024,768],[768,1024],[390,844],[844,390],[640,360],[512,384],[384,512],[195,422],[422,195]];
for(let i=1;i<=3;i++){
 render(i,0,true);
 const xforms=[];
 for(const m of [display.held.blade,display.held.gun,display.held.flower]){
  if(!m.visible)continue;
  m.traverseVisible(o=>{
    if(o.isMesh)xforms.push([o,o.geometry.attributes.position]);
  });
 }

 for(const [w,h]of dims){
  const short=h<=460&&w>330;
  const wide=w>710||short;
  const rail=Math.min(40,Math.max(12,Math.min(h,w)*.034));
  const t=wide?rail:rail+56,b=short?rail:rail+(wide?60:94);
  const gap=short?Math.max(74,rail+62):Math.max(8,Math.min(28,w*.035));
  const f=.81+(i===3?.145:0),v=h-t-b;
  const min=Math.max((1.84+(i===3?.31:0))*h/v,1.03*h/w);
  const yaw0=display.angle+(i===1?.57*(1-Math.min(1,Math.max(0,(w/h-.5)/.62))):0);
  const orbit=[[yaw0,.075]];
  for(let j=0;j<12;j++)for(const tilt of [-.19,.075,.31])orbit.push([j*Math.PI/6,tilt]);
  const pt=V();
  for(const [yaw,tilt]of orbit){
    actor.rotation.y=yaw;actor.updateMatrixWorld(true);
    // Conservative estimates for the side controls. The browser suite
    // separately measures DOM rectangles in real CSS pixels.
    const corners={start:wide&&h>265?Math.max(0,rail+146-gap):0,
      end:wide?Math.max(0,rail+(h>265?162:133)-gap):0,
      high:(h+t-b)*.5-rail-(h>460?65:52)};
    const {span,offset}=fitter(display,actor,min,f,tilt,w,h,v,gap,corners);
    const r=.5*span/Math.tan(camera.fov*Math.PI/360);
    camera.position.set(0,f+r*Math.sin(tilt),r*Math.cos(tilt));
    camera.lookAt(0,f,0);
    camera.setViewOffset(w,h,-offset,(b-t)/2,w,h);
    camera.updateMatrixWorld(true);
    let l=w,hi=0,top=h,low=0,under=0;
    for(const [node,pos] of xforms){
      for(let k=0;k<pos.count;k++){
        pt.fromBufferAttribute(pos,k).applyMatrix4(node.matrixWorld).project(camera);
        const x=(1+pt.x)*w*.5,y=(1-pt.y)*h*.5;
        l=Math.min(l,x);hi=Math.max(hi,x);top=Math.min(top,y);low=Math.max(low,y);
        if(wide&&y<rail+46&&(x<rail+120&&h>265||x>w-rail-(h>265?154:126)))under++;
      }
    }
    const margin=Math.min(l,w-hi,top,h-low);
    const marks=[i,w,yaw.toFixed(2),tilt,Math.round(1.6*h/span),Math.round(offset),...[l,top,w-hi,h-low].map(Math.round),under];

    marginMin=Math.min(marginMin,margin);
    if(margin<2||under>0)bad.push(marks);
    tested++;
  }
 }
}
assert.deepEqual(bad.slice(0,6),[],'equipment cropped or behind a corner control');
assert.equal(tested,1110);
console.log('PASS · '+tested+' complete weapon views, smallest screen margin '+marginMin.toFixed(1)+' px');
