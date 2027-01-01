import {installCraft} from './planetCraft.js';
import * as T from 'three';
import {RoomActor} from '../shrine/RoomActor.js';
import {loadSpacePaint,buildSpaceVista} from '../world/SpaceVista.js';
import {STARSAIL as D} from '../data/starsail.js';
import {palette,V} from './paint.js';
import {shipModel,rig,clock as shipClock} from './shipPaint.js';
import {LOOKS} from './costume.js';
import {CRANKS} from './lane.js';
import {helm,deckPower,repairs,readyToSail,canSetCourse,BENCHES,route,dial,awake,count,manual,FIRES} from './engine.js';
import {engineRoom,solids,closeups,prepareCovers} from './engineRoom.js';
import {starflight} from './starflight.js';
import {nextShip,SPARK} from './nextship.js';
import {guideWinch} from './deckLights.js';
import {foundLine} from './postmark.js';
import {postKit,prop,packet,bindCover,postLight} from './postalArt.js';
import {NOTES} from '../shrine/dialogue.js';
import {bottles} from './bottles.js';
import {bottleNotes,canReceive} from './returnLetter.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// 새 여행의 첫 장면. 별바다에서 소포를 건지고, 그 주인을 찾아 꺼진 엔진의 불 다섯을 켜 모험의 별로 몰고 간다.
// 별에 내린 뒤에는 언제든 다시 올라와, 모은 구슬을 보고 내릴 곳으로 직접 몬다(enter에 넘기는 aboard).
// 사당과 같은 자리(play.js의 temple)에 걸려서 조작·단추·대화창을 그대로 쓴다.
const HELM=V(0,0,-5.8),RING_X=[-1.45,0,1.45],TABLE=V(.4,.92,0),LEVER=V(3.35,0,-5.5),PLANET=V(-27,3,-65),NEAR=V(25,2,-64);
// 결말에 나오는 다른 범선의 숫자(engine.js의 set). 하던 여행의 첫 숫자와 다르다.
const THEIRS=[1,1,1,1,1];
const START=10.3,SMALL=.5,span={wake:9.6,haul:2.05,ignite:6.4};
// 카메라와 주인공 사이에 낀 돛대와 짐은 성글게 비운다. 갑판은 남긴다.
const between={value:new T.Vector2(-9,0)},behind={value:new T.Vector2()};
const thin=shader=>{
 shader.uniforms.between=between;shader.uniforms.behind=behind;
 shader.fragmentShader='uniform vec2 between,behind;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`{float rise=between.y-dot(vViewPosition,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float along=dot(vViewPosition,(viewMatrix*vec4(behind.x,0.,behind.y,0.)).xyz);
  if(between.x>0.&&rise>.2&&along<between.x-.6*grain&&length(vViewPosition.xy/vViewPosition.z)<.34+.1*grain)discard;}
  #include <opaque_fragment>`);
};
const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)};

function figures(){
 const c=document.createElement('canvas');c.width=1280;c.height=128;
 const g=c.getContext('2d');g.fillStyle='#fff0cf';g.fillRect(0,0,1280,128);
 g.font='bold 104px sans-serif';g.textAlign='center';g.textBaseline='middle';
 for(let i=0;i<10;i++){
   g.fillStyle='#123f4d';
   // 원통을 옆으로 눕히므로 글자도 눕혀 적는다.
   g.save();g.translate(i*128+64,64);g.rotate(Math.PI/2);g.fillText(i,0,4);g.restore();
   g.fillStyle='#d6923b';g.fillRect(i*128-3,0,6,128);
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function shine(){
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
 r.addColorStop(0,'#ffffffcc');r.addColorStop(.3,'#ffffff44');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,64,64);
 return new T.CanvasTexture(c);
}
// 별자리. 수첩의 단서는 모양과 빛깔로 부르고, 별은 직접 세어야 한다.
function constellations(list){
 const root=new T.Group(),stars=[],halo={at:[],ink:[]},line={at:[],ink:[]},m=new T.Object3D(),c=new T.Color(),p=new T.Vector3();
 for(const [color,at,points,links] of list){
   c.set(color);m.position.copy(at);m.up.set(0,1,0);m.lookAt(0,at.y*.3,0);m.updateMatrixWorld();
   for(const [x,y,s=1] of points){
     const g=new T.OctahedronGeometry(1.5*s).scale(1,1.5,1).translate(x,y,0).applyMatrix4(m.matrixWorld);
     g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:g.attributes.position.count},()=>c.toArray()).flat(),3));stars.push(g);
     halo.at.push(...p.set(x,y,0).applyMatrix4(m.matrixWorld).toArray());halo.ink.push(...c.toArray());
   }
   for(const i of links.flat()){line.at.push(...p.set(points[i][0],points[i][1],0).applyMatrix4(m.matrixWorld).toArray());line.ink.push(...c.toArray())}
 }
 const buffer=({at,ink})=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('color',new T.Float32BufferAttribute(ink,3));return g};
 root.add(new T.Mesh(mergeGeometries(stars),new T.MeshBasicMaterial({vertexColors:true})),
  new T.Points(buffer(halo),new T.PointsMaterial({map:shine(),size:25,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),
  new T.LineSegments(buffer(line),new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.7})));
 return root;
}
function dust(){
 const g=new T.BufferGeometry(),at=[];let seed=71;const r=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<260;i++)at.push((r()-.5)*90,(r()-.4)*44,(r()-.5)*120);
 g.setAttribute('position',new T.Float32BufferAttribute(at,3));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{drift:{value:0},scale:{value:300}},
  vertexShader:`uniform float drift,scale;varying float a;void main(){vec3 p=position;p.z=mod(p.z+drift+60.,120.)-60.;
   a=(1.-abs(p.z)/60.);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(scale*.11/-v.z,1.,9.);}`,
  fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.86,.55,a*.8*smoothstep(.5,.08,d));}`});
 const p=new T.Points(g,m);p.frustumCulled=false;return p;
}
function heavens(nebula){
 const dome=new T.Mesh(new T.SphereGeometry(150,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{nebula:{value:nebula}},
  vertexShader:'varying vec3 d;varying vec2 u;void main(){d=normalize(position);u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D nebula;varying vec3 d;varying vec2 u;void main(){
   float h=d.y*.5+.5;vec3 low=vec3(.115,.10,.30),mid=vec3(.045,.075,.27),top=vec3(.012,.025,.12);
   vec3 c=mix(mix(low,mid,smoothstep(.2,.55,h)),top,smoothstep(.55,.95,h));
   c+=texture2D(nebula,u).rgb*vec3(1.9,1.5,1.7);gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`}));
 // Render behind the ship after the hull has filled the depth buffer.
 dome.renderOrder=100;dome.frustumCulled=false;return dome;
}
const halfWidth=z=>{
 for(let i=1;i<D.profile.length;i++){const [a,wa]=D.profile[i-1],[b,wb]=D.profile[i];if(z<=b)return wa+(wb-wa)*(z-a)/(b-a)}
 return D.profile.at(-1)[1];
};

