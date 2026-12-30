import * as T from 'three';
import {span} from './slash.js';
import {strikeWake} from './strikeWake.js';
import {lumira} from './lumira.js';
import {starArts} from './starlight.js';
import {mountArms} from './armory.js';
import {combatLight} from './combatLight.js';
import {weaponGlow,lightActor} from './weaponLight.js';
import {joint} from './model.js';
import {V,palette} from './paint.js';
import {smooth} from './ground.js';

import {beast,poseBeast} from './beasts.js';
import {bellbud} from './bellbud.js';
import {rimeKeeper} from './rime.js';
import {wildlife} from './wildlife.js';

// 갈기에 앉은 얼음 갑옷. 들이받으면 벗겨지고 머리 위로 별이 돈다.
function frostShell(model){
 const g=new T.Group(),{put,finishLandmark}=palette(g);
 for(let row=0;row<3;row++)for(let i=0;i<11;i++){
   const a=(i-5)*.29,r=.62+row*.13,h=.62-row*.09;
   put('taper',row%2?0x9fe6fb:0xdcfbff,Math.sin(a)*r,.72+Math.cos(a)*r*.86,.24-row*.3,.2,h,.2,-.5-row*.32,0,-a);
 }
 for(const s of [-1,1])put('taper',0xc4f4ff,s*.34,.98,.6,.16,.42,.13,1.1,0,s*.5);
 finishLandmark();
 g.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.emissive=new T.Color(0x1c5f86);o.material.emissiveIntensity=.55}});
 const stars=new T.Group(),gem=new T.OctahedronGeometry(.1),gold=new T.MeshBasicMaterial({color:0xffd766});
 for(let i=0;i<4;i++){const m=new T.Mesh(gem,gold),a=i*Math.PI/2;m.position.set(Math.cos(a)*.62,0,Math.sin(a)*.62);stars.add(m)}
 stars.position.y=1.92;model.add(g,stars);return {ice:g,stars};
}
function shade(unit){
 const footprint=new T.Mesh(new T.CircleGeometry(.601,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
   color:0x192344,transparent:true,opacity:.26,depthWrite:false}));
 unit.add(footprint);return footprint;
}
function spirit(parent,{boss,id,kind,name},buds,rime,coast){
 const unit=new T.Group();parent.add(unit);
 unit.name=boss?'서리갈기':kind?name:'방울이';
 if(kind){const b=coast?wildlife(coast,kind,id):beast(kind,id);unit.add(b.model);return {unit,...b,footprint:shade(unit)}}
 if(boss&&rime)return {unit,...rimeKeeper(unit,rime),footprint:shade(unit)};
 if(!boss&&buds)return {unit,...bellbud(unit,buds,id),footprint:shade(unit)};
 const j=joint(unit),{ball,beam,lock}=j;
 const coat=boss?0x36519b:id?0x177e84:0xee7525,white=0xfff1ca,gold=0xffb32e;
 const pale=boss?0xb9f5ff:0xf9dd86,ink=0x172848;
 ball(coat,0,.621,0,1.32,1.15,1.18);
 ball(ink,0,.696,.331,1.079,.742,.65);
 for(const s of [-1,1]){
   ball(white,s*.201,.721,.621,.116,.213,.091);
   ball(gold,s*.232,.601,.615,.098,.033,.046);
   ball(ink,s*.406,.184,.166,.431,.321,.584);
   ball(coat,s*.602,.471,.174,.288,.387,.328,.13,0,s*.36);
   if(boss){
     for(let i=0;i<5;i++){
       const u=i*.174;
       lock(i%2?0x4076ab:0x4bb5d2,[[s*.49,.69,.12],[s*.8,1.12-u,.06],
         [s*(1.19-u*.28),1.35-u,-.26]],.113,.66);
     }
     for(let i=0;i<3;i++){
       const y=1.31+.054*i;
       ball(i%2?ink:gold,s*(.534+.091*i),y,.016,.081,.277,.321,0,0,-s*.49);
     }
     for(let i=0;i<4;i++){
       const u=i*.48;
       lock(i%2?0x8bdde9:0xc2faff,[[s*.394,.668,.23],[s*(.52+.146*Math.sin(u)),.86-i*.099,.198],
         [s*(.77+.164*Math.sin(u)),1.12-i*.25,-.102]],.162);
     }
     lock(0x2b3358,[[s*.236,1.039,.005],[s*.491,1.341,.023],[s*.721,1.457,.009],[s*.72,1.743,-.15]],.162);
     ball(gold,s*.392,1.251,.036,.323,.104,.349,0,0,-.84*s);
     ball(white,s*.23,.876,.602,.327,.076,.096,0,0,s*.314);
   }else{
     lock(s===1?0x77b53b:0xb9c433,[[0,1.071,0],[s*.16,1.359,0],[s*.494,1.382,-.019]],.112,.57);
     for(let i=0;i<3;i++)lock(id?0x5ddfcf:0xffcb4d,[[s*.46,.65,.13],[s*.62,.72-i*.11,.27],
       [s*(.81-i*.037),.93-i*.19,.11]],.081,.57);
     ball(0xff8d5b,s*.321,.59,.604,.116,.051,.048);
     ball(0xffffe4,s*.217,.765,.668,.049,.056,.05);
   }
 }
 if(!boss){
   for(let i=0;i<6;i++){
     const a=i*Math.PI/3;
     ball(white,.12*Math.cos(a),1.124+.088*Math.sin(a),.245,.145,.145,.116);
   }
   ball(gold,0,1.124,.321,.15,.15,.079);
 }else{
   for(let i=0;i<7;i++)ball(pale,(i-3)*.159,.403+.035*Math.abs(i-3),.466,.283,.241,.318);
   j.box(gold,0,1.006,.53,.223,.223,.138,0,0,.79);
   j.box(0x168db1,0,1.003,.614,.121,.121,.058,0,0,.79);
   beam(gold,V(-.16,.34,.624),V(.16,.34,.624),.054);
   ball(gold,0,.247,.631,.247,.231,.193);
 }
 const model=j.finish(),mat=model.children[0].material.clone();
 const shell=boss?frostShell(model):null;
 model.children[0].material=mat;
 return {unit,model,mat,footprint:shade(unit),shell};
}
function ring(scene,color,opacity,inner=0,arc=Math.PI*2){
 const m=new T.Mesh(new T.RingGeometry(inner,1,72,1,0,arc).rotateX(-Math.PI/2),
   new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));
 scene.add(m);m.visible=false;return m;
}
const bladeAngles=[.82,-.62,.24,-1.45,.1,-.5,0,-1.57];
function impactFlash(scene,camera){
 const points=[],color=[];
 const ray=(angle,long,wide)=>{
   const c=Math.cos(angle),s=Math.sin(angle);
   points.push(-s*wide,c*wide,0,c*long,s*long,0,s*wide,-c*wide,0);
   color.push(1,1,1,1, 1,.82,.36,0, 1,1,1,1);
 };
 // 가늘고 길이가 제각각인 빛살. 고르게 뻗은 별과 동그라미는 단추 그림처럼 보인다.
 for(let i=0;i<13;i++)ray(i*2.4+.35*Math.sin(i*5.1),[1.75,.6,1.1,.45,1.35][i%5],i%5?.055:.085);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(color,4));
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
 mesh.name='타격 섬광';mesh.visible=false;mesh.renderOrder=9;mesh.frustumCulled=false;scene.add(mesh);
 let left=0,long=.17,size=1,across=.5,bearing=0;
 const local=V(),inverse=new T.Quaternion();
 return {
   at(x,y,z,heavy,kind,combo,from,gem){
     mesh.position.set(x,y,z);
     const gun=kind==='gun',blade=kind==='sword';
     // The white centre should never replace the silhouette. Stretch along
     // the visible tracer or cut and let the coloured tails outlive it.
     local.subVectors(mesh.position,from);local.y-=1.16;
     local.applyQuaternion(inverse.copy(camera.quaternion).invert());
     bearing=blade?bladeAngles[combo]??0:Math.atan2(local.y,local.x);
     left=long=gun?.114:blade?.167:.146;
     size=gem?1.23:gun?.67:blade?(heavy?1.39:1.05):heavy?.98:.75;
     across=gun?.58:blade?.47:.81;
     mesh.material.color.setHex(gun?0x9bfdff:blade?0xffe5a9:0xffcafa);
   },
   step(dt){
     left=Math.max(0,left-dt);mesh.visible=left>0;if(!left)return;
     const f=1-left/long,r=size*(.31+.69*(1-(1-f)**3));
     mesh.quaternion.copy(camera.quaternion);mesh.rotateZ(bearing);
     mesh.scale.set(r,r*across,1);mesh.material.opacity=.88*(1-f)**1.55;
   }};
}
// 벤 자국: 칼이 지나간 결을 따라 적의 몸 위에 가늘고 긴 빛이 한 번 그어진다.
function gash(scene,camera){
 const shape=[],tint=[],N=14;
 for(let i=0;i<N;i++){
   const u=i/N*2-1,v=(i+1)/N*2-1,w=x=>.5*(1-x*x)**1.6,b=x=>.16*(1-x*x);
   for(const [x,y] of [[u,b(u)-w(u)*.5],[v,b(v)-w(v)*.5],[v,b(v)+w(v)*.5],[u,b(u)-w(u)*.5],[v,b(v)+w(v)*.5],[u,b(u)+w(u)*.5]]){
     shape.push(x,y*.36,0);const edge=Math.abs(x);tint.push(1,1-.12*edge,1-.42*edge,1-edge**3);
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(shape,3));geo.setAttribute('color',new T.Float32BufferAttribute(tint,4));
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide}));
 mesh.name='벤 자국';mesh.visible=false;mesh.renderOrder=10;mesh.frustumCulled=false;scene.add(mesh);
 let left=0,size=1,angle=0;const long=.2;
 return {
   at(x,y,z,combo){
     mesh.position.set(x,y,z);
     angle=bladeAngles[combo]??0;
     mesh.material.color.setHex(combo?0xffffff:0x85ffff);
     left=long;size=combo===0?2.1:combo>3?3.1:combo===3?2.5:combo===2?1.85:1.6;
   },
   step(dt){
     left=Math.max(0,left-dt);mesh.visible=left>0;if(!left)return;
     const f=1-left/long,open=1-(1-Math.min(1,f*3))**3;
     mesh.quaternion.copy(camera.quaternion);mesh.rotateZ(angle);
     mesh.scale.set(size*(.35+.65*open),size*(1-f)**1.5*.43+.009,1);mesh.material.opacity=.94*(1-f**2);
   }};
}
// 내리찍은 자리: 땅에 고리가 퍼지고 흙(빙하에서는 눈)이 튄다.
function quake(scene){
 const wave=ring(scene,0xfff3cf,.9,.91),n=16;
 const clods=new T.InstancedMesh(new T.DodecahedronGeometry(.1),new T.MeshLambertMaterial({color:0xffffff}),n);
 clods.name='튀는 흙';clods.visible=false;clods.frustumCulled=false;scene.add(clods);
 const m=new T.Matrix4(),q=new T.Quaternion(),axis=V(.4,.8,.2).normalize(),at=V(),size=V(),tone=new T.Color();
 let age=9;const long=.52;
 return {
   at(x,y,z,snow){
     age=0;wave.position.set(x,y+.07,z);
     for(let i=0;i<n;i++)clods.setColorAt(i,tone.setHex(snow?i%2?0xffffff:0xcfe9f7:[0x9b7a4d,0x7fa043,0xc9a874][i%3]));
     clods.instanceColor.needsUpdate=true;
   },
   step(dt){
     age+=dt;const f=age/long;wave.visible=clods.visible=f<1;if(f>=1)return;
     wave.scale.setScalar(.5+1.7*(1-(1-f)**3));wave.material.opacity=.85*(1-f)**1.5;
     for(let i=0;i<n;i++){
       const a=i*2.4,r=.35+f*(1.1+(i%4)*.34),h=(2.3+(i%5)*.45)*f*(1-f);
       size.setScalar((.6+(i%3)*.35)*(1-f*f));
       clods.setMatrixAt(i,m.compose(at.set(wave.position.x+Math.sin(a)*r,wave.position.y+h,wave.position.z+Math.cos(a)*r),q.setFromAxisAngle(axis,i+f*9),size));
     }
     clods.instanceMatrix.needsUpdate=true;
   }};
}
export function battleView(scene,a,art,buds,models,camera,rime,coast){
 const arms=mountArms(scene,models);
 let sockets=null;
 const nock=V();
 // Snapshot the last presented hand exactly once at release. No reading
 // the renderer in mid-air, even if the player rolls or switches weapons.
 a.nock=shot=>{
   const magic=shot.art==='spell',hand=magic?sockets?.right:sockets?.left;
   if(magic&&shot.charge>.12&&arms.flower.visible)nock.copy(arms.stem);
   else if(hand)hand.getWorldPosition(nock);
   else return;
   if(Math.hypot(nock.x-shot.x,nock.z-shot.z,nock.y-shot.y)>2.2)return;
   shot.x=nock.x;shot.y=nock.y;shot.z=nock.z;
 };
 const light=combatLight(scene,camera,arms),glow=weaponGlow(arms);
 const queen=lumira(scene),arts=starArts(scene,art,arms);
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const wake=strikeWake(scene);
 const make=e=>{
   const figure=spirit(scene,e,buds,rime,coast);
   lightActor(figure.unit);
   return figure;
 };
 const cast=new Map(a.foes.map(e=>[e,make(e)]));
 const partners=new Map([[a.foes[0].kind,cast.get(a.foes[0])]]);
 const zone=ring(scene,0xe13328,.24),edge=ring(scene,0xff4821,.96,.952),timer=ring(scene,0xffce43,.87,.935);
 const swing=ring(scene,0x80fcfa,.93,.76,3.12),inner=ring(scene,0xfff6c8,.96,.93,3.07);
 const wave=ring(scene,0xd8faff,.96,.84),trail=ring(scene,0x7ce9fc,.93,.87);
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.079),new T.MeshBasicMaterial({color:0xffdf87}),22);
 sparks.visible=false;sparks.frustumCulled=false;scene.add(sparks);
 const matrix=new T.Matrix4(),start=V(),focus=V(),axis=V(),pivot=V();
 // 맞은 자리에 터지는 흰 별과 퍼지는 고리. 늘 화면을 본다.
 const flash=impactFlash(scene,camera),cut=gash(scene,camera),shock=quake(scene);
 let snowing=false;
 let age=1;
 return {
   glow,reset(){light.reset();wake.clear();glow.clear()},unleash:light.unleash,dressQueen:queen.dress,
   breakIce(e){
     light.fracture(e);
     shock.at(e.x,e.y,e.z,true);
   },
   dressCoast(kit){
     if(!kit||coast)return;
     coast=kit;
     for(const e of a.foes){
       if(!e.kind)continue;
       cast.get(e).unit.removeFromParent();
       cast.set(e,make(e));
     }
   },
   // Only the rehearsal slot changes its role. Cache the four costumes.
   changePartner(){
     const e=a.foes[0],before=cast.get(e);
     if(partners.get(e.kind)===before)return;
     before.unit.removeFromParent();
     if(!partners.has(e.kind))partners.set(e.kind,make(e));
     const after=partners.get(e.kind);cast.set(e,after);
     if(!after.unit.parent)scene.add(after.unit);
   },
   dressKeeper(kit){
     if(!kit||rime)return;
     rime=kit;
     const e=a.foes[2],old=cast.get(e);
     old.unit.removeFromParent();
     cast.set(e,make(e));
   },
   slam(p,angle,floor){
     if(a.dive)return;
     const x=p.x+Math.sin(angle)*1.25,z=p.z+Math.cos(angle)*1.25,y=floor(x,z);if(Math.abs(y-p.y)<1)shock.at(x,y,z,snowing);
   },
   effect(e,artId=a.art,p,heavy){
     light.hit(e,p,artId,a.combo);glow.impact(e,p,artId,heavy);
     if(!quiet.matches&&(!e.tern||!e.clash))wake.hit(e,p,artId,heavy,a.combo);
     if(artId==='gun'&&!heavy||e.tern&&e.clash&&artId==='sword')return;
     const gem=e.contact?.gem;
     if(art){
       const melee=artId==='sword';
       const reach=(e.tern?.81:e.boss?.94:.54)/Math.max(1,Math.hypot(p.x-e.x,p.z-e.z));
       const x=gem?.x??e.x+(p.x-e.x)*reach;
       const y=gem?.y??e.y+(e.up||0)+(e.tern?1.31:e.royal?1.66:e.boss?1.27:.85);
       const z=gem?.z??e.z+(p.z-e.z)*reach;
       art.effects.contact(melee?(heavy?2:1):4,x,y,z);
       if(!melee&&artId!=='gun')arts.burst(e,artId);
       if(!quiet.matches)flash.at(x,y,z,heavy,artId,a.riposte?0:a.combo,p,gem);
       if(quiet.matches)return;
       if(melee)cut.at(gem?.x??e.x+(p.x-e.x)*reach*.6,
         gem?.y??e.y+(e.tern?1.31:e.royal?1.66:e.boss?1.4:.8),
         gem?.z??e.z+(p.z-e.z)*reach*.6,a.riposte?0:a.combo);
       return;
     }
     age=0;
     if(gem)start.copy(gem);
     else start.set(e.x,e.y+(e.tern?1.31:e.royal?(e.air?3.4:2):e.boss?1.4:.8),e.z);
     if(artId==='spell')arts.burst(e);
   },
   update(p,land,t,dt,avatar,ground,active,yaw=0,master){
     sockets=active?avatar.userData.sockets:null;
     const ice=land===true,here=ice?'ice':land||'coast';
     flash.step(dt);snowing=ice;
     if(active&&!quiet.matches)wake.step(a.stopped>0?dt*.25:dt,p);else wake.clear();
     // 멈춘 순간에는 벤 자국도 거의 멎어 눈에 남는다.
     cut.step(a.stopped>0?dt*.35:dt);shock.step(a.stopped>0?dt*.3:dt);
     const floor=ice?()=>1.5:ground;
     const pose=active&&a.hp?a.patterns?.sample(a.foe):null;
     let anchor=null;
     for(const e of a.foes){
       const {unit,model,mat,footprint,shell,pose:animate}=cast.get(e);
       unit.visible=e.land===here&&(e.kind!=='water'||a.cold)&&(!e.dead||e.timer>0||!!e.calm);
       if(!unit.visible)continue;
       const wind=e.mode==='wind'?1-e.timer/e.delay:0;
       const squat=wind*.21,scale=(e.boss?2.02:.98)*(e.dead&&!e.calm?smooth(0,.6,e.timer):1);
       const seat=e.calm||e;
       unit.position.set(seat.x,floor(seat.x,seat.z)+.025+(e.up||0),seat.z);
       unit.rotation.y=e.calm?.25:e.face;
       const hopping=Math.abs(Math.sin(t*(e.mode==='chase'?6.8:3.1)+e.id));
       model.position.y=.049+(e.mode==='chase'?.238:.124)*hopping*(e.calm?.35:1)+(e.dead&&e.boss&&!e.calm?1-e.timer:0);
       const recoil=(art?.effects.recoil(e.hurt)??e.hurt*4)*(e.blow??1);
       // 칼이 걸려 멈춘 동안 맞은 쪽만 부르르 떤다.
       const rattle=!quiet.matches&&a.stopped>0&&e.hurt>0?.058*(e.blow??1)*Math.sin(t*129):0;
       const drive=e===a.foe&&pose?pose[4]:0;
       // Shove is integrated by duel.js against the ground and walls. Only
       // rock the upper body here. The weapon arrives during hit stop, so
       // deform at contact and move away *after* the contact frame.
       const kicked=e.kx!==undefined&&!e.boss;
       const age=Math.max(0,1-e.hurt/.2);
       const arc=kicked&&e.hurt>0&&!quiet.matches?(1-age)**2*Math.sin(age*6.9)*e.blow:0;
       const localX=arc?(Math.cos(e.face)*e.kx-Math.sin(e.face)*e.kz)*arc:0;
       const localZ=arc?(Math.sin(e.face)*e.kx+Math.cos(e.face)*e.kz)*arc:0;
       model.position.z=(kicked?.102*localZ:-.62*recoil)+(e.pattern===3?drive:0);
       if(e.pattern!==3)model.position.y+=drive;
       model.rotation.x=wind*.21+(kicked?.245*localZ:-.44*recoil);
       model.rotation.z=(kicked?-.25*localX:.12*recoil)+(1-wind)*Math.sin(t*(e.mode==='chase'?6.8:2.6))*(e.boss?.041:.102);
       if(shell){
         const dizzy=!e.armor&&e.mode==='rest';
         shell.ice.visible=e.armor&&!e.calm&&!e.dead;shell.stars.visible=dizzy;shell.stars.rotation.y=t*4;
         if(dizzy){model.rotation.z+=.17*Math.sin(t*5);model.rotation.x+=.16}
         if(e.mode==='rush')model.rotation.x+=.42;
         // 돌진하기 전에 발을 구르며 떤다.
         if(e.mode==='wind'&&e.lane)model.position.x=.05*Math.sin(t*46)*wind;else model.position.x=0;
       }
       // 맞으면 납작하게 눌렸다 돌아오고, 짧게 밝아진다. 온통 하얗게 번쩍이면 아이 눈에 해롭다.
       const crush=(kicked?.112:.16)*Math.max(0,recoil),white=e.hurt>.15?.15:0;
       model.scale.set((1+squat+crush)*scale,(1-squat-crush)*scale,(1-crush)*scale);
       mat.emissive.setRGB(white*.8+wind*.55,white*.7,white*.55);
       model.position.x=(shell?model.position.x:0)+.102*localX+(kicked?.37:1)*rattle;
       if(e.stun>0&&!e.dead&&!e.boss)model.rotation.x-=.205*smooth(0,.3,e.stun)*smooth(.3,.96,age);
       // 마지막 한 방에 쓰러진 방울이는 맞은 쪽으로 빙글 날아가며 사라진다.
       if(e.dead&&!e.calm&&!e.boss&&e.kx!==undefined){
         // Tumble around the centre of mass instead of sweeping the face
         // through the floor around a pivot at the ankles.
         const f=1-e.timer/.65,far=(quiet.matches?.51:2.56)*(1-(1-f)**2);
         unit.position.x+=e.kx*far;unit.position.z+=e.kz*far;
         const landing=floor(unit.position.x,unit.position.z),rise=Math.max(-.83,landing-unit.position.y);
         const jump=f*(1-f)*(quiet.matches?.67:5.3);
         unit.position.y+=rise+.025;
         const face=e.face;
         axis.set(e.kx*Math.sin(face)+e.kz*Math.cos(face),0,e.kz*Math.sin(face)-e.kx*Math.cos(face));
         if(axis.lengthSq()<.5)axis.set(-1,0,0);
         model.quaternion.setFromAxisAngle(axis.normalize(),f*(quiet.matches?.39:8.75));
         pivot.set(0,-.723*model.scale.y,0).applyQuaternion(model.quaternion);
         model.position.set(pivot.x,jump+Math.max(.69,.72*model.scale.y)+pivot.y+.098,pivot.z);
       }
       if(e.kind){
         if(!animate)poseBeast(cast.get(e),e,t);
         else footprint.position.y=-(e.up||0);
       }
       if(animate)animate(e,t,wind,recoil,quiet.matches,a.stopped>0?dt*.1:dt);
       if(e===a.foe&&!e.boss&&!e.kind&&(a.arm.stars||a.arm.aim||a.arm.sighting)){
         anchor=model.localToWorld(focus.set(0,.723,0));
       }
       footprint.scale.setScalar(scale);
     }
     const e=a.foe;
     for(const r of [zone,edge,timer,wave,swing,inner,trail])r.visible=false;
     if(!a.patterns&&e?.mark&&!e.storm&&(e.mode==='wind'||e.mode==='rest'&&!e.royal)){
       const wind=e.mode==='wind';
       for(const r of wind?[zone,edge,timer]:[wave]){
         const f=wind?1-e.timer/e.delay:(e.boss?.96:1.32)-e.timer;
         r.visible=wind||f<.31;
         r.position.set(e.mark.x,floor(e.mark.x,e.mark.z)+.049,e.mark.z);
         r.scale.setScalar(e.radius*(r===timer?f:r===wave?.38+2.64*f:1));
         if(!ice&&r.visible){
           const pos=r.geometry.attributes.position;
           for(let i=0;i<pos.count;i++){
             const x=r.position.x+pos.getX(i)*r.scale.x,z=r.position.z+pos.getZ(i)*r.scale.z;
             pos.setY(i,(floor(x,z)+.064-r.position.y)/Math.max(.001,r.scale.y));
           }
           pos.needsUpdate=true;
         }else if(ice&&r.userData.terrain){
           const pos=r.geometry.attributes.position;
           for(let i=0;i<pos.count;i++)pos.setY(i,0);
           pos.needsUpdate=true;
         }
         r.userData.terrain=!ice;
         if(r===wave)r.material.opacity=Math.max(0,.98-f*3);
       }
     }
     if(active&&a.swing>0&&!avatar.userData.sockets?.motion){
       const f=1-a.swing/span(a.combo);
       avatar.rotation.y=a.angle;
       if(!avatar.userData.navigator)avatar.userData.armR.rotation.x=-1.43*Math.sin(Math.PI*f);
       for(const r of [swing,inner]){
         r.visible=true;r.position.set(p.x,p.y+.67,p.z);
         r.rotation.set(.113*Math.sin(5*f),a.angle-Math.PI+(f-.5)*(a.combo===2?-2:2),.146);
         r.scale.setScalar((r===inner?.81:.95)*(.8+Math.sin(f*2.06)*(a.combo===3?3.69:3.14)));
         r.material.opacity=.84*Math.sin(f*Math.PI);
       }
     }
     if(!art&&active&&a.dash>0){
       trail.visible=true;trail.position.set(p.x,p.y+.12,p.z);
       trail.scale.setScalar(1.45-a.dash*3.2);trail.material.opacity=3.16*a.dash;
       avatar.rotation.z=.42*Math.sin(12*a.dash);
     }else avatar.rotation.z=0;
     queen(a,t,dt,art?.effects.recoil(a.queen.hurt),a.trial?pose:null);arts.draw(a,p,t,dt,avatar,active,yaw,master);
     light.frame(a,p,t,dt,active,arts.spell,ground,master,anchor);
     glow.draw(a,arts.spell,dt,active,quiet.matches);
     age+=dt;sparks.visible=active&&age<.43;
     if(sparks.visible){
       for(let i=0;i<sparks.count;i++){
         const u=age/.43,s=1-u;
         matrix.makeScale(s,s*1.71,s).setPosition(start.x+u*1.38*Math.sin(i*26),
           start.y+u*(2.46+Math.cos(i*17))-2.88*u*u,start.z+u*1.38*Math.cos(i*26));
         sparks.setMatrixAt(i,matrix);
       }
       sparks.instanceMatrix.needsUpdate=true;
     }
   }
 };
}
