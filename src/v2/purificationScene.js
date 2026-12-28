import * as T from 'three';
import {advance,encounter,forms} from './purify.js';

// Reuse the actual enamel and traveller, without moving puzzle geometry
// or changing the position stored by the room. One stage for all six.
export function purificationScene(camera,avatar,chime){
 const scene=new T.Scene(),gold=0xffdb85,mint=0x5df8e1,red=0xff483b;
 const sun=new T.DirectionalLight(0xffebd9,2.25);
 sun.position.set(-4,9,6);
 scene.add(sun,new T.HemisphereLight(0xfff5ed,0xababff,1.75));
 const tone=new T.Color(),shadow=new T.Color(0x100b29);
 const sky=new T.Mesh(new T.SphereGeometry(72,30,20),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{tone:{value:tone},shade:{value:shadow}},
   vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 v;uniform vec3 tone,shade;
    void main(){vec3 d=normalize(v);float mist=exp(-abs(d.y+.13)*7.);
    float a=atan(d.x,-d.z);
    float curtain=.5+.5*cos(16.*a+sin(a*21.)+d.y*4.);
    float rays=pow(curtain,4.)*(.5+.5*cos(102.*a));
    float glow=pow(max(dot(d,normalize(vec3(0.,-.16,-1.))),0.),15.);
    vec3 c=shade*.62+tone*(.024+.12*mist+.17*glow+.095*rays*mist);
    c+=vec3(.16,.09,.13)*mist*mist;
    c=mix(c,vec3(.016,.011,.06),smoothstep(.0,.8,abs(d.y)));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`
 }));
 scene.add(sky);
 function mesh(parent,g,color,x,y,z,lit=false){
   const m=new T.Mesh(g,lit?new T.MeshLambertMaterial({color}):new T.MeshBasicMaterial({color}));
   m.position.set(x,y,z);parent.add(m);return m;
 }
 const halo=new T.Group();halo.position.set(0,3.2,-4);scene.add(halo);
 const hoop=(p,r,w,c,y=0)=>mesh(p,new T.TorusGeometry(r,w,6,80),c,0,y,0);
 hoop(halo,3.75,.025,gold);hoop(halo,3.95,.012,gold);hoop(halo,3.14,.075,0x482345);
 const gem=new T.OctahedronGeometry(.19);
 const thorns=new T.InstancedMesh(gem,new T.MeshBasicMaterial({color:gold}),48),dummy=new T.Object3D();
 for(let i=0;i<48;i++){
   const a=i*Math.PI/24;dummy.position.set(3.83*Math.sin(a),3.83*Math.cos(a),0);
   dummy.rotation.z=-a;dummy.scale.set(.46,i%6?1:3,.4);dummy.updateMatrix();thorns.setMatrixAt(i,dummy.matrix);
 }
 halo.add(thorns);
 const dust=new T.BufferGeometry(),dots=[];
 for(let i=0;i<720;i++)dots.push(42*Math.sin(i*39),i%37-12,36*Math.cos(i*7)-12);
 dust.setAttribute('position',new T.Float32BufferAttribute(dots,3));
 const stars=new T.Points(dust,new T.PointsMaterial({color:0xfff0bc,size:.09}));
 scene.add(stars);
 const shrine=new T.Group();scene.add(shrine);
 const disc=new T.CylinderGeometry(1.42,1.18,.38,12);
 for(let j=0;j<3;j++){
   const m=mesh(scene,disc,j===1?0xb4823a:0x29243c,0,-.2-j*.28,-2,true);
   m.scale.setScalar(2.03-.13*j);
 }
 // A ring of broken spires rises from below the cloud line.
 const pier=new T.CylinderGeometry(.76,.39,24,8);
 const collar=new T.CylinderGeometry(.93,.86,.26,8),cap=new T.ConeGeometry(.83,1.35,8);
 for(let i=-12;i<=12;i++){
   if(Math.abs(i)<3)continue;
   const m=mesh(scene,pier,0x241e3b,i*3.15,-10.5+2.25*Math.cos(i*1.44),-13-Math.cos(i)*3,true);
   mesh(m,collar,0xc48a48,0,11.95,0,true);
   mesh(m,cap,0x4d446d,0,12.73,0,true);
   mesh(m,gem,gold,0,13.69,0).scale.y=1.6;
 }
 const lanes=[-3,0,3].map(x=>{
   const group=new T.Group();group.position.set(x,0,4);scene.add(group);
   const base=mesh(group,disc,0x23344b,0,-.2,0,true);
   const inlay=hoop(group,.9,.013,gold,.018);inlay.rotation.x=Math.PI/2;
   const etch=mesh(group,new T.RingGeometry(.76,.8,4),0x997654,0,.015,0);etch.rotation.x=-Math.PI/2;
   const trim=hoop(group,1.14,.031,gold,-.43);trim.rotation.x=Math.PI/2;
   mesh(group,new T.CylinderGeometry(1.24,.13,2.4,8),0x462743,0,-1.58,0,true);
   const rim=hoop(group,1.31,.046,gold,.006);rim.rotation.x=Math.PI/2;
   const sweep=hoop(group,1,.035,red,.04);sweep.rotation.x=Math.PI/2;
   const sign=mesh(group,gem,gold,0,.45,-.98);
   const bolt=mesh(scene,new T.OctahedronGeometry(.32),red,x,0,4);
   const pillar=mesh(group,new T.CylinderGeometry(.68,1.24,4,10),red,0,2,0);
   pillar.material.transparent=true;pillar.material.opacity=.54;pillar.material.depthWrite=false;
   const trail=hoop(group,.56,.04,red);trail.material.transparent=true;
   return {group,base,rim,sign,sweep,bolt,pillar,trail};
 });
 const dart=mesh(scene,new T.OctahedronGeometry(.25),mint,0,0,0);
 const burst=hoop(scene,1,.043,mint,3.45);burst.position.z=.5;
 const hero=new T.Group();scene.add(hero);
 const mark=mesh(hero,new T.CircleGeometry(.46,20),0x161327,0,.03,0);mark.rotation.x=-Math.PI/2;
 let figure,state,owner,model,oldZoom,ornament;
 const missiles={
   fire:new T.IcosahedronGeometry(.39,1),shadow:new T.TorusGeometry(.41,.14,8,28),
   strata:new T.OctahedronGeometry(.4),water:new T.TorusGeometry(.4,.13,6,24,Math.PI),
   balance:new T.CylinderGeometry(.29,.51,.55,8),sift:new T.OctahedronGeometry(.38)
 };
 const origin=new T.Vector3(),destination=new T.Vector3();
 function enter(room){
   const keeper=room.shrineJewels?.root.getObjectByName('Keeper');
   if(!keeper)return false;
   state=encounter(room.spec.id);tone.setHex(forms[state.id].ink);
   oldZoom=camera.zoom;camera.zoom=1;camera.updateProjectionMatrix();
   model=room;owner=avatar.parent;hero.add(avatar);
   figure=new T.Mesh(keeper.geometry,keeper.material);figure.scale.setScalar(3.05);
   const decoration=room.shrineJewels.root.getObjectByName('Orrery');
   if(decoration){
     ornament=new T.Mesh(decoration.geometry,decoration.material);
     const box=new T.Box3().setFromObject(ornament);
     ornament.scale.setScalar(8.4/Math.max(.1,box.max.x-box.min.x));
     box.getCenter(ornament.position).multiplyScalar(-ornament.scale.x);
     ornament.position.add(new T.Vector3(0,3.4,-5.3));scene.add(ornament);
   }
   for(const q of lanes)q.bolt.geometry=missiles[state.id];
   shrine.add(figure);document.body.classList.add('purifying');draw();return true;
 }
 function exit(){
   if(!state)return;
   document.body.classList.remove('purifying');
   owner.add(avatar);shrine.remove(figure);camera.zoom=oldZoom;camera.updateProjectionMatrix();
   if(ornament)scene.remove(ornament);
   owner=figure=model=state=ornament=null;
 }
 function draw(){
   const s=state,t=s.elapsed,phase=s.phase,u=T.MathUtils.clamp(1-s.left/s.span,0,1);
   model.mood.flow.value=t;
   const free=phase==='free',open=phase==='open',hit=phase==='strike',impact=phase==='hurt'||phase==='evade';
   const rewind=s.id==='strata'&&s.turn>0;
   const target=phase==='warn'||impact||phase==='lost';
   const kick=hit?Math.sin(Math.max(0,u-.47)*5.9):0;
   halo.rotation.z=(rewind?-1:1)*t*(open?.7:.17);halo.scale.setScalar(1+.025*Math.sin(t*3)+.12*kick);
   stars.rotation.y=t*.019;
   shrine.position.set(0,.16+Math.sin(t*1.7)*.11,-2-kick*.6);
   shrine.rotation.y=(s.x-1)*.19;shrine.rotation.x=-kick*.11;
   thorns.material.color.setHex(free||open?mint:hit?gold:red);
   hero.position.set((s.x-1)*3,.04+Math.sin(Math.abs(s.lane-s.x)*Math.PI)*.67,4);
   hero.rotation.y=Math.PI+(s.x-1)*.33;
   hero.rotation.z=phase==='hurt'?Math.sin(u*15)*.18:0;
   hero.rotation.x=hit?-.31*Math.sin(u*Math.PI):0;
   for(const [i,q] of lanes.entries()){
     const danger=target&&!s.safe.includes(i);
     q.base.material.color.setHex(danger?0x581634:open?0x645129:0x103c47);
     q.rim.material.color.setHex(danger?red:open?gold:mint);
     q.sign.visible=!danger&&target;q.sign.material.color.setHex(mint);
     q.sign.rotation.y=t*3;q.sign.position.y=.53+.1*Math.sin(4*t);
     q.sweep.visible=danger&&phase==='warn';q.sweep.scale.setScalar(1.24-u*1.15);
     q.bolt.visible=q.sweep.visible;
     const arc=s.id==='sift'?5:s.id==='fire'?1.5:.5;
     const height=s.id==='water'?.18:2.32*(1-u)+.37+Math.sin(u*Math.PI)*arc;
     const dx=(i-1)*3;
     q.group.position.y=s.id==='balance'&&danger?-.28*u:0;
     q.bolt.position.set(dx+(i===1?0:Math.sign(dx))*(1-u)*.8,height,6*u-2);
     if(s.id==='water')q.bolt.rotation.set(0,0,0);else q.bolt.rotation.set(t*2,0,s.id==='shadow'?t:0);
     q.bolt.scale.set(s.id==='water'?3:1,s.id==='sift'?2.1:1.12,1);
     q.trail.visible=q.bolt.visible;
     q.trail.position.set(q.bolt.position.x-dx,height,6*u-6.28);
     q.trail.scale.setScalar(.65+u*.6);q.trail.material.opacity=.35+.3*u;
     q.pillar.visible=danger&&impact;q.pillar.scale.y=1-u*.92;q.pillar.position.y=2*q.pillar.scale.y;
   }
   dart.visible=hit&&u<.55;burst.visible=free||open||hit&&u>=.45;
   origin.copy(hero.position);origin.y+=1.05;destination.set(0,3.42,-.6);
   dart.position.lerpVectors(origin,destination,Math.min(1,u/.55));dart.lookAt(destination);dart.scale.z=4;
   burst.scale.setScalar(free?1+u*8:open?.67+Math.sin(t*8)*.08:.25+kick*2.6);
   const distance=Math.max(14,5.05/(camera.aspect*Math.tan(camera.fov*Math.PI/360))+4);
   camera.position.set(0,6.4+(distance-14)*.24,distance);camera.lookAt(0,2.45,1);
 }
 function step(dt,input){
   const event=advance(state,dt,-input.x,input.action);
   if(event)chime(event);
   draw();return state.phase==='free'&&state.left<=0;
 }
 function hud(){
   const s=state,f=forms[s.id],phase=s.phase;
   const prompt=phase==='open'?'E — 빛으로 반격':phase==='lost'?'E — 다시 도전':null;
   const clue=phase==='free'?'오염이 걷혔어요':phase==='hurt'?'붉은 고리를 피해요':phase==='strike'?'봉인 해제':
    phase==='lost'?'퍼즐 기록은 그대로예요':phase==='open'?'지금 반격하세요':f.move+' · '+f.hint;
   return {name:f.name+'의 여신  '+'♥'.repeat(s.hearts),goal:'정화 '+s.hits+' / 3',clue,prompt};
 }
 return {scene,enter,exit,step,hud,get state(){return state}};
}