// A turn can expose the rim of the cap above the helm. At this distance
// use the pilot bracing on the controls. Keep the colour of the chosen coat.
function lookout(hull,kit){
 const mesh=prop(kit,'FarNavigator','sky');
 if(!mesh)return null;
 mesh.visible=false;
 mesh.position.set(1.2,0,-3.4);mesh.rotation.y=Math.PI;
 mesh.castShadow=mesh.receiveShadow=true;
 hull.add(mesh);
 const original=mesh.geometry.attributes.color,geo=mesh.geometry.clone();
 mesh.geometry=geo;
 const colors=geo.attributes.color,hue=new T.Color();
 let last;
 function wear(id){
   const coat=LOOKS[id]??LOOKS.navy;
   if(last===coat)return;
   last=coat;
   for(let i=0;i<original.count;i++){
     hue.fromBufferAttribute(original,i);
     const {r,g,b}=hue;
     if(b>r*2&&b>g*1.28&&coat.robe)hue.setHex(coat.robe).multiplyScalar(.4+3*b);
     else if(r>g*10&&g>b*2)hue.setHex(coat.scarf).multiplyScalar(.47+.65*r);
     colors.setXYZ(i,hue.r,hue.g,hue.b);
   }
   colors.needsUpdate=true;
 }
 return {mesh,wear};
}

