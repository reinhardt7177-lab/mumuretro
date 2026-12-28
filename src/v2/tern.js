// The postmaster's clockwork fencer. All parts, including the six pivots in
// the compass, use the local coordinates authored by tools/build-tern.py.
import * as T from 'three';

const {sin,cos,PI,sqrt,abs,min,max}=Math;
const {clamp,lerp,smoothstep:ease}=T.MathUtils;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const Y=V(0,1,0),point=V(-.259,1.781,0),edge=point.clone().normalize();
const tau=2*PI;

// Imported limbs are one unit long, up the local Y axis. No scaling is
// inherited by the hand, joint socket, wing or boot.
function rig(){
 const d=V(),pole=V(),middle=V();
 function join(mesh,from,to){
   d.subVectors(to,from);
   mesh.position.copy(from);
   mesh.scale.y=d.length();
   mesh.quaternion.setFromUnitVectors(Y,d.normalize());
 }
 return (upper,lower,start,to,side,radius,leg=false)=>{
   d.subVectors(to,start);
   const reach=d.length();
   if(leg)pole.set(.153*side,0,1);else pole.set(side*.613,-.814,-.625);
   d.normalize();
   pole.addScaledVector(d,-d.dot(pole)).normalize();
   middle.lerpVectors(start,to,.5).addScaledVector(pole,sqrt(max(.002,radius*radius-reach*reach*.25)));
   join(upper,start,middle);
   join(lower,leg?to:middle,leg?middle:to);
 };
}

function weave(art){
 const geo=art.clone(),position=geo.attributes.position,rest=art.attributes.position;
 position.setUsage(T.DynamicDrawUsage);
 return {geo,fly(t,s,wind,bend){
   for(let i=0;i<position.count;i++){
     const z=rest.getZ(i),u=clamp(-z/1.524,0,1);
     const wave=t*7.47+z*5.3+s*1.3;
     position.setXYZ(i,rest.getX(i)+s*u*(.071*sin(wave)+.4*bend),
       rest.getY(i)+u*(.066*sin(wave*.78)+wind*(.42+.153*cos(wave))),
       z+.19*u*(.5+.5*cos(wave))*(1-abs(wind)));
   }
   position.needsUpdate=true;
 }};
}

