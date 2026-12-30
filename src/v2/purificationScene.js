import * as T from 'three';
import {advance,encounter,forms} from './purify.js';
import {relics} from './relics.js';
import {orrery} from './observatories.js';
import {brokenClasps,warped} from './unseal.js';

// Reuse the actual enamel and traveller, without moving puzzle geometry
// or changing the position stored by the room. One stage for all six.
export function purificationScene(camera,avatar,chime,clocks){
 const scene=new T.Scene(),gold=0xffdb85,mint=0x5df8e1,red=0xff483b;
 const sun=new T.DirectionalLight(0xffebd9,2.25);
 sun.position.set(-4,9,6);
 scene.add(sun,new T.HemisphereLight(0xfff5ed,0xababff,1.75));
 const tone=new T.Color(),shadow=new T.Color(0x100b29);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),skyTime={value:0};
 const sky=new T.Mesh(new T.SphereGeometry(72,30,20),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{tone:{value:tone},shade:{value:shadow},time:skyTime},
   vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 v;uniform vec3 tone,shade;uniform float time;
    void main(){vec3 d=normalize(v);float mist=exp(-abs(d.y+.13)*7.);
    float a=atan(d.x,-d.z);
    float arc=d.y+.04+.13*sin(a*4.+time*.18)+.042*cos(13.*a+time*.4);
    float curtain=.5+.5*cos(16.*a+sin(a*21.+time*.4)+d.y*4.);
    float rays=pow(curtain,4.)*(.5+.5*cos(102.*a));
    float glow=pow(max(dot(d,normalize(vec3(0.,-.16,-1.))),0.),15.);
    vec3 c=shade*.62+tone*(.024+.12*mist+.17*glow+.095*rays*mist);
    c+=vec3(.16,.09,.13)*mist*mist;
    c+=(tone+.15)*exp(-abs(arc)*17.)*(.07+.13*curtain);
    c+=vec3(.05,.08,.14)*exp(-abs(arc-.08)*32.);
    float fog=sin(14.*a+time*.18)+.42*cos(32.*a-time*.2)+.24*sin(66.*a+time*.31);
    float sea=d.y+.46+fog*.036;
    c+=(tone*.094+vec3(.032,.038,.065))*exp(-abs(sea)*11.);
    c+=vec3(.015,.014,.041)*exp(-abs(sea+.14+fog*.02)*19.);
    c=mix(c,vec3(.016,.011,.06),smoothstep(.1,.9,abs(d.y)));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`
 }));
 // The sky shader is expensive on a phone. Opaque figures, arches and
 // platforms can reject its hidden fragments before transparency is drawn.
 sky.renderOrder=100;scene.add(sky);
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
 const old=new T.Group();scene.add(old);
 const disc=new T.CylinderGeometry(1.42,1.18,.38,12);
 for(let j=0;j<3;j++){
   const m=mesh(old,disc,j===1?0xb4823a:0x29243c,0,-.2-j*.28,-2,true);
   m.scale.setScalar(2.03-.13*j);
 }
 // A ring of broken spires rises from below the cloud line.
 const pier=new T.CylinderGeometry(.76,.39,24,8);
 const collar=new T.CylinderGeometry(.93,.86,.26,8),cap=new T.ConeGeometry(.83,1.35,8);
 for(let i=-12;i<=12;i++){
   if(Math.abs(i)<3)continue;
   const m=mesh(old,pier,0x241e3b,i*3.15,-10.5+2.25*Math.cos(i*1.44),-13-Math.cos(i)*3,true);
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
   const shell=new T.Group();shell.add(...group.children.slice());group.add(shell);
   const rim=hoop(group,1.31,.046,gold,.068);rim.rotation.x=Math.PI/2;
   const sweep=hoop(group,1,.035,red,.04);sweep.rotation.x=Math.PI/2;
   const sign=mesh(group,gem,gold,0,.45,-.98);
   const bolt=mesh(scene,new T.OctahedronGeometry(.32),red,x,0,4);
   const pillar=new T.Mesh(new T.CylinderGeometry(.82,1.3,4,36,1,true),new T.ShaderMaterial({
     transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
     uniforms:{ink:{value:tone},pulse:{value:0},kind:{value:0}},
     vertexShader:`varying vec2 st;void main(){
       st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
     fragmentShader:`varying vec2 st;uniform vec3 ink;uniform float pulse,kind;
     void main(){
       float h=st.y,x=st.x*6.283185;
       float shape=cos(x*6.+h*4.+pulse*5.);
       if(kind<.5)shape=cos(12.*x)*cos(h*19.);
       else if(kind<1.5)shape=cos(x*2.+h*7.-pulse*9.);
       else if(kind<2.5)shape=cos(11.*x);
       else if(kind<3.5)shape=sin(16.*h+sin(4.*x-pulse*9.));
       else if(kind<4.5)shape=cos(9.*x+sin(x*6.+h*4.-pulse*5.));
       else shape=max(cos(12.*x),cos(30.*h));
       float beam=smoothstep(.58,.99,shape);
       float mask=(1.-smoothstep(.03,.94,h))*(1.-pulse);
       gl_FragColor=vec4(mix(vec3(1.,.085,.034),ink,.62*beam),mask*(.19+.65*beam));
       #include <colorspace_fragment>
     }`
   }));
   pillar.material.forceSinglePass=true;group.add(pillar);
   const trail=hoop(group,.56,.04,red);trail.material.transparent=true;
   return {group,shell,base,rim,sign,sweep,bolt,pillar,trail};
 });
 const dart=mesh(scene,new T.OctahedronGeometry(.25),mint,0,0,0);
 let regalia,instruments;
 const ready=Promise.all([
   relics(scene,lanes,old,dart,tone).then(set=>{regalia=set})
     .catch(error=>console.warn('여신의 장비 대신 기본 표식을 사용합니다',error.message)),
   Promise.resolve(clocks).then(kit=>{instruments=orrery(scene,kit,thorns)})
 ]);
 const shards=new T.InstancedMesh(gem,new T.MeshBasicMaterial({color:gold}),52);
 shards.frustumCulled=false;scene.add(shards);
 const guard=hoop(scene,1,.047,mint);guard.rotation.x=-.3;
 const spark={value:new T.Color(mint)};
 const burst=new T.Mesh(new T.PlaneGeometry(2.8,2.8),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{spark,clock:skyTime},
   vertexShader:`varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;uniform float clock;uniform vec3 spark;
    void main(){
     float r=length(p),a=atan(p.y,p.x)+clock;
     float d=abs(r-1.);
     float edge=exp(-d*86.)+.38*exp(-d*12.);
     float glint=pow(abs(cos(a*4.)),58.)*exp(-d*6.);
     float trace=smoothstep(.1,.8,cos(24.*a))*exp(-abs(r-.91)*105.);
     gl_FragColor=vec4(spark+.22,.7*edge+glint+.65*trace);
     #include <colorspace_fragment>
    }`
 }));
 burst.position.set(0,3.45,.5);scene.add(burst);
 const hero=new T.Group();scene.add(hero);
 const mark=mesh(hero,new T.CircleGeometry(.46,20),0x161327,0,.03,0);mark.rotation.x=-Math.PI/2;
 let figure,state,owner,model,oldZoom,ornament;
 const missiles={
   fire:new T.IcosahedronGeometry(.39,1),shadow:new T.TorusGeometry(.41,.14,8,28),
   strata:new T.OctahedronGeometry(.4),water:new T.TorusGeometry(.4,.13,6,24,Math.PI),
   balance:new T.CylinderGeometry(.29,.51,.55,8),sift:new T.OctahedronGeometry(.38)
 };
 const origin=new T.Vector3(),destination=new T.Vector3();
 const roomOffset=new T.Vector3(),roomRotation=new T.Quaternion();
 function enter(room,priming=false){
   const keeper=room.shrineJewels?.root.getObjectByName('Keeper');
   if(!keeper)return false;
   state=encounter(room.spec.id);tone.setHex(forms[state.id].ink);
   oldZoom=camera.zoom;camera.zoom=1;camera.updateProjectionMatrix();
   // Room offsets belong to the puzzle carrier. Start the traveller at
   // the centre of the battle rig, even during a walk or camera transition.
   model=room;owner=avatar.parent;
   roomOffset.copy(avatar.position);roomRotation.copy(avatar.quaternion);
   avatar.position.set(0,0,0);avatar.quaternion.identity();hero.add(avatar);
   figure=new T.Mesh(keeper.geometry,room.motion?.material??keeper.material);figure.scale.setScalar(3.05);
   const decoration=room.shrineJewels.root.getObjectByName('Orrery');
   if(decoration){
     ornament=new T.Mesh(decoration.geometry,decoration.material);
     const box=new T.Box3().setFromObject(ornament);
     ornament.scale.setScalar(8.4/Math.max(.1,box.max.x-box.min.x));
     box.getCenter(ornament.position).multiplyScalar(-ornament.scale.x);
     ornament.position.add(new T.Vector3(0,3.4,-5.3));scene.add(ornament);
   }
   instruments?.equip(state.id);
   if(regalia)regalia.equip(state.id);
   else for(const q of lanes)q.bolt.geometry=missiles[state.id];
   for(const q of lanes)q.pillar.material.uniforms.kind.value=['balance','shadow','sift','water','fire','strata'].indexOf(state.id);
   shrine.add(figure);
   if(!priming)document.body.classList.add('purifying');
   draw();return true;
 }
 function exit(priming=false){
   if(!state)return;
   if(!priming){
     document.body.classList.remove('purifying');
     avatar.userData.navigator?.update(0,false,false);
   }
   figure.material.uniforms?.duel?.value.set(0,0);
   owner.add(avatar);avatar.position.copy(roomOffset);avatar.quaternion.copy(roomRotation);
   shrine.remove(figure);camera.zoom=oldZoom;camera.updateProjectionMatrix();
   if(ornament)scene.remove(ornament);
   owner=figure=model=state=ornament=null;
 }
 // The real combat light set and the attached enamel are missing from
 // the empty stage at compile time. Prime their exact combination using
 // the room's tiny render target before returning the camera to the puzzle.
 function prime(renderer,room){
   if(state||!room.shrineJewels?.root.getObjectByName('Keeper'))return;
   const view=camera.clone(),flow=room.mood.flow.value;
   try{
     enter(room,true);
     // The first safe lane has no warning ring until the next cast.
     // Include it and the counter's instanced shards in the upload pass.
     for(const q of lanes){
       q.sweep.visible=q.bolt.visible=q.trail.visible=q.pillar.visible=true;
     }
     shards.visible=dart.visible=burst.visible=guard.visible=true;
     const restore=instruments?.prime();
     try{renderer.render(scene,camera)}finally{restore?.()}
   }finally{
     exit(true);room.mood.flow.value=flow;
     camera.copy(view);
   }
 }
 function draw(){
   const s=state,t=s.elapsed,phase=s.phase,u=T.MathUtils.clamp(1-s.left/s.span,0,1);
   model.mood.flow.value=t;
   const free=phase==='free',open=phase==='open',hit=phase==='strike',impact=phase==='hurt'||phase==='evade';
   const rewind=s.id==='strata'&&s.turn>0;
   const target=phase==='warn'||impact||phase==='lost';
   const kick=hit&&s.landed?Math.pow(1-u,2)*3.85:0;
   const charge=phase==='warn'?Math.sin(u*Math.PI):0;
   skyTime.value=reduced.matches?0:t;
   figure.material.uniforms?.duel?.value.set((3-brokenClasps(s))*.32,kick);
   instruments?.move(s,u,kick,reduced.matches);
   model.motion?.update(s,u,reduced.matches);
   regalia?.move(s,u,kick);
   halo.rotation.z=(rewind?-1:1)*t*(open?.7:.17);halo.scale.setScalar(1+.025*Math.sin(t*3)+.12*kick);
   stars.rotation.y=t*.019;
   shrine.position.set(0,.16+Math.sin(t*1.7)*.11+charge*.18,-2-kick*.54+charge*.25);
   shrine.rotation.y=(s.x-1)*.19+charge*.09;shrine.rotation.x=-kick*(model.motion?.058:.14)+charge*.055;
   thorns.material.color.setHex(free||open?mint:hit?gold:red);
   hero.position.set((s.x-1)*3,.04+Math.sin(Math.abs(s.lane-s.x)*Math.PI)*.67,4);
   hero.rotation.y=Math.PI+(s.x-1)*.33;
   hero.rotation.z=phase==='hurt'?Math.sin(u*15)*.18:0;
   const thrust=hit?Math.sin(Math.PI*u):0;
   hero.rotation.x=-.28*thrust;
   hero.position.z-=thrust*.48;
   hero.rotation.y+=thrust*.38;
   guard.visible=open&&s.focus&&u<.32;
   guard.position.copy(hero.position);guard.position.y+=1;guard.position.z-=.38;
   guard.scale.setScalar(.68+u*4);
   for(const [i,q] of lanes.entries()){
     const danger=target&&!s.safe.includes(i);
     q.base.material.color.setHex(danger?0x581634:open?0x645129:0x103c47);
     q.rim.material.color.setHex(danger?red:open?gold:mint);
     if(q.pad){
       const {energy,power}=q.pad.material.uniforms;
       energy.value.copy(q.rim.material.color);
       power.value=danger?.37+u*.9:open?.6:.14;
     }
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
     if(regalia){
       const side=i===0?-1:1;
       q.bolt.scale.setScalar(.35+.22*u);
       q.bolt.rotation.set(0,0,s.id==='strata'?t*5:s.id==='shadow'?side*(Math.PI+u*4):s.id==='balance'?0:Math.PI);
       if(s.id==='water'){q.bolt.position.y+=.63;q.bolt.rotation.x=-.91}
       if(s.id==='fire')q.bolt.position.x+=Math.sin(u*Math.PI*2)*side*.7;
       if(s.id==='shadow')q.bolt.position.x+=Math.sin(u*Math.PI)*side*1.36;
       if(s.id==='balance')q.bolt.position.y+=(1-u**5)*1.4;
       if(s.id==='strata')q.bolt.position.z+=Math.sin(u*Math.PI*2)*1.1;
     }
     q.trail.visible=q.bolt.visible;
     q.trail.position.set(q.bolt.position.x-dx,q.bolt.position.y,q.bolt.position.z-4.28);
     q.trail.scale.setScalar(.65+u*.6);q.trail.material.opacity=.35+.3*u;
     q.pillar.visible=danger&&impact;
     q.pillar.material.uniforms.pulse.value=u;
     q.pillar.scale.y=.5+.46*Math.sin(u*3.14);
     q.pillar.position.y=2*q.pillar.scale.y;
   }
   dart.visible=hit&&!s.landed;burst.visible=free||open||hit&&s.landed;
   origin.copy(hero.position);origin.y+=1.05;destination.set(0,3.42,-.6);
   dart.position.lerpVectors(origin,destination,Math.min(1,u/.49));
   dart.rotation.z=t*12;dart.scale.setScalar(regalia?s.focus?.82:.54:1);
   shards.visible=free||hit&&s.landed||guard.visible;
   if(shards.visible){
     const fade=free?u:hit?(u-.49)*1.96:u*3;
     shards.position.copy(guard.visible?guard.position:destination);
     shards.material.color.setHex(free||s.focus?mint:gold);
     for(let i=0;i<shards.count;i++){
       const a=i*2.4,r=(.3+Math.sqrt(Math.max(0,fade))*(free?6:3.1))*(1+(i%5)*.23);
       dummy.position.set(Math.cos(a)*r,Math.sin(a)*r-fade*fade,(i%7-3)*fade);
       dummy.rotation.z=a-1.57;dummy.scale.set(.2,1.8,.18).multiplyScalar(1-fade);
       dummy.updateMatrix();shards.setMatrixAt(i,dummy.matrix);
     }
     shards.instanceMatrix.needsUpdate=true;
   }
   spark.value.setHex(hit&&!s.focus?gold:mint);
   burst.scale.setScalar(free?1+u*8:open?.67+Math.sin(t*8)*.08:.25+kick*2.6);
   const distance=Math.max(14,5.05/(camera.aspect*Math.tan(camera.fov*Math.PI/360))+4);
   const recoil=reduced.matches?0:kick*(s.focus?1:.66);
   camera.position.set(.095*recoil,6.4+(distance-14)*.24+.13*recoil,distance-.6*recoil);
   if(free&&!reduced.matches){
     // Only after the final impact may the foreground footplates leave the
     // frame. A low angled view separates the keeper's hands from its halo.
     const close=T.MathUtils.smoothstep(u,0,.73);
     const lens=Math.max(9.94,3.92/(camera.aspect*Math.tan(camera.fov*Math.PI/360)));
     const side=s.id==='fire'?-1.24:s.id==='water' ? .86 : .58;
     camera.position.x+=side*close;
     camera.position.y+=(3.78-camera.position.y)*close;
     camera.position.z+=(lens-2-camera.position.z)*close;
     camera.lookAt(0,2.45+.78*close,1-3*close);
   }else camera.lookAt(0,2.45,1);
 }
 function step(dt,input){
   const event=advance(state,dt,-input.x,input.action);
   if(event)chime(event);
   if(input.battlePoseDt===0)return false;
   avatar.userData.navigator?.update(state.freeze>0?0:input.battlePoseDt??dt,Math.abs(state.x-state.lane)>.08,false);
   if(state.phase==='strike'||state.phase==='open')avatar.userData.sockets?.reach(
     state.phase==='open'?.46:Math.min(1,state.left*4));
   draw();return state.phase==='free'&&state.left<=0;
 }
 function hud(){
   const s=state,f=forms[s.id],phase=s.phase;
   const parry=phase==='warn'&&!s.safe.includes(s.lane)&&s.left<=.68;
   const prompt=phase==='open'?(s.focus?'E — 강력 반격':'E — 빛으로 반격'):phase==='lost'?'E — 다시 도전':
    parry?(s.left<=.215?'E — 지금 튕기기':'E — 튕기기 준비'):null;
   const clue=phase==='free'?'“'+warped[s.id].voice+'”':phase==='hurt'?'붉은 고리를 피해요':phase==='strike'?(s.landed?'봉인 해제':'돌아가는 빛'):
    phase==='lost'?'퍼즐 기록은 그대로예요':phase==='open'?'지금 반격하세요':f.move+' · '+f.hint;
   return {name:f.name+'의 여신  '+'♥'.repeat(s.hearts),goal:'정화 '+brokenClasps(s)+' / 3',clue,prompt,
     steering:phase==='warn'||phase==='hurt'||phase==='evade'};
 }
 return {scene,ready,enter,exit,prime,step,hud,get state(){return state}};
}
