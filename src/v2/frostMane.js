import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readModel} from './packedModel.js';

const {sin,cos,PI,atan2,hypot,exp}=Math,TAU=2*PI;
const {smoothstep:smooth,lerp,clamp}=T.MathUtils;
const v=(...args)=>new T.Vector3(...args);
const file=new URL('../../assets/models/frost-mane/frostmane.glb',import.meta.url);

// Each strip starts at the actual bit on the moving jaw, wraps outside the neck
// and ends at the glove. Keep a little slack even during the suspension phase.
function leather(frame,side){
 const segments=16,ring=6,geo=new T.BufferGeometry(),indices=[];
 const pos=new T.BufferAttribute(new Float32Array((segments+1)*ring*3),3).setUsage(T.DynamicDrawUsage);
 for(let i=0;i<segments;i++)for(let j=0;j<ring;j++){
   const a=i*ring+j,b=i*ring+(j+1)%ring;
   indices.push(a,b,a+ring,b,b+ring,a+ring);
 }
 geo.setIndex(indices);geo.setAttribute('position',pos);
 const strip=new T.Mesh(geo,new T.MeshLambertMaterial({color:0x633324,side:T.DoubleSide}));
 strip.frustumCulled=false;strip.name=side>0?'PortRein':'StarboardRein';frame.add(strip);
 const curve=new T.CubicBezierCurve3(),point=v(),tangent=v(),n=v(),b=v();
 return (poll,grip,pulse)=>{
   poll.localToWorld(curve.v0.set(side*.177,-.18,.365));
   frame.worldToLocal(curve.v0);
   curve.v1.copy(curve.v0);curve.v1.x=side*.35;curve.v1.y-=.36+pulse;
   curve.v2.set(side*.41,1.41+pulse,grip.z+.17);curve.v3.copy(grip);
   for(let i=0;i<=segments;i++){
     curve.getPoint(i/segments,point);curve.getTangent(i/segments,tangent);
     n.set(side,0,0).cross(tangent).normalize();b.crossVectors(n,tangent);
     for(let j=0;j<ring;j++){
       const a=cos(TAU*j/ring)*.016,c=sin(TAU*j/ring)*.007;
       pos.setXYZ(i*ring+j,point.x+n.x*a+b.x*c,point.y+n.y*a+b.y*c,point.z+n.z*a+b.z*c);
     }
   }
   pos.needsUpdate=true;geo.computeVertexNormals();
 };
}