export function tern(kit){
 const unit=new T.Group();
 unit.name='우편 검객 돛새';
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const brass=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x887244,shininess:37});
 const needle=brass.clone(),blade=brass.clone(),silk=mat.clone();
 const sky=new T.Color(0x62fff9),fire=new T.Color(0xff6422),flash=new T.Color(0xffdab0);
 const enamel=brass.clone(),lit=brass.clone();
 lit.emissive.setHex(0xffce55);
 const canvas=weave(kit.TernSash),stream=weave(kit.TernSash);
 function part(label,parent=unit,x=0,y=0,z=0,s=1,material=mat,shadow=false,geometry=null){
   const obj=new T.Mesh(geometry??kit['Tern'+label],material);
   obj.name='Tern'+label;obj.position.set(x,y,z);obj.scale.x=s;
   obj.castShadow=shadow;obj.receiveShadow=true;parent.add(obj);
   return obj;
 }
 const coat=part('Coat',unit,0,1.042,0,1,mat,true);
 const head=part('Head',coat,0,.993,.028,1,mat,true);
 const bill=part('Bill',head,0,-.109,.445);
 const crest=part('Crest',head,0,.352,-.226);
 const feather=part('Plume',head,-.508,.107,-.02);
 const pouch=part('Pouch',coat,-.454,-.098,.108);
 const key=part('Key',coat,0,.372,-.311);
 const tail=part('Tail',coat,0,.132,-.246);
 const sides=[-1,1].map(s=>({
   s,eye:part('Eye',head,0,.032,.346,s),brow:part('Brow',head,s*.191,.147,.395,s),
   sash:part('Sash',coat,-.169,.647,-.398,-1,silk,false,(s<0?canvas:stream).geo),
   shoulder:part('Shoulder',coat,s*.482,.4,-.015,s),
   wing:part('Wing',coat,s*.482,.4,-.033,s,mat,true),
   arm:part('Arm'),sleeve:part('Sleeve'),hand:part('Hand',unit,0,0,0,s),
   leg:part('Leg'),shin:part('Leg'),boot:part('Boot',unit,0,0,0,1,mat,true)
 }));
 const sabre=part('Sabre',unit,0,0,0,1,blade,true);
 const dial=part('Dial',unit,0,0,0,1,brass,true);
 const rose=part('Needle',dial,0,0,.046,1,needle);
 const lenses=[0,1,2].map(i=>part('Lens',dial,.535*sin(i*tau/3),.535*cos(i*tau/3),.106,1,enamel));
 const joint=rig(),target=V(),mount=V(),temp=V(),cut=new T.Quaternion();
 const pointAt=out=>sabre.localToWorld(out.copy(point));
 let stride=0,lean=0,sway=0,loaded=0,open=0;
 function pose(e,t,dt,still=false){
   const waiting=e.mode==='idle',windup=e.mode==='wind',sweep=e.intent==='sweep';
   const high=e.intent==='high',end=e.mode==='yield';
   const breathe=still?0:sin(t*3.8);
   const step=still?0:clamp((e.speed||0)/3,0,1);
   const launch=e.mode==='posture'?ease(1-e.timer/e.delay,0,.57):
     e.mode==='inbound'?1-ease(1-e.timer/e.delay,0,.26):0;
   const launchTwist=e.mode==='inbound'?sin(PI*min(1,(1-e.timer/e.delay)*3.63)):0;
   const recoil=e.hurt?sin(clamp(e.hurt/.20,0,1)*PI):0;
   const pull=windup?ease(1-e.timer/e.delay,0,.65):0;
   const k=1-Math.exp(-dt*14);
   // A 150 ms cut accelerates into the end of the opposing cue. The
   // crossing pose (time zero) aims exactly down the local +Z axis.
   const lead=windup?-e.timer:e.impact>0?.55-e.impact:9;
   const thrust=ease(lead,-.182,.024)*(1-ease(lead,.106,.43));
   const through=ease(lead,-.024,.144)*(1-ease(lead,.21,.56));
   const lift=high?pull*(1-thrust):0;
   const brace=pull*(1-ease(lead,-.162,.014));
   const bow=e.mode==='salute'?sin(PI*clamp(1-e.timer/1.12,0,1)):end?.59+.097*breathe:0;
   const tired=e.mode==='rest'&&!e.guard&&!waiting;
   const seek=waiting||e.guard==='blade'||end||tired?0:1;
   loaded+=(step-loaded)*k;
   open+=(seek-open)*k;
   stride=e.active?e.stride:stride+dt*step*9.8;
   const run=sin(stride)*loaded;
   lean+=((tired?.8:0)-lean)*k;
   sway+=((.212*run+.58*thrust-.097*brace)-sway)*k;
   const drive=thrust*(sweep?.78:1);
   const yaw=-.046-.42*launch+.31*launchTwist+.112*run-.81*brace+.79*drive+.65*through;
   const bend=.05*loaded+.158*drive+.239*lean+.54*bow-.146*recoil-.057*lift-.19*launch+.17*launchTwist;
   const drop=.042*loaded*(1-cos(stride*2))+.068*brace+.12*drive+.078*through+.152*lean+.055*bow;
   coat.position.set(.042*run,1.042+.014*breathe-drop,.163*drive-.08*recoil);
   coat.rotation.set(bend,yaw,.076*run-.13*through-.14*recoil,'YXZ');
   head.rotation.set(-.53*bend+.07+.03*breathe-.122*lift,-.77*yaw+.128*bow,.092*brace+.083*recoil,'YXZ');
   bill.rotation.x=.11*recoil+.29*drive+.023*(breathe+1);
   crest.rotation.x=.1*breathe+.23*loaded-.24*recoil+.14*through;
   feather.rotation.z=.06*breathe+.164*recoil;
   pouch.rotation.set(-.1*run,-.98,-.149+.12*loaded*sin(stride+.57),'YXZ');
   key.rotation.set(0,PI,.57+(still?0:t*.84), 'YXZ');
   tail.rotation.set(.21*loaded-.19*bow+.05*breathe,-.28*run,.08*breathe);
   canvas.fly(still?0:t,-1,sway,yaw);stream.fly(still?0:t,1,sway,yaw);
   const blink=(t+.217)%3.71;
   const eye=still||blink>.16?1:max(.055,1-sin(PI*blink/.16));
   for(const limb of sides){
     const {s,boot}=limb;
     limb.eye.scale.y=max(.052,eye*(1-.89*bow-.89*recoil));
     limb.brow.rotation.z=s*(waiting?-.15:.065*brace-.54*bow-.26*recoil);
     limb.sash.rotation.set(.021+s*.147,1.291+.069*s-.14*yaw,.073,'YXZ');
     limb.wing.rotation.set(.08+.43*lean-.47*drive-.32*bow,
       s*(.24+.39*loaded+.22*brace-.24*through),s*(.068*breathe+.44*brace+.205*drive-.29*lean+.674*launch),'YXZ');
     limb.shoulder.rotation.z=s*(.11*brace-.071*through);
     const foot=s*run;
     boot.position.set(s*(.41+.044*drive-.122*bow),.141+max(0,-s*cos(stride))*.212*loaded,
       s*.142-.031+foot*.289-s*(.24*drive-.177*brace));
     boot.rotation.set(.11*loaded*max(0,s*cos(stride)),s*.36-.131*brace,.024*loaded*foot,'YXZ');
     mount.set(s*.208,-.237,0).applyQuaternion(coat.quaternion).add(coat.position);
     joint(limb.leg,limb.shin,mount,boot.position,s,.366,true);
   }
   const sword=sides[0].hand,shield=sides[1].hand;
   const windArm=brace*(1-lift);
   const across=sweep?1:high?.38:.11;
   sword.position.set(-1.081+.092*loaded+.23*lean+.294*lift-.115*windArm,
     1.209+.042*breathe-.323*lean-.212*bow+.569*lift+.188*windArm,
     .41-.33*windArm-.096*lift+.118*run);
   const meet=ease(lead,-.1,0)*(1-ease(lead,0,.169));
   sword.position.lerp(temp.set(-.357,1.191,1.021),thrust);
   sword.position.lerp(temp.set(across*.36-.29,.859,.771),through);
   const bladeTurn=.12+.58*brace-1.32*thrust+.68*through;
   target.set(-.49-.29*windArm,.857-.15*loaded-.58*lean,.514+.19*lean);
   target.lerp(temp.set(-1,-.06,-.213),windArm);
   target.lerp(temp.set(.085,.887,-.53),lift);
   target.lerp(temp.set(.225,-.118,.984),thrust);
   target.lerp(temp.set(across,.334-.79*(high?1:.38),.62),through);
   if(lean||bow)target.lerp(temp.set(-1,-.336,.414),max(lean,bow));
   // Fit the actual sharpened tip (slightly past the centreline) at contact.
   target.lerp(temp.set(0,.987,2.76).sub(sword.position).normalize(),meet).normalize();
   sabre.position.copy(sword.position);
   sabre.quaternion.setFromUnitVectors(edge,target).premultiply(cut.setFromAxisAngle(target,bladeTurn));
   sword.quaternion.copy(sabre.quaternion);
   const guard=open*(1-.69*brace)*(1-.91*drive)*(1-.77*through);
   dial.rotation.set(-.084+.15*guard+.27*lean,.22-.22*guard+.54*drive,-.16*run+.392*lean,'YXZ');
   dial.position.set(1.09-.717*guard+.129*drive,1.229+.042*breathe+.157*guard-.48*lean-.27*bow,
     .675+.303*guard-.98*drive-.48*through-.163*run);
   dial.position.y+=.34*launch;
   dial.position.z+=.19*launchTwist-.11*launch;
   dial.rotation.z+=1.37*launch;
   shield.position.set(0,0,-.249).applyQuaternion(dial.quaternion).add(dial.position);
   shield.quaternion.copy(dial.quaternion);
   for(const limb of sides){
     mount.copy(limb.shoulder.position).applyQuaternion(coat.quaternion).add(coat.position);
     joint(limb.arm,limb.sleeve,mount,limb.hand.position,limb.s,.495);
   }
   const spring=e.deflect??0;
   rose.rotation.z=-(e.clock??0)*.286-(e.lights||0)*tau/3+pull*PI*.5;
   dial.position.z-=.046*spring;
   for(let i=0;i<3;i++)lenses[i].material=i<e.lights?lit:enamel;
   const strength=still?0:e.hurt?min(1,e.hurt*7.25):0;
   mat.emissive.copy(flash).multiplyScalar(.5*strength);
   blade.emissive.copy(sky).multiplyScalar(.036+.57*brace+.42*thrust);
   brass.emissive.copy(e.guard==='veil'?fire:sky).multiplyScalar(.035*guard+.215*spring);
   needle.emissive.copy(sky).multiplyScalar(.06+.381*spring);
   return unit;
 }
 function trace(bottom,tip){
   sabre.localToWorld(bottom.set(0,.295,0));pointAt(tip);
 }
 function lens(index,out){
   const socket=index>=0&&index<3?lenses[index]:rose;
   return socket.localToWorld(out.set(0,0,index>=0?.071:.196));
 }
 // At the beat the pilot has already brought the cut to its contact pose.
 // Intersect the reach of the wing with measured cross-sections of the two
 // actual blades. A different shoulder height does not stretch the sabre.
 const crossing=V(),axis=V(),toward=V(),held=V(),normal=V(),section=V();
 const bindTurn=new T.Quaternion(),bindFrom=new T.Quaternion();
 const rivals=[V(.041,.691,0),V(.014,1.097,0),V(-.044,1.393,0),V(-.14,1.592,0)];
 let bound=0;
 function meet(blade,time,out){
   if(!time||!blade?.visible){bound=0;return false}
   const wing=sides[0],hand=wing.hand;
   mount.copy(wing.shoulder.position).applyQuaternion(coat.quaternion).add(coat.position);
   const just=time>=.254||!bound||time>bound;
   if(just){
     blade.localToWorld(crossing.set(.018,0,1.04));
     unit.worldToLocal(crossing);
     axis.subVectors(crossing,mount);
     const r=max(.001,axis.length());
     axis.normalize();
     // A raised cross when close, a long reach with the upper edge when far.
     if(!bound||time>bound)section.copy(rivals[r<.52?0:r<1.87?1:r<2.21?2:3]);
     const length=section.length(),arm=min(.977,max(.864,abs(r-length)+.021));
     const along=clamp((r*r+arm*arm-length*length)/(2*r),-arm,arm);
     normal.set(-.81,-1,.42);
     normal.addScaledVector(axis,-normal.dot(axis)).normalize();
     held.copy(mount).addScaledVector(axis,along).addScaledVector(normal,sqrt(max(0,arm*arm-along*along)));
     toward.subVectors(crossing,held).normalize();
     bindTurn.setFromUnitVectors(temp.copy(section).normalize(),toward);
     bindTurn.premultiply(bindFrom.setFromAxisAngle(toward,-1.34));
   }
   bound=time;
   const weight=ease(time,0,.254);
   hand.position.lerp(held,weight);
   sabre.position.copy(hand.position);
   sabre.quaternion.slerp(bindTurn,weight);
   hand.quaternion.copy(sabre.quaternion);
   joint(wing.arm,wing.sleeve,mount,hand.position,wing.s,.495);
   if(just)sabre.localToWorld(out.copy(section));
   return just;
 }
 function dialFrame(o,x,y){
   dial.localToWorld(o.set(0,0,.232));
   x.set(1,0,0).transformDirection(dial.matrixWorld);
   y.set(0,1,0).transformDirection(dial.matrixWorld);
 }
 return {unit,pose,trace,lens,pointAt,dialFrame,meet};
}