let packed,spacePaint;
// 해안을 짓는 동안 함께 받아 둔다. 한 번의 연결 실패로 이후의 승선을 막지 않는다.
export function prefetch(){
 prepareCovers();
 spacePaint??=loadSpacePaint().catch(error=>{spacePaint=null;throw error});
 return packed??=Promise.all([shipModel(),spacePaint,postKit('letters'),postKit('tackle')])
   .then(parts=>{if(!parts[2]||!parts[3])packed=null;return parts})
   .catch(error=>{packed=null;throw error});
}
export async function starship({renderer,camera,avatar,models,openChat,onLeave,onWake,ring,tell,keep,gentle,opening=false}){
 const [asset,paint,post,tackle]=await prefetch();
 const scene=new T.Scene(),hull=new T.Group(),state=helm(),sunAt=V(14,20,11),ship=rig(asset,'space',sunAt,thin);scene.add(hull);hull.add(ship.root);
 const get=name=>ship.nodes[name],drum=get('RecoveryDrum'),box=get('MailCase'),lid=get('MailLid');
 // Reuse the original X axle. The low-detail drum remains available when
 // the detailed model is unavailable.
 const spool=prop(tackle,'Logline','sky'),face=prop(tackle,'PostWatch','sky'),needle=prop(tackle,'TomorrowHand','sky');
 const watch=new T.Group();
 if(spool&&drum){
   const support=drum.children.slice();drum.add(spool);
   for(const piece of support)piece.visible=false;
 }
 if(face&&needle){
   watch.name='별고리 시계';watch.add(face,needle);
   watch.position.set(3.69,1.86,3.12);watch.rotation.y=-.87;hull.add(watch);
 }
 const oldLetter=packet(post,false,'sky'),nextLetter=packet(post,true,'sky');
 const parcel=oldLetter??new T.Group();parcel.name='소포';
 box.removeFromParent();lid.removeFromParent();
 if(!oldLetter){
   const tilt=lid.position.clone().sub(box.position);
   box.position.set(0,0,0);lid.position.copy(tilt).add(V(0,0,-.4));parcel.add(box);
   const hinge=new T.Group();hinge.position.copy(lid.position);lid.position.set(0,0,.4);hinge.add(lid);parcel.add(hinge);
 }
 const hinge=parcel.children[1];hull.add(parcel);

 // 항해대, 숫자 고리 셋, 출항 손잡이, 소포 속 수첩.
 const desk=new T.Group();desk.position.copy(HELM);hull.add(desk);
 installCraft(desk,'voyage',[-1.66,-.83,0,.83,1.66].map(x=>['DrawerRing',x,.475,.53,0,.79]));

 const shelf=bottles(hull,tackle,i=>ring('glass',i));
 const print=figures(),brass=new T.MeshLambertMaterial({color:0xe2a93f});
 const rings=RING_X.map(x=>{
   const drum=new T.Mesh(new T.CylinderGeometry(.5,.5,1.12,40,1,false),[new T.MeshLambertMaterial({map:print,emissive:0xffb94a,emissiveIntensity:0}),brass,brass]);
   drum.rotation.z=Math.PI/2;drum.castShadow=true;
   const axle=new T.Group();axle.position.set(x,1.34,.215);axle.add(drum);desk.add(axle);
   installCraft(axle,'voyage',[['DialRims']]);return {axle,drum,at:0};
 });
 const pointer=new T.Mesh(new T.ConeGeometry(.12,.24,4),new T.MeshLambertMaterial({color:0xff7a3c,emissive:0x8a2c08}));desk.add(pointer);
 const lever=new T.Group(),arm=new T.Group();lever.position.copy(LEVER);hull.add(lever);
 {const a=palette(arm);a.put('pole',0x4b5a6b,0,.42,0,.09,.84,.09);a.put('bud',0xff7a3c,0,.9,0,.32,.32,.32);a.finish();arm.position.y=.88;lever.add(arm)}
 const lamp=new T.MeshLambertMaterial({color:0x7d6a55});
 const bulb=new T.Mesh(new T.SphereGeometry(.14,12,8),lamp);bulb.position.set(0,.66,.36);lever.add(bulb);
 installCraft(lever,'voyage',[['IgnitionSocket']]);
 installCraft(arm,'voyage',[['IgnitionGrip']],arm.children.slice());
 const book=new T.Group(),journal=prop(post,'WeatheredJournal','sky');if(journal)book.add(journal);else{const b=palette(book);b.put('box',0x2f8f7a,0,0,0,.42,.09,.56);b.put('box',0xfff0cf,.02,0,0,.4,.06,.52);b.put('box',0xe2a93f,.12,.03,0,.05,.05,.57);b.finish()}
 hull.add(book);book.visible=false;
 const relay=postLight();relay.name='난간을 비춘 빛';hull.add(relay);
 const rope=new T.Mesh(new T.CylinderGeometry(.016,.018,1,7),new T.MeshLambertMaterial({color:0xf1bd66}));
 const drumTop=V(4.3,1.36,4.065),tieAt=V(),cordVector=V(),axis=V(0,1,0);
 rope.frustumCulled=false;hull.add(rope);

 // 하늘.
 const vista=buildSpaceVista(scene,paint),motes=dust(),sky=heavens(paint.sky);scene.background=null;scene.add(sky,motes);
 const air=vista.planet.parent.children.find(o=>o!==vista.planet&&o.position.equals(vista.planet.position));
 const world=(at,size)=>{for(const o of [vista.planet,air]){o.position.copy(at);o.scale.setScalar(size)}};world(PLANET,1.35);
 // 돛 모양은 푸른 별, 국자 모양은 붉은 별. 별의 수는 여행마다 다르다. 흰 물고기는 단서와 상관없다.
 let chart=null,charted=null;
 const draw=()=>{const r=route(state);if(r===charted)return;charted=r;
  if(chart){scene.remove(chart);chart.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})}
  chart=constellations([[0x6fd0ff,V(-84,17,6),r.sail.stars,r.sail.links],[0xff7d62,V(80,18,34),r.ladle.stars,r.ladle.links],
  [0xf4f1ff,V(6,19,92),[[-14,0],[-4,6],[-3,-6],[8,1],[15,7],[15,-5],[2,0],[-9,1]],[[0,1],[0,2],[1,3],[2,3],[3,4],[3,5]]]]);chart.name='별자리';scene.add(chart)};draw();
 const room=engineRoom(hull,thin,text=>tell(text),models),drift=starflight(scene);
 // Existing deck saves keep their current voyage. Prepare the return only at the finale.
 let echo=opening?
   await import('./tomorrow.js').then(m=>m.tomorrow(scene,ship,sky,shine,ring,parcel)):null;
 let returnSignal;
 // 처음 할 일을 가리키는 금빛. 엔진의 불은 어디 있는지 등이 깜빡여 알린다.
 const cue=new T.Mesh(new T.OctahedronGeometry(.2),new T.MeshBasicMaterial({color:0xff8a1c,transparent:true,depthTest:false}));cue.scale.y=1.6;cue.renderOrder=9;
 const flare=new T.Sprite(new T.SpriteMaterial({map:shine(),color:0xffc53a,transparent:true,depthTest:false}));flare.scale.setScalar(1.5);flare.renderOrder=8;cue.add(flare);hull.add(cue);
 const lights=guideWinch(hull,D.winch);
 const benchTarget=()=>closeups.find((_,i)=>!state.lit[i]);
 const errand=()=>film||page||fly?null:awake(state)?LEVER:
   aboard?.powering?benchTarget()??HELM:aboard?.maintenance?benchTarget()??LEVER:
   aboard||state.read?null:state.crank<CRANKS?D.winch:TABLE;
 // 항로가 맞으면 뱃머리에서 별까지 금빛 길이 켜진다.
 const lane=new T.InstancedMesh(new T.OctahedronGeometry(.26),new T.MeshBasicMaterial({color:0xffd06a}),46),dot=new T.Object3D();
 lane.frustumCulled=false;scene.add(lane);

 const fill=new T.HemisphereLight(0xc9d6ff,0xa9704a);scene.add(fill);
 const sun=new T.DirectionalLight(0xffe2b4,2.5);sun.position.copy(sunAt);
 const bright=k=>{fill.intensity=.8+.95*k;sun.intensity=.7+1.8*k};bright(1);
 sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;Object.assign(sun.shadow.camera,{left:-17,right:17,top:20,bottom:-20,near:1,far:60});scene.add(sun);

 // 걷는 갑판. 난간에서 조금 안쪽까지만 간다.
 const rects=[];
 for(let z=-13.5;z<11;z+=.5){const w=Math.min(halfWidth(z),halfWidth(z+.5))-.42;rects.push({id:'deck',x0:-w,x1:w,z0:z,z1:z+.5,h:80,open:true})}
 // 선실만 카메라를 막는다. 돛과 밧줄은 머리 위에 있다.
 const solid=new T.Mesh(new T.BoxGeometry(4.2,4.8,6),new T.MeshBasicMaterial({visible:false}));solid.position.set(-4.05,2.4,-11.1);hull.add(solid);
 rects.cameraOccluders=[solid];rects.cameraApproachZones=closeups;
 rects.frameBench=(actor,target,desired,dt)=>room.frameBench(actor,target,desired,dt,state.book&&!fly&&!guest?.root.visible,camera.aspect);
 const carrier=new T.Group(),actor=new RoomActor(carrier,avatar,0,rects);actor.freeCam=true;hull.add(carrier);
 const sailor=lookout(hull,tackle);
 function pilotAtHelm(active){
   if(!sailor)return;
   sailor.mesh.visible=active;carrier.visible=!active;
 }
 // 손 닿는 거리(아래 reach)는 밀려나는 거리보다 늘 길다.
 actor.obstacles=[...solids,{x:.4,z:0,r:1.5},{x:-1.9,z:-5.8,x2:1.9,z2:-5.8,r:.95},{x:0,z:-9.4,r:2.8},{x:LEVER.x,z:LEVER.z,r:.72},{x:-5.62,z:2.5,r:.36},{x:5.62,z:2.5,r:.36},
  {x:-4.05,z:-11.2,x2:-4.05,z2:-9.2,r:1.85},{x:4.3,z:4,r:.72},{x:-4.5,z:6,r:.68},{x:-4.7,z:-4,r:.68},
  {x:5.25,z:-2.4,r:.68},{x:4.7,z:-10,r:.6},{x:-4.7,z:-.8,r:.6},{x:5.25,z:-1.3,x2:5.25,z2:1,r:.45}];
 const look={yaw:0,camPitch:.3,camDist:9,consumeYaw(){const d=this.yaw;this.yaw=0;return d}};

 let guest=null,sparks=0,aboard=null,to='dock',home=null,fly=false,size=1,clock=0,film=null,page=null,near=null,raised=0,gap=0,dawned=0,left=false;
 const talk={get active(){return !!page},
  show(){
    const line=page.lines[page.i],note=typeof line==='object'?line:null;
    openChat(note?.who??page.who,note?.text??line,page.i===page.lines.length-1?'알겠어':'다음',()=>talk.next(),note?'bottles':null);
    if(note?.final&&!aboard?.read){aboard.read=true;aboard.receive?.()}
  },
  read(who,lines,then){page={who,lines,i:0,then};talk.show()},
  next(){if(!page)return;if(++page.i>=page.lines.length)talk.close();else talk.show()},
  close(){if(!page)return;const {then}=page;page=null;openChat(null);then?.()}};
 const dist=(a,x,z)=>Math.hypot(a.x-x,a.z-z);
 function reach(){
   const at=actor.position;
   if(state.crank<CRANKS)return dist(at,D.winch.x,D.winch.z)<2.2?'winch':null;
   if(raised<.98)return null;
   if(!state.book)return dist(at,TABLE.x,TABLE.z)<2.8?'parcel':null;
   if(dist(at,LEVER.x,LEVER.z)<1.85&&at.z>LEVER.z-.2)return 'lever';
   if((aboard||state.read)&&dist(at,4.6,-.2)<1.7)return 'shelf';
   const spot=room.reach(at,state);if(spot)return spot;
   if(state.lit[4]||at.z<HELM.z||at.z>HELM.z+2)return null;
   const i=RING_X.reduce((best,x,k)=>Math.abs(at.x-x)<Math.abs(at.x-RING_X[best])?k:best,0);
   if(Math.abs(at.x-RING_X[i])>=.85)return null;
   return canSetCourse(aboard,state)?i:'course';
 }
 const order=['첫째','둘째','셋째'];
 const shortcut=()=>!aboard&&!state.crank&&actor.position.z>8.9&&!page&&!film&&!fly;
 let stars=0;
 const prompt=()=>{
   if(drift.now?.intro)return 'E — 바로 착륙';
   if(shortcut())return 'E — 별바람 타고 바로 착륙';
   if(fly)return aboard&&drift.now.t>1&&drift.now.t<drift.now.gate-3?`E — 바로 ${drift.names[to]}에 내려앉기`:null;
   if(film||page||near===null)return null;
   if(near==='winch')return 'E — 손잡이 돌리기  '+state.crank+' / '+CRANKS;
   if(near==='parcel')return 'E — 소포 열기';
   if(near==='shelf')return canReceive(aboard)&&!aboard.read?'E — 유리병 앞 종이배 펼치기':'E — 유리병 들여다보기';
   if(near==='course')return aboard?.maintenance?'마지막 항로는 소포를 싣고 돌아와 맞춰요.':'먼저 갑판의 장치 네 곳을 살펴보세요.';
   if(near==='lever'&&aboard?.maintenance)return 'E — 바람 엔진 점화 · 정비는 나중에 해도 돼요.';
   if(near==='lever')return awake(state)?(aboard?.powering?'E — 점화하고 소포 보내기':'E — 엔진 점화'):`엔진이 잠들어 있다. 불이 ${FIRES-count(state)}개 모자라다.`;
   return Number.isInteger(near)?`E — ${order[near]} 고리 돌리기 · 지금 ${state.rings[near]}`:room.prompt(near,actor.position,state);
 };
 const repairGoal=()=>awake(state)?'점화 손잡이 당기기':
   `엔진 ${count(state)} / ${FIRES} · ${Number.isInteger(near)?'별자리 세기':room.goal(near,state)??['별가루 통','톱니','돛줄','도장','항로 고리'][state.lit.indexOf(false)]}`;
 const serviceGoal=()=>near==='lever'?'바람 돛으로 출항':near==='course'?'마지막 항로 · 귀환 후':
   room.goal(near,state)??(repairs(state)===BENCHES?'정비 완료 · 손잡이로 출항':'갑판 정비 '+repairs(state)+' / '+BENCHES+' · 선택');
 const goal=()=>aboard?.powering?repairGoal():shortcut()?'별고리 '+stars+'개 · 착륙 또는 갑판 탐험':fly?drift.now.t>drift.now.gate-3&&drift.now.ports.length>1?'내릴 곳으로 몰기':`별고리 ${drift.now.got} / ${drift.now.rings.length}`:aboard?.maintenance?serviceGoal():aboard?canReceive(aboard)&&!aboard.read?'유리병 앞 종이배 살펴보기':'점화 손잡이로 떠나기':state.crank<CRANKS?'배 옆에 뜬 상자 건지기':!state.book?'소포 열어 보기':!state.read?'낡은 수첩 펴 보기':
   awake(state)?'점화 손잡이 당기기':Number.isInteger(near)?'별을 세어 항로 맞추기':room.goal(near,state)??`엔진 불 켜기 ${count(state)} / ${FIRES}`;
 function act(){
   if(near==='winch'){state.crank++;ring('crank');if(state.crank===CRANKS)ring('land');keep()}
   else if(near==='parcel'){
     state.book=true;ring('open');keep();
     talk.read('소포',['고리가 둘. 짧은 쪽을 당기자 매듭이 스르르 풀렸다.','‘다음 여행자에게.’ 보낸 이 칸은 비었다. 안쪽에 작은 글씨가 있다. ‘먼저 걷는 이.’','별고리 시계는 오늘에 멈췄는데, 아까 그 신호는 내일 날짜였어.','수첩에 저 초록 별이 그려져 있다. 거기 가면 알 수 있을까? 엔진을 깨우자.']);
   }else if(near==='shelf'){
     ring('open');
     const notes=bottleNotes(aboard),unread=canReceive(aboard)&&!aboard.read;
     talk.read('유리병',unread?notes.filter(q=>q.letter):notes,()=>{
       shelf.home();carrier.visible=true;actor._camPlaced=false;
     });
   }
   else if(near==='lever'){if(readyToSail(aboard,state)){ring('sail');begin('ignite')}}
   else if(near!==null&&near!=='course'){
     const lit=Number.isInteger(near)?dial(state,near):room.act(near,actor.position,state);
     ring(lit?'route':'click');keep();
     if(lit&&aboard?.maintenance)tell(repairs(state)===BENCHES?'네 곳 모두 손봤다. 마지막 항로는 소포를 싣고 돌아와 맞추자.':'정비 '+repairs(state)+' / '+BENCHES+' · 언제든 바람 돛으로 떠날 수 있어요.');
     else if(lit)tell(awake(state)?'불 다섯이 모두 들어왔다. 이제 점화 손잡이를 당기자.':`엔진에 불이 들어왔다. 이제 ${count(state)}개.`);
   }
 }
 function begin(id){
   film={id,t:id==='ignite'&&aboard&&!aboard.powering?2.4:0};between.value.set(-9,0);
   if(id==='ignite')actor.setAt(1.2,-3.4,-1);
 }
 // 점화가 끝나면 배를 조금 멀리서 뒤따르며 직접 몬다.
 function depart(intro=false){
   film=null;fly=true;drift.start(aboard?aboard.ports:['first'],intro);actor.setAt(1.2,-3.4,-1);
   if(intro&&echo)drift.now.distress=true;
   pilotAtHelm(true);
   hull.rotation.set(0,Math.PI,0);hull.scale.setScalar(SMALL);tell(intro?'별고리를 따라가자! 놓쳐도 괜찮아.':aboard?'':'기울이는 쪽으로 배가 간다. 별고리를 지나 모험의 별로.');
 }
 function cruise(dt,intent){
   const f=drift.now,event=drift.step(-intent.x,intent.y,dt);
   if(event==='ring')ring('ring',f.got);else if(event==='bump')ring('bump');else if(event==='gate'&&aboard)to=f.to;
   animate(dt);avatar.userData.carrying=false;
   if(!sailor||dt===0)actor.update(dt,{x:0,y:0},camera);
   const u=smooth(f.t/f.end),shake=f.bump*f.bump*.35,tall=camera.aspect<1?1.3:1;
   hull.position.set(f.x,f.y,0);hull.rotation.set(-f.vy*.025,Math.PI-f.vx*.012,f.vx*.03+shake*Math.sin(clock*47)*.3);
   world(V(-6+6*u,4-19*u,-92+42*u),1.05+2*u*u);
   eye.set(f.x*.74,f.y*.62+7,24*tall);aim.set(f.x*.88,f.y*.75+1.2,-20);eye.y+=shake*Math.sin(clock*39);
   if(echo&&f.intro)echo.frame(f,camera,eye,aim,world);
   camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim);
   if(f.intro&&(intent.action||f.t>=f.end)){
     echo?.finish();echo=null;pilotAtHelm(opening);
     stars=f.got;fly=false;drift.stop();hull.scale.setScalar(1);hull.rotation.set(0,0,0);hull.position.set(0,0,0);
     world(PLANET,1.35);begin('wake');animate(0);
     if(intent.action)leave();else{film.t=4.4;shoot()}
     return;
   }
   if(f.t>=f.end||aboard&&intent.action&&f.t>1)leave();
 }
 const eye=V(0,0,0),aim=V(0,0,0);
 function shoot(){
   const {id,t}=film,tall=camera.aspect<1?1.45:1;
   if(id==='haul'){
     const u=smooth(t/span.haul);
     aim.copy(parcel.position);aim.y+=.13;
     eye.copy(aim).add(V(-1.12+.54*u,1.4+.5*u,3.65-.64*u));
   }else if(id==='wake'){
     if(t<4.4){eye.set(-25+t*.9,8.5,23-t*.5);aim.set(0,4,-2);
       // 장 제목이 돛에 겹치지 않게 배를 비켜 둔다.
       if(tall>1)aim.y=9;else{aim.x-=6.4;aim.z-=6.4}}
     else if(opening&&t<7){
       const u=smooth((t-4.4)/2.6);
       eye.set(5.5+.82*u,3.74,6.4-.63*u);aim.set(8.3,2.58,4);
     }else if(opening&&face&&needle){
       // Read the watch before arriving behind the player. The winding handle
       // stays at the bottom of this shot, on the same side as the mail.
       const u=smooth((t-7)/2.6),r=camera.aspect<.83?1.33:1;
       aim.set(3.66+.14*u,1.97-.29*u,3.19+.26*u);
       eye.copy(aim).add(V(-1.45-.76*u,.32+.41*u,1.22+.55*u).multiplyScalar(r));
     }else if(opening){
       const u=smooth((t-7)/2.6);
       eye.set(1.25*(1-u),3.9,12.6+.35*u);aim.set(0,1.33,6-u*1.7);
     }else if(t<7){eye.set(2.6,3.7,8.2-.15*t);aim.set(8.3,2.2,3.6)}
     else{const u=smooth((t-7)/2.6);eye.set(1.8*(1-u),3.4,16.6-u*.2);aim.set(0,1.25,10-u*4)}
   }else if(t<3){eye.set(2.2-t*.25,3.1,-2.2-t*.35);aim.set(0,2.2,-9.6)}
   else{const u=smooth((t-3)/3.4);eye.set(13-6*u,3+4*u,-31-3*u);aim.set(0,.5,-13)}
   eye.sub(aim).multiplyScalar(id==='wake'&&t>4.4||id==='ignite'&&t<3?1:tall).add(aim);
   camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim);
   shelf.focus(camera);
   if(relay.visible)relay.quaternion.copy(camera.quaternion);
 }
 const line=()=>{
   if(!film)return '';
   const {id,t}=film;
   if(id==='ignite'&&aboard?.maintenance)return '바람이 돛에 가득 찼다. 정비한 불은 다음 항해에도 남는다.';
   if(id==='ignite'&&aboard?.powering)return t<2.7?'하나, 둘, 셋, 넷, 다섯.':'여섯 구슬의 빛이 별고리를 연다. 이번엔 내가 보낼 차례야.';
   if(id==='ignite')return t<2.7?'하나, 둘, 셋, 넷, 다섯.':aboard?'엔진 점화!':t<4.6?'엔진 점화!':'소포의 주인을 찾아, 모험의 별로.';
   if(id==='haul')return '별바람이 밧줄을 당긴다. 소포가 올라온다!';
   if(opening)return t<7?foundLine:'별고리를 건널 힘이 없어. 남은 별바람으로 착륙하자!';
   return t<4.4?'별바다 한가운데서 엔진이 꺼졌다. 불씨 하나 없다.':t<7?'…저건 상자잖아. 배 옆에 떠 있다.':'오른쪽 난간에 감아올리는 손잡이가 있다. 건져 보자.';
 };
 function animate(dt){
   clock+=dt;vista.update(dt);motes.material.uniforms.drift.value+=dt*(fly?24:film?.id==='ignite'&&film.t>3?2+(film.t-3)*6:1.5);
   if(film?.id==='haul')raised=Math.min(1,film.t/1.66);
   else raised+=Math.sign(state.crank/CRANKS-raised)*Math.min(Math.abs(state.crank/CRANKS-raised),dt*.42);
   const s=smooth(raised),free=1-s,p=parcel.position;
   // Swing clear of the raked starboard mast before crossing to the table.
   p.set(D.parcel.x+(TABLE.x-D.parcel.x)*s,D.parcel.y+(TABLE.y-D.parcel.y)*s+Math.sin(Math.PI*s)*1.9+Math.sin(clock*.9)*.12*free,D.parcel.z+(TABLE.z-D.parcel.z)*s+1.91*Math.sin(Math.PI*s));
   parcel.rotation.set(.09*Math.cos(clock*.7)*free,(-.68+.17*Math.sin(clock*.56))*free,.08*Math.sin(clock*.8)*free);
   // The ship, rather than its concealed cargo, fills the flight framing.
   parcel.visible=!fly&&!guest?.root.visible;
   if(drum){
     drum.visible=!fly;drum.rotation.x=-raised*Math.PI*6;
   }
   watch.visible=!!face&&!fly&&!guest?.root.visible;
   shelf.root.visible=!fly;
   relay.visible=parcel.visible&&!aboard&&raised<.78;
   if(relay.visible){
     const k=film?.id==='wake'?smooth((7-film.t)/1.4):0;
     relay.position.copy(p);relay.position.y+=.93+.18*k+.07*Math.sin(clock*3);
     relay.scale.setScalar((.88+k*1.6)*(1-smooth((raised-.46)/.32)));
     relay.quaternion.copy(camera.quaternion);
   }
   // 엔진이 살아나면 옆돛이 펴지고 금빛 무늬가 달아오른다.
   const burning=film?.id==='ignite'?smooth((film.t-2.9)/1.4):fly?1:0;shipClock.value=clock;
   unfurled+=((awake(state)?1:.42)-unfurled)*(1-Math.exp(-dt*1.1));ship.sway(unfurled,burning,fly?drift.now.vx/12:0);
   // When the chest passes over the windlass, the tail snaps free and
   // retracts into its guide. It never cuts through the reading table.
   rope.visible=raised>0&&raised<.645&&!fly&&!guest?.root.visible;
   if(rope.visible){
     tieAt.set(-.603,.18,0).applyQuaternion(parcel.quaternion).add(p);
     tieAt.lerp(drumTop,smooth((raised-.48)/.165));
     rope.position.lerpVectors(drumTop,tieAt,.5);
     rope.scale.y=cordVector.subVectors(tieAt,drumTop).length();
     rope.quaternion.setFromUnitVectors(axis,cordVector.normalize());
   }
   gap+=((state.book&&!state.read?1:0)-gap)*(1-Math.exp(-dt*5));
   if(oldLetter)bindCover(oldLetter,gap);else hinge.rotation.x=-1.9*gap;
   book.visible=gap>.3&&!state.read;book.position.set(p.x,p.y+.35+.75*gap+Math.sin(clock*2)*.04,p.z);book.rotation.set(.5,clock*.6,0);
   rings.forEach((r,i)=>{
     // 9에서 0으로도 앞으로만 돈다.
     r.at+=(state.spun[i]-r.at)*(1-Math.exp(-dt*11));r.axle.rotation.x=r.at*Math.PI/5;
     r.drum.material[0].emissiveIntensity=.38*dawned;
   });
   dawned+=((state.lit[4]?1:0)-dawned)*(1-Math.exp(-dt*2.2));
   pointer.visible=Number.isInteger(near);if(pointer.visible)pointer.position.set(RING_X[near],2.12+Math.sin(clock*5)*.05,.315),pointer.rotation.x=Math.PI;
   ready5+=((readyToSail(aboard,state)?1:0)-ready5)*(1-Math.exp(-dt*2.2));lamp.color.set(0x7d6a55).lerp(gold,ready5);lamp.emissive.setRGB(ready5,ready5*.62,ready5*.15);
   const lighting=film?.id==='ignite'?film.t:null;
   arm.rotation.z=lighting!==null||fly?.7:-.45;
   // 푼 만큼 창에 불이 들어온다. 점화할 때는 다섯이 차례로 다시 켜진다.
   room.update(clock,dt,state,near,actor.position,guest?.root.visible?sparks:lighting!==null&&!aboard?.maintenance?Math.floor(lighting/.5):count(state),fly?1:lighting>2.9?Math.min(1,(lighting-2.9)/1.2):0);drift.update(clock);
   const mark=errand(),seeking=mark===D.winch;
   lights(clock,seeking,actor.position);
   // A through-wall marker over the star chart looks like the handle
   // itself. Reveal it only once the player is level with that desk.
   cue.visible=!!mark&&(!seeking||actor.position.z<7.1||actor.position.x>4.14)&&
     (!aboard?.powering&&!aboard?.maintenance||dist(actor.position,mark.x,mark.z)>4.6);
   if(mark){
     // Keep the winch beacon below the top edge even when standing next to it.
     cue.position.set(mark.x,1.84+(seeking&&face ? .72 : 0)+Math.min(1.08,.14*dist(actor.position,mark.x,mark.z))+.09*Math.sin(clock*3),mark.z);
     cue.rotation.y=clock*2;
   }
   lane.visible=dawned>.02&&!fly;
   if(lane.visible)for(let i=0;i<46;i++){
     const u=(i+clock*1.6%1)/46,k=smooth(dawned*2.2-u*1.2)*(1-.55*u);
     dot.position.set(bow.x,bow.y,bow.z).lerp(vista.planet.position,u);dot.position.y+=5*Math.sin(Math.PI*u);dot.scale.setScalar(Math.max(.001,k));dot.rotation.set(clock,clock+i,0);dot.updateMatrix();lane.setMatrixAt(i,dot.matrix);
   }
   lane.instanceMatrix.needsUpdate=true;
   if(lighting>2.9)hull.position.y=.05*Math.sin(clock*43)*(1-Math.min(1,(lighting-2.9)/2));
 }
 let ready5=0,unfurled=.42;const gold=new T.Color(0xffd06a),bow=V(-1,4.5,-13.5);
 function step(dt,intent){
   if(fly){cruise(dt,intent);return}
   if(film){
     if(intent.action){skip();return}
     film.t+=dt;animate(dt);avatar.userData.carrying=false;actor.update(dt,{x:0,y:0},camera);
     if(film.t>=span[film.id]){skip();return}
     shoot();return;
   }
   if(intent.action&&shortcut()){ring('sail');begin('haul');shoot();return}
   const poseDt=intent.deckPoseDt??dt;
   if(poseDt>0||dt===0){near=page?null:reach();animate(poseDt)}
   if(!page){if(intent.action)act();if(film){shoot();return}actor.update(dt,intent,camera,poseDt)}
   if(page?.who==='유리병'){
     carrier.visible=false;between.value.set(-9,0);shelf.read(page.lines[page.i],clock,camera);return;
   }
   actor.updateCamera(camera,look,dt);shelf.focus(camera);
   // Test depth along the deck, not along the pitched lens. Looking down
   // otherwise makes the reading surface itself count as an occluder.
   behind.value.set(camera.position.x-actor.position.x,camera.position.z-actor.position.z);
   between.value.set(behind.value.length()-.45,camera.position.y-actor.position.y);
   behind.value.normalize();
 }
 function skip(){
   if(!film)return;
   const {id}=film;film=null;
   if(id==='haul'){leave();return}
   if(opening&&id==='wake'){leave();return}
   if(id==='ignite'){if(aboard?.powering)leave(true);else depart();return}
   actor.setAt(D.entry.x,START,-1);look.yaw=0;look.camPitch=.3;actor.updateCamera(camera,look,0);shelf.focus(camera);onWake();
 }
 function leave(sending=false){
   if(left)return;
   echo?.finish();echo=null;
   left=true;film=null;fly=false;drift.stop();hull.scale.setScalar(1);if(page){page=null;openChat(null)}
   // The cabin can be reused many times. Reparent only the avatar so its
   // empty carrier is still attached to the deck on the next boarding.
   pilotAtHelm(false);home.add(avatar);avatar.scale.setScalar(size);
   onLeave(aboard&&to,sending===true);
   if(!sending)rest();
 }
 // 다음 여행자의 배로 꾸몄던 것을 우리 배로 되돌린다.
 function own(){returnSignal?.hide();if(guest)guest.root.visible=false;ship.cloth.color.set(0xffffff);parcel.visible=true;bright(1)}
 function rest(){
   own();
   // 해안에 있는 동안은 그래픽 메모리를 돌려준다. 다시 오르면 ready()가 되살린다.
   // 배의 모양과 돛 그림은 물에 뜬 범선(moor.js)과 함께 쓴다. 여기서 비우면 나루의 선체가 사라진다.
   const ours=new Set();ship.root.traverse(o=>ours.add(o));
   scene.traverse(o=>{if(o.material?.userData?.post)return;const keep=ours.has(o);if(!keep)o.geometry?.dispose?.();for(const m of [o.material].flat())if(m){if(!keep)m.map?.dispose();m.dispose()}});
   for(const map of Object.values(paint))map.dispose();sun.shadow.map?.dispose();sun.shadow.map=null;
 }
 // 종장의 끝: 같은 별바다의 다른 배. 나를 태우지 않고 그림만 보여 준다.
 let binding;
 function other(s,dt,entry){
   if(!guest?.root.visible){
     guest??=nextShip(hull,nextLetter??parcel,binding,post);guest.root.visible=true;aboard=null;film=page=near=null;fly=false;Object.assign(state,helm(THEIRS));
     raised=dawned=ready5=gap=0;unfurled=.42;hull.position.set(0,0,0);hull.rotation.set(0,0,0);hull.scale.setScalar(1);world(PLANET,1.35);
     shelf.enter(null);rings.forEach(r=>r.at=0);ship.cloth.color.set(0xffb79a);between.value.set(-9,0);
   }
   // 엔진이 꺼진 배는 어둡다. 첫 불씨와 함께 밝아진다.
   sparks=s>SPARK?1:0;bright(.12+.6*smooth((s-SPARK)/1.6));animate(dt);cue.visible=parcel.visible=false;guest.update(s,clock,camera.aspect<.83,entry);guest.shot(camera,s);shelf.focus(camera);
   returnSignal?.update(s,camera);
 }
 const pause=()=>new Promise(r=>setTimeout(r,20));
 // 재질을 하나씩 준비한다. 한꺼번에 맡기면 그동안 해안을 그리는 일까지 멎는다.
 async function compileEach(...roots){
   const seen=new Set(),all=[];
   for(const root of roots)root.traverse(o=>{for(const m of [o.material].flat())if(m){const key=m.uuid+!!o.isInstancedMesh+!!o.isSkinnedMesh;if(!seen.has(key)){seen.add(key);if(all.at(-1)!==o)all.push(o)}}});
   for(const o of all)await renderer.compileAsync(o,camera,scene);
 }
 // 다음 여행자의 배를 미리 그려 둔다. 처음 나타나는 순간 0.4초 멎던 것을 막는다.
 // 모양과 그림이 처음 그릴 때 올라가므로 몇 개씩 나눠 그린다. 틈새에 그린 그림은 다음 프레임이 덮는다.
 async function rehearse(){
   binding??=await postKit('reader');
   returnSignal??=(await import('./tomorrow.js')).returningSignal(scene);
   guest??=nextShip(hull,nextLetter??parcel,binding,post);guest.root.visible=false;await compileEach(guest.root);
   const draw=s=>{const kept=camera.clone();other(s,0);renderer.render(scene,camera);camera.copy(kept,false)},parts=[];
   scene.traverse(o=>{if(o.material)parts.push([o,o.layers.mask])});
   try{
     for(const [o] of parts)o.layers.mask=0;
     for(let i=0;i<parts.length;i+=6){for(const [o,mask] of parts.slice(i,i+6))o.layers.mask=mask;draw(6);await pause()}
   }finally{for(const [o,mask] of parts)o.layers.mask=mask}
   for(const s of [1,11,12,17]){draw(s);await pause()}
   own();
 }
 // back: {cleared, at, ports}. 별에 내린 적이 있으면 소포도 엔진도 이미 풀린 갑판이다.
 // During the opening the lookout at the helm is the visible pilot.
 // Transfer the walking rig without resetting the voyage, camera or rings.
 function boardPilot(body){
   if(avatar!==body)avatar.removeFromParent();
   avatar=actor.body=body;
   home=avatar.parent;size=avatar.scale.x;
   avatar.position.set(0,0,0);avatar.rotation.set(0,0,0);avatar.scale.setScalar(1);carrier.add(avatar);
 }
 // saved: 첫 여행 도중에 닫은 갑판. 켠 불은 그대로 이어진다.
 function enter(back=null,saved=null,deferDraw=false){
   own();
   aboard=back;to=back?.at??'dock';left=fly=false;film=page=near=null;
   Object.assign(state,deckPower(back,saved));draw();
   if(needle)needle.rotation.z=back?.answered?-Math.PI/3:0;
   raised=state.crank/CRANKS;dawned=state.lit[4]?1:0;ready5=readyToSail(aboard,state)?1:0;gap=0;bow.set(-1,4.5,-13.5);hull.position.y=0;hull.rotation.set(0,0,0);world(back?NEAR:PLANET,1.35);
   rings.forEach((r,i)=>r.at=state.spun[i]);shelf.enter(back);carrier.visible=true;
   sailor?.wear(back?.outfit);
   boardPilot(avatar);
   actor.setAt(D.entry.x,START,-1);
   if(back||state.crank){look.yaw=0;look.camPitch=.3;animate(0);actor.updateCamera(camera,look,0);shelf.focus(camera)}else if(saved){begin('wake');animate(0);shoot()}else{depart(true);cruise(0,{x:0,y:0})}
   if(!deferDraw)renderer.render(scene,camera);
 }
 // Submit the actual entry variants before enabling input. Flight can
 // otherwise expose a new ring, clasp and bench texture on consecutive frames.
 async function primeEntry(){
   const target=new T.WebGLRenderTarget(80,48);
   target.isXRRenderTarget=true;target.texture.colorSpace=renderer.outputColorSpace;
   const old=renderer.getRenderTarget(),restore=[];
   try{
     renderer.setRenderTarget(target);
     if(!carrier.visible){restore.push([carrier,false,carrier.frustumCulled]);carrier.visible=true}
     for(const root of [hull,scene.getObjectByName('별고리'),echo?.root]){
       root?.traverse(o=>{
         if(o===carrier||o===avatar||o.isSkinnedMesh)return;
         // Keep the actor's actual outfit. Never warm alternate costumes.
         for(let a=o.parent;a;a=a.parent)if(a===carrier)return;
         if(!o.visible||o.frustumCulled){
           restore.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false;
         }
       });
     }
     renderer.render(scene,camera);
   }finally{
     for(const [o,visible,cull] of restore){o.visible=visible;o.frustumCulled=cull}
     renderer.setRenderTarget(old);target.dispose();
   }
   renderer.render(scene,camera);
   const gl=renderer.getContext(),sync=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(!sync){await new Promise(requestAnimationFrame);return}
   try{
     gl.flush();
     const until=performance.now()+850;
     do{await new Promise(requestAnimationFrame)}
     while(performance.now()<until&&gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED);
   }finally{gl.deleteSync(sync)}
 }
 animate(0);
 async function ready(gentle){
 // 주인공은 아직 해안에 서 있다. 범선의 빛으로 한 벌 더 준비해 두지 않으면 첫 화면이 2초쯤 굳는다.
 const linking=gentle?null:Promise.all([renderer.compileAsync(scene,camera),renderer.compileAsync(avatar,camera,scene)]);
 if(gentle)await compileEach(scene,avatar);
 // 큰 그림은 한 장씩 올린다. 한꺼번에 올리면 그만큼 멎는다.
 const textures=new Set([...Object.values(paint),print,ship.cloth.map]);
 // Send the selected pilot's maps while the ship shaders are linking.
 // Uploading them amid the first draw forces a wait on the preceding draws.
 if(!gentle)avatar.traverseVisible(o=>{
   if(!o.material)return;
   for(const m of [].concat(o.material)){
     for(const map of [m.map,m.emissiveMap,m.normalMap,m.roughnessMap,m.metalnessMap])
       if(map?.image?.width&&map.image.height&&!map.isRenderTargetTexture)textures.add(map);
   }
 });
 for(const map of textures){renderer.initTexture(map);await new Promise(r=>setTimeout(r))}
 if(linking)await linking;
 }
 if(!opening)await ready(gentle);
 return {enter,boardPilot,primeEntry,ready,leave,other,rehearse,rest,step,skip,look,actor,talk,state,scene,mood:'sail',ship:true,errand,
   get powering(){return !!aboard?.powering},
   get maintenance(){return !!aboard?.maintenance},
   get distress(){return echo&&drift.now?.intro?echo.signal:null},
   get opening(){return opening},
   get letter(){return returnSignal?nextLetter??parcel:null},
   get shortcut(){return shortcut()},get inside(){return 'ship'},get prompt(){return prompt()},get goal(){return goal()},get name(){return '우주 범선'},
   get power(){return false},get film(){return film},get flying(){return fly},get voyage(){return drift.now},get mist(){return fly?smooth((drift.now.t-drift.now.end+1.3)/1.2):0},get line(){return line()},get lifted(){return raised},
   // 앞에는 물음 여섯, 뒷장에는 이 별로 오는 길. 답은 어디에도 없다.
   log(){
     state.read=true;keep();
     if(aboard?.maintenance)return {
       title:'갑판 정비 '+repairs(state)+' / '+BENCHES,ask:'잠든 불을 하나씩 깨워 두자. 바람 돛으로는 지금도 떠날 수 있다.',
       pages:[['p','뱃머리를 보고 선다. 별가루 통과 톱니는 뒤쪽, 돛줄은 왼쪽, 도장은 앞쪽 오른편에 있다.'],
         ...manual.lines(state).slice(0,BENCHES).map((l,i)=>['b',(state.lit[i]?'✓ ':'')+l]),
         ['p',state.lit[4]?'전에 맞춘 항로도 남아 있다.':'마지막 항로는 소포를 싣고 돌아온 뒤에 맞출 수 있다.'],
         ['p','언제든 오른쪽 손잡이로 출항할 수 있다. 별로 내려가도 정비한 상태는 남는다.'],
         ['h2','먼저 걷는 이의 여섯 물음'],...Object.values(NOTES).map(n=>['q',n.q])]};
     if(aboard?.powering)return {
       title:'별고리 엔진',ask:'여섯 구슬의 빛을 다섯 장치에 나눠 담자.',
       pages:[...manual.lines(state).map((l,i)=>['b',(state.lit[i]?'✓ ':'')+l]),
         ['h2','별자리 읽는 법'],...manual.lane.map(l=>['q',l]),
         ['p','불 다섯을 켜면 금빛 길 끝의 점화 손잡이로 소포를 보낼 수 있다.']]};
     return {title:'물음 여섯',ask:'먼저 걷는 이의 수첩. 답은 한 줄도 없다.',pages:[...Object.values(NOTES).map(n=>['q',n.q]),['h2','뒷장 · '+manual.title],['p',manual.lead],...manual.lines(state).map((l,i)=>['b',l+(state.lit[i]?' (켰다)':'')]),...manual.lane.map(l=>['q',l]),['p',manual.mine]]}
   },
   dusk:()=>0,hint:()=>'',sound(){},save(){}};
}