// Joint names and bind vectors come from the Blender pivots. Work in the
// saddle frame, measuring the terrain separately under each moving hoof.
function legRig(frame,model,front,side){
 const key=(front?'Fore':'Hind')+(side>0?'L':'R');
 const upper=model.getObjectByName(key),lower=model.getObjectByName(key+'Shin'),foot=model.getObjectByName(key+'Hoof');
 const a=lower.position.length(),b=foot.position.length(),bindA=atan2(-lower.position.z,-lower.position.y),bindB=atan2(-foot.position.z,-foot.position.y);
 const z=upper.position.z+lower.position.z+foot.position.z,x=upper.position.x;
 const target=v(),shoulderY=upper.position.y;
 let planted=false;
 return function solve(state,ground,stamp){
   const {cycle,move,run,pace,pitch}=state;
   // Four beats at a walk, diagonal pairs at a trot, then a trailing and leading pair.
   const trot=smooth(pace,1.8,5.7);
   const walk=front?(side>0?.25:.75):(side>0?.5:0);
   const pair=front?(side>0?0:.5):(side>0?.5:0);
   const gallop=front?(side>0?.09:.27):(side>0?.56:.43);
   const phase=(cycle+lerp(lerp(walk,pair,trot),gallop,run))%1;
   const stance=lerp(lerp(.62,.39,trot),.225,run);
   const contact=phase<stance;
   const swing=clamp((phase-stance)/(1-stance),0,1);
   const reach=Math.min(.525,pace*stance/(2*state.hz));
   const step=contact?1-2*phase/stance:-cos(TAU*.5*swing);
   const lift=(.13+.095*trot+.145*run)*move*sin(PI*swing)**1.4;
   target.set(x,.24,z+step*reach);
   frame.localToWorld(target);
   const h=ground(target.x,target.z);
   if(contact&&!planted&&pace>4)stamp(target.x,h,target.z);
   planted=contact;
   target.y=h+.24+lift;frame.worldToLocal(target);
   const dz=target.z-upper.position.z;
   // Allow the scapula to slide inside the chest as the hoof reaches for
   // ground. Otherwise a fully extended knee leaves the toe hanging uphill.
   const reachY=Math.sqrt(Math.max(0,(a+b-.001)**2-dz*dz));
   upper.position.y=clamp(target.y+reachY,shoulderY-.18,shoulderY);
   const dy=upper.position.y-target.y;
   const d=clamp(hypot(dy,dz),Math.abs(a-b)+.001,a+b-.0001);
   const angle=atan2(-dz,dy),bend=front?-1:1;
   const hip=angle+bend*Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));
   const shin=angle-bend*Math.acos(clamp((b*b+d*d-a*a)/(2*b*d),-1,1));
   upper.rotation.x=hip-bindA;lower.rotation.x=shin-bindB-upper.rotation.x;
   // Toe follows the grade when planted, folds back at breakover.
   foot.rotation.x=-pitch+lift*(front?1.75:.98)-upper.rotation.x-lower.rotation.x;
 };
}
function motes(scene){
 const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:0xc1edff,transparent:true,opacity:.62,depthWrite:false}),18);
 mesh.frustumCulled=false;scene.add(mesh);
 const drops=Array.from({length:18},()=>({t:1})),matrix=new T.Matrix4();let cursor=0;
 return {mesh,stamp(x,y,z){
   for(let i=0;i<3;i++)Object.assign(drops[cursor++%drops.length],{x,y,z,t:0});
 },draw(dt,active){
   mesh.visible=active;let index=0;
   for(const d of drops){
     d.t+=dt*2.65;if(!active||d.t>=1)continue;
     const u=d.t,r=.039*(1-u),a=index*2.146;
     matrix.makeScale(r,r*1.33,r).setPosition(d.x+.23*u*cos(a),d.y+.038+.215*sin(u*PI),d.z+.19*u*sin(a));
     mesh.setMatrixAt(index++,matrix);
   }
   mesh.count=index;if(index)mesh.instanceMatrix.needsUpdate=true;
 }};
}

