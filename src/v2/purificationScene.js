import * as T from 'three';
import {advance,encounter,forms,seal} from './purify.js';
import {arenaFloor} from './arenaFloor.js';
import {arenaWeapons} from './arenaWeapons.js';
import {courtOmens} from './courtOmens.js';
import {relics} from './relics.js';
import {courts} from './courts.js';
import {orrery} from './observatories.js';
import {brokenClasps,warped} from './unseal.js';

// Reuse the actual enamel and traveller, without moving puzzle geometry
// or changing the position stored by the room. One stage for all six.
export function purificationScene(camera,avatar,chime,clocks,armory){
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
 const field=arenaFloor(scene,tone,skyTime);
 const dart=mesh(scene,new T.OctahedronGeometry(.25),mint,0,0,0);
 let regalia,instruments,landscape,omens;
 const ready=Promise.all([
   courtOmens(scene).then(draw=>omens=draw)
     .catch(error=>console.warn('공격 위치를 바닥에만 표시합니다',error.message)),
   courts(scene,tone,skyTime).then(set=>{landscape=set;if(state)set.equip(state.id)})
     .catch(error=>console.warn('여신의 섬 대신 기존 신전을 사용합니다',error.message)),
   relics(scene,old,dart,tone).then(set=>{regalia=set})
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
 // Punch a feathered window in the enamel only when it hides the traveller.
 // Share the animated joint uniforms with the room, never modify its shader.
 const fighters=new WeakMap(),pilot={value:new T.Vector3()};
 function combatMaterial(source){
   if(!source.uniforms?.duel)return source;
   if(!fighters.has(source)){
     const mat=new T.ShaderMaterial({
       vertexShader:source.vertexShader,defines:{...source.defines},side:source.side
     });
     mat.onBeforeRender=source.onBeforeRender;
     mat.uniforms={...source.uniforms,arenaPilot:pilot};
     mat.fragmentShader='uniform vec3 arenaPilot;\n'+source.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/,match=>match+`
       vec3 occlusion=(viewMatrix*vec4(P-arenaPilot,0.)).xyz;
       if(occlusion.z>.22&&length(occlusion.xy*vec2(1.,.72))<1.12){
         float cover=smoothstep(.64,1.12,length(occlusion.xy*vec2(1.,.72)));
         if(fract(dot(floor(gl_FragCoord.xy),vec2(.37,.71)))>cover)discard;
       }
     `);
     fighters.set(source,mat);
   }
   return fighters.get(source);
 }
 const weapons=arenaWeapons(scene,avatar,hero,armory);
 const destination=new T.Vector3(),events=[];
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
   figure=new T.Mesh(keeper.geometry,combatMaterial(room.motion?.material??keeper.material));figure.scale.setScalar(3.05);
   const decoration=room.shrineJewels.root.getObjectByName('Orrery');
   if(decoration){
     ornament=new T.Mesh(decoration.geometry,decoration.material);
     const box=new T.Box3().setFromObject(ornament);
     ornament.scale.setScalar(8.4/Math.max(.1,box.max.x-box.min.x));
     box.getCenter(ornament.position).multiplyScalar(-ornament.scale.x);
     ornament.position.add(new T.Vector3(0,3.4,-5.3));scene.add(ornament);
   }
   instruments?.equip(state.id);
   landscape?.equip(state.id);
   regalia?.equip(state.id);
   events.length=0;
   shrine.add(figure);
   if(!priming)document.body.classList.add('purifying');
   draw();return true;
 }
 function exit(priming=false){
   if(!state)return;
   if(!priming){
     document.body.classList.remove('purifying');
     weapons.clear();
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
     // Include the counter shards in the upload pass.
     shards.visible=dart.visible=burst.visible=guard.visible=true;
     const impact=scene.getObjectByName('CourtImpact');
     impact.visible=true;impact.count=1;
     weapons.prime();
     omens?.(state,reduced.matches,true);
     const restore=instruments?.prime();
     try{renderer.render(scene,camera)}finally{restore?.()}
   }finally{
     weapons.clear();
     exit(true);room.mood.flow.value=flow;
     camera.copy(view);
   }
 }
 function draw(dt=0){
   const s=state,t=s.elapsed,phase=s.phase,u=T.MathUtils.clamp(1-s.left/s.span,0,1);
   model.mood.flow.value=t;
   const free=phase==='free',open=phase==='open',hit=phase==='strike';
   const rewind=s.id==='strata'&&s.turn>0;
   const kick=hit&&s.landed?Math.pow(1-u,2)*3.85:s.impact*1.51;
   const charge=phase==='warn'&&!reduced.matches?Math.sin(u*Math.PI):0;
   skyTime.value=reduced.matches?0:t;
   figure.material.uniforms?.duel?.value.set((3-brokenClasps(s))*.32,kick);
   instruments?.move(s,u,kick,reduced.matches);
   model.motion?.update(s,u,reduced.matches);
   regalia?.move(s,u,kick);
   landscape?.move(s,u,kick,reduced.matches);
   halo.rotation.z=(rewind?-1:1)*t*(open?.7:.17);halo.scale.setScalar(1+.025*Math.sin(t*3)+.12*kick);
   stars.rotation.y=t*.019;
   shrine.position.set(s.bx,.16+Math.sin(t*1.7)*.11+charge*.18,s.bz-kick*.54+charge*.25);
   shrine.rotation.y=T.MathUtils.clamp((s.x-s.bx)*.095,-.5,.5)+charge*.09;
   shrine.rotation.x=-kick*(model.motion?.058:.14)+charge*.055;
   halo.position.set(s.bx,3.2,s.bz-2.36);
   thorns.material.color.setHex(free||open?mint:hit?gold:red);
   pilot.value.set(s.x,1.01,s.z);
   hero.scale.setScalar(1.14);
   hero.position.set(s.x,.055,s.z);hero.rotation.y=s.face;
   hero.rotation.z=reduced.matches?0:s.hurt?.19*Math.sin(s.hurt*16):s.dash?.27:0;
   hero.rotation.x=reduced.matches?0:s.dash?.51:s.attack*.45;
   mark.material.color.setHex(s.hurt?red:0x161327);
   field(s,u,reduced.matches);
   omens?.(s,reduced.matches);
   weapons.update(s,dt,events,reduced.matches);
   guard.visible=s.empowered>0||s.dash>0;
   guard.position.copy(hero.position);guard.position.y+=1;
   guard.scale.setScalar(.82+.21*Math.sin(t*4));
   destination.set(s.bx,3.26,s.bz+1.28);
   dart.visible=false;burst.visible=free||hit&&s.landed||s.impact>0;
   burst.position.copy(destination);
   shards.visible=free||hit&&s.landed;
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
   const tangent=Math.tan(camera.fov*Math.PI/360);
   const aim=Math.min(tangent,camera.aspect<.85?.96:.535);
   if(camera.zoom!==tangent/aim){camera.zoom=tangent/aim;camera.updateProjectionMatrix()}
   const lens=camera.aspect*aim;
   const distance=Math.max(19.1,Math.sqrt((8.62/lens)**2+50));
   const recoil=reduced.matches?0:kick*(s.focus?1:.66);
   const close=free&&!reduced.matches?T.MathUtils.smoothstep(u,0,.73):0;
   const follow=camera.aspect>1.15&&!reduced.matches?.085:0;
   const targetX=s.x*follow*(1-close)+s.bx*close;
   const targetZ=(1.12+s.z*follow)*(1-close)+s.bz*close;
   const y=distance*.615,z=distance*.789;
   camera.position.set(targetX+.095*recoil+close*.9,
     y+.13*recoil+(3.78-y)*close,
     targetZ+z-.6*recoil+(Math.max(10,4.1/lens)-z)*close);
   camera.lookAt(targetX,1.12+close*2.04,targetZ);
 }
 function step(dt,input){
   for(const event of advance(state,dt,input)){
     chime(event);events.push(event);
   }
   if(input.battlePoseDt===0)return false;
   const d=input.battlePoseDt??dt;
   avatar.userData.navigator?.update(state.freeze>0?0:d,state.moving,!!state.dash);
   if(state.attack||state.charging||state.firing)avatar.userData.sockets?.reach(state.charging?.72:1);
   draw(d);events.length=0;
   return state.phase==='free'&&state.left<=0;
 }
 function hud(){
   const s=state,f=forms[s.id],phase=s.phase;
   const prompt=phase==='lost'?'E — 다시 도전':null;
   const clue=phase==='free'?'“'+warped[s.id].voice+'”':phase==='lost'?'퍼즐 기록은 그대로예요':
     phase==='strike'?'봉인 해제':s.notice?s.feedback:phase==='open'?'빈틈 · 지금 공격하세요':
     s.marks===3?'별무늬 완성 · 검 또는 마법':f.hint;
   return {name:f.name+'의 여신',goal:'정화 '+brokenClasps(s)+' / 3',clue,prompt,
     move:f.move,max:seal,tip:{
       balance:'검을 세 번 이어 베어 추를 깨면 공격할 시간이 늘어납니다.',
       shadow:'월식 전에 별총 세 발을 맞히면 분신이 사라지고 여신의 움직임이 멎습니다.',
       sift:'수정이 떨어지기 전에 마법을 충분히 모아 쏘면 일부가 깨져 여신에게 돌아갑니다.',
       water:'민트색 물길은 안전합니다. 파도를 아슬아슬하게 피한 뒤 반격하면 마법과 탄환이 돌아옵니다.',
       fire:'불씨를 다른 곳으로 유도하세요. 마법을 맞히면 남은 불길이 사라지고 추가 피해를 줍니다.',
       strata:'지나온 경로가 거꾸로 터집니다. 공격 예고 중 별무늬를 터뜨리면 시간을 더 벌 수 있습니다.'
     }[s.id]};
 }
 return {scene,ready,enter,exit,prime,step,hud,get state(){return state}};
}