export function frostMane(parent){
 const root=new T.Group(),frame=new T.Group();root.name='어린 서리갈기';frame.name='SaddleFrame';
 parent.add(root);root.add(frame);root.visible=false;
 const dirt=motes(parent);
 const shadow=new T.Mesh(new T.CircleGeometry(1,32).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x172342,transparent:true,depthWrite:false,opacity:.23}));
 shadow.scale.set(.46,1,.99);root.add(shadow);shadow.position.y=.035;
 const grips=[v(),v()],strap=[leather(frame,1),leather(frame,-1)];
 const state={root,frame,grips,cycle:0,pace:0,run:0,move:0,hz:1,pitch:0,beat:0,bank:0,ready:false};
 // The small non-skinned pilot is only used if the navigator fails to load.
 state.seatBackup=actor=>{
   state.frame.getWorldQuaternion(actor.quaternion);
   actor.position.set(0,1.67-.74*actor.scale.y,-.104);
   state.frame.localToWorld(actor.position);
   for(const side of ['L','R']){
     const thigh=actor.userData['leg'+side],arm=actor.userData['arm'+side];
     thigh.rotation.set(-.77,0,(side==='L'?1:-1)*.85);
     thigh.userData.lower.rotation.x=1.27;
     arm.rotation.x=-.84;arm.userData.lower.rotation.x=-.54;
   }
 };
 const fur=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 let pending=false,failures=0,nextTry=0,model,neck,head,tail,legs,lastYaw,slope=0,eyes,earL,earR,ruff;
 function attach(asset){
     model=asset.scene;
     neck=model.getObjectByName('Crest');head=model.getObjectByName('Poll');tail=model.getObjectByName('Plume');
     eyes=model.getObjectByName('Eyes');earL=model.getObjectByName('EarL');earR=model.getObjectByName('EarR');
     ruff=model.getObjectByName('Ruff');
     if(!model.getObjectByName('Barrel')||!neck||!head||!tail||!eyes||!earL||!earR||!ruff)throw Error('Incomplete Frostmane rig');
     legs=[legRig(frame,model,true,1),legRig(frame,model,true,-1),legRig(frame,model,false,1),legRig(frame,model,false,-1)];
     model.traverse(o=>{if(o.isMesh){o.material=fur;o.castShadow=o.receiveShadow=true}});
     frame.add(model);state.ready=true;
 }
 // The smaller Blender export has the same joint hierarchy and saddle.
 // A missing file must never switch the rig or let the player mount empty air.
 async function load(){
   if(pending||state.ready)return;
   pending=true;
   const loader=new GLTFLoader();
   async function attempt(path,bundle){
     const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
     try{attach(await readModel(loader,path,bundle,controller.signal))}
     finally{clearTimeout(timer)}
   }
   try{
     try{
       await attempt(file,new URL(file.href+'.gz'));
     }catch{
       await attempt('assets/v2/reserve/frostmane.bin');
       root.userData.reserve=true;
     }
   }catch(error){
     nextTry=performance.now()+Math.min(60000,2000*2**failures++);
     if(failures===1)console.warn('서리갈기 모델 재시도 대기',error);
   }finally{pending=false}
 }
 state.retry=load;
 state.update=(s,dt,t,ground,shown,quiet=false)=>{
   if(!state.ready&&!pending&&s.here&&performance.now()>=nextTry)load();
   root.visible=shown&&state.ready;
   if(!root.visible){dirt.draw(dt,false);lastYaw=undefined;return}
   const pace=state.pace+=(s.speed-state.pace)*(1-exp(-dt*11));
   const run=state.run=smooth(pace,7,11.7),move=state.move=smooth(pace,.06,2);
   const hz=state.hz=lerp(.89+pace*.219,2.82,run);
   state.cycle=(state.cycle+dt*hz*move)%1;
   const theta=state.cycle*TAU,beat=state.beat=move*lerp(-cos(2*theta-1.9),cos(theta-1.22),run);
   const floor=ground(s.x,s.z),dx=sin(s.face)*.56,dz=cos(s.face)*.56;
   const tilt=clamp(atan2(ground(s.x-dx,s.z-dz)-ground(s.x+dx,s.z+dz),1.12),-.48,.48);
   const delta=s.face-(lastYaw??s.face);
   const rate=atan2(sin(delta),cos(delta))/Math.max(.001,dt);
   slope=lastYaw===undefined?tilt:lerp(slope,tilt,1-exp(-dt*15));lastYaw=s.face;
   state.bank=lerp(state.bank,clamp(-rate*.04,-.16,.16)*move,1-exp(-dt*7));
   root.position.set(s.x,floor,s.z);root.rotation.set(slope,s.face,0,'YXZ');
   const pitch=(.014+.057*run)*sin(theta)*move;
   state.pitch=pitch;
   // Rock around the saddle, not around the origin underneath the hooves.
   frame.rotation.set(pitch,0,state.bank*.46,'ZXY');
   frame.position.set(1.18*frame.rotation.z,.005*sin(2*t)+move*(-.043+.044*run)+beat*(.045+.057*run),-pitch*1.24);
   frame.updateWorldMatrix(true,false);
   neck.rotation.x=.16*run+.046*beat+.018*sin(t*1.82);
   neck.rotation.y=(1-move)*.14*sin(t*.86)+state.bank*-.61;
   head.rotation.x=-neck.rotation.x*.6+.046*beat+.028*sin(t*2.2);
   head.rotation.y=.066*sin(t*1.12)*(1-move);
   const alert=quiet?0:(1-move)*Math.max(0,sin(t*2.15))**12;
   eyes.scale.y=quiet?1:1-.93*Math.max(0,sin(t*1.56+.34*sin(t*1.1)))**156;
   earL.rotation.x=-.34*run+.21*alert;earR.rotation.x=-.34*run-.33*alert;
   ruff.scale.z=lerp(ruff.scale.z,s.riding?.72:1,1-exp(-dt*10));
   ruff.rotation.x=quiet?0:.086*run*sin(theta-.68);
   ruff.rotation.y=quiet?0:.062*sin(3.12*t)+state.bank;
   tail.rotation.x=.075+.47*run+.085*move+beat*.094;
   tail.rotation.y=.18*sin(t*2.4+theta*.02)+.135*sin(theta)*move+state.bank;
   for(const solve of legs)solve(state,ground,dirt.stamp);
   dirt.draw(dt,!quiet&&pace>3);
   for(let i=0;i<2;i++){
     grips[i].set((i?-1:1)*(s.riding?.244:.261),s.riding?1.953+run*.016+.023*beat:1.646,s.riding?.19+.072*run:.133);
     strap[i](head,grips[i],.052*beat);
   }
 };
 return state;
}
